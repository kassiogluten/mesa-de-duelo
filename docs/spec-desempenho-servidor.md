# Spec: Fila de espera e vagas paradas (desempenho do servidor)

Data: 2026-12-03. Plano e histórico das decisões: item 165 do `ROADMAP.md`.

## Objetivo

Impedir que o servidor do jogo passe do ponto em que todas as mesas ficam lentas, sem derrubar quem já está jogando:

1. Medir em produção quanto cada partida custa e separar as partidas em jogo das que já acabaram.
2. Pôr uma fila de espera para quem joga sem conta quando a máquina está cheia.
3. Liberar as vagas que ninguém está usando (tela final, partida contra o computador abandonada, sala parada, jogador ausente em rede).

A IA com menos Monte Carlo (o peso dos bots em 3 níveis, item 165, com as partes 2 e 3 do item 124), que é o que mais sobe a capacidade, entra entre a fase 1 e a fase 2 desta spec (ver "Ordem" e "Fases").

## Por que agora: a medição de 03/12/2026

Dados do Prometheus de produção (últimos 14 dias e o pico de 03/12, das 13h às 17h30), detalhes no item 165:

- A máquina tem **2 núcleos** e 12,5 GB de memória. A CPU é o limite: ficou em 90–100% por quase quatro horas, quase toda gasta pela ponte. A memória tinha folga (1–2,4 GB vivos no heap de 4 GB, coleta de lixo em 2–7% do tempo, ~4 GB livres na máquina).
- A máquina satura por volta de **12 partidas** (contando as que estão na tela final).
- **Commander contra o computador custa ~0,15 núcleo** por partida; **Commander com 4 pessoas, ~0,06**. No pico havia de 10 a 18 partidas contra o computador para 1 a 6 em rede.
- Com a CPU cheia, o `tick` que publica o estado de todas as partidas (50 ms de folga) passou de 60 ms na média e teve ciclos de 2 a 3,7 s: todas as mesas atrasam.

## Decisões tomadas

Todas em 03/12/2026, com o usuário.

- **O que o limite conta**: partidas em jogo (com jogo do Forge e a série não concluída) mais as salas aguardando jogadores, que valem como vaga reservada. Não contam: partidas na tela final, salas de repetição de relato.
- **Dois limites**: X = **10** para quem está sem conta; teto = **12** para todos. Ajustáveis na área de admin, sem reiniciar.
- **Níveis de conta** (item 162, decidido no mesmo dia): Bronze (sem conta) espera a partir de X; Prata (com conta) a partir do teto, na frente de Bronze; Ouro (marcado pelo admin) não espera até o teto + uma reserva só para Ouro (padrão 2) e, acima disso, é o primeiro da fila. Onde esta spec diz "sem conta" e "com conta", leia Bronze e Prata.
- **O que entra na fila**: começar contra o computador e criar sala, para quem está sem conta (acima de X) e para todos (acima do teto, com quem tem conta na frente).
- **Nunca esperam**: entrar numa sala já criada, voltar à partida (`rejoin`), revanche, próximo jogo da série, assistir.
- **Tela final**: 10 minutos sem ação fecham a partida.
- **Contra o computador sem jogada**: aviso "Ainda está aí?" aos 13 minutos, encerra aos 15.
- **Sala aguardando**: só com a fila ligada, fecha depois de 10 minutos sem começar.
- **Em rede, ausente**: votação para tirar da partida, em cima da votação de pular a vez que já existe.
- **Chamada da fila**: a partida (ou a sala) começa sozinha quando chega a vez, com som; não pede clique.
- **Recarregar na fila**: o lugar fica guardado por 60 s, com um token da fila, como a volta à partida.
- **Laboratório**: as salas de teste (`lab-host`) passam direto pela fila, mas contam como vaga.
- **Votação para tirar**: aparece quando a vez do mesmo jogador já foi pulada 2 vezes na partida.
- **Ordem** (revista no mesmo dia, duas vezes): primeiro os avisos para os jogadores (item 159, com a contagem de vagas ocupadas da fase 1), para terem paciência enquanto a otimização é feita; depois a fase 1 (métricas); depois o peso dos bots em 3 níveis (item 165), medido com a fase 1; depois as fases 2 e 3 (vagas paradas, fila); máquina maior só se não bastar. O peso dos bots veio para a frente porque as vagas paradas quase não gastam CPU e a fila só impede que piore: nenhuma das duas deixa as partidas mais rápidas.
- **Pausa do Forge** (decisão A do item 124): sai do servidor (`YIELD_SKIP_PHASE_DELAY` ligado, como o `YIELD_SKIP_RESOLVE_DELAY`), e o ritmo fica com a fila de animações da mesa. Vai junto do peso dos bots.
- **Limite de bots por mesa** (decidido que entra, em breve): o número de bots que uma mesa pode ter passa a depender do **uso de CPU**, da **quantidade de partidas** em jogo e do **nível do jogador** (Bronze, Prata, Ouro; numa mesa com mais de uma pessoa, o maior nível). Complementa o peso dos bots: o peso deixa cada bot mais barato, o limite diminui quantos bots estão pensando ao mesmo tempo. Com o item 158 (toda partida numa sala, lugares Pessoa ou Bot), o limite vale em todo lugar que vira bot. Detalhes em "Limite de bots por mesa", abaixo, e no item 165 do `ROADMAP.md`.

## Como é hoje

- `Rooms.java` recebe tudo pela mesma conexão. `start` chama `solo()` (contra o computador, começa na hora); `host` chama `host()` (cria a sala); `lab-host` cria a sala de teste do Laboratório. Os três chamam `leave(ch)` antes, então cada conexão tem no máximo uma partida.
- Quem tem conta manda o token em `conta`; `Rooms.owner(msg)` devolve a conta ou `null`. O `lab-host` não manda o token.
- `Session.started()` é "tem jogo do Forge"; `matchOver()` é "série concluída ou abandonada". O gauge `mesa.sessions{state="jogando"}` usa `started()`, então conta as partidas na tela final.
- Fechamento: `Rooms.close(s, quitter)`. Hoje só fecha quando a pessoa sai (`leave`) ou quando ninguém está conectado depois de `mesa.grace` (300 s, `expireIfAbandoned`). Nada fecha uma partida com alguém conectado.
- `Seat.waitingSince` marca desde quando o jogo espera a decisão de um assento; o `SkipVoteController` já usa isso para abrir a votação de pular a vez depois de 2 minutos (`SLOW_MS`, `MESA_SLOW_MS` nos testes).
- `Rooms` tem um `publisher` (um thread, a cada 50 ms) que roda o `tick` de todas as partidas e serve também para agendar tarefas (`expireIfAbandoned` usa `publisher.schedule`).
- A área de admin (`Admin.java`, `/api/admin/`) já tem rotas com estado guardado em arquivo e o aviso do servidor (`ServerNotice`).

## Arquitetura

### Servidor

**`Capacity.java` (novo): os limites e a contagem.**

- Guarda `limit` (X) e `ceiling` (teto), começando por `-Dmesa.capacidade.limite=10` e `-Dmesa.capacidade.teto=12`, e grava o que o admin mudar em `/data/capacidade.json`, para valer depois de reiniciar.
- `occupied(Collection<Session>)`: conta as sessões que ocupam vaga (`started() && !matchOver()`, ou sala `!started()`), fora as de repetição.
- `admits(Tier tier, int occupied)`: Bronze, `occupied < limit`; Prata, `occupied < ceiling`; Ouro, `occupied < ceiling + goldReserve` (`-Dmesa.capacidade.reservaOuro=2`, também na área de admin).
- Etiquetas de métrica: `mesa.capacity.limit`, `mesa.capacity.ceiling`, `mesa.capacity.occupied`.

**`MatchQueue.java` (novo): a fila.**

- Uma entrada por conexão: o canal, se tem conta, a hora em que entrou e a ação a executar quando for chamada (um `Runnable` que já leva o pedido validado: os decks, a configuração, o estilo da IA). Os decks são conferidos **antes** de entrar na fila, para ninguém esperar e depois receber "deck inválido".
- Ordem: Ouro, depois Prata, depois Bronze; dentro de cada nível, ordem de chegada. O nível vem da conta (`Rooms.owner(msg)` e o nível guardado nela, item 162).
- `offer(entry)`: se `Capacity.admits` deixa, executa na hora; senão, entra e recebe a posição.
- `release()`: chamado sempre que uma vaga pode ter aberto (partida fechou, série terminou, sala começou e deixou de ser reserva, limite mudou). Percorre a fila e executa as primeiras que `admits` deixar. Quem tem conta só fica preso na fila acima do teto, então pode ser chamado antes de alguém sem conta que está na frente dele no tempo.
- **Ao ser chamado, a partida começa sozinha**: a mesa recebe o estado normal da partida, como se o pedido tivesse acabado de chegar, com o som de "sua vez".
- Recarregar a página: a mesa recebe um token da fila no `queue` e, ao reconectar, manda `{type:"queue-rejoin", token}`; o lugar fica guardado por 60 s depois da queda (`mesa.fila.volta`).
- Sai da fila: desconectou e não voltou em 60 s, mandou `queue-leave`, ou mandou outro pedido de entrada (o novo substitui o antigo, com a posição do antigo).
- A cada mudança de posição, a mesa recebe a posição nova; a cada 15 s, a estimativa de espera.
- Estimativa: média do tempo entre as últimas 10 vagas que abriram (das 2 últimas horas) × posição; sem dados, "alguns minutos".
- Métricas: `mesa.queue.size` (gauge, por com/sem conta), `mesa.queue.wait` (timer de quem foi chamado), `mesa.queue.left` (counter, por motivo: saiu, desconectou, trocou de pedido).

**Mudanças no `Rooms.java`.**

- `start` e `host` passam por `queue.offer(...)`; `lab-host` passa direto, mas conta como vaga em vez de chamar `solo()`/`host()` direto. O modo de repetição continua passando direto.
- `close()`, o fim da série (`Session.ended` com `matchOver()`), a sala que começa e a mudança de limite chamam `queue.release()`.
- Gauge `mesa.sessions` ganha `state="encerrada"` (série concluída, na tela final) e `state="jogando"` passa a ser `started() && !matchOver()`. **Muda a série histórica do painel**: o Grafana e o item 165 precisam saber que antes da mudança "jogando" incluía a tela final.

**`IdleSweeper` (novo, ou métodos no `Rooms`): as vagas paradas.**

Roda a cada 30 s no `publisher`. Prazos por propriedade, para os testes usarem segundos:

| Caso | Regra | Propriedade (padrão) |
| --- | --- | --- |
| Tela final | `matchOver()` e nenhuma mensagem de jogador desde o fim da série | `mesa.ocioso.telaFinal` (600 s) |
| Contra o computador | `!isRoom()`, jogo em andamento, `seats[0].waitingSince` passou do aviso → manda `idle-warning`; passou do limite → fecha como abandonada | `mesa.ocioso.avisoIa` (780 s), `mesa.ocioso.ia` (900 s) |
| Sala aguardando | `isRoom() && !started()`, a fila tem alguém, criada (ou com o último jogador entrado) há mais do prazo | `mesa.ocioso.sala` (600 s) |

- Ao fechar, a mesa recebe `idle-closed` com o motivo e volta ao início com o aviso. Fecha por `close(s, null)` (sem desistente), e a linha do histórico conta como abandonada.
- Qualquer mensagem do jogador zera o relógio do caso (responde o "Ainda está aí?").
- Métrica: `mesa.idle.closed` (counter, por caso).

**Votação para tirar o ausente (rede).**

- Em cima do `SkipVoteController`: depois de a vez de alguém ser pulada por votação 2 vezes na mesma partida, a próxima votação sobre ele passa a ser "tirar da partida". Mesma regra: maioria dos conectados, o alvo não vota.
- Aprovada: o assento sai como quem concede (o mesmo caminho do `leave` no meio da partida: `seat.conceded`, `abandon(seat)`), e quem foi tirado recebe `idle-closed` com o motivo "removido por votação".

### Protocolo (`src/forge/protocol.ts`, depois `npm run protocol-doc`)

Servidor → mesa:

- `{type:"queue", position, ahead, etaSeconds?, tier:"bronze"|"prata"|"ouro", reason:"limite"|"teto"|"reserva"}`: você está na fila (e cada atualização).
- `{type:"queue-called"}`: sua vez; logo depois chega o estado da partida ou da sala.
- `{type:"queue-left", reason}`: saiu da fila (pedido, trocou, erro).
- `{type:"idle-warning", closesAt}`: "Ainda está aí?"; some quando a pessoa age.
- `{type:"idle-closed", reason:"tela-final"|"ia-sem-jogada"|"sala-parada"|"removido"}`.

Mesa → servidor: `{type:"queue-leave"}` e `{type:"queue-rejoin", token}`. O `queue` leva também o `token` da fila.

A mesa no PC (`godot-table/net/protocol.gd`) recebe as mesmas mensagens.

### Mesa do navegador

- **Tela de espera** (novo, `src/ui/queueScreen.ts`), no lugar do carregamento da partida: "A mesa está cheia", posição, quantas pessoas na frente, estimativa, botão **Sair da fila**, o selo do nível ("Prata: você passa na frente de quem joga sem conta") e, para Bronze, **Entrar com a conta e passar na frente**. Entrar com a conta manda o pedido de novo, agora com o token, e a pessoa vai para o grupo da frente. O visual é decidido com prévias antes de construir.
- **"Ainda está aí?"**: caixa no centro da mesa com a contagem até o fechamento; qualquer clique responde.
- **Fechamento por ociosidade**: volta ao início com o aviso do motivo (no lugar do "A partida terminou").
- **Votação para tirar**: o mesmo componente da votação de pular a vez, com o texto de remoção.

### Mesa no PC

As mesmas quatro telas (`godot-table/`), com o mesmo texto. Sem elas, uma mesa no PC antiga não entende `queue`: o servidor manda `queue` só para clientes que se apresentaram com a versão que entende a fila (`hello`), e as antigas recebem a recusa "A mesa está cheia. Tente de novo em alguns minutos." como `error`.

### Área de admin

- Aba Partidas (ou uma nova, Capacidade): os dois limites com campo para mudar, quantas vagas ocupadas, a fila (quantos com e sem conta, a espera mais longa) e quantas vagas paradas cada regra fechou hoje.
- Rotas: `GET capacidade` → `{limite, teto, ocupadas, fila:{conta, semConta, esperaMaisLonga}}`; `PUT capacidade {limite, teto}` (teto ≥ limite ≥ 1) → grava e chama `queue.release()`.

### Grafana

Seção **Capacidade**: vagas ocupadas × limite × teto, tamanho da fila (com e sem conta), espera (p50 e p95), quem saiu da fila, vagas paradas fechadas por caso. Alerta quando a fila tiver gente por mais de 30 minutos seguidos.

## Fases

Cada fase é um commit (ou mais) e só passa para a próxima com os testes verdes.

### Fase 1: métricas (sem nada visível para o jogador)

- `state="encerrada"` no `mesa.sessions` e "jogando" sem a tela final; painel ajustado.
- CPU por partida: somar `ThreadMXBean.getThreadCpuTime` dos threads de cada partida (o laço do jogo do Forge e os que a IA usa) e publicar `mesa.match.cpu.seconds` ao fechar, por formato, modo e quantas pessoas; anotar também no histórico (`MatchHistory`).
- Gauge de vagas ocupadas (`Capacity.occupied`, já com a regra nova).
- Consertar o cAdvisor para mostrar cada container (hoje só a máquina inteira).

**Feita em 03/12/2026** (branch `desempenho-servidor`):

- `mesa.sessions` ganhou `state="encerrada"` (a tela final), e `jogando` passou a ser só a partida em jogo. O painel mostra a tela final à parte e anota a data da mudança.
- **CPU por partida pelo JFR, não pelo `ThreadMXBean`** (decidido no mesmo dia): a IA do Forge pensa em threads de vida curta, uma `Game AI Eval` nova a cada decisão (`AiController`) e um grupo de threads a cada ataque (`AiAttackController`), todas criadas pela thread do jogo e encerradas em milissegundos. A CPU de uma thread some quando ela morre, então ler a CPU de cada thread de tempos em tempos perderia justamente o pensamento do bot. `MatchCpu` liga o perfilador do Java (`jdk.ExecutionSample` a cada 20 ms, mais `jdk.ThreadStart` com a thread que criou cada uma e `jdk.ThreadEnd`). A thread do jogo se liga à partida no começo de cada jogo (o `startGameHook`), e cada amostra vai para a partida da thread ou de quem a criou, até 4 níveis. A cada 5 s, a CPU do processo nesse intervalo é dividida pela parte das amostras de cada partida, e o que não é de partida nenhuma (rede, painel, `BridgeEDT`) fica de fora. O estado montado no `BridgePublisher` é medido à parte, exato, em volta do `tick` de cada partida.
- Métricas: `mesa.match.cpu.used` (contador, somado enquanto a partida joga: a taxa é quantos núcleos cada tipo usa) e `mesa.match.cpu` (resumo da partida inteira, quando a série acaba), as duas por formato, modo e pessoas na mesa (`1` a `4`, `5+`). O histórico ganhou `cpu` (segundos). `-Dmesa.cpuPartida=false` desliga; sem o JFR na JRE, as partidas ficam sem a CPU e nada mais muda.
- Limites: a amostragem é estatística (num teste, ~43% dos intervalos de uma thread ocupada viraram amostra), mas a divisão pela parte das amostras corrige a escala, e a soma bate com a CPU do processo. A coleta de lixo entra dividida na mesma proporção; a compilação do Java (JIT) é descontada da CPU do processo antes da divisão, porque logo depois de subir ela iria toda para as primeiras partidas (na conferência local, a primeira partida deu 38 s de CPU em 15 s de jogo; com o desconto, 1,3 s, igual às seguintes). Os primeiros instantes de cada jogo (o mulligan do computador), antes do gancho, ficam com a partida anterior da thread, que já fechou e não conta.
- Grafana, seção nova **Custo das partidas**: núcleos por tipo de partida contra a ponte inteira, núcleos por partida em jogo, CPU média de uma partida inteira e as vagas ocupadas com a tela final.
- cAdvisor: `privileged: true` e `/dev/kmsg` no `docker-compose.yml`, como o README já sugeria; falta conferir no ar, depois do deploy, se os gráficos por container voltaram.
- Ficaram para a sonda de carga (parte 1 do item 165): bytes mandados e estados montados por partida, e a memória por partida.

### Entre a fase 1 e a fase 2: peso dos bots

Fora desta spec, no item 165 do `ROADMAP.md` ("Peso dos bots em 3 níveis") e nas partes 2 e 3 do item 124: o peso Pesado, Médio ou Leve pelo estado do servidor, com piso pelo nível de conta, a pausa do Forge fora do servidor e o teto do turno do bot (5 s de pensamento no mesmo turno; depois, o resto do turno no Leve). A CPU por partida da fase 1 mede o ganho, de antes para depois.

**Feito em 03/12/2026** (`BotWeight`, detalhes no item 165 do `ROADMAP.md`). Medido em 03/12/2026 (local, Commander com 3 bots e sempre os mesmos 3 decks prontos, a pessoa passando a vez, 20 turnos, a CPU por partida da fase 1): **Pesado 2,25 s de CPU por turno** (82 s para os 20 turnos; o teto de 5 s entrou 3 vezes), **Médio 1,76 s** (−22%, 53 s) e **Leve 0,75 s** (−67%, 34 s). O Leve corta dois terços, como o estudo previa; o Médio corta menos que o esperado. Uma rodada de cada; a produção, com a CPU por partida, confirma.

### Fase 2: vagas paradas

Tela final, contra o computador sem jogada (com o "Ainda está aí?"), sala parada (só com a fila ligada, então a regra entra desligada até a fase 3) e a votação para tirar. Novidades nas duas mesas, prints e cenário no Laboratório para a votação. Depois do deploy, o admin publica o comunicado "Partidas paradas agora liberam espaço" (ver "Avisos para os jogadores").

**Feita em 03/12/2026** (branch `desempenho-servidor`):

- Servidor: `IdleSweeper` passa pelas partidas a cada 5 s (ou menos, com prazos curtos) no `publisher`. O relógio conta desde o último sinal da pessoa (`Seat.heardAt`: qualquer jogada, ação ou volta à partida; o `ping` do medidor de FPS, o `hello` e as `preferences`, que a mesa manda sozinha, não contam). Contra o computador, só enquanto a mesa espera uma decisão dela (`Seat.waitedNow`), e quem caiu fica com o prazo de reconexão (`mesa.grace`). A tela final conta desde o fim da série (`MatchRecorder.seriesEndedAt`) ou a última ação depois dele. O aviso vai no estado da partida (`idle: {closesInMs}`), e a contagem corre na mesa; `idle-ack` responde. Ao fechar, quem joga recebe `{type:"idle-closed", reason}` e quem assiste o `gone` de sempre (`Rooms.closeIdle`). Métrica `mesa.idle.closed` por caso. Prazos de teste em milissegundos (`IdleSweeper.deadlines`, `Rooms.sweepIdle`).
- A sala parada ficou para a fase 3: sem a fila, a regra não tem como ligar.
- Votação para tirar: o `SkipVoteController` conta as vezes puladas por votação de cada assento na partida (as do turno de quem caiu e as da vez de quem demora); a partir de 2, a votação seguinte é para tirar (`vote.remove`, `vote.skipped` no estado). Aprovada, a saída do assento é feita pelo publicador fora das travas da votação (`takeRemoval` → `Rooms.removeByVote`, na ordem Rooms → Session), como quem concede, e ele recebe `idle-closed` com `removido`. Teste de partida `test-skip-remove.mjs`.
- Mesa do navegador: o "Ainda está aí?" na janela do centro (a mesma da votação, `voteDialog.ts`, com a contagem em `tableTopBar.ts`), a votação para tirar com o texto aprovado e a janela de partida encerrada no centro da tela inicial (`idleClosedDialog.ts`), com "Jogar de novo" quando faz sentido.
- Sem cenário no Laboratório para a votação: ela depende de esperar a vez de alguém passar de 2 minutos três vezes, o que a mesa montada não reproduz.

### Entre a fase 2 e a fase 3: vez de pensar dos bots

Decidido em 04/12/2026, ao reavaliar a fase 3 (abaixo): no máximo uma decisão de computador por núcleo ao mesmo tempo, no servidor inteiro (`mesa.bots.simultaneos`), e as outras esperam na ordem de chegada. Com o servidor cheio, só os computadores ficam mais lentos, em vez de todas as mesas. Detalhes e tarefas no item 165 do `ROADMAP.md` ("Vez de pensar dos bots").

- `BotThinking`: a vez é de cada jogo, não de cada thread, porque o pensamento do bot roda também nas threads que a do jogo cria (a avaliação das jogadas, o ataque); uma decisão dentro de outra do mesmo jogo usa a vez que o jogo já tem, e as cópias que a IA simula (`isSimulationCopy`) nunca pedem a vez. O jogo que passa a esperar uma pessoa (`MatchLifecycle.awaitInput`, `QuestionBroker`) devolve a vez. Espera acima de `mesa.bots.esperaMaxMs` (30 s) pensa sem a vez, para um erro nunca parar os bots do servidor inteiro.
- `BotPlayer`: o jogador de IA do Forge, igual em tudo, com o controlador pedindo a vez na jogada com prioridade (`chooseSpellAbilityToPlay`), no ataque e no bloqueio, antes de o Forge abrir o prazo de pensamento (`AITimeoutTracker.begin`): esperar a vez não tira tempo do bot.
- O teto de 5 s do turno (`BotWeight.Pace`) não conta a espera da vez, como não conta a espera por uma pessoa.

**Feita em 04/12/2026** (`BotThinkingTest`). Medida no mesmo dia (local, 2 núcleos, 6 Commanders contra 3 bots Pesado): o `tick` médio caiu de 28 para 14 ms e o eco p95 de 45 para 11 ms; os bots esperaram 137 ms por decisão em média e quase não bateram mais no teto do turno (6 vezes contra 84). Números no item 165.

### Fase 3: fila

**Reavaliada em 04/12/2026, antes de implementar.** Os números que a sustentam (saturação em ~12 partidas, ~0,15 núcleo por Commander contra o computador, X = 10 e teto = 12) foram medidos com os jogos fantasmas rodando: depois que a pessoa desistia ou saía do Commander contra 3 computadores, eles seguiam jogando entre si por horas, gastando CPU sem aparecer na contagem de partidas (corrigido na 0.272.0). Às 6h de 04/12, com 1 partida, a CPU de produção estava em 89%. Decidido: a fila espera alguns dias de medição em produção, depois do deploy da 0.268.0 à 0.272.0 e da vez de pensar dos bots, com a CPU por partida da fase 1. Com esses números, decidir também se a fila conta partidas ou bots (de preferência pelo peso de cada um: a sala só com pessoas quase não pesa, e o Commander contra 3 bots pesa três vezes o duelo contra 1) e se o Médio fica mais leve (hoje corta só 22%).

`Capacity`, `MatchQueue`, protocolo, telas nas duas mesas, área de admin, painel e alerta. Novidades nas duas mesas, com print da tela de espera. Depois do deploy, o admin publica o comunicado "Fila de espera quando a mesa estiver cheia" e fixa a informação "Como funciona a fila" (ver "Avisos para os jogadores").

### Avisos para os jogadores (rascunhos)

Publicados pelo admin no painel de avisos (item 159), **só depois** do deploy de cada fase, para o painel não prometer o que ainda não está na mesa. O comunicado geral "Estamos melhorando o servidor" está em `docs/spec-painel-avisos.md`. Títulos até 80 caracteres e textos até 1.000; revisar os números se os limites mudarem na área de admin.

**Antes de cada deploy (fases 2 e 3):** o aviso do servidor que já existe (a faixa, com horário), porque reiniciar derruba as partidas abertas:

> Reinício do servidor às 6h para melhorias de desempenho. Partidas abertas nesse horário serão encerradas.

**Fase 2, comunicado:**

> **Partidas paradas agora liberam espaço**
>
> Para sobrar lugar para quem quer jogar: a tela de resultado fecha depois de 10 minutos sem ação. Contra o computador, se você ficar 13 minutos sem jogar, a mesa pergunta "Ainda está aí?"; sem resposta, a partida termina aos 15. Em rede, quem tiver a vez pulada 2 vezes pode ser tirado da partida por votação dos outros jogadores. Pensar numa jogada não conta: o tempo só corre quando a mesa está esperando você.

**Fase 3, comunicado:**

> **Fila de espera quando a mesa estiver cheia**
>
> Quando o servidor chegar ao limite, novas partidas contra o computador e novas salas entram numa fila, em vez de deixar todo mundo lento. Quem já está jogando nunca é afetado, e entrar na sala de um amigo, voltar à partida, revanche e assistir não esperam. A partida começa sozinha, com som, quando chegar a sua vez.

**Fase 3, informação fixada:**

> **Como funciona a fila**
>
> Sem conta, você espera a partir de 10 partidas abertas. Com conta, só quando a mesa enche de vez, e na frente de quem está sem conta. Na tela de espera você vê sua posição e a estimativa, e pode entrar com a conta para passar na frente. Se recarregar a página, seu lugar fica guardado por 1 minuto.

(Se o X for mudar com frequência, tirar o "10" do texto: "Sem conta, você espera quando a mesa está movimentada.")

## Limite de bots por mesa (próximo passo, depois do peso dos bots)

Decidido em 03/12/2026 que entra em breve; a tabela e os limites saem dos números da fase 1 e da sonda de carga.

**Por quê.** Pela medição, a partida de Commander com 3 bots custa ~0,15 núcleo e a de 4 pessoas ~0,06: quase toda a diferença é o pensamento dos bots. O peso dos bots corta o custo de cada bot (o Leve corta dois terços); o limite corta quantos bots pensam ao mesmo tempo. Com o item 158, os lugares que não podem virar bot ficam para pessoas, o que também leva gente para as partidas em rede, que pesam menos.

**As três validações**, lidas a cada pedido de bot:

1. **CPU** da ponte (a mesma do `ServerStatus`).
2. **Partidas em jogo** (`Capacity.occupied`, sem a tela final).
3. **Nível do jogador** (item 162): Bronze, Prata ou Ouro; numa mesa com mais de uma pessoa, o maior.

Proposta de partida, a acertar (máximo de bots por mesa):

| Carga | Bronze (sem conta) | Prata | Ouro |
| --- | --- | --- | --- |
| Folgada | sem limite (até 3) | sem limite | sem limite |
| Movimentada | 1 | sem limite | sem limite |
| Cheia | 1 | 1 | sem limite |

"Folgada", "movimentada" e "cheia" podem ser o próprio estado do servidor (que já junta CPU e vagas) ou limites próprios de CPU e de partidas, ajustáveis na área de admin; a decidir com os números.

**Onde vale.** Em todo lugar que vira bot: a sala criada com o padrão do item 158 (você + 3 bots, que sai com menos bots se a carga pedir), trocar um lugar de Pessoa para Bot, o Completar com bots e o Começar; no modo antigo (`start`, mesa no PC até ser adaptada), ao começar. A partida já começada não muda.

**Servidor.** `BotLimit.java` (novo): `allowed(levels)` devolve quantos bots a mesa pode ter agora e o motivo; os limites ficam em `/data/limite-bots.json`, mudados pela área de admin sem reiniciar. Recusa com motivo `limite-bots` em `mesa.requests.rejected`; métricas `mesa.bots.limited` (por motivo: CPU, partidas, nível) e `mesa.bots.live` (bots em jogo). Contra o vaivém, como no peso dos bots: o limite aperta na hora e só afrouxa depois de alguns minutos calmos.

**Protocolo.** O estado da sala leva quantos lugares de bot ainda cabem e o motivo, para a mesa desabilitar o lugar antes do clique.

**Mesas.** Na sala do item 158, o lugar que não pode virar bot fica indisponível com a explicação e os atalhos (entrar com a conta, convidar, salas públicas). Novidade nas duas mesas, com print.

**Testes.** `BotLimitTest`: por CPU, por partidas, por nível, maior nível da mesa, afrouxar só depois do tempo calmo; Completar com bots e Começar respeitando o limite; partida começada sem mudança.

## Testes

- Servidor (`forge-bridge/src/test/java/...`):
  - `CapacityTest`: o que conta como vaga (em jogo, sala aguardando, tela final, repetição); `admits` com e sem conta; gravar e ler `/data/capacidade.json`.
  - `MatchQueueTest`: ordem (conta na frente, depois chegada); chamar quando a vaga abre; sair ao desconectar e com `queue-leave`; pedido novo substitui o antigo; deck inválido recusado antes de entrar; `rejoin`, `join`, revanche e assistir nunca entram; mudar o limite chama quem cabe.
  - `IdleSweeperTest` com prazos de segundos: cada um dos três casos fecha, o aviso chega antes, qualquer mensagem zera o relógio; sala parada não fecha sem fila.
  - Votação para tirar: abre depois de N pulos, aprovada tira o assento como desistente, a partida segue com os outros.
- Mesa: testes das telas novas com `tests/fixtures` e `window.fixture` (tela de espera em cada estado, aviso de ociosidade, fechamento).
- Carga: um script que abre N conexões pedindo partidas contra o computador com o limite baixo (X = 2) no servidor local e confere a fila, a ordem e a chamada.

## Riscos

- **Fila que não anda**: se as partidas forem longas, quem está sem conta pode esperar muito. A estimativa e o botão de entrar com a conta mitigam; o painel mostra a espera mais longa e o alerta avisa.
- **Contagem errada trava todo mundo**: um erro em `occupied` pode deixar a fila parada com vagas livres. `release()` também roda a cada 30 s junto do `IdleSweeper`, e o admin pode subir o limite na hora.
- **Fechar partida de quem estava jogando**: os prazos de ociosidade usam a espera do Forge pela decisão da pessoa, não o tempo sem clique, então pensar muito numa jogada não fecha a partida antes do aviso.
- **Série histórica do painel muda** com o `state="encerrada"`: anotar a data no painel.
- **Mesas antigas**: a mesa do navegador se atualiza sozinha; a mesa no PC antiga recebe a recusa em texto.

## Decisões em aberto

1. ~~Monte Carlo~~: resolvido em 03/12/2026 pelo peso dos bots em 3 níveis (item 165).
2. **Visual da tela de espera, do "Ainda está aí?" e do aviso de fechamento**: com prévias, antes de construir. Decidido em 03/12/2026 com prévias, para o "Ainda está aí?" e o fechamento: o "Ainda está aí?" numa janela no centro da mesa, no estilo da votação (escurece a mesa, toca o aviso), com "Continuar jogando"; o aviso de fechamento numa janela no centro da tela inicial, com "Voltar ao início" e "Jogar de novo" (só "Entendi" quando jogar de novo não faz sentido); e o texto da votação para tirar como proposto. A tela de espera da fila fica para a fase 3.

## Depois desta spec

- Limite de bots por mesa (seção acima), logo depois do peso dos bots medido em produção.
- Com o ganho do peso dos bots medido (sonda `AiSpeedProbe` e CPU por partida da fase 1), subir X e o teto.
- Painel de avisos com o selo do estado do servidor (item 159), que usa a `Capacity` desta spec.
- Teste de carga e relatório da parte 1 do item 165.
- Máquina maior ou mais de um servidor (item 160), só se a CPU continuar no limite.

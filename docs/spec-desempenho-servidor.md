# Spec: Fila de espera e vagas paradas (desempenho do servidor)

Data: 2026-12-03. Plano e histórico das decisões: item 158 do `ROADMAP.md`.

## Objetivo

Impedir que o servidor do jogo passe do ponto em que todas as mesas ficam lentas, sem derrubar quem já está jogando:

1. Medir em produção quanto cada partida custa e separar as partidas em jogo das que já acabaram.
2. Pôr uma fila de espera para quem joga sem conta quando a máquina está cheia.
3. Liberar as vagas que ninguém está usando (tela final, partida contra o computador abandonada, sala parada, jogador ausente em rede).

A IA com menos Monte Carlo, que é o que mais sobe a capacidade, é a parte 3 do item 124 e vem logo depois desta spec (ver "Depois desta spec").

## Por que agora: a medição de 03/12/2026

Dados do Prometheus de produção (últimos 14 dias e o pico de 03/12, das 13h às 17h30), detalhes no item 158:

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
- **Ordem** (revista no mesmo dia): primeiro os avisos para os jogadores (item 159, com a contagem de vagas ocupadas da fase 1), para terem paciência enquanto a otimização é feita; depois as fases desta spec (métricas, vagas paradas, fila); depois o Monte Carlo; máquina maior só se não bastar.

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
- Gauge `mesa.sessions` ganha `state="encerrada"` (série concluída, na tela final) e `state="jogando"` passa a ser `started() && !matchOver()`. **Muda a série histórica do painel**: o Grafana e o item 158 precisam saber que antes da mudança "jogando" incluía a tela final.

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

### Fase 2: vagas paradas

Tela final, contra o computador sem jogada (com o "Ainda está aí?"), sala parada (só com a fila ligada, então a regra entra desligada até a fase 3) e a votação para tirar. Novidades nas duas mesas, prints e cenário no Laboratório para a votação.

### Fase 3: fila

`Capacity`, `MatchQueue`, protocolo, telas nas duas mesas, área de admin, painel e alerta. Novidades nas duas mesas, com print da tela de espera.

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

1. **Monte Carlo (próxima spec)**: a decisão B do item 124 (modo de celular nos estilos atuais e a força máxima num estilo à parte, recomendado; manter; ou desligar).
2. **Visual da tela de espera, do "Ainda está aí?" e do aviso de fechamento**: com prévias, antes de construir.

## Depois desta spec

- IA com menos Monte Carlo (item 124, parte 3), com a sonda `AiSpeedProbe` e a CPU por partida da fase 1 mostrando o ganho; depois, subir X e o teto.
- Painel de avisos com o selo do estado do servidor (item 159), que usa a `Capacity` desta spec.
- Teste de carga e relatório da parte 1 do item 158.
- Máquina maior ou mais de um servidor (item 160), só se a CPU continuar no limite.

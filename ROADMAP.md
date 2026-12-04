# Próximas funcionalidades

Os itens concluídos (✅) e descartados (❌) ficam em `docs/roadmap-feito.md`, com o mesmo número. Ao concluir um item, mova a seção inteira para lá. Item novo recebe o número seguinte ao maior dos dois arquivos.

## 7. Visual mais parecido com o MTG Arena

A mesa já segue a ideia do Arena, mas os modais e painéis ainda parecem de site: caixas com borda dourada fina, fundo escurecido uniforme e muito texto. No Arena, o foco vai para as cartas, e o fundo some de um jeito mais teatral.

- [x] Modais que escurecem o fundo (escolha de cartas, revelar, cemitério/exílio, pilha, resultado): fundo com vinheta e desfoque leve da mesa, em vez de uma camada preta chapada; entrada animada.
- [x] Nas escolhas de cartas, as cartas grandes e soltas sobre o fundo escuro, sem "caixa" em volta; título curto em cima e botões grandes embaixo, centralizados.
- [x] Carta escolhida com brilho e leve elevação (como no Arena), em vez de só a borda.
- [x] Saída animada dos modais (a janela de escolha respondida some com a vinheta e a caixa descendo um pouco).
- [x] Botões principais no estilo do Arena: forma, cor e brilho consistentes entre "OK", "Confirmar", "Passar" e "Fim de turno".
- [ ] Revisar painéis menores (caixa de ação, seletor de ataque, barra de escolha recolhida) para seguir a mesma linguagem.

## 8. Animações mais parecidas com o MTG Arena

Hoje as animações mostram o que aconteceu, mas são discretas e parecidas entre si: uma cópia da carta desliza, a carta pisca e some. No Arena, cada tipo de jogada tem um movimento próprio, com peso e impacto, sem atrasar o jogo.

- [ ] Conjurar: a carta sai da mão, cresce no centro da mesa por um instante e vai para a pilha; ao resolver, desce até o campo (ou vai para o cemitério) com um leve impacto.
- [x] Ataque: criaturas avançam inclinadas na direção do defensor; no dano, um golpe rápido com tremor e o número de dano saltando no alvo. (Feito no item 97.)
- [x] Bloqueio: o bloqueador desliza até a frente do atacante, com a ligação entre os dois bem visível. (Feito no item 97.)
- [x] Dano e morte: carta treme e escurece ao receber dano letal, depois se desfaz em direção ao cemitério. (Feito no item 15, letal, e no item 16, destruída.)
- [x] Vida do jogador: o número conta para cima ou para baixo, com cor e um pulso no retrato.
- [x] Terreno e fichas: entram com um "assentar" curto no campo; fichas aparecem com brilho.
- [x] Virar e desvirar com rotação suave e um pouco de peso, em vez de troca seca. (Feito no item 16.)
- [x] Gatilhos e habilidades: brilho na carta de origem e um feixe até o alvo, quando houver. (Feito no item 16.)
- [x] Manter o ritmo: nada pode segurar a vez do jogador; respeitar "reduzir movimento" do sistema e o modo acelerado.
- [ ] Conferir desempenho no celular (sem travar com muitas cartas na mesa).

## 10. Cache das imagens do Scryfall (sob demanda, com CDN)

Hoje cada aparelho baixa as imagens das cartas direto do Scryfall (`cards.scryfall.io`, endereços em `src/cards.ts`), e o service worker do PWA não guarda essas imagens. Cada partida e cada visita ao construtor de decks repete os downloads, e o Scryfall pede para os apps guardarem as imagens em vez de buscá-las de novo.

A ideia é um cache que se forma **aos poucos, só com as imagens que alguém de fato pediu**: nada de baixar a coleção inteira de uma vez. O objetivo é usar menos o Scryfall: ele fica como segunda escolha.

Decidido em 15/11/2026: o cache é o `proxy_cache` do nginx (`deploy/nginx.conf`), não código na ponte; o endereço espelha o caminho do Scryfall em `/scryfall/<tamanho>/<face>/a/b/<id>.jpg` (`/cartas/` já é da arte própria da mesa), então a mesa só troca o começo do endereço e o verso das cartas de duas faces vem junto (`src/scryfallMirror.ts`); a CDN é a Cloudflare no plano gratuito num domínio só para as imagens, `img.mesao.online` (o Free não aceita só um subdomínio do `kassio.site` sem levar o domínio, e levar o jogo inteiro para um domínio novo deixaria para trás os decks guardados no aparelho), ligado pela variável `IMAGENS_URL` no Coolify, que entra no build (passo a passo no `README.md`); se uma imagem não carrega pelo cache, a mesma imagem é pedida direto ao Scryfall.

- [x] Endpoint de imagem no nosso servidor: `/scryfall/…` no nginx busca no Scryfall na primeira vez, guarda no volume `scryfall-cache` e devolve; nas seguintes, devolve a cópia guardada (`X-Cache: MISS`/`HIT`). Só aceita `small`, `normal` e `art_crop`, frente ou verso, e ids no formato do Scryfall; qualquer outro caminho dá 404, então não vira um proxy aberto.
- [x] Cache longo para a CDN (`Cache-Control: public, max-age=31536000, immutable`, só nas respostas de sucesso). A imagem só chega à CDN depois que alguém a pediu ao menos uma vez.
- [x] Host das imagens configurável no build (`IMAGENS_URL` → `VITE_IMAGENS_URL`), com CORS no nginx e a volta ao Scryfall valendo também para ele.
- [ ] Ligar a Cloudflare em `img.mesao.online` (DNS, domínio no Coolify, regra de cache para `/scryfall/*`) e pôr `IMAGENS_URL` no Coolify, seguindo o `README.md`.
- [ ] Abrir a mesa também em `mesao.online`, sem tirar o `mtg.kassio.site` (DNS na Cloudflare, domínio no Coolify, origem no OAuth do Google), seguindo "Segundo domínio" no `README.md`.
- [x] Sem importação em massa: nenhum job de pré-carga nem varredura dos bulk data do Scryfall. O cache cresce só com o uso real (a pré-carga das imagens de um deck importado, que já existia, passa pelo cache).
- [x] Respeitar o Scryfall: uma busca só por imagem ainda não guardada, mesmo com várias mesas pedindo ao mesmo tempo (`proxy_cache_lock`), `User-Agent` identificado e a cópia guardada continua valendo se o Scryfall falhar (`proxy_cache_use_stale`). Não há fila por segundo: a busca de imagens no `cards.scryfall.io` não tem limite de requisições (o limite do Scryfall é na API), e o limite por IP do endpoint segura os excessos.
- [x] No frontend, os endereços de `cards.scryfall.io` passam pelo cache (as cartas novas ao chegar do Scryfall, as guardadas no IndexedDB ao abrir a mesa) e, se a imagem não carrega, a mesa a pede direto ao Scryfall (`<img>` e o voo da carta na GPU). Os fundos em CSS (retratos, capas dos decks, tapete) não têm essa volta: se o nginx estiver fora do ar, o site inteiro também está.
- [x] Terrenos básicos da série Nyx e fichas (as da partida e as escolhidas no deck) vinham por `api.scryfall.com/…?format=image` (um redirecionamento): viram `/scryfall/cards/<tamanho>/<série>/<número>[/back]`, que o nginx guarda no mesmo cache, seguindo ele mesmo o redirecionamento por uma rota interna (só números simples; os com ★ continuam direto na API). As da partida são trocadas ao ler a mensagem do servidor (`parseServerMessage`).
- [x] Dados das cartas (texto, tradução e endereços das imagens) guardados no IndexedDB em vez do localStorage, para não disputar espaço com os decks; o que estava no localStorage passa para lá sozinho.
- [x] No aparelho: regra de cache do service worker para as imagens (CacheFirst, com limite de quantidade e de idade), para quem já viu uma carta não baixar de novo nem pela CDN.
- [x] Limpeza: até 5 GB no servidor; a imagem que fica 90 dias sem ser pedida sai, e com o disco cheio saem as menos usadas (`max_size` e `inactive` do `proxy_cache_path`).
- [ ] Métricas de acerto do cache e de buscas ao Scryfall no painel do Grafana (o nginx ainda não tem exportador; por ora, o `X-Cache` na resposta).
- [ ] Limites por IP de verdade atrás do proxy do Coolify e da Cloudflare (`real_ip` no nginx), que hoje veem o IP do proxy: vale para todos os limites, ver o item 19.
- [ ] Conferir os termos de uso de imagens do Scryfall e da Wizards antes de publicar.

## 11. Escolher como as cartas aparecem (imagem inteira ou arte com layout próprio)

Hoje a mesa mostra a imagem inteira da carta do Scryfall (`face()` em `src/ui/forgeTable.ts`). Em telas pequenas o texto impresso fica ilegível, e a imagem inteira pesa mais para baixar. Já existe um layout de texto montado pela mesa (`faceHTML`), usado quando não há imagem; ele pode virar uma opção de verdade.

- [x] Nova opção em **Opções** da partida (junto de sons e passar automaticamente): "Aparência das cartas" com **Imagem completa** (como hoje) e **Arte e texto** (layout próprio). Fica salva no aparelho e vale na hora, sem recarregar.
- [x] Layout próprio: arte recortada do Scryfall (`art_crop`) no topo, com nome, custo de mana em símbolos, linha de tipo, texto de regras em português (o que a mesa já busca) e poder/resistência ou lealdade, na moldura da cor da carta.
- [x] Texto legível no tamanho da mesa: no campo, mostrar só nome, custo e P/R (o texto completo fica no inspetor); na mão e no inspetor, o texto inteiro, reduzindo a fonte quando for longo.
- [x] Casos especiais já cobertos: planeswalkers (lealdade), terrenos básicos (só a arte), cartas viradas para baixo (verso), fichas sem arte do Scryfall (ficam com a imagem completa).
- [ ] Cartas de duas faces e sagas: hoje usam a arte e o texto da face principal; mostrar a face visível e o layout de capítulos.
- [x] Manter marcadores, selos de custo, brilhos de jogável/alvo/atacando e animações funcionando igual nos dois modos.
- [x] Vale para toda a partida (mesa, mão, pilha e janelas de escolha); o inspetor continua com a imagem completa.
- [x] Combina com o cache de imagens (item 10): `art_crop` é bem menor que a imagem inteira.

## 15. Efeitos de dano no estilo do Arena

Hoje o dano aparece como um número vermelho sobre a vida do jogador e um contorno vermelho na criatura. Não dá para ver de onde veio o dano, se foi combate ou mágica, nem as palavras-chave que mudam o resultado (atropelar, toque mortífero, vínculo com a vida). No Arena cada golpe tem origem, trajeto e impacto, e o número salta no alvo.

Fonte dos dados: cada dano chega como evento `damage` da ponte (um por fonte e alvo, na ordem em que o Forge o causa, com o quadro público da mesa naquele instante). A ponte passa a dizer no próprio evento se é combate, em qual etapa (iniciativa ou normal), se é excesso de atropelar, se a fonte tem toque mortífero, vínculo com a vida, infectar ou murchar, se o alvo é planeswalker e se a fonte é comandante. Ganho e perda de vida chegam como `life-changed`. Teste no laboratório de efeitos (item 18).

- [x] Dano direto (mágica ou habilidade): projétil com rastro da fonte (carta no campo, ou a carta que está resolvendo) até o alvo — criatura, jogador ou planeswalker — e impacto no ponto de chegada. Dados: `damage` com `combat: false`; a fonte é `sourceId`/`card`.
- [x] Dano de combate: o atacante avança até o bloqueador ou até o retrato do defensor e volta, com impacto no alvo; o bloqueador revida no atacante. Dados: `damage` com `combat: true`.
- [x] Número flutuante de dano sobre o alvo (vermelho), com tamanho maior para dano grande. Dados: `delta` do `damage`.
- [x] Atropelar (trample): o golpe atinge o bloqueador e o excesso segue até o jogador num segundo trajeto, marcado como "Atropelar". Dados: `damage` com `trample: true` quando o atacante bloqueado causa dano ao jogador ou planeswalker atacado.
- [x] Golpe duplo (double strike): dois golpes, um na etapa de iniciativa e outro na normal, com selo "1º golpe"/"2º golpe". Dados: `step: "first-strike" | "regular"` e `doubleStrike: true`.
- [x] Iniciativa (first strike): o golpe da etapa de iniciativa sai antes e marcado, sem esperar o revide. Dados: `step: "first-strike"`.
- [x] Toque mortífero (deathtouch): impacto com marca própria (caveira) na criatura atingida, mesmo com 1 de dano. Dados: `deathtouch: true` (o Forge já informa o tipo de dano).
- [x] Vínculo com a vida (lifelink): número verde "+N" subindo do retrato de quem controla a fonte, logo depois do golpe. Dados: `lifelink: true` no `damage` e o `life-changed` positivo que vem em seguida.
- [x] Ganho de vida em geral: "+N" verde no retrato. Dados: `life-changed` com `delta` positivo.
- [x] Infectar e murchar (infect/wither): em vez de número de dano, o alvo recebe marcadores −1/−1 (criatura) ou veneno (jogador), com cor e ícone próprios. Dados: `infect: true` (jogador) e `wither: true` (criatura, inclusive dano de infectar em criatura).
- [x] Dano a planeswalker: projétil ou golpe até o planeswalker e a lealdade caindo em número flutuante. Dados: o Forge não avisa dano a planeswalker como dano, só a lealdade caindo; a ponte transforma essa queda em `damage` com `loyalty: true` quando ela acontece no dano de combate ou durante a resolução de outra carta.
- [x] Dano prevenido (escudo): domo transparente sobre o alvo, o número riscado e o selo "Prevenido". Dados: o Forge não avisa; a ponte vê o escudo de prevenção ("previna os próximos N") diminuir e manda `damage` com `prevented: true`. Prevenções sem escudo (Neblina e afins) ainda não aparecem.
- [x] Dano dividido entre vários alvos: vários projéteis saindo juntos da mesma fonte, cada um com seu número e o selo "Dividido". Dados: vários `damage` seguidos da mesma fonte, fora do combate, saem juntos da fila.
- [x] Dano a si mesmo (dor: Sol Ring de dor, terrenos de dor, Phyrexian): o golpe "volta" para o próprio retrato, sem trajeto longo. Dados: `damage` em que o alvo é quem controla a fonte.
- [x] Dano de comandante (Commander): o comandante avança com aura dourada, a coroa se estampa no retrato (e se parte em vermelho no golpe que chega a 21) e voa até o contador "Dano x/21", que conta do número de antes até o de agora; de 15 em diante, o contador pulsa em vermelho. Dados: `commander: true`, `commanderId` e `commanderTotal` no `damage` de combate, e `commanderDamage` no quadro de cada passo.
- [x] Letal: criatura com dano igual ou maior que a resistência (ou com toque mortífero) treme e escurece antes de ir ao cemitério; jogador chegando a 0 de vida tem um impacto maior. Dados: `lethal: true` no `damage` (calculado pela ponte com a resistência e o dano marcado).
- [x] Tremor leve da mesa em dano grande (5 ou mais, ou letal no jogador).
- [x] Respeitar "reduzir movimento" do sistema: sem projéteis nem tremor, só o número e o destaque no alvo.
- [x] Som próprio para cura, veneno (e −1/−1), escudo e carta destruída; golpe e projétil usam os sons de impacto que já existiam.
- [ ] Conferir desempenho no celular com combates grandes (muitas criaturas atacando ao mesmo tempo).

## 19. Limite de requisições (rate limit) nos pontos sensíveis

Hoje nada limita quantas vezes um mesmo cliente pode abrir conexões ou pedir operações caras. Cada partida roda o Forge inteiro na ponte (memória e CPU), a importação por link busca o deck no Moxfield ou no Archidekt a partir do nosso servidor, e o cache de imagens (item 10) vai buscar no Scryfall. Um cliente com defeito, um script ou alguém mal-intencionado pode derrubar a ponte, esgotar a máquina ou fazer os serviços de fora bloquearem o nosso IP.

A ideia é limitar **por IP (e por conexão, quando fizer sentido)** cada ponto que gasta recurso de verdade, com folga para o uso normal e uma mensagem clara em português quando o limite for atingido, sem derrubar a partida de quem está jogando.

- [ ] Levantar os pontos sensíveis e quanto cada um custa: abrir conexão em `/ws`, criar sala e começar partida (sobe um jogo do Forge), entrar em sala (busca pelo código), validar deck, importar deck por link (busca externa), mensagens dentro da partida, `/metrics` e `/health`, e o endpoint de imagens do item 10.
- [x] nginx: `limit_conn` e `limit_req` por IP em `/ws` (novas conexões por segundo e conexões abertas ao mesmo tempo), com rajada pequena permitida.
- [x] `/metrics` e `/health` só para a rede interna (Prometheus), não para a internet: conferido, o nginx só repassa `/ws` para a ponte, então os dois ficam visíveis apenas na rede dos containers.
- [ ] Ponte: limite de partidas e salas abertas ao mesmo tempo por IP e no total do servidor (fila ou recusa com aviso quando a máquina estiver cheia), e tempo máximo para salas vazias ou paradas. O limite total e a fila passaram para o item 165.
- [ ] Ponte: limite de mensagens por conexão (por exemplo, balde de fichas por segundo), descartando ou fechando a conexão que inundar; respostas de jogo legítimas (passar, atacar, escolher) nunca podem esbarrar no limite.
- [x] Busca de sala pelo código: limitar tentativas por IP para ninguém varrer os códigos até achar uma sala alheia.
- [ ] Importar por link: poucas importações por minuto por IP, cache curto do mesmo link, e respeitar os limites do Moxfield e do Archidekt (fila com intervalo mínimo e `User-Agent` identificado).
- [ ] Imagens (item 10): o limite de buscas ao Scryfall já previsto lá, mais um limite por IP no endpoint para não virar um jeito de forçar downloads.
- [x] Busca de cartas no construtor de decks: o aparelho já fala direto com a API do Scryfall; conferido: a busca só sai ao enviar o formulário ou trocar um filtro (não a cada tecla), e todo pedido ao Scryfall passa por uma fila com 110 ms entre pedidos (~9 por segundo).
- [x] Mensagem para o jogador quando bater no limite da busca de sala ("Muitas tentativas com códigos que não existem. Espere alguns minutos e tente de novo.").
- [ ] Mesma mensagem para os limites que ainda virão na ponte. O limite do nginx em `/ws` recusa a conexão sem mensagem: o navegador não recebe o código 429 de um WebSocket recusado, por isso ele é folgado (30 por minuto com rajada de 20, 30 abertas por IP).
- [ ] Métricas no Grafana: pedidos recusados por limite, por ponto, e alertas quando um IP for bloqueado com frequência. Já no painel (seção **Cartas e pedidos recusados**): as recusas do servidor por pedido e por motivo, inclusive o IP bloqueado por códigos errados. Faltam as recusas do nginx em `/ws` (sem exportador) e os alertas.
- [ ] Testes: script que dispara conexões e mensagens em excesso e confere que o limite segura sem afetar uma partida normal rodando ao lado.

## 20. Migrar a interface para Preact (ou React)

Hoje a interface é TypeScript puro: cada tela monta o HTML em texto (`innerHTML`) e atualiza o DOM à mão (`src/ui/`, com a mesa da partida em `forgeTable.ts`, perto de 2.000 linhas). Isso funcionou até aqui, mas cada recurso novo (efeitos, modais do Arena, Commander com vários jogadores) aumenta o código que precisa lembrar o que já está na tela, onde ficam os ouvintes de evento e o que redesenhar quando o estado da ponte muda. Isso abre espaço para erros de tela desatualizada e torna mais difícil mexer sem quebrar outra parte.

A ideia é passar para componentes com estado declarado, **aos poucos e sem parar o resto do roadmap**, com a mesa funcionando igual para o jogador em cada etapa.

- [ ] Escolher a biblioteca: **Preact** (cerca de 4 KB, API do React, bom para PWA no celular) é o candidato principal; React só se alguma biblioteca indispensável exigir. Comparar peso no build, tempo de carga no celular e suporte do Vite.
- [ ] Definir o estado: um modelo único do quadro da ponte (o que hoje chega pelo `client`) com sinais (`@preact/signals`) ou um store simples, e as telas lendo dele em vez de cada uma guardar sua cópia.
- [ ] Migrar primeiro as telas mais isoladas (novidades, opções, lobby, importar deck, construtor de decks), uma por vez, convivendo com o código antigo.
- [ ] Depois os modais de escolha (gatilhos, modo de conjurar, escolha de cartas, alocar dano) e por último a mesa da partida, quebrada em componentes (campo, mão, pilha, retratos, trilha de fases, caixa de ação).
- [ ] Efeitos e animações (itens 15, 16 e 17, `motion.ts`, linha do tempo de apresentação) ficam fora do ciclo de redesenho: componentes expõem os elementos (refs) e os efeitos continuam animando direto no DOM, sem renderizar a mesa a cada quadro.
- [ ] Desempenho: conferir que uma atualização da ponte só redesenha o que mudou, inclusive com campo cheio e no Commander com vários jogadores (laboratório de efeitos, item 18).
- [ ] Manter o CSS atual (sem trocar por CSS-in-JS), o PWA, o modo offline e a acessibilidade (teclado, leitor de tela) iguais ou melhores.
- [ ] Testes: testes de componente para as telas migradas e os testes de protocolo da ponte passando sem mudanças.
- [ ] Remover o código antigo de cada tela assim que a versão nova estiver no ar.

## 26. Mulligan em paralelo com os outros jogadores

Hoje cada jogador decide a mão inicial na sua vez, e em Commander com quatro pessoas a mesa espera uma de cada vez. A ideia é todos decidirem ao mesmo tempo (a regra permite: as decisões só são reveladas juntas). Fazer **só se a implementação for simples**.

- [x] Avaliação inicial (20/10/2026): não é simples. O próprio Forge faz o mulligan em sequência: o serviço de mulligan percorre os jogadores em ordem na thread da partida, e a escolha de cada humano trava essa thread até a resposta. Paralelizar exige substituir esse serviço por um nosso (pedir as decisões a todos os assentos de uma vez pela ponte, esperar todas e só então aplicar na ordem de turno), cuidando também do London (devolver cartas ao fundo), de quem cai no meio e da IA.
- [ ] Alternativa mais barata, se quiser só reduzir a espera: mostrar a mão inicial a todos assim que as cartas são compradas, para cada um já ir pensando enquanto os anteriores decidem.

## 27. Arte da coleção mais recente nas cartas

Hoje a imagem de cada carta é a da impressão que o Scryfall devolve na busca por nome (terrenos básicos já têm arte fixa). A ideia é usar sempre a arte da coleção mais recente, preferindo a versão **borderless** e, sem ela, a **versão padrão** (moldura normal), nunca promos, versões estendidas, showcase de temas estranhos ou impressões só digitais.

- [ ] Escolher a impressão com uma busca `!"Nome" unique=prints order=released dir=desc`, filtrando `border_color:borderless` primeiro e depois `frame_effects` vazio, sem `promo`, `digital` ou `oversized`.
- [ ] Fazer isso em lote, sem uma busca por carta: o `/cards/collection` aceita `set` + `collector_number`, então dá para guardar a impressão escolhida no cache e só refazer a escolha de tempos em tempos.
- [ ] Manter a impressão em português quando ela existe para a mesma coleção; se a tradução for de uma coleção antiga, decidir entre arte nova em inglês ou arte antiga em português.

## 28. Relatos de sugestões e erros, com a partida anexada

Hoje, quem encontra um erro ou tem uma ideia precisa falar com a gente por fora do jogo, e quase nunca dá para saber o que estava na mesa naquela hora. O painel **Erros da partida** copia um relatório em texto, mas não tem como enviá-lo e ele não mostra a mesa. A ideia é o jogador relatar **de dentro do jogo**, na tela inicial ou durante a partida, e, se quiser, anexar a partida, para darmos um jeito de repeti-la, ver o erro acontecer e conferir a correção.

Desenho e motivos de cada decisão em `docs/relatos-e-repeticao.md`. Em resumo: o aparelho grava os estados que recebeu da ponte e as ações que enviou. Esses dados bastam para **repetir a partida na mesa, sem a ponte** (como o laboratório de efeitos). A ponte guarda os decks de todos e um retrato do Forge (`GameState`) a cada turno, para **restaurar a partida no motor** quando o erro for de regra. Os relatos ficam em arquivos no servidor, recebidos por uma rota HTTP própria com limite de envio. Nada vai sozinho para o GitHub.

Etapa 1: gravar a partida no aparelho
- [x] Gravador da mesa: cada `state` recebido (sem repetir `stateVersion`), cada mensagem enviada com `gen` e o quadro visto, os avisos e erros da ponte e da mesa, com horário.
- [x] Junto: versão da mesa, regras e motor, formato, o próprio deck, aparelho (navegador, tela, toque, PWA) e preferências (aparência das cartas, ritmo, reduzir movimento, passar automaticamente).
- [x] Limite de 2 MB comprimidos (gzip nativo do navegador): passando disso, ficam o primeiro quadro e os mais recentes. Os quadros já são guardados como diferenças do anterior, com um inteiro a cada 40 (o gzip só enxerga 32 KB para trás). Uma partida 1×1 de 13 turnos deu 181 quadros e 29 KB comprimidos.
- [x] A última partida fica guardada no IndexedDB, para relatar da tela inicial depois que ela acabou ou depois de recarregar a página.
- [x] Para desenvolvimento: **Baixar gravação** no painel de erros, com o mesmo arquivo que o relato vai enviar.

Etapa 2: repetir a partida na mesa (página de desenvolvimento)
- [x] `tests/fixtures/replay.html`, no molde do laboratório de efeitos (item 18): abre o arquivo, monta a mesa com um cliente falso e entrega os quadros na ordem, com as animações.
- [x] Controles: tocar e pausar, quadro a quadro, velocidade, ir ao momento do relato, e trocar aparência, tamanho de tela e "reduzir movimento".
- [x] Lista lateral com as ações enviadas, os cliques recusados e os erros, cada um levando ao seu quadro.
- [x] Conferir com uma partida 1×1 contra o computador (do envio à repetição).

Etapa 3: formulário e envio
- [x] Botão **Enviar sugestão ou erro** no menu da tela inicial e no menu da partida, e **Relatar este erro** no painel de erros.
- [x] Formulário curto: **Sugestão** ou **Algo deu errado**, descrição obrigatória (até 2.000 caracteres) e **Anexar a partida**, com o tamanho e um "o que vai junto". Vem marcado num erro durante a partida e desmarcado numa sugestão.
- [x] Rota `POST /api/relatos` na ponte, com agregador próprio de até 3 MB, sem mexer no limite das outras rotas. No nginx: a rota, `client_max_body_size 3m` e `X-Real-IP`.
- [x] Relatos guardados em arquivos num volume próprio (`relatos/AAAA-MM/<código>.json.gz` e um índice). O jogador recebe o código ("Relato R-7K2Q enviado").
- [x] Sem rede ou com o servidor fora, o relato fica numa fila no IndexedDB e sai sozinho depois.
- [x] Limites (ligados ao item 19): `limit_req` no nginx, até 10 relatos por hora por IP na ponte (o IP só como resumo, em memória, sem gravar), recusa clara quando o disco estiver cheio e mensagem em português ao bater no limite.
- [x] Teclado, leitor de tela e celular. Enviar não pausa a partida nem segura a vez.

Etapa 4: diário da partida na ponte
- [x] Guardar em memória, enquanto a partida existir, os decks de todos os jogadores (inclusive os do computador), a configuração, quem começou e os mulligans.
- [x] Retrato do Forge (`GameState`) no começo de cada turno (os últimos 3) e no instante do relato. O do turno é tirado logo depois de desvirar: tirado antes, a restauração perderia o desvirar, porque o Forge não refaz a etapa em que a partida começa.
- [x] Diário das ações aceitas e recusadas de cada assento e das respostas a perguntas (até 2.000 por partida).
- [x] O relato com partida anexada leva esse lado junto, gravado só no servidor. Mão e grimório dos outros nunca voltam a nenhum jogador.

Etapa 5: restaurar a partida no Forge
- [x] Modo de desenvolvimento da ponte que lê um relato, cria a partida com os mesmos decks e aplica o retrato do turno escolhido, para continuar dali pela mesa com o diário ao lado.
- [x] Do retrato ao teste: transformar um relato num teste de regressão em `forge-bridge/src/test`, no estilo dos testes com o motor real.
- [x] Ao restaurar, a ponte compara o retrato com a partida nova e mostra no console o que não voltou igual. Pelo código do Forge, não voltam: efeitos até o fim do turno, gatilhos atrasados, a pilha, escolhas que não ficam na carta, contadores do turno (tempestade, mágicas conjuradas), o histórico de mulligan e o placar da melhor de três. Numa partida de teste (turno 5) tudo voltou igual.
- [ ] Ver os limites acontecendo num relato de verdade e anotar no próprio relato o que não voltou igual.
- [ ] Descartado por enquanto: repetir a partida inteira por semente. O Forge usa um gerador aleatório só para todas as partidas do processo, e a IA depende da ordem das threads.

Etapa 6: triagem e manutenção
- [x] Script para listar, baixar e abrir relatos do servidor, e para criar uma issue no GitHub a partir de um relato escolhido, só com o texto e o resumo técnico, sem a partida.
- [x] Área de admin protegida por senha (`/admin`, senha em `ADMIN_PASSWORD`): relatos com estado (novo, visto, virou issue, resolvido, descartado), nota e issue, leitura, repetição na mesa, issue preenchida no GitHub sem token no servidor e exclusão; partidas e salas vivas na ponte; links para as páginas de teste, que passam a ir no build de produção.
- [x] Retenção de 90 dias ou 1 GB, apagando os mais antigos primeiro.
- [x] Métricas no Grafana: relatos recebidos por tipo e com ou sem partida, recusados por motivo e espaço ocupado.
- [x] Novidades (`CHANGELOG.md`) a cada etapa que o jogador perceber (a 3 principalmente).

## 30. Mostrar na mesa o que o Forge já acompanha

Como aconteceu com mutação, preparar, o Anel e as masmorras: o motor já aplica a regra, mas a mesa não diz nada, e o jogador só percebe pelo efeito (ou não percebe). Levantamento feito em 24/10/2026 comparando o que a ponte manda (`StateJson`, `PermanentDetails`, `TurnExtras`) com o que o Forge guarda em `Game`, `Player` e `CardView`. Nada disto aparece hoje na mesa.

Regra de visual para todos: na mesa, o mínimo (um ícone pequeno, um contorno, um ponto), sem cobrir a arte nem disputar atenção com P/T e marcadores. O detalhe vai no balão ao passar o mouse ou tocar, e no inspetor: o que é, de onde veio, quem escolheu, até quando vale e o que a regra faz.

Prioridade alta (comum em Commander, muda decisões na hora):
- [x] **Monarca** (`Game.getMonarch`): selo de coroa no retrato de quem é o monarca, com balão explicando (compra no fim do turno, quem causar dano de combate toma). Aviso quando troca de mãos.
- [x] **Controle trocado** (`CardView.getOwner` ≠ controlador): marca na permanente roubada (Threaten, Treachery, Hostage Taker) com o nome do dono, e no inspetor "Controlada por X, dona: Y". Ainda falta distinguir o "até o fim do turno".
- [x] **Escolhas feitas pela carta** (`getChosenType`, `getChosenColors`, `getNamedCard`, `getChosenPlayer`, `getChosenNumber`, `getChosenMode`): mostrar na permanente e no inspetor o que foi escolhido. Ex.: tipo do Cavern of Souls/Kindred Discovery, cor do Iona, carta nomeada pela Pithing Needle, oponente da Curse/Stuffy Doll.
- [x] **Incitada** (`Card.isGoaded`, `getGoadMap`): selo na criatura e de quem é o goad; ajuda a entender por que ela é obrigada a atacar e não pode atacar quem incitou.
- [x] **Escudos de regeneração** (`CardView.getShieldCount`): selo com a quantidade, como já existe para a prevenção de dano.
- [x] **Terrenos jogados no turno** (`Player.getLandsPlayedThisTurn` / `getMaxLandPlays`): "0/1" ao lado do retrato no turno do jogador, contando terrenos extras (Azusa, Exploration).

Prioridade média (mecânicas de coleções específicas):
- [x] **Dia e noite** (`Game.isDay` / `isNight`): sol ou lua na trilha de fases, com balão da regra de troca. Some enquanto não for nem dia nem noite.
- [x] **Contagem de mágicas no turno** (`Player.getSpellsCastThisTurn`, tempestade): número na trilha de fases ou no retrato quando houver carta na mesa que se importe (Storm, Prowess não precisa).
- [x] **Bênção da cidade** (`Player.hasBlessing`, Ascend) e **Velocidade** (`Player.getSpeed`, Aetherdrift): selos no retrato.
- [x] **Estados de uma vez só** (`isMonstrous`, `isRenowned`, `isSuspected`, `isSaddled`, `getCrewedByThisTurn`, `isExertedThisTurn`, `isDetained`, `isHarnessed`, `isSolved`): ícone pequeno na permanente; o nome em português e o que muda ficam no balão e no inspetor. Suspeita e Exaurida mudam o combate, as outras habilitam habilidades.
- [ ] **Ligações entre cartas** (`getPairedWith` do Soulbond, `getEncodedCards` do Cipher, `getHaunting`/`getHauntedBy`): linha ou destaque entre as duas ao passar o mouse, e a lista no inspetor. Junto do item 29 (exiladas sob a criatura), que usa `getExiledWith`/`getImprintedCards`.
- [x] **Batalhas** (`CardView.getProtectingPlayer`): quem defende a batalha, ao lado dos marcadores de defesa.
- [x] **Previstas no exílio** (`isForeTold`): para o dono, mostrar qual carta está prevista e o custo; para os outros, só "Prevista" no verso.

Prioridade baixa:
- [ ] **Tamanho máximo da mão** (`PlayerView.getMaxHandSize` / `hasUnlimitedHandSize`): só quando diferente de 7 (Reliquary Tower, Spellbook).
- [ ] **Pilha mais completa**: marcar cópias de mágica (`isCopiedSpell`), o valor de X escolhido e os custos opcionais pagos (`StackItemView.getOptionalCostString`, kicker, gift). Conferir antes o que o texto da pilha já traz.
- [ ] **Vida ganha e perdida no turno** (`getLifeGainedThisTurn`, `getLifeLostThisTurn`): no balão do retrato, para cartas de revolta, sangue e afins.

Para cada um: mandar o dado pela ponte só quando existir (como `ringTempted`), testar com o motor real em `forge-bridge/src/test`, montar a página de teste e entrar no `CHANGELOG.md` com prints em **Novidades em imagens**.

## 33. Melhorar a sala de espera

Depois de criar ou entrar numa sala, a barra lateral vira a sala de espera: formato, código, lugares ("Pronto", "Reconectando…", "Aguardando") e o botão "Sair da sala". Levantamento feito em 26/10/2026:

- A partida começa sozinha quando o último lugar é ocupado (`join` em `Rooms.java`). Ninguém confirma que está pronto, e o anfitrião não pode começar antes com menos gente.
- Um lugar vazio só se preenche com outra pessoa: em Commander com quatro, se aparecerem três, a mesa fica esperando. O motor já aceita computadores junto com pessoas (`Session` monta os jogadores além dos assentos com `aiDecks`), só a sala não oferece.
- O código aparece grande, mas não tem botão de copiar nem link para mandar: quem recebe precisa abrir o site, ir em Entrar e digitar.
- A sala mostra só o nome de cada um; o deck, as cores e o comandante ficam escondidos até a partida.
- Com a aba escondida, nada avisa que alguém entrou ou que a partida começou (o aviso do título e da notificação, `turnNotice.ts`, só existe para o turno).
- Não há como tirar da sala quem entrou e sumiu; o lugar só se libera quando a pessoa sai.

Alternativas (recomendado: A, B e C primeiro; D e E em seguida):

- [x] **A. Convite fácil** (0.51.0): botão de copiar o código e de compartilhar um link (`/?sala=CÓDIGO`, com o compartilhamento do celular quando houver) que abre a tela inicial já na sala, pronta para escolher o deck e entrar (o item 3 já entra direto pelo código).
- [x] **Código escolhido por quem cria a sala** (0.51.0): campo opcional de 4 letras ou números (vazio, sorteia), com aviso na sala privada de que códigos fáceis podem ser adivinhados. Código ocupado conta como tentativa errada, como na busca, para ninguém achar salas alheias por aí.
- [ ] **B. Avisos com a aba escondida**: som curto, título piscando e notificação quando alguém entra, sai ou a partida começa, reaproveitando a permissão já pedida para o aviso de turno.
- [ ] **C. Completar com o computador**: o anfitrião troca um lugar vazio por um computador (deck aleatório ou escolhido, como no Commander contra a IA) e pode desfazer enquanto a partida não começa. Precisa da ponte aceitar assentos de IA numa sala. Vai junto da mesa mista do item 158.
- [ ] **D. Pronto e começar**: cada jogador marca "Pronto" (e pode trocar o deck antes), e o anfitrião começa quando todos estiverem prontos, inclusive com lugares vazios virando computador. Muda o começo automático de hoje.
- [x] **E. Ver quem está na mesa** (0.51.0: lobby em tela própria com nome, arte e comandante; o nome do deck continua escondido): deck, cores e comandante de cada lugar (o comandante já é público), com o mesmo selo de deck verificado da escolha de deck.
- [ ] **F. Anfitrião tira da sala**: remover quem está "Reconectando…" há muito tempo, para o lugar voltar a ficar livre.
- [x] **G. Conversa curta na sala** (0.51.0): mensagens rápidas prontas ("Já volto", "Pode começar", "Vou trocar o deck"), sem texto livre para não precisar de moderação.

A decidir antes de começar: se o começo continua automático quando a sala enche ou passa a depender do anfitrião (D); se o deck dos outros aparece antes da partida ou só o comandante (E); se o computador pode ocupar lugar em sala pública ou só em privada (C).

## 34. Filtro de formato também nos meus decks

Ao escolher um formato, só os decks prontos são filtrados; os decks do próprio jogador continuam todos na lista, inclusive os de outro formato. Levantamento feito em 27/10/2026:

- Na biblioteca de decks (Gerenciar decks), o seletor "Formato" filtra só a seção "Decks prontos" (`renderLibrary` em `deckbuilder.ts`); "Meus decks" usa só o nome e as cores.
- Na escolha de deck da tela inicial, os decks prontos passam por `allowed()`, mas "Meus decks" passa só pela busca e pelas cores (`refresh` em `lobby.ts`).

- [ ] Aplicar o formato também a "Meus decks" nas duas telas, com o contador mostrando quantos aparecem de quantos existem.
- [ ] Mensagem de lista vazia que diga que há decks de outros formatos, com o atalho "Mostrar decks incompatíveis" que já existe na tela inicial.

A decidir antes de começar: se o deck de formato "Livre" aparece em todos os formatos; se o deck que existe no formato mas está incompleto ou inválido some da lista ou aparece marcado.

## 36. Histórico de jogadas mais detalhado e agrupado

O histórico da partida (Menu → Registro) é uma lista corrida, da jogada mais nova para a mais antiga, com uma frase curta por evento. Levantamento feito em 27/10/2026:

- Cada evento vira uma linha solta (`eventDescription` em `forgeTable.ts`): só o moer de várias cartas seguidas e o terreno jogado já viram uma linha só. Um turno cheio, ou uma remoção em massa, enche a lista de linhas parecidas.
- Não há separação por turno: a linha "Turno de Ana." aparece no meio das outras, sem número do turno nem fase.
- Faltam detalhes que a ponte já manda ou que a mesa já conhece: os alvos da mágica ou da habilidade, quem controlava a carta que saiu do campo, o custo pago, o resultado do combate (quem bloqueou quem, o que morreu). A saída do campo também não diz o que causou (ver item 32, alternativa A).
- Compras de carta ficam de fora (só tocam o som), então não dá para saber quantas cartas alguém comprou no turno.
- O limite de 60 eventos (`HISTORY_LIMIT` em `presentationTimeline.ts`) apaga o começo da partida bem rápido em Commander com quatro.

Alternativas (recomendado: A + B + C, e D junto com o item 32):

- [x] **A. Agrupar por turno**: um cabeçalho por turno ("Turno 5 · Ana"), com as jogadas dele embaixo; os turnos antigos ficam recolhidos e abrem com um toque.
- [x] **B. Juntar o que aconteceu junto**: a mágica e o que ela causou numa linha só ("Wrath of God (Ana) destruiu 7 permanentes"), com as cartas afetadas ao abrir a linha; o mesmo para o dano de combate e os gatilhos de morte em sequência.
- [x] **C. Mais detalhes por linha**: alvos, controlador, de onde a carta veio e para onde foi, compras ("Bruno comprou 2 cartas"), com miniatura da carta e toque para ampliar (como já acontece no nome da carta).
- [ ] **D. Causa da saída do campo**: é a alternativa A do item 32; vale fazer junto, porque o agrupamento de B depende dela.
- [x] **E. Guardar a partida inteira**: tirar ou aumentar bastante o limite de 60, já que o agrupamento deixa a lista curta.
- [ ] **F. Filtros**: só minhas jogadas, só de um oponente, só combate, só remoções.

Feito em 28/10/2026 (0.57.0): A + B + C + E. Decidido: o turno atual e o anterior ficam abertos, os mais antigos recolhidos; sem custo pago nem fase nas linhas; as compras de todos aparecem só com a quantidade. Sem mexer na ponte (D), a mesa liga à mágica o que acontece enquanto ela é o topo da pilha, logo antes de resolver (a remoção em massa já aparece como "Cólera de Deus: destruiu 4 permanentes"); o que morre depois, por ação de estado, continua numa linha à parte. Ficaram para depois: D (junto com o item 32) e F.

## 43. Várias fichas de uma vez

Quando uma mágica ou um gatilho cria várias fichas, elas entram no campo uma por uma, e a jogada demora. Com Hare Apparent, cada Hare novo cria uma ficha de Coelho para cada outro Hare: com 8 no campo, são 8 fichas, cada uma com a sua animação de entrada.

Página de teste: **Rajada de fichas** (`tests/fixtures/token-burst.html`, também na lista da área de admin). Ela monta o campo com N Hare Apparent e manda os eventos como a ponte manda: um `entered` por ficha, cada um com o quadro do campo naquele momento. O painel mede quanto a mesa leva para mostrar tudo.

Medido em 28/10/2026 (computador, movimento normal, 150 ms entre um estado da ponte e o próximo):

| Caso | Hares | Fichas | Tempo na mesa |
| --- | --- | --- | --- |
| Conjurar mais um | 2 | 2 | 3,4 s |
| Conjurar mais um | 4 | 4 | 4,1 s |
| Conjurar mais um | 8 | 8 | 5,5 s |
| Blink em todos | 3 | 6 | 2,9 s |
| Blink em todos | 5 | 20 | 3,9 s (pulou fichas) |

Causa: a fila de apresentação da mesa (`presentationTimeline.ts`) trata cada ficha como um evento `entered` próprio, de 340 ms (204 ms no modo rápido), e avança o quadro do campo uma ficha por vez. Quando a fila passa de 12 eventos, a mesa desiste, pula para os 4 últimos sem som, e as fichas do meio aparecem de repente. Então são dois defeitos: até 12 fichas fica lento, e acima disso a apresentação dá um salto.

Como resolver (na ordem em que eu faria):

- [x] **Juntar as entradas da mesma origem num movimento só**, como o mill (item 24) já faz: `entered` seguidos, do mesmo jogador e da mesma resolução (a ponte manda o `sourceName`/`stackId` de quem criou, como faz no mill), viram um evento com a lista de cartas. As fichas entram juntas, em cascata curta (60 a 110 ms entre elas, só as 8 primeiras voam e o resto chega com a última, como em `millTiming`). Com 8 fichas, a parte das fichas cai de ~2,7 s (8 × 340 ms) para ~1,4 s, o mesmo de moer 8.
- [x] **Fichas iguais entram empilhadas**: o campo já agrupa cartas iguais num monte com "×N"; a animação vai direto para esse monte, que cresce com um "+8", em vez de 8 cartas voando para o mesmo lugar.
- [x] **Histórico numa linha**: "Hare Apparent criou 8 fichas de Coelho", em vez de 8 linhas.
- [x] **A fila não pula fichas**: o limite de 12 eventos passa a contar os movimentos juntos, e não cada ficha, para a rajada não ser descartada no meio.
- [x] **Vários gatilhos seguidos (blink em todos)**: cada gatilho continua sendo um passo, com o aviso do gatilho, mas mais curto quando vários iguais resolvem em sequência (por exemplo, o segundo em diante sem o aviso de 1 s, ou um aviso só, "×5").
- [x] **Conferir o lado da ponte numa partida real**: se, com muitos gatilhos, a demora vem também da prioridade (o jogador ou a IA passando a cada gatilho), avaliar a passagem automática para gatilhos sem escolha. Feito em 15/11/2026 (`novidades-pendentes/pilha-rapida`, `forge-bridge/scripts/test-lifegain-stack.mjs`): numa cadeia de ganho de vida, cada item levava ~870 ms sem ninguém clicar (400 ms de pausa do Forge a cada passe automático, por jogador); com o `YIELD_SKIP_RESOLVE_DELAY` a cadeia inteira leva ~1,3 s. O que sobrava para o jogador eram as perguntas: "Lembrar esta ordem" na ordem dos gatilhos (7 telas viraram 2), "Sempre sim/não" nos opcionais e itens iguais juntos na galeria da pilha.
- [x] Leitor de tela: uma frase só, "8 fichas de Coelho entraram".
- [x] Laboratório de efeitos (item 18): incluir "criar N fichas" e conferir na página de rajada que as 8 fichas aparecem em até 1,5 s.

Decidido em 28/10/2026 (versão 0.61.0): a ponte manda, em cada `entered` que acontece enquanto algo resolve, o `stackId` e o `sourceName` do que está resolvendo. A mesa junta os `entered` seguidos do mesmo jogador, vindos do mesmo lugar e com o mesmo `stackId` (fichas, Living Death, blink em massa); sem `stackId`, cada entrada continua sendo um passo. O movimento junto usa `entryTiming` (até 8 voos, 60 a 110 ms entre eles, 420 ms de viagem): 8 fichas levam ~1 s. As cartas do monte ficam escondidas até a ficha pousar, e o monte mostra "+N". No blink, a saída para o exílio some da apresentação quando a volta vem no mesmo pacote (o histórico continua com ela). Gatilhos iguais seguidos (mesmo jogador e nome): do segundo em diante o aviso é de 400 ms (e o balão, de 1,4 s), as resoluções da sequência têm 180 ms e as fichas dela usam o ritmo rápido; esses passos curtos não contam no limite de 12 da fila. O histórico diz "criou 8 fichas de Rabbit" quando as fichas vêm de uma mágica ou gatilho.

Medido depois (mesmas condições): conjurar com 2, 4 e 8 Hares: 3,4 s, 3,7 s e 3,8 s; blink em 3 Hares (6 fichas): 4,0 s; blink em 5 (20 fichas): 6,7 s, sem pular nenhuma. Ficou aberto o lado da ponte numa partida real (a prioridade entre os gatilhos).

## 66. Avaliar um banco Postgres

Hoje o servidor guarda tudo em arquivos (`MatchHistory` em `.jsonl` por mês, `FeedbackStore` com um índice `.jsonl` e um `.json.gz` por relato, `Accounts` com um arquivo por conta e as sessões em `sessoes.json`), e os próprios comentários dizem "sem banco de dados: o volume esperado é pequeno". Avaliar quando um Postgres passa a compensar e o que migrar.

Onde ele ajudaria:
- **Números por jogador (item 65)**: contas por deck, formato, oponente e período viram consultas, em vez de ler todos os meses de `.jsonl` a cada pedido.
- **Contas e sessões**: atualizar um deck ou uma sessão sem regravar o arquivo da conta inteiro, com transação e sem risco de duas gravações se atropelarem.
- **Relatos e admin**: filtros e buscas (por apelido, estado, versão, período) direto no banco, sem carregar o índice todo.
- **Vários servidores**: se um dia houver mais de uma instância do servidor, os arquivos locais deixam de servir; o banco é o lugar comum.
- **Cópia de segurança**: um `pg_dump` no lugar de copiar pastas, e restauração mais simples.

O que custa:
- Mais um serviço no `docker-compose.yml` (memória, atualização, backup) e uma dependência nova no servidor (driver JDBC, pool de conexões, migrações de esquema).
- Testes passam a precisar de um banco (ou de um banco em memória compatível).
- Os arquivos de hoje são fáceis de ler e de apagar à mão; o banco pede ferramenta.

- [ ] Medir o volume atual: partidas por mês, tamanho do histórico, número de contas e de relatos, tempo das leituras da área de admin.
- [ ] Definir os gatilhos para migrar, por exemplo: o item 65 em andamento, mais de N contas, leituras do admin acima de X ms, ou a necessidade de mais de uma instância.
- [ ] Desenhar o esquema mínimo (contas, sessões, decks, partidas e assentos, relatos) e uma camada de acesso que permita trocar arquivo por banco sem mexer no resto.
- [ ] Plano de migração: importar os `.jsonl` e os arquivos de conta, rodar os dois em paralelo um tempo, conferir, e só então desligar os arquivos. Os relatos grandes (`.json.gz`) podem continuar em arquivo, com o índice no banco.
- [ ] Backup e restauração testados antes de virar a chave.

A decidir: se o primeiro passo é só o histórico de partidas (para o item 65) ou tudo de uma vez; e onde o banco roda (no mesmo servidor, num container, ou um serviço gerenciado).

## 89. Avisar por que não deu para conjurar ou ativar

Cartas que proíbem conjurar mágicas ou ativar habilidades (por exemplo **Myrel, Escudo de Argivo**: "Durante o seu turno, seus oponentes não podem conjurar mágicas nem ativar habilidades de artefatos, criaturas ou encantamentos") já funcionam: o Forge não deixa a jogada acontecer. Mas quem tenta jogar não recebe nenhum retorno: clica (ou arrasta) a carta e nada acontece, sem saber por quê.

- [x] Quando a tentativa de conjurar uma mágica ou ativar uma habilidade for recusada, mostrar um alerta na mesa explicando o motivo, citando a carta que impede ("Myrel, Escudo de Argivo impede que você conjure mágicas durante o turno de Ana.").
- [x] Descobrir no servidor por que a jogada foi recusada: as restrições estáticas do Forge (`CantBeCast`, `CantBeActivated` e parecidas) e a carta de onde vêm; mandar para a mesa o motivo e a carta junto com a recusa.
- [x] Cobrir também as recusas comuns que hoje ficam mudas, quando o motivo for conhecido: momento errado (feitiço fora da fase principal ou com a pilha cheia) e terreno do turno já jogado.
- [ ] Mana insuficiente e falta de alvo válido: hoje o Forge entra no pagamento ou na escolha de alvos, então o clique não fica mudo; ver se vale avisar antes.
- [x] O alerta some sozinho e não bloqueia a mesa; tocar no nome da carta que impede mostra a carta.
- [x] Texto em português, para o jogador, sem citar o Forge.
- [x] Cenário pronto no Laboratório com Myrel em jogo, para conferir o alerta à mão.

Feito na 0.125.0 (decidido em 04/11/2026: só depois da tentativa, no aviso com miniatura que o ataque recusado já usava). O servidor (`PlayRefusal`) explica o clique numa carta que o Forge não deixaria jogar e também o caso em que o Forge oferece a mágica mas uma carta como a Myrel a proíbe depois. No campo, só fala de cartas com habilidade ativada; clicar numa criatura sem habilidade continua sem aviso.

## 90. Carta de dupla face modal: conjurar a mágica depois de já ter jogado o terreno do turno

Cartas de dupla face modal com uma face de mágica e outra de terreno (por exemplo, as das coleções de Zendikar Rising e Kaldheim) não podem ser conjuradas como mágica depois que você já jogou um terreno no turno: clicar ou arrastar a carta não faz nada. Pela regra, a face de mágica continua podendo ser conjurada normalmente; só a face de terreno fica bloqueada até o próximo turno.

- [ ] Reproduzir numa mesa montada: carta de dupla face modal na mão, terreno já jogado no turno e mana para pagar a face de mágica.
- [ ] Descobrir onde a jogada se perde: se a mesa trata a carta como terreno (pela face da frente) e tenta jogá-la como terreno, se o servidor deixa a carta fora das jogadas possíveis quando o terreno do turno já foi usado, ou se a escolha da face nem chega a ser oferecida.
- [ ] Com o terreno do turno já usado, a carta continua jogável e vai direto para a face de mágica, sem perguntar a face; com o terreno ainda livre, continua a escolha entre as duas faces.
- [ ] Conferir clicando e arrastando a carta, e também com a carta virada na mão mostrando a face de terreno.
- [ ] Item em `### Corrigido` no CHANGELOG e cenário pronto no Laboratório com a carta na mão e um terreno já jogado.

Investigado em 04/11/2026, sem reproduzir: no motor e no servidor de verdade, com o terreno do turno já jogado, a face de mágica continua jogável (Kazandu Mammoth, Bala Ged Recovery com alvo no cemitério), e a mesa manda o clique normalmente. Falta saber qual carta e em que situação aconteceu. Desde a 0.125.0, uma jogada recusada mostra o motivo (item 89), o que deve ajudar a descobrir.

## 104. Página de apresentação com SEO

Hoje quem chega ao site cai direto na tela do jogo, que é feita para quem já joga e não diz a quem procura no Google o que a Mesa de Duelo é. Uma página de apresentação (promopage) serve para divulgar e para os buscadores indexarem.

- [x] Página própria (por exemplo, `/sobre` ou a raiz para quem chega de fora) que explica em poucas telas o que é a mesa: jogar Magic no navegador, contra o computador ou com amigos, Commander, decks prontos, sem instalar; com prints da mesa e um botão **Jogar agora** que leva ao jogo.
- [x] HTML pronto no servidor (gerado no build, sem depender de JavaScript para o conteúdo), com `<title>`, `meta description`, títulos `h1`/`h2` com as palavras que as pessoas buscam ("jogar Magic online", "Commander online grátis", "mesa de Magic no navegador"), textos alternativos nas imagens e `lang="pt-BR"`.
- [x] Open Graph e Twitter Card (título, descrição, imagem) para o link ficar bonito no WhatsApp e nas redes; dados estruturados (`schema.org`, tipo `WebApplication`/`VideoGame`) e URL canônica.
- [x] `robots.txt` e `sitemap.xml` com as páginas públicas (apresentação, Novidades em imagens, Salas, privacidade), fora a área de admin e as páginas de teste.
- [x] Desempenho de página leve: imagens em WebP de 1600 px, a primeira pré-carregada e as outras só quando aparecem, fontes com `display=swap` e nenhum JavaScript.
- [ ] Conferência no Lighthouse (SEO e desempenho) e no Google Search Console, depois de publicar.
- [x] Decidir antes de fazer: se a raiz continua sendo o jogo (e a apresentação fica em outra rota) ou se a raiz vira a apresentação para quem não tem decks nem partida em andamento; o texto e os prints da página.

Parte feita na 0.141.0 (decidido em 06/11/2026): a apresentação fica em `/sobre` (`sobre.html`, só HTML e CSS) e a raiz continua sendo o jogo; link no rodapé da tela inicial. Falta conferir no Lighthouse e cadastrar o site e o `sitemap.xml` no Google Search Console, depois de publicar.

## 106. SEO e desempenho das páginas públicas (Lighthouse e PageSpeed)

Medição local do Lighthouse em 06/11/2026, no build (`npx vite preview`), perfil de celular:

| Página | Desempenho | Acessibilidade | Boas práticas | SEO |
|---|---|---|---|---|
| `/sobre` (celular e computador) | 100 | 100 | 100 | 100 |
| `/` (o jogo) | 76 | 100 | 96 | 91 |
| `/novidades.html` | 87 | 100 | 100 | 92 |
| `/salas.html` | 97 | 100 | 96 | 100 |

Itens em ordem de ganho por esforço. Os quatro primeiros são rápidos e de baixo risco.

- [ ] nginx: ligar `gzip` (HTML, CSS, JS, JSON, XML, SVG, `text/plain`) e cache longo para as imagens de `/sobre/` e `/novidades/` (`expires` de alguns meses; elas não mudam de nome, então não dá para usar `immutable`). Vale para todas as páginas; o Lighthouse local não mede.
- [ ] Imagens no tamanho certo: gerar versões de 800 px das imagens da `/sobre` e servir com `srcset`/`sizes` (o Lighthouse aponta de 325 a 470 KB de sobra no celular), com `imagesrcset` no preload da primeira.
- [ ] Novidades em imagens: `meta description`; a primeira imagem sem `loading="lazy"` (é o maior elemento da tela); `width` e `height` em todas as imagens, que hoje fazem a página pular (CLS 0,156); e o mesmo `srcset` (690 KB de sobra).
- [ ] Indexação: páginas que não existem respondem 200 com a tela do jogo (o Google pode tratá-las como "soft 404"; responder 404 para endereços que não são do app); `<noscript>` no `/` com um texto curto e o link para a `/sobre`; `lastmod` no `sitemap.xml`.
- [ ] Fontes sem bloquear a primeira pintura: servir Inter e Outfit (woff2, só os pesos usados) do nosso servidor, com `preload` e `font-display: swap`, em vez do CSS do Google Fonts (290 a 850 ms de bloqueio). Conferir o aviso de créditos do rodapé e a política de privacidade, que citam o Google Fonts.
- [ ] Página do jogo (`/`): imagens fora do WebP (cerca de 2,2 MB economizáveis), peso total de quase 8 MB, erros no console, links que o buscador não segue (botões que fingem ser link), árvore da página com 6.111 elementos, JavaScript e CSS sem uso na primeira tela (208 KB e 69 KB) e nomes acessíveis diferentes do texto visível. É o trabalho mais longo; para o buscador, a porta de entrada é a `/sobre`.
- [ ] Depois de publicar: cadastrar o site e o `sitemap.xml` no Google Search Console e no Bing Webmaster Tools, e rodar o PageSpeed Insights no endereço real (é onde gzip, cache e CDN aparecem). Junto com o último item pendente do 104.

## 107. Sons mais leves no aplicativo instalado

Os sons do pacote clássico (`public/audio/*.wav`, 32 arquivos) são guardados pelo service worker na instalação e somam cerca de 2,5 MB dos 5,1 MB que o aplicativo baixa (conferido na 0.141.6); os outros pacotes, em `public/audio/<pacote>/`, também são WAV. Em Opus ou MP3 ficariam com perto de um décimo do tamanho, sem diferença que se ouça na mesa.

- [ ] Converter os sons para Opus (`.webm`/`.ogg`) e MP3 (para o Safari antigo), mantendo o volume e o corte de cada um; guardar os originais fora de `public/` para reconverter.
- [ ] `src/ui/audio.ts`: escolher o formato que o navegador toca (`canPlayType`) e trocar os nomes dos arquivos.
- [ ] `vite.config.ts`: as extensões novas no `globPatterns` do service worker (hoje `wav`) e na regra dos pacotes temáticos.
- [ ] Conferir no celular que nenhum som ficou atrasado ou cortado, e medir o tamanho do que o aplicativo baixa antes e depois.

## 113. Combos infinitos e loops, do jogador e do computador

Pedido em 08/11/2026. Hoje nada na mesa nem no servidor trata loop: um loop obrigatório deixa o servidor girando e a sala travada, um combo infinito opcional precisa ser clicado volta por volta, e o computador às vezes repete a mesma jogada centenas de vezes, enchendo o Registro e a fila de animações. São três casos, com respostas diferentes.

**Loop obrigatório (ninguém consegue parar).** Pela regra 104.4b, a partida empata.

- [ ] Conferir se o Forge já tem alguma trava de loop ou de pilha (para não duplicar).
- [ ] Vigia no servidor: conta resoluções e gatilhos desde a última decisão de verdade de algum jogador; passando de um limite (por exemplo, 300 sem ninguém escolher nada, ou o mesmo estado da mesa repetido), encerra o jogo como empate. Numa série, o jogo seguinte segue normal.
- [ ] Mesa: o motivo na tela de fim e no Registro ("Loop sem fim que ninguém pode parar: empate.").
- [ ] Teste do servidor com um loop obrigatório montado e cenário no Laboratório.

**Computador repetindo jogadas.**

- [ ] Teto por turno: depois de N ações iguais no mesmo turno (ou X segundos de turno), o servidor faz o computador passar a prioridade.
- [ ] Registro agrupando repetições ("Ativou Ashnod's Altar ×150"), junto com o item 36.
- [ ] Animações aceleradas ou puladas quando a fila passa de um tamanho, com aviso "O computador está repetindo uma jogada…" e um botão para acelerar.

**Combo infinito opcional de um jogador.** A regra permite o atalho: mostrar o loop, dizer quantas vezes repete, e os oponentes aceitam ou dizem em qual volta querem responder.

- [ ] A. "Tenho um combo infinito": abre uma votação (aproveitando a de pular a vez, `SkipVote`) em que os oponentes respondem "Concedo" ou "Quero ver jogado".
- [ ] C. Aliviar o clique: "Repetir esta ativação" com contador, e escolhas repetidas lembradas (como o "Usar a mesma escolha" da ordem dos efeitos).
- [ ] B. (só se A e C não bastarem) Repetir N vezes a sequência gravada de uma volta, com cada oponente podendo parar numa volta específica para responder. Difícil no Forge: cada volta pode pedir alvos e escolhas diferentes, e a legalidade precisa ser conferida a cada uma.

Ordem sugerida: vigia do loop obrigatório, depois o teto do computador com Registro e animações, depois a votação do combo (A) e o alívio do clique (C).

- [ ] Decidir antes de fazer: loop obrigatório com empate automático (recomendado, não depende de ninguém responder) ou perguntando à mesa; combo de jogador só com a votação (A) ou já com o "Repetir N vezes" (B); quando o computador bate o teto, só passar a prioridade ou também avisar a mesa (recomendado avisar, para quem assiste entender a pausa); os limites (quantas resoluções, quantas ações iguais).

## 114. Melhorar o desempenho em aparelhos fracos

> Os efeitos em WebGL do item 125 (`docs/spec-mesa-webgl.md`) cumprem parte da medição daqui, e a opção "leves" de lá é a mesma do "Modo leve" daqui: uma opção só, "Efeitos: completos / leves" (decidido em 13/11/2026).

Pedido em 08/11/2026. Em celulares e computadores mais simples a mesa pesa: muitas cartas no campo, combates grandes, desfoques (`backdrop-filter` em 15 regras de CSS), brilhos, sombras e animações de dano e de cartas voando. Hoje a mesa só respeita o "reduzir movimento" do sistema (`prefers-reduced-motion`); não há uma opção própria nem detecção de aparelho fraco. Itens 7 e 8 já pediam "conferir desempenho no celular"; este junta tudo.

**Medir primeiro.**

- [ ] Partida de referência gravada (Commander com 4 jogadores, mesa cheia, combate grande) para repetir sempre igual na página de repetição.
- [ ] Medir no Chrome com a CPU 4× e 6× mais lenta e num celular de entrada de verdade: quadros por segundo, tarefas longas, tempo de cada `state` até a mesa pintar, memória e tamanho da árvore da página (o Lighthouse contou 6.111 elementos, item 106). A parte dos efeitos (quadros longos, tarefas longas e bloqueio com a CPU 1×, 4× e 6×, nas cenas de dano, voos e campo cheio) foi medida em 13/11/2026 pelo item 125 (`scripts/medir-efeitos.mjs`, números em `docs/spec-mesa-webgl.md`); faltam o tempo de cada `state` até pintar, a memória e o celular de verdade. Desde 26/11/2026 o celular de verdade pode ser medido pelo Teste de desempenho (`/desempenho`, no menu ⋯: partida simulada de duelo ou Commander com 4, `tests/fixtures/benchmark.ts`), e os resultados de cada aparelho ficam na área de admin, aba Desempenho.
- [ ] Lista dos maiores culpados, em ordem, antes de mexer. O primeiro saiu em 28/11/2026, medindo a mesa do laboratório como celular deitado (915×412, densidade 3, toque, CPU 2× e 4× mais lenta) e o Teste de desempenho: as medidas dos campos (`tableLayout.ts`) alternavam escrever classe e ler tamanho, campo a campo e fileira a fileira, e cada leitura recalculava o estilo da mesa inteira; com o celular deitado (o único caso em que o `fitFieldLines` mede), eram mais de cem recálculos por desenho na mesa de Commander, de 1 a 2,5 s de página parada a cada jogada com a CPU 2×, o que derrubava até celulares fortes (a placa de vídeo não era o gargalo). Corrigido (`novidades-pendentes/mesa-leve-no-celular`): medidas em fases, só nos campos que mudaram, e só o assento do oponente que mudou é trocado. Teste de desempenho de Commander com a CPU 2×: nota 23 (27 FPS) → 43 (48 FPS); com a 4×: nota 2 (2 FPS) → 29 (33 FPS). Falta conferir num celular de verdade e pelos resultados da aba Desempenho da área de admin. O que sobrou, em ordem: (1) cada recálculo de estilo custa ~20 µs por elemento, e a mesa de Commander cheia tem ~2.600 elementos nos campos; a regra `.fb` do `style.css` (a moldura da carta, dezenas de `calc(var(--u) * …)` por carta) é a mais cara do `style.css`, que sozinho responde por ~65% do tempo de estilo; (2) toda imagem de carta que chega redesenha a mesa inteira (`renderArtwork`), o que troca as fileiras e mede os campos de novo; (3) o `layoutStack` tira e põe `stack-tight` na mesa toda a cada desenho com a pilha aberta.

**Mesa mais leve (sem mudar o que se vê).**

- [ ] Atualizar só o que mudou a cada `state`, em vez de redesenhar zonas inteiras (ou casar com o item 20, Preact).
- [ ] Cartas fora da tela e zonas fechadas sem montar elementos; imagens das cartas no tamanho em que aparecem (miniatura no campo, grande só no zoom), com `decoding="async"`.
- [ ] Animações só com `transform` e `opacity`; nada animando `box-shadow`, `filter` ou tamanho; `will-change` só durante a animação.
- [x] Fila de animações com limite: quando acumula (combate grande, muitos gatilhos), acelerar ou pular para o fim. Feito em 14/11/2026 (`novidades-pendentes/animacoes-sem-pular`): os passos encurtam com a fila crescendo (`presentationPace`, até 35% do tempo, nunca abaixo de 200 ms) e só uma fila de mais de 60 passos (loop do computador) pula para o fim; a sua decisão espera a fila acabar (`holdDecision`).

**Modo leve.**

- [x] Animações que ficam rodando com a mesa parada só com opacidade e `transform` (14/11/2026, fase 3b do item 125): com o campo cheio e 20 fichas enjoadas, o trabalho de desenho da mesa parada caiu de cerca de 1.000 ms para 135 ms a cada 3 s. Regra para as próximas: animação infinita não mexe em `box-shadow`, `filter`, `border-color`, `background`, grupo de dentro de SVG nem nas propriedades soltas `scale`/`translate`/`rotate`.
- [ ] Opção "Modo leve" nas Opções: sem desfoque (fundo escuro chapado), sem brilhos e sombras animadas, sem tremor nem efeitos de dano, animações curtas, arte em resolução menor.
- [ ] Ligado sozinho na primeira vez em aparelho fraco (`navigator.deviceMemory`, `hardwareConcurrency`, ou quadros lentos medidos nos primeiros segundos), com aviso e como desligar; também quando o sistema pede para reduzir movimento.
- [ ] Item no CHANGELOG e prints em Novidades em imagens (mesa normal e no modo leve).

- [ ] Decidir antes de fazer: se o modo leve liga sozinho ou só sugere ("A mesa está lenta neste aparelho. Ligar o modo leve?"); o que ele desliga; qual celular de entrada usar como referência.

## 120. Testar Shorikai, Genesis Engine: habilidade e Tripular

Pedido em 11/11/2026. Shorikai, Motor da Gênese é veículo e comandante; conferir numa partida de verdade, e no Laboratório, as duas partes dela.

- [x] Habilidade ({1}, {T}): compra duas, descarta uma (a janela de descartar aparece certa) e cria a ficha Piloto 1/1 incolor, com a imagem da ficha e o texto "tripula Veículos como se o seu poder fosse 2 pontos maior".
- [x] Tripular 8: escolher criaturas com poder total 8 ou mais vira a Shorikai criatura artefato 8/8 até o fim do turno; o Piloto conta como 3; não deixa confirmar com menos de 8.
- [ ] A Shorikai tripulada ataca e bloqueia, e volta a ser só veículo no fim do turno.
- [ ] Como comandante: conjurar da zona de comando (com o imposto) e o dano de comandante contar quando ela ataca tripulada.
- [x] O que não funcionar vira correção no CHANGELOG com cenário no Laboratório; o que funcionar, um cenário pronto para conferir.

Conferido em 11/11/2026 (`forge-bridge/scripts/test-crew.mjs` e o cenário "Shorikai: habilidade e Tripular 8"): a habilidade e o Tripular funcionavam, mas o OK do Tripular ficava ligado com qualquer poder e, abaixo de 8, desistia em silêncio, e a contagem vinha em inglês ("Crewing"); corrigido na 0.157.1. Falta a parte de comandante, que o Laboratório não monta (não tem zona de comando): conferir numa sala de Commander de verdade.

## 124. Bots mais rápidos com a mesa cheia

Pedido em 13/11/2026. No Commander com 4, cada turno de bot leva em mediana ~2,3 s, e com o campo cheio 12 s (40
permanentes na mesa), 27 s (100) e 65 s (160). Estudo completo, números e como medir de novo em
`docs/velocidade-bots-2026-11-13.md` (sonda `AiSpeedProbe`, `scripts/medir-apresentacao.mjs`, `scripts/medir-desenho.mjs`).
Causas: a pausa do Forge quando o humano passa sozinho (200 ms por fase, 400 ms por item da pilha), o Monte Carlo da IA na
força máxima de computador de mesa (até 6 s por turno de cada bot), um trecho do servidor com custo quadrático no tamanho
do campo (`VisibleEvents.prevented()`), a IA e as regras do Forge com muitas cartas, e a mesa redesenhando tudo a cada
estado.

**Meta (combinada em 13/11/2026; o item só fecha quando a sonda mostrar isto, na mesma máquina em que o estudo foi medido):**

- Partida normal (`AiSpeedProbe#realSession`, Commander com 1 humano e 3 bots, 16 turnos, as duas mesas): turno de bot com mediana de até **1 s** (hoje 2,3 s).
- Campo cheio com 100 permanentes na mesa (`AiSpeedProbe#boardSize -Dmesa.campo=25`): mediana de até **5 s** (hoje 27 s). Pela conta do estudo, só a parte 1 e a força da IA não bastam: vai precisar do teto de tempo do turno do bot (decisão C).
- Sem a mesa pular jogadas: na simulação da fila (`scripts/medir-apresentacao.mjs`, modo normal) no máximo 1 vez por partida em que a fila passa do limite e pula para o fim (hoje 1–3; sem a pausa e sem Monte Carlo, sem mexer na mesa, seria 7–9).
- Medir antes e depois de cada parte e anotar os números aqui.

As decisões A, B e C (no fim do item) são perguntadas ao usuário, com as alternativas e a recomendação, quando o plano for executado, antes das partes 2 e 3.

**1. Servidor sem custo quadrático (sem decisão pendente).**

- [ ] `VisibleEvents.prevented()`: juntar uma vez por evento os escudos de prevenção da partida, em vez de chamar `getPreventNextDamageTotalShields()` por permanente (cada chamada percorre todas as cartas da partida). Mesmo resultado na mesa.
- [ ] Teste do servidor de que o dano prevenido continua saindo igual (escudo em jogador e em criatura, gasto em parte e por inteiro), e medir de novo com `AiSpeedProbe#boardSize` (esperado: ~20% a menos com 100–160 permanentes).
- [ ] Conferir se o log em INFO do Forge (`ProtocolGuiGame: Sending batch...`, `DeltaSyncManager`) vai para o log de produção e, se for, baixar o nível.

**2. Ritmo: o servidor não dorme, a mesa segura (depende da decisão A).**

- [x] Ligar `YIELD_SKIP_PHASE_DELAY` (no `WebGuiGame.openView`, ao lado do `YIELD_SKIP_RESOLVE_DELAY`), para o Forge não dormir 200 ms por fase quando o humano passa sozinho. O `YIELD_SKIP_RESOLVE_DELAY` (400 ms por item da pilha) foi ligado em 15/11/2026 (`novidades-pendentes/pilha-rapida`), pedido para as pilhas longas de ganho de vida. Decisão A resolvida em 03/12/2026: ligar também a pausa das fases (tirar a pausa do servidor e deixar o ritmo com a fila da mesa). Feito em 03/12/2026, junto com o peso dos bots (item 165).
- [x] Na mesa, a fila de animações acompanhar sem pular jogadas: com a fila crescendo, encurtar os passos (como o "Rápido sem resposta") antes de chegar ao limite de 12, e só pular para o fim em último caso. Feito em 14/11/2026 (o limite passou a 60, para o loop do computador; ver o item 114). Casa com o item de fila de animações do 114 e com as animações do computador repetindo jogadas do 113.
- [ ] Medir com `-Dmesa.semPausa=true` e `scripts/medir-apresentacao.mjs` que a mesa mostra as jogadas (quase) todas e termina perto do servidor.

**3. Força da IA (depende da decisão B).**

- [x] ~~Escolher o modo do Monte Carlo por estilo do computador (`AiStyle`, S12)~~ Trocado em 03/12/2026 pelo peso dos bots pela carga do servidor (item 165), que acerta o `Game` (`AI_FLAT_MONTE_CARLO`, `_MAX`, `_LITE`) a cada 50 ms. Texto original:: por exemplo, equilibrado/cauteloso/agressivo no modo de celular do Forge (até 600 ms por decisão e 2,5 s por turno) e um estilo "forte" na força máxima. O `HostedMatch` decide pela tela (`GuiBase.isMobile()`), então a ponte precisa acertar o `Game` depois de criado (`AI_FLAT_MONTE_CARLO_MAX`/`_LITE`) ou um override por jogador (`flatMcMaxOverride` do `AiController`).
- [x] Com o campo cheio, um teto para o turno do bot (tempo de IA por turno), para nenhum turno passar de alguns segundos; junto com o teto por turno do item 113. Decisão C resolvida em 03/12/2026: **5 s** de pensamento do bot no mesmo turno; passou disso, o resto do turno ele joga no peso Leve (sem Monte Carlo), sem passar a vez à força. Vale para todo turno (com campo normal quase nunca chega lá) e por cima do peso escolhido pelo estado do servidor e do piso pelo nível de conta. Feito em 03/12/2026 (`BotWeight.Pace`): conta o tempo do turno em que a mesa não espera nenhuma pessoa decidir.
- [ ] Item nas novidades se o jogador perceber (bots mais rápidos, estilo novo) e, se mudar a lista de estilos, print do menu.

**4. Mesa com campo cheio.**

- [ ] Os itens "Atualizar só o que mudou a cada `state`" e "Cartas fora da tela... sem montar elementos" do 114, medidos com `scripts/medir-desenho.mjs` (hoje: 9 ms com o campo vazio, ~55 ms com 100–160 permanentes, ~80 ms com 240, num computador rápido).

- [ ] Decisão B resolvida em 03/12/2026 pelo peso dos bots em 3 níveis (item 165): Pesado, Médio ou Leve pela carga do servidor, com piso pelo nível de conta. Decisão A resolvida em 03/12/2026: tirar a pausa do Forge do servidor e deixar o ritmo com a fila da mesa (a mesa já tem fila e modo rápido, e o servidor deixa de perder ~0,8 s por turno de bot e muito mais com campo cheio). Ficam: (A, histórico) a pausa do Forge: tirar do servidor, só encurtar, ou manter; (B) o Monte Carlo: modo de celular nos estilos atuais e a força máxima num estilo à parte (recomendado), manter a força máxima para todos, ou desligar (bots mais fracos); (C) o teto de tempo do turno do bot com campo cheio, e de quanto: resolvida em 03/12/2026, 5 s e depois o peso Leve até o fim do turno (parte 3).

## 125. Efeitos da mesa em WebGL

Pedido em 13/11/2026. Uma camada WebGL (PixiJS v8) por cima da mesa, só para os efeitos (partículas, luz, ondas, rastros e,
depois, as cartas em voo), com as cartas, os menus e os textos no DOM como hoje. A opção "Efeitos: completos / leves" em
Opções → Aparência volta aos efeitos de hoje em CSS. Spec completa, com decisões, critérios de sucesso, o que já foi
descoberto e o plano de cada fase: `docs/spec-mesa-webgl.md`. Se sobrepõe ao item 114 (medição e "Modo leve").

- [x] Decidir antes da fase 1: uma opção só ("Efeitos: completos / leves", em que "leves" é o modo leve do 114) ou duas opções separadas. Decidido em 13/11/2026: uma opção só.
- [x] Fase 0: medir os efeitos de hoje (`scripts/medir-efeitos.mjs`, CPU 1×, 4× e 6×) e fixar os números dos critérios de sucesso. Feita em 13/11/2026: números em "Medições" na spec.
- [x] Fase 1: a camada GPU (carregada só na partida), a opção para o jogador e a troca automática para leves, sem efeito novo. Feita em 13/11/2026 (`novidades-pendentes/efeitos-webgl-fase-1`).
- [ ] Fase 2: dano e projétil, pouso, estilhaços e ultimate na GPU; medir de novo e conferir num celular de entrada. Os quatro efeitos e a medição sem tela estão feitos (13/11/2026, `novidades-pendentes/efeitos-webgl-fase-2`); falta conferir num celular de entrada de verdade (critério 8) antes de publicar.
- [x] Fase 2b: efeitos de movimento na GPU (exilar, blink, sacrificar, rastros do voo, ataque, habilidades, ninjutsu, virar), com a carta ainda no DOM. Feita em 13/11/2026 (`novidades-pendentes/efeitos-webgl-movimentos`).
- [x] Fase 3: cartas em voo na GPU (textura da imagem do Scryfall, perspectiva, sombra). Feita em 13/11/2026 (`novidades-pendentes/efeitos-webgl-fase-3`), com os estilos Arte e texto e Arena voando com a imagem completa (decidido nesse dia); versos e compra continuam em CSS. Medida em 14/11/2026 (números na spec): voos mais leves na GPU, campo cheio empatado, pacote com 145 KB gzip; a cena de dano ficou mais pesada na GPU com a CPU 4× e 6× (critério 3), com o voo da carta como suspeito.
- [ ] Conferir num celular de entrada de verdade (critério 8, junto com a fase 2), incluindo a cena de dano: decidido em 14/11/2026 que é o celular quem diz se o voo da carta na GPU precisa ficar mais leve. Sem aparelho disponível nesse dia. Em 15/11/2026, ainda sem aparelho: no celular, conferir também a mesa viva parada (critério 9) e a cena de dano, que ficou mais pesada desde a fase 3 mesmo sem a mesa viva (ver a medição de 15/11 na spec).
- [x] Fase 3b: o que sobrou em CSS. Feita em 14/11/2026 (detalhes na spec): animações de estado refeitas para a placa de vídeo animar sozinha (a mesa parada com o campo cheio gastava um terço da CPU; caiu para cerca de um sétimo), compra e mão inicial de costas na GPU com a sua carta virando no ar, mana em orbes, moeda, dado, fim da partida, dobra, vida, marcadores e os brilhos de chegada. Ficaram em CSS: moer, embaralhar, vidência, shuriken, sorteio de quem começa e as setas de alvo (foram para a GPU em 14/11/2026, item 131).
- [x] Mesa viva (14/11/2026, `novidades-pendentes/mesa-viva`): um shader por baixo das cartas, com a luz no campo de quem joga, poeira, combate e vinheta da vida baixa, a 30 quadros por segundo em meia resolução (decidido nesse dia: contínua, junto com "Efeitos"; o critério 2 vale só para a camada dos efeitos, e entrou o critério 9). Medida com `scripts/medir-efeitos.mjs` em 15/11/2026 (critério 9, números na spec): passa na cena de dano; com a mesa parada e a CPU freada traz quadros longos, em parte pelo WebGL emulado na CPU. Falta o celular de entrada (abaixo).
- [x] Dado em 3D (16/11/2026, `novidades-pendentes/dado-3d`): o primeiro objeto em 3D de verdade na camada, dentro do PixiJS (malha e shader próprios, sem biblioteca nova), do d4 ao d20, também no sorteio de quem começa. Medido na cena `dados` (detalhes na spec): sem quadro longo com a CPU normal; com a 4×, dentro do ruído do WebGL emulado.
- [ ] Fase 4, só se os números pedirem depois do 114: o campo inteiro em WebGL (spec própria).

## 129. Torneios suíços dentro do sistema

Pedido em 14/11/2026. O objetivo final é a mesa organizar torneios com as partidas jogadas aqui mesmo: classificação automática, sorteio das rodadas e os pontos de quem vence registrados sozinhos. O primeiro passo saiu como ferramenta para torneios presenciais (`novidades-pendentes/torneios-suicos`): qualquer conta cria um torneio, inscreve jogadores pelo nome e lança os placares à mão; só o organizador mexe, e qualquer um com o link vê. A regra (sorteio sem revanche, bye, atrasados com derrota na 1ª rodada, desempates do Magic) fica no servidor (`Tournament.java`), pronta para ser reaproveitada. Decidido no mesmo dia: placar em jogos, atrasados até o sorteio da 2ª rodada, rodadas sugeridas pela quantidade de jogadores e editáveis, sem top 8.

- [x] Ferramenta para torneios presenciais: criar, inscrever, sortear, lançar placares, classificação e link público.
- [ ] Avaliar com os jogadores e decidir se segue para os torneios dentro do sistema.
- [ ] Inscrição pela conta (o jogador entra pelo link, em vez de o organizador digitar o nome).
- [ ] Sortear a rodada abrindo as salas das mesas, com o resultado da partida lançado sozinho no torneio.
- [x] Relógio da rodada (50 minutos editáveis, iniciar, pausar e ajustar, aviso dos 5 turnos extras, tela cheia para a TV). Feito em 14/11/2026 (`novidades-pendentes/torneios-relogio`).
- [ ] O que fazer com quem não aparece (derrota por atraso depois de alguns minutos do relógio).
- [ ] Top 8 eliminatório depois das rodadas suíças.
- [ ] Pontos acumulados de quem vence entre torneios (ranking de temporada).

## 131. Animações e imersão: próximos passos

Sugestões de 14/11/2026, depois da fila sem pular jogadas e da mesa viva (itens 114 e 125). Cada uma vira item próprio, ou decisão, quando for escolhida.

**Animações que não se perdem**

- [x] Mostrar quem está agindo durante a espera: enquanto a sua decisão espera a fila (`holdDecision`), um selo discreto "Mostrando a jogada do oponente…" no lugar dos botões, para a espera não parecer travamento. Feito em 14/11/2026: o botão diz "Mostrando a jogada de Ana…" (decidido nesse dia: com o nome), em dourado, respirando.
- [x] Ver a jogada de novo: tocar numa linha do Histórico repete aquela animação na mesa (a fila já guarda o quadro de cada jogada). Feito em 15/11/2026 (`novidades-pendentes/ver-jogada-de-novo`). Decidido nesse dia: um botão ▶ em cada linha (tocar no texto continua ampliando a carta), a mesa no quadro daquela jogada com a faixa "Repetindo" e o botão Parar, e o Histórico fechado durante a repetição, voltando aberto no mesmo ponto. Só com a fila parada; a sua decisão espera a repetição, como espera a fila.
- [ ] Resumo do turno do oponente: se a aba ficou escondida e a mesa alcançou o jogo em silêncio, um painel curto com as jogadas perdidas, em miniaturas.
- [ ] Ritmo por tipo de jogada: com a fila cheia, encurtar mais gatilhos e compras e manter inteiras mágicas, dano letal e ultimate (`presentationPace` hoje encurta tudo por igual).

**Imersão e ambientação**

- [x] Momentos de impacto: a mesa escurece e a câmera aproxima um pouco em ultimate, mágica grande e golpe letal; mítica e lendária entram com uma cena própria. Feito em 14/11/2026 (`novidades-pendentes/momentos-e-mesa-reagindo`). Decidido nesse dia: mágica de valor 6 ou mais, golpe que derruba um jogador, e cena para criatura ou planeswalker lendário (o estado não traz raridade; mítica pediria mudar o servidor). Regras em `impactRules.ts`, cena em `motionImpact.ts` e `gpuMoments.ts`.
- [ ] Som ambiente por mesa: um fundo bem baixo (vento, brasa, floresta) que combina com a superfície, com volume próprio em Som.
- [x] Mesa viva reagindo ao jogo: clarão breve no fundo quando uma mágica resolve, luz tremendo num golpe pesado, poeira acelerando no combate (valores novos no shader de `tableAmbience.ts`). Feito em 14/11/2026 (`novidades-pendentes/momentos-e-mesa-reagindo`).
- [x] Luz na cor do deck: tirar a cor média da arte do tapete, em vez da cor da capa, para cada deck ter a sua luz. Feito em 14/11/2026 (`novidades-pendentes/momentos-e-mesa-reagindo`). Sem tapete, fica a cor da capa.

**WebGL**

- [x] O que ainda anima em CSS na GPU: moer, embaralhar, vidência, shuriken, sorteio de quem começa e as setas de alvo (as setas com fluxo de energia são o ganho mais visível). Feito em 14/11/2026 (`novidades-pendentes/momentos-e-mesa-reagindo`). Decidido nesse dia: a seta nasce na GPU (um traço de luz até o alvo) e a seta parada continua em SVG, para a camada dos efeitos continuar parando.
- [x] Contador de FPS e ping na mesa (Opções › Aparência, `perfMeter.ts`), para medir a mesa cheia com os efeitos novos. Feito em 14/11/2026 (`novidades-pendentes/contador-fps-ping`); `perfMeter.fps()` já expõe a última medida.
- [x] Aliviar os efeitos sozinho com a mesa cheia e com FPS baixo (pedido em 14/11/2026). Feito em 15/11/2026 (`novidades-pendentes/efeitos-automaticos`): Efeitos: Automático (padrão) com o regulador de `effectsGovernor.ts`, em degraus (1 faíscas pela metade, 2 mesa viva e câmera paradas, 3 CSS). Decidido nesse dia: limites que protegem os efeitos (desce com 3 s abaixo de 30, sobe com 6 s acima de 50 animando), em silêncio, com o degrau no selo de FPS; trava dobrando quando a subida recai; mais de 40 permanentes seguram no degrau 1; letal e ultimate nunca perdem faíscas. Falta medir num celular de entrada se os limites estão bons.
- [x] Medir a mesa viva (critério 9 da `docs/spec-mesa-webgl.md`): `scripts/medir-efeitos.mjs` com e sem ela. Feito em 15/11/2026 (`?viva=0` e a cena `parada`; números na spec): a cena de dano passa; com a mesa parada e a CPU freada ela traz quadros longos (em parte pelo WebGL emulado na CPU). Falta o celular de entrada, no item 125.
- [x] Mesa em silêncio: a página parada não desenha quadros (16/11/2026, `novidades-pendentes/mesa-parada-leve`). Os estados contínuos (voar, vínculo com a vida, enjoo) pesavam porque três laços mantinham a página desenhando a 60 quadros por segundo: o `Ticker.system` do PixiJS, o regulador (que, além de escutar a partida inteira, não parava o laço) e a mesa viva. Decidido nesse dia: a mesa viva vai para um worker com `OffscreenCanvas` e o regulador só mede com algo animando, em vez de redesenhar os estados em WebGL. Mesa cheia parada: de 725 para 16 ms/s; detalhes e números em "Mesa em silêncio" na `docs/spec-mesa-webgl.md`.
- [x] Pulso de luz da seta de alvo: era o único estado contínuo que ainda acordava a página (505 ms/s), porque anima `stroke-dashoffset` num SVG com desfoque. Decidido em 16/11/2026: passa 3 vezes e para, como a seta de combate (`tableArrows.ts`); depois disso, a mesa com setas de alvo fica em 31 ms/s.
- [ ] Brilho de raridade no voo: míticas e foils voando com um reflexo que corre pela carta, na textura que a fase 3 já carrega.

**Acabamento**

- [x] Tour no laboratório de efeitos: um botão que roda todos os efeitos em sequência, para conferir depois de cada mudança e tirar os prints das novidades. Feito em 14/11/2026 (seção "Momentos e mesa viva" do `effects-lab.html`).

## 134. Achar os efeitos mais pesados e desligá-los no degrau E1

Pedido em 15/11/2026. Hoje o degrau 1 do Efeitos: Automático (`src/ui/gpu/effectsGovernor.ts`, "E1" no selo de FPS) só corta as faíscas pela metade. Os outros efeitos seguem iguais até o degrau 2 (mesa viva e câmera paradas) e o 3 (efeitos leves). Se o que derruba os quadros é um efeito específico, cortar as faíscas não resolve, e a mesa desce mais um degrau à toa, perdendo efeitos leves junto com os pesados.

A ideia é medir quanto cada efeito custa e, no E1, desligar (ou trocar por uma versão simples) só os poucos mais caros, mantendo o resto.

- [x] Medir cada efeito sozinho, com a mesa cheia, com a CPU normal, 4× e 6×. Feito em 16/11/2026 com `scripts/medir-cada-efeito.mjs` (novo: cada jogada, estado contínuo e peça da camada sozinhos, com rastro do Chrome, área pintada pela camada e quedas abaixo de 30 quadros por segundo), com a placa de vídeo real: a emulada copiava o canvas de volta a cada quadro e fazia a camada parecer 3 a 4 vezes mais pesada. A mesa vazia só foi medida com a placa emulada (não muda a escolha). Relatório: `docs/custo-dos-efeitos.html`.
- [x] Ranking dos efeitos por custo em `docs/spec-mesa-webgl.md` ("Custo de cada efeito"), separando o que pesa uma vez do que pesa o tempo todo.
- [x] Decidir quais saem no E1. Decidido em 16/11/2026: a mesa escurecendo da mágica de valor 6 e os raios da lendária saem; as animações contínuas das permanentes param à vista (a criatura que voa para de flutuar e perde o vento, a seiva do vínculo e a luz da seta de alvo somem, a mira e a aberração do enjoo ficam paradas). Golpe letal e ultimate continuam inteiros.
- [x] Ligar a lista ao regulador: `TIER1_CUTS` em `gpuSupport.ts` (o `play` da porta recusa ou desenha em CSS) e `data-fx-calm` na mesa do degrau 1 em diante; o E2 e o E3 continuam como estavam (`novidades-pendentes/efeitos-e1-mais-leve`).
- [ ] Conferir que o E1 novo segura a mesa cheia sem descer para o E2 com tanta frequência. Medido em 16/11/2026 (tabela na spec): no E1, a mágica de valor 6 derruba 1 janela em vez de 4 com a CPU 6×, a lendária nenhuma em vez de 2, e o voar, o vínculo e a mira quase não gastam mais. A troca de degrau não deixa efeito pela metade. Falta ver numa partida de verdade, num celular de entrada, se a mesa desce menos para o E2 (junto com o critério 8 do item 125).
- [x] Mostrar no laboratório de efeitos quais efeitos cada degrau desliga: seção "Degraus do automático", com os botões E0 a E3 e a lista lida do regulador. O degrau posto à mão fica parado, também com a versão GPU.

## 135. Primeiro acesso mais leve

Pedido em 15/11/2026. No primeiro acesso, o service worker guarda o aplicativo inteiro: 133 arquivos, cerca de 3,3 MB (cerca de 1,25 MB se viessem comprimidos), medidos no build da 0.187.0. São 56 arquivos `.js` (2,4 MB), 18 `.css` (466 KB), 37 sons `.mp3` (380 KB), além de ícones e HTML. Os maiores:

| Arquivo | Tamanho | Com gzip | O que é |
|---|---|---|---|
| `decks-*.js` | 532 KB | 104 KB | os decks prontos (`shared/starter-decks.json`) dentro do código |
| `forgeTable-*.js` | 452 KB | 154 KB | a mesa de jogo |
| `changelog-*.js` | 377 KB | 121 KB | o `CHANGELOG.md` e o `docs/changelog-antigo.md` inteiros, para o painel Novidades |
| `forgeTable-*.css` | 219 KB | 43 KB | o visual da mesa |
| `main-*.js` | 174 KB | 52 KB | |
| pedaços do pixi.js | ~300 KB | ~90 KB | WebGL, WebGPU, Graphics e afins |

O nginx (`deploy/nginx.conf`) só comprime o `/api/cartas`: JS, CSS e HTML saem sem gzip, a não ser que o proxy do Coolify ou a Cloudflare comprimam no caminho. O objetivo é baixar menos no primeiro acesso, e baixar primeiro o que a tela inicial precisa, sem perder o jogo sem internet depois de instalado.

Itens em ordem de ganho por esforço:

- [ ] Medir no endereço real o que chega comprimido (`curl -sI -H 'Accept-Encoding: gzip, br'` num `.js` e num `.css`). Se não chega, ligar `gzip` (e `brotli`, se o nginx da imagem tiver) para HTML, CSS, JS, SVG e o manifesto; é o mesmo primeiro item do 106, fazer junto. Sozinho tira cerca de 2 MB.
- [ ] Novidades fora do código: o `changelog-*.js` vira um arquivo de texto (ou JSON) buscado só ao abrir o painel Novidades, com só as versões recentes no primeiro pedaço e as anteriores à 0.100.0 sob demanda. A versão mostrada na tela inicial continua vindo no código.
- [ ] Decks prontos fora do código: a lista leve (nome, cores, bracket, preço, capa) no código e as listas de cartas num JSON buscado ao escolher ou abrir um deck pronto, guardado pelo service worker em tempo de execução. Conferir a validação do computador e o tutorial, que usam os decks prontos.
- [ ] Mesa e pixi.js só quando a partida começa: conferir com o `vite build` o que a tela inicial importa de `forgeTable` e do pixi.js e, se algo vier sem precisar, trocar por `import()` dinâmico. O service worker continua guardando os dois, mas depois da tela inicial.
- [ ] Ordem do service worker: a tela inicial carrega primeiro e o resto do pacote (`globPatterns`) é guardado depois. Avaliar tirar do pacote o que só abre por clique e funciona bem buscado na hora (Torneios, Rever partida, Privacidade), passando para regra em tempo de execução, sem voltar ao problema da página que abria em branco sem internet (comentário do `rollupOptions` no `vite.config.ts`).
- [ ] CSS: medir quanto do `forgeTable-*.css` (219 KB) e do `style-*.css` não é usado na primeira tela (o Lighthouse do 106 apontou 69 KB) e separar o da mesa do da tela inicial, se valer.
- [ ] Medir antes e depois: total do precache (o `vite build` já mostra "precache N entries (X KiB)"), bytes transferidos no primeiro acesso pelo DevTools com rede "4G lenta" e o tempo até a tela inicial aparecer; anotar aqui. Um teste que falhe se o precache passar de um limite (por exemplo, o tamanho de depois mais 10%).

## 136. Jogar sem falar português

Pedido em 16/11/2026. Hoje a mesa inteira está em português: os textos estão escritos direto no código (mais de 3 mil, sem camada de tradução), o servidor liga o Forge em português para o processo todo (o `Localizer` do Forge é um só por processo) e uns 10 pontos da mesa leem o texto do Forge em português para decidir algo. As cartas já caem para o inglês quando não há tradução. O objetivo é que quem não fala português jogue do começo ao fim em inglês, sem o português perder nada, e com estrutura para outros idiomas depois. Levantamento, decisões e fases: `docs/spec-outros-idiomas.md`.

- [ ] Tomar as 8 decisões da spec (idiomas, como escolher, texto do Forge na partida, salas mistas, nomes dos decks prontos, novidades, prints e página de apresentação).
- [ ] Fase 0: camada de tradução (`t()`), `mesa:lang` nas preferências da conta, idioma na entrada da sala e o teste curto do idioma por jogador no servidor.
- [ ] Fase 1: telas fora da partida e cartas em inglês, escondidas atrás do `mesa:dev`.
- [ ] Fase 2: a partida (textos da mesa, os pontos que leem o texto do Forge, o servidor no idioma de cada jogador e os textos próprios do servidor).
- [ ] Fase 3: conteúdo (nomes dos decks prontos, Como jogar, Laboratório, Novidades e a página de apresentação do item 104).
- [ ] Fase 4: revisão do inglês por quem joga Magic, lançamento, contagem por idioma e regras novas no `CLAUDE.md` e no `/entregar`.

## 137. Ordem das animações ao entrar na partida

Pedido em 16/11/2026. As primeiras telas depois de tocar em Jogar têm animações ao mesmo tempo e elementos que atrapalham. Gravados nesse dia três vídeos da entrada (Commander contra o computador, com o relógio contado do clique em Jogar), em `~/Vídeos/mesa-entrada-na-partida/`: `4-jogadores-oponente-comeca.mp4`, `2-jogadores-empate-e-oponente-comeca.mp4` e `2-jogadores-voce-escolhe.mp4`. O jogador vai apontando o que mudar; cada item abaixo é um pedido dele.

- [x] Nenhuma carta voa por cima da tela dos dados. Hoje, quando o computador ganha o sorteio, as cartas de costas da mão inicial voam por cima da caixa dos dados enquanto eles rolam (vídeo de 4 jogadores, por volta de 0:01). A compra da mão inicial só começa depois que os dados param ou depois que quem começa é escolhido. Quando você ganha o sorteio, a mão já chega depois da escolha.
- [x] A mão inicial vai até a mão no campo. Ao tocar em Manter, a tela da mão inicial some de uma vez e a mesa aparece com o leque já em outro lugar, descendo até a mão (vídeo de 2 jogadores com empate, de 0:09.5 a 0:10.4). As cartas devem sair do lugar em que estavam na tela da mão inicial e ir, animadas, até a mão no campo.
  Feitos em 16/11/2026 (`novidades-pendentes/entrada-na-partida`). A compra espera o sorteio sair da mesa. Ao manter, a transição de CSS da mão termina na hora, e cada carta desliza do leque até a mão junto com a sua lupa. Também nesse dia: as lupas das cartas ainda a caminho não aparecem mais nos lugares vazios. Os efeitos da mesa começam a carregar no clique em Jogar, e o sorteio espera por eles (até 1,5 s) para rolar o dado em 3D; antes, a primeira rodada saía sempre chapada.
- [ ] Os dados ficam parados em "?" enquanto os efeitos carregam: cerca de 1,3 s no navegador de testes (WebGL na CPU). Conferir num aparelho de verdade; se a espera aparecer, sacudir os dados enquanto esperam ou encurtar o prazo.
- [ ] Vistos nos vídeos, ainda não pedidos: a mesa inteira pisca por um instante antes da caixa dos dados (0:00.5); o aviso "Segure uma carta para ver os detalhes" aparece em cima do sorteio; a caixa de ação continua com "Você quer manter a mão?" depois de manter e diz "Você está indo 2nd.".

## 148. Mesa nova em Godot (efeitos e desempenho)

Pedido em 22/11/2026. Uma segunda mesa, instalável no PC, feita em Godot 4, com mesa 3D, cartas com peso, luz, câmera, partículas e som posicional, e mais efeitos que a mesa atual. Usa o mesmo servidor e joga em crossplay com a mesa do navegador, que continua existindo. Decisões, arquitetura e fases em `docs/spec-mesa-godot.md`.

- [x] Fase 0: fundação (projeto em `godot-table/`, cliente do servidor, versão do protocolo, fixtures dourados, testes headless) e o atualizador: instala uma vez e, a cada abertura, baixa só o pacote novo do jogo, porque vai sair versão todo dia.
- [x] Fase 1: partida jogável contra o computador do começo ao fim, com FPS medido (2 jogadores; o Commander com 4 vai junto com o layout de 4 na fase 2).
- [ ] Fase 2: paridade de jogabilidade (todas as perguntas, multijogador, reconexão) e crossplay conferido. Feitos: textos do Forge em português com fixtures dourados, caixa de ação com as regras do site, setas, todas as perguntas com tela própria, previsão de combate, desfazer, votação para pular, níveis de passar, Commander com 4, salas, espectador, revanche, crossplay nos dois sentidos, a pilha que não passa rápido demais (o quadro da mágica que já chegou resolvida, como a linha do tempo do navegador) e os números do que a carta conta (item 56). Faltam trocar cartas com o sideboard entre os jogos, escolher quem se vê ao assistir e uma partida inteira entre duas pessoas.
- [ ] Fase 3: efeitos (as famílias da mesa atual em versão mais rica, novos efeitos, laboratório, degraus de qualidade). Feitos: diretor dos efeitos, dano, vida, mágica, habilidade, entrada (lendária com coluna de luz), destruída/sacrificada/exilada em cena, combate, marcadores, turno, fim de partida, som posicional e de cada tipo de criatura, mesa viva, clima pela cor das mágicas, dados e moeda em 3D, momentos (primeiro sangue, eliminação, comandante, ultimate), cascata, moer, vidência, laboratório e qualidade. Faltam refinamentos: segurar a mesa até os voos pousarem, a carta inclinando com o mouse e a voz do narrador.
- [x] Fase 4: fora da partida (salas, decks, conta com o login vinculado pelo site, relatos).
- [x] Fase 5: distribuição (zip para Windows e .tar.gz para Linux em vez de instalador, página `/baixar`, aviso de versão nova, recusa de mesa desatualizada, novidades da mesa no PC no `CHANGELOG-PC.md`, separadas das do navegador). Falta conferir o primeiro deploy com a exportação dos executáveis no Docker e abrir a versão Linux num Ubuntu de verdade.

## 149. Ideias tiradas do log do MTG Arena

Pedido em 23/11/2026. Levantamento do log detalhado que o Arena grava no PC de quem joga (8 partidas; `docs/referencia-log-arena.md`, fora do repositório), comparado com o que o servidor e as duas mesas já fazem. Já temos o equivalente de: eventos por jogada com o quadro da mesa para animar, o item da pilha resolvendo agora, os alvos de cada item da pilha, a previsão de dano no combate, quem está decidindo e o apontar de propósito. Cada item abaixo vale para **as duas mesas** (a do navegador e a mesa no PC, `godot-table/`); os que dependem do servidor mudam primeiro o `forge-bridge` e o `src/forge/protocol.ts`.

- [ ] **Mana da terra até a mágica.** O servidor diz, para cada mágica ou habilidade paga, qual permanente pagou cada mana e de que cor (evento novo ou campo no `spell-cast`/`ability-activated`). As mesas mostram a mana saindo de cada terra, em sequência, até o item na pilha, na cor certa.
- [ ] **Motivo de cada saída do campo.** O `left.reason` hoje tem destruída, sacrificada e casos de ninjutsu/sneak/warp. Faltam: morreu por dano, resistência zero, lealdade zero, regra da lenda, devolvida à mão, exilada, anulada, moída e descartada (o Forge sabe o motivo). Cada um ganha efeito próprio nas duas mesas, sem a mesa adivinhar pela zona de destino.
- [ ] **Presença do oponente.** Mensagem nova: a carta sob o mouse de cada jogador, com limite de frequência (no máximo umas 5 por segundo, só quando muda) e repassada aos outros; e os alvos que ele está escolhendo agora. As mesas mostram um contorno discreto na carta que o oponente olha e as escolhas em andamento. Opção para desligar.
- [ ] **Dano previsto das mágicas na pilha.** Como já é no combate (`forecast`): o número do dano aparece no alvo enquanto a mágica está na pilha. Junto, o alvo provável acende antes do clique (o servidor manda a sugestão).
- [ ] **Relógio nas salas públicas.** Tempo por vez (o Arena usa ~61 s para quem joga e ~45 s para quem responde, com aviso nos últimos 30 s) e a "corda" visível; ao estourar, o servidor passa a vez. Só nas salas públicas, a decidir os tempos.
- [ ] **Habilidade de palavra com o contador.** Limiar, metalurgia e afins mostram se estão ativos e o valor contra o limite (ex.: 5/7).
- [ ] **Planeswalker que já usou a habilidade do turno.** Sinal na permanente quando a lealdade já foi ativada neste turno.
- [ ] **Cores que cada terra gera.** Marca discreta das cores de mana na terra (útil nas terras de duas ou mais cores e nas que mudam).
- [ ] **Aviso de jogada ruim.** Antes de confirmar, avisar quando a jogada não faz nada útil (mágica sem alvo que valha, habilidade sem efeito), com "jogar mesmo assim".
- [ ] **Clique só depois da animação.** Não liberar os botões de ação enquanto a mesa ainda está mostrando os passos da jogada anterior (o Arena segura pelo `pendingMessageCount`).

## 152. Mesa no PC: cartas da mão nítidas e fáceis de ler

Pedido em 24/11/2026. Na mesa no PC (`godot-table/`), as cartas da sua mão continuam com a leitura prejudicada: o texto e o custo ficam pouco nítidos. Descobrir o que tira a nitidez e deixar a carta da mão tão legível quanto a imagem original, nem que seja tirando efeitos dela.

- [x] Medir antes de mexer: prints recortados da mesma carta da mão (texto pequeno, símbolos de mana) em 1920×1080 e 1280×720, ao lado da imagem original do Scryfall no mesmo tamanho, parada e com o mouse em cima (a carta sobe e cresce, `CardNode.LIFT_SCALE`).
- [x] Testar uma causa de cada vez e anotar o que muda no print:
  - a resolução da mesa no Automático (`RenderScale`: em placa integrada a mesa 3D desce de resolução e é ampliada com FSR, e a mão vai junto);
  - o antisserrilhado de tela (`screen_space_aa=2` no `project.godot`), que borra o texto miúdo, e o MSAA;
  - o pós-processamento (brilho/glow, tonemap Filmic, contraste e saturação em `table/table_environment.gd`, vinheta) passando por cima da carta impressa;
  - o filtro da textura (mipmap e anisotrópico em `table/card.gdshader`) e o tamanho da imagem baixada (`version=normal`, 488×680: pode ser pouco para a carta ampliada; comparar com `large`);
  - o sombreamento que ainda sobra na carta impressa (`printed`: o escurecimento dos claros, a borda e o brilho de "pode jogar" por cima da arte).
- [x] Conferir se deixar a carta da mão fosca (sem reflexo, verniz, foil, brilho e sem a luz da cena, só a imagem) ajuda em algo; se ajudar, deixar assim na mão e reservar os efeitos para o campo e a pilha.
- [ ] **Em andamento (escolhido em 25/11/2026):** desenhar a mão por cima da mesa 3D em 2D (a imagem na resolução da tela, fora do FSR e do pós-processamento), mantendo o leque, o arrasto, o custo e o "pode jogar".
- [ ] Ver o mesmo para a carta ampliada ao passar o mouse e para a pilha no painel, e conferir o custo no FPS da placa integrada.

Medido em 25/11/2026 na UHD 770: o FSR do Automático e o branco do papel a 0,74 (`PRINT_PEAK`) são as maiores perdas, e a mão já era "fosca"; nenhum ajuste no 3D chega à imagem original (no máximo ~97% de semelhança, papel cinza e borrado com o FSR), e a mão em 2D chega a ~100% por uns 0,5 ms. O `glow_bloom` 0 é ganho sem custo; o MSAA 4x custa 5,4 ms sem melhorar a carta.

## 154. Mesa no PC: preço dos decks prontos

Pedido em 26/11/2026. Os decks prontos têm o preço em reais (LigaMagic, `priceBrl` em `shared/starter-decks.json`), e a mesa do navegador já o mostra na tela inicial, em Meus decks e na tela do deck. Na mesa no PC (`godot-table/`), os ladrilhos dos decks da tela inicial (`menu/deck_tile.gd`) têm só a arte e o nome.

- [ ] Mostrar o preço (as cartas com o sideboard) no ladrilho e onde a mesa no PC mostrar os detalhes do deck, com a explicação do valor (só o deck principal, as cartas sem cotação e a data), como na mesa do navegador.
- [ ] Cotação de mais de 30 dias apagada, como o preço das cartas (`cards/card_prices.gd`).

## 157. Mesa no PC: chat da partida

Pedido em 30/11/2026. A mesa do navegador ganhou o chat da partida (texto filtrado pelo servidor, frases prontas, reações, silenciar cada jogador ou todos, só para quem joga com a conta). O servidor e o protocolo já servem às duas mesas (`chat`, `chat-mute`, `chat-state` e `chat-error` em `src/forge/protocol.ts`, já listados em `godot-table/net/protocol.gd`); falta a mesa no PC (`godot-table/`).

- [ ] Botão do chat no topo, com o número de mensagens novas, e o painel com as mensagens, as oito reações, as frases prontas (os mesmos textos de `src/ui/matchChat.ts`), o campo de até 120 caracteres e o erro que o servidor devolve.
- [ ] Balão junto do retrato de quem mandou, na cor do jogador.
- [ ] Silenciar cada jogador e Silenciar todos (a preferência `mesa:chatMuteAll`, que acompanha a conta).


## 158. Toda partida numa sala: lugares com pessoas ou bots

Pedido em 02/12/2026: com a plataforma ficando popular, a configuração da partida numa coluna estreita (280 a 300 px à direita da estante de decks) ficou confusa. Os problemas vistos na tela:

- Tudo no mesmo nível: formato, oponente, nome, estilo da IA, bracket dos bots e conexão aparecem com o mesmo peso, e o essencial (como e contra quem jogar) se perde.
- No Commander de 4 a coluna tem nove blocos e rola por dentro: os decks dos computadores 3 e 4 ficam escondidos, com uma segunda barra de rolagem ao lado da página.
- O deck é escolhido na grade da esquerda, mas só aparece confirmado no canto de baixo à direita, e o deck escolhido nem sempre está à vista.
- Jogar contra a IA e achar uma sala online dividem a mesma coluna, com a lista de salas públicas espremida num canto.
- No celular a configuração fica atrás de "Partida · Escolha o formato · Mudar", sem mostrar o que vai acontecer ao tocar em Jogar.

Depois do desenho (02/12), a tela inicial ganhou a faixa do estado do servidor, os blocos de Avisos e Novidades, a sala mais perto de começar e a última partida (0.268.0 a 0.271.0), e várias coisas aparecem duas vezes: o estado do servidor na faixa e no bloco de Avisos, os avisos no megafone e no bloco, as novidades no sino e no bloco. A tela inicial precisa ser repensada junto.

Decidido em 02/12/2026: salas públicas só na página Salas (a tela inicial mostra no máximo a sala mais perto de começar); mesa livre pequena, numa linha discreta.

Decidido em 03/12/2026 (substitui o passo a passo "Como jogar → A mesa → Seu deck" da rodada 2 de `docs/configurar-partida.html`):

- **Não existe mais "contra o computador" à parte.** Toda partida é uma sala; quem quer jogar contra bots cria a sala e põe bots nos lugares.
- **Sala direto**: "Nova mesa" já abre a sala com o padrão (Commander, você + 3 bots) e tudo se ajusta numa tela só, que junta a configuração de hoje com a sala de espera: formato no topo, cada lugar alterna entre **Bot** e **Pessoa**, seu deck no seu lugar, deck/jeito/força de cada bot no lugar dele, convite sempre à mão, **Começar** embaixo.
- Sala só com bots é **igual às outras**: pode ser pública e aparece na lista de Salas enquanto não começa, e alguém pode entrar no lugar de um bot antes de o anfitrião apertar Começar.
- **Bot em sala pública pode**, à vista: o cartão da sala na página Salas mostra os lugares de bot.
- **Completar com bots a qualquer momento**: o anfitrião troca lugares vazios por bots (e desfaz) enquanto a sala espera.
- **Navegador primeiro**: o servidor ganha a sala com bots e continua aceitando o modo antigo, para a mesa no PC seguir funcionando até ser adaptada (item próprio, depois).

Itens:

- [x] Tela inicial no desenho do Saguão: sem duplicados (estado do servidor, avisos e novidades num lugar só cada), com Nova mesa, Entrar com código, a sala mais perto de começar, a última partida com a imagem grande e Jogar de novo, as dicas em destaque e a mesa livre pequena. Feito em 04/12/2026 (`saguaoView.ts`, `tableArt.ts`, `lobby.ts` refeito), sem o contra o computador à parte. Falta encaixar o banner de dicas (`homeTips`, de outra sessão) no lugar reservado (`#sgDicas`) quando ele chegar à main, e tirar do topo o sino de Novidades e o botão do Instagram, que essa mesma sessão está mexendo.
- [x] Sala de preparação: formato, lugares com Pessoa ou Bot (deck aleatório ou escolhido, jeito de jogar e força), seu deck no seu lugar com a estante só dos decks que servem no formato, pública ou privada, partida única ou melhor de três, Completar com bots, convite e Começar. Feito em 04/12/2026 (`roomLobby.ts`, `roomSeatsView.ts`; no servidor, `room-config` muda formato, lugares, duração e pública ou privada antes de começar). Por enquanto se chega a ela pelo Criar sala de hoje; o Nova mesa vem com o Saguão.
- [ ] Servidor: sala com lugares de bot, ocupados desde a criação ou a qualquer momento antes de começar, e a partida começando quando o anfitrião aperta Começar com os lugares de pessoa completos. O motor já aceita computadores junto de pessoas (`Session` monta os jogadores além dos assentos com `aiDecks`); falta a sala (`Rooms.java`) e o protocolo. É o C do item 33. O modo antigo continua para a mesa no PC. Primeira parte feita em 04/12/2026 (`RoomBots`): lugares de bot na criação (`host` com `seats`), `room-seat` e `room-bots` (só o anfitrião, antes de começar), quem entra toma primeiro um lugar vago e depois o do último bot, a sala começa com todos prontos (o Começar do anfitrião é o Pronto dele) e os bots viram os computadores com o deck escolhido ou sorteado, o jeito de jogar e a força; os bots aparecem na sala de espera (`room.bots`) e na lista de Salas. O `fill-computers` antigo continua igual. Falta o limite de bots (item 165).
- [x] Página Salas: lugares de bot no cartão da sala, e entrar no lugar de um bot. Feito em 04/12/2026.
- [x] Jogar de novo: refaz a mesma mesa (formato, lugares e decks) e começa. Feito em 04/12/2026 (a última mesa fica no aparelho, `mesa:lastTable`; só de bots, começa sozinha).
- [x] Celular: a sala em lista (um lugar por linha), Começar fixo embaixo. Feito em 04/12/2026.
- [ ] Link de convite (`?sala=`), "Criar sala" vindo da página Salas, as boas-vindas da primeira visita (os quatro decks, com a mesa de bots já montada) e o tour.
- [ ] Novidades com prints da tela inicial e da sala, e cenário de conferência no Laboratório para a mesa mista.
- [ ] Mesa no PC: mesma sala com bots, num item próprio depois desta entrega.
- [ ] Limite de bots por mesa (item 165, "Limite de bots por mesa"): os lugares que não podem virar bot ficam indisponíveis na sala, com a explicação.

Decidido também em 03/12/2026 (rodada 3):

- Tela inicial: o **Saguão** (desenho A), com ajustes: a arte do "Monte sua mesa" é uma ilustração própria, não a arte de uma carta; "Sua última partida" mantém a imagem grande, como hoje; e as dicas (o banner rotativo da tela inicial) ganham mais destaque, como já estava planejado. Prévia com os ajustes antes de construir.
- "Completar com bots a qualquer momento" vale **só antes de começar**. Um bot assumir o lugar de quem saiu no meio da partida fica para um item próprio, se for pedido.

- Prévia do Saguão **aprovada** (rodada 4 de `docs/configurar-partida.html`): o "Monte sua mesa" com uma ilustração própria em SVG, a mesa de taverna sob o lampião com os quatro lugares (o seu em dourado, bot em azul, pessoa e lugar vago), os cinco símbolos de mana flutuando sobre ela (os mesmos desenhos da mesa), cartas, vela e dado de vida, e o lado do texto mais escuro para dar contraste; à direita, "Sua última partida" com a imagem grande; embaixo, as dicas na parte mais larga e, ao lado, pequenos, a sala mais perto de começar, o aviso em vigor (só quando há) e a novidade mais nova. A sala segue o desenho S da rodada 3.

## 159. Painel de avisos: comunicados, notícias e informações para os jogadores

Pedido em 03/12/2026, ligado ao item 165: com a fila de espera, as vagas paradas liberadas e as manutenções para aguentar o movimento, os jogadores precisam de um lugar para saber o que está acontecendo e por quê. Esse lugar serve também para o que não é técnico: torneios, eventos, coleção nova chegando, ranking do mês, regras de conduta do chat.

**Prioridade (03/12/2026): vem antes da fila e da otimização do item 165**, para os jogadores saberem que a lentidão é conhecida e está sendo resolvida, e terem paciência enquanto isso. O primeiro pacote é o mínimo para isso (spec: `docs/spec-painel-avisos.md`); o resto do item vem depois:

- [x] Selo do estado do servidor sempre visível na tela inicial (parte 3), calculado pelas vagas ocupadas (a contagem da fase 1 da spec do item 165) e pela CPU da ponte, com a explicação ao tocar: o que está acontecendo, o que está sendo feito, e que nos horários cheios as partidas podem ficar mais lentas.
- [ ] Painel de avisos com publicações escritas pelo admin (partes 1 e 2, sem o público-alvo e sem imagem no primeiro pacote) e o primeiro comunicado fixado: "Estamos melhorando o servidor", com o que muda para o jogador e quando. Painel e aba Avisos do admin feitos em 03/12/2026 (fase 2 da spec, aberto por um **megafone**, porque o sino já é o das Novidades); falta publicar o comunicado depois do deploy (fase 4).
- [x] Melhores horários para jogar (parte 3), calculados pelo próprio servidor a partir das partidas da última semana.
- [x] Blocos de Avisos e de Novidades na tela inicial, como atalhos (pedido em 03/12/2026): compactos, à direita do "Sua última partida"; no celular deitado, dois botões pequenos.
- [x] O aviso do servidor de hoje continua como está (a faixa) e passa a aparecer também no painel.
- [x] Mesa no PC: o selo e um link para o painel na página, se o painel próprio da mesa no PC não couber no primeiro pacote. Feito em 03/12/2026 (fase 3): botão Avisos e estado do servidor ao lado de Novidades, abrindo a página `/avisos`, e o aviso fixado na vitrine.
- [x] Novidades nas duas mesas, com prints do selo e do painel.

Hoje há duas peças, e nenhuma faz esse papel:

- **Aviso do servidor** (`ServerNotice.java`, `src/ui/serverNotice.ts`, área de admin): **um** texto por vez, com horário opcional, numa faixa no alto de qualquer tela, que some 10 minutos depois do horário. Serve para "reinício às 22h", não para guardar histórico nem para notícias. A mesa no PC já conhece a mensagem (`server-notice`).
- **Novidades** (painel e página em imagens): gerado sozinho dos CHANGELOGs, só fala do que mudou na mesa a cada versão.

**1. Publicações e área de admin.**

- [ ] Tipos de publicação: **Aviso** (urgente: manutenção, servidor cheio, problema conhecido; é o aviso do servidor de hoje, que passa a ser um tipo daqui), **Comunicado** (mudança de regra da casa, manutenção agendada, política), **Notícia** (torneio, evento, coleção nova, ranking do mês) e **Informação** (fixa: como funciona a fila, melhores horários para jogar, regras de conduta do chat).
- [ ] Cada publicação com título, texto curto (com links), imagem opcional, quando começa e quando termina, prioridade (fixada no topo ou não) e para quem: todos, só quem está sem conta, só quem tem conta, só a mesa do navegador ou só a mesa no PC.
- [ ] Área de admin: criar, editar, agendar, prévia como o jogador vê, tirar do ar; o aviso do servidor de hoje continua com o mesmo atalho (texto e horário) e vira uma publicação do tipo Aviso.
- [ ] Guardadas no servidor em arquivo, como os outros dados (`/data`), com as antigas indo para um histórico.

**2. Na mesa.**

- [ ] Botão de avisos na tela inicial, com o número de não lidos (lidos guardados no aparelho, chave nova em `src/storage.ts`, e na conta quando houver): a lista das publicações em vigor, as fixadas no topo, e o histórico das passadas.
- [ ] Na tela inicial, o destaque da publicação mais importante em vigor (por exemplo, "Torneio sábado às 15h" ou "Manutenção amanhã às 6h"), que pode ser fechado.
- [ ] Durante a partida, só o tipo Aviso aparece (a faixa de hoje); o resto espera a pessoa voltar à tela inicial, para não atrapalhar o jogo.
- [ ] Mesa no PC (`godot-table/`): o mesmo botão e a mesma lista, ou um aviso de que há publicações novas com link para a página.
- [ ] Novidades nas duas mesas, com print do botão, da lista e do destaque.

**3. Estado do servidor (o elo com o item 165).**

- [ ] Selo do estado do servidor sempre visível na tela inicial e no painel: **Tranquilo**, **Movimentado** ou **Cheio** (com a fila ligada, quantas pessoas esperam e o tempo estimado), calculado pelo próprio servidor com os limites da fila. Com a fila ligada, o selo explica por que existe a fila e que entrar com a conta passa na frente.
- [ ] Informação "Melhores horários para jogar": os horários com menos partidas na última semana, tirados das métricas, para espalhar o movimento dos horários de pico.
- [ ] Manutenção agendada com contagem (o que o aviso do servidor já faz) e, depois do reinício, um aviso curto "Servidor de volta" para quem estava na tela inicial.

**4. Sem pesar no servidor.**

- [x] Hoje toda tela inicial aberta pergunta o aviso ao servidor a cada 2 minutos (`GET /api/aviso`): com muita gente, isso também é carga. A lista de publicações e o estado do servidor saem com cache curto no nginx (por exemplo, 30 s), para milhares de telas abertas virarem um pedido ao servidor a cada 30 s; o que é urgente continua chegando pela conexão de quem está numa partida.
- [ ] Métricas: publicações vistas e abertas, para saber se a informação chega.

**5. Depois.**

- [ ] Notificação do sistema (aplicativo instalado e mesa no PC) para avisos importantes, como manutenção e torneio, com permissão pedida ao jogador.

Decidido em 03/12/2026:

- **Painel próprio**, separado das Novidades: um botão novo de avisos no topo da tela inicial, com o contador de não lidos. Conferir o espaço no celular deitado (o topo já é cheio) e na mesa no PC antes de desenhar.
- **Selo do estado do servidor sempre visível** na tela inicial (pequeno quando está Tranquilo, com a explicação e a fila quando está Movimentado ou Cheio).
- **Só o admin escreve**, pela área de admin; torneios são divulgados por ele.
- **Notificação do sistema fica para depois**: o primeiro pacote é o painel dentro da mesa.
- A decidir ao desenhar (com prévias): onde fica o botão e o selo no topo, o visual da lista e do destaque.

## 160. Mais de um servidor: seletor de canal ou distribuição automática

Ideia de 03/12/2026, ligada ao item 165: quando uma VPS não bastar (hoje ela chega ao limite com cerca de 15 partidas), pôr mais servidores de jogo em outras VPS e mandar cada partida para um deles. É uma ideia a discutir: as alternativas abaixo vão do mais manual ao mais automático.

Como é hoje: um servidor só. A mesa do navegador fala com o `/ws` do mesmo endereço do site (`src/forge/client.ts`) e a mesa no PC com um endereço fixo (`godot-table/game/config.gd`). Partidas, salas, códigos, espectadores e, com o item 165, a fila ficam na memória desse servidor; contas e sessões, decks públicos, histórico, ranking, torneios e relatos ficam em arquivos no `/data` dele.

**Alternativas.**

- **(A) Seletor manual de servidor ("canal")**: a tela inicial lista os servidores com o estado de cada um (Servidor 1: Tranquilo, Servidor 2: Cheio, item 159), e o jogador escolhe. O código da sala leva a marca do servidor (por exemplo, a primeira letra), e entrar numa sala vai direto para o servidor certo. Simples e visível; o ruim é deixar a escolha com o jogador: amigos precisam escolher o mesmo e todo mundo tende a escolher o primeiro.
- **(B) Distribuição automática na hora de começar**: o servidor principal diz para qual VPS ir ao começar contra o computador ou criar sala (a menos carregada, pelas métricas de cada uma); o código da sala leva o servidor; ninguém escolhe nada. Transparente para o jogador; precisa que o principal conheça a carga de todos e um jeito de a mesa trocar de conexão no meio do caminho.
- **(C) Balanceador na frente (nginx ou HAProxy)**: distribui as conexões entre os servidores. Não serve sozinho: a partida vive na memória de um servidor, então a conexão (e a reconexão, e os espectadores) precisa ir sempre para o mesmo, e o balanceador só sabe a sala depois da primeira mensagem. Acaba virando a (B) com mais uma peça.
- **(D) Separar por tipo de partida**: uma VPS só para partidas contra o computador e outra para salas em rede, contas, site e o resto. A mesa escolhe o servidor pelo tipo de partida, sem seletor nem balanceamento. É o passo mais barato se a parte 1 do item 165 mostrar que as partidas contra o computador são as que pesam; não cresce além de dois servidores sem virar (A) ou (B).

**O que vale para qualquer alternativa.**

- [ ] Contas valendo em todos: a sessão de quem entrou com o Google precisa ser aceita por qualquer servidor (o principal confirma, ou um token assinado que todos sabem conferir), e o histórico, o ranking e os torneios ficam num lugar só (o principal, ou o banco do item 66).
- [ ] Lista de salas (`/salas`), área de admin, Grafana e alertas juntando todos os servidores.
- [ ] A mesma versão em todos ao mesmo tempo (o `hello` já confere a versão), e o deploy de mais de uma VPS no Coolify.
- [ ] Reiniciar ou desligar um servidor sem derrubar as partidas dos outros; o aviso de manutenção (item 159) dizendo qual servidor.
- [ ] Custo de cada VPS a mais, comparado com subir a máquina atual (mais núcleos e memória) e com a otimização do item 165.

Decidido em 03/12/2026: escolher o caminho só depois da parte 1 (medição) e da otimização do item 165; até lá, as alternativas ficam registradas. A (D) depende da resposta da parte 1 (se as partidas contra o computador são as que pesam).

## 161. Processar no aparelho do jogador para aliviar o servidor

Ideia de 03/12/2026, ligada ao item 165: tirar do servidor trabalho que o aparelho do jogador pode fazer. Hoje o servidor roda o Forge inteiro de cada partida (regras e IA), e o aparelho só desenha a mesa; o que já sai do aparelho: textos, traduções e imagens das cartas (Scryfall e o cache), a repetição de partidas dos relatos e o laboratório de efeitos.

**Caminhos, do mais promissor ao menos.**

- **(1) Partida contra o computador no PC do jogador.** A mesa no PC leva junto o servidor do jogo (o `forge-bridge` com o Forge e um Java embutido) e, contra o computador, conecta nele mesmo, no próprio PC (a mesa no PC já sabe falar com `ws://127.0.0.1:7171/ws`, o endereço de teste). A partida inteira, inclusive a IA, que é a parte cara, roda no PC; a VPS só recebe o resultado no fim. Partidas contra o computador também funcionariam sem internet.
  - Peso: download bem maior (o Forge e um Java, centenas de MB) e 1 a 2 GB de memória no PC durante a partida; atualizar o Forge e as correções de cartas pelo atualizador que a mesa no PC já tem.
  - Ranking e estatísticas: o resultado de uma partida que roda no PC não é confiável (dá para mexer), então ela fica fora do ranking ou conta à parte.
  - Licença: o Forge é GPL; distribuir o Forge junto com a mesa no PC traz as obrigações da GPL (código-fonte disponível), a conferir.
- **(2) Estado só com o que mudou**: o servidor manda as diferenças e o aparelho monta a mesa a partir delas, em vez de o servidor montar e mandar o estado inteiro a cada mudança para cada jogador e espectador. Menos CPU no servidor e menos dados pela rede; já está nas sugestões do item 165.
- **(3) Conferir antes de mandar**: o aparelho confere o deck (formato, quantidades, legalidade) antes de enviar, para o servidor receber menos pedidos que vai recusar. O servidor continua conferindo tudo. Ganho pequeno.
- **(4) O Forge no navegador** (Java compilado para WebAssembly, com CheerpJ, TeaVM ou o GraalVM Web Image): só como experimento. O Forge é grande, usa muitos threads e reflexão, e o celular tem pouca memória; a chance de dar certo bem é baixa.
- **(5) Um jogador hospedando a partida em rede no próprio aparelho**: não recomendado. Quem hospeda vê as mãos e o grimório de todos e pode trapacear, e a partida cai se ele cair.

O que fica no servidor de qualquer jeito: partidas entre pessoas (as cartas escondidas só ficam seguras lá), contas, salas, ranking e histórico.

Decidido em 03/12/2026: **nenhum caminho por enquanto**. O (1) fica registrado (download grande, licença e ranking a resolver) e o (4) não ganha experimento. O (2) segue como sugestão do item 165, por ser trabalho do servidor.

**Reescrever os bots numa linguagem que gaste menos CPU: descartado (avaliado em 04/12/2026).**

- **A IA não se separa do Forge.** A IA (`forge-ai`, ~81 mil linhas) pensa simulando a partida no próprio motor de regras (`forge-game`, ~131 mil linhas, mais os ~34 mil roteiros de cartas). Reescrevê-la em Rust, C++ ou Go obriga a reescrever o motor e o intérprete de cartas inteiros, e não há motor de Magic em outra linguagem que cubra o Commander como o Forge. Deixar a IA fora do Java e o motor dentro seria pior: cada decisão mandaria o estado da partida de um lado para o outro.
- **A parte cara tem limite de tempo, não de trabalho.** O Monte Carlo para quando acaba o tempo dado a ele (`budgetNanos` e `turnBudgetNanos` do `FlatMonteCarloPicker`). Numa linguagem mais rápida, ele faria mais simulações no mesmo tempo: bot mais forte, mesma CPU. O que baixa a CPU é dar menos tempo a ele, que é o peso dos bots da 0.269.0 (item 165).
- **Ganho pequeno.** Nesse tipo de código, o Java com o JIT fica de 1,2 a 2 vezes de C++ ou Rust no máximo; o custo grande vem do algoritmo (Monte Carlo, `VisibleEvents.prevented()` quadrático, regras percorrendo todas as cartas), como mostrou o estudo do item 124.

**O que fazer no lugar, como complemento do (1).** No PC do jogador sobra CPU, e a VPS deixa de pagar as partidas contra o computador (no pico, 10 a 18 delas, a ~0,15 núcleo cada, contra 1 a 6 partidas em rede). O que pesa no PC é download, memória e tempo para começar, e isso se resolve sem reescrever:

- Java embutido enxuto, montado com `jlink` só com os módulos que o servidor usa (estimativa: ~50 MB).
- Roteiros das cartas no `cardsfolder.zip`, que o Forge já lê, com `LOAD_CARD_SCRIPTS_LAZILY` ligado (carrega só as cartas da partida): menos download, menos memória e menos espera ao subir. Hoje são 137 MB soltos.
- Só os recursos que o servidor usa: o `forge-gui/res` tem 479 MB, boa parte da tela do próprio Forge.
- A mesa no PC (Godot) sobe o servidor local em segundo plano e conecta em `127.0.0.1`.
- Depois, opcional: GraalVM Native Image (programa único, sobe rápido, menos memória), que exige configurar a reflexão do Forge e, sem perfil de otimização, pensa um pouco mais devagar que a JVM.
- Antes de decidir o (1), medir esse pacote: tamanho do download, memória e tempo até a primeira partida no PC. As estimativas acima não foram medidas.
- Ranking e licença GPL continuam como pendências do (1); a linguagem não muda nenhuma das duas.

Para a VPS enquanto isso, sem sair do Java: a correção do `prevented()` (item 124, parte 1) e testar Java 21/25 e outra coleta de lixo com 2 núcleos, medindo pela CPU por partida da fase 1 do item 165.

## 162. Níveis de conta: Bronze, Prata e Ouro

Pedido em 03/12/2026, ligado aos itens 165 e 159: em vez de só "com conta" e "sem conta", três níveis, e quanto maior o nível, menos limitação, inclusive na fila.

- **Bronze**: quem joga sem entrar com a conta.
- **Prata**: quem entrou com a conta (Google).
- **Ouro**: conta marcada pelo admin (por exemplo, apoiadores), com validade opcional.

**Decidido em 03/12/2026:**

| | Bronze | Prata | Ouro |
| --- | --- | --- | --- |
| Fila de espera (item 165) | espera a partir de X (10) | espera a partir do teto (12), na frente de Bronze | não espera até o teto + uma reserva só para Ouro (por exemplo, 2 vagas); acima disso, é o primeiro da fila |
| Bots com o servidor cheio (ideia do item 165) | limitado, conforme a variação escolhida | joga contra o computador | joga contra o computador |
| Os outros limites | iguais para todos por enquanto (prazos de inatividade, partidas ao mesmo tempo, força da IA) | | |

- O jogador vê o próprio nível: selo no menu da conta e na tela de espera da fila ("Prata: você passa na frente de quem joga sem conta"). Bronze vê o convite para entrar com a conta. Os outros jogadores não veem o nível de ninguém.
- **Só o admin faz alguém virar Ouro**, num painel novo da área de admin (aba **Contas Ouro**): busca a conta e a adiciona, com data de fim opcional (sem data, vale até tirar); fica guardado quem marcou e quando. Não há pedido, compra nem convite do lado do jogador.
- **Por enquanto, os únicos benefícios são os da tabela** (fila e bots com o servidor cheio). Outros ficam como recomendações, abaixo, para discutir depois.

**Tarefas.**

- [ ] Servidor: o nível de cada conta guardado no arquivo da conta (`Accounts.java`: `nivel` e `nivelAte`, Ouro só pelo admin), lido em `Rooms.owner(msg)`; sem conta é Bronze. Ouro vencido volta a Prata sozinho.
- [ ] `Capacity` (spec `docs/spec-desempenho-servidor.md`): três limites, X para Bronze, teto para Prata e teto + reserva para Ouro; fila ordenada por nível e depois por chegada.
- [ ] Área de admin, aba nova **Contas Ouro**: a lista das contas Ouro com a validade e quem marcou; buscar conta (por apelido, nome ou id, e a partir das partidas recentes) para adicionar, com data de fim opcional; tirar o Ouro; a reserva de Ouro junto dos limites da fila. Rotas `GET contas?busca=`, `PUT contas/{id}/nivel {nivel, ate}`.
- [ ] **Prévias dos selos** (Bronze, Prata, Ouro) no menu da conta e na tela de espera, nos temas escuro e claro e no celular deitado, para o usuário escolher **antes** de construir as telas.
- [ ] Mesa do navegador: selo do nível no menu da conta (`contaMenu`) e na tela de espera; convite para entrar com a conta para quem é Bronze; aviso quando o Ouro estiver para vencer (a decidir se entra).
- [ ] Mesa no PC: o selo no menu da conta e na tela de espera.
- [ ] Métricas com o nível como etiqueta fechada (`bronze`, `prata`, `ouro`): fila, espera, partidas iniciadas.
- [ ] Política de privacidade: dizer que o nível fica guardado na conta.
- [ ] Novidades nas duas mesas, com print do selo no menu da conta e na tela de espera.
- [ ] Testes do servidor: nível pela conta, Ouro vencido vira Prata, ordem da fila por nível, reserva de Ouro, só o admin muda o nível.

**Recomendações de novos benefícios (para discutir depois, nada decidido).**

Ligados à carga do servidor (os que mais combinam com o motivo dos níveis):

- **Prazos de inatividade maiores** para Prata e Ouro (por exemplo, 20 ou 30 minutos na tela final em vez de 10).
- **IA na força máxima** para Ouro quando o Monte Carlo ficar mais leve para todos (item 124, decisão B), como um estilo de computador "forte" só para Ouro.
- **Mais de uma partida ao mesmo tempo** para Ouro (jogar e assistir, ou duas mesas), com Bronze limitado a uma por aparelho e Prata a uma por conta.
- **Volta à partida mais longa** para Prata e Ouro quando a conexão cai (hoje 5 minutos para todos).
- **Mais espectadores** nas salas criadas por Ouro (hoje 20 por sala).

Sem custo de servidor (reconhecimento e conveniência):

- **Selo visível para os outros** na mesa e nas salas, só para quem quiser mostrar (hoje decidido: ninguém vê o nível dos outros).
- **Código de sala escolhido** e salas fixas que não expiram para Ouro (o servidor já aceita código escolhido em `host`).
- **Novidades em primeira mão**: testar recursos novos antes de todos (uma "mesa de testes" para Ouro).
- **Mais decks guardados na conta** ou mais decks públicos, se um dia houver limite.
- **Relatos com prioridade** na área de admin (marcados como de conta Ouro).
- **Molduras, tapetes ou capas** de deck exclusivas.
- **Bot com LLM** (item 163), se o custo por partida não couber para todos.

Fica para depois também: aviso ao jogador quando o Ouro estiver para vencer.

## 163. Bot baseado em LLM

Ideia alternativa e futura de 03/12/2026, ligada aos itens 165 (desempenho do servidor) e 124 (bots mais rápidos): um oponente do computador que decide com um modelo de linguagem (por exemplo, o Claude Haiku 5.5, `claude-haiku-5-5`, pelo custo e pela rapidez, ou o Sonnet 5.5 para um estilo "forte") em vez da IA do Forge. Nada decidido; é para discutir depois da medição do item 165.

**Por que pode interessar.**

- **Servidor**: a parte cara de uma partida contra o computador é a IA pensando (o Monte Carlo do Forge, ~0,15 núcleo por partida de Commander com 3 bots contra ~0,06 com 4 pessoas). O modelo roda fora da VPS; o servidor continua rodando as regras do Forge, mas sem simular jogadas. Troca CPU por custo de API, que cresce com o número de partidas.
- **Para o jogador**: um oponente que joga mais parecido com gente, com estilos (agressivo, controlador, "o amigo da mesa de Commander"), que pode explicar a jogada ("ataquei você porque você é a maior ameaça") e conversar no chat da partida (item 157) e na política da mesa de Commander.

**Alternativas, da mais leve à mais completa.**

- **(a) Só personalidade**: a IA do Forge continua decidindo tudo, e o modelo só escreve as falas do bot no chat a partir do que aconteceu (poucas chamadas por partida, custo baixo). Não alivia o servidor; é o jeito mais barato de testar se o jogador gosta.
- **(b) Híbrido (recomendado para começar, se entrar)**: o modelo toma só as decisões grandes (mulligan, o que lançar no turno, quem atacar e com o quê, alvos importantes, quem é a ameaça), e a IA do Forge, sem Monte Carlo, faz o resto (passar a prioridade, pagar mana, escolhas simples). Poucas chamadas por turno, e o Monte Carlo sai da conta.
- **(c) O modelo decide tudo**: a cada decisão, o servidor manda a mesa vista pelo assento do bot e a lista de ações válidas que o Forge oferece, e o modelo escolhe uma. É o mais fiel, mas são dezenas de decisões por turno: lento e caro.
- **(d) Modelo pequeno rodando no próprio servidor**: não recomendado. Sem GPU, a VPS de 2 núcleos ficaria mais carregada do que com o Monte Carlo.
- **(e) Modelo rodando no PC do jogador** (mesa no PC, com o caminho (1) do item 161): sem custo de API nem de servidor, mas pesado para o PC e com as mesmas dúvidas de download do item 161.

**Pontos a pesar.**

- **Jogada sempre válida**: o modelo escolhe numa lista de ações que o Forge gerou, nunca escreve uma jogada livre; resposta fora da lista, demora ou API fora do ar fazem a IA do Forge decidir no lugar, sem travar a partida.
- **Tempo**: uma chamada leva de 1 a vários segundos. A meta do item 124 (turno de bot com mediana de até 1 s) só cabe com poucas chamadas por turno, como no (b), e com as decisões do turno pedidas juntas.
- **Custo**: medir os tokens por partida (Commander com 3 bots é o caso caro) e decidir quem paga: para todos com um teto diário, só com o servidor cheio, ou como benefício de Prata ou Ouro (item 162).
- **Só o que o assento do bot vê**: o modelo recebe a mesma visão de um jogador naquele lugar (sem as mãos e o grimório dos outros), para não trapacear.
- **Privacidade**: não mandar apelido, conta ou IP de quem joga para o serviço externo; se o bot conversar no chat, o texto das pessoas vai para a API, o que entra na política de privacidade e precisa de aviso.
- **Força**: um modelo de linguagem pode jogar pior que o Forge em contas de combate e de mana; por isso o (b) deixa o cálculo com o Forge.

**Como seria o primeiro passo.** Um experimento no Laboratório, fora das partidas de verdade: um bot do tipo (b) num duelo, medindo o tempo por turno, os tokens por partida e se as jogadas fazem sentido, antes de qualquer decisão.

**Dúvidas anotadas.**

- [ ] Qual alternativa, se alguma: (a), (b) ou (c).
- [ ] Quem paga e com qual teto: todos, só com o servidor cheio, ou só Prata/Ouro.
- [ ] Se o bot conversa no chat, e com que aviso de privacidade.
- [ ] Se entra como um estilo de computador novo, ao lado dos que já existem, ou no lugar deles.

## 164. Mesa no PC: métricas de quem joga por ela

Pedido em 03/12/2026. Saber quantas pessoas usam a mesa no PC (`godot-table/`), como usam e se ela está indo bem, para comparar com a mesa do navegador e decidir onde investir. Hoje:

- O servidor só conta as conexões que se apresentam no `hello` (`mesa.ws.client.hello`, com `client` = godot). A mesa do navegador ainda não manda o `hello`, então nada separa as duas mesas nas outras métricas (partidas, jogadores conectados).
- A mesa no PC já manda a versão (`clientVersion`) e a do protocolo, mas elas não viram métrica; só a recusa por mesa desatualizada é contada (`mesa.requests.rejected`, motivo "desatualizada").
- Os downloads (o zip do Windows e o .tar.gz do Linux) e as aberturas (o atualizador sempre busca `/mesa-pc/versao.json`) só aparecem nos logs do nginx.
- A área de admin tem o funil semanal do navegador (`Funnel.java`), sem nada da mesa no PC.

O que medir:

- [ ] **A mesa do navegador também se apresenta** (`hello` com `client: 'web'`), para toda métrica abaixo separar navegador e PC.
- [ ] **Agora**: jogadores conectados e partidas vivas por mesa (etiqueta `client` em `mesa.players.connected` e `mesa.sessions`: navegador, PC ou as duas, quando é crossplay).
- [ ] **Partidas**: iniciadas e terminadas por mesa (a mesma etiqueta em `mesa.matches.started` e `mesa.matches.ended`), com duração, abandono e quantas são crossplay.
- [ ] **Pessoas, não conexões**: quantas pessoas diferentes abriram e jogaram pela mesa no PC por dia e por semana (com conta, pela conta; sem conta, por um identificador aleatório da instalação, criado na primeira abertura, sem nada do PC), somadas no servidor como no funil, só o total. E quantas voltam (abriu numa semana e jogou na seguinte).
- [ ] **Downloads e instalações**: cliques em Baixar na página `/baixar`, por sistema; downloads concluídos; instalações novas (primeira abertura), para ver quantos downloads viram jogador.
- [ ] **Versões em uso**: quantas mesas estão na versão atual, uma atrás ou mais antigas (etiqueta fechada, relativa à versão publicada, e não a versão em si, para não multiplicar séries) e quanto tempo o atualizador leva para levar todo mundo à versão nova.
- [ ] **Sistema e máquina**: Windows ou Linux, placa integrada ou dedicada e o degrau de qualidade que valeu (escolhido ou o do Automático), com etiquetas fechadas.
- [ ] **Saúde**: FPS médio e o pior 1% de cada partida (a mesa já mede o FPS), quedas de conexão e reconexões, e a mesa fechada sem querer (a abertura seguinte encontra a sessão anterior sem fechamento normal).

Onde ver:

- [ ] Grafana: seção **Mesa no PC** (agora, partidas por mesa, versões, sistemas, FPS).
- [ ] Área de admin: bloco semanal ao lado do funil, com downloads, instalações novas, pessoas que jogaram, partidas (e a parte do total) e versões.

Privacidade: nada de conta, apelido, IP ou nome da placa nas métricas, só etiquetas com valores fechados, como o resto do `Metrics.java`. O identificador da instalação serve só para contar, não aparece na área de admin e entra na política de privacidade (`/privacidade`).

Dúvidas anotadas:

- [ ] Contar quem joga sem conta pelo identificador da instalação (mais certo, mas entra na política de privacidade) ou só pelas contas e conexões (mais simples, mas conta a mais quem reconecta).
- [ ] Downloads pelo log do nginx (precisa levar a contagem para o Prometheus) ou só pelo clique na `/baixar` (conta a intenção, não o download).
- [ ] FPS e máquina: mandados ao servidor no fim de cada partida, ou só nos relatos, como hoje.

## 165. Desempenho do servidor com muita gente jogando

Pedido em 03/12/2026. Com a mesa ficando popular, o servidor (`forge-bridge`, um processo Java com `-Xmx4g` que roda o Forge inteiro de cada partida) virou gargalo. Este item junta o trabalho de desempenho do servidor: **medir** o que pesa, **proteger** a máquina (fila de espera e vagas paradas liberadas) e **otimizar** o que a medição apontar. Hoje o painel do Grafana já mostra partidas vivas por formato e modo (`mesa.sessions`), jogadores e conexões, CPU, heap e GC da JVM e o tempo do `tick` que publica o estado de todas as partidas a cada 50 ms (`Metrics.TICK`); não mostra quanto **cada** partida custa. Ligado aos itens 19 (limites; a linha "limite de partidas e salas abertas ao mesmo tempo" passa a ser feita aqui), 124 (bots mais rápidos), 113 (loops) e 66 (Postgres, se um dia houver mais de um servidor).

Ordem (decidida em 03/12/2026, revista no mesmo dia para pôr os avisos na frente, para os jogadores terem paciência enquanto a otimização é feita, e de novo para pôr o peso dos bots logo depois das métricas, porque as vagas paradas e a fila protegem a máquina mas não deixam as partidas mais rápidas):

1. **Já, sem código**: o aviso do servidor que existe hoje (área de admin → Aviso, sem horário) com um texto curto sobre o movimento e a lentidão nos horários de pico, até o painel do item 159 sair.
2. **Primeiro pacote do item 159** (painel de avisos, selo do estado do servidor, comunicado sobre a melhoria e melhores horários para jogar), com a contagem de vagas ocupadas da fase 1 da spec, que o selo usa.
3. **Fase 1 da spec** (`docs/spec-desempenho-servidor.md`): métricas, para medir o ganho do passo seguinte, de antes para depois.
4. **Peso dos bots em 3 níveis** (abaixo; item 124, partes 2 e 3, com as decisões A e B), que é o que mais sobe a capacidade (o limite é a CPU das partidas contra o computador) e a primeira melhoria que o jogador sente.
5. **Fases 2 e 3 da spec**: vagas paradas e a fila (X = 10, teto 12), como proteção.
6. Máquina maior ou mais de um servidor (item 160) só se não bastar.

A sonda de carga e o relatório da parte 1 vêm depois e ajustam o X.

**Ponto de partida (03/12/2026).** O primeiro olhar no Grafana indicava o limite em 15 partidas; a medição abaixo mostrou a saturação por volta de 12, e a fila começa com **X = 10 e teto 12** (decidido no mesmo dia).

**Medição em produção (03/12/2026, pelo Prometheus via Grafana: últimos 14 dias e o pico de hoje, das 13h às 17h30).**

- **A máquina tem 2 núcleos e 12,5 GB de memória.** A JVM enxerga 2 processadores (`system_cpu_count`) e nenhum container tem limite de CPU ou memória; a CPU da máquina inteira chega a 2,0 núcleos (100%).
- **O limite é a CPU, não a memória.** Das 13h20 às 17h10 a CPU da máquina ficou em 90–100% quase o tempo todo, com 11 a 19 partidas vivas, e a ponte sozinha respondia por ~90% dela. A memória "no limite" era o jeito da JVM: o heap usado chegou a 3,6 GB dos 4 GB, mas o que sobra depois da coleta (`jvm_gc_live_data_size_bytes`) ficou entre 1 e 2,4 GB, e a coleta de lixo tomou 2–7% do tempo. A máquina usava ~8,1 GB dos 12,5 GB.
- **A saturação começa por volta de 12 partidas** (média de 11,9 partidas nas amostras com a CPU da máquina acima de 95%), contando as que estão na tela final. As 15 do painel já são depois do limite.
- **Commander contra o computador pesa cerca de 2,5 vezes mais que Commander com 4 pessoas.** Regressão da CPU da ponte pelo número de partidas de cada tipo, nas amostras sem saturação (últimos 3 dias, a cada 2 min, R² = 0,7): **~0,15 núcleo por partida de Commander contra o computador** e **~0,06 núcleo por partida de Commander em rede**, mais ~0,08 núcleo de base. É a primeira resposta da parte 1, ainda por média: as partidas em rede foram poucas (média de 0,4 ao mesmo tempo, máximo 4,5), e a sonda de carga confirma por partida. A conta fecha com o que se vê: 2 núcleos ÷ 0,15 dá ~12 partidas contra o computador, o ponto em que a máquina satura.
- **A maior parte da carga é contra o computador**: no pico, 10 a 18 partidas contra o computador para 1 a 6 em rede.
- **Com a CPU cheia, todo mundo sente.** O `tick` que publica o estado de todas as partidas, que tem 50 ms de folga, levou em média até 64 ms em janelas de 5 minutos, com ciclos de 2 a 3,7 s: nesses momentos, o estado de **todas** as mesas atrasa segundos.
- **O painel não mostra a CPU de cada container.** O cAdvisor só enxerga a máquina inteira (`id="/"`); os painéis por serviço (ponte, nginx, Prometheus, Grafana) estão vazios. Falta conferir a configuração dele (cgroup v2 no host).
- Às 15h50 a CPU caiu a quase zero por alguns minutos com 9 partidas vivas e as conexões abertas, sem reinício (a ponte estava no ar havia 6,8 h): a explicar.

Avaliação de quanto a otimização pode subir o X (pelo código e pela medição acima; os números finais saem da parte 1). Como o limite é a CPU e quase toda ela vai para as partidas contra o computador, o que sobe o X é gastar menos CPU por partida contra o computador ou ter mais núcleos:

- **IA com menos Monte Carlo** (item 124, decisão B): o candidato mais forte. No estudo do item 124, o Monte Carlo era ~1,1–1,3 s dos ~2,3 s do turno de cada bot, e o Forge pensando sozinho, sem ele, ~0,26 s. Se o custo da partida contra o computador cair pela metade (de ~0,15 para ~0,08 núcleo), a mesma máquina passa de ~12 para ~20 partidas contra o computador. Estimativa: a sonda confirma.
- **Mais núcleos**: a máquina tem só 2. Uma VPS com 4 núcleos dobra a conta (de ~12 para ~24 partidas contra o computador, hoje) sem mudar código; com 8, quadruplica. É o alívio mais rápido, e soma com o Monte Carlo. Decidido em 03/12/2026: **primeiro o Monte Carlo** (item 124, decisão B); a máquina maior fica para depois, se não bastar.
- **Memória não limita hoje**: ~1–2,4 GB vivos com 11–19 partidas (na ordem de 100–150 MB por partida) e ~4 GB livres na máquina. Subir o `-Xmx` não sobe o X agora; só vai importar quando a CPU deixar de ser o limite (com 4 GB de heap, a memória apertaria perto de 25–30 partidas).
- **Tela final e partidas paradas (parte 2b)**: quase não gastam CPU (a partida terminada não roda nada; contra o computador, os bots esperam parados a vez de quem sumiu). Liberá-las não alivia a CPU, mas faz o X contar só quem está jogando, e solta memória.
- **Montar o estado menos vezes e publicar em mais de um thread**: o `tick` passou dos 50 ms com a CPU cheia; aliviar a montagem do estado ajuda no atraso que todos sentem, e um pouco na CPU.
- **A pausa do Forge** (item 124, decisão A) e a trava única não aumentam a capacidade: uma é espera, a outra atrasa as respostas.

**1. Medir: Commander contra o computador ou com 4 pessoas, qual pesa mais.**

A pergunta: uma partida de Commander com 1 pessoa e 3 bots usa mais o servidor que uma com 4 pessoas? A suspeita é que o bot gaste muito mais CPU por minuto (IA e Monte Carlo pensando, item 124) mas dure menos, e que a de 4 pessoas fique parada a maior parte do tempo, mas por muito mais tempo, segurando memória e mandando o estado para 4 conexões. A resposta precisa vir em números, por partida e por minuto de partida:

- [x] Primeira resposta, por média, com os dados de produção (03/12/2026, "Medição em produção" acima): Commander contra o computador ~0,15 núcleo por partida, Commander com 4 pessoas ~0,06. Falta confirmar por partida (abaixo).
- [ ] Consertar o cAdvisor para o painel mostrar a CPU e a memória de cada container (hoje só a máquina inteira). Feito no `docker-compose.yml` em 03/12/2026 (`privileged` e `/dev/kmsg`); falta conferir no ar depois do deploy.
- [x] Explicar a queda da CPU a quase zero às 15h50 de 03/12/2026 com 9 partidas vivas (travamento? todas as partidas esperando alguém?). Explicado em 04/12/2026 pelos jogos fantasmas: a CPU de produção ficou em ~95% das 01h30 às 07h30 com só 2 a 6 vagas ocupadas (e a memória viva em 2 a 3 GB), porque, no Commander contra o computador, quem perdia ou desistia e saía deixava os computadores jogando entre si: `Session.stop()` só marcava o pedido de parar, que o jogo lê quando espera uma pessoa, e sem pessoa no jogo ele nunca era lido. Esses jogos gastam CPU até um computador vencer; as quedas bruscas, sem partida fechando, são eles terminando. Corrigido no mesmo dia: o `stop()` encerra o jogo do Forge pela thread do jogo, como a tela do Forge faz (`GhostGameTest`). E, decidido no mesmo dia, o jogo termina assim que não sobra nenhuma pessoa nele (todas perderam ou desistiram), com a vitória dos computadores que sobraram, em vez de eles jogarem entre si para quem ficou assistindo.
- [x] Descobrir quais threads trabalham para cada partida (o laço do jogo do Forge, a IA e o Monte Carlo, o `BridgeEDT` do `UiDispatcher`, o `BridgePublisher`) para somar a CPU de cada uma (`ThreadMXBean.getThreadCpuTime`) na partida certa. Feito em 03/12/2026: a IA pensa em threads de vida curta criadas pela thread do jogo (uma `Game AI Eval` por decisão, um grupo por ataque), então a conta passou a ser pela amostragem do JFR (spec, fase 1).
- [ ] Métricas por partida no servidor, com etiquetas fechadas: CPU gasta (`mesa.match.cpu.seconds`, por formato, modo e quantas pessoas na mesa: 1 a 4), duração, bytes mandados aos navegadores e quantos estados foram montados; no fim de cada partida, também anotados no histórico (`MatchHistory`) para comparar depois. A CPU foi feita em 03/12/2026 (`mesa.match.cpu.used`, `mesa.match.cpu` e `cpu` no histórico; a duração já existia); faltam bytes e estados montados.
- [ ] Memória por partida: medir quanto o heap cresce com 1, 5 e 10 partidas de cada tipo abertas (no teste de carga abaixo), já que a JVM não diz a memória de cada partida em produção.
- [ ] Sonda de carga reproduzível (no molde do `AiSpeedProbe`, fora do `mvn test`): N partidas simultâneas de Commander com 1 humano automático + 3 bots, e N com 4 humanos automáticos que respondem no ritmo de gente (esperas sorteadas entre as jogadas, não "passa tudo" na hora); anota CPU do processo, heap depois do GC, tempo do `tick` e atraso das respostas.
- [x] Separar no `mesa.sessions` as partidas na tela final (`state="encerrada"`) das que estão em jogo, para o painel e a fila contarem certo. Feito em 03/12/2026.
- [ ] Painel no Grafana, seção nova **Custo das partidas**: CPU por minuto de partida e por partida inteira, por modo e pessoas na mesa; bytes por minuto; partidas vivas × CPU da máquina. Feita em 03/12/2026 sem os bytes (que esperam a métrica deles).
- [ ] Relatório com os números e a resposta (em `docs/carga-servidor-<data>.html`, como os outros relatórios), e quantas partidas de cada tipo a máquina de produção aguenta com folga: é com esse número que o limite da fila (parte 2) é ajustado.

**2. Fila de espera para quem joga sem conta, quando a mesa está cheia.**

Quando houver X partidas em jogo (mais as salas aguardando), quem não está com a conta conectada espera numa fila em vez de abrir mais uma partida; quem está com a conta passa direto (o que também incentiva criar conta). Quem já está numa partida nunca é afetado.

- **Reavaliada em 04/12/2026, antes de implementar**: a saturação em ~12 partidas e os ~0,15 núcleo do Commander contra o computador foram medidos com os jogos fantasmas rodando (parte 1), que gastavam CPU sem aparecer na contagem; às 6h de 04/12, com 1 partida, a CPU estava em 89%. A fila espera alguns dias de medição em produção depois do deploy das correções (CPU por partida, peso e vez de pensar dos bots). Também a decidir com esses números: se a fila conta partidas ou bots (a sala só com pessoas quase não pesa), e se o Médio fica mais leve.
- [ ] Dois limites configuráveis sem reiniciar (propriedade do servidor e campos na área de admin): X para quem está sem conta e o teto maior para todos. Começam em 10 e 12 (abaixo da saturação medida, ~12 partidas, ver "Medição em produção"); sobem quando o Monte Carlo mais leve ou uma máquina maior abrirem folga.
- [ ] Fila no servidor, em memória, por ordem de chegada (quem tem conta na frente, quando passar do teto maior): o pedido de começar partida contra o computador ou de criar sala entra nela; sai da fila quem desconectar ou cancelar; quando vaga um lugar, o primeiro é chamado e tem alguns segundos para começar antes de passar a vez.
- [ ] Nunca barrados: entrar numa sala já criada, voltar à partida (`rejoin`, inclusive depois de recarregar), revanche, próximo jogo da série na mesma sala e assistir. As salas de teste do Laboratório (abertas a todos) estão em aberto na spec.
- [ ] Mensagens novas no protocolo (`src/forge/protocol.ts`, `npm run protocol-doc`): posição na fila, tempo estimado e "sua vez".
- [ ] Tela de espera na mesa do navegador e na mesa no PC (`godot-table/`): "A mesa está cheia", posição e tempo estimado, botão para sair da fila e botão para entrar com a conta e passar na frente; o que dá para fazer enquanto isso (montar deck, ver novidades). O selo do estado do servidor (Tranquilo, Movimentado, Cheio) e os avisos de manutenção ficam no item 159.
- [ ] Métricas e painel: tamanho da fila, tempo de espera, quantos desistiram, quantos entraram com a conta para passar; alerta quando a fila ficar grande por muito tempo (junto com o alerta de CPU de `docs/spec-alerta-cpu.md`).
- [ ] Testes do servidor: entra na fila só sem conta e com o limite atingido, ordem de chegada, sai ao desconectar, quem volta à partida não espera, mudar o limite na área de admin vale na hora.
- [ ] Novidades nas duas mesas (`novidade.md` e `novidade-pc.md`) com print da tela de espera.

Decidido em 03/12/2026:

- **O que o limite conta:** partidas em jogo, fora as que estão na tela final; as salas aguardando jogadores contam como vaga reservada (é o que deixa o amigo entrar sem fila e impede o limite de estourar quando a sala começa). O peso por tipo de partida pode vir depois, com os números da parte 1.
- **O que entra na fila:** quem está sem conta e quer começar contra o computador ou criar sala. Entrar numa sala já criada passa direto.
- **Quem tem conta:** passa direto até um segundo limite, mais alto que X (por exemplo, X + 20%); acima dele, todos esperam, e quem tem conta vai na frente. Refinado no mesmo dia pelos níveis de conta (item 162): Bronze (sem conta) espera a partir de X, Prata (com conta) a partir do teto, e Ouro (marcado pelo admin) não espera até o teto + uma reserva só para Ouro.
- **Valores de X e do teto maior:** X = 10 e teto 12 (revisto em 03/12/2026 com a medição em produção, que mostrou a máquina saturando por volta de 12 partidas; antes estavam 15 e 18). Ficam ajustáveis na área de admin e sobem quando a otimização ou a máquina abrirem folga.

**2b. Liberar vagas paradas (decidido em 03/12/2026).**

Partidas e salas que ninguém está usando seguram memória e, com a fila, também vagas.

- [x] Tela final: 10 minutos sem ação na tela de resultado (sem revanche nem saída) fecham a partida, e a mesa volta ao início com aviso (feito em 03/12/2026; soltar o jogo do Forge ao fim da série fica para depois, porque a tela final quase não gasta CPU); ao terminar a série, soltar o jogo do Forge e guardar só o necessário para revanche, relato e histórico.
- [x] Contra o computador, sem jogada da pessoa: aos 13 minutos, aviso "Ainda está aí?" na mesa (qualquer clique responde); aos 15, a partida é encerrada como abandonada e a vaga é liberada. Feito em 03/12/2026.
- [ ] Sala aguardando jogadores: só com a fila ligada (servidor cheio), a sala que não começou há mais de 10 minutos fecha, com aviso para quem estava nela. Fora disso, sem limite. Fica para a fase 3, com a fila (o aviso `sala-parada` já existe nas duas mesas).
- [x] Em rede, jogador conectado mas sem jogar: hoje os outros já podem votar para pular a vez de quem demora mais de 2 minutos (`SkipVote`, "Demorando…" na mesa). Acrescentar a votação para **tirar** o ausente da partida, com a mesma regra da maioria dos conectados. A decidir ao fazer: quando ela aparece (por exemplo, depois de 2 vezes pulado na mesma partida, ou 5 minutos sem jogar), o que acontece com as cartas dele (sai como quem concede, como hoje ao sair da partida) e o texto do aviso para quem é tirado. Feito em 03/12/2026: depois de 2 vezes pulado por votação na mesma partida, a votação seguinte é para tirar; sai como quem concede; quem é tirado vê "Você saiu da partida por votação: a mesa esperou demais pela sua vez."
- [x] Métricas: quantas partidas e salas cada regra fechou, para ver se os prazos estão certos. Feito em 03/12/2026 (`mesa.idle.closed`, por caso).
- [x] Novidades nas duas mesas, com print do aviso "Ainda está aí?", da votação para tirar e do aviso de partida fechada; cenário no Laboratório para a votação para tirar, se a mesa montada reproduzir. Feito em 03/12/2026, sem o cenário (a mesa montada não reproduz a espera de 2 minutos três vezes).
- [x] Testes do servidor de cada prazo (com os prazos encurtados por propriedade, como o `MESA_SLOW_MS`). Feito em 03/12/2026 (`IdleSweeperTest`, e o teste de partida `test-skip-remove.mjs` para a votação).

**3. Próximos passos (depois da medição, na ordem que ela apontar).**

- [ ] Bots mais leves: as partes 1 a 3 do item 124 (prevenção sem custo quadrático, pausa do Forge, força do Monte Carlo), agora também pelo custo no servidor, não só pela velocidade.
- [ ] Partidas paradas: tempo máximo para sala vazia ou sem jogada (hoje só a partida sem ninguém conectado fecha, depois de 5 minutos, `mesa.grace`), e o vigia de loops do item 113.
- [ ] Estado mais leve: mandar só o que mudou em vez do estado inteiro a cada mudança, e/ou compressão no WebSocket (`permessage-deflate`, hoje desligada no servidor), se a parte 1 mostrar que a rede ou a montagem do estado pesam.
- [ ] Memória: ajustar o `-Xmx` e o coletor (G1 ou ZGC) com os números da parte 1, e conferir o que cada partida carrega do Forge que poderia ser compartilhado.
- [ ] Mais de um servidor: só se uma máquina não bastar; alternativas no item 160 (seletor, distribuição automática, separar por tipo de partida).
- [ ] Processar no aparelho do jogador: item 161 (partida contra o computador no PC do jogador, estado só com o que mudou).

**Peso dos bots em 3 níveis, pela carga do servidor (decidido em 03/12/2026).**

O Forge já tem os botões para isso, por bot e lidos a cada decisão (`AiController.flatMonteCarloConfig()`), então o peso pode mudar no meio da partida:

| Peso | Como (no Forge) | Pensamento do bot (estudo do item 124) |
| --- | --- | --- |
| **Pesado** (hoje) | Monte Carlo na força máxima (`setFlatMonteCarloMaxOverride(true)`) | até 1,5 s por decisão e 6 s por turno |
| **Médio** | modo de celular do Forge (`game.AI_FLAT_MONTE_CARLO_LITE`, sem a força máxima) | até 600 ms por decisão e 2,5 s por turno |
| **Leve** | sem Monte Carlo, só as regras do perfil (`setFlatMonteCarloOverride(false)`) | ~0,26 s por turno (o Forge pensando sozinho) |

- **O que decide**: o estado do servidor (item 159): Tranquilo → Pesado, Movimentado → Médio, Cheio → Leve. Com **piso pelo nível de conta** (item 162): Ouro nunca desce de Pesado, Prata nunca de Médio. Numa mesa com mais de uma pessoa (sala completada com o computador), vale o maior nível entre elas.
- **Quando muda**: também no meio da partida, a cada mudança do estado do servidor (que já sobe na hora e só desce depois de 3 minutos calmos); volta ao peso normal quando o movimento baixa.
- **O jogador sabe**, de forma discreta: uma linha na escolha da partida e no painel de avisos ("Servidor cheio: o computador pensa mais rápido, e fica um pouco mais fraco, até o movimento baixar").
- Resolve a decisão B do item 124 (o Monte Carlo) e é a variação (d) da ideia abaixo, agora para todos com o piso por nível.
- **Efeito esperado no servidor (estimativa de 03/12/2026, a medir)**: a diferença medida em produção entre Commander contra o computador (~0,15 núcleo) e com 4 pessoas (~0,06) é, quase toda, o pensamento dos bots; no estudo do item 124, o Monte Carlo era ~1,1–1,3 s do turno de cada bot e o resto do Forge ~0,26 s (a pausa do Forge é espera, não gasta CPU). Então o Leve deve deixar a partida contra o computador perto do custo da de pessoas, e a mesma máquina de 2 núcleos passaria de ~12 para algo como 20–25 partidas contra o computador; o Médio fica no meio. Menos simulações também criam menos lixo na memória (menos coleta). Os números certos saem da medição abaixo.
- **Teto do turno** (decisão C do item 124, 03/12/2026): passou de 5 s de pensamento no mesmo turno, o bot joga o resto do turno no Leve, qualquer que seja o peso ou o piso.
- **Pausa do Forge** (decisão A do item 124, 03/12/2026): sai do servidor junto com o peso dos bots; o ritmo fica com a fila da mesa.
- **Cuidado com o vaivém**: o peso baixa a CPU, e a CPU é uma das entradas do estado do servidor. Com o servidor cheio, os bots ficam leves, a CPU cai, o estado volta a Movimentado, os bots ficam pesados e a CPU sobe de novo. Para não oscilar, o peso deve subir de volta mais devagar do que o estado (por exemplo, 10 minutos calmos em vez de 3) e o estado pode pesar mais as vagas ocupadas do que a CPU na hora de baixar.

Tarefas:

- [x] Servidor: tirar a pausa do Forge (`YIELD_SKIP_PHASE_DELAY`, item 124 parte 2) e o teto de 5 s por turno caindo para o Leve (item 124 parte 3). Feito em 03/12/2026.
- [x] Servidor: aplicar o peso aos bots de cada partida ao começar e a cada mudança do `ServerStatus` (os overrides do `AiController` de cada jogador do computador e o `AI_FLAT_MONTE_CARLO_LITE` do jogo), com o piso pelo nível das pessoas da mesa; métrica do peso em uso (partidas por peso). Feito em 03/12/2026 (`BotWeight`): o peso vale para a partida inteira pelos campos do `Game` que o Forge lê a cada decisão, sem mexer em cada bot; o publicador confere a cada 50 ms. O peso do servidor fica leve na hora e só volta a pesar depois de 10 minutos com o estado mais baixo (além dos 3 do próprio estado). Piso: só Prata por enquanto (quem entrou com a conta), porque as contas Ouro (item 162) ainda não existem. Métricas `mesa.bots.weight` e `mesa.bots.turn.capped`; `-Dmesa.bots.peso=pesado|medio|leve` fixa o peso para sondas.
- [ ] Medir com a `AiSpeedProbe` e a CPU por partida (spec do item 165, fase 1) o custo de cada peso, para ajustar os limites de vagas e a tabela acima. Medido em 03/12/2026 (local, Commander com 3 bots e sempre os mesmos 3 decks prontos, a pessoa passando a vez, 20 turnos, a CPU por partida da fase 1): **Pesado 2,25 s de CPU por turno** (82 s para os 20 turnos; o teto de 5 s entrou 3 vezes), **Médio 1,76 s** (−22%, 53 s) e **Leve 0,75 s** (−67%, 34 s). O Leve corta dois terços, como o estudo previa; o Médio corta menos que o esperado. Uma rodada de cada; a produção, com a CPU por partida, confirma. Falta ver em produção e, se o Médio continuar perto do Pesado, decidir se ele fica mais leve.
- [ ] Mesa: a linha na escolha da partida (com o estado do servidor) e no painel de avisos; novidade nas duas mesas, com print. Feito em 03/12/2026 na faixa do estado do servidor e no painel de avisos (e, com ele, na página `/avisos` da mesa no PC), com o peso em `status.bots` do `/api/avisos`; a linha na escolha da partida fica para o item 158, que está refazendo essa tela (decidido no mesmo dia).
- [ ] Depois do deploy (antes dele, o aviso do servidor com o horário do reinício), o admin publica o comunicado no painel de avisos (rascunho):
  > **Com o servidor cheio, o computador joga mais rápido**
  >
  > Quando o servidor está cheio, o computador pensa menos em cada jogada: as partidas ficam rápidas para todos, e ele fica um pouco mais fraco até o movimento baixar. Quem tem conta mantém um oponente mais forte.
- [x] Teste do servidor: peso por estado e por nível, troca no meio da partida valendo na decisão seguinte, piso pelo maior nível da mesa. Feito em 03/12/2026 (`BotWeightTest`).

**Vez de pensar dos bots (decidido em 04/12/2026).**

No máximo uma decisão de computador por núcleo ao mesmo tempo, no servidor inteiro, e as outras esperam na ordem de chegada. Com o servidor cheio, só os computadores ficam mais lentos; as partidas entre pessoas e a publicação do estado deixam de disputar a CPU com todos os bots pensando juntos. Não muda a partida que a pessoa escolheu (ao contrário das ideias de menos bots abaixo) nem depende dos limites da fila, que esperam a medição em produção.

- [x] Servidor: `BotThinking` (a vez, por jogo, com `mesa.bots.simultaneos`, padrão um por núcleo) e `BotPlayer` (o jogador de IA do Forge que pede a vez na jogada com prioridade, no ataque e no bloqueio). A vez é pega antes de o Forge abrir o prazo de pensamento, então esperar não tira tempo do bot; não conta no teto de 5 s do turno; as cópias que a IA simula nunca pedem a vez; o jogo que passa a esperar uma pessoa devolve a vez; espera acima de `mesa.bots.esperaMaxMs` (30 s) pensa sem a vez. Métricas `mesa.bots.turn.permits`, `.thinking`, `.queued`, `.wait` (p50 e p95) e `.overflow`. Feito em 04/12/2026 (`BotThinkingTest`).
- [x] Medido em 04/12/2026 (local, o servidor preso a 2 núcleos como a produção, 6 Commanders contra 3 bots no Pesado ao mesmo tempo por 150 s, uma rodada de cada): **com a vez (2 ao mesmo tempo)**, o `tick` médio foi 14 ms e o eco de um ping p95 11 ms; **sem limite**, 28 ms e 45 ms. Os bots esperaram em média 137 ms por decisão (p95 0,7 s) e jogaram 135 turnos contra 167 sem limite, mas sem limite o teto de 5 s entrou 84 vezes (bots caindo para o Leve porque a CPU disputada esticava o pensamento) contra 6 com a vez: com a vez, eles pensam menos turnos, mas na força escolhida. A CPU das partidas foi a mesma (129 s e 123 s).
- [ ] Depois do deploy, conferir no painel a espera da vez (p95) e o tempo do `tick` com o servidor cheio, e ajustar `mesa.bots.simultaneos` (1 deixa um núcleo inteiro para o resto; 2 é o padrão).

**Ideia alternativa: desativar os bots enquanto o servidor estiver cheio (03/12/2026, a discutir).**

Pela medição em produção, a partida de Commander contra o computador custa ~0,15 núcleo e a de 4 pessoas ~0,06, e no pico há de 10 a 18 partidas contra o computador para 1 a 6 em rede. Desligar os bots quando o servidor está cheio atacaria direto o que pesa. Variações, da mais dura à mais leve:

- **(a) Sem partida nova contra o computador** com o estado Cheio (item 159): o botão "Computador" fica indisponível, com a explicação e um atalho para as salas públicas (`/salas`) e para criar sala. Quem já está jogando continua.
- **(b) Só o Commander com 3 bots fica indisponível**; duelo contra 1 bot e Commander com 1 ou 2 bots continuam (o duelo contra o computador custa bem menos, ~0,06 núcleo, pela mesma medição).
- **(c) Menos bots por mesa**: no Cheio, o Commander contra o computador sai com no máximo 2 bots.
- **(d) Bots mais leves em vez de desligados**: no Cheio, as partidas novas contra o computador usam a IA sem Monte Carlo (item 124, decisão B), mais fraca e bem mais barata; mais simples para o jogador do que proibir.
- **(e) "Completar com o computador" nas salas** (`fill-computers`) indisponível no Cheio.

Pontos a pesar: a maior parte de quem joga hoje joga contra o computador, então (a) recusa a maioria das pessoas justamente no pico, e partida em rede depende de achar gente; com a fila (parte 2), (a) vira "fila só para partidas contra o computador", que pode ser a forma mais justa. A explicação no momento da escolha usa o estado do servidor e os textos do item 159. Pode ser alternativa à fila ou complemento (a fila para quem está sem conta, e (b), (c) ou (d) para todos).

A decidir com a fila e o Monte Carlo: se entra, qual variação e se no lugar da fila ou junto dela. Decidido em 03/12/2026 que, se entrar, vale só para Bronze: Prata e Ouro continuam jogando contra o computador com o servidor cheio (item 162).

**Limite de bots por mesa, pela carga e pelo nível (decidido em 03/12/2026: entra em breve).**

Decidido em 03/12/2026: o número de bots por mesa vai ser **limitado em breve**, complementando o peso dos bots. O limite sai de três validações, lidas juntas:

- **Uso de CPU** do servidor (a da ponte, a mesma que o estado do servidor do item 159 já usa).
- **Quantidade de partidas** em jogo (as vagas ocupadas da `Capacity`, fase 1 da spec, sem a tela final).
- **Nível do jogador** (item 162: Bronze sem conta, Prata com conta, Ouro marcado pelo admin); numa mesa com mais de uma pessoa, vale o maior nível entre elas.

Com o item 158, "contra o computador" deixa de existir à parte: toda partida é uma sala, e os bots ocupam lugares. O limite vale então em **todo lugar que vira bot**: a sala criada com o padrão (você + 3 bots), trocar um lugar de Pessoa para Bot e o **Completar com bots**, que fica disponível a qualquer momento antes de começar. Refina a variação (c) acima: em vez de desligar o computador, a mesa sai com menos bots quando a carga pede, e os lugares que sobram ficam para pessoas. Proposta de tabela, a acertar com os números da parte 1 (as três validações podem virar um estado só, como o selo do item 159, ou limites próprios para CPU e para partidas):

| Estado do servidor | Bronze (sem conta) | Prata | Ouro |
| --- | --- | --- | --- |
| **Tranquilo** | sem limite (até 3) | sem limite | sem limite |
| **Movimentado** | 1 bot | sem limite | sem limite |
| **Cheio** | 1 bot | 1 bot | sem limite |

- **Por que ajuda**: o custo cresce com os bots na mesa. Pela medição em produção, o duelo contra 1 bot custa ~0,06 núcleo e o Commander com 3 bots ~0,15; o custo de cada bot a mais sai da medição por partida (parte 1), com 1, 2 e 3 bots.
- **Só nas partidas novas**: quem já começou com 3 bots continua com eles; o limite é lido ao começar a partida, como o estado do servidor naquele momento.
- **O Commander com 1 bot vira Commander a dois.** Os outros lugares podem ser completados por pessoas (sala com convite ou pública), o que também leva gente para as partidas em rede, que pesam menos.
- **O jogador sabe na hora da escolha**: os lugares 2 e 3 do computador ficam indisponíveis, com a explicação ("Servidor movimentado: no máximo 1 computador por partida") e, para quem está sem conta, o atalho para entrar com a conta e jogar com mais; mais o atalho para as salas públicas.
- **Mesa com mais de uma pessoa** (sala completada com o computador): vale o maior nível entre elas, como no peso dos bots.
- **Vaivém**: como no peso dos bots, o limite volta só depois de alguns minutos calmos, não no primeiro alívio da CPU.

Tarefas (se entrar):

- [ ] Servidor: `BotLimit` (novo) diz quantos bots uma mesa pode ter agora, pela CPU, pelas partidas em jogo e pelo maior nível das pessoas da mesa, com os limites ajustáveis na área de admin sem reiniciar (como os da `Capacity`). Conferido ao criar a sala com bots, ao trocar um lugar para Bot, no Completar com bots (`fill-computers`) e de novo ao Começar; no modo antigo (`start`, que a mesa no PC ainda usa até ser adaptada), na hora de começar. Recusa com motivo próprio (`mesa.requests.rejected`, motivo "limite-bots"), métrica de mesas que saíram com o limite e gauge de bots em jogo.
- [ ] Protocolo: o limite atual no estado da sala (quantos lugares de bot ainda cabem e o motivo), para a mesa mostrar antes de o jogador tentar.
- [ ] Mesa do navegador (sala do item 158) e mesa no PC: os lugares que não podem virar bot indisponíveis com a explicação ("Servidor movimentado: no máximo 1 bot por mesa") e os atalhos (entrar com a conta, convidar, salas públicas); novidade nas duas mesas, com print.
- [ ] Área de admin e Grafana: os limites em uso, quantos pedidos de bot foram recusados por motivo (CPU, partidas, nível) e quantos bots estão em jogo.
- [ ] Teste do servidor: limite por CPU, por partidas e por nível; maior nível da mesa; partida já começada sem mudança; Completar com bots respeitando o limite.

Dúvidas anotadas:

- [ ] A tabela: Bronze limitado já no Movimentado ou só no Cheio; Prata com 1 ou 2 bots no Cheio.
- [ ] Junto com o peso dos bots (1 bot Leve no Cheio é o caso mais barato) ou no lugar dele.
- [ ] Junto com as variações (a) a (e) acima ou no lugar delas (por exemplo, para Bronze no Cheio, 1 bot em vez de nenhuma partida contra o computador).
- [ ] Se vale também nas salas de teste do Laboratório.
- [ ] Como as três validações se juntam: pelo estado do servidor (Tranquilo, Movimentado, Cheio, que já junta CPU e vagas) ou com limites próprios para a CPU e para as partidas.
- [ ] O que acontece com o bot já sentado numa sala que ainda não começou quando a carga sobe: fica (o limite só vale para lugares novos) ou sai.
- [ ] Se há também um teto de bots no servidor inteiro, além do limite por mesa.

**Ideia alternativa e futura: um bot baseado em LLM (03/12/2026, a discutir).** Tira do servidor a parte cara da IA (o Monte Carlo) e troca CPU por custo de API; alternativas, riscos e dúvidas no item 163.

**Sugestões: o que medir, o que limitar e como aliviar (03/12/2026, a escolher depois da medição).**

Cada sugestão vira tarefa da parte 3, ou decisão, quando for escolhida. Os pontos marcados com "hoje" foram conferidos no código nesse dia.

O que medir, além da parte 1:

- **O `tick` por partida, não só o total.** Hoje um único thread (`BridgePublisher`) publica o estado de **todas** as partidas a cada 50 ms, uma depois da outra: uma partida pesada (campo cheio, muitos espectadores) atrasa a de todo mundo. Medir o tempo de cada partida no `tick` e quantas vezes o ciclo passa dos 50 ms, para ver se o gargalo é esse thread antes da CPU.
- **Tempo da jogada até a resposta**: do clique chegar ao servidor até o estado seguinte sair (p50 e p95, por modo). É o que a pessoa sente como "travado", e mostra se a fila ou o limite estão no ponto certo.
- **Trava única de todas as partidas** (encontrada em 03/12/2026): o servidor tem um só `HeadlessGui` com um só `UiDispatcher`, e a trava dele serializa as atualizações de tela do Forge e as jogadas recebidas dos navegadores de **todas** as partidas. Com muitas partidas, o clique numa mesa espera o trabalho de outra. Medir quanto tempo cada um espera pela trava e quanto tempo a segura (p50 e p95, por partida); se pesar, avaliar uma trava por partida, conferindo antes o que do Forge é compartilhado entre partidas e precisa continuar serializado.
- **Estados montados e tamanho deles**: hoje cada assento e **cada espectador** ganha um estado montado do zero a cada mudança (`Session.tick` chama `view.state` para cada um). Contar estados por segundo e bytes por partida, separando jogadores e espectadores.
- **Threads vivas por partida e no total** (laço do Forge, IA, `BridgeEDT` do `UiDispatcher`, que hoje não tem teto) e memória viva depois do GC dividida pelas partidas vivas: a memória média por partida em produção.
- **Turno do bot em produção** (o mesmo número da sonda do item 124), por formato e quantos bots na mesa.
- **Ciclo de vida das vagas**: quanto tempo as partidas ficam na tela final, quanto tempo salas ficam aguardando sem começar (e quantas nunca começam), quantas partidas ficam no período de graça de 5 minutos com todos desconectados, quanto tempo de partida passa sem nenhuma jogada de pessoa.
- **Picos por hora e dia da semana**: partidas vivas e CPU nos horários cheios, para saber se o problema é o pico (fila resolve) ou a média (precisa de máquina ou de otimização).
- **Reinício do servidor**: quantas conexões voltam ao mesmo tempo depois de um deploy, já que todas as mesas tentam reconectar juntas.

O que limitar:

- **Partidas ao mesmo tempo**: no total, com a fila da parte 2, e **por pessoa** (uma partida viva por conta, aparelho ou IP; começar outra encerra ou pergunta sobre a anterior) e salas abertas por IP (item 19).
- **Partidas sem ninguém jogando**: hoje nada encerra uma partida contra o computador em que a pessoa sumiu sem fechar a aba nem uma partida em rede com alguém ausente. Encerrar contra o computador depois de N minutos sem jogada e, em rede, um relógio de vez (ausente perde a vez, depois a partida); sala aguardando por mais de N minutos fecha. Decidido: ver a parte 2b.
- **Tela final**: dúvida "partida já terminada, com os jogadores ainda na tela de resultado, continua gastando recurso?", respondida pelo código em 03/12/2026:
  - **Memória: sim.** A partida continua viva no servidor (`Rooms.byCode`) com o jogo do Forge inteiro (`HostedMatch` e `Game`: todas as cartas e o registro), o diário da partida (`MatchJournal`: decks de todos, retratos do Forge dos últimos turnos e as ações) e o histórico do desfazer. Quanto isso ocupa ainda precisa ser medido (parte 1).
  - **CPU: quase nada.** O laço do jogo do Forge já terminou; o `tick` passa pela partida a cada 50 ms e volta logo, porque nada mudou.
  - **Conexões: sim**, uma por jogador na tela final, mais os espectadores.
  - **Por quanto tempo:** contra o computador, até a pessoa sair (voltar ao início manda `leave` e a partida fecha na hora); em sala, até o último jogador sair. Quem fecha a aba libera depois dos 5 minutos de graça. **Quem deixa a aba aberta na tela final segura a partida para sempre**: nada fecha uma partida terminada com alguém conectado.
  - **Conta como "jogando" no painel:** o `mesa.sessions{state="jogando"}` (Partidas em andamento no Grafana) conta toda partida com jogo do Forge criado, então inclui as que já acabaram e estão na tela final. A fila da parte 2 precisa contar só as que estão em jogo.
  - O que fazer (decidido em 03/12/2026, tarefas nas partes 1 e 2b): separar no painel as partidas na tela final (estado "encerrada", que a área de admin já mostra); **10 minutos sem ação na tela de resultado** (sem revanche nem saída) fecham a partida, e a mesa volta ao início com aviso; e, ao terminar a série, soltar o jogo do Forge e guardar só o necessário para revanche, relato e histórico.
- **Período de graça de reconexão** (5 minutos hoje, `mesa.grace`) mais curto quando o servidor estiver cheio.
- **Espectadores**: hoje até 20 por sala e sem teto no total. Baixar por sala, pôr um teto geral e mandar o estado para quem assiste com menos frequência (por exemplo, 4 vezes por segundo em vez de 20).
- **Força da IA e tempo de pensar** (item 124): teto por decisão e por turno, e menos Monte Carlo quando o servidor estiver cheio.
- **Mensagens por conexão** (item 19), para um cliente com defeito não ocupar o servidor.

Como aliviar sem limitar quem joga:

- **Modo "servidor cheio" automático**: passando de um nível de CPU ou de partidas vivas, liga sozinho a fila, a IA mais leve nas partidas novas e o estado mais espaçado para espectadores; volta ao normal quando a carga cai. Aviso na área de admin e alerta.
- **Montar o estado uma vez por ponto de vista**: espectadores que olham o mesmo assento recebem o mesmo texto já pronto, em vez de um estado montado para cada um.
- **Publicar em mais de um thread** (um grupo pequeno de threads, ou cada partida no seu ritmo), para uma partida pesada não atrasar as outras.
- **Pessoas antes dos bots**: a IA pensando com prioridade de thread mais baixa, para o clique de uma pessoa não esperar o bot de outra mesa.
- **Estado só com o que mudou e compressão** (parte 3), se o tamanho do estado pesar.
- **Reconexão espalhada**: depois de um reinício, cada mesa espera um tempo sorteado antes de reconectar, para não chegarem todas no mesmo segundo; deploy fora do horário de pico, com aviso antes.
- **Máquina**: com os números da parte 1, decidir entre mais CPU e memória na mesma máquina, tirar Prometheus e Grafana da máquina do servidor, ou partir para mais de um servidor (parte 3).

**Dúvidas anotadas.**

- [x] O `JAVA_OPTS` (`-Xmx4g`) controla a memória da ponte; existe limite parecido para CPU? Respondido em 03/12/2026: o `-Xmx4g` limita só o heap da JVM (o processo usa mais: threads, metaspace, buffers da rede), e **nada limita a CPU hoje**: o `docker-compose.yml` não tem `cpus` nem `mem_limit` em nenhum serviço, e a JVM enxerga e usa todos os núcleos da máquina. Dá para limitar em dois níveis: no container (`cpus`, `cpu_shares` e `mem_limit` no `docker-compose.yml`, ou nos limites de recurso do serviço no Coolify) e na JVM (`-XX:ActiveProcessorCount` faz a JVM se dimensionar para menos núcleos, mas não impede o uso; `-XX:ParallelGCThreads`/`ConcGCThreads` para o coletor). Um teto de CPU não recusa partidas, só deixa todas mais lentas quando a máquina enche: protege o resto (nginx, que serve o site e as imagens; Prometheus; Grafana), mas não substitui a fila da parte 2.
- [ ] Decidir com os números da parte 1: `cpu_shares` mais alto para o `web` (nginx) do que para a ponte, para o site nunca ficar sem CPU; `mem_limit` na ponte um pouco acima do `-Xmx` (para o container cair e reiniciar em vez de levar a máquina junto); e se vale um teto de `cpus` na ponte ou só a fila.

## 166. Redeploy agendado no Coolify, com o repositório atualizado

Pedido em 03/12/2026. Hoje cada deploy no Coolify é feito à mão. A ideia é publicar sozinho o que entrou na `main`, num horário fixo e vazio, em vez de reiniciar a mesa no meio do movimento. O Coolify não tem um "redeploy agendado": as **Scheduled Tasks** dele só rodam um comando dentro de um container já no ar, sem rebuild. O caminho é chamar no horário a URL de deploy do recurso (`/api/v1/deploy?uuid=<uuid>&force=false`, com um token de API com permissão **deploy**). Cada deploy já baixa o último commit da branch configurada, desde que o campo **Git Commit SHA** do recurso fique vazio ou em `HEAD`.

Todo deploy reconstrói e reinicia o servidor, o que derruba as partidas e salas abertas mesmo sem commit novo. Por isso o agendamento só faz o deploy quando a `main` mudou desde o último. Ligado ao item 165 ("deploy fora do horário de pico, com aviso antes" e reconexão espalhada) e ao item 159 (aviso aos jogadores).

- [ ] No Coolify: ligar a API (**Settings → API Access**), criar o token em **Keys & Tokens → API tokens** e copiar a **Deploy Webhook** da aba **Webhooks** do recurso; testar à mão com `curl -H "Authorization: Bearer <token>" "<url>"`.
- [ ] Workflow do GitHub Actions com `schedule` (e `workflow_dispatch` para rodar à mão), com o token e a URL nos segredos do repositório (`COOLIFY_TOKEN`, `COOLIFY_DEPLOY_URL`), fora do servidor.
- [ ] Só fazer o deploy se a `main` mudou desde o último deploy publicado (comparar o commit da `main` com o da versão no ar, por exemplo pela versão que o site mostra, ou guardar o último commit publicado).
- [ ] Só fazer o deploy com os testes da `main` passando (o workflow `Mesa` verde no último commit).
- [ ] Horário: o mais vazio do painel de melhores horários (item 159), em UTC no `cron` do workflow.
- [ ] Aviso antes: publicar um aviso do servidor alguns minutos antes do deploy ("A mesa vai reiniciar às 5h para atualizar"), pela área de admin, e esperar as partidas abertas acabarem ou um tempo máximo.
- [ ] Decidir: deploy agendado (uma vez por dia, no horário vazio) ou **Automatic Deployment** do Coolify a cada push na `main` (mais simples, mas reinicia a qualquer hora). Recomendado o agendado, pelo motivo acima.

## 167. Versão 1.0

Pedido em 04/12/2026. A mesa já tem conteúdo de 1.0 (Commander e formatos de dois, salas com pessoas e bots, contas, construtor, decks prontos, chat, Laboratório, relatos), mas um lançamento traz gente nova, e o que falta é o que quebra com ela. A 1.0 sai quando todas as condições abaixo valerem. Como a regra do `CHANGELOG.md` sobe o **X** só quando algo deixa de funcionar como antes, a 1.0 é publicada à mão como marco: `npm run publicar-versao -- --x`, com um item de novidade próprio.

- [ ] **Capacidade (item 165):** a fila de espera e o peso dos bots em 3 níveis no ar, e a medição mostrando o dobro das partidas de hoje (~24, contra a saturação em ~12 de 03/12/2026) sem o `tick` passar dos 50 ms.
- [ ] **Limites contra abuso (item 19):** limite de partidas e salas por IP e de mensagens por conexão na ponte, com a mensagem em português para o jogador.
- [ ] **Telas firmes:** a sala e a tela inicial (Saguão, Nova mesa) sem mudança grande por duas semanas seguidas; só correções e ajustes.
- [ ] **Cópia de segurança:** contas, sessões, histórico e relatos com backup automático e uma restauração testada de verdade, num servidor limpo. Decidir junto se o item 66 (Postgres) entra antes ou depois da 1.0.
- [ ] **Falhas conhecidas de regra (`TESTES.md`):** corrigir as que tocam o jogo, não a máquina de teste: "Timeout Bo3 next game" e a entrada que muda de número com "passar sozinho" desligado (`test-preferences`), a validação do sideboard no Bo3 (`test-protocol`), quem assiste não ver a janela de espera do Grisly Salvage (`test-reveal-choose`) e quem desistiu ainda receber a própria mão como espectador (`test-commander`).
- [ ] **Lançamento:** aviso no painel de avisos (item 159), deploy fora do pico (item 166) e o item da 1.0 nas Novidades, com prints.

## 168. Proteção contra texto malicioso (XSS) nos campos de texto

Pedido em 04/12/2026. Não há banco SQL: a ponte grava tudo em JSON pelo Gson, então SQL injection não se aplica. No servidor, os códigos que viram nome de arquivo já são validados (torneios, decks públicos, mês do histórico, prints por UUID, contas por hash do Google), e nenhum comando do sistema é montado com texto de fora. O risco que sobra é no navegador: a mesa monta HTML com `innerHTML` em ~225 pontos, e a proteção é o `esc()` de `src/ui/cardtext.ts`. Os textos do jogador conferidos (apelidos, chat, nomes de deck, torneio e sala, erros) passam por ele, mas isso depende de ninguém esquecer: não há teste nem segunda barreira.

- [ ] **Auditoria:** revisar um a um os pontos de `innerHTML`/`insertAdjacentHTML` e corrigir qualquer interpolação de texto vindo de jogador, do servidor ou da Scryfall sem `esc()` (inclusive em atributos, como `title="..."` e `aria-label="..."`).
- [ ] **Teste:** um `tests/sem-html-solto.test.mjs`, como o `tests/storage.test.mjs`, que recuse `${...}` dentro de template de HTML sem `esc()` ou sem passar por uma função de HTML conhecida, com lista de exceções comentadas.
- [ ] **CSP:** cabeçalho `Content-Security-Policy` no nginx que serve a mesa (`script-src 'self'` e as exceções do login do Google), primeiro em `Content-Security-Policy-Report-Only` para ver o que quebraria; conferir antes se o proxy do Coolify já manda algum.
- [ ] **Limites no servidor:** conferir que todo texto livre que a ponte guarda e repassa aos outros (apelido, chat, nome de sala, deck e torneio, relatos) tem tamanho máximo e remove caracteres de controle.

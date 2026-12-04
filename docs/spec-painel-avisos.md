# Spec: Painel de avisos e estado do servidor (primeiro pacote)

Data: 2026-12-03. Plano completo: item 159 do `ROADMAP.md`. Ligado ao item 165 e a `docs/spec-desempenho-servidor.md`.

## Objetivo

Enquanto a otimização do servidor não sai (item 165), os jogadores encontram partidas lentas nos horários de pico sem saber por quê. Este primeiro pacote faz a mesa dizer isso:

1. **Faixa do estado do servidor** na tela inicial: Tranquilo, Movimentado ou Cheio, com uma frase e "Saiba mais".
2. **Painel de avisos** (megafone no topo, com o número de não lidos): as publicações do admin, a começar pelo comunicado "Estamos melhorando o servidor".
3. **Melhores horários para jogar**, no painel: as 24 horas coloridas pelo movimento da última semana.
4. **Blocos de Avisos e de Novidades na tela inicial**, como atalhos: o aviso mais importante e a novidade mais nova, cada um abrindo o seu painel.

## Decisões tomadas

Todas em 03/12/2026, com o usuário.

- **Prioridade**: vem antes da fila e da otimização do item 165.
- **Painel próprio**, separado das Novidades, aberto por um **megafone** no topo com o número de não lidos (o sino já é o botão das Novidades).
- **Estado do servidor numa faixa fina sob o topo, só na tela inicial, sempre visível** (também quando Tranquilo), com a bolinha da cor do estado, uma frase e "Saiba mais", que abre o painel.
- **Melhores horários**: uma barra com as 24 horas coloridas pelo movimento da última semana, a hora de agora marcada e uma frase com os horários tranquilos.
- **Blocos na tela inicial** (pedido no mesmo dia): um de Avisos e um de Novidades, compactos, na faixa de cima da tela inicial, à direita do "Sua última partida" (ou das boas-vindas), sem empurrar a escolha da partida para baixo. No celular deitado viram dois botões pequenos ("Avisos 2", "Novidades").
- **Só o admin escreve**.
- **Notificação do sistema fica para depois**.

## Como é hoje

- **Aviso do servidor** (`ServerNotice.java`, `src/ui/serverNotice.ts`, `src/admin/adminNotice.ts`): um texto, horário opcional, numa faixa fixa no alto de qualquer tela; vai pela conexão para quem está numa partida e por `GET /api/aviso` (a cada 2 minutos) para quem está na tela inicial. O nginx limita `/api/aviso` por IP e não guarda cache.
- **Topo** (`src/ui/appHeader.ts`, tela inicial e Meus decks): marca, Jogar, Meus decks, Salas, instalar, Instagram, Novidades, tema e conta. No celular deitado (alturas de 340 a 360 px) o espaço é curto.
- **Histórico** (`MatchHistory.java`): uma linha por partida concluída em `AAAA-MM.jsonl`, com o fim e a duração. É a fonte dos horários.
- **CPU da ponte**: a JVM dá a carga do processo (`OperatingSystemMXBean`, o mesmo que o `process_cpu_usage` do Grafana).

## Arquitetura

### Servidor

**`Announcements.java` (novo): as publicações.**

- Campos: `id`, `kind` (`aviso`, `comunicado`, `noticia`, `informacao`), `title` (até 80 caracteres), `text` (até 1.000; sem HTML; endereços `https://` viram links na mesa), `startsAt`, `endsAt` (opcional), `pinned`, `createdAt`, `updatedAt`.
- Guardadas em `/data/avisos.json` (escrita atômica, como as outras lojas), com as expiradas indo para `/data/avisos-antigos.jsonl`.
- Em vigor: `startsAt <= agora` e (`endsAt` vazio ou `> agora`). A lista sai com as fixadas primeiro e depois da mais nova para a mais antiga.

**`ServerStatus.java` (novo): o estado do servidor.**

- A cada 15 s, lê a carga da CPU do processo e as vagas ocupadas (a contagem `Capacity.occupied` da fase 1 de `docs/spec-desempenho-servidor.md`; até ela existir, as partidas com jogo do Forge em andamento).
- Média da CPU no último minuto. Nível:
  - **Cheio**: vagas ocupadas ≥ X (10) ou CPU ≥ 90%.
  - **Movimentado**: vagas ≥ 60% de X ou CPU ≥ 70%.
  - **Tranquilo**: o resto.
- Para não piscar: sobe na hora, mas só desce depois de 3 minutos seguidos no nível de baixo.
- Etiqueta de métrica `mesa.status.level` (0, 1, 2) para o Grafana mostrar o que os jogadores viram.

**`PlayHours.java` (novo): os melhores horários.**

- A cada hora, lê os arquivos do histórico do mês atual e do anterior e soma, para cada hora do dia (horário de Brasília), quantos minutos de partida houve nos últimos 7 dias (cada partida ocupa do começo, `fim − duração`, até o fim).
- Devolve as 24 médias normalizadas de 0 a 1 e os trechos tranquilos: horas abaixo de 35% do pico, juntas em faixas de pelo menos 2 horas ("antes das 12h e depois das 22h").
- O histórico só tem as partidas concluídas; as abandonadas ficam de fora. Para o retrato do movimento, basta.

**Rota pública `GET /api/avisos`** (sem login), que substitui `GET /api/aviso` na tela inicial:

```json
{
  "status": { "level": "movimentado", "since": 1796328000000, "bots": "medio" },
  "notice": { "id": "...", "text": "...", "at": 1796330000000 },
  "posts": [ { "id": "...", "kind": "comunicado", "title": "...", "text": "...", "startsAt": 0, "pinned": true } ],
  "hours": { "load": [0.1, 0.05, "... 24 valores"], "quiet": "antes das 12h e depois das 22h" }
}
```

- `notice` é o aviso do servidor de hoje, sem mudança (`ServerNotice`); `GET /api/aviso` continua para as mesas antigas.
- nginx: `location = /api/avisos` com `proxy_cache` de 30 s (`proxy_cache_lock` ligado), para milhares de telas abertas virarem um pedido à ponte a cada 30 s, mais o mesmo limite por IP do `/api/aviso`.

**Área de admin (`/api/admin/`)**

- `GET publicacoes` (em vigor, agendadas e as 50 últimas expiradas), `POST publicacoes`, `PUT publicacoes/{id}`, `DELETE publicacoes/{id}`.
- `GET status`: o nível atual, a CPU, as vagas e a explicação de por que está nesse nível.

### Mesa do navegador

**Faixa do estado** (novo, `src/ui/serverStatusStrip.ts`): só na tela inicial, sob o topo, uma linha:

- `● Tranquilo: servidor folgado, boa hora para jogar.` (verde)
- `● Movimentado: muita gente jogando; as partidas podem ficar um pouco mais lentas. Saiba mais` (amarelo)
- `● Cheio: o servidor está no limite e as partidas podem ficar lentas. Estamos trabalhando nisso. Saiba mais` (vermelho)

"Saiba mais" abre o painel. Com um aviso do servidor em vigor, a faixa de cima (a de hoje, em todas as telas) continua e esta não repete o texto. No celular deitado, a frase encurta para o nível e "Saiba mais".

**Megafone e painel** (novo, `src/ui/announcementsPanel.ts`), no topo entre o Instagram e as Novidades, com o número de não lidos (os lidos ficam numa chave nova em `src/storage.ts`, `KEYS.avisosLidos`). O painel:

1. **Estado do servidor agora**, com a mesma cor e uma explicação mais longa.
2. **Melhores horários para jogar**: a barra das 24 horas (de mais claro, tranquilo, a mais forte, cheio), a hora de agora marcada e a frase dos horários tranquilos.
3. **Publicações em vigor**: fixadas primeiro; tipo, título, data e texto.

Abrir o painel marca como lidas as publicações que ele mostra. A tela inicial pergunta `GET /api/avisos` ao abrir e a cada 2 minutos (como hoje); dentro da partida, não.

**Blocos na tela inicial** (novo, `src/ui/homeShortcuts.ts`), dentro do `.home-intro` de `src/ui/lobbyView.ts`, à direita do "Sua última partida" ou das boas-vindas:

- **Avisos**: a publicação mais importante em vigor (a fixada mais nova; sem fixada, a mais nova), com o ícone do tipo, o título e duas linhas do texto, mais "+N avisos" se houver outros não lidos e "Ver todos ›", que abre o painel de avisos. Sem publicação em vigor, mostra o estado do servidor e os horários tranquilos.
- **Novidades**: o item mais novo da versão mais recente (título, a versão e a miniatura do print, de `src/novidades.json`), com "Ver todas ›", que abre o painel Novidades que já existe. Marcar como visto segue o painel Novidades de hoje.
- No celular deitado, os dois viram botões pequenos com o número de não lidos.
- Os dois somem enquanto a tela inicial mostra o carregamento da partida.

### Mesa no PC

Primeiro pacote: a mesma faixa do estado na tela inicial (`godot-table/menu/`), um botão de avisos que abre a página `/avisos` no navegador e, na vitrine de novidades que a tela inicial já tem (`menu/home_showcase.gd`), o aviso fixado entrando na rotação antes das novidades. A página (`avisos.html`, nova, como `/novidades`) mostra o mesmo painel. O painel próprio dentro da mesa no PC fica para depois.

### Área de admin (página)

`src/admin/adminNotice.ts` vira a aba **Avisos**: o aviso do servidor de hoje (sem mudança) e, embaixo, as publicações (lista, criar, editar, agendar, fixar, tirar do ar, prévia como o jogador vê). Ao lado, o estado do servidor agora e por quê.

## Primeiro comunicado (rascunho, para o admin publicar fixado)

> **Estamos melhorando o servidor**
>
> A mesa ficou popular, e nos horários de mais movimento, principalmente à tarde, as partidas podem ficar lentas. Já sabemos o porquê e estamos trabalhando nisso: o computador vai pensar de um jeito mais leve quando o servidor estiver cheio, e as partidas abandonadas vão liberar espaço mais rápido. Enquanto isso, a faixa no alto da tela inicial mostra como o servidor está agora, e este painel mostra os horários mais tranquilos para jogar. Obrigado pela paciência!

Revisto em 03/12/2026: sem "um servidor maior" (primeiro vem o Monte Carlo; a máquina maior só se não bastar) e sem citar a fila, que ainda não existe. Os comunicados de cada fase do item 165 (vagas paradas, fila) estão em `docs/spec-desempenho-servidor.md`, "Avisos para os jogadores"; o do peso dos bots, no item 165 do `ROADMAP.md`.

## Fases

Cada fase é um commit (ou mais), com os testes verdes.

1. **Servidor**: `Announcements`, `ServerStatus`, `PlayHours`, `GET /api/avisos` e as rotas da área de admin. Nada visível ainda. **Feita em 03/12/2026**: `NoticeBoard` serve a rota e faz as leituras periódicas; as vagas ocupadas saem de `Rooms.occupied()` (gauge `mesa.capacity.occupied`), já com a regra da fila; `Admin.respond` manda `Cache-Control: no-store`, então o cache de 30 s da fase 2 precisa de `proxy_ignore_headers Cache-Control` no nginx.
2. **Mesa do navegador e área de admin**: faixa, megafone, painel, os blocos de Avisos e Novidades na tela inicial e a aba Avisos; o nginx com o cache de 30 s. Novidade no `novidade.md` com prints da faixa (nos três níveis), do megafone e do painel. **Feita em 03/12/2026**:
   - `src/ui/noticeBoard.ts` pergunta `GET /api/avisos` a cada 2 minutos (e ao voltar para a aba) e substitui a pergunta do `serverNotice.ts`; com um servidor antigo (404), cai no `GET /api/aviso`.
   - HTML em `announcementsView.ts`; faixa em `serverStatusStrip.ts`; megafone e painel em `announcementsPanel.ts`; blocos em `homeShortcuts.ts`; estilos em `announcements.css`.
   - O aviso do servidor em vigor também aparece no topo do painel.
   - No celular deitado, os dois botões de Avisos e Novidades ficam dentro da faixa do estado (uma linha só), e a faixa mostra só o nível.
   - Área de admin: a aba Aviso virou **Avisos**, com o aviso do servidor em cima e as publicações embaixo (`src/admin/adminPosts.ts`).
   - nginx: `location = /api/avisos` com cache de 30 s (`proxy_ignore_headers Cache-Control`) e o mesmo limite por IP do `/api/aviso`.
3. **Mesa no PC**: faixa, botão e a página `/avisos`. Novidade no `novidade-pc.md` com prints. **Feita em 03/12/2026**:
   - `godot-table/net/announcements_feed.gd` pergunta `/api/avisos` a cada 2 minutos; os lidos ficam nas preferências (`avisos_lidos`).
   - `godot-table/menu/server_status_strip.gd`: ao lado de Novidades, o botão **Avisos** (com os não lidos) e o estado do servidor; os dois abrem `/avisos?mesa=pc` no navegador e marcam os avisos como vistos. Sem lugar, a frase some e fica só o nível; sem resposta do servidor, a faixa some.
   - A vitrine (`home_showcase.gd`) mostra o aviso fixado primeiro ("COMUNICADO · FIXADO"); clicar nele abre a página.
   - A página `avisos.html` (`src/avisos.ts`) mostra o mesmo conteúdo do painel do navegador, de 2 em 2 minutos.
   - Prints: `godot-table/tools/preview_announcements.gd`.
4. **Publicar o comunicado** pela área de admin, depois do deploy.

## Testes

- Servidor: `AnnouncementsTest` (em vigor por data, ordem, limites de texto, gravar e ler, expiradas indo para o histórico); `ServerStatusTest` (níveis pela CPU e pelas vagas, sobe na hora e desce só depois de 3 minutos, com relógio falso); `PlayHoursTest` (partida que atravessa a meia-noite, fuso de Brasília, trechos tranquilos juntados); rota pública e rotas de admin (senha, validação).
- Mesa: páginas de teste com `window.fixture` para a faixa nos três níveis, os blocos de Avisos e Novidades (com e sem publicação, no celular deitado), o sino com e sem não lidos, o painel com e sem publicações, a barra dos horários; `tests/storage.test.mjs` com a chave nova; `tests/sem-ponte.test.mjs` passa (nenhum texto com "ponte").
- Prints com `npm run print` para a página Novidades em imagens, incluindo os blocos na tela inicial.

## Riscos

- **Faixa vermelha assusta**: "Cheio" sem a fila ainda é só "lento". O texto fala em lentidão e no trabalho em andamento, não em erro.
- **Nível errado**: CPU alta por um instante não deve virar Cheio; a média de 1 minuto e a descida com atraso seguram. O admin vê na aba Avisos por que o nível está como está.
- **Carga da própria rota**: o cache de 30 s no nginx e o limite por IP impedem que a rota que explica a lentidão vire mais uma causa dela.
- **Horários com pouco histórico**: com menos de 3 dias de partidas, o painel diz "Ainda juntando dados" em vez da barra.

## Decisões em aberto

1. Textos finais da faixa e do comunicado (rascunhos acima), revistos na fase 2 junto com os prints.
2. As cores dos níveis no tema escuro e no claro, com os prints da fase 2.

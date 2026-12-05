# Novidades

Todas as mudanças que você sente na mesa. As versões seguem o formato **X.Y.Z**:

- **X** muda quando algo grande deixa de funcionar como antes (decks, partidas salvas, jeito de jogar).
- **Y** muda quando chegam coisas novas: decks, telas, regras, recursos.
- **Z** muda só com correções.

As versões anteriores à 0.100.0 estão em [docs/changelog-antigo.md](docs/changelog-antigo.md).

## [0.279.0] - 2026-12-04

### Novo

- **Enquete: o que devemos melhorar?** Quem entrou na conta pode votar no que deixaria a mesa melhor: desempenho, recurso novo, bots mais espertos, mais decks prontos, mais formatos, jogar no celular, visual e efeitos, corrigir regras e cartas, torneios e ranking, a mesa no PC ou outro, com espaço para escrever. Marque quantas opções quiser. No fim da primeira partida, ela abre sozinha numa janela sobre o resultado (uma vez só; Agora não fecha). Depois disso, fica num bloco da tela inicial (no celular deitado, o botão Enquete) e num link embaixo da janela do fim da partida, que abre numa aba nova sem tirar você da sala. O voto fica na sua conta: para mudá-lo, em qualquer aparelho, toque em Mudar voto e as suas respostas já aparecem marcadas. Sem a conta, o bloco aparece com o cadeado e abre o login.

## [0.278.0] - 2026-12-04

### Mudou

- **Arte nova do Monte sua mesa.** A taverna da tela inicial ganhou uma pintura mais nítida: cartas viradas com o verso marrom, a ficha dourada no seu lugar e os símbolos de mana mais definidos sobre a mesa.

## [0.277.0] - 2026-12-04

### Novo

- **Seus decks recentes na tela inicial.** Embaixo das dicas, os quatro decks seus que você jogou ou editou por último, cada um com a arte do comandante (ou a capa), as cores e o nome: tocar no cartão abre o deck, e o ▶ abre a Nova mesa com ele, já no formato dele. Ao lado do título, o atalho **Meus decks**; com menos de quatro decks, o espaço que sobra oferece **Montar deck** e **Importar lista**. Quem ainda não tem deck seu não vê o bloco.
- **Chat na sala de espera.** Quem está com a conta conectada já conversa na sala, antes de a partida começar: as mensagens aparecem embaixo dos lugares, com o campo "Escreva para a sala" logo acima das frases prontas, e num balão sobre o lugar de quem mandou. As regras são as do chat da partida: só entre quem tem conta, com o mesmo filtro, o mesmo limite de mensagens seguidas e quem você silenciou continua silenciado. Quando a partida começa, a conversa da sala segue no chat da partida.
- **Tirar alguém da sala.** Quem criou a sala tem um × no canto do lugar de cada pessoa e de cada bot. O bot sai na hora; para a pessoa, a mesa pede confirmação. O lugar sai da mesa junto (numa mesa de quatro, ficam três); numa mesa de dois, ele fica vago. Quem foi tirado volta à tela inicial com o aviso e pode entrar de novo pelo código ou pelo convite.

### Mudou

- **Bot no lugar de computador.** Onde a mesa falava do oponente controlado pela IA como "computador", agora diz "bot", como no resto da mesa: Completar com bots, a partida de Ana contra bots na lista de Salas, Contra bots em Suas partidas e no Ranking, o estilo do bot no lugar de cada um, os avisos de servidor cheio e a página Sobre. "Computador" continua só quando fala do aparelho.
- **Nova mesa pergunta o formato e quem pode entrar.** Ao tocar em Nova mesa, uma janela mostra os formatos em cards, como na importação de lista, e se a sala é Privada (só entra quem tiver o código ou o convite) ou Pública (aparece em Salas para qualquer um entrar); nos formatos de dois jogadores, também a duração. Já vem marcada a sua última escolha (na primeira vez, Commander e Privada), e a sala só abre quando você toca em Abrir a mesa. Jogar de novo continua abrindo a mesa direto.
- **Mudar o formato da sala pela mesma janela.** No alto da sala, quem criou vê o resumo, como "Sala privada · Commander", e o botão Mudar, que abre a mesma janela com a sala como está. Trocando o formato, a janela avisa que todos escolhem o deck de novo.
- **Entrar | Ver salas na tela inicial.** O botão Entrar com código virou um botão duplo, menor e no canto direito da ilustração, com fundo transparente e desfocado: Entrar abre a janela do código ou do convite, como antes, e Ver salas leva direto à lista de salas abertas a todos e das partidas para assistir.
- **Trocar deck em destaque na sala.** No seu lugar da sala, Trocar deck virou um botão com contorno dourado e o ícone de troca, em vez de um link sublinhado; enquanto você ainda não tem deck, ele aparece em dourado cheio, como Escolher deck.
- **O que precisa da conta aparece com cadeado.** Para quem ainda não entrou, os recursos que só funcionam com a conta aparecem apagados, com um cadeado, em vez de sumir ou de levar a uma página que pede login: o Compartilhar do deck, a caixa de escrever do chat da sala e da partida, Minhas partidas e Jogadores silenciados no menu ⋯, o Novo torneio e o Aparecer no ranking. Tocar num deles abre uma janela que diz o que a conta traz, com o botão do Google ali mesmo; entrou, a janela fecha e o recurso já funciona.
- **Botão do WhatsApp mais curto.** No rodapé, o botão do WhatsApp mostra só o nome; o número continua no link, que abre a conversa como antes.
- **Aviso no + quando a mesa está cheia.** Com quatro lugares, passar o mouse (ou o foco do teclado) no + dos lugares mostra que a mesa já tem o máximo de 4 lugares, em vez de o botão só ficar apagado.

## [0.276.0] - 2026-12-04

### Mudou

- **Laboratório nas dicas da tela inicial.** As dicas ganham o Laboratório: monte a mesa com as cartas que quiser ou abra um cenário pronto e jogue na hora. O botão Abrir o Laboratório leva direto para lá.

### Corrigido

- **Dicas da tela inicial com o estilo certo.** Na tela inicial nova, o nome de cada dica tinha perdido o dourado em maiúsculas e o texto aparecia com espaços grandes entre as linhas. Agora as dicas voltam a ter o mesmo visual dos outros blocos.

## [0.275.0] - 2026-12-04

### Novo

- **Bots nos lugares da sala.** Na sala de espera, quem criou a sala escolhe Pessoa ou Bot em cada lugar: dá para jogar com amigos e completar a mesa com bots, ou montar uma mesa só de bots. Em Ajustar bot, no próprio lugar, cada um ganha um deck pronto (ou aleatório), o jeito de jogar e, no aleatório, a força. Completar com bots enche os lugares vagos a qualquer momento antes de começar, e quem entra pelo convite ou pela lista de Salas senta num lugar vago ou, sem nenhum, no lugar de um bot. A partida começa quando quem criou a sala toca em Começar e os outros estão prontos.
- **Ajustar a mesa sem sair da sala.** Quem criou a sala muda o formato, o número de lugares (− e +), pública ou privada e a duração dentro da própria sala. Mudando o formato, todos escolhem o deck de novo, e quem já tem um deck guardado para o formato senta com ele.

### Mudou

- **Tela inicial nova.** Em Monte sua mesa, Nova mesa abre a sala na hora, com você e bots nos outros lugares, e Entrar com código leva à sala de quem convidou (o link de convite abre com o código já preenchido). Ao lado, Sua última partida com a arte do deck e Jogar de novo, que monta a mesma mesa e, se for só de bots, já começa. Quem chega pela primeira vez escolhe um dos quatro decks para começar e toca em Jogar com bots. A mesa livre fica num link pequeno, a escolha do deck fica dentro da sala e em Meus decks, e as salas abertas a todos ficam na página Salas.
- **Contra o computador agora é uma mesa com bots.** Não há mais o modo "contra o computador" à parte: a Nova mesa já vem com bots, e na sala você escolhe o deck, o jeito de jogar e a força de cada um, ou troca um bot por uma pessoa.
- **Rodapé novo.** O fim da tela inicial continua a taverna do Monte sua mesa: a marca sob a luz do lampião, as cinco cores de mana, os caminhos da mesa (Salas, Ranking, Torneios, Rever partidas, Novidades, Como jogar, Sobre e Privacidade), o WhatsApp e o Instagram em botões e, embaixo, os créditos e o aviso da Wizards.
- **Estado do servidor no topo.** Tranquilo, Movimentado ou Cheio virou um selo pequeno no alto da tela inicial; tocar nele abre os avisos.
- **Sala de espera de cara nova.** Os lugares ficam lado a lado, com o número de cada um, a arte do deck de quem já escolheu e o robô nos lugares de bot. O convite virou um botão ao lado do código, Seu deck abre numa janela com os decks que servem no formato, e o lápis ao lado do seu nome troca como os outros veem você na mesa. Partida única ou melhor de três só aparece nos formatos que têm as duas. No celular, Sair e Começar ficam presos embaixo.
- **Bots na lista de Salas.** Os cartões das salas esperando jogadores mostram os lugares de bot com o robô (ou a arte do deck escolhido para ele), e "Faltam" conta só os lugares vazios.

## [0.274.0] - 2026-12-04

### Mudou

- **Com o servidor cheio, só o computador espera.** Quando muitas partidas contra o computador acontecem ao mesmo tempo, os computadores pensam alguns de cada vez, em vez de todos juntos: eles podem demorar um pouco mais para jogar, mas as partidas entre pessoas e os cliques na mesa não ficam lentos por causa deles, e o computador não joga pior por ter esperado.

## [0.273.0] - 2026-12-04

### Novo

- **Dicas da mesa na tela inicial.** Embaixo de Avisos e Novidades, um bloco de dicas mostra recursos que talvez você ainda não conheça: baixar a mesa no PC (no Windows e no Linux), o teste de desempenho, o Instagram que ensina a jogar com comandantes, como relatar um problema, como trocar a arte de cada carta, a análise do deck, rever as suas partidas e o ranking com os torneios. Cada visita começa por uma dica sorteada, e elas trocam sozinhas a cada poucos segundos (param com o mouse em cima). Dá para passar pelas setas, pelas bolinhas, pelas setas do teclado ou arrastando no celular, e cada dica tem o botão que leva direto ao recurso: Ver a análise e Abrir meu deck abrem o deck escolhido já na Visão geral ou nas Cartas. No celular em pé, as dicas aparecem logo depois das boas-vindas.

### Mudou

- **Instagram nas dicas, fora do topo.** O botão "Como jogar com comandantes" saiu do alto da tela inicial e de Meus decks: o Instagram que ensina a jogar com comandantes agora aparece nas dicas da tela inicial (e continua no contato do rodapé).

## [0.272.0] - 2026-12-04

### Mudou

- **Partida contra vários computadores acaba quando você sai do jogo.** No Commander contra o computador, quando você perde ou desiste (e não sobra mais ninguém jogando), a partida vai direto para o resultado, com a vitória dos computadores, em vez de eles continuarem jogando entre si.

### Corrigido

- **Servidor lento mesmo com pouca gente jogando.** Numa partida contra vários computadores, quem perdia ou desistia e saía deixava os computadores jogando entre si, escondidos no servidor, por horas. Cada partida assim deixava todas as mesas mais lentas, mesmo de madrugada. Agora a partida termina de verdade quando é fechada.

## [0.271.0] - 2026-12-03

### Novo

- **"Ainda está aí?" contra o computador.** Quando a mesa espera a sua jogada há 13 minutos, uma janela no centro pergunta se você ainda está aí, com a contagem até a partida terminar. "Continuar jogando" (ou qualquer jogada) responde; sem resposta, a partida termina aos 15 minutos e a vaga vai para outra pessoa. Pensar numa jogada nunca fecha a partida antes do aviso.
- **Partidas paradas liberam a vaga.** A tela do resultado que fica 10 minutos sem nenhuma ação (revanche, sair, chat) é fechada, e a partida contra o computador sem jogada termina aos 15 minutos. Na volta à tela inicial, uma janela explica o que aconteceu, com "Jogar de novo".
- **Votação para tirar quem sumiu.** Em rede, quando a vez de alguém já foi pulada por votação 2 vezes na partida, a próxima votação é para tirar essa pessoa: com a maioria de quem está online, ela sai da partida como quem desiste, e o jogo segue com quem ficou.

## [0.270.0] - 2026-12-03

### Novo

- **Sala esperando na tela inicial.** Quando há sala pública esperando jogadores, a tela inicial mostra, acima de Avisos, um bloco com a sala mais perto de começar (a arte do comandante, o formato, o bracket e quantos faltam), com Entrar direto e Ver todas. No celular, vira o botão Salas na faixa do servidor, com quantas salas esperam.

### Mudou

- **Salas com cartões e lugares à vista.** Na página Salas, cada sala esperando jogadores virou um cartão com a arte do comandante de quem criou no alto, há quanto tempo ela está aberta, os selos de formato e bracket e os lugares da mesa: os ocupados com a arte do deck de cada um (quem ainda escolhe o deck aparece com a inicial), os livres tracejados e "Falta 1" ao lado, com o Entrar em destaque. Ao passar o mouse num lugar, aparecem o nome e o comandante. As partidas em andamento ficam numa grade compacta, com o selo Ao vivo: cada uma mostra as artes dos comandantes de quem joga (os computadores também), em que turno está, de quem é a vez (com o contorno dourado na arte) e quantas pessoas assistem.

## [0.269.0] - 2026-12-03

### Mudou

- **Computador mais rápido com o servidor cheio.** Quando o servidor está movimentado ou cheio, o computador pensa menos em cada jogada: as partidas andam mais rápido para todos, e ele fica um pouco mais fraco até o movimento baixar. Quem joga com a conta conectada continua com um oponente mais forte. A faixa do estado do servidor, na tela inicial, e o painel de avisos dizem quando isso está valendo.
- **Turnos longos do computador.** Num turno em que o computador já pensou mais de 5 segundos (com a mesa cheia de permanentes, por exemplo), ele joga o resto do turno no modo mais rápido, para a partida não ficar parada esperando. Ele também não faz mais pausas entre as fases do turno: o ritmo das jogadas fica com a mesa.

## [0.268.0] - 2026-12-03

### Novo

- **Estado do servidor na tela inicial.** Uma faixa fina no alto da tela inicial mostra como o servidor está agora: Tranquilo (verde), Movimentado (amarelo) ou Cheio (vermelho), com uma frase dizendo o que esperar das partidas. "Saiba mais" abre o painel de avisos. No celular deitado, a faixa mostra só o nível.
- **Painel de avisos.** O megafone no topo, ao lado das Novidades, abre os avisos e comunicados da Mesa de Duelo, com o número dos que você ainda não viu. O painel também explica o estado do servidor e mostra os melhores horários para jogar: as 24 horas coloridas pelo movimento da última semana, com a hora de agora marcada.
- **Avisos e novidades na tela inicial.** Ao lado da sua última partida (ou das boas-vindas), dois blocos mostram o aviso mais importante e a novidade mais recente; cada um abre o seu painel. No celular deitado, viram dois botões pequenos na faixa do estado do servidor.

## [0.267.1] - 2026-12-03

### Corrigido

- **Números grandes abreviados na mesa.** Poder e resistência, lealdade, marcadores, vida, mana na reserva, dano de comandante e os números que sobem dos golpes agora aparecem abreviados quando passam de mil (1,5k, 196k, 1,9M), em vez de esticar o selo para fora da carta. O número inteiro aparece ao passar o mouse e no inspetor. Acima de 999 milhões, a mesa mostra "999M+", e o jogo continua contando o valor de verdade.

## [0.267.0] - 2026-12-02

### Novo

- **Pilha com movimento e som.** Cada item que chega à pilha pousa com um tranco, uma onda de luz e faíscas saindo das bordas, os de baixo se afastam com uma mola e o contador pula. Enquanto a mágica voa até a pilha, os itens que já estavam nela continuam à vista (antes, a pilha inteira sumia até a carta chegar). Ao resolver, o topo sai num clarão que sobe e o resto da pilha desce um passo. Um som novo de empilhar, em todos os pacotes de som, toca quando um item cai sobre outro e fica um pouco mais agudo a cada item, e uma pilha de 3 ou mais itens que esvazia termina com um acorde curto.

### Mudou

- **Pilha maior e com mais destaque.** A pilha ficou maior (até uns 15% em telas grandes; em telas baixas, a dica "Clique para ver a pilha" sai para ela caber), e os itens de baixo ficam mais abertos em diagonal e mais escuros, para ver de relance quantos são. O topo ganha um contorno e uma aura que respira na cor de quem o controla (dourada a sua, vermelha a do oponente), mais forte quanto mais itens há, com faíscas subindo pelas bordas. Nas Opções, em Animações no campo, "Pilha" desliga a aura e as faíscas.
- **Mágica anulada se parte devagar.** Em vez de rachar num instante e voar inteira para o cemitério, a mágica anulada treme no lugar enquanto as rachaduras se espalham, se parte nos pedaços entre elas, que caem girando devagar, e só a poeira segue até o cemitério. O som de anular toca no momento em que ela se parte.

## [0.266.0] - 2026-12-02

### Novo

- **Assistir o jogador do turno.** Quem assiste uma partida tem, no topo da lista "Ver a mesa de", a opção "Jogador do turno": a mesa vista troca sozinha para quem está jogando a cada turno, com o nome dele ao lado. Escolher um jogador na lista volta a fixar a mesa nele.

## [0.265.0] - 2026-12-02

### Novo

- **Avisos de impedimento.** Quando uma permanente impede algo em silêncio, a mesa agora mostra o que não aconteceu e por quê: o gatilho que não disparou (Torpor Orb, Hushbringer), o marcador que não entrou (Solemnity, Melira), a vida que não subiu (Erebos, Sulfuric Vortex), a compra barrada (Spirit of the Labyrinth, Narset) e a busca no grimório proibida (Stranglehold, Leonin Arbiter). Um selo de proibição acende na carta que impediu, uma linha vermelha liga essa carta ao que perdeu o efeito e toca um som próprio de "bloqueado", em cada pacote de som. Todos na mesa veem um aviso com a carta, e o registro da partida ganha a linha.

## [0.264.0] - 2026-12-02

### Novo

- **Ranking.** Uma página nova, no menu **⋯** (em Partidas), homenageia quem mais venceu na mesa: os três primeiros sobem num pódio com coroa, medalhas de ouro, prata e bronze e a arte do comandante que cada um mais usou (fora do Commander, as cores do deck), e do 4º ao 10º ficam numa lista logo abaixo. São dois pódios, um das partidas em rede e outro das partidas contra o computador, com abas para o mês atual e para desde o começo. Contam as partidas jogadas com a conta conectada, com o seu nome na mesa; quem preferir não aparecer toca em **Esconder meu nome** na própria página, e o lugar fica para o próximo.

## [0.263.0] - 2026-11-30

### Novo

- **Chat da partida.** Nas salas em rede, quem joga com a conta conectada ganha um botão de balão no topo da mesa, ao lado do histórico, que abre o chat: mensagens de até 120 caracteres, frases prontas (Boa sorte!, Boa jogada!, Deixa eu pensar…, Um momento, por favor, Ops!, Valeu!, Foi mal!, Bom jogo!) e oito reações em emoji. A mensagem de outro jogador aparece também num balão junto do retrato dele, por alguns segundos, e o botão mostra quantas chegaram com o chat fechado. Quem joga sem conta, ou só assiste, não lê nem escreve no chat; sem conta, o painel explica como entrar.
- **Regras de segurança no chat.** Palavrões viram asteriscos; ofensas graves, links, e-mails e números de telefone ou de documento são recusados, com o motivo logo abaixo do campo. Também não passam mensagens em sequência rápida demais nem a mesma mensagem repetida em seguida, e três mensagens recusadas por ofensa pausam o chat de quem mandou por cinco minutos. As mensagens não ficam guardadas no servidor nem vão junto nos relatos.
- **Silenciar no chat.** Em **Silenciar**, no painel do chat, dá para silenciar cada jogador ou ligar **Silenciar todos**. Quem você silencia continua silenciado nas próximas partidas, em qualquer aparelho, e não fica sabendo; para desfazer, use o mesmo botão ou a nova lista **Silenciados**, no menu da conta.

## [0.262.0] - 2026-11-29

### Mudou

- **Tela inicial com entrada.** Na primeira vez que a tela inicial aparece, a arte do fundo se aproxima devagar, o título e o texto sobem e os decks das boas-vindas entram um depois do outro; o resto da tela só aparece. Dá para clicar em tudo enquanto isso acontece, e quem pede menos movimento no sistema vê só um esmaecer curto.
- **Decks com contorno novo.** Os cards de deck da tela inicial trocam a borda sólida por um contorno claro por cima da arte e uma sombra mais funda. O deck escolhido ganha o mesmo anel dourado das boas-vindas, o ✓ aparece com um pequeno salto e, na barra ao lado, o nome e a arte do deck trocam com um esmaecer.
- **Botões que afundam ao apertar.** Decks, abas, escolhas da barra, oponentes, links e os botões redondos do cabeçalho, das fileiras e de cada jogador afundam de leve ao apertar, na tela inicial e na partida. Nos decks da lista isso também passa a acontecer com o mouse, que antes ficava escondido pelo "levantar" do card.
- **Destaque que desliza nas escolhas.** Em Formato, Jogadores, Partida e nas abas de sala da barra da tela inicial, o destaque dourado desliza até a opção escolhida em vez de pular de um botão para o outro.
- **Artes dos decks carregando.** Enquanto a arte de um deck não chega, o card mostra um brilho de carregamento no lugar do bloco vazio, e a arte entra com um esmaecer. A que já está no aparelho aparece direto.
- **Menus que abrem do botão.** O ⋮ dos decks, o ⋯ e a conta do cabeçalho, as Novidades, o Menu da partida e o menu do olho de cada jogador crescem do botão que os abriu, com contorno claro e sombra em camadas. O Menu da partida abre mais rápido.
- **Fileiras da mesa mais limpas.** Na partida, as fileiras de cartas não mostram mais a barra de rolagem clara embaixo (ela aparece com o mouse em cima da fileira), a ponta que ainda tem cartas some suave e as setas para ver o resto viram botões redondos.
- **Textos da tela inicial mais arrumados.** Títulos e descrições não deixam mais uma palavra sozinha na última linha, e a linha embaixo do cabeçalho some suave nas pontas.
- **Mão e janelas mais ágeis.** Na mão, a carta sobe com resposta imediata ao passar o mouse e volta mais rápido; as janelas de escolha e o dado de quem começa fecham mais rápido.

### Corrigido

- **Botões levantados depois do toque no celular.** Tocar num deck da tela inicial não o deixa mais levantado com o ✓ apagado à mostra, e Jogar, Fim de turno e Para o combate não ficam mais levantados depois do toque; o mesmo nos botões do topo da partida e no olho de cada jogador.

## [0.261.0] - 2026-11-29

### Mudou

- **Escolher de quem ver a mesa ao assistir.** Quem assiste a uma partida escolhe de qual jogador ver a mesa numa lista, em "Assistindo. Ver a mesa de:", no lugar de um botão para cada jogador, que com quatro jogadores ou nomes longos ocupavam a caixa de ação inteira. O jogador eliminado continua na lista, marcado como eliminado.

### Corrigido

- **Dano de comandante parado em jogador eliminado.** O contador de dano de comandante de quem já foi eliminado continuava em alerta, com o brilho vermelho pulsando e o número tremendo, chamando a atenção para quem já saiu da partida. Agora ele fica parado, só com o valor, e continua abrindo os detalhes no toque.

## [0.260.1] - 2026-11-29

### Corrigido

- **Mesa travando no celular deitado.** Com o celular deitado, a cada jogada a mesa media de novo o tamanho de todos os campos, um por um, e o celular ficava parado por até um ou dois segundos, mesmo os mais fortes: no Commander, com quatro campos cheios, a mesa caía para poucos quadros por segundo. Agora a mesa só mede o campo que mudou, mede todos de uma vez e, no Commander, troca só o assento do oponente que mudou. No Teste de desempenho de Commander, num celular forte simulado, a mesa passou de 27 para 48 quadros por segundo em média (num mais simples, de 2 para 33). O jeito da mesa não muda: os campos ficam do mesmo tamanho e no mesmo lugar.

## [0.260.0] - 2026-11-26

### Mudou

- **Canto arredondado da carta aberta nos detalhes.** A carta aberta com o foil tem o canto arredondado de uma carta de verdade, mais curvo que antes.

### Corrigido

- **Perder vida também aparece na mesa.** Cartas que fazem o oponente perder vida sem causar dano (Dessangrar, Aprendiz de Murchaflor, Yuriko, Blood Artist, Gray Merchant) agora lançam um projétil roxo-vinho da carta até a vida dele, com o "−N" no retrato, como o dano; quando a perda é letal, a mesa marca o golpe final. Perder vida pela própria carta (Night's Whisper, Phyrexian Arena) mostra só o número no seu retrato, e pagar vida como custo continua sem efeito.
- **Novidades inteiro no celular.** O painel de Novidades não fica mais cortado do lado esquerdo no celular em pé: ele abre logo abaixo das abas, com a largura da tela, e o fundo não deixa mais o texto da tela de trás aparecer.

## [0.259.0] - 2026-11-26

### Novo

- **Teste de desempenho.** No menu **⋯** da tela inicial, **Teste de desempenho** (ou o endereço `/desempenho`) joga sozinho uma partida simulada na mesa de verdade, por cerca de um minuto e meio: abertura, mágicas, combate, campo cheio, limpa campo e fim de jogo. Dá para escolher **Duelo** ou **Commander** com quatro jogadores de campo cheio, a mesa mais pesada. No fim aparece uma nota de 0 a 100 para o aparelho, com o FPS médio, o FPS do 1% de quadros mais lentos, as travadas, até onde os efeitos automáticos precisaram aliviar e os números de cada parte da partida, além de uma dica do que fazer se a mesa pesar. Funciona no celular (com a tela deitada) e no computador; o resultado pode ser copiado e vai para a equipe com o modelo do aparelho, sem nada da sua conta, para sabermos onde a mesa precisa ficar mais leve.

### Mudou

- **Política de privacidade com o Teste de desempenho.** A política explica o que o resultado do Teste de desempenho leva ao servidor (a nota, os quadros por segundo e o que o navegador conta do aparelho, sem nome, conta nem IP) e por quanto tempo fica guardado.

## [0.258.0] - 2026-11-26

### Mudou

- **Preço em reais em todos os decks prontos.** Todos os decks prontos, de todos os formatos, mostram quanto custam em reais, pelo menor preço de cada carta na LigaMagic: na escolha de deck da tela inicial, em Meus decks e na tela do deck. O preço em dólar saiu. Nos decks com sideboard, o valor é o das 75 cartas, e a dica sobre ele diz também quanto fica só o deck principal; ela traz a data da cotação e as cartas que ficaram sem preço, fora da soma. Uma cotação com mais de 30 dias aparece apagada, como a das cartas.

## [0.257.0] - 2026-11-26

### Novo

- **Preço da carta nos detalhes.** Ao abrir os detalhes de uma carta, na partida, na tela do deck ou no construtor, aparece o menor preço dela em reais na LigaMagic, entre todas as edições, com a data da cotação: "A partir de R$ 9,84 na LigaMagic · 26/11/2026". Passe o mouse (ou toque) no valor para ver de onde ele vem. Cotação com mais de 30 dias aparece apagada, como antiga; fichas e cartas ainda sem cotação ficam sem preço.

### Mudou

- **Troca de arte sem o preço em dólar.** As edições na troca de arte do deck não mostram mais o preço em dólar: o preço da carta agora fica nos detalhes dela, em reais.

## [0.254.0] - 2026-11-25

### Novo

- **Boas-vindas na tela inicial.** Quem chega pela primeira vez encontra no alto da tela o que é a Mesa de Duelo e quatro decks prontos para começar (goblins, dragões, vampiros e anjos), cada um com uma frase dizendo como ele joga. A Horda Goblin já vem escolhida, e o botão Jogar contra o computador começa a partida num toque. Logo abaixo ficam os atalhos para quem já joga: ver todos os decks prontos, importar a sua lista ou jogar com amigos. Depois da primeira partida, a tela volta a ser a de sempre, com o Jogar de novo.

### Mudou

- **Primeira partida com computadores mais leves.** Na primeira partida, os computadores jogam com decks de até o bracket 2, qualquer que seja o seu deck. Escolhendo outro máximo em Bracket máximo dos bots, vale o que você escolheu.
- **Sem o tour na primeira visita.** Os três balões que explicavam a tela não abrem mais sozinhos: quem guia agora são as boas-vindas. O tour continua no menu ⋯, em Como jogar.
- **Meus decks vazio em uma linha.** Enquanto as boas-vindas estão à vista, a caixa grande de quem ainda não tem deck vira uma linha com Montar um deck e Importar uma lista.

## [0.253.0] - 2026-11-25

### Novo

- **Preço em reais nos decks prontos de Sacola 50.** Os decks prontos de Sacola 50 mostram quanto custam em reais, pelo menor preço de cada carta na LigaMagic, no lugar onde os outros decks mostram o preço em dólar: na escolha de deck da tela inicial, em Meus decks e na tela do deck. O valor é o das 75 cartas, com o sideboard; a dica sobre ele diz também quanto fica só o deck principal e a data da cotação.

### Corrigido

- **Dica do preço na tela do deck.** Na tela de detalhes de um deck, passar o mouse ou tocar no preço volta a abrir a explicação do valor, logo acima da linha do preço; antes ela ficava escondida.

## [0.250.0] - 2026-11-24

### Novo

- **Gráficos do deck.** A Visão geral da tela do deck ganhou gráficos: a chance de ter terreno para baixar um em cada turno até o 7º, jogando primeiro e jogando depois; o deck dividido por tipo de carta; a curva de mana com cada custo dividido pelos mesmos tipos; e ramp, compra, remoção e limpa-campo ao lado do que um deck do formato costuma ter. Toque ou passe o mouse numa barra ou num turno para ver os números.
- **Ver detalhes no editor.** Ao editar um deck em Meus decks, o botão Ver detalhes, ao lado de Ações do deck, abre a tela do deck com a análise, os gráficos e a mão de teste; Voltar leva de novo ao editor.

## [0.248.0] - 2026-11-24

### Novo

- **Tela de detalhes do deck.** Ver um deck (na tela inicial, em Meus decks ou na sala) abre agora uma tela própria, com endereço que dá para salvar ou mandar: o topo com a arte do comandante, as cores, o bracket e o preço, e as abas Visão geral, Cartas e Mão de teste. Escolher o deck, fazer a sua versão, editar e exportar continuam ali.
- **Análise do deck.** A Visão geral diz se o deck tem terrenos na medida para o custo dele, a chance de a mão inicial vir com 2 a 4 terrenos e, no Commander, se há ramp, compra, remoção e limpa-campo suficientes, além dos números de sempre (curva, cores de mana, raridades, bracket e fichas).
- **Funções das cartas.** Quantas cartas do deck são ramp, compra, remoção, limpa-campo, tutor, anulação, recursão, proteção, descarte e ganho de vida, pelas etiquetas da comunidade do Scryfall. Toque numa função para ver quais cartas a cumprem.
- **Trocar a arte de cada carta.** Na aba Cartas, o botão Arte de cada carta mostra todas as coleções dela que a partida conhece, com o ano, o preço e o que cada uma tem de especial (sem borda, arte cheia, vitrine). A arte escolhida fica gravada no deck: na partida, todos veem a mesma. Num deck pronto ou de outra pessoa, o botão oferece fazer uma cópia sua antes.
- **Mão de teste.** Sorteie a mão inicial do deck, faça mulligan (o de Londres, com o primeiro grátis no Commander, escolhendo quais cartas vão para o fundo) e compre as cartas seguintes, turno a turno.
- **Compartilhar deck por link.** Com a conta conectada, o botão Compartilhar cria um link curto do deck (/d/…). Quem abre vê as cartas, a análise e a mão de teste, sem precisar de conta, e pode copiar o deck para os decks dele. O link acompanha as mudanças que você fizer, e dá para parar de compartilhar quando quiser.

## [0.243.0] - 2026-11-23

### Mudou

- **Texto inteiro nas cartas de Arte e texto.** No estilo Arte e texto, o nome, o tipo e o texto de regras diminuem a letra até caberem, em vez de serem cortados com reticências ou sumirem esmaecidos no fim da caixa. O texto também contorna o selo de poder e resistência (e o de lealdade), em vez de ficar escondido atrás dele. Só quando nem a menor letra dá conta o fim volta a esmaecer, e o texto completo continua no inspetor.
- **Barras no tom da carta.** No estilo Arte e texto, as barras do nome e do tipo e a caixa de texto ganham um tom claro da cor da carta (azul, vermelho, verde, dourado das multicoloridas…), e continuam fáceis de ler.
- **Carta que dá para usar com borda azul.** A carta que você pode jogar ou usar agora (na mão, no campo, no exílio, no cemitério, na zona de comando ou o companheiro) ganha uma borda azul firme e um halo curto em volta, que respira devagar, no lugar do brilho forte que corria pela borda e entrava na carta. Com o mouse em cima, ela acende um pouco mais e sobe. Na mão, as que não dá para jogar ficam só um pouco mais escuras.
- **Novidades só da mesa do navegador.** O painel Novidades da tela inicial passa a mostrar só o que muda na mesa do navegador: as novidades da mesa no PC ficam no painel dela, e o selo "Mesa no PC" sai daqui. A página Novidades em imagens ganhou duas abas, Navegador e Mesa no PC, cada uma com os prints da sua mesa.

### Corrigido

- **Fichas com arte mesmo quando a coleção da carta não tem a ficha.** Algumas fichas entravam cinza, sem arte, porque a coleção da carta que as criou não tinha a imagem delas (como os Cidadãos de Icatian Town e os Thopters de Hangarback Walker da Kaladesh Inventions). Agora elas aparecem com a arte da mesma ficha, tirada da coleção mais recente que a imprimiu.

## [0.242.1] - 2026-11-23

### Corrigido

- **Mana a mais de Solo Fértil na reserva.** Virar no meio do pagamento o terreno encantado com Solo Fértil (ou outro encantamento que dá mana a mais quando o terreno é virado) punha a mana extra na reserva, e o botão ficava em "Mana insuficiente" mesmo com ela pagando o que faltava. Agora o **Pagar automaticamente** volta a valer assim que a reserva fecha o custo; tocar na mana da reserva, no seu retrato, também paga com ela.

## [0.242.0] - 2026-11-23

### Mudou

- **Primeiro sangue mais discreto.** O primeiro golpe de combate num jogador continua marcado com o corte vermelho no retrato e a faixa "Primeiro sangue", agora menor e mais curta, com a voz do narrador mais baixa e sem a borda da mesa piscando; na mesa no PC, sem o tremor da câmera e com bem menos respingos e luz.

## [0.240.0] - 2026-11-23

### Novo

- **Mesa no PC para Linux.** A página Mesa no PC agora também baixa a Mesa de Duelo para Linux: num PC com Linux, o botão Baixar para Linux traz um arquivo .tar.gz com a versão e o tamanho. É só extrair numa pasta de sua escolha e abrir o mesa-de-duelo, sem instalar e sem senha de administrador; a mesa se atualiza sozinha a cada abertura, como no Windows. Para ela aparecer no menu de aplicativos, com o ícone, rode o criar-atalho.sh que vem na pasta. A página explica os passos, o que o PC precisa (Ubuntu 22.04 ou mais novo, ou outro Linux de 64 bits, e placa de vídeo com Vulkan) e como desinstalar. No celular e nos outros aparelhos, ela avisa que a mesa no PC é só para Windows e Linux, por enquanto, e oferece os dois downloads. O link Mesa no PC do rodapé da tela inicial passa a aparecer também no Linux.

## [0.239.0] - 2026-11-23

### Novo

- **Baixar a mesa no PC.** A nova página Mesa no PC, no site, baixa a Mesa de Duelo para Windows: as mesmas partidas, a mesma conta e os mesmos decks, jogando com quem está no navegador, com efeitos feitos para o PC. O botão mostra a versão e o tamanho do arquivo; é só extrair o .zip numa pasta de sua escolha e abrir o Mesa de Duelo.exe, e a mesa se atualiza sozinha a cada abertura. A página explica o aviso do Windows de aplicativo não reconhecido, o que o PC precisa (Windows 10 ou 11 de 64 bits, placa de vídeo com Vulkan ou DirectX 12) e como desinstalar (apagar a pasta). No celular e nos outros aparelhos, ela avisa que por enquanto é só para Windows e oferece Jogar no navegador. No Windows, o rodapé da tela inicial ganha o link Mesa no PC.

## [0.238.0] - 2026-11-22

### Novo

- **Imagem da masmorra na hora de escolher.** Quando uma carta manda se aventurar na masmorra e você ainda não está em nenhuma, aparecem as cartas das masmorras lado a lado, cada uma com quantos passos tem até completar, em vez de uma lista só com os nomes: tocar na carta escolhe, e a lupa no canto amplia a carta para ler as salas. Na escolha da próxima sala, a carta da masmorra fica ao lado do mapa, e um toque nela a amplia.

### Mudou

- **Excluir deck pede confirmação.** Em Meus decks, o Excluir das Ações do deck abre uma janela com o nome do deck e o total de cartas, perguntando se é para excluir mesmo; o Voltar já vem escolhido, então na dúvida nada é apagado. Depois de confirmar, o aviso "Deck excluído" continua com o Desfazer.

## [0.237.0] - 2026-11-21

### Novo

- **Criaturas com voz.** Cada tipo de criatura tem o seu som ao entrar no campo: o urso rosna, o elfo traz sininhos da floresta, o lobo uiva, o dragão ruge, e mais de 20 outros tipos. Esquilo, rato, aranha e morcego também passam correndo (ou voando) pela tela.
- **Momentos da partida.** O primeiro golpe de combate num jogador vira o "Primeiro sangue", e o golpe que derruba dois jogadores de uma vez, a "Eliminação dupla", com o narrador e um selo no Histórico. O dano de comandante pulsa a partir de 15 e treme a partir de 18, a mesa range quando um campo passa de 30 permanentes, e quem está num turno de mais de 2 minutos ganha uma ampulheta no retrato.
- **Fim de jogo com história.** O resultado mostra a "Virada!" de quem venceu depois de cair a 5 de vida ou menos, o "Por um fio" de quem venceu com 1 de vida e o destaque do jogo, a jogada mais marcante, com o botão para vê-la de novo na mesa.

### Mudou

- **Contador de vida com a mesa presa.** Com o celular no meio da mesa, girar ou inclinar o aparelho não troca mais o lugar de ninguém: a mesa fica na posição em que a partida começou e cada painel continua de frente para o mesmo jogador, também depois de recarregar ou recomeçar. Para mudar de propósito entre em pé e deitada, use **Girar a mesa** no menu do meio; no Android, em tela cheia, a rotação da tela também fica travada.

## [0.236.1] - 2026-11-20

### Corrigido

- **Meus relatos com as respostas.** No site, Meus relatos dizia "Não consegui falar com o servidor agora" e não mostrava o andamento nem a resposta dos relatos enviados, e o ponto dourado de resposta nova nunca acendia. Agora a lista traz o andamento (Recebido, Em análise, Resolvido, Encerrado) e a resposta de cada relato.

## [0.236.0] - 2026-11-20

### Novo

- **Proteção do jogador à vista.** Quem está protegido ganha um escudo junto do retrato e um aro de luz em volta dele enquanto a proteção durar: branco-prateado com um brilho correndo para proteção contra tudo (The One Ring, Teferi's Protection), na cor para proteção contra uma cor, tracejado azul-claro para resistência à magia (Leyline of Sanctity) e névoa cinza para manto (Ivory Mask, Gilded Light). O balão do selo diz o que a proteção faz, de qual carta ela vem e até quando dura ("até o seu próximo turno", "até o fim do turno"). O brilho do aro tem interruptor próprio em Opções, junto das outras animações.
- **A proteção segura o ataque.** Quando uma criatura ataca um jogador protegido dela (proteção contra tudo, ou contra a cor dela), o golpe vai até o retrato e o aro da proteção o segura: ele acende, uma onda de luz corre por ele a partir do lado de onde o golpe veio e a criatura é empurrada para trás. O número sobe riscado, prateado, com "Proteção", e o histórico diz quanto a proteção segurou. Antes, o golpe sumia sem nada na mesa.

## [0.235.0] - 2026-11-20

### Mudou

- **Etapas marcadas param em todos os turnos.** As etapas marcadas na trilha de fases agora seguram a prioridade também no seu turno, não só no dos oponentes, e sempre valem mais que o passar automaticamente: nem "Só quando me afeta", nem "Respostas", nem "Passar até o fim do turno" passam por elas. Marque Bloqueadores, por exemplo, para responder aos bloqueios no seu ataque. O menu de cada grupo da trilha diz "todos os turnos". Quem já tinha marcado etapas passa a parar nelas também no próprio turno.

## [0.234.0] - 2026-11-20

### Novo

- **Companheiro no Commander.** O deck de Commander ganha a vaga Companheiro, ao lado dos comandantes em Meus decks: uma carta com Companheiro (Lurrus, Kaheera, Gyruda e os outros), fora das 100 e dentro da identidade de cor dos comandantes. O deck só entra na partida se cumprir a condição do companheiro, contando o comandante, e o aviso diz qual é a condição. O Lutri fica fora da vaga: a regra do Commander não o deixa ser companheiro, só jogar no deck ou como comandante. Na partida, o companheiro aparece sozinho, sem pergunta, numa miniatura de aro prateado junto do retrato. Tocar nela mostra a carta. Na sua fase principal, com a pilha vazia, a sua acende como o comandante: tocar nela pede {3} e põe o companheiro na mão. As listas com a seção Companion (Arena, Moxfield, Archidekt) já trazem o companheiro para a vaga, e a exportação o escreve nessa seção.

## [0.233.0] - 2026-11-20

### Novo

- **Game Changer chegando à mesa.** Numa partida de Commander, quando alguém conjura uma carta da lista oficial de Game Changers (ou joga um terreno dela, como o Ancient Tomb), a mesa escurece, um facho de luz cai sobre a carta com poeira dourada e uma gema lapidada surge girando sob a luz, com "Game Changer" e o nome da carta ao lado. Depois de um instante, a gema voa para o canto da carta. Com "reduzir movimento", aparece só o aviso com o nome; sem os efeitos completos, um anel dourado acende em volta da carta.
- **Selo de Game Changer.** Nas partidas de Commander, as cartas da lista levam uma gema dourada pequena no canto de cima, na pilha e no campo. O balão do selo e os detalhes da carta dizem que ela é um Game Changer.

### Corrigido

- **Mesa escurecendo nos momentos grandes.** Na mágica de valor 6 ou mais, no ultimate e no golpe letal, a mesa escurece em volta e deixa acesa a carta ou o retrato em foco. Antes escurecia tudo, inclusive o que estava em foco, com um quadrado mais escuro no meio.
- **Números do fim do jogo de volta.** O resultado do jogo voltou a mostrar o dano causado, as remoções, as anulações e as cartas compradas de verdade, e a tabela de "Ver todos os números" com os de cada jogador, em vez de tudo zerado. Numa melhor de três, os números do jogo que acabou continuam à vista na troca com o sideboard.

## [0.232.0] - 2026-11-19

### Novo

- **Aviso de manutenção do servidor.** Quando o servidor vai ser reiniciado, aparece uma faixa no alto da tela com o aviso e o horário no seu relógio, contando quanto falta ("22:50 · em 13 min"). Ela aparece na partida, na sala, assistindo e na tela inicial, e também para quem chega depois do aviso. Dá para fechar no ×; ela volta sozinha a 5 minutos e a 1 minuto do reinício, mais avermelhada, e some depois do horário.

## [0.231.1] - 2026-11-19

### Corrigido

- **Habilidades que se usam do exílio com a carta suspensa.** Com o Gargadonte Maior (Greater Gargadon) suspenso, tocar nele no exílio usa a habilidade de sacrificar um artefato, uma criatura ou um terreno para tirar um marcador de tempo; antes o toque só mostrava a carta. Na prateleira do exílio, a carta suspensa fica acesa quando a habilidade pode ser usada.
- **Habilidades ativadas na pilha em português.** Ao abrir a pilha, uma habilidade ativada mostra o efeito como está impresso na carta em português (sem o custo, que já foi pago), em vez de um texto em inglês, às vezes com palavras coladas, como "Remove 1 Time counter fromGargadonte Maior". Habilidades com X continuam com o texto que traz o valor escolhido.

## [0.231.0] - 2026-11-19

### Mudou

- **A carta que pede a escolha fica ao lado das cartas.** Nas escolhas entre cartas (Gifts Ungiven, a busca do Wood Elves, as cartas reveladas do Fato ou Ficção, olhar a mão do oponente), a carta que pede a escolha fica à esquerda, menor, como nas escolhas de modo e de cor, e não mais grande no meio: no celular deitado, as opções aparecem sem rolar. Toque nela para vê-la de perto.
- **Dano de combate inteiro no celular deitado.** A janela de distribuir o dano fica mais compacta (cartas menores, sem a frase da ordem dos bloqueadores) e cabe na tela, com o Confirmar à vista.
- **Vazamento de Mana diz o que você perde.** Ao pagar o {3} do Vazamento de Mana, e de outras anulações "a menos que pague", a caixa de ação diz qual mágica sua é anulada se você não pagar, e os botões viram "Deixar anular" e "Pagar e salvar".

### Corrigido

- **Pedido respondido sai da caixa de ação.** Depois de escolher cara ou coroa, ou de pagar (ou recusar) o {3} do Vazamento de Mana, a caixa de ação não fica mais repetindo a pergunta antiga, às vezes com o texto cru do jogo, até o fim do turno: ela diz só que está esperando o jogo.
- **Nomear uma carta em português.** O título da escolha diz, por exemplo, "Escolha o nome de uma carta que não seja de terreno", e não mais "Escolha o nome da carta nonland".
- **Escolhas de cartas sem a carta grande por cima.** Ao abrir uma escolha de cartas (Gifts Ungiven, os montes do Fato ou Ficção, a busca no grimório, a ordem dos efeitos), a primeira carta não abre mais grande por cima da janela para quem usa o toque ou o mouse; ela só aparece no canto para quem anda pelo teclado.
- **Teclado começa na primeira opção.** Nas escolhas de modo, cor, proteção, tipo de terreno básico, tipo de criatura e reforço, o foco começa na primeira opção, e não na carta ao lado dela.
- **Caixa de ação inteira no celular deitado.** Os pedidos mais altos (proliferar, os alvos da Bola de Fogo, improvisar) não passam mais do topo da tela: a caixa rola por dentro.
- **Troca de cartas sem abrir o teclado do celular.** Entre os jogos de uma série, a tela de trocar cartas não começa mais com o cursor na busca no celular, o que abria o teclado do aparelho por cima das cartas.
- **Busca de Meus decks no celular deitado.** O campo de busca não fica mais espremido ao lado dos filtros: formato e cores descem para a linha de baixo quando não cabem.

## [0.230.0] - 2026-11-19

### Novo

- **Reiniciar o cenário na sala de teste.** Na partida de um cenário do Laboratório, o botão "Reiniciar cenário" na barra de cima (e também no menu da partida) volta a mesa ao estado montado, com as mesmas cartas na mão, no campo e no grimório, para os dois lados. Qualquer um dos dois pode reiniciar; com o jogo em andamento a mesa pede confirmação, e o outro lado vê o aviso de quem reiniciou. Dá para testar a mesma jogada várias vezes sem fechar a sala e criá-la de novo.

## [0.229.0] - 2026-11-19

### Novo

- **Cada tela com o seu endereço.** Meus decks, o deck aberto no editor, a importação, a mesa livre, o Laboratório e a partida têm endereço próprio (`/decks`, `/decks/…`, `/mesa-livre`, `/laboratorio`, `/partida`). O voltar do celular e do app instalado volta para a tela anterior em vez de sair do site, recarregar a página continua na mesma tela, e dá para mandar o link de um deck aberto no editor.

### Mudou

- **O voltar fecha o que está aberto.** Com Novidades, o menu ⋯, Meus relatos, as Opções e o menu da partida, a janela de uma zona ou qualquer outra janela aberta, o voltar fecha essa janela primeiro, sem trocar de tela.
- **O voltar na partida pergunta antes.** No meio do jogo, o voltar do celular abre a mesma pergunta do Conceder do menu (no Laboratório, a de fechar a sala de teste); na mesa livre com cartas no campo, pergunta se quer descartar o jogo.
- **Endereços sem .html.** Salas, Minhas partidas, Torneios, Contador de vida, Rever partida, Novidades em imagens e Política de privacidade abrem em `/salas`, `/partidas`, `/torneios`, `/contador`, `/rever`, `/novidades` e `/privacidade`; os links antigos, com `.html`, continuam funcionando e levam ao endereço novo.

## [0.228.0] - 2026-11-19

### Novo

- **Os seus números no fim de cada jogo.** A janela do resultado mostra quanto dano você causou, quantas permanentes dos oponentes você removeu, quantas mágicas anulou e quantas cartas comprou. Em **Ver todos os números**, uma tabela compara todos os jogadores: dano causado (e quanto foi em combate), dano recebido, maior dano num turno, remoções, anulações, mágicas anuladas, criaturas eliminadas em combate, criaturas perdidas, ataques, mágicas conjuradas, habilidades ativadas, terrenos, cartas compradas e vida ganha, com o maior de cada linha em dourado. Com mais de dois jogadores, ela também diz quanto dano cada um causou em cada outro. Remoção é a permanente de outro jogador que sai do campo por mágica ou habilidade sua (destruída, exilada, devolvida à mão ou sacrificada por efeito seu); a criatura que morre em combate conta à parte. Desfazer uma jogada desfaz os números dela. Entre os jogos de uma melhor de três, a tabela também aparece na troca de cartas.
- **Os números de cada partida em Minhas partidas.** Cada partida jogada com a conta conectada mostra o seu dano causado, remoções, anulações e criaturas eliminadas em combate e, contra mais de um oponente, quanto dano cada um levou de você. Em cima, **Média por partida** mostra a sua média de dano causado e recebido, remoções, anulações, criaturas eliminadas e cartas compradas. As partidas de antes desta versão não têm os números e ficam fora da média.

### Mudou

- **O gráfico de vida no fim do jogo fica recolhido.** Ele continua lá, em **Ver gráfico de vida**, logo abaixo dos números, para a janela do resultado não ficar comprida.

## [0.227.0] - 2026-11-19

### Novo

- **Dividir o dano com − e +.** Quando uma mágica divide o dano como você escolher (Arc Lightning e parecidas), a janela mostra cada alvo com a carta, quanto dano mata cada criatura ("Morre com 2", "Morre ✓") e o que falta dividir, com − e + como no dano de combate, já começando dividido igual; no lugar dos campos numéricos de antes. Escudos de prevenção e marcadores divididos usam a mesma janela.
- **Cultivate numa janela só.** Cultivate e Kodama's Reach mostram os terrenos achados e os dois destinos lado a lado, "Campo (virado)" e "Mão": toque numa carta para pô-la no primeiro espaço livre e toque no espaço para tirá-la, antes de confirmar. Não abre mais a segunda janela perguntando qual vai para o campo.

### Mudou

- **Bola de Fogo mostra o dano de cada alvo e o custo.** Ao marcar os alvos, a caixa de ação diz quanto cada um leva ("2 alvos: 2 de dano em cada", e quanto se perde no arredondamento) e o custo com o {1} a mais por alvo depois do primeiro, avisando quando a mana não dá; o botão diz quantos alvos confirma.
- **Aviso do Fato ou Ficção com os dois montes.** Depois de escolher o monte, o aviso diz, em português, com quais cartas o jogador ficou e para onde foi o outro monte, com as cartas escolhidas em miniatura, no lugar do texto em inglês do jogo.
- **Botões que dizem o que fazem.** Na busca opcional no grimório, "Nenhum" vira "Não procurar"; nas cartas reveladas, "OK" vira "Continuar", com o título "Fato ou Ficção: cartas reveladas do seu grimório"; ao escolher alvos de uma mágica ou o alvo de um contra-feitiço na pilha, "Cancelar" vira "Desistir da mágica".
- **Ponder mostra as cartas na pergunta de embaralhar.** Depois de ordenar o topo do grimório, a pergunta "Quer embaralhar o grimório?" mostra as cartas na ordem que você deixou, com os botões "Embaralhar" e "Manter esta ordem".
- **Pilha com o texto da carta em português.** Ao abrir a pilha, uma mágica mostra o texto impresso da carta em português, no lugar da frase em inglês do jogo com o número da carta.
- **A carta junto das escolhas.** As janelas de reforço e outros custos opcionais, modos de uma mágica modal, cor e proteção, tipo de criatura, dividir dano e Cultivate mostram a carta que pede a escolha à esquerda, como a escolha de número já fazia; toque nela para ver os detalhes. No celular deitado ela fica menor, e em tela estreita sai para dar lugar às opções.

## [0.226.0] - 2026-11-19

### Novo

- **Modos de uma mágica modal numa tela só.** "Escolha um —" e "Escolha dois —" (Comandos, Amuletos, criaturas com modo ao entrar) abrem uma janela só, com todos os modos na ordem da carta, em português, e o alvo que cada um pede; os que não dá para escolher ficam apagados com o motivo ("Sem alvo possível agora"). No "escolha dois", você marca os dois (eles ganham 1 e 2) e confirma, em vez de passar por uma janela por modo sem saber qual já foi.
- **Cor, proteção e tipo de terreno básico com os símbolos de mana.** Escolher uma cor (Painter's Servant, Prismatic Strands), a proteção contra uma cor ou artefatos (Apostle's Blessing) ou um tipo de terreno básico (Convincing Mirage) mostra os símbolos grandes com o nome em português, e um toque responde, no lugar da lista "WHITE, BLUE, BLACK…" em inglês. O aviso depois também sai em português ("Jogador 1 escolheu vermelho.").
- **Tipo de criatura com busca.** Cavern of Souls e as outras cartas que pedem um tipo de criatura abrem uma busca, em português ou em inglês ("zumbi" ou "zombie"), com os tipos do seu deck no topo e quantas cartas têm cada um, no lugar de 382 botões em inglês. Enter escolhe o primeiro da lista, e o aviso depois diz o tipo em português.
- **Reforço e outros custos opcionais com o custo total.** Ao conjurar uma mágica com reforço (kicker), recompra ou entrelaçar, a janela mostra as duas formas lado a lado, "Sem reforço" e "Com reforço", cada uma com o custo total, o que a carta faz e, quando a mana do campo não dá, quanto falta; um toque escolhe. Com mais de um custo opcional, você marca os que quer e o botão diz quanto vai pagar.

### Mudou

- **Pedidos da caixa de ação em português.** Pedidos que chegavam em inglês ou pela metade viram uma frase curta, com o texto original em "Ver detalhes": sacrificar ("Sacrifique 1 criatura.", com o botão "Sacrificar"), sacrificar ou virar para pagar um custo, tirar um marcador para pagar um custo, descartar, o alvo de um contra-feitiço na pilha ("Escolha na pilha a mágica alvo de Vazamento de Mana.") e a manutenção cumulativa e o eco, que agora dizem quanto pagar e que, sem pagar, a carta é sacrificada (o botão vira "Não pagar e sacrificar"). A Bola de Fogo diz quantos alvos dá para escolher ("Escolha até 5 alvos"), e a segunda janela do Cultivate pergunta em português qual carta vai para o campo de batalha.

## [0.225.0] - 2026-11-19

### Novo

- **Mais dez decks prontos de Sacola 50.** Tirados das listas mais bem colocadas dos torneios SACOLA50, cada um com um jeito diferente de jogar e nenhum repetido dos que já existiam: **Poste Branco** (controle branco com Cloudpost, que limpa a mesa e vence com Decree of Justice), **Espíritos Azorius** (espíritos voadores que entram no turno do oponente e anulam mágicas), **Criaturas Abzan** (criaturas que fazem o oponente sacrificar, destroem e voltam com Restoration Angel), **Afinidade Sombria** (artefatos quase de graça com Cranial Plating), **Oito Racks** (descarte até a mão do oponente acabar e The Rack causar dano), **Hipergênese** (a cascata acha Hypergenesis e põe as criaturas gigantes da mão direto no campo), **Aventuras Golgari** (criaturas com aventura que compram cartas com o Edgewall Innkeeper), **Heroico Azorius** (criaturas que crescem a cada mágica e aura que as tem como alvo), **Devoção Verde** (criaturas verdes fortes e baratas, com Aspect of Hydra para o golpe final) e **Muralhas Bant** (defensores que batem com a resistência). Com o Sacola 50 escolhido, agora são 27 decks prontos para você ou para o computador.

## [0.224.0] - 2026-11-19

### Mudou

- **Escolher um número com contador, custo e mana disponível.** Quando uma carta pede um número (o X da Fireball, quantas vezes pagar o multikicker, o "escolha um número" do Talion), a lista de botões, um por número, dá lugar a um número grande com − e + (segure para correr), atalhos para o mínimo e o máximo, e dá para digitar o número e usar as setas do teclado. No X e no pagar várias vezes, a janela mostra quanto você vai pagar, a mana que você tem para gastar, um atalho "O que dá para pagar" e quanto falta quando passa disso; no X, mostra também a frase da carta com o número no lugar do X ("causa 4 pontos de dano..."). Números maiores que 9 não abrem mais uma segunda janela, o botão "Nenhum" virou "Cancelar mágica" e, quando a carta aceita só alguns números, eles aparecem como fichas redondas.

## [0.223.0] - 2026-11-19

### Novo

- **Animações no campo nas Opções.** Em Opções → Aparência, a lista "Animações no campo" tem um interruptor para cada animação que fica rodando com a mesa parada: voar, resistência a magia, vínculo com a vida, ward, toque mortífero e ímpeto, mira de alvo, fora de fase, enjoo de invocação, halo de alvo possível, luz na seta de alvo, avisos de perigo e a mesa viva. Desligada, a animação para e o desenho fica parado na carta. Com o selo de FPS e ping ligado, dá para ver quanto cada uma pesa no seu aparelho; "Ligar todas" volta tudo ao normal.

## [0.222.0] - 2026-11-19

### Novo

- **Golpe de comandante.** Quando um comandante causa dano de combate a um jogador, ele avança com uma aura e um rastro dourados; no golpe, uma coroa dourada se estampa no retrato de quem levou, o número sobe em dourado e uma coroa pequena voa até o "Dano X/21", que acende e conta do número de antes até o de agora, com o "+N" logo abaixo. No golpe que leva o dano de um comandante a 21, a coroa estremece, fica vermelha e se parte ao meio, com estilhaços vermelhos.
- **Coroa no dano de comandante do Contador de vida.** No Contador de vida, somar dano de comandante faz o número saltar em dourado e uma coroa se estampar no quadro do comandante; no toque que chega a 21, a coroa fica vermelha e se parte. De 15 em diante, o quadro e a marca daquele comandante ficam em alerta, com a borda vermelha.

### Mudou

- **Dano de comandante perto de 21.** De 15 em diante, o "Dano X/21" da mesa ganha um brilho vermelho que pulsa devagar atrás do número, além do número avermelhado.

### Corrigido

- **"Dano X/21" na hora do golpe.** Durante o combate, o contador do dano de comandante já mostrava o total do fim do combate antes de o golpe ser mostrado; agora ele muda quando o golpe chega, passo a passo (no golpe duplo, um de cada vez).

## [0.221.0] - 2026-11-19

### Mudou

- **Setas com gota que aponta para o alvo.** O símbolo perto da ponta de cada seta (espada no ataque, escudo no bloqueio, mira no alvo, estrela na aura de jogador) agora é cheio, na cor da seta, e fica dentro de uma gota com a ponta virada para onde a seta vai: dá para ver de relance o que ela é e quem ela atinge.
- **Sem faixa embaixo de quem não pode atacar.** A faixa listrada embaixo das criaturas com defensor e a corrente tracejada embaixo das que não podem atacar ou bloquear saem da mesa. Quem está impedido por um efeito continua com a espada ou o escudo riscados na borda esquerda da carta.

## [0.220.0] - 2026-11-19

### Novo

- **Indestrutível e regeneração aparecem na mesa.** Quando uma permanente indestrutível leva um golpe que a mataria ou é alvo de um "destrua" (inclusive num limpa campo, quando a onda passa por ela), ela racha e as rachaduras se fecham em luz dourada, com "Indestrutível" subindo da carta. A que se regenera faz o mesmo em verde, com "Regenerou". O histórico diz qual permanente ficou no campo e por quê.
- **Corte do primeiro golpe e do golpe duplo.** No dano de combate da iniciativa, um corte de lâmina atravessa o alvo no contato. No golpe duplo, o segundo golpe faz outro corte, cruzando o primeiro.
- **Relógio do turno extra.** Quando começa um turno extra, um relógio de luz aparece no meio da mesa com os ponteiros girando para trás, junto com a faixa "Turno extra". O histórico passa a dizer "Turno extra de …".
- **Cópias de mágica saem juntas da original.** As cópias da tempestade (e de qualquer mágica copiada) se desdobram em leque da carta na pilha, num passo só, com "×N" por cima, em vez de uma animação por cópia. O histórico diz quantas cópias foram criadas.
- **Reforço e X na hora de conjurar.** Quando uma mágica reforçada ou com X chega à pilha, a energia na cor dela converge na carta e estoura num anel, maior quanto maior o X, e "Reforço" ou "X = N" sobe da pilha. O histórico também diz.
- **Cascata e descobrir abrem o grimório em leque.** As cartas que saem do topo do grimório se abrem no meio da mesa, de face para cima, uma depois da outra; a que serve chega por último e acende em dourado, e as outras voltam para o grimório. Isso fica no lugar da janela e do aviso de cartas reveladas, e o histórico diz quantas cartas saíram e qual foi encontrada.

### Mudou

- **Permanente fora de fase parece miragem.** A carta fora de fase, que já ficava translúcida e tracejada, agora ondula de leve. Ao sair de fase ela estremece, com "Saiu de fase"; ao voltar, se firma com um clarão, com "Voltou de fase".

## [0.219.0] - 2026-11-18

### Mudou

- **Seta da mão sempre no pé da mesa.** A seta que mostra e esconde a mão fica sempre no mesmo lugar, embaixo e no meio da mão, com a mão à vista ou escondida: dá para abrir e fechar a mão no mesmo toque, sem o botão pular para cima das cartas. A mão à vista também sobe um pouco, mostrando mais de cada carta.

## [0.218.0] - 2026-11-18

### Novo

- **Ninjutsu e sneak na mão.** Quando um atacante seu não foi bloqueado e uma carta da mão pode entrar no lugar dele, ela ganha um selo redondo com um shuriken no meio da borda de cima, que de tempos em tempos dá um giro rápido, e o contorno dela troca o azul de carta jogável pelo prateado (ninjutsu) ou pelo verde (sneak). Passar o mouse no selo diz qual é e o que faz. Fora dessa hora, a carta fica como as outras.

### Corrigido

- **Terrenos e artefatos logo acima da mão.** Tocar ou passar o mouse nas permanentes da fileira de baixo do campo, perto da mão, às vezes pegava a carta da mão, que subia por cima delas e não soltava. Um espaço invisível acima de cada carta da mão pegava o mouse, e a carta levantada continuava com ele enquanto ele subia para o campo. Agora só a parte da carta que aparece pega o mouse; ela continua subindo para ser lida, mas, ao levar o mouse para o campo, ela desce e o toque vai para a permanente.

## [0.217.0] - 2026-11-18

### Novo

- **Entrada do comandante.** Quando um comandante é conjurado da zona de comando, o seu ou o de um oponente, ele ganha uma entrada própria ao resolver: sai da pilha, paira grande acima do lugar dele e mergulha na mesa, que treme de leve, com um clarão, um anel dourado e poeira subindo dos lados. Logo depois, a arte dele sai da moldura, cresce em volta da carta com as bordas esfumadas e volta para dentro, e a coroa de comandante salta no canto. Vale a cada vez que ele sai da zona de comando; se ele entrar no campo de outro jeito (conjurado da mão, piscado, reanimado), a entrada é a de sempre.

## [0.216.1] - 2026-11-18

### Corrigido

- **Alvo no exílio abre o exílio sozinho.** Quando o alvo só pode ser uma carta exilada, como na habilidade do The Darkness Crystal, que devolve uma criatura que ele exilou, o exílio de quem tem o alvo abre sozinho, com o pedido, o Cancelar e uma aba por jogador mostrando quantos alvos há em cada um, como já acontecia com o cemitério; antes a janela não abria, e a carta só dava para escolher abrindo o exílio à mão.

## [0.216.0] - 2026-11-18

### Mudou

- **Cartas reveladas por um oponente vão para a faixa do canto.** O que um oponente revela (o Explorar dele, o topo do grimório dele, um Grisly Salvage) não abre mais uma janela no meio da mesa nem segura o jogo até o seu OK: vira um aviso na mesma faixa das remoções, com a carta e o que foi revelado, e um toque abre a janela com as cartas. Remoções e cartas reveladas ficam juntas, na ordem em que aconteceram, com o mesmo contador, as setas para passar de um aviso ao outro e o × para dispensar. O que você mesmo revela, ou o que um efeito seu mostra, continua abrindo a janela como antes.

## [0.215.0] - 2026-11-18

### Novo

- **Cúpula da proteção contra alvos.** Quando uma mágica ou habilidade do oponente mira uma permanente com proteção contra alvos (ward) e o gatilho dispara, uma cúpula de favos violeta sobe em volta da carta, e o golpe bate nela do lado da pilha, ondulando pelos favos. Quando o gatilho resolve, a mesa mostra se a proteção segurou: se a mágica foi anulada, a cúpula acende inteira e se desfaz em luz; se o custo foi pago, ela trinca e cai em cacos. O aviso ao lado da carta e o histórico dizem "Proteção contra alvos de …", e, na resolução, "anulou o efeito" ou "custo pago". Com os efeitos leves, a moldura de runas da carta salta e acende no lugar da cúpula.

## [0.214.0] - 2026-11-18

### Novo

- **Limpa campo com onda.** Quando uma mágica ou habilidade tira 3 ou mais permanentes do campo de uma vez (Wrath of God, Damnation, Evacuation, Cyclonic Rift sobrecarregado), a mesa escurece, treme de leve e uma onda na cor da carta sai do retrato de quem a conjurou e varre a mesa inteira: luz dourada no branco, maré no azul, névoa roxa no preto, fogo no vermelho, folhas no verde, dourado nas de várias cores e prata nas incolores. Cada permanente racha, é sugada pelo portal ou volta para a mão no instante em que a onda passa por ela, tudo num passo só (antes, saíam uma depois da outra), com uma faixa no meio da mesa dizendo o que aconteceu, como "Wrath of God: 9 permanentes destruídas". Com 1 ou 2 permanentes, a saída continua como antes.
- **Limpa campo de dano.** Pyroclasm, Blasphemous Act, Anger of the Gods e outros que causam dano a 3 ou mais criaturas sem mirar nelas trocam os projéteis, um para cada criatura, por uma onda de fogo (névoa roxa nos marcadores −1/−1) que atinge cada uma quando passa, com o número do dano de sempre; as que morrem em seguida racham todas juntas. O dano dividido entre alvos escolhidos, como o do Arc Lightning, continua com os projéteis.

### Corrigido

- **Criatura virada saindo do campo.** A permanente virada que é destruída ou exilada agora racha, e é sugada pelo portal, deitada e no tamanho dela, em vez de aparecer esticada no espaço que ocupava na mesa.

## [0.213.0] - 2026-11-18

### Mudou

- **Aviso de versão nova mostra os números das versões.** A janela "Nova versão do jogo" troca o texto de descrição pela sua versão e pela versão mais recente, lado a lado.

## [0.212.2] - 2026-11-17

### Corrigido

- **A barra de rolagem da fileira não fica mais aparecendo e sumindo com criaturas com voar.** Os riscos de vento da animação de voar passavam da borda da carta, e a fileira ganhava e perdia espaço para rolar a cada passada. Agora o vento fica dentro do lugar da carta.

## [0.212.1] - 2026-11-17

### Corrigido

- **Confirmar a ordem das cartas sem ter tocado em todas não trava mais a mesa.** Na escolha de ordem (como as duas cartas que a Tempestade Cerebral devolve ao grimório), tocar em Confirmar antes de ordenar todas mostrava o erro "Ordene todas as opções" e a janela sumia, sem dar como responder. Agora a janela fica aberta e avisa quantas cartas faltam tocar, lembrando que "Manter ordem" deixa como está. E, se o servidor recusar uma resposta por qualquer outro motivo, a janela da escolha volta em vez de sumir.

## [0.212.0] - 2026-11-17

### Mudou

- **Mesa de vários jogadores no celular com os botões numa coluna.** No celular deitado, o menu, o Desfazer, o histórico e o relógio do turno ficam numa coluna à esquerda, e os oponentes passam a ocupar a tela desde o topo: sobra mais altura para as cartas de todo mundo. O cabeçalho de cada oponente ficou numa linha só, com o dano de comandante como o número ao lado do comandante dele. A tela cheia, que não cabe na coluna, virou um item do menu ☰.
- **Campo numa linha só ou em duas fileiras, conforme o que cabe.** No celular deitado, cada campo (o seu e o de cada oponente) fica numa linha só enquanto couber, com os terrenos ao lado das criaturas e as cartas da altura do campo, bem maiores na mesa pequena. Quando a mesa enche, o campo passa a duas fileiras, com as criaturas na largura toda e os terrenos e as outras permanentes na outra, em vez de esconder cartas para o lado. O seu campo fica no meio do espaço entre o topo dele e a mão: quando as cartas encolhem para caber, a sobra se divide em cima e embaixo, em vez de ficar toda logo acima da mão. Vale no duelo, no Commander de dois e com vários jogadores; numa tela mais baixa, a fileira de baixo do duelo também não fica mais atrás da mão.
- **Selos de número sem borda no celular.** A contagem das pilhas, a taxa do comandante e o ×N dos montes perderam o anel em volta e ficaram um pouco menores: só o disco escuro e o número, com uma sombra leve, pesando menos ao lado das cartas.

### Corrigido

- **Pilhas do oponente à vista no Commander de dois pelo celular.** O grimório, o cemitério e o comandante do oponente ficavam por baixo do botão do histórico e do relógio do turno; no celular deitado eles foram para o canto direito do topo, como no duelo.

## [0.211.0] - 2026-11-17

### Mudou

- **Cabeçalho mais enxuto no celular.** Na tela inicial e em Meus decks, o cabeçalho passou de três linhas para duas: em cima, o nome da mesa com Novidades, o menu ⋯ e a conta juntos na ponta; embaixo, as abas Jogar, Meus decks e Salas dividindo a largura toda, mais fáceis de tocar. O botão de instalar o jogo vira só o ícone. Em Salas, Minhas partidas, Torneios e nas outras páginas, "Voltar ao jogo" e a conta ficam na mesma linha do nome. Sobra mais tela para o que importa.

## [0.210.0] - 2026-11-17

### Mudou

- **Coroa do dano de comandante menor no Contador de vida.** O botão da coroa em cada painel ficou menor, e as marcas de dano ao lado dela também, para não disputar espaço com a vida. A área de toque continua do mesmo tamanho.

### Corrigido

- **Logo do meio do Contador de vida no encontro dos painéis em tela cheia.** Em tela cheia, num celular com entalhe ou com a borda maior de um lado, o losango dourado ficava fora do lugar, mais para cima ou para o lado do ponto em que os painéis se encontram. Agora ele fica sempre no encontro dos painéis, em pé ou deitado.

## [0.209.0] - 2026-11-17

### Mudou

- **Luz da seta de alvo passa três vezes.** A luz que corre pela seta, da mágica na pilha até o alvo, agora passa três vezes e para, como já fazia a seta de combate; a seta continua acesa enquanto a mágica espera. Correndo sem parar, ela fazia a mesa redesenhar o tempo todo enquanto o oponente pensava.

### Corrigido

- **Mesa parada bem mais leve.** Com a mesa parada, sem nenhuma jogada acontecendo, a página continuava redesenhando a mesa inteira 60 vezes por segundo, gastando bateria e esquentando o celular à toa. Agora ela descansa enquanto nada acontece: a luz e a poeira da mesa viva são desenhadas à parte, sem acordar a página, e as animações que ficam rodando nas cartas (voar, vínculo com a vida, enjoo de invocação) quase não pesam mais. Num computador rápido, com o campo cheio, o trabalho da mesa parada caiu de cerca de 70% do tempo para menos de 2%. O Contador de vida também para de redesenhar depois do primeiro dado em 3D.

## [0.208.0] - 2026-11-16

### Mudou

- **Verso das cartas com a logo da mesa.** O círculo no meio do verso virou o losango da Mesa de Duelo, na cor da capa de cada jogador: no grimório, na mão do oponente, nas cartas viradas para baixo e nas cartas que voam pela mesa ao comprar, embaralhar ou olhar o topo.

## [0.207.0] - 2026-11-16

### Mudou

- **Golpe de combate com peso.** Ao atacar, a criatura se ergue da mesa, com a sombra crescendo por baixo, e fica erguida enquanto ataca. No golpe ela toma impulso, recua um pouco e dispara deixando um rastro avermelhado. No contato, a mesa para por uma fração de segundo com o alvo aceso em branco, mais tempo no golpe pesado e no letal. Depois o alvo é empurrado no sentido do golpe e volta, as faíscas saem por trás dele em leque, uma onda curta se abre do ponto do golpe e a mesa treme nesse sentido. O número do dano chega grande e assenta, e no golpe de 5 ou mais as cores do alvo se separam por um instante. No celular, a onda e as cores separadas ficam de fora; com os efeitos leves, o rastro também.
- **Selos e emblemas em volta do retrato.** Os seus selos (veneno, energia, experiência, Monarca, Dianteira, masmorra, terrenos jogados e os outros) viraram discos pequenos encostados na borda do seu retrato, cada um com o número numa etiqueta, em vez de uma coluna que descia por cima do grimório e do cemitério e saía da tela quando eram muitos. Os seus emblemas entram no mesmo anel, depois dos selos, com o aro dourado e a arte, em vez da fileira que cobria as pilhas e, no celular em pé, passava por baixo da mão. Eles contornam o retrato pelo lado direito e depois pelo esquerdo, abrem outra volta quando não cabem e nunca cobrem as suas pilhas, a zona de comando nem a vida, no duelo, no Commander e no celular. O nome do Monarca e da Dianteira e o limite do veneno ficam no balão, ao tocar no disco.

## [0.206.0] - 2026-11-16

### Mudou

- **Foil mais suave nas raras e míticas.** O brilho da carta aberta nos detalhes ficou com cerca de metade da força: o dourado das raras aparece de leve quando a luz passa, e o arco-íris das míticas e especiais virou uma faixa que corre com a luz, sem tingir a arte inteira, com um cintilado mais discreto.

## [0.205.0] - 2026-11-16

### Novo

- **Placa da masmorra.** Quando um jogador entra numa sala da masmorra, uma placa de pedra cai ao lado do retrato dele com o nome da sala, o passo em que está e a trilha de passos, com o novo acendendo; depois ela entra no selo da masmorra, que dá um pulo. Ao completar a masmorra, a placa sai dourada, com faíscas. No Laboratório de efeitos, os botões Masmorra: próxima sala e Masmorra: completar mostram as duas.

### Corrigido

- **Laboratório de efeitos volta a abrir.** O painel ao lado da mesa abria vazio, sem nenhum botão, e a mesa ficava pequena e parada no meio da tela. Agora ele monta de novo; no celular em pé (ou numa janela estreita) a mesa fica em cima e o painel embaixo, rolando, em vez de a mesa ficar espremida num canto.

## [0.204.0] - 2026-11-16

### Novo

- **Carta que muda de face vira de verdade.** A permanente que transforma, vira cópia de outra ou é virada de face para cima (ou para baixo) sobe da mesa, vira de lado mostrando a face de antes e depois a nova, e pousa de volta, com sombra e brilho na borda. Com muitas de uma vez, só as quatro primeiras sobem; quando o dia vira noite, as cartas continuam girando no lugar, como antes. Com efeitos leves ou com a mesa lenta, também.
- **Marcadores de jogador caem como objetos.** Quando um jogador ganha veneno, energia, experiência ou radiação, um objeto cai girando sobre o selo ao lado do retrato, quica, acende e entra nele: um frasco de veneno, um raio dourado, uma estrela lilás e um disco amarelo de radiação. Com o veneno em 7 ou mais, o frasco cai maior e solta uma onda verde em volta; no décimo, maior ainda. Com a mesa lenta no Efeitos: Automático, os objetos saem primeiro, e o frasco do veneno perto de matar é o último a sair.

## [0.203.0] - 2026-11-16

### Novo

- **Quem começa no Contador de vida.** Na logo do meio da mesa, o botão Quem começa faz cada jogador rolar um d20 em 3D no próprio painel, e o dado para virado para quem senta ali. Quem empata no maior número rola de novo, os outros apagam, e quem tirar mais ganha o painel dourado com "Você escolhe quem começa" (os outros veem o nome dele). O sorteio fica no histórico, e um toque num painel tira o resultado da mesa.
- **Golpes grandes no Contador de vida.** Perder 10 ou mais de vida de uma vez faz o painel tremer, com um clarão vermelho e faíscas, e fica mais forte a cada 10. Ganhar 10 ou mais acende o painel em verde, com grãos de luz subindo para o lado de quem joga.

## [0.202.0] - 2026-11-16

### Mudou

- **Coroa no dano de comandante do Contador de vida.** O botão que abre o dano de comandante em cada painel trocou o escudo por uma coroa dourada e ficou redondo: só a coroa quando o jogador ainda não levou dano de comandante, e um pill de pontas redondas com as marcas na cor de cada comandante quando já levou. A coroa também aparece na última mudança do canto do painel quando ela veio de um comandante.

## [0.201.0] - 2026-11-16

### Novo

- **Contador de vida para partidas no papel.** Uma página nova, no menu ⋯ (Partidas) e na página Torneios: deixe o celular no meio da mesa e cada jogador, de 2 a 6, marca a sua vida no lado da tela virado para ele, com o celular em pé ou deitado. Toque à esquerda para tirar 1 e à direita para somar 1; segure para tirar ou somar 10 de uma vez. A vida inicial vem pronta (20, 25, 30 ou 40), cada jogador ganha nome e cor, a tela não apaga durante a partida e tudo funciona sem internet. Nomes, cores e parceiro podem ser trocados no meio da partida, em Jogadores, sem perder a vida marcada. Recarregar ou fechar a página não perde a partida: ela volta como estava.
- **Dano de comandante no Contador de vida.** O escudo de cada painel abre o dano que cada comandante adversário já causou àquele jogador, num mapa da mesa visto do lugar dele: quem senta à sua esquerda aparece à esquerda, quem está do outro lado aparece em cima, o seu lugar fica marcado como Você e quem joga com parceiro tem os dois comandantes lado a lado. Somar o dano tira a vida junto, as marcas na cor de quem causou ficam no painel, e quem chega a 21 de um mesmo comandante (ou a 0 de vida) fica marcado como fora da partida, com o motivo.
- **Dados, moeda e histórico no Contador de vida.** A logo da mesa, o losango dourado no meio da tela, abre os botões do d6, do d20 e da moeda, cada um com o desenho do dado ou da moeda, e rola em 3D, no meio da mesa e à vista de todos: o dado entra rolando, quica e para com o resultado para cima, e a moeda gira no ar e cai mostrando Cara ou Coroa. O resultado fica escrito logo abaixo, com De novo para rolar outra vez. A mesma janela guarda o histórico das mudanças de vida e dos dados, com Desfazer a última para corrigir um toque errado, e dali também dá para recomeçar a partida com os mesmos jogadores, trocar os jogadores, ligar a tela cheia e sair, cada botão com o seu ícone. Com os efeitos leves ou com reduzir movimento, o resultado aparece direto, sem a animação.
- **Quando a vida mudou, no painel de cada jogador.** No canto de cada painel fica a última mudança na vida daquele jogador e há quanto tempo ela foi (−5 há 2 min), para tirar a dúvida de "será que já tirei?". Um toque ali abre todas as mudanças dele, cada uma com a hora exata, o antes e o depois, e o dano de comandante que levou. O histórico da janela da logo também passa a mostrar os segundos.
- **Fim da partida no Contador de vida.** Quem sai da partida tem o painel rachado, com cinzas e fumaça, e quando sobra um só jogador, raios dourados e confete saem do painel dele e o brasão de Vitória em 3D cai girando por cima. Corrigir um toque errado e voltar a vida não repete o efeito.

## [0.200.0] - 2026-11-16

### Mudou

- **Primeiro degrau dos efeitos automáticos mais certeiro.** Com **Efeitos: Automático**, quando a mesa fica lenta, o primeiro alívio agora tira também o que mais pesa: a mesa escurecendo em volta de uma mágica grande e os raios atrás de uma lendária que chega. Também param as animações que ficam rodando nas cartas do campo: as criaturas que voam param de flutuar e perdem o vento, as gotas do vínculo com a vida e a luz que corre na seta de alvo somem, e a mira de quem é alvo e o tremor de cor da criatura com enjoo ficam parados, ainda à vista. Antes, esse degrau só cortava metade das faíscas, que pesam pouco, e o que mais pesava continuava até a mesa descer mais um degrau e perder também a mesa viva. O golpe letal e o ultimate continuam inteiros, com a mesa escurecendo. Quando a mesa se firma, tudo volta a animar.

## [0.199.0] - 2026-11-16

### Novo

- **Ícones para intimidar, medo, sombra, sorrateiro, equitação e travessia.** As criaturas com essas habilidades ganham um selo próprio na carta, como Voar e Ameaçar: um olhar franzido (intimidar), um rosto assustado (medo), uma silhueta com a sombra atrás (sombra), pegadas (sorrateiro), uma cabeça de cavalo (equitação) e uma seta por cima dos morros (travessia). Tocar no selo mostra o nome em português e a regra de quem pode bloquear a criatura, e a travessia diz de que terreno é ("Travessia de pântano"). No lugar delas, a carta não mostra mais o escudo vazado genérico de "algumas criaturas não podem bloqueá-la", e os detalhes da carta trazem o nome em português em vez de "intimidate" ou "landwalk".

## [0.198.0] - 2026-11-16

### Novo

- **Tirar 5 minutos do relógio do torneio.** Quem organiza ganha o botão −5 min ao lado do −1, +1 e +5 min, para descontar de uma vez o tempo de uma pausa que não foi parada no relógio.

## [0.197.0] - 2026-11-16

### Mudou

- **Remoções minimizadas.** A janela que mostra o que um oponente tirou do campo não interrompe mais a partida a cada remoção. Agora ela só abre sozinha quando uma remoção em massa leva permanentes suas, ou quando a mesa não chegou a mostrar uma carta sua saindo (com a aba em segundo plano, por exemplo). As outras ficam numa faixa no canto esquerdo da mesa, com a carta que causou e o que ela fez, sem escurecer a mesa e sem pedir **OK**. A faixa empilha as remoções, fica com a borda vermelha quando alguma levou uma carta sua, pode ser arrastada e some quando começa o seu turno. O **×** dispensa todas, e o histórico continua guardando tudo.
- **Janela de remoção com navegação.** Ao tocar na faixa, a janela abre com **‹ 1 de 3 ›** para passar pelas remoções, **Minimizar** para voltar à faixa e **OK, ver a próxima** para tirar uma por vez. Tocar fora da janela ou apertar Esc também minimiza.
- **Escolha da janela de remoção nas Opções.** Em Opções → Jogo, **Janela de remoção** tem o **Misto** (o padrão, descrito acima), **Sempre minimizada** e **Sempre expandida**, que abre toda remoção como antes. A escolha acompanha a sua conta.

## [0.196.0] - 2026-11-16

### Novo

- **Foil nos detalhes da carta.** Ao abrir os detalhes de uma carta, ela inclina em 3D seguindo o mouse (no toque, seguindo o dedo arrastado de lado), com um reflexo de luz que corre por ela. Cada raridade tem o seu brilho, mais forte quanto mais rara: a comum fica só com o reflexo, a incomum ganha um brilho prateado, a rara um dourado, a mítica um arco-íris e a especial um arco-íris com cintilado. Ao abrir, a luz passa uma vez pela carta. Com movimento reduzido ou Efeitos leves, a carta não inclina e o brilho fica parado.

## [0.195.0] - 2026-11-16

### Novo

- **Brasão de vitória em 3D.** No fim da partida, junto com os raios e o confete, um brasão cai girando sobre o retrato de quem venceu. Enquanto cai, mostra o verso vermelho com uma estrela dourada; ao assentar, mostra o lado dourado, com louros, a estrela e "Vitória", quica e brilha. O resultado da partida aparece logo depois que ele assenta.
- **Dia e noite virando em 3D.** Quando o dia vira noite (ou a noite vira dia), um disco de sol e lua aparece no meio da mesa mostrando o lado de antes, vira mostrando o de agora, acende e voa até o ícone de sol ou lua ao lado do turno.
- **Emblema chegando em 3D.** Quando um planeswalker dá um emblema, ele sobe do planeswalker como um medalhão com aro dourado, mostrando o verso azul com uma estrela. O medalhão vira para a arte do planeswalker, acende na cor dele e voa até o lugar do emblema, ao lado do retrato. O emblema da mesa aparece quando o medalhão pousa.
- **Fichas de Tesouro, Pista, Comida e Sangue em 3D.** Ao serem criadas, cada uma ganha o seu objeto, que cai girando sobre a carta, quica, acende e entra nela. O Tesouro é uma gema dourada, a Pista uma lente com a lupa, a Comida uma maçã e o Sangue uma gota. Numa jogada que cria muitas de uma vez, só as três primeiras ganham o objeto. Com Efeitos no automático, eles são os primeiros a sair quando a mesa fica pesada.
- **Moeda em 3D.** A moeda de Cara ou Coroa agora tem espessura e borda serrilhada, dourada do lado da cara e prateada do lado da coroa. Ela sobe girando, cai, quica e para deitada na mesa, com o resultado para cima. Cada lado mostra um ícone, com o nome pequeno embaixo: um rosto de perfil na Cara e uma coroa na Coroa (também na moeda dos efeitos leves).
- **d2 e d100 em 3D.** O d2 rola como uma moeda de marfim, com 1 de um lado e 2 do outro. O d100 rola como dois d10, igual aos dados de porcentagem: o azul marca as dezenas (00 a 90) e o de marfim, as unidades (0 a 9). 00 com 0 dá 100.
- **A coroa do Monarca e a Dianteira passam de mão em 3D.** Quando alguém vira o Monarca ou toma a Dianteira, um medalhão sai do retrato de quem tinha, vira no ar e voa até o lugar do selo de quem passou a ter. O selo aparece quando ele pousa e acende. A coroa é um medalhão dourado com púrpura no verso, e a Dianteira é um escudo de bronze com vermelho no verso. Quando ninguém tinha antes, o medalhão aparece já em cima do selo.

### Mudou

- **Dados e moeda sem pesar na mesa.** O primeiro dado ou moeda da partida não dá mais um tranco ao aparecer: a mesa se prepara para eles enquanto está parada. Com Efeitos no automático, quando a mesa fica pesada e os efeitos começam a aliviar sozinhos, os dados e a moeda voltam a ser chapados.

## [0.194.0] - 2026-11-16

### Mudou

- **Botões do "você pode" mais fáceis de acertar.** Quando um gatilho opcional pergunta se você quer usar a habilidade, Não e Sim ficam lado a lado, do mesmo tamanho e com o texto numa linha só; Sempre não e Sempre sim ficam menores, numa linha embaixo, longe do Sim, para ninguém tocar num "Sempre" sem querer.
- **Alça para mover os avisos mais fácil de achar.** Os avisos que dá para arrastar (a caixa de ação, a decisão no centro da mesa, o "Atacar quem?" e a barra de "Ver a mesa") têm uma pílula dourada no alto no lugar dos pontinhos; nas caixas com moldura, a faixa de cima inteira (com o "Sua decisão") pega e acende ao passar o mouse. Depois de mover um aviso, aparece o botão "Voltar ao lugar", que o devolve ao lugar de sempre (os dois cliques continuam valendo).

### Corrigido

- **Espaço não responde mais "Sempre sim".** Num gatilho opcional, apertar Espaço respondia Sempre sim e guardava a resposta até o fim da partida; agora responde só o Sim desta vez.

## [0.193.0] - 2026-11-16

### Mudou

- **Marcador +1/+1 acende na hora em que entra.** A criatura com marcadores +1/+1 não fica mais com o halo verde atrás da carta, que se confundia com o vínculo com a vida. Agora o destaque vem quando o marcador entra: uma onda verde sobe pela carta, a borda acende e o P/T pisca, junto com o +N/+N que já subia. Depois a carta fica só com o selo de marcadores e o P/T em verde.

## [0.192.0] - 2026-11-16

### Novo

- **Dados em 3D.** Do d4 ao d20, o dado que uma carta manda rolar agora tem volume: entra girando e quicando e para com o resultado de frente para você, com os números das faces vizinhas à mostra. O sorteio de quem começa também rola os d6 em 3D, cada um no seu lugar. O d2 e o d100 continuam como antes. Aparece com os efeitos completos; com os efeitos leves ou com movimento reduzido, os dados ficam como eram.

### Corrigido

- **Dado do sorteio no lugar certo.** No sorteio de quem começa, o dado da primeira rodada parava um pouco ao lado do lugar dele e só no fim pulava para o lugar certo; agora para exatamente onde fica.
- **Nenhuma carta voa por cima dos dados.** No sorteio de quem começa, as cartas da sua mão inicial voavam até a mão por cima da caixa dos dados enquanto eles ainda rolavam. Agora a mão inicial só chega depois que os dados saem da mesa, ou depois que você escolhe quem começa. As lupas das cartas que ainda estão a caminho também não aparecem mais flutuando nos lugares vazios.
- **A mão inicial desce direto até a mesa.** Ao tocar em Manter, o leque da mão inicial pulava para o canto da tela e só depois ia para a mão. Agora as cartas descem direto do meio da mesa até a mão, cada uma com a sua lupa.
- **Dado 3D desde o começo da partida.** O sorteio de quem começa rolava o dado chapado, porque os efeitos da mesa ainda estavam carregando quando a partida abria. Agora eles começam a carregar quando você toca em Jogar, e o sorteio espera por eles por um instante antes de rolar.
- **Sem elipse no meio da mesa.** Em alguns computadores aparecia uma elipse grande, de borda serrilhada, no meio da mesa, onde as bordas começam a escurecer. Dentro dela, a luz de quem joga o turno e a poeira sumiam. Agora a luz aparece por igual na mesa inteira.

## [0.191.0] - 2026-11-16

### Mudou

- **A carta que resolve espera a escolha na pilha.** Quando uma mágica ou habilidade pede uma escolha enquanto resolve (as criaturas que o Mycoloth devora, o nome que o Silverquill Silencer escolhe), ela continua no topo da pilha, acesa, com o selo Aguardando sua escolha, em vez de aparecer de novo na caixa de ação, lá embaixo, como se tivesse saído da pilha. Quando é outro jogador da sala quem escolhe, a carta fica acesa mais de leve e o selo diz quem está escolhendo. Com a pilha recolhida, a carta volta a aparecer na caixa de ação.

## [0.190.1] - 2026-11-16

### Corrigido

- **Marcadores de habilidade em português e sem repetir.** Os marcadores que dão uma habilidade à criatura, como os do Indominus Rex, Alpha, apareciam em inglês ("Flying ×1", "First strike ×1"), com um disco no lugar do ícone, e a mesma habilidade aparecia de novo ao lado, já traduzida; o selo da carta contava tudo duas vezes. Agora cada um aparece uma vez só, como marcador, com o nome em português e o ícone da habilidade ("Voar ×1"), também no detalhe da carta e no Proliferar.

## [0.190.0] - 2026-11-16

### Novo

- **Como jogar na primeira visita.** Quem abre a mesa pela primeira vez vê três balões, um de cada vez, mostrando o caminho até a partida: escolher um deck, ajustar o formato, o oponente e quantos jogadores, e tocar em Jogar. Escolher um deck já leva ao passo seguinte, e dá para pular a qualquer momento. Para ver de novo, use **Como jogar** no menu ⋯.

## [0.189.0] - 2026-11-16

### Mudou

- **Botões de ação com ícones.** Os botões da caixa de ação ganham um ícone ao lado do texto, para reconhecer de relance: seta para passar e avançar de fase, avançar até o fim no Fim de turno, camadas no Resolver todos, visto para confirmar e resolver, X para desistir ou cancelar, espada no ataque, escudo no bloqueio, gota de mana no pagar automaticamente, coração no pagar com vida, coroa na zona de comando e ampulheta enquanto espera o oponente. As escolhas que vêm da carta (cara ou coroa, uma cor, um modo) continuam só com o texto.

## [0.188.1] - 2026-11-16

### Corrigido

- **Fichas não piscam mais na mesa.** Desde a versão anterior, a imagem das fichas e dos terrenos básicos de arte cheia piscava a cada jogada, alternando entre a imagem e o esboço da carta, porque o nosso cache de imagens não conseguia buscá-las no Scryfall. Agora o cache as entrega, e, se uma imagem falhar nele, a mesa passa a buscá-la direto no Scryfall enquanto ela estiver aberta, sem piscar.

## [0.188.0] - 2026-11-15

### Mudou

- **Fichas e terrenos básicos carregam mais rápido.** As imagens das fichas, inclusive as que você escolhe no deck, e dos terrenos básicos de arte cheia agora vêm do nosso cache de imagens, como as das outras cartas: a primeira pessoa que vê uma ficha a guarda para todos, e o aparelho não a baixa de novo. Se o cache falhar, a imagem é buscada direto no Scryfall, como antes.

## [0.187.0] - 2026-11-15

### Mudou

- **Cartas e traduções abrem mais rápido.** Os textos das cartas e a versão em português delas ficam guardados no nosso servidor e são entregues a todos os jogadores, em vez de cada aparelho buscar tudo no Scryfall. Um deck, a mesa ou o deck do adversário abrem com as cartas já em português na primeira vez, e os decks prontos já ficam guardados desde o começo. Se o servidor não tiver uma carta, ela é buscada direto no Scryfall, como antes.

## [0.186.0] - 2026-11-15

### Novo

- **Sons próprios para mais momentos.** Descartar e moer ganham o som de carta caindo no cemitério, em vez do de comprar; embaralhar o grimório toca o embaralhar, que antes só soava no mulligan; anexar aura ou equipamento ganha um som de metal se encaixando, em vez do de terreno; moeda, dado e o sorteio de quem começa ganham dados rolando; e uma permanente que muda de dono entra de fininho do outro lado. Os sons novos existem nos oito pacotes.

### Mudou

- **Lembretes com som de lembrete.** A decisão parada, a votação esperando o seu voto e o aviso de que você está demorando tocam dois toques curtos, em vez do som de começo do seu turno, que agora só quer dizer "é a sua vez".
- **Alarme do relógio do torneio.** O fim do tempo da rodada toca um alarme próprio, no pacote de sons que você escolheu na mesa.

### Corrigido

- **Som dos marcadores que saem.** Tirar um marcador +1/+1 soava como ganhar e tirar um -1/-1 soava como sofrer; agora tirar soa ao contrário de pôr. E o planeswalker (ou a batalha) que leva dano toca só o golpe, sem o som de marcador logo depois.

## [0.185.0] - 2026-11-15

### Novo

- **Carta desenhada e imagem leve enquanto a carta carrega.** Enquanto a imagem de uma carta ainda está a caminho (primeira visita, internet lenta), a carta desenhada que aparece no lugar ficou parecida com uma carta de verdade: moldura preta, barra com nome e custo, janela da arte, barra de tipo, caixa de texto com as regras e P/R no canto. Se a imagem demora, a versão leve dela (bem menor, chega antes) entra no lugar; quando a imagem completa chega, ela substitui a leve sem aparecer pela metade. Vale na mesa, na mão, na pilha, nas escolhas, na carta ampliada e no construtor de decks. A imagem que já está no aparelho aparece direto, e a que não carrega de jeito nenhum deixa a carta desenhada no lugar.

## [0.184.0] - 2026-11-15

### Novo

- **Escolhas de várias cartas mais claras.** Nas janelas em que se escolhem várias opções, o contador fica num selo grande ao lado do Confirmar ("1 / 3"), que fica verde quando a quantidade já vale. O Confirmar não fica mais apagado: tocar nele com escolhas a menos deixa o selo vermelho e avisa quantas faltam ("Escolha mais 2 cartas."). E um botão Selecionar todas marca de uma vez todas as que cabem na escolha (as que estão à vista, até o máximo), virando Desmarcar todas para limpar a seleção.

## [0.183.0] - 2026-11-15

### Mudou

- **Selo do enjoo sem fundo.** As estrelinhas que giram no alto da criatura com enjoo de invocação perderam a pílula azul escura: agora ficam soltas sobre a carta, um pouco maiores, e se misturam à arte, clareando a imagem por onde passam.

## [0.182.0] - 2026-11-15

### Novo

- **Lembrar a ordem dos gatilhos.** A tela de ordenar gatilhos ganha a caixa "Lembrar esta ordem": marcada, os mesmos gatilhos que aparecerem juntos de novo vão para a pilha nessa ordem sem perguntar, até o fim da partida. Num deck de ganho de vida, o Companheiro de Bando de Ajani e o Arcanjo de Thune deixam de pedir a ordem a cada ponto de vida ganho.
- **Sempre sim e Sempre não nos gatilhos opcionais.** Quando um gatilho pergunta "você pode…" (como o da Assistente da Alma a cada criatura que entra), além do Sim e do Não aparecem Sempre sim e Sempre não, que respondem esta vez e as próximas, até o fim da partida, para todas as cartas com o mesmo gatilho. As respostas guardadas ficam em Opções da partida › Jogo, cada uma com o botão Perguntar de novo.
- **Itens iguais juntos na pilha.** Na pilha aberta, efeitos iguais seguidos (mesma carta, mesmo efeito e mesmos alvos) aparecem num cartão só, com ×N e as posições que ocupam ("1–3, 3 iguais"). No jogo cada um continua resolvendo separado, e um efeito que você pode escolher como alvo nunca entra no grupo.

### Mudou

- **Pilha cheia resolve mais rápido.** Quando a prioridade passa sozinha com algo na pilha, o jogo não espera mais quase meio segundo por jogador a cada item: uma cadeia de gatilhos de ganho de vida que levava perto de um segundo por gatilho agora resolve de uma vez, e a mesa mostra cada resolução no próprio ritmo, encurtando os passos quando a fila cresce.

### Corrigido

- **Imagens das cartas de volta.** Depois da troca para o servidor de imagens, as cartas apareciam sem imagem na mesa, e a busca de reserva no Scryfall também não acontecia. As imagens voltaram, e a mesa volta a buscar no Scryfall quando o nosso servidor não mostra uma carta.

## [0.181.1] - 2026-11-15

### Corrigido

- **Vigor aceito no deck.** O Vigor (a criatura verde 6/6 com Atropelar) era confundido com a Stamina, porque "Vigor" também é o nome dela em português, e o deck recusava a carta com um erro. Agora ele entra no deck normalmente.

## [0.181.0] - 2026-11-15

### Mudou

- **Imagens das cartas pelo servidor da mesa.** As imagens das cartas passam a vir do próprio servidor da Mesa de Duelo, que guarda cada carta na primeira vez que alguém a vê. Cartas já vistas por outros jogadores abrem mais rápido, e a mesa depende menos do Scryfall. Se o servidor não conseguir mostrar uma imagem, a mesa a busca direto no Scryfall, como antes. Quem já tem o jogo instalado baixa cada imagem uma vez a mais, agora pelo servidor.

## [0.180.0] - 2026-11-15

### Novo

- **Ver a jogada de novo pelo Histórico.** Cada linha do Histórico da partida que tem algo para mostrar ganha um botão ▶ (Ver de novo): a jogada se repete na mesa como da primeira vez, com a vida, o campo e a pilha daquele momento, e uma faixa no alto diz o que está se repetindo, com o botão Parar. O Histórico fecha enquanto ela passa e volta aberto no mesmo ponto ao terminar; a mesa então volta ao jogo de agora. Tocar no texto da linha continua ampliando a carta.

## [0.179.0] - 2026-11-15

### Mudou

- **Aviso de versão nova no centro da tela.** Quando sai uma versão nova, o aviso abre como uma janela no meio da tela, com a mesa embaçada atrás, em vez de uma faixa no canto que passava despercebida. "Atualizar agora" já vem selecionado; "Depois", Esc ou um toque fora fecham, e uma partida em andamento continua de onde parou.
- **Novidades não cortam mais um dia ao meio.** O painel Novidades e a página Novidades em imagens continuam mostrando 5 versões de cada vez, mas agora estendem a lista até a última versão do mesmo dia (ou da mesma versão, como 0.163.0 a 0.163.2): tudo o que saiu num dia aparece junto, e o botão "Mostrar versões anteriores" abre o dia anterior inteiro.

## [0.178.0] - 2026-11-15

### Novo

- **Laboratório de efeitos aberto a todos.** O menu **⋯** da tela inicial ganha **Efeitos**, no grupo Laboratório, que abre em `/efeitos` (dá para mandar o link): uma mesa de mentira onde você monta o campo e dispara cada animação (dano, combate, mágicas, fichas, moer, vidência, ultimate, golpe letal e o tour com todos em sequência), sem precisar de partida.

### Mudou

- **Destruir racha e parte a carta.** Rachaduras de luz correm pela carta destruída (por uma mágica ou morta pelo dano do combate) enquanto ela treme, e ela se parte em pedaços com a própria arte, que pulam e caem; a poeira segue até o cemitério.
- **Exilar abre um portal.** Um buraco negro com a borda de luz se abre deitado sobre a mesa, e a carta exilada gira, tomba e é sugada para dentro dele num redemoinho, até o portal se fechar num clarão.
- **Chegada ao campo mais discreta.** As estrelinhas do enjoo de invocação, quando a criatura chega tonta e quando o enjoo passa, ficaram menores, em menor número e mais transparentes, e a moldura dourada que marca a permanente que acabou de entrar virou um contorno fino que some logo.
- **Menu ⋯ mais curto e em grupos.** Os itens ficam em Partidas (salas, rever e torneios), Laboratório (montar uma mesa e efeitos), Aparência e Ajuda (enviar sugestão ou erro e Meus relatos), e os temas da mesa viram uma linha de amostras coloridas, com o atual marcado em dourado e o nome ao passar o dedo ou o mouse.

## [0.177.0] - 2026-11-15

### Novo

- **Contador de FPS e ping.** Em Opções › Aparência, **Mostrar FPS e ping** põe um selo pequeno no canto de cima à direita da mesa, com quantos quadros por segundo a mesa desenha e quanto a conexão com o servidor demora para responder (medido a cada 3 segundos). Cada número fica verde quando está bom, âmbar quando está razoável e vermelho quando está ruim, para saber na hora se a mesa ou a conexão está pesando. Vem desligado e fica guardado no aparelho.
- **Efeitos automáticos.** Em Opções › Aparência, **Efeitos** ganha **Automático**, que passa a ser o padrão. A mesa começa com os efeitos completos e, quando fica lenta (mais de 3 segundos abaixo de 30 quadros por segundo), alivia um degrau de cada vez: primeiro metade das faíscas, depois a mesa viva parada e a câmera sem aproximar, por fim os efeitos leves. Quando ela se firma (6 segundos acima de 50 quadros por segundo com efeitos na tela), os efeitos voltam, também um degrau por vez; se voltar e engasgar de novo, a mesa espera mais antes de tentar outra vez. Com mais de 40 permanentes na mesa, as faíscas já começam pela metade. O golpe letal e o ultimate nunca perdem faíscas, e num combate grande as faíscas se dividem entre todos os golpes, em vez de os primeiros levarem tudo. Nada interrompe o jogo: com **Mostrar FPS e ping** ligado, o selo mostra o degrau de agora (E0 a E3). Quem escolheu Completos ou Leves continua com eles, sem mudança.

### Mudou

- **A mesa não troca mais para efeitos leves de vez.** Antes, se os primeiros efeitos da partida fossem lentos, a mesa passava para os leves até o jogador mudar à mão, com um aviso. Agora quem estava nesses leves automáticos volta para o Automático, que alivia e devolve os efeitos sozinho, em silêncio.

## [0.176.0] - 2026-11-14

### Novo

- **Arrastar qualquer aviso que pede uma decisão.** A caixa de ação ganhou uma alça com pontinhos no alto: arraste-a para tirar o aviso de cima das cartas que você precisa tocar, seja para escolher um alvo, pagar um custo, bloquear, proliferar, decidir o mulligan ou quem começa. A barra que fica no lugar de uma escolha recolhida com "Ver a mesa" também se arrasta, pelo texto. Enquanto se move, o aviso fica um pouco transparente; ele nunca sai da tela (nem ao girar o celular), e dois cliques na alça o devolvem ao lugar de sempre. O lugar fica guardado neste aparelho: um para a caixa do canto, que vale para todas as decisões (o que você já tinha escolhido para o "Atacar quem?" continua valendo), um para a caixa do centro e um para a barra.
- **O aviso sai de cima da carta que você pode escolher.** No lugar de sempre, se a caixa de ação abrir em cima de uma carta ou de um retrato que pode ser escolhido, ela vai sozinha para o lado livre mais perto, quando há espaço. Se você arrastou a caixa para outro lugar, ela fica onde você deixou.

## [0.175.0] - 2026-11-14

### Novo

- **Relógio da rodada nos torneios.** Cada rodada tem um relógio de 50 minutos (o tempo muda em **Editar**, de 5 a 180 minutos). Depois de anunciar as mesas, o organizador toca em **Iniciar relógio** e pode pausar, continuar, tirar 1 minuto, somar 1 ou 5 minutos e recomeçar. Quem acompanha pelo link vê o mesmo relógio correndo no próprio celular. Nos últimos 5 minutos ele fica âmbar e, quando o tempo acaba, fica vermelho com "Tempo! Terminem o turno e joguem mais 5 turnos", e o aparelho do organizador toca um som e vibra.
- **Relógio em tela cheia para a TV da loja.** O botão **Tela cheia**, ao lado do relógio, mostra o nome do torneio, a rodada e o tempo bem grandes, para deixar numa TV ou num projetor. Funciona também pelo link público, sem a conta do organizador.
- **Rodada extra antes de encerrar o torneio.** Quando todas as rodadas planejadas já foram jogadas, o organizador vê **Rodada extra** ao lado de **Encerrar o torneio**: ela sorteia mais uma rodada na hora, no mesmo sistema suíço, sem precisar mudar o número de rodadas em **Editar**. A rodada aparece como "Rodada 4 · extra" nos títulos e na linha das rodadas, e desfazer o sorteio dela volta ao número de antes. Vale até o limite de 15 rodadas.

### Mudou

- **Pódio dos três primeiros nos torneios.** Acima da classificação, os três primeiros aparecem num pódio, com medalhas de ouro, prata e bronze, os pontos e as vitórias, derrotas e empates. Quando o torneio é encerrado, o primeiro lugar ganha a coroa.
- **Rodadas do torneio em linha.** No alto da página do torneio, uma linha mostra as rodadas: as fechadas com ✓, a atual com um anel que se completa conforme os placares são lançados ("4 de 5 resultados lançados na rodada 2") e as que ainda faltam.
- **Ícones e ilustrações na página de torneios.** Cada botão (copiar o link, editar, sortear, encerrar, inscrever, sair do torneio) e cada seção ganham um ícone, para achar tudo rápido no celular. A lista sem torneios, o torneio sem jogadores e a classificação antes da 1ª rodada mostram um desenho com o que fazer a seguir.

## [0.174.0] - 2026-11-14

### Novo

- **Mesa viva.** Com os efeitos completos, a mesa ganha luz e ar: o campo de quem joga o turno fica iluminado na cor das cartas dele, e a luz desliza para o outro lado quando o turno passa; alguns grãos de poeira sobem devagar, quase sem aparecer; no combate, a luz fecha e esquenta; e, com a sua vida baixa, as bordas da mesa escurecem e pulsam em vermelho. Some com os efeitos leves e com o "reduzir movimento" do aparelho. No laboratório de efeitos, os botões Passar o turno, Vida baixa e Vida cheia mostram cada momento.
- **Momentos grandes.** Com os efeitos completos, uma mágica de valor de mana 6 ou mais, o ultimate de um planeswalker e o golpe que derruba um jogador escurecem a mesa de leve em volta do que está acontecendo, e a câmera chega só um pouco mais perto. Uma criatura ou um planeswalker lendário entra no campo com um brilho dourado leve e raios fracos atrás dele, sem parar a mesa.
- **Mesa viva reagindo ao jogo.** Quando uma mágica resolve, um brilho leve na cor dela acende no meio da mesa; um golpe pesado faz a luz tremer; e, no combate, a poeira sobe mais depressa.
- **Luz na cor do deck.** A luz no campo de quem joga o turno toma a cor da arte do tapete dele; sem tapete, continua na cor da capa das cartas.
- **Mostrando a jogada.** Enquanto a sua decisão espera a mesa terminar de mostrar o que aconteceu, o botão diz de quem é a jogada ("Mostrando a jogada de Ana…"), em vez de parecer travado.

### Mudou

- **Nenhuma jogada some da mesa.** Quando muitas jogadas chegam juntas (um combate grande, uma sequência de gatilhos, o computador jogando rápido), a mesa mostra todas, com os passos um pouco mais curtos, em vez de pular para o fim. Só um computador repetindo a mesma jogada sem parar ainda faz a mesa pular.
- **A sua decisão espera as animações.** Quando chega a hora de você escolher (alvo, bloqueio, pagar, responder), a mesa termina de mostrar o que o oponente acabou de fazer antes de liberar os botões e a mão, para você nunca decidir sem ter visto a jogada.
- **Grimório, ninja e sorteio com mais vida.** Com os efeitos completos, embaralhar abre o grimório em duas metades e as cartas caem intercaladas na volta; na vidência, as cartas sobem em leque com o verso na cor da capa, as do topo brilhando em dourado; ao moer, as cartas voam com um rastro roxo e viram no ar quando a imagem já carregou; o shuriken do ninja gira com um rastro prateado e estoura ao chegar; e, no sorteio de quem começa, os dados rolam em perspectiva e o do vencedor ganha um anel de luz.
- **Setas novas.** As setas de ataque, de bloqueio, de alvo e da aura num jogador viram um feixe de luz contínuo, com um pulso correndo até o alvo, e perto da ponta um símbolo diz o que a seta é: espada no ataque, escudo no bloqueio, mira no alvo e estrela na aura. Quando várias setas chegam ao mesmo alvo, só uma leva o símbolo (a que vale, e não um ataque já bloqueado) e as outras terminam num losango aceso. No combate, o pulso corre três vezes e para. E quando uma mágica ou habilidade escolhe um alvo, com os efeitos completos, um traço de luz percorre a seta e estoura no alvo.

## [0.173.0] - 2026-11-14

### Novo

- **Torneios presenciais no sistema suíço.** Com a conta conectada, crie um torneio em **Torneios presenciais** (menu ⋯ da tela inicial) ou em **Meus torneios** (menu da conta), inscreva os jogadores pelo nome e sorteie as rodadas. A 1ª rodada é aleatória; nas seguintes, quem tem os mesmos pontos se enfrenta, sem revanche, e com número ímpar o bye (vitória por 2-0) vai para quem tem menos pontos e ainda não teve um. O número de rodadas é sugerido pela quantidade de jogadores (8 jogadores, 3 rodadas; 16, 4) e dá para mudar em **Editar**. Quem desiste sai do torneio sem sumir da classificação, e um sorteio sem resultados pode ser desfeito.
- **Placar de cada mesa e classificação com desempates.** O organizador lança o placar em jogos com um toque (2-0, 2-1, 1-1…) e pode corrigir depois. A classificação sai sozinha: vitória vale 3 pontos e empate 1, com os desempates do Magic (% de vitórias dos oponentes, % de jogos ganhos e % de jogos ganhos dos oponentes). Pelo **Copiar link**, os jogadores acompanham as mesas e a classificação pelo celular, sem precisar de conta, e a página se atualiza sozinha.
- **Inscrição de quem chega atrasado.** Depois do sorteio da 1ª rodada, ainda dá para inscrever jogadores até a 2ª ser sorteada: quem entra assim começa com uma derrota por 0-2 na 1ª rodada e é sorteado normalmente a partir da 2ª. Essa derrota não conta no desempate de ninguém.

## [0.172.0] - 2026-11-14

### Mudou

- **Sons mais leves no aplicativo instalado.** Os efeitos sonoros de todos os pacotes agora vêm num formato bem menor, com o mesmo volume e o mesmo corte: o aplicativo instalado baixa cerca de 2 MB a menos, e trocar de pacote de sons fica mais rápido.

## [0.171.0] - 2026-11-14

### Novo

- **Mana voando até a reserva.** Virar um terreno só para gerar mana, sem estar pagando nada, agora mostra a mana saindo dele e voando até a reserva, no retrato de quem a gerou (o seu ou o de um oponente), que dá um pulso quando ela chega. Com os efeitos completos, é o orbe de luz com rastro de grãos; com os leves, uma bolinha na cor da mana. Pagando um custo, a mana continua voando até o custo, como antes.

## [0.170.0] - 2026-11-14

### Mudou

- **Mesa parada mais leve.** As animações que ficam rodando enquanto ninguém joga (enjoo de invocação, proteção contra alvos, toque mortífero, ímpeto, vínculo com a vida, alvos possíveis, carta apontada, veneno perto do fim, relógio de espera e o botão de passar até o fim do turno) não fazem mais o navegador redesenhar a mesa a cada quadro: com o campo cheio e vinte criaturas enjoadas, a mesa parada usa cerca de um sétimo do processamento de antes, o que alivia celulares e computadores mais fracos. Junto, o ícone do enjoo gira inteiro, a imagem tonta treme em saltos, como uma imagem com falha de sinal, as runas da proteção acendem e apagam, e o botão de passar até o fim do turno solta um anel dourado, como um radar.
- **Voar e vínculo com a vida mais vivos.** A criatura que voa flutua devagar, subindo e descendo com os selos e o P/T juntos, enquanto a sombra fica na mesa e encolhe quando ela sobe, e riscos de vento passam por baixo dela. A que tem vínculo com a vida troca o halo verde pulsando, que era igual ao da resistência a magia, por um fio verde e grãos de vida subindo pelas bordas. Essas animações continuam do ponto em que estavam quando a mesa se atualiza, sem recomeçar a cada jogada.
- **Alvo possível com halo.** A carta e o retrato que podem ser alvo ganham um halo laranja que respira em volta, com a carta parada no lugar. Antes, a carta encolhia e quase sumia a cada pulso, o que atrapalhava ler o que ela era.
- **Compra que vira no ar.** Com os efeitos completos, a carta comprada, a mão inicial, a volta do mulligan e a carta buscada no grimório voam com perspectiva de verdade, de costas na cor da capa de quem comprou, com sombra na mesa e o brilho de borda na cor da capa (dourado na busca). A sua compra vira de lado no ar e chega à mão já de face para cima, assim que a imagem da carta estiver carregada; enquanto ela não carrega, a carta chega de costas e vira na mão, como antes.
- **Mana em orbes de luz.** Com os efeitos completos, cada terreno virado para pagar solta um orbe de luz na cor da mana, que sobe e voa em curva até o custo deixando um rastro de grãos, e estoura ao chegar.
- **Moeda que gira de verdade.** Com os efeitos completos, a moeda sobe girando no ar, com espessura e sombra na mesa, quica ao cair e mostra Cara (dourada) ou Coroa (prateada) com um brilho e faíscas em volta.
- **Dado que rola.** Com os efeitos completos, o dado entra rolando em perspectiva, trocando de número a cada volta, quica na mesa e para no resultado, com o tipo do dado (d6, d20) no canto.
- **Fim da partida com festa.** Com os efeitos completos, o retrato de quem vence solta raios dourados girando, uma onda de luz e confete colorido, e o de quem perde racha em estilhaços escuros, com fumaça e cinzas, antes da tela de resultado.
- **Dobra com rasgo no espaço.** Com os efeitos completos, a carta conjurada ou devolvida pela dobra abre um rasgo violeta e ciano que gira, puxa grãos de luz para dentro e se fecha num ponto.
- **Brilhos de chegada.** Com os efeitos completos, a criatura que volta do cemitério ganha um contorno roxo de luz com grãos subindo; o planeswalker que chega, um anel e grãos na cor dele; a ficha que surge, um contorno branco; a aura ou o equipamento que encaixa, um anel dourado com faíscas na criatura; e a carta que muda de controle, anel e contorno na cor de quem passou a controlá-la. A carta fica legível o tempo todo, em vez de a imagem dela clarear.
- **Vida e marcadores com faíscas.** Com os efeitos completos, ganhar vida solta grãos verdes subindo do total de vida, com um anel suave; marcadores +1/+1 soltam faíscas verdes para cima, e −1/−1, roxas caindo. A busca no grimório abre um anel dourado sobre o monte.

## [0.169.0] - 2026-11-13

### Novo

- **Criatura tonta com a imagem desalinhada.** Com os efeitos completos, a criatura com enjoo de invocação ganha uma aberração de cor na imagem: uma cópia avermelhada se afasta e volta no ritmo das estrelinhas do selo, abrindo franjas vermelha e azul, junto com o desfoque de sempre. Quando ela chega tonta, as estrelinhas giram em volta da carta e se recolhem no selo; quando o enjoo passa (no seu turno ou ao ganhar ímpeto), elas saem do selo e voam embora. Com muitas criaturas novas de uma vez, só algumas soltam estrelinhas. Com os efeitos leves fica só o selo e a carta apagada, como antes, e com "reduzir movimento" nada se mexe.

### Mudou

- **Novidades em imagens mais arrumadas.** Na página Novidades em imagens, os prints de cada item ficam em linhas da mesma altura que ocupam a largura toda, sem vãos ao lado das imagens estreitas nem buracos embaixo, e nenhum print é cortado. Um print bem largo, como uma faixa da mesa inteira, ganha a linha só para ele. No celular continua uma imagem por linha.

### Corrigido

- **Sem círculo antes de a carta chegar.** Com os efeitos completos, o anel de chegada aparecia parado no lugar para onde a carta ia (a pilha, o campo, o cemitério) antes de ela chegar lá. Agora ele só acende quando a carta chega, e os outros efeitos que começam um pouco depois também não aparecem antes da hora.
- **Faíscas paradas depois dos efeitos.** O risco do ataque e alguns rastros de cartas voando continuavam soltando faíscas paradas no ponto final depois de o efeito acabar. Agora elas somem junto com o efeito.

## [0.168.0] - 2026-11-13

### Mudou

- **Carta arrastada em perspectiva.** Ao arrastar uma carta da mão para conjurar, ela deita para trás conforme chega ao campo, como se fosse pousar, e acende em dourado quando soltar ali conjura; enquanto você move, ela também inclina para o lado em que vai, como se tivesse peso, e volta a ficar reta quando você para. Com "reduzir movimento" do sistema, ela continua reta.
- **Conjurar, comprar e descartar com efeitos.** Com os efeitos completos, a carta conjurada sai da mão num redemoinho de grãos na cor dela e chega à pilha com um anel na mesma cor; a carta comprada vem do grimório com um rastro de brilho e acende ao chegar à mão (dourado numa busca); a descartada deixa um rastro violeta até o cemitério, que acende ao recebê-la; e a carta reorganizada na mão assenta com mola e um anel dourado pequeno.
- **Batalha com mais impacto.** Com os efeitos completos, o atacante ganha um anel vermelho no chão no bote, o bloqueador ergue um escudo dourado, e o golpe de combate deixa riscos de velocidade até o ponto do choque.
- **Cartas voando com perspectiva.** Com os efeitos completos, a carta conjurada, resolvida, anulada, descartada ou saindo do campo voa inclinando para trás de verdade enquanto sobe, com uma sombra na mesa que se afasta e se espalha conforme ela ganha altura e um brilho de borda na cor dela. Nos estilos Arte e texto e Arena, a carta voa com a imagem completa e volta ao estilo escolhido ao pousar. A que sai do cemitério ou do exílio deixa um rastro de brilho na cor do monte. Os versos (compra, moer) continuam como antes.
- **Ritmo Normal no tempo cheio.** Com o ritmo das jogadas em Normal, as animações agora sempre têm o tempo cheio, também quando você tem a prioridade ou outra decisão esperando (antes, nesses momentos, tudo saía bem mais rápido). Os botões continuam liberados na hora; para acelerar, escolha Rápido em Opções → Jogo.

## [0.167.0] - 2026-11-13

### Novo

- **Efeitos completos ou leves.** Em Opções → Aparência, a opção Efeitos escolhe entre completos e leves. Leves mantém os efeitos mais simples de antes, para aparelhos mais fracos. Num aparelho que não dá conta dos completos, a mesa troca sozinha para leves e avisa uma vez; dá para voltar nas Opções.
- **Meus relatos.** As sugestões e os erros que você envia agora têm volta: o item **Meus relatos**, no menu ⋯ da tela inicial, mostra cada relato com o código, a data, o andamento (Recebido, Em análise, Resolvido ou Encerrado) e a resposta que escrevemos para você. Quem envia com a conta vê os relatos dela em qualquer aparelho; sem conta, ou com **Enviar sem meu nome**, eles aparecem no aparelho que enviou. Os relatos enviados antes desta versão e sem conta não aparecem na lista.
- **Aviso de resposta num relato.** Quando um relato seu ganha resposta, ou é resolvido ou encerrado, um ponto dourado aparece no botão ⋯ e em Meus relatos até você abrir a lista, e um aviso curto aparece uma vez na tela inicial ou em Meus decks, com **Ver** para ir direto à resposta. Durante a partida, nada interrompe.

### Mudou

- **Dano com mais impacto.** Com os efeitos completos, golpes e mágicas de dano explodem em faíscas na cor do dano (vermelho, roxo no veneno e nos marcadores −1/−1, laranja na lealdade, azul no dano prevenido), e o projétil deixa um rastro de brasas até o alvo.
- **Pouso, quebra e ultimate mais vivos.** Com os efeitos completos, a carta que chega ao campo levanta uma onda dourada com poeira, a que é destruída se parte em estilhaços que caem girando, e o ultimate de um planeswalker solta uma onda de luz na cor dele que atravessa a mesa.
- **Cartas saindo do campo com mais vida.** Com os efeitos completos, a carta exilada se desfaz em grãos de luz que sobem, e a que volta de um blink se forma no meio deles. A sacrificada solta brasas e fumaça escura e deixa um rastro de brasas até o cemitério, a destruída deixa um rastro de poeira, e a devolvida à mão, um rastro de brilho.
- **Ataque, habilidades e ninjas com mais impacto.** Com os efeitos completos, o atacante solta riscos de velocidade e poeira no bote. A habilidade ativada e o gatilho soltam grãos de luz em volta da carta (dourados e violeta) e um feixe de luz que estoura em faíscas no alvo. A fumaça do ninjutsu e do sneak ganha volume, e a carta que vira levanta um pouco de poeira.
- **Depois de enviar um relato.** A tela de enviado agora diz onde a resposta vai aparecer: em Meus relatos, no menu ⋯.

## [0.166.0] - 2026-11-13

### Novo

- **Prévia da mesa no Laboratório.** Ao lado do editor, um esboço da mesa montada mostra como a partida vai começar: o Jogador 2 em cima e você embaixo, com os terrenos numa fileira e as outras permanentes em outra, as viradas deitadas, os marcadores, o que está preso a cada carta, as mãos e as pilhas de grimório (com a carta do topo), cemitério e exílio. Ela muda a cada edição e fica à vista enquanto a página rola; Criar sala de teste fica logo embaixo dela. O editor mostra um jogador de cada vez, em abas, e clicar na metade de um jogador na prévia abre o editor dele. No celular, o botão Ver a mesa abre a prévia.

### Mudou

- **Laboratório mais simples de montar.** A tela de montar a mesa ficou bem mais curta e com menos botões. No alto, uma linha só: Cenários abre uma janela com os prontos e os seus salvos, com busca e, em cada um, Abrir ou Jogar agora; Salvar pede o nome numa janelinha; Copiar, Colar e Limpar a mesa ficam no ⋯. Cada jogador tem uma caixa só para pôr cartas, com a zona escolhida embaixo (Campo, Mão, Grimório, Cemitério ou Exílio), e as zonas vazias viram uma linha. Cartas iguais em sequência ficam juntas, como “4× Island”, com − e + para mudar a quantidade. Virada, marcadores e “presa a” ficam atrás de Ajustar, e o que estiver ligado aparece em selos ao lado do nome.

## [0.165.0] - 2026-11-13

### Novo

- **Decks em lista ou em grade com as colunas que você quiser.** Na escolha de deck da tela inicial e em Meus decks, dois botões ao lado dos filtros trocam a exibição: em **lista**, uma linha por deck, com a miniatura da arte, o comandante, as cartas, o preço, o bracket e os botões ao lado; em **grade**, o próprio botão da grade abre um menu para escolher de 2 a 5 colunas, com 4 de início. Em telas estreitas a grade usa menos colunas, para os decks não ficarem apertados. Cada tela lembra a sua escolha.

## [0.164.0] - 2026-11-13

### Mudou

- **Formato em cards ao importar uma lista.** Ao importar um deck novo, o primeiro passo mostra os formatos em cards, cada um com um ícone e uma linha sobre o que vale nele (a coroa do Commander, a sacola do Sacola 50, o infinito do Livre…), no lugar da caixa de seleção. Um toque no card já leva para o nome e a lista.

## [0.163.2] - 2026-11-13

### Mudou

- **Precons só no Commander Precon.** Com o Commander escolhido, a lista de decks prontos (na tela inicial, em Meus decks e para os computadores) não mostra mais os precons; eles ficam no formato Commander Precon. Em Meus decks, o filtro de formato ganhou a opção Commander Precon para encontrá-los.

## [0.163.1] - 2026-11-13

### Mudou

- **Sino no botão de Novidades.** O botão que abre as Novidades na tela inicial agora é um sino de notificações, no lugar do brilho; o ponto dourado continua avisando quando há versão nova que você ainda não viu.

## [0.163.0] - 2026-11-13

### Novo

- **Star Trek na mesa.** As cartas de Star Trek e Star Trek Commander (lançadas hoje) funcionam nas partidas: o servidor passou a usar a versão mais nova do motor de regras, que tem todas elas. Valem no Commander, no Standard e no Sacola 50, e as comuns também no Pauper. A mecânica nova **Beam me up** aparece como as outras formas de conjurar: a carta fica marcada no cemitério e, ao conjurá-la de lá, você devolve uma criatura sua para a mão. Os Borg **assimilam** cartas: elas entram no seu campo como criaturas artefato Borg com um marcador +1/+1.
- **Precons de Star Trek Commander.** Os quatro decks da caixa entram nos decks prontos, com o selo Precon: Frota da Federação (Jean-Luc Picard, Luminary), Fúria Klingon (Worf, Defiant Commander), Grupo de Desembarque (Commander Spock) e Nós Somos os Borg (The Borg Queen).
- **Cinco decks prontos de Star Trek.** Os cinco comandantes de Star Trek mais jogados no EDHREC viram decks prontos de Commander, com a lista média de cada um (trocando as poucas cartas que o computador ainda não sabe jogar por outras da mesma função): Coletivo da Rainha Borg, Cartas Marcadas de Q, Diplomacia de Picard, Lógica de Spock e Assimilação de Locutus.

## [0.162.0] - 2026-11-13

### Novo

- **Cinco decks prontos da Mystery Booster Commander.** Os cinco comandantes da coleção mais jogados no EDHREC viram decks prontos de Commander, com a lista média de cada um (trocando as poucas cartas que o computador ainda não sabe jogar por outras da mesma função): Biblioteca sem Fim (Whtz, the Bibliophile, com 254 cartas, porque ele não tem tamanho máximo e fica melhor com 200 ou mais), Caranguejos de Homer (Homer, the Hermit), Gosmas de Uugguu (Uugguu, the Omniplasm), Germes de Ekthi (Ekthi, Contaminator Priest) e Mágicas de Massimo (Massimo, the Magician). Eles aparecem na escolha de deck, para você e para o computador.
- **Comandantes com Rulebreaker.** Valko Indorian, Whtz, the Bibliophile, Seluma, Light of Aysen, The Everforger, Maular, the Next Evolution, Grizzlegom, Hurloon Hero, The Unluckiest Planeswalker e Tolabow, Loch Rascal podem comandar o seu deck seguindo a própria regra: o Valko aceita cartas Phyrexian e terrenos básicos de qualquer cor, a Seluma aceita Anjos, a Unluckiest Planeswalker aceita Auras, e assim por diante; o deck do Whtz não tem tamanho máximo (mas continua com pelo menos 100 cartas). A busca do editor também traz essas cartas, e a identidade de cor mostra o que o comandante libera. No Tolabow, você escolhe embaixo do nome dele a cor extra que as instantâneas e os feitiços do deck podem ter.

### Mudou

- **Cartas novas valem no Commander.** As cartas da Mystery Booster Commander Edition (como Valko Indorian, Whtz, the Bibliophile e Boss Uramon, Shadow's Reach) passam a ser aceitas nos decks de Commander, junto com as outras cartas liberadas no formato até 12 de novembro. No Oathbreaker elas continuam fora, como na lista oficial do formato.

## [0.161.1] - 2026-11-12

### Corrigido

- **Cartas em português e buscas sem falhar em decks grandes.** Ao abrir um deck com muitas cartas, a mesa pedia os nomes em português ao Scryfall rápido demais, ele recusava, e parte das cartas ficava em inglês (e às vezes a busca de cartas falhava logo em seguida). Agora os pedidos vão no ritmo que o Scryfall aceita.

## [0.161.0] - 2026-11-11

### Novo

- **Atacantes iguais num monte só.** Quando várias criaturas iguais (mesma carta, mesmo poder e resistência, mesmos marcadores) atacam o mesmo jogador ou planeswalker, elas ficam num monte com "×N", como no resto do campo, e uma seta só sai do monte até o alvo. Embaixo do monte, um selo vermelho mostra o dano somado que vem se ninguém bloquear (contando golpe duplo). Para bloquear, escolha o seu bloqueador e toque no monte: a criatura bloqueada sai do monte e aparece à parte, assim como as que atacam outro alvo ou ficam diferentes das outras.

### Mudou

- **Sem lupa nas cartas do campo.** As permanentes e a zona de comando não têm mais o botão de lupa por cima da carta: para ver os detalhes, use o botão direito do mouse, segure a carta no toque ou aperte "i" com a carta em foco. A mão, o exílio e as janelas continuam com a lupa. Na primeira partida num aparelho de toque, um aviso lembra: "Segure uma carta para ver os detalhes."

## [0.160.0] - 2026-11-11

### Novo

- **Apontar uma carta para a mesa.** Para mostrar aos outros jogadores de qual carta você está falando, abra a carta (botão direito do mouse, ou segurar a carta no toque) e toque em **Apontar**. Na mesa de todos, ela pulsa por alguns segundos com um anel na cor do seu verso e um balão "Ana apontou"; se ela estiver fora da tela, a mesa rola até ela. Vale para cartas que todos veem: no campo de qualquer jogador, na pilha, no cemitério, no exílio e na zona de comando. Se a carta não está à vista (no meio do cemitério, por exemplo), o monte pulsa e o balão diz qual carta é. Quem só assiste à partida vê os destaques, mas não aponta.

## [0.159.0] - 2026-11-11

### Novo

- **Motivo da eliminação.** Quando alguém perde, a mesa diz por quê: vida a 0, 21 de dano de comandante (e de qual comandante), 10 marcadores de veneno, comprar sem cartas no grimório, efeito de uma carta (Door to Nothingness), vitória de outro jogador por uma carta (Thassa's Oracle) ou desistência. Aparece num aviso na hora ("Bruno foi eliminado: a vida chegou a 0."), na faixa "Você foi eliminado", no selo **Eliminado** do retrato (ao passar o mouse) e no balão da vida, e numa linha própria na tela de Derrota. O balão da vida também deixou de ser cortado na coluna estreita de quem saiu da partida.

## [0.158.0] - 2026-11-11

### Mudou

- **Arte nova em cinco cartas da mesa.** Anel Solar, Torre de Comando, Sinete Arcano, Botas Pé-ligeiro e Grevas Faiscantes trocaram de arte: agora cada uma tem a moldura normal da carta, com uma ilustração nova (o anel dourado no céu estrelado, a torre sob a aurora, o sinete na mão, as botas em chamas e as grevas com raios). Vale em todas as telas, com **Cartas da mesa** ligada; quem escolheu outra impressão no deck continua vendo a escolhida.

## [0.157.1] - 2026-11-11

### Corrigido

- **A partida não trava mais com Convocar ou Delve na mão.** Desde a 0.157.0, ter na mão uma carta com Convocar, Delve, Improvisar ou Assist (Stoke the Flames, Treasure Cruise) podia parar a partida no começo da sua vez, e com ela as outras mesas do servidor. Agora essas cartas mostram o custo impresso no selo da mão, já que o quanto elas custam depende do que você escolher ao pagar.
- **Tripular só confirma com o poder necessário.** Ao tripular um veículo (Shorikai, Genesis Engine, com Tripular 8), o OK ficava ligado com qualquer poder escolhido e, abaixo do necessário, só desistia em silêncio, deixando as criaturas desviradas. Agora o OK fica apagado até as criaturas escolhidas somarem o poder do Tripular, e o Cancelar continua para desistir. A contagem aparece em português ("Tripulando: 5 / 8") e conta o Piloto da Shorikai como 3. Vale também para Selar.

## [0.157.0] - 2026-11-11

### Novo

- **Custo de agora no topo das cartas da mão.** Quando alguma coisa muda o custo de uma carta da mão, o selo de mana em cima dela mostra quanto ela custa agora, não o impresso: com borda verde quando ficou mais barata (Goblin Electromancer, afinidade, Baral) e vermelha quando ficou mais cara (Thalia, Esfera da Resistência). Cartas com X no custo continuam mostrando o impresso.

## [0.156.3] - 2026-11-10

### Corrigido

- **Arte das cartas com nome alternativo na partida.** Vibranium Dynamo, Panther Idol e outras impressões com outro nome na carta apareciam sem imagem, sem texto e sem tradução durante a partida. Agora a mesa as reconhece pelo nome original e mostra a arte da impressão escolhida no deck.

## [0.156.2] - 2026-11-10

### Corrigido

- **Cartas com nome alternativo aceitas no Commander e no Oathbreaker.** Impressões que trazem outro nome na carta, como Vibranium Dynamo (Thran Dynamo) e Panther Idol (Mind's Eye), da coleção Marvel, eram recusadas com "Esta carta não é permitida em Commander". Agora valem como a carta original, em qualquer coleção com nome alternativo.

## [0.156.1] - 2026-11-10

### Corrigido

- **Fossil Find devolve só do seu cemitério.** A carta sorteada podia sair do cemitério do oponente e ir para a mão dele. Agora ela sai sempre do cemitério de quem conjurou, e o oponente vê qual carta voltou, como em Make a Wish.
- **Reordenar o cemitério diz qual carta fica no fundo.** Na janela de reordenar o cemitério (Fossil Find), a dica dizia que a primeira carta tocada ficava em cima, mas ela vai para o fundo. A dica agora diz "a primeira fica embaixo", e vale também para cartas colocadas no fundo do grimório.

## [0.156.0] - 2026-11-10

### Novo

- **Opção para desligar as cartas da mesa, e terrenos básicos com a série Nyx.** O interruptor **Cartas da mesa** (ligado no começo), no menu **⋯** da tela inicial e em **Opções › Aparência** na partida, mostra ou esconde os terrenos e as staples com arte feita para a mesa. Desligado, cada uma volta à imagem padrão: os terrenos básicos passam a usar a série Nyx de arte cheia de Sam Burley, de Theros Beyond Death, com o símbolo da cor desenhado no céu estrelado, e as staples, a imagem normal da carta. Vale na hora e em todas as telas; quem escolheu outra impressão no deck continua vendo a escolhida. Logo abaixo, **Ver a série** abre a galeria com todas as cartas da mesa, e tocar numa delas abre a carta grande.

## [0.155.1] - 2026-11-09

### Corrigido

- **Caged Sun conta a mana extra para conjurar e no Automático.** Com Caged Sun no campo, cada terreno que gera mana da cor escolhida dá uma mana a mais dessa cor, e a mesa agora conta isso antes de pagar: cartas que só dá para pagar com essa mana extra aparecem disponíveis para conjurar, e o botão **Pagar automaticamente** fica aceso para pagar. Antes, só dava para pagar virando os terrenos um a um.

## [0.155.0] - 2026-11-09

### Novo

- **Aviso de quando a carta volta do exílio.** Cartas exiladas que voltam numa etapa marcada, como as da Necropotência, dizem quando voltam: na janela do Exílio elas ganham a etiqueta "Volta na etapa final", e o inspetor da carta e o da Necropotência contam para onde e quando ("As 2 cartas exiladas voltam para a sua mão na sua próxima etapa final"). As cartas que a Necropotência exila também passam a aparecer por baixo dela no campo. Pela regra da carta, pagar vida durante a etapa final, sua ou do oponente, só traz as cartas no fim do seu próximo turno.

### Corrigido

- **K'rrik deixa pagar {B} com vida.** Com K'rrik, Son of Yawgmoth no campo, cada {B} de um custo pode ser pago com 2 de vida, como a carta diz: o botão "Pagar 2 de vida" e o toque no seu retrato aparecem também em custos sem mana phyrexiana, e cartas que só dá para pagar assim ficam disponíveis para conjurar.

## [0.154.0] - 2026-11-09

### Novo

- **O computador joga com os seus decks.** Na escolha do deck do computador (e dos computadores no Commander), a lista ganha o grupo **Meus decks**, com os seus decks que valem no formato. Dá para escolher até um deck com cartas que o computador não sabe usar: ele não trava por isso, só não joga essas cartas, que ficam paradas na mão dele, e a mesa avisa no começo da partida quais são. "Aleatório" continua sorteando só entre os decks prontos.

### Mudou

- **Revelar o topo do grimório e escolher numa janela só.** Com Grisly Salvage, Satyr Wayfinder e outras cartas que revelam as cartas do topo do grimório para escolher, quem joga não vê mais uma janela com as cartas reveladas e outra para escolher: abre só a escolha, com todas as reveladas, e as que não servem aparecem apagadas. Quem assiste também deixa de ver duas janelas (as reveladas e depois a escolhida): abre uma só, que não segura o jogo, mostra as cartas enquanto o outro jogador escolhe e, quando ele termina, marca a escolhida em destaque. Um OK fecha.
- **Revelar a mão e escolher numa janela só.** Com Thoughtseize, Duress, Inquisition of Kozilek e outras cartas em que o oponente revela a mão e você escolhe, a mesa não mostra mais uma janela com a mão revelada e outra para escolher: abre uma só, com a mão inteira. As cartas que não podem ser escolhidas (como os terrenos, no Thoughtseize) aparecem apagadas, e dá para tocar nelas para ver de perto. Se nenhuma carta puder ser escolhida, a mão revelada continua aparecendo sozinha.
- **Mulligan mais simples.** Ao pedir mulligan, você vê as 7 cartas novas e decide na hora: **Mulligan** de novo ou **Manter 6** (o botão já diz com quantas fica, e a mesa avisa quantas vão para o fundo do grimório). Só ao manter você toca nas cartas que vão para o fundo e confirma em **Devolver 1 carta**. Antes, a mesa pedia as cartas para devolver primeiro e depois perguntava de novo se você queria manter. O antigo "Automático" virou **Escolher por mim**, e some quando a escolha está completa.
- **Aviso único e discreto das cartas que o computador não joga.** Ao começar uma partida contra o computador com um deck que tem cartas que ele não sabe usar, a mesa não abre mais uma janela de cartas para cada oponente: aparece um aviso só, no alto da mesa, dizendo quantas cartas ficam paradas na mão dele, que some sozinho. Em **Ver detalhes**, ele mostra os nomes das cartas por oponente (tocar num nome abre a carta) e fica até você fechar.

## [0.153.0] - 2026-11-08

### Novo

- **Botão do histórico no topo da mesa.** Ao lado do relógio da partida, um botão com um relógio e uma seta abre o histórico da partida direto, sem passar pelo menu. Tocar de novo fecha.

## [0.152.0] - 2026-11-08

### Novo

- **Ninjutsu e sneak com fumaça e shuriken.** Quando alguém usa ninjutsu ou sneak, o atacante que volta para a mão some numa nuvem de fumaça, que fica no lugar dele enquanto a habilidade (ou a mágica, no sneak) está na pilha. Quando ela resolve, um shuriken gira da mão de quem usou até a fumaça, que estoura, e o ninja aparece nela, já virado e atacando. Todo mundo na mesa vê a mesma troca. O Registro diz qual atacante voltou para a mão e no lugar de quem o ninja entrou, e o sneak ganhou nome e explicação no menu de como conjurar.

### Mudou

- **Intimidar, sombra e outras evasões com o escudo vazado.** Criaturas com intimidar, sombra, medo, travessia, sorrateiro ou equitação também mostram o escudo vazado na borda esquerda, como a Delney: só algumas criaturas podem bloqueá-las. Voar continua com a asa, e proteção, com o selo dela.

## [0.151.0] - 2026-11-08

### Novo

- **Ícone de criatura que não pode ser bloqueada.** Uma criatura que não pode ser bloqueada mostra um pequeno escudo dourado com uma exclamação na borda esquerda, junto dos ícones de voar e atropelar. Vale tanto para quem já nasce assim (Slither Blade) quanto para quem ganha isso de outra carta (Tetsuko Umezawa) ou de um efeito até o fim do turno (Splinter, Radical Rat). Quando só algumas criaturas não podem bloqueá-la, como com a Delney (criaturas de poder 3 ou mais) ou "exceto por criaturas com voar", o escudo aparece vazado, só com o contorno. Voar, medo, intimidar e travessia não ganham o escudo: a palavra-chave já diz quem pode bloquear.

## [0.150.0] - 2026-11-08

### Mudou

- **Anel Solar, Torre de Comando e Sinete Arcano com arte em estilo anime.** As três cartas que mais aparecem nos decks prontos ganharam a carta inteira numa série própria da mesa, em estilo anime e em português, com o texto oficial. Vale em todas as telas; quem escolheu outra impressão no deck continua vendo a escolhida.

## [0.149.0] - 2026-11-08

### Mudou

- **Terrenos básicos com arte própria.** Planície, Ilha, Pântano, Montanha e Floresta ganharam uma série própria da mesa, com o símbolo da cor brilhando sobre a paisagem e a arte ocupando a carta inteira, no lugar das artes de Dominaria United. Vale em todas as telas: mesa, mão, deck e biblioteca. Quem escolheu outra impressão para um terreno no deck continua vendo a escolhida.

## [0.148.0] - 2026-11-08

### Novo

- **Dados para decidir quem começa.** No primeiro jogo de cada partida, cada jogador rola um d6 no centro da mesa, todos ao mesmo tempo e o computador também, com o nome embaixo de cada dado. Quem tira o maior número fica em destaque e escolhe quem joga o primeiro turno, na tela Quem começa?. Se o maior número empatar, só os empatados rolam de novo, até sobrar um. Quem assiste vê os mesmos dados, e as rolagens ficam no Registro, em Início da partida. Na melhor de três, do segundo jogo em diante continua escolhendo quem perdeu o jogo anterior, sem dado.

### Mudou

- **Política de privacidade: contagem de visitas.** Para saber quantos visitantes conseguem começar a jogar, o jogo passa a avisar o próprio servidor quando alguém toca em Jogar na página de apresentação, escolhe um deck ou começa uma partida, uma vez por aba. O servidor só soma um no número da semana: nada de nome, deck, IP, cookies ou ferramentas de outras empresas. A política de privacidade explica isso.

### Corrigido

- **Ordem dos efeitos que mudam os marcadores.** Com dois efeitos que mudam quantos marcadores uma criatura recebe (Corpsejack Menace e Hardened Scales, por exemplo), a mesa abria uma janela "Escolha 0." sem opções, uma vez para cada criatura. Agora a pergunta é "Qual efeito aplicar primeiro?", com a carta e o texto de cada efeito, e a opção "Usar a mesma escolha no resto deste efeito" (já marcada): quando o Leonardo, the Balance põe marcadores em todas as suas criaturas, você escolhe uma vez e vale para todas.

## [0.147.0] - 2026-11-07

### Novo

- **Votar para pular a vez de quem está demorando.** Numa sala, quando a mesa espera a decisão de alguém há mais de 2 minutos, os outros jogadores veem a faixa "Ana está demorando." com o botão Votar para pular a vez. Aprovada pela maioria de quem está online, a mesa passa a vez no lugar dessa pessoa até o fim daquele turno, sem jogar nada; se ela decidir antes, a votação acaba. Quem está demorando vê a votação e o aviso de que a mesa está passando a sua vez. Contra o computador, nada muda.

### Mudou

- **Alerta de demora mais cedo.** O relógio de espera aparece com 1 minuto (antes, 2), o aviso para quem está demorando chega com 1 minuto e meio (antes, 3), com som, e o selo Demorando… aparece para todos com 2 minutos (antes, 5), quando o som toca de novo e o aviso lembra que a mesa pode votar para pular a vez.

## [0.146.0] - 2026-11-07

### Novo

- **Ver se o oponente já trocou as cartas.** No painel Prepare o próximo jogo de uma melhor de três, uma linha diz se o oponente ainda está trocando cartas ou já confirmou o deck, e muda na hora em que ele confirma.
- **Voltar a editar as trocas do sideboard.** Depois de confirmar as trocas, o botão Voltar a editar destrava o deck enquanto o próximo jogo não começa, para mudar de ideia sem esperar.
- **Desistir da série sem sair da sala.** No painel Prepare o próximo jogo, Desistir da série encerra a melhor de três ali mesmo: quem desiste vê a Derrota, o oponente vê a Vitória com o placar, e os dois continuam na sala para pedir revanche.
- **Conceder e continuar na mesa.** No menu da partida, Conceder pergunta se você quer continuar na mesa ou sair. Continuando, na melhor de três você segue para a troca de cartas do próximo jogo; numa partida só, vai para o resultado, com Jogar de novo ou Pedir revanche; no Commander com vários jogadores, continua assistindo. Conceder e sair volta ao início, como o antigo Desistir e voltar ao início.

### Mudou

- **Ícones no menu da partida.** Cada opção do menu ganhou um ícone ao lado do nome: lista no Registro, alerta nos Erros da partida, balão no Enviar sugestão ou erro, engrenagem nas Opções, casa no Sair da partida, e o Conceder vem em vermelho, com uma bandeira.
- **Sem Sair da partida entre os jogos.** O painel Prepare o próximo jogo não tem mais Sair da partida: para encerrar ali, use Desistir da série, e a tela de resultado leva ao início. Sair no meio de um jogo fica no Conceder do menu.
- **Vitória quando o oponente sai da sala.** Se o oponente sai de uma partida em sala antes do fim, a tela de resultado mostra Vitória, com quem desistiu e o placar, em vez de Partida encerrada.

## [0.145.0] - 2026-11-06

### Novo

- **Cartas em aventura e previstas no exílio do Laboratório.** No editor do Laboratório, cada carta posta no exílio tem a escolha Só exilada, Em aventura ou Prevista, para a mesa já começar com cartas que dá para jogar do exílio, como uma criatura de aventura ou uma carta de Prever.
- **Cenário pronto de Recompra no Laboratório.** Em Laboratório › Cenários prontos, uma mesa para conferir a Recompra (buyback): conjurada pagando a recompra, a mágica volta para a mão; sem pagar, vai para o cemitério.

### Mudou

- **Cartas do cemitério e do grimório em prateleiras próprias.** As cartas que dá para jogar do cemitério (Flashback, Recapitular, Escavar e afins) e a do topo do grimório (Future Sight e afins) não entram mais na ponta da mão: ficam nas prateleiras Cemitério e Grimório, no canto, ao lado da do exílio, com o mesmo jeito de jogar (toque ou arraste para o campo). A carta do cemitério ou do grimório de outro jogador leva o nome dele.

## [0.144.0] - 2026-11-06

### Novo

- **Botão Pronto na sala de espera.** Numa sala com outros jogadores, a partida não começa mais sozinha quando a mesa enche: cada um escolhe o deck e toca em **Pronto**, e ela começa quando o último ficar pronto. O lugar de cada jogador mostra quem já está pronto, tocar de novo desfaz, e trocar de deck também desfaz. Quem criou a sala só pode completar com computadores depois que todos na sala tocarem em Pronto; tocar em completar já conta como o Pronto dele.
- **Promover a comandante.** No editor de um deck de Commander, cada criatura lendária do deck ganha uma coroa no fim da linha. Tocar nela leva a carta para a zona de comando; se o deck já tinha comandante, ele volta para o deck, e o total de cartas não muda.

### Corrigido

- **Sugestão de comandante ao importar.** Ao importar uma lista de 100 cartas sem comandante que começa por uma criatura lendária, a revisão volta a perguntar se você quer usá-la como comandante.

## [0.143.0] - 2026-11-06

### Mudou

- **Ícones novos para as habilidades.** Os selos das habilidades na carta ganharam desenhos novos: Voar é uma asa de penas; Ameaçar, uma máscara de chifres com olhos bravos; Toque mortífero, uma caveira de cara fechada; Atropelar, uma garra de três dedos; Iniciativa, uma espada com o risco do golpe; Golpe duplo, duas espadas com o mesmo risco; Resistência à magia, um triângulo dentro de um anel; e Proteção contra alvos, um anel com três círculos entrelaçados. A asa, a caveira e a garra mudaram também nos selos da borda da carta. Alcance e Ímpeto continuam como estavam.

## [0.142.3] - 2026-11-06

### Corrigido

- **Selo de exílio só com as cartas que têm a ver com a permanente.** Uma permanente que exila cemitérios ou o topo do grimório sem voltar a falar dessas cartas, como o Ashiok, Dream Render, ganhava o selo de exílio e a lista "Exilando" com o cemitério inteiro, que não tem mais nada a ver com ela. Agora o selo fica só para o que importa: o que ela tirou do campo ou da mão (Oblivion Ring, Journey to Nowhere), o que ela guardou (Hideaway, imprint) e as cartas de que o texto dela volta a falar, como as "exiladas com" o Ashiok, Nightmare Weaver.
- **Selo de exílio também para o que as auras e os equipamentos exilam.** Uma aura presa à sua criatura que exila uma permanente do oponente, como o Sheltered by Ghosts, não mostrava nada no campo: a carta exilada só aparecia abrindo a aura. Agora a criatura ganha o selo de exílio no alto, com a carta saindo por baixo dela e "exilada por Sheltered by Ghosts", e o inspetor da criatura diz o que a aura presa a ela está exilando.

## [0.142.2] - 2026-11-06

### Mudou

- **Escolha o formato ao importar um deck.** Importar deck agora começa só com o formato, em "Escolha o formato", em vez de vir preenchido com o filtro de Meus decks. O nome do deck e o campo da lista (ou do link) aparecem depois de escolher, com o botão Continuar (antes, "Revisar importação"), que leva à revisão da lista. Assim o deck não entra sem querer no formato errado.

## [0.142.1] - 2026-11-06

### Corrigido

- **Série escolhida também na pilha.** Uma carta com a série escolhida no deck aparecia com a arte padrão ao ir para a pilha, e também nas janelas de escolha, nas votações e na carta que voa ao ser conjurada. Agora ela mostra a arte da série escolhida em todo lugar, para todos os jogadores.

## [0.142.0] - 2026-11-06

### Novo

- **Maldições mostram quem elas encantam.** As auras que encantam um jogador, como as maldições e a Paradox Haze, ganham um selo embaixo com o nome de quem elas encantam ("você", quando é você). Passe o mouse sobre a aura e uma seta lilás vai dela até o retrato do jogador, com "Encantado por" e o nome da carta; passe o mouse no retrato de um jogador e aparecem as setas de todas as auras que o encantam. Assim não há dúvida mesmo quando dois jogadores têm o mesmo nome. Há um cenário pronto no Laboratório para conferir.

## [0.141.6] - 2026-11-06

### Corrigido

- **Minhas partidas, Rever partida, Salas e Privacidade em branco.** Sem internet, ou logo depois de sair uma versão nova da mesa, essas páginas podiam abrir em branco no navegador que já conhecia a mesa e no aplicativo instalado. Agora elas ficam guardadas inteiras com o aplicativo.
- **Toque no aviso "Seu turno" no celular.** Tocar no aviso não levava a lugar nenhum; agora volta para a mesa (ou a abre). E o aviso sai da bandeja quando você volta para a mesa.

## [0.141.5] - 2026-11-06

### Corrigido

- **Rever partida abria a tela inicial.** Em Minhas partidas, o botão Rever de uma partida gravada levava à tela inicial no navegador que já tinha aberto a mesa antes (e no aplicativo instalado). Agora ele abre a partida para rever, também sem internet.

## [0.141.4] - 2026-11-06

### Corrigido

- **Versões novas chegando ao aplicativo instalado.** Desde a página de apresentação, o navegador deixava de preparar as versões novas da mesa para o aplicativo instalado e para o uso sem internet, com um erro no console. Agora elas voltam a chegar normalmente, e a apresentação abre sempre direto do servidor.

## [0.141.3] - 2026-11-06

### Mudou

- **Partida de verdade na abertura da apresentação.** A imagem do alto da página /sobre agora mostra uma partida no meio do jogo: dos dois lados, criaturas, terrenos, artefatos, encantamentos e um planeswalker, uma espada equipada, marcadores, criaturas viradas, a arte de cada deck nos retratos e uma mão de seis cartas prontas para jogar.

## [0.141.2] - 2026-11-06

### Mudou

- **Por que jogar na Mesa de Duelo.** Logo depois da abertura, a página /sobre ganhou seis motivos para jogar aqui: sem instalar e sem coleção, testar o seu deck contra bots em um minuto, as regras resolvidas pela mesa, jogar com o grupo de qualquer lugar, precons para quem está começando e o Laboratório para quem quer ir fundo. Os quatro quadros do fim da página entraram nesses motivos.
- **Apresentação mais direta.** A página /sobre ganhou um menu no alto, preso ao rolar, com atalhos para Recursos, Formatos, Como jogar e Dúvidas e o botão Jogar grátis. A abertura agora diz logo o principal ("Jogue Magic online, grátis e sem instalar nada"), com o botão Começar a jogar grátis, um Como funciona e a faixa 100% grátis, 2 a 4 jogadores e sem download. Chegaram também os três passos para começar, os formatos em etiquetas, perguntas frequentes (é grátis? dá para jogar com amigos ou contra o computador? preciso instalar? posso usar o meu deck?) e uma chamada final para jogar. A página também abre mais rápido e não pula enquanto carrega.
- **Jogue em qualquer tela.** A página /sobre ganhou uma seção com a mesa em quatro aparelhos ao mesmo tempo: o Commander com quatro jogadores no monitor do computador, uma partida no notebook, a tela inicial no tablet e a partida no celular deitado, com uma linha sobre cada um.

## [0.141.1] - 2026-11-06

### Mudou

- **Mais recursos na página de apresentação.** A página /sobre agora mostra também o editor de decks, o Laboratório, as partidas para assistir ao vivo e as gravadas para rever, os temas da mesa, o Desfazer e os votos, cada um com um print da mesa e o que dá para fazer.

## [0.141.0] - 2026-11-06

### Novo

- **Página de apresentação.** A Mesa de Duelo ganhou uma página que conta, para quem ainda não conhece, o que dá para fazer nela: jogar Magic no navegador, Commander com até quatro jogadores, decks prontos e precons oficiais, contra o computador ou com amigos, com prints da mesa e o botão Jogar agora. Ela fica em /sobre e tem link no rodapé da tela inicial; o link dela mostra uma prévia caprichada no WhatsApp e nas redes.

### Mudou

- **Mão fixa para quem começa.** Sem nenhuma escolha guardada, a mão agora começa fixa em todo aparelho, com as cartas inteiras à vista embaixo da mesa. A mão automática (recolhida, subindo ao passar o mouse) continua no ícone da mão, ao lado do relógio do turno; quem já tinha escolhido um jeito continua com o dele.
- **Commander Precon dentro de Outros.** A escolha do formato agora tem só Commander e Outros na primeira linha. O Precon passou para Outros, ao lado do Oathbreaker, com o nome Commander Precon, que aparece também no resumo da partida, nas salas, em Minhas partidas e nos avisos. Quem estava com o Precon escolhido abre a tela com Outros aberto e ele marcado.

## [0.140.0] - 2026-11-06

### Novo

- **Rever as minhas partidas.** As últimas 10 partidas que você jogou neste aparelho ficam guardadas, com ou sem conta, e dá para rever cada uma na própria mesa: tocar e pausar, avançar e voltar lance a lance, arrastar pela linha do tempo, pular para um turno e acelerar até 8×. Aparece só o que você viu na hora, com a mão do oponente virada para baixo. A lista fica em Minhas partidas, em "Gravadas neste aparelho" (também pelo menu ⋯, em Rever partidas), com Rever e Apagar; as partidas da conta guardadas aqui ganham o botão Rever na própria linha.
- **Estilo do computador.** Ao jogar contra o computador, escolha como ele joga: Equilibrado (o de sempre), Cauteloso, Agressivo ou Experimental, com uma linha explicando cada um. A escolha fica guardada (e acompanha a conta), aparece ao lado do nome do computador na mesa, quando não é o Equilibrado, e em Minhas partidas ("Computador agressivo").
- **Cores de mana no deck.** As estatísticas do deck mostram, para cada cor, quantos símbolos dela há nos custos e quantas fontes a geram (terrenos, terrenos de busca e cartas baratas que geram mana, como Llanowar Elves e Arcane Signet), lado a lado, com um aviso quando uma cor tem muitos símbolos e poucas fontes.
- **Terrenos na mão inicial.** Na hora de manter ou fazer mulligan, uma linha discreta conta a mão: "3 terrenos · 4 mágicas". As cartas de dupla face com um terreno atrás contam como terreno. Sem conselho: a mesa conta, você decide.

### Mudou

- **Para a etapa final.** Na principal 2, o botão de destaque agora diz "Para a etapa final" em vez de "Para o fim do turno", que se confundia com o "Fim de turno" logo acima. O destaque para na etapa final do seu turno; o "Fim de turno" passa direto para o próximo.

## [0.139.1] - 2026-11-06

### Corrigido

- **Resistência à magia nos planeswalkers.** As habilidades que protegem a permanente (Resistência à magia, Manto, Salvaguarda, Indestrutível e Proteção) só ganhavam selo nas criaturas. Agora o selo aparece também nos planeswalkers e nas outras permanentes, como um Sol Ring indestrutível pela Darksteel Forge. Voar, Atropelar e as outras de combate continuam só nas criaturas, onde fazem diferença.

## [0.139.0] - 2026-11-05

### Mudou

- **Bracket abaixo do indicado.** No editor do deck de Commander, dá para escolher qualquer bracket, também abaixo do que as cartas indicam: o indicado aparece marcado na lista, com o porquê logo abaixo, e um aviso lembra quando o escolhido está abaixo dele. A escolha fica como você deixou, mesmo depois de acrescentar cartas, e é esse bracket que a mesa mostra e usa. O bracket que vem com um deck importado por link também fica como veio.

## [0.138.0] - 2026-11-05

### Novo

- **Escolha a série das fichas do seu deck.** O editor do deck ganhou a aba Fichas, ao lado de Principal e Sideboard, com as fichas que as cartas do deck criam (Coelho, Tesouro, Comida…) e de qual carta cada uma vem. Em "Trocar série" abre a ficha em todas as séries, lado a lado, para escolher a arte; na partida, as fichas que você cria aparecem nessa série, para você e para quem joga contra você. Em "Automática", a ficha segue a série da carta que a criou, como antes. A visualização do deck também mostra as fichas, com a série escolhida de cada uma.

## [0.137.0] - 2026-11-05

### Mudou

- **Ícones novos para habilidades e marcadores.** Ícones que se repetiam ou se confundiam ganharam desenhos próprios. Voar agora é um par de asas; Ímpeto, uma bota com rastro de velocidade (o raio ficou só para a energia do jogador); Atropelar, uma pegada de três dedos (as asas e a pegada mudaram também nos selos da borda da carta); e Salvaguarda, um campo de força hexagonal, separado dos escudos de Resistência a magia e Proteção. Entre os marcadores, o de atordoamento virou uma espiral, que não se confunde mais com a estrela da experiência, e o de carga virou uma bateria.

## [0.136.0] - 2026-11-05

### Mudou

- **Cartas na mão no ícone da mão.** A quantidade de cartas na sua mão saiu do selo junto do seu retrato e foi para o ícone de mão ao lado do relógio do turno. No computador, o ícone continua ligando e desligando a mão automática (aceso quando ligada) e, com a mão oculta, é ele que brilha quando chega carta nova; a seta acima da mão ficou só para mostrar e esconder. No celular, onde não há mão automática, o ícone aparece só com a quantidade.

## [0.135.0] - 2026-11-05

### Mudou

- **Selo de exílio no alto da permanente.** A carta exilada por um Journey to Nowhere (Jornada a Lugar Nenhum), um Oblivion Ring ou afins continua atrás de quem a exilou, saindo pela borda de baixo, mas sem a etiqueta com o nome, que cobria a própria carta. No lugar, a permanente ganha no alto um selo com o ícone de exílio e quantas cartas ela exilou, como o selo das cartas presas a ela. Tocar no selo abre os detalhes da permanente, com a imagem dela em cima e, embaixo, cada carta exilada com a miniatura e o texto, como as cartas de uma mutação; tocar na miniatura mostra a carta exilada grande. Uma carta exilada virada para baixo continua sem dizer qual é a quem não pode ver.

## [0.134.0] - 2026-11-05

### Novo

- **Cartão do oponente ao tocar na vida.** Tocar na vida de um oponente (ou passar o mouse nela, no computador) abre um cartão com o nome inteiro dele, o bracket do deck, o tempo do turno (correndo, se for a vez dele; senão, quanto durou o último turno dele), quantas cartas ele tem na mão e o dano de comandante que já recebeu, uma linha por comandante, com o dono. No Commander pelo celular, o cabeçalho de cada oponente fica mais limpo: o nome, que aparecia cortado, e a ampulheta do último turno ficam só no cartão.

### Mudou

- **Seu grimório à vista no celular.** Nas partidas de dois jogadores (Commander de dois incluído), o celular só mostrava o seu grimório quando o topo estava revelado. Agora ele fica sempre ao lado do cemitério, com a quantidade de cartas, como o do oponente; o exílio, quando tem cartas, fica logo acima.
- **Janelas de escolha com mais espaço no celular deitado.** Ao escolher cartas (um alvo no cemitério, um descarte, uma busca no grimório), as cartas ficam um pouco menores e a janela tem menos folga, para a fileira inteira caber acima dos botões. Na busca no grimório, os filtros por tipo, a busca pelo nome e a ordem ficam numa linha só.

### Corrigido

- **Menus inteiros na tela do celular.** Com o celular deitado, o menu da partida, o menu de passar automaticamente, o das paradas no turno do oponente e o menu ⋯ da tela inicial passavam do pé da tela, e as últimas opções ficavam fora de alcance. Agora eles nunca passam da altura da tela e, se não couberem, rolam por dentro. O menu de passar automaticamente mostra os quatro níveis em duas colunas.
- **Pilha legível no celular.** Com o celular deitado, o efeito no topo da pilha aparecia numa coluna estreita, uma palavra por linha, com barra de rolagem. Agora o texto encolhe junto com a pilha e aparece inteiro.
- **Topo do site sem cortar no celular deitado.** O botão de entrar com o Google não cabia no topo e a página rolava de lado; agora, no celular deitado, ele aparece só com o ícone do Google, como no celular em pé.
- **Relógio do turno e marcadores do oponente no celular em pé.** O relógio do turno ficava por cima da vida do oponente, e os marcadores dele passavam da borda direita da tela. Agora o relógio fica logo abaixo dos botões do topo, e os marcadores quebram em duas linhas ao lado do nome.
- **O relógio do turno não volta mais o tempo.** Tocar na mesa ou abrir um menu fazia o relógio do turno e o da partida voltarem alguns segundos quando o servidor passava um tempo sem mandar novidades.
- **Placar do topo sem aparecer cortado.** Em celulares mais estreitos, o selo "Jogo 2 · 1 × 0" aparecia pela metade. Agora ele só aparece quando cabe inteiro; o placar continua no menu da partida.

## [0.133.0] - 2026-11-05

### Novo

- **Carta exilada aparece embaixo de quem a exilou.** A carta que um Journey to Nowhere (Jornada a Lugar Nenhum), um Oblivion Ring ou um Banisher Priest exilou agora aparece atrás dele, saindo pela borda de baixo, com o nome numa etiqueta. Vale para o imprint e para a carta escondida por esconder (virada para baixo, sem revelar qual é a quem não pode ver). Tocar na carta mostra ela grande; com várias, um número abre a lista de todas. Nos detalhes, a permanente diz "Exilando: …" e a carta exilada diz por quem foi exilada. Quando a permanente sai do campo, a carta volta a aparecer só no exílio. As cartas exiladas para pagar Delve não entram.

## [0.132.2] - 2026-11-05

### Corrigido

- **O botão de passar diz o próximo passo de verdade no combate.** No início do combate, antes de declarar atacantes, ele dizia "Para a principal 2", como se o ataque fosse ser pulado. Agora diz "Para o ataque" (ou "Para a principal 2" quando nenhuma criatura sua pode atacar), "Para os bloqueios" depois de declarar os atacantes, "Para o dano" depois dos bloqueios e "Para a principal 2" só quando o combate acaba.
- **"Fim de turno" nunca é o botão de destaque.** Do combate em diante, o "Fim de turno" ocupava o botão principal, embaixo, e apertá-lo por hábito pulava o resto do turno. Agora o destaque é sempre o próximo passo, e o "Fim de turno" fica acima dele, como botão secundário.

## [0.132.1] - 2026-11-05

### Corrigido

- **Esperando o oponente decidir a mão, a mesa diz que o mulligan ainda vem.** As mãos iniciais são decididas uma de cada vez, começando por quem joga primeiro. Enquanto o oponente escolhe quem começa ou se mantém a mão, o centro da mesa agora mostra a sua mão com "Fulano está escolhendo quem começa" ou "Fulano está decidindo a mão", e embaixo que em seguida é a sua vez de manter ou fazer mulligan (ou que você já manteve a sua). A mensagem antiga da moeda também não fica mais na caixa de ação.

## [0.132.0] - 2026-11-05

### Mudou

- **Sideboard entre os jogos com as cartas à vista.** Em "Prepare o próximo jogo", o deck principal e o sideboard aparecem lado a lado em miniaturas das cartas, separadas por tipo e em ordem de custo, com a quantidade de cada uma. Toque numa carta para passar uma cópia para o outro lado, ou arraste; soltando sobre uma carta do outro lado, as duas trocam de lugar de uma vez. A lupa da miniatura, o clique direito ou segurar o dedo na carta mostram ela grande. Em cima, uma busca pelo nome (em português ou inglês) e botões para ver só criaturas, outras mágicas ou terrenos. O deck principal mostra quantos terrenos, criaturas e outras mágicas tem e a curva de mana, e avisa quando fica abaixo das 60 cartas. Embaixo, o que sai e o que entra em relação ao jogo anterior, com "Desfazer tudo"; sem trocas, o botão vira "Continuar sem trocas".

### Corrigido

- **A lista do sideboard não volta mais para o topo.** Passar uma carta de um lado para o outro mantém as duas colunas onde estavam, sem precisar rolar de novo até a carta seguinte.

## [0.131.0] - 2026-11-05

### Mudou

- **Combate com cara de combate.** Os atacantes, já à frente do campo, ficam inclinados na direção de quem atacam, e cada bloqueador anda até a frente do atacante que bloqueia e fica lá até o dano. No fim do combate, todos voltam juntos ao lugar. No dano, os golpes da mesma etapa saem juntos, mesmo num combate grande, e o atacante e o bloqueador que se atingem se chocam no meio. A carta ou o retrato atingido treme, mais forte quanto maior o dano. Na mesa de 3–4 jogadores, a seta de ataque tem uma cor para cada jogador atacado. Com "reduzir movimento" ligado no sistema, as cartas vão direto para o lugar, sem o movimento.

## [0.130.0] - 2026-11-05

### Novo

- **Quantas cartas há na sua mão.** Junto do seu retrato aparece a contagem das cartas da sua mão, como a dos oponentes. Ela fica à vista mesmo com a mão recolhida ou oculta.

### Mudou

- **Relógios e turno no topo da mesa.** A duração da partida, o número do turno e o tempo do turno saíram da trilha de fases e foram para o topo, ao lado do Menu e do Desfazer. Na mesa de 3–4 jogadores, o retrato de quem joga o turno vai junto. Embaixo à direita fica só a trilha com as fases. Quando a pilha é recolhida no duelo, ela aparece logo abaixo do topo.
- **Cabeçalho dos oponentes mais enxuto.** Na mesa de 3–4 jogadores, a zona de comando de cada oponente passou para o cabeçalho dele, e o campo ganha a largura toda. Os três botões de exibição do campo (tela cheia, ver só este, ocultar) viraram um botão só, com um olho e uma seta, que abre um menu com as três opções. O dano de comandante só aparece depois do primeiro dano, nas duas mesas.
- **Bracket no balão da vida.** O selo do bracket ao lado do nome de cada jogador saiu. Para ver o bracket, passe o mouse sobre a vida do jogador ou toque nela.

## [0.129.1] - 2026-11-05

### Corrigido

- **Cartas da mão inicial voando para o lugar certo.** Ao receber a mão inicial, as cartas às vezes saíam do grimório rumo a pontos sem sentido, à direita da mesa ou abaixo da borda da tela (com a mão oculta), e só depois apareciam no centro. Agora elas voam direto para o lugar em que ficam, no duelo e na mesa de 3–4 jogadores, com a mão fixa, oculta ou automática. No mulligan, a mão anterior continua voltando ao grimório antes de a nova sair.

## [0.129.0] - 2026-11-05

### Mudou

- **Passar automaticamente num botão pequeno ao lado do principal.** O nível de passar automaticamente deixou de ser uma linha embaixo dos botões de ação: virou um botão pequeno, só com o ícone do nível, na mesma linha do botão principal (o dourado, como Passar ou Para o combate), e a caixa de ação fica mais baixa. As cores continuam dizendo o nível (dourado em Respostas e Só quando me afeta, borda dourada em Parar sempre, pulsando com Até o fim do turno ligado), e o nome aparece ao passar o mouse. Tocar nele abre a mesma troca rápida, do mesmo tamanho de antes.

## [0.128.0] - 2026-11-05

### Mudou

- **Computadores sem comandante repetido.** Os decks sorteados para os computadores não repetem mais o comandante de ninguém da mesa: nem o seu, nem o de outro jogador, nem o de outro computador. Vale contra o computador e ao completar uma sala com computadores, com ou sem bracket máximo e série. Se o bracket ou a série escolhidos não tiverem decks diferentes que bastem, a mesa repete só o necessário. O deck que você escolhe à mão para um computador continua valendo, mesmo que repita.

## [0.127.0] - 2026-11-05

### Mudou

- **Mão fixa com faixa própria, e cartas na medida em telas grandes.** Com a mão fixa (a seta para cima, com a mão automática desligada), a mão volta a ter uma faixa só dela na borda de baixo da mesa e não cobre mais os seus terrenos: os campos dividem o resto da altura. Em telas altas, como um monitor Full HD, a mesa começa com a mão fixa; num notebook, continua começando na automática. Se você já escolheu um modo, a escolha continua valendo. As cartas do campo também param de crescer num tamanho que cabe bem num monitor grande, em vez de ocupar a tela toda.

## [0.126.1] - 2026-11-04

### Corrigido

- **Laboratório: mão e grimório vazios ficam vazios.** Um cenário que deixa vazia a mão ou o grimório de um jogador agora começa assim de verdade; antes, essa zona ficava com as cartas da mão inicial e do grimório de uma partida comum, que o cenário não pedia.

## [0.126.0] - 2026-11-04

### Novo

- **Formato Precon.** Ao lado do Commander, um formato em que cada jogador usa um deck pré-construído oficial de Commander, do jeito que saiu da caixa, com as regras do Commander. São 43 precons de 10 séries (Warhammer 40.000, Fallout, O Senhor dos Anéis, Final Fantasy, Doctor Who, Commander 2013, 2016, 2017, 2020 e Bloomburrow), agrupados por série com o ano, e cada um com o bracket e o preço no card. No Precon os seus decks não aparecem e não dá para fazer a sua versão: só os precons da mesa valem, também nas salas. Contra o computador, os bots jogam com precons, e **Bots só da série do seu deck** sorteia só entre os da mesma série.
- **Bracket máximo dos bots.** Contra o computador no Commander e no Precon, **Bracket máximo dos bots** escolhe até que bracket vão os decks dos computadores: **Qualquer**, 2, 3 ou 4. Começa no bracket do seu deck, o **Deck aleatório** só sorteia entre os que cabem, a lista de cada computador mostra só esses, e um deck já escolhido acima do máximo volta para **Deck aleatório**, com um aviso. A escolha fica guardada, e o resumo da partida diz o máximo ("até Bracket 3").

### Mudou

- **Precons originais no lugar dos adaptados.** Os dez decks prontos de Commander que eram versões adaptadas de um precon agora são o precon original, com as mesmas cartas da caixa, e ganharam o nome dele: Exército Animado (Bello), Salve, César, Guardado para o Inverno (Hazel, no lugar do Chatterfang), Quebra de Limite (Cloud), Comida e Companhia (Frodo e Sam), Ameaça Mutante (Homem-Mariposa), A Hoste de Mordor (Sauron), Transe do Renascimento (Terra), Oferta de Paz (Bumbleflower) e Herdeiros e Feitiçaria (Y'shtola). Quem tinha um deles escolhido continua com ele. Os precons também aparecem entre os decks prontos do Commander, com o selo **Precon**.

## [0.125.0] - 2026-11-04

### Novo

- **Aviso quando uma jogada é recusada.** Quando você tenta conjurar uma mágica, ativar uma habilidade ou jogar um terreno e as regras não deixam, a mesa agora explica o motivo, em vez de o clique não fazer nada. Se uma carta em jogo proíbe a jogada (por exemplo, Myrel, Escudo de Argivo, no turno do dono dela), o aviso diz o nome da carta e mostra a miniatura dela, que você toca para ver a carta inteira. Também avisa quando você já jogou o terreno do turno e quando tenta conjurar um feitiço ou uma criatura fora da sua fase principal ou com a pilha cheia.
- **Mão fixa, oculta ou automática.** No computador, um ícone de mão ao lado do relógio do turno liga e desliga a mão automática: ligada (ícone aceso), a mão fica recolhida, mostrando só o topo das cartas, e sobe quando você passa o mouse. Com ela desligada, aparece uma seta discreta, centralizada logo acima da mão: para baixo, esconde a mão por inteiro, deixando o campo todo à vista; para cima, mostra a mão de novo, aberta o tempo todo. Com a mão escondida, a seta mostra quantas cartas você tem e brilha quando chega uma carta nova. A mesa lembra a sua escolha.
- **Mão cheia agrupa as cartas iguais.** Com 11 cartas ou mais na mão, as cópias da mesma carta viram uma pilha só, com a contagem (×3, ×4) na borda, no lugar da primeira cópia. Jogar a pilha joga uma das cópias, e arrastar a pilha leva todas juntas. A ordem que você arrumou continua valendo; com 10 cartas ou menos, as pilhas se desfazem. Quando um efeito pede para escolher cartas da mão, elas aparecem separadas.
- **Cemitério abre sozinho na hora de escolher o alvo.** Quando uma mágica ou habilidade pede um alvo que só pode estar num cemitério (como Reanimar), o cemitério abre sozinho, no seu se ele tiver alvo, senão no do oponente que tiver. No alto aparecem abas com o cemitério de cada jogador, com quantas cartas tem e quantos alvos há em cada um, para passar ao de um oponente sem fechar a janela. O pedido, o Cancelar e o Ver a mesa ficam ali mesmo; escolhido o alvo, a janela fecha. Se você fechar para olhar a mesa, ela não volta a abrir sozinha naquela escolha: toque no cemitério para abrir de novo. As abas também aparecem quando você abre um cemitério a qualquer hora.
- **Painel "Atacar quem?" pode ser arrastado.** Ao escolher os atacantes, arraste o painel pelo título para qualquer lugar da mesa, quando ele estiver em cima das suas criaturas. A mesa lembra o lugar nos próximos combates, o painel nunca sai da tela, e dois cliques no título o devolvem ao canto de sempre.

### Mudou

- **Planeswalkers e batalhas no fim da fileira.** Na fileira das criaturas, os planeswalkers e as batalhas ficam juntos no fim, separados das criaturas por um traço, em vez de misturados com elas na ordem em que entraram. Vale para o seu campo e para o de cada oponente. Um planeswalker que vira criatura passa para junto das criaturas.

- **Cartas encolhem quando o campo enche.** Quando uma fileira do campo (criaturas ou terrenos, sua ou de um oponente) não cabe na largura, as cartas dela diminuem só o necessário para caberem todas à vista, sem rolar. Elas encolhem até 60% do tamanho cheio; com ainda mais cartas, a fileira volta a rolar para o lado. Quando as cartas saem do campo, as que ficam voltam a crescer.

## [0.124.0] - 2026-11-04

### Novo

- **Mão recolhida por cima do campo.** No computador, em qualquer tamanho de tela, a mão deixa de ocupar uma faixa só dela: fica recolhida na borda de baixo da mesa, mostrando só o topo das cartas, e sobe inteira quando você passa o mouse por cima. O botão de seta ao lado da mão deixa a mão sempre aberta, ou recolhe de novo, e a mesa lembra a sua escolha. Na hora da mão inicial ou quando um efeito pede cartas da sua mão, ela abre sozinha. Na tela de toque, a mão começa aberta; assistindo a uma partida, começa recolhida.

### Mudou

- **Cartas maiores na mesa.** A altura que a mão ocupava vai para os campos, e as cartas crescem junto. Numa tela de notebook (1366×768), ficam cerca de um terço maiores no duelo; com 3 ou 4 jogadores, as suas crescem uns 40% e as dos oponentes, uns 50%. Em monitores maiores, crescem ainda mais. O cabeçalho de cada oponente (vida, nome, mana, dano, botões e montes) cabe numa linha só, e o comandante dele fica ao lado do campo.

## [0.123.0] - 2026-11-03

### Mudou

- **Roda do mouse rola as fileiras para o lado.** Na partida, girar a roda sobre a mão, uma fileira do campo, o exílio ou uma escolha de cartas rola as cartas para o lado, sem precisar segurar Shift. Quando a fileira chega ao fim, a roda volta a rolar a mesa normalmente; no touchpad, nada muda.
- **Mira ao escolher alvos.** Enquanto você escolhe o alvo de uma mágica ou habilidade, o cursor vira uma mira ao passar sobre as cartas e os jogadores que podem ser alvo; no resto da mesa e nos botões, ele continua o de sempre.

## [0.122.0] - 2026-11-03

### Mudou

- **Formatos do deck explicados.** Ao tocar num deck que não serve para o formato escolhido, a janela agora diz o que fazer: **Para usar esse deck, clique abaixo no formato desejado.**, com os formatos em que ele serve logo abaixo.
- **Outros formatos à sua escolha.** Tocar em **Outros** abre os botões de Standard, Pauper, Sacola 50, Oathbreaker e Livre sem escolher nenhum deles por você; a partida só fica pronta depois que você toca no formato que quer.
- **Formato sem o deck que não serve.** Com um deck escolhido, tocar num formato em que ele não serve troca o formato direto, sem abrir janela: o deck deixa de estar selecionado e um aviso no alto da tela diz que ele não serve para aquele formato. Basta escolher outro deck da lista.

## [0.121.0] - 2026-11-03

### Novo

- **Entrar na sala sem deck e escolher lá dentro.** Contra outra pessoa, o deck deixou de ser obrigatório para criar ou entrar numa sala: sem um deck que sirva para o formato da sala, você entra mesmo assim, pelo código, pelo link ou pela lista de salas. Na sala de espera, a seção **Seu deck** mostra só os decks que servem para o formato da sala (os seus e os prontos), com busca, e basta tocar num para sentar com ele. Até a partida começar, dá para tocar em outro e trocar. Os lugares de quem ainda escolhe aparecem como **Escolhendo o deck…**, e a partida começa sozinha quando a mesa enche e todos têm deck. **Completar com computadores** espera todos escolherem.

### Mudou

- **Botões do campo dos oponentes só com o ícone.** Na faixa de cada oponente, os botões de ver só aquele campo e de ocultá-lo ficaram só com o ícone, como o de tela cheia, e a faixa respira melhor com três ou quatro jogadores. Passando o mouse, o balão diz o que cada um faz; com **Só este** ligado, o botão fica com o fundo dourado. No celular, a área de toque continua confortável.
- **Nova imagem na prévia do link.** Ao mandar o endereço da Mesa de Duelo no WhatsApp, no Discord ou numa rede social, o cartão da mensagem mostra a nova arte: o nome do site com a frase **Sua mesa de Magic, onde você estiver.**, ao lado de uma mesa com terrenos das cinco cores.

## [0.120.0] - 2026-11-02

### Novo

- **Pedido de desfazer no centro da tela.** Quando outro jogador pede para desfazer, o pedido abre no centro da mesa, com quem pediu, o que volta e os botões **Recusar** e **Aceitar**, tocando o aviso e vibrando no celular; a mesa espera o seu voto. A votação para pular o turno de quem caiu abre do mesmo jeito. Depois de votar, a faixa do alto mostra quem ainda falta.
- **Ícones no cemitério e no exílio.** Cada monte ganhou um ícone pequeno no canto, uma lápide no cemitério e um portal no exílio, para não confundir os dois de relance.
- **Sleeve na cor de cada jogador.** O verso das cartas de cada jogador tem uma cor própria, sorteada no começo da partida e diferente da dos outros: a mão do oponente, os grimórios, as viradas para baixo e as cartas que voam. A cor continua a mesma na revanche e entre os jogos da melhor de três.
- **Dobra com efeito e som.** A mágica conjurada por dobra chega à pilha rasgando o espaço, num anel violeta e ciano, com o som de conjurar mais grave e com eco. No fim do turno, quando a permanente volta para o exílio, um rasgo menor aparece no lugar dela.
- **Página de Salas.** As salas públicas esperando jogadores e as partidas em andamento para assistir ficam numa página só, com filtros por formato e por situação, e se atualizam sozinhas. O link **Salas** fica no cabeçalho, com a contagem do que está aberto, e no menu **⋯**; sem nada aberto, a página leva a criar uma sala pública.

### Corrigido

- **Nomes de quem assiste cabem nos botões.** Assistindo a uma mesa de Commander, os botões de **Ver a mesa de** ficam dois por linha, com o nome numa linha só; o nome longo termina em reticências, e o completo aparece no balão.

## [0.119.0] - 2026-11-02

### Novo

- **Assistir a partidas contra o computador.** As partidas contra o computador agora aparecem em **Salas públicas**, como "Ana contra o computador", com o botão **Assistir**: quem assiste vê a mesa sem a mão de ninguém. Quem joga é avisado quando alguém começa a assistir, vê quem está assistindo no **Menu** e pode usar **Tirar da lista de salas**: a partida some da lista e quem assistia volta ao início. Pelo mesmo Menu, ela volta para a lista quando quiser.
- **Completar a sala com computadores.** Na sala de espera, quem criou a sala (pública ou privada) pode tocar em **Completar com computadores e começar**: os lugares vazios viram computadores, cada um com um deck pronto sorteado do formato (no Commander, de bracket perto do da mesa), e a partida começa na hora.
- **Modo escolhido na pilha.** Numa mágica de escolha, como o Prismari Charm, uma faixa no pé da carta na pilha mostra o modo escolhido, com o número dele na carta (o 1º, o 2º...) e o texto, para todos na mesa saberem qual foi. Com mais de um modo, aparece um por linha.

## [0.118.0] - 2026-11-02

### Novo

- **Relatar direto do fim do jogo.** A tela de vitória ou derrota ganhou, abaixo dos botões, **Relatar um problema**: ele abre o relato já em **Algo deu errado**, com a partida que acabou de terminar anexada. Na melhor de três, o mesmo botão aparece em **Prepare o próximo jogo**.

### Mudou

- **Partida anexada por padrão.** Ao enviar uma sugestão ou um erro, **Anexar a partida** já vem marcado sempre que há uma partida para mandar, também numa sugestão e ao relatar da tela inicial. Dá para desmarcar, e **O que vai junto** continua dizendo o que vai.

## [0.117.0] - 2026-11-02

### Mudou

- **Bloqueio que vai até o atacante.** Ao declarar os bloqueios, cada bloqueador avança um pouco na direção da criatura que bloqueou e volta, com uma linha dourada acesa entre os dois, um bloqueio depois do outro.
- **Luta com choque.** Quando duas criaturas lutam (Prey Upon, Ravenous Chupacabra e afins), as duas avançam juntas uma contra a outra e se chocam no meio, cada uma com o dano que causou e o selo **Luta**.
- **A carta se ergue ao ativar uma habilidade.** Ao ativar a habilidade de uma permanente, ela sobe um pouco da mesa, com sombra, enquanto a habilidade sai dela, e assenta de novo.
- **Reanimar, buscar e conjurar de outros montes.** A criatura que volta do cemitério sobe dele em arco e chega com um anel roxo. A carta buscada no grimório sai dourada, com uma lupa de luz no grimório, e o histórico diz "buscou uma carta no grimório" (sem dizer qual). A mágica conjurada do cemitério ou do exílio (flashback, escape e afins) sai do monte de onde veio, com o brilho dele, e não mais da mão.
- **Comandante entre o campo e a zona de comando.** O comandante que volta à zona de comando voa em arco até lá, e a zona recebe uma onda dourada. Ao ser conjurado de lá, ele sai da zona de comando com um brilho dourado, e um **+2** com **Taxa de comandante** sobe de onde ele estava.
- **Troca de controle à vista.** Quando um jogador ganha o controle de uma permanente (Control Magic, Threaten e afins), ela atravessa a mesa até o campo dele e chega com um contorno na cor de quem a controla agora: dourado se for você, vermelho se for um oponente. O histórico diz "Ana ganhou o controle de Serra Angel".
- **Equipar e encantar com encaixe.** Ao equipar ou prender uma aura, a criatura recebe a carta com um pulso e um anel dourado, e a carta presa acende ao encaixar. O histórico diz "Equipar: Bonesplitter em Grizzly Bears", ou "passou para", quando o equipamento troca de criatura.
- **Transformar com giro.** A permanente que muda de face no campo (lobisomens, Delver of Secrets, dia e noite) gira no lugar e mostra a face nova, com um brilho no meio do giro.
- **Embaralhar e vidência.** Ao embaralhar, o grimório balança e as duas metades se abrem para os lados e voltam. Na vidência, as cartas sobem do grimório em leque: as que ficam no topo voltam por cima e as que vão para o fundo passam por baixo do monte, e o grimório mostra quantas foram para cada lado ("1 no topo · 2 no fundo"). O histórico diz "Ana fez vidência 3: 1 no topo e 2 no fundo".
- **Cartas reveladas viram de face.** Na janela de cartas reveladas, cada carta entra de costas e vira de face para cima, uma depois da outra.
- **Marcadores que fazem a carta crescer.** A permanente que ganha marcadores +1/+1 cresce um pouco e assenta, e o "+1/+1" sobe dela (em roxo, o "−1/−1"). Ao proliferar ou pôr um marcador em várias criaturas, todas crescem juntas. Numa saga, o capítulo novo sobe da carta, como "Capítulo II".
- **Mana saindo do terreno.** Enquanto você paga um custo, cada terreno que você vira solta uma bolinha de mana na cor dele, que voa até o custo na caixa de ação.
- **Moeda e dado na mesa.** A moeda gira no ar, no centro da mesa, e cai em **Cara** ou **Coroa**; o dado rola, trocando de número, e para no resultado, com quantos lados ele tem ("d20"). Os dois dizem quem jogou, e o histórico também.
- **Mão inicial distribuída.** As cartas da mão inicial saem do grimório uma a uma e viram de face no leque. No mulligan, a mão anterior volta ao grimório, ele embaralha e a nova mão sai do mesmo jeito.
- **Fim da partida com impacto.** Antes de o resultado aparecer, o retrato de quem perdeu racha e escurece, a mesa treme de leve e o retrato de quem ganhou acende com uma onda dourada.

Com "reduzir movimento" ligado no sistema, nada disso se move: ficam o número, a cor e o destaque no lugar certo, e o resultado aparece direto.

## [0.116.0] - 2026-11-02

### Novo

- **Habilidade de planeswalker identificada na pilha.** Quando alguém usa uma habilidade de lealdade, o selo da pilha mostra o custo dela (**Habilidade · +2**) e uma faixa no pé da carta traz o custo e o texto da habilidade usada, para todos na mesa saberem qual foi sem abrir a pilha. O ultimate ganha um brilho dourado na faixa, e a galeria da pilha também diz qual habilidade de lealdade é.

## [0.115.0] - 2026-11-02

### Mudou

- **Saídas do campo em arco.** A carta que sai do campo voa em arco até onde vai: destruída, racha e cai escurecida no cemitério; sacrificada ou morta em combate, cai no cemitério ou volta ao grimório, e o monte pulsa ao recebê-la. Devolvida à sua mão, ela volta ao lugar dela no leque, já no giro dele. O descarte também cai em arco no cemitério, saindo do lugar da carta no leque.
- **Fichas com mola.** Fichas criadas juntas surgem no lugar com uma mola, e as que vêm de outro lugar chegam em arco e assentam; quando a última pousa, o monte ganha uma onda dourada.
- **Ataque com avanço.** Ao declarar o ataque, cada atacante recua um pouco e avança na direção do oponente, um depois do outro.
- **Janelas e menu com mola.** As escolhas, a barra da escolha recolhida e o aviso de decisão entram com uma mola leve, e o **Menu** da partida desce do botão em vez de aparecer de uma vez.

## [0.114.0] - 2026-11-02

### Mudou

- **Mágicas saem da pilha.** Ao resolver, uma mágica como o Lightning Bolt sai da pilha, no canto da mesa (o raio também parte dali), e a carta cai no cemitério em arco; a habilidade de uma permanente volta para a carta que a gerou. A mágica anulada racha na pilha e cai apagada no cemitério. O monte que recebe a carta pulsa quando ela chega.
- **Mesa com mola.** Tudo o que se mexe na mesa (o campo e a mão abrindo espaço, a carta que muda de lugar ou de tamanho, virar e desvirar) agora assenta com uma mola leve, em vez de parar seco.
- **Compra em arco.** A carta comprada sobe do grimório em arco, inclinada e com sombra, chega ao lugar dela no leque já no giro dele e vira de face para cima com um leve quique.

## [0.113.0] - 2026-11-02

### Mudou

- **Cartas voam da mão com peso.** Ao jogar um terreno ou conjurar uma mágica, a carta sai do lugar dela no leque, com o tamanho e a inclinação que tinha, e sobe em arco: cresce no meio do voo, inclina para o lado em que vai e a sombra acompanha a altura. A mágica conjurada voa até a pilha, no canto da mesa (e não mais para o meio dela), e a permanente que resolve sai da pilha para o campo. No campo, ela chega já no tamanho certo e pousa com um leve quique e uma onda dourada em volta. A criatura que resolve não ganha mais uma segunda cópia voando até ela depois de pousar.

## [0.112.1] - 2026-11-02

### Mudou

- **Oathbreaker em Outros.** Na escolha de formato da tela inicial, o **Oathbreaker** saiu do lado do **Commander** e foi para **Outros**, junto de Standard, Pauper, Sacola 50 e Livre.
- **Decks prontos mais recentes primeiro.** Na tela inicial, em **Meus decks** e na escolha dos decks dos computadores, os decks prontos aparecem do mais novo para o mais antigo: no Commander, os seis das séries recentes vêm no topo.

## [0.112.0] - 2026-11-02

### Novo

- **Formato Oathbreaker.** Na tela inicial, o **Oathbreaker** fica ao lado do **Commander**: de dois a quatro jogadores, uma partida só e 20 de vida. O deck tem 60 cartas, uma de cada (fora os terrenos básicos), com duas na zona de comando: um planeswalker, o oathbreaker, que dá a identidade de cor do deck, e uma instantânea ou feitiço, a mágica de assinatura, que só pode ser conjurada enquanto o seu oathbreaker estiver no campo. No construtor de decks, escolha o formato Oathbreaker para montar o seu: a zona de comando pede o oathbreaker (a busca traz só planeswalkers) e depois a mágica de assinatura (só instantâneas e feitiços nas cores dele). Ao importar do Moxfield, a mágica de assinatura vai para a zona de comando junto do planeswalker.
- **10 decks prontos de Oathbreaker.** Os planeswalkers com as listas de Oathbreaker mais vistas no Moxfield, um deck para cada: Raízes de Wrenn (Wrenn and Six), Forja de Dakkon (Dakkon, Shadow Slayer), Elfos de Tyvar (Tyvar, Jubilant Brawler), Faíscas de Rowan (Rowan, Scholar of Sparks), Veneno de Vraska (Vraska, Betrayal's Sting), Arsenal de Elspeth (Archangel Elspeth), Masmorra de Ellywick (Ellywick Tumblestrum), Dragões de Sarkhan (Sarkhan Unbroken), Eldrazi de Ugin (Ugin, Eye of the Storms) e Tempestade de Ral (Ral, Crackling Wit). As poucas cartas que o computador não sabe jogar foram trocadas por outras parecidas, para que ele também jogue com todos.

## [0.111.0] - 2026-11-02

### Mudou

- **Editar ou iniciar agora os cenários do Laboratório.** Nos **Cenários prontos** e nos **Cenários salvos**, o botão **Abrir** deu lugar a dois: **Editar**, que monta a mesa para você ajustar antes de jogar, e **▶ Iniciar agora**, que monta a mesa e já cria a sala de teste, sem passar pelo editor.

## [0.110.1] - 2026-11-02

### Corrigido

- **Espaço confirma e Esc mostra a mesa nas escolhas.** Ao abrir uma escolha, o foco ia para **Ver a mesa**, e o Espaço escondia a janela em vez de confirmar. Agora o foco começa na escolha principal (o modo recomendado, o primeiro gatilho, o botão de confirmar ou o OK; numa lista de cartas, a primeira carta), então o Espaço a aperta, e o **Esc** recolhe a janela para ver a mesa. Outro Esc a traz de volta, com o foco de novo na escolha principal.

## [0.110.0] - 2026-11-02

### Novo

- **Cenários prontos no Laboratório.** O Laboratório ganhou uma lista de **Cenários prontos**, um para cada correção de regra ou de carta, com a mesa já montada para conferir se ela continua certa: mana phyrexiana sem terrenos, Spelunking com terrenos que entram virados, Fact or Fiction, Gifts Ungiven e Intuition, proliferar com o slime do Toxrill, nomear uma carta com a Pithing Needle, responder no início do combate do oponente, improvisar e convocar, a carta escondida pela Mosswort Bridge, as moedas em português e a mana incolor na reserva. Escolha um, toque em **Abrir**, e a mesa aparece montada com um quadro **O que conferir**, que diz o que fazer e o que deve acontecer. Daqui em diante, cada correção de regra ou de carta chega com o seu cenário.
- **Fechar a sala de teste e voltar ao Laboratório.** Na partida de uma sala de teste, o **Menu** traz **Fechar a sala e voltar ao Laboratório** no lugar de **Desistir e voltar ao início**, e o fim do jogo mostra **Laboratório** no lugar de **Início**. A sala fecha para os dois lados: quem está do outro lado volta à tela inicial com o aviso de que a sala foi fechada. Você volta ao Laboratório com a mesa montada como estava, para ajustar e testar de novo.

### Mudou

- **Criar sala de teste sempre à vista.** No Laboratório, o botão **Criar sala de teste** flutua no canto de baixo da tela, sempre à vista enquanto você monta a mesa, por mais longa que ela fique. Os avisos (cenário aberto, carta não encontrada, erro ao criar a sala) aparecem num balão logo acima dele.

## [0.109.0] - 2026-11-02

### Novo

- **Lealdade na escolha da habilidade do planeswalker.** Ao escolher qual habilidade de um planeswalker usar, a carta grande mostra o escudo com a lealdade atual (e não mais a impressa), e cada habilidade traz o custo num escudo verde (**+**) ou vermelho (**−**) e com quanta lealdade ele fica depois, como "+2 → 6". Quando a habilidade deixa o planeswalker sem lealdade, o "→ 0" aparece em vermelho.

## [0.108.0] - 2026-11-02

### Novo

- **Destaque para os planeswalkers.** Quando um planeswalker entra no campo, a moldura acende na cor dele, um anel de luz se abre em volta da carta e o escudo de lealdade surge com o valor inicial. Ao usar uma habilidade de lealdade, o escudo pula e fica verde no **+** ou vermelho no **−**, o custo sobe da carta ("+2", "−3") e o aviso ao lado mostra o custo e o texto da habilidade, como "Ana usou +2 de Jace Beleren". O ultimate é maior: uma onda de luz atravessa a mesa, a mesa treme de leve e o aviso diz "usou o ultimate". A entrada e a lealdade têm sons próprios em todos os pacotes de som, e o ultimate toca o da lealdade mais grave e mais forte. Vale para os seus planeswalkers e para os dos oponentes. Com "reduzir movimento" ligado no sistema, ficam só o número e a cor no escudo, e a partida não espera o efeito terminar.

## [0.107.1] - 2026-11-02

### Corrigido

- **Passar a vez com mana phyrexiana na mão.** Com uma carta que dá para pagar com vida, como Gitaxian Probe, Mental Misstep ou Gut Shot, o jogo às vezes passava a prioridade sozinho, como se você não tivesse nada para fazer, e a carta nem aparecia como jogável. Agora a mesa para quando você tem vida para pagar os símbolos phyrexianos (2 de vida cada) e o resto do custo.

## [0.107.0] - 2026-11-02

### Novo

- **Laboratório.** Uma tela para montar a mesa do jeito que você quiser e jogar de verdade, com as regras do servidor: para achar erros, conferir se foram corrigidos, testar combos e ver até onde as regras aguentam. Abra pelo menu **⋯** da tela inicial. Para cada um dos dois jogadores, escolha a vida, o veneno e as cartas da mão, do campo, do grimório (na ordem, a primeira é a do topo), do cemitério e do exílio; no campo, marque se a carta está virada ou entrou neste turno, ponha marcadores (+1/+1, lealdade, carga, conhecimento e outros) e prenda equipamentos e auras a outra permanente. Escolha também de quem é o turno e em que etapa a partida começa: no início do combate, por exemplo, os gatilhos de "no começo do combate" acontecem. Digite "3 Island" para pôr três cópias de uma vez. Os cenários ficam salvos no aparelho e podem ser copiados e colados para mandar a alguém. **Criar sala de teste** abre uma sala com a mesa montada: você joga como Jogador 1, e o Jogador 2 entra pelo link, que você pode abrir numa outra aba para jogar pelos dois lados ou mandar para outra pessoa. A partida começa direto como foi montada, sem mulligan, não entra no histórico, e o **Desfazer** não precisa do aceite do outro lado.

## [0.106.3] - 2026-11-02

### Corrigido

- **Spelunking e terrenos que entram virados.** Com a Spelunking em campo, cada terreno que entra virado (Bojuka Bog, Golgari Rot Farm, Stomping Ground e afins) abria uma pergunta sobre a ordem dos efeitos, e, escolhendo a Spelunking primeiro, o terreno entrava virado. Agora a mesa não pergunta mais: o terreno sempre entra desvirado. Nos terrenos que pedem 2 de vida para entrar desvirados, como o Stomping Ground, você pode recusar o pagamento e ele entra desvirado do mesmo jeito. Vale também para Horizon Explorer e outras cartas que fazem os terrenos entrarem desvirados.
- **Fact or Fiction e outras cartas de dois montes.** Na hora de escolher um monte, a mesa mostrava dois cartões em branco ("Pile 1", "Pile 2") e as cartas misturadas, fora de ordem: não dava para saber quais cartas estavam em cada monte. Agora os dois montes aparecem lado a lado, cada um com as suas cartas e o botão **Ficar com o monte 1** (ou **Escolher o monte 1**, quando o monte vai para outro jogador), e a mesa diz para onde vai cada um. Quem separa também vê os dois montes enquanto monta: todas as cartas começam no monte 1, e tocar numa carta a passa para o outro; **Ler** abre a carta. Vale para Fact or Fiction, Sphinx of Uthuun, Steam Augury, Epiphany at the Drownyard e outras cartas que dividem em dois montes.
- **Gifts Ungiven e Intuition.** O oponente que escolhe as cartas buscadas via um pedido em inglês ("Select two cards for the graveyard"), sem dizer de quem eram as cartas. Agora a mesa diz em português quantas escolher, para onde vão e o que acontece com as outras, como "Escolha 2 cartas para o cemitério de Ana. As outras vão para a mão."

## [0.106.2] - 2026-11-01

### Corrigido

- **Espaço depois de clicar numa carta.** Ao pagar mana tocando nos terrenos, o Espaço às vezes não confirmava: ele usava de novo o último terreno clicado e abria os detalhes da carta. O mesmo acontecia depois de tocar na mana da reserva. Agora, depois de um clique, o Espaço sempre aperta o botão de confirmar da caixa de ação. Quem navega pela mesa com Tab continua usando o Espaço na carta em que está.
- **Esc fechando as janelas da mesa.** Depois de fechar uma janela ou clicar num canto vazio da mesa, o Esc às vezes deixava de funcionar: a tela de um oponente em destaque, o cemitério, o exílio, o dano de comandante, as opções, o menu e o registro ficavam abertos. Agora o Esc fecha a janela aberta em qualquer situação.

## [0.106.1] - 2026-11-01

### Corrigido

- **Proliferar com slime e outros marcadores que atrapalham.** Ao proliferar, os marcadores de slime nas criaturas do oponente (os do Toxrill e do Sludge Monster) apareciam em vermelho, como se te prejudicassem, e a criatura caía em **Ajuda e prejudica** mesmo tendo só -1/-1 e slime. Agora o slime numa criatura conta como ruim para quem tem: na criatura do oponente, aparece em verde, como o -1/-1 e o atordoamento. O mesmo vale para o gelo (Dark Depths, Thing in the Ice, criaturas que não desviram) e para as marcas que uma carta põe nas criaturas do oponente para caçá-las, como recompensa, presa, rejeição e odor. O slime no Gutter Grime e o gelo no Iceberg continuam bons para quem tem. Quando todos os jogadores proliferam, cada um vê a lista pelo próprio lado.

## [0.106.0] - 2026-11-01

### Novo

- **Som de marcador.** Pôr marcadores numa permanente ou num jogador agora tem som: uma ficha que sobe de tom para os que ajudam (+1/+1, lealdade, carga, energia e os outros) e uma ficha mais grave, que desce, para os que atrapalham (-1/-1, veneno, radiação). Vários marcadores de uma vez, como ao proliferar, tocam um som só. Os marcadores com que uma permanente já entra, e o veneno e os -1/-1 que vêm de um golpe com infectar ou murchar, não tocam de novo, porque a entrada e o golpe já têm o som deles. Tirar marcadores continua em silêncio. Cada pacote de sons tem a sua versão.

## [0.105.0] - 2026-11-01

### Novo

- **Gráfico de vida no fim do jogo.** A tela de Vitória ou Derrota mostra a vida de cada jogador no fim de cada turno, uma linha por jogador, com você em dourado e a vida final na ponta de cada linha. Passe o mouse ou toque num turno para ver a vida de todos naquele momento. No Commander, logo abaixo vem o dano de comandante de cada um: quem recebeu quanto de qual comandante, do maior para o menor, com os 21 que eliminam em vermelho. Na melhor de três, a tela **Prepare o próximo jogo** traz o gráfico do jogo que acabou em **Ver gráfico de vida**. O servidor anota a vida a cada turno, então o gráfico sai completo mesmo depois de uma queda de conexão, de recarregar a página ou para quem só assiste.
- **Lista de atalhos de teclado.** Na partida, aperte **?** para ver todos os atalhos (Espaço para passar, Esc para fechar, I para ver a carta de perto e os outros). A lista também abre em **Menu → Opções → Atalhos de teclado**. Na mesa livre, o **?** mostra os atalhos dela (C para comprar, D para desvirar tudo, Ctrl+Z para desfazer).

### Mudou

- **Topo da mesa mais limpo.** Durante a partida, o canto de cima fica só com **Menu**, tela cheia, **Desfazer** e o placar, que só aparece na melhor de três. O formato e o código da sala passaram para dentro do **Menu**, no alto, junto do placar. Quem caiu da sala continua avisado no topo. No celular, os três botões do topo ganharam área de toque maior.
- **Nome do nível de passar automaticamente à vista.** O selo junto dos botões virou uma linha embaixo deles, com o ícone e o nome do nível (**Só com ações**, **Respostas**…), e mostra **Até o fim do turno** quando esse atalho está ligado. Tocar nele continua abrindo a troca rápida.
- **Nome dos ícones de baixo ao tocar.** Na fileira do canto de baixo (turno, relógios, dia e noite, fases), tocar num ícone mostra o nome dele por alguns segundos, como já acontecia ao passar o mouse. No celular, a fileira ficou mais alta e com mais espaço entre as fases, e um toque entre dois ícones vale para o mais perto.

### Corrigido

- **Aviso quando os dados das cartas não carregam.** Sem internet ou com o site das cartas fora do ar, a tela Jogar e a lista de **Meus decks** mostravam decks sem arte e sem cores, sem dizer por quê. Agora aparece um aviso com **Tentar de novo**, que também passou a existir no editor de deck.
- **Desfazer encostado no retrato do oponente no celular.** No 1x1 pelo celular, o botão **Desfazer** ficava por baixo do ⤢ de focar no oponente. O retrato do oponente foi um pouco para a direita, e o ⤢ virou um selo no canto do retrato.

## [0.104.0] - 2026-11-01

### Novo

- **6 novos decks prontos de Commander das séries mais recentes.** Chegam os dois comandantes mais populares do EDHREC em cada uma das três séries mais novas: de Marvel Super Heroes, **Vilania do Doutor Destino** (Doctor Doom, King of Latveria) e **Exército da Garota Esquilo** (The Unbeatable Squirrel Girl); de O Hobbit, **Reino de Thranduil** (Thranduil, the Elvenking) e **Tesouro de Thorin** (Thorin, King of Durin's Folk); e de Reality Fracture, **Multiverso de Jace** (Jace, Multiverse Architect, um planeswalker que pode ser comandante) e **Possibilidades de Tam** (Tam, the Possibility). Cada lista é o deck médio do EDHREC para o comandante, com as cartas que o oponente controlado pelo computador ainda não sabe jogar trocadas pela carta mais usada do mesmo tipo, então todos servem tanto para você quanto para os oponentes. Eles já vêm com o bracket conferido e com o preço das cartas em dólar, cotado em 01/11/2026: de US$ 172,45 (**Vilania do Doutor Destino**) a US$ 541,88 (**Possibilidades de Tam**).

### Mudou

- **Som ligado desde a primeira partida.** Os efeitos sonoros agora começam ligados: quem nunca mexeu no som ouve a mesa assim que toca em qualquer lugar da página. Quem já tinha desligado continua sem som. Para desligar, use **Menu → Opções → Som**.
- **Sala nova começa pública.** Ao criar uma sala contra outras pessoas, o tipo vem marcado como **Pública**, e a sala aparece na lista de salas públicas para qualquer pessoa entrar. Quem prefere jogar só com quem recebe o código escolhe **Privada**, e a mesa lembra essa escolha nas próximas salas.

## [0.103.0] - 2026-11-01

### Novo

- **Tela acesa durante a partida.** No celular e no tablet, a tela não apaga mais sozinha enquanto os outros jogadores pensam: a mesa pede ao aparelho para mantê-la acesa enquanto a partida (ou a mesa livre) está aberta e solta ao sair. Para desligar, use **Menu → Opções → Jogo → Manter a tela acesa**.
- **Vibrar na sua vez.** O celular dá uma vibração curta quando o seu turno começa, quando você precisa bloquear e quando chega uma decisão sua no turno de outro jogador, como escolher um alvo. Assim dá para jogar com o som desligado sem perder a vez. Vale onde o aparelho deixa o navegador vibrar (no iPhone, não). Para desligar, use **Menu → Opções → Jogo → Vibrar na sua vez**.

### Mudou

- **Escolhas de cartas no celular numa fileira só.** No celular, em pé ou deitado, as janelas que pedem para escolher cartas (descartar, sacrificar, buscar uma carta, ver o cemitério e o exílio, olhar a mão revelada) mostram as cartas numa fileira só, que rola de lado, em vez de empilhar várias linhas e empurrar os botões para fora da tela. A borda escurece do lado em que ainda há cartas, e marcar uma carta não faz a fileira voltar ao começo. Os botões de confirmar e cancelar ficam sempre à vista embaixo, também nas janelas sem cartas e na ordem dos gatilhos. No computador, nada muda.

## [0.102.0] - 2026-11-01

### Novo

- **Focar num oponente.** Cada oponente ganhou um botão ⤢ (no Commander, no cabeçalho do campo dele, ao lado de **Só este** e **Ocultar**; no 1x1, ao lado do retrato do oponente) que abre o campo dele em tela cheia: as permanentes em tamanho grande, todas à vista sem precisar rolar, com a vida, as cartas na mão, os marcadores, o dano de comandante, a zona de comando, o grimório, o cemitério e o exílio. Os nomes dos outros oponentes ficam no alto para trocar o foco sem fechar, e **Fechar** (ou Esc) volta à mesa. A tela é só para olhar: tocar numa carta mostra a carta, e o cemitério e o exílio abrem a lista como na mesa. Se chegar uma decisão sua enquanto você olha (ser atacado, responder a uma mágica, o seu turno), uma faixa dourada avisa ali mesmo, com **Voltar à mesa**, sem tirar a vista do oponente.

### Corrigido

- **Botões dos campos dos oponentes no celular.** No Commander pelo celular, os botões de cada oponente (**Só este**, **Ocultar** e o novo ⤢) ficavam escondidos atrás das pilhas no alto do campo. Agora ficam no canto de baixo do campo de cada um.

## [0.101.0] - 2026-11-01

### Novo

- **Jogar de novo.** Quem já jogou encontra no alto da tela inicial o deck da última partida em destaque, com a arte dele, o resumo da partida (por exemplo, "Commander · 4 jogadores · computadores aleatórios") e o botão **Jogar de novo**, que começa outra partida igual com um toque. O título "Como jogar:" saiu: quem joga pela primeira vez vai direto para a escolha dos decks.
- **Tapete com a arte do deck.** Atrás do campo de cada jogador aparece agora a arte de capa do deck dele, bem escura e desfocada, sumindo nas bordas, como um tapete de mesa. Ela dá clima à partida e mostra de quem é cada lado sem tirar o destaque das cartas. Vale no 1x1 e no Commander com vários jogadores; quem não tiver arte de capa conhecida fica com o fundo de sempre. Para desligar, use **Menu → Opções → Aparência → Tapete com a arte do deck**.

### Mudou

- **Escolha de deck primeiro no celular.** No celular, o formato, os oponentes, o número de jogadores e os decks dos computadores ficam resumidos numa linha ("Partida: Commander · 4 jogadores · computadores aleatórios"), e os decks aparecem logo abaixo. Toque em **Mudar** para abrir os ajustes. Contra outra pessoa, os ajustes já vêm abertos, porque é lá que se escolhe a sala.
- **Cabeçalho mais limpo.** O alto da tela inicial e de Meus decks ficou só com as abas, a conta e dois botões pequenos: **Novidades** virou um ícone, com o ponto dourado quando há versão nova (a versão aparece dentro do painel), e o novo botão **⋯** reúne **Enviar sugestão ou erro** e o **Tema da mesa**.
- **Cartas maiores quando uma fileira está vazia.** Quando um lado do campo ainda não tem criaturas (só terrenos e outras permanentes), ou só tem criaturas, a fileira que tem cartas passa a usar a altura toda daquele lado: no começo da partida, os terrenos aparecem do tamanho das criaturas, e as criaturas sem nada atrás ficam até 60% maiores. Quando a outra fileira ganha a primeira carta, as duas voltam ao tamanho de sempre.

## [0.100.0] - 2026-11-01

### Novo

- **Minhas partidas.** Quem joga com a conta conectada tem agora a página **Minhas partidas**, no menu da conta (a sua foto, no alto da tela). Ela lista cada partida com a data, o formato, o deck que você usou, os oponentes, o resultado, os turnos e quanto durou, e mostra os seus números: partidas, vitórias, taxa de vitória, duração média e a sequência atual, além da taxa por deck, por formato e contra o computador ou contra pessoas. Dá para filtrar pelos últimos 7 dias, 30 dias ou 3 meses, pelo formato e pelo deck. Cada deck conta pelo deck salvo, então editar a lista não começa outra contagem. Entram as partidas jogadas com a conta conectada a partir desta versão, contra o computador e em salas; uma partida que caiu sem ninguém voltar aparece na lista como **Sem vencedor**, mas fica fora dos números. Só você vê a página, e apagar a conta desfaz na hora a ligação com as suas partidas. A política de privacidade foi atualizada para explicar isso.

### Corrigido

- **Nomear entre poucas cartas volta a ser com botões.** Quando a carta pede um nome e as opções são poucas, a escolha volta a mostrar um botão para cada nome, como antes, em vez da busca. A busca só aparece quando a lista é grande demais para caber na tela (100 nomes ou mais), como ao nomear qualquer carta do jogo.

# Novidades da mesa no PC

As mudanças que você sente na mesa no PC (o aplicativo para Windows e Linux). O número de cada versão é o mesmo da mesa do navegador; uma versão aparece aqui quando traz alguma coisa para a mesa no PC.

## [0.277.0] - 2026-12-04

### Novo

- **Tirar alguém da sala.** Quando quem criou a sala, na mesa do navegador, tira você dela, a mesa volta à tela inicial com o aviso "Você saiu da sala", e você pode entrar de novo pelo código ou pelo convite.

### Mudou

- **Bot no lugar de computador.** Onde a mesa falava do oponente controlado pela IA como "computador", agora diz "bot": Jogar contra bots na tela inicial, Deck do bot, Completar com bots na sala, as partidas contra bots na lista de Salas e o aviso de mesa parada. "Computador" continua só quando fala do aparelho.

## [0.274.0] - 2026-12-04

### Mudou

- **Com o servidor cheio, só o computador espera.** Quando muitas partidas contra o computador acontecem ao mesmo tempo, os computadores pensam alguns de cada vez, em vez de todos juntos: eles podem demorar um pouco mais para jogar, mas as partidas entre pessoas e os cliques na mesa não ficam lentos por causa deles, e o computador não joga pior por ter esperado.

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

## [0.269.0] - 2026-12-03

### Mudou

- **Computador mais rápido com o servidor cheio.** Quando o servidor está movimentado ou cheio, o computador pensa menos em cada jogada: as partidas andam mais rápido para todos, e ele fica um pouco mais fraco até o movimento baixar. Quem joga com a conta conectada continua com um oponente mais forte. A página de avisos (o botão Avisos da tela inicial) diz quando isso está valendo.
- **Turnos longos do computador.** Num turno em que o computador já pensou mais de 5 segundos (com a mesa cheia de permanentes, por exemplo), ele joga o resto do turno no modo mais rápido, para a partida não ficar parada esperando. Ele também não faz mais pausas entre as fases do turno: o ritmo das jogadas fica com a mesa.

## [0.268.0] - 2026-12-03

### Novo

- **Avisos e estado do servidor na tela inicial.** Ao lado de Novidades, o botão Avisos mostra quantos avisos e comunicados da Mesa de Duelo você ainda não viu, e a faixa ao lado diz como o servidor está agora: Tranquilo (verde), Movimentado (amarelo) ou Cheio (vermelho), com o que esperar das partidas. Os dois abrem no navegador a página de avisos, com os avisos, a explicação do estado e os melhores horários para jogar.
- **Aviso fixado na vitrine.** Quando há um aviso importante fixado, ele aparece primeiro na vitrine de novidades da tela inicial; clicar nele abre a página de avisos.

## [0.267.1] - 2026-12-03

### Corrigido

- **Números grandes abreviados na mesa.** Poder e resistência, lealdade, marcadores, vida, mana na reserva, dano de comandante e os números que sobem dos golpes agora aparecem abreviados quando passam de mil (1,5k, 196k, 1,9M), em vez de esticar o selo para fora da carta. O número inteiro aparece ao passar o mouse e no inspetor. Acima de 999 milhões, a mesa mostra "999M+", e o jogo continua contando o valor de verdade.

## [0.261.0] - 2026-11-29

### Corrigido

- **Dano de comandante parado em jogador eliminado.** O contador de dano de comandante de quem já foi eliminado continuava em alerta, vermelho e pulsando, chamando a atenção para quem já saiu da partida. Agora ele fica neutro, só com o valor.

## [0.257.0] - 2026-11-26

### Novo

- **Preço da carta nos detalhes.** Ao abrir os detalhes de uma carta, aparece o menor preço dela em reais na LigaMagic, entre todas as edições, com a data da cotação: "A partir de R$ 9,84 na LigaMagic · 26/11/2026". Com o mouse em cima do valor, uma dica explica de onde ele vem. Cotação com mais de 30 dias aparece apagada, como antiga; fichas e cartas ainda sem cotação ficam sem preço.

## [0.256.0] - 2026-11-25

### Mudou

- **Bichos só com a criatura deles.** O esquilo, o rato, a aranha e o morcego atravessam a mesa apenas quando entra em jogo uma criatura do tipo deles; não passam mais sozinhos, de vez em quando, na virada do turno.

## [0.255.0] - 2026-11-25

### Mudou

- **Girar e inclinar a mesa à vontade.** No lugar dos quatro ângulos prontos, a mesa gira livre em volta do meio até 90° para cada lado e inclina da vista de sempre até olhar de cima: arraste com o botão do meio do mouse (a roda apertada), ou use Q e E para girar. O 0 volta à vista padrão, e o botão da vista no alto mostra o giro, com setas para girar. Nas opções, o giro com que a partida começa.
- **Zoom mais amplo.** A roda do mouse agora aproxima bem mais, até ler uma carta no campo, e afasta mais, para ver a mesa inteira girada ou de cima.
- **Virar e desvirar com som.** As permanentes viram e desviram mais devagar, num giro que dá para acompanhar, e cada virada soa baixinho como papel deslizando no feltro. Quando várias terras viram juntas para pagar, o som não embola, e o desvirar do começo do turno toca um som só para todas.

### Corrigido

- **Permanentes apertadas uma sobre a outra.** Com o campo cheio e as cartas se apertando na fileira, cada carta agora se inclina de leve e fica por cima da vizinha da direita, como cartas espalhadas na mesa, em vez de uma atravessar a outra. A fileira continua rente ao feltro, sem subir.
- **Montes de fichas baixos.** Um monte grande de fichas iguais (40 Tesouros, por exemplo) não vira mais uma torre: fica baixo, como um maço de cartas, e as cartas vizinhas passam por cima dele sem levantar a fileira.

## [0.252.0] - 2026-11-25

### Novo

- **Zoom e ângulo da câmera na partida.** A roda do mouse aproxima e afasta a mesa na direção do ponto sob o mouse (as teclas + e − também, pelo meio da tela), até um limite de perto e de longe que não deixa a vista sair da mesa. A tecla V troca entre quatro ângulos prontos, com uma transição suave: o padrão, pela esquerda, pela direita e de cima, que mostra melhor o campo dos oponentes no Commander (Shift+V volta). O 0 volta à vista padrão. O botão com a câmera na barra do alto mostra o ângulo de agora e abre uma lista com os ângulos, o zoom e a volta à vista padrão, cada um com a sua tecla. Em qualquer vista, a sua mão, a pilha e o seu comandante ficam no mesmo lugar da tela, os retratos dos oponentes acompanham o lugar deles (sem sair da tela), e os cliques, o arrasto, as setas de alvo e os selos continuam certos; os efeitos que mexem na câmera partem da vista escolhida e voltam para ela. O ângulo e o zoom ficam guardados para a próxima partida.
- **Atalhos de teclado no menu da partida.** O menu da partida ganhou o item Atalhos de teclado, que abre a mesma lista do "?", agora com os atalhos da câmera.
- **Opções com abas, como num jogo.** O link Opções da tela inicial abre uma janela grande com abas do lado: Imagem (a qualidade dos efeitos com setas, os efeitos contínuos nas permanentes, menos movimento nas telas e as Cartas da mesa), Som (o volume num deslizante e os sons da interface), Mesa (o ângulo e o zoom em que a partida começa), Teclado (todos os atalhos da partida) e Conta e relatos. Cada opção tem o nome, uma explicação curta e vale na hora.
- **Sons da interface.** Um toque baixo ao passar o mouse nos botões e ao clicar, e um som ao abrir e fechar as janelas e ao responder uma pergunta, no volume dos efeitos. Dá para desligar em Opções, aba Som.

### Mudou

- **Arte da capa com cara de pintura.** Na tela inicial, a arte do seu deck ocupa boa parte da tela, bem maior que a imagem que vem da carta, e por isso aparecia borrada e com quadradinhos. Agora ela passa por um filtro de pintura: as áreas viram pinceladas lisas de contorno nítido, com uma trama de tela leve por cima, e a capa lê como a capa de um jogo, não como uma foto esticada. As cores, a deriva lenta da arte e as luzinhas continuam iguais. O filtro roda uma vez para cada arte, na troca de deck (as últimas ficam guardadas), e não pesa na tela inicial, nem com os efeitos no Leve.
- **Jogar online e Meus decks com o visual das outras telas.** No lugar da cor chapada, um fundo com uma luz quente que respira devagar e uma poeira dourada subindo; o cabeçalho tem o Voltar, a etiqueta dourada e o título em branco; as salas e os decks ficam em linhas de cantos quase retos, com selos no mesmo estilo; as escolhas lado a lado (duração, sala pública ou privada) marcam a escolhida com o filete dourado. As telas do menu passam de uma para a outra aparecendo do escuro, e os campos de texto, as caixas de marcar, os deslizantes e as listas abertas ganharam o mesmo acabamento em todo lugar.
- **Partida com o visual das janelas.** As pílulas do alto, os selos dos assentos, a caixa de ação e os painéis da mesa ficaram de cantos quase retos; o botão principal ganhou a base de tecla que afunda ao apertar; o menu da partida, a janela de zona, o histórico, a escolha do nível de passar e o "Atacar quem?" ganharam o filete dourado no alto. O menu da partida e a janela de zona agora entram e saem com movimento e som, como as perguntas.

## [0.251.0] - 2026-11-24

### Novo

- **Vitrine de novidades na tela inicial.** Na coluna da tela inicial, abaixo dos botões, uma vitrine mostra as novidades da versão mais nova, uma de cada vez: a imagem de como ficou na mesa, o título e o começo do texto. Ela troca sozinha a cada poucos segundos e para enquanto o mouse está em cima, e os pontinhos embaixo levam direto a cada novidade. Clicar abre o painel Novidades. As imagens ficam guardadas para abrir sem internet, e numa janela baixa, sem espaço, a vitrine some.

## [0.249.0] - 2026-11-24

### Mudou

- **Partida mais leve em placa de vídeo integrada.** Com os efeitos no Automático, quando os quadros continuam caindo mesmo com os efeitos já no Leve, a mesa passa a ser desenhada em menos pixels e ampliada sem perder o contorno, um degrau por vez; os botões, os textos e os painéis continuam nítidos. Numa placa integrada, a partida foi de uns 30 para uns 54 quadros por segundo. Com Alto, Médio ou Leve escolhidos, e a cada partida nova, a mesa volta à resolução cheia. O tampo da mesa também ficou mais leve para a placa, com o mesmo visual.

## [0.247.0] - 2026-11-24

### Mudou

- **Tela inicial e janelas com outro visual, mais leve.** No lugar dos cantos cortados e da letra condensada em caixa alta da versão anterior: painel chapado com um filete dourado em cima, cantos quase retos, títulos em branco e a letra de sempre nos botões. Os botões ganharam uma base um tom mais escura, como uma tecla; com o mouse em cima, o dourado brilha e os outros ganham o filete dourado, e ao apertar o botão afunda. O contorno claro do foco do teclado continua.

## [0.246.0] - 2026-11-24

### Mudou

- **Tela inicial e janelas com visual novo.** Botões, painéis e campos ganharam um visual mais moderno e limpo, com cara de jogo: cantos cortados em reta em vez de arredondados, letra condensada em caixa alta nos botões e títulos, e uma barra dourada antes do título de cada janela. Vale na tela inicial (Jogar contra o computador, Jogar online, Meus decks, formato e deck do computador, Novidades, Opções e o aviso de versão nova) e em todas as janelas: as perguntas da partida, a sala de espera, Relatar um problema, Meus relatos, Novidades, os decks e a atualização necessária. Com o mouse em cima, o botão ganha um filete e um brilho dourados; navegando pelo teclado, um contorno branco mostra o botão escolhido.

## [0.245.0] - 2026-11-24

### Novo

- **Números do que a carta conta.** A carta que depende de uma contagem ganha um selo com o número: o Terror Tolariano mostra na mão quantas mágicas instantâneas e feitiços há no seu cemitério (e quanto ele fica mais barato), a Combustion Technique as Lições, o Tarmogoyf os tipos de carta nos cemitérios, e os deuses de Theros a devoção, com o disco da cor e o mínimo ("3/5"), que fica verde quando já vale. O selo aparece na carta da mão, da pilha, do campo e da zona de comando, só quando o número muda o que a carta faz (o desconto do próprio Terror Tolariano some depois que ele entra no campo), e a carta vista de perto explica o número por extenso.

### Corrigido

- **Mágica do oponente à vista na pilha.** Quando o computador (ou outro jogador) conjurava uma remoção e você passava a prioridade sozinho, a mágica resolvia sem aparecer na pilha e a criatura sumia sem o efeito de sair do campo. Agora a mesa mostra a mágica na pilha, com a mira no alvo, por pouco mais de um segundo, e só então ela resolve e a criatura racha e queima (ou é exilada). Vale também para as habilidades e os gatilhos com alvo, como a criatura que destrói outra ao entrar. As suas mágicas passam mais rápido, e com muitas jogadas seguidas a mesa encurta a espera para não ficar atrás do jogo.

## [0.244.0] - 2026-11-24

### Novo

- **Botão de atualizar na tela inicial.** Ao lado da versão, no canto de baixo da tela inicial, aparece "Atualizar para" e o número da versão nova assim que ela sai: a mesa fecha, abre de novo e já entra atualizada. O botão continua lá mesmo depois de fechar o aviso com "Depois". Sem versão nova, o botão vira "Procurar atualização", que confere na hora e diz se a mesa está em dia.

## [0.243.0] - 2026-11-23

### Novo

- **Carta à vista na hora de pagar.** Ao conjurar, a carta que saiu da mão não some mais: ela fica grande logo acima da caixa "Pague", com o custo em símbolos em cima, e cada símbolo pago se apaga, ficando aceso só o que falta. Com a pilha aberta, a carta fica ao lado dela, sem cobri-la. Clicar na carta abre a carta de perto. Ela também aparece enquanto se escolhe um custo que não é mana (descartar, sacrificar, pagar vida) ou os alvos da mágica, e, se você desistir, volta voando para o lugar dela na mão.
- **Permanente acesa ao pagar uma habilidade.** Pagando a habilidade de uma permanente que já está no campo, é ela que acende em dourado, no lugar dela, em vez de aparecer uma cópia junto da caixa.
- **Arte ondulando no enjoo de invocação.** Enquanto a criatura está com enjoo de invocação, a ilustração dela ondula bem de leve, como um reflexo na água, junto das estrelinhas que giram sobre a carta. O nome, o texto e o poder e a resistência ficam parados e legíveis. Vale para as criaturas de todos os jogadores, e quando o enjoo passa a ondulação se acalma aos poucos até parar, junto da saída das estrelinhas. Desligar os efeitos contínuos (ou usar os efeitos leves) tira a ondulação junto com o giro das estrelinhas.
- **Carta desenhada enquanto a imagem chega.** Em vez do cartão cinza só com o nome, a carta que ainda não tem imagem aparece desenhada na cor dela, com o nome, o custo, o tipo, o texto em português e o poder e a resistência: dá para jogar lendo a carta enquanto a imagem baixa.
- **Cartas da mesa nas Opções.** Em Opções › Aparência, o interruptor Cartas da mesa troca os terrenos básicos e as staples (Sol Ring, Command Tower, Arcane Signet, Swiftfoot Boots, Lightning Greaves, Rhystic Study e Commander's Sphere) pela arte feita para a mesa, que já vem dentro do aplicativo. Começa desligado, e a arte escolhida no deck continua valendo.

### Mudou

- **Carta que dá para usar com borda azul.** A carta que você pode jogar ou usar agora (na mão, no campo, no exílio, no cemitério, na zona de comando ou o companheiro) ganha uma borda azul firme e um halo curto em volta, que respira devagar, no lugar do brilho forte que corria pela borda e entrava na carta. Com o mouse em cima, ela acende um pouco mais e sobe. Na mão, as que não dá para jogar ficam só um pouco mais escuras.
- **Mão mais fácil de ler.** As cartas da sua mão aparecem com as cores da carta impressa, sem a luz, o reflexo e o brilho da mesa por cima, e o branco da moldura e da caixa de texto volta a ser branco: o texto fica nítido. O leque inclina metade do que inclinava, e nada mais passa por cima da carta, só a borda azul de fora.
- **Mão mais baixa.** Parada, a sua mão fica mais baixa, com a parte de baixo das cartas fora da tela, e sobra mais campo à vista. Com o mouse na mão, ela sobe até as cartas aparecerem quase inteiras, e a carta debaixo do mouse cresce inteira na tela, como antes. Quando a escolha é sobre as cartas da mão (descartar, mulligan, revelar, escolher da mão), a mão sobe inteira sozinha enquanto a escolha estiver aberta.
- **Imagens das cartas mais rápidas.** As imagens do seu deck (e as do deck do computador) começam a baixar já na sala de espera e no mulligan, e as cartas da mão e do campo passam na frente do cemitério e do exílio. Cada carta mostra primeiro uma imagem pequena, trocada pela nítida quando ela chega, mais imagens baixam ao mesmo tempo pela mesma conexão, e quando o servidor de imagens demora a mesa busca direto no Scryfall em vez de esperar.
- **Terrenos básicos na série Nyx.** Planície, Ilha, Pântano, Montanha e Floresta aparecem com a arte cheia da série Nyx de Theros Além da Morte, também no lugar da impressão em português. A arte escolhida no deck continua valendo.
- **Pilha mais calma.** A carta do topo da pilha troca as chamas de luz, os raios girando, o ar tremendo e as luzes correndo pela borda por um contorno fino num degradê de três tons da cor dela (dourado nos gatilhos), que dá uma volta a cada 10 segundos, com um brilho curto junto da borda. Quando dá para responder a uma mágica do oponente, o contorno gira duas vezes mais rápido e brilha um pouco mais. As cartas de baixo ficam sem brilho, as partículas que sobem são poucas e pequenas, e a onda ao chegar e ao resolver continua. No painel da pilha, a moldura fica fixa e só acende, respirando devagar, quando dá para responder.
- **Zona de comando fora do campo.** O comandante que está na zona de comando não fica mais deitado dentro do campo, do tamanho das permanentes: ele vai para fora da borda, ao lado do retrato e da vida do jogador, menor e um pouco inclinado, como uma carta em exposição. Colado embaixo dele, um selo com a coroa e a taxa de comandante ("+2", "+4"; sem taxa, só a coroa). A coroa no canto da carta fica só para o comandante no campo. Vale para você e para os oponentes, no duelo e no Commander de 3 ou 4 jogadores; clicar, ver de perto e conjurar o comandante continuam iguais.
- **Novidades só da mesa no PC.** O painel Novidades da tela inicial mostra só o que muda na mesa no PC, sem as novidades da mesa do navegador e sem o selo "Mesa no PC" em cada item. O "ver em imagens" abre a página Novidades em imagens já na aba Mesa no PC.

### Corrigido

- **Fichas com arte mesmo quando a coleção da carta não tem a ficha.** Algumas fichas entravam cinza, sem arte, porque a coleção da carta que as criou não tinha a imagem delas (como os Cidadãos de Icatian Town e os Thopters de Hangarback Walker da Kaladesh Inventions). Agora elas aparecem com a arte da mesma ficha, tirada da coleção mais recente que a imprimiu.
- **Fichas sem arte.** A ficha que chegava sem imagem ficava cinza, com o nome em inglês ("Goblin Token"). Agora a mesa acha a arte pelo nome da ficha e, quando não há arte, desenha a ficha na cor dela, com o nome e o tipo em português ("Goblin", "Criatura Ficha — Goblin"), as palavras-chave e o poder e a resistência.

## [0.241.0] - 2026-11-23

### Mudou

- **Setas de energia.** As setas de alvo, de ataque e de bloqueio viraram feixes de energia curvos, na cor de cada uma: a que segue o mouse ao escolher um alvo leva pulsos correndo até a ponta, e as paradas têm uma luz passando devagar, com a ponta de flecha brilhante no lugar da fita tracejada.
- **Cartas menos estouradas.** Menos luz e brilho sobre as cartas: o branco da moldura e da caixa de texto não estoura mais, o reflexo ficou mais fosco e as setas não apagam a carta que passa embaixo delas.
- **Aura menor nas cartas que dá para usar.** O brilho em volta das cartas que você pode jogar ou usar agora ficou colado à borda, mais fino e mais fraco, sem vazar para as cartas vizinhas.
- **Mais espaço para as cartas viradas.** Com o campo cheio, a fileira de terrenos (e a das criaturas) se estica para o lado da mesa sem grimório e cemitério antes de apertar as cartas, então as viradas ficam lado a lado em vez de uma por cima da outra.
- **Pilha maior.** A carta do topo da pilha ficou bem maior no painel da direita, para dar para ler o texto dela sem abrir os detalhes.

### Corrigido

- **Escolher as cartas do fundo depois do mulligan.** Depois de um mulligan, tocar nas cartas da mão para escolher as que vão para o fundo do grimório não fazia nada; agora cada toque marca (ou desmarca) a carta, e as que dá para escolher acendem.


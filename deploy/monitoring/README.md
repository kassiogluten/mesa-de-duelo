# Monitoramento

O `docker-compose.yml` sobe, junto do jogo:

| Serviço | O que faz | Público? |
|---|---|---|
| `prometheus` | Coleta as métricas a cada 15 s e guarda 30 dias (até 2 GB). | Não |
| `grafana` | Mostra o painel **Mesa de Duelo**, já configurado. | Sim, com login |
| `cadvisor` | Mede CPU, memória e rede de cada container do servidor. | Não |

A ponte expõe as métricas em `http://bridge:7171/metrics` e um teste de vida em `/health`. O nginx só repassa `/ws` e `/api/relatos`, então esses endereços ficam visíveis apenas na rede interna dos containers.

Consumo aproximado: Prometheus 150–300 MB de RAM, Grafana ~100 MB, cAdvisor ~50 MB.

## Colocar no ar no Coolify

1. Em **Environment Variables**, defina `GRAFANA_ADMIN_PASSWORD` (obrigatória: sem ela o deploy falha de propósito, para o Grafana nunca subir com a senha padrão). Opcionais: `GRAFANA_ADMIN_USER` (padrão `admin`) e `GRAFANA_ROOT_URL` (a URL pública do Grafana).
2. Em **Domains**, dê um domínio ao serviço `grafana` apontando para a porta 3000, por exemplo `https://grafana.seudominio.com:3000`. Não ponha domínio em `prometheus`, `cadvisor` nem `bridge`.
3. Faça o deploy. O painel abre direto na tela inicial do Grafana (pasta **Mesa de Duelo**).

O serviço `cadvisor` roda com `privileged: true` e `devices: ["/dev/kmsg"]`: sem isso, o Docker do servidor (cgroup v2) só deixava ler a máquina inteira (`id="/"`) e os gráficos da seção **Containers do servidor** ficavam vazios. Se continuarem vazios, confira no Prometheus se `container_cpu_usage_seconds_total` traz as etiquetas `container_label_com_docker_compose_service`.

## O painel

- **Agora**: jogadores conectados, conexões abertas (inclui quem está só no lobby), partidas em andamento, salas aguardando, jogadores reconectando e há quanto tempo a ponte está no ar.
- **Uso ao longo do tempo**: jogadores e partidas por formato (Pauper, Commander, livre) e modo (contra a IA ou em rede), partidas iniciadas e encerradas por hora (concluídas ou abandonadas) e duração média.
- **Custo das partidas**: quantos núcleos cada tipo de partida usa (contra a IA ou em rede, por pessoas na mesa) contra a CPU da ponte inteira, núcleos por partida em jogo (2 núcleos divididos por ele dão quantas partidas a máquina aguenta), CPU média de uma partida inteira e as vagas ocupadas (o que a fila vai contar) com as partidas na tela final.
- **Como se joga**: tamanho das mesas (quantos jogadores, contando o computador), parte das partidas abandonadas por formato, jogos terminados por hora, turnos por jogo, por que os jogadores perdem (vida, comandante, grimório, veneno, carta, concessão) e quanto as pessoas vencem do computador, por estilo.
- **Cartas e pedidos recusados**: acerto do cache de cartas do servidor, cartas que precisaram do Scryfall e as falhas dele, e pedidos recusados por motivo (deck inválido, sala que não existe, IP bloqueado por códigos errados, recusa, falha inesperada) e por pedido.
- **Ponte**: memória da JVM contra o limite `-Xmx`, CPU, pausas de coleta de lixo, tempo para publicar o estado das partidas (acima de 50 ms a mesa atrasa), mensagens e erros, threads.
- **Relatos dos jogadores**: relatos recebidos por hora (sugestão ou erro, com ou sem a partida), recusados por motivo, o espaço ocupado no volume `feedback-data` e quantos estão guardados.
- **Containers do servidor**: CPU, memória e rede de cada serviço. O seletor **Projeto** no topo filtra o projeto do Coolify quando há outros apps no mesmo servidor.

## Métricas da ponte

| Métrica | Tipo | Etiquetas |
|---|---|---|
| `mesa_ws_connections` | atual | |
| `mesa_players_connected`, `mesa_players_reconnecting` | atual | |
| `mesa_sessions` | atual | `format`, `mode` (`ia`/`rede`), `state` (`jogando`/`encerrada`/`aguardando`; até dezembro de 2026 a tela final contava em `jogando`) |
| `mesa_capacity_occupied` | atual | vagas ocupadas: partidas em jogo e salas aguardando, fora a tela final |
| `mesa_match_cpu_used_seconds_total` | contador | `format`, `mode`, `players` (pessoas na mesa, `1` a `4` ou `5+`): CPU das partidas somada enquanto jogam, pela amostragem do JFR (o jogo e as threads da IA) mais o estado montado; desligue com `-Dmesa.cpuPartida=false` |
| `mesa_idle_closed_total` | contador | `reason` (`tela-final`/`ia-sem-jogada`/`sala-parada`/`removido`): partidas fechadas ou assentos tirados por inatividade |
| `mesa_bots_weight` | atual | `weight` (`pesado`/`medio`/`leve`): partidas em jogo com bots em cada peso, contando o teto do turno |
| `mesa_bots_turn_capped_total` | contador | turnos em que o pensamento dos bots passou de 5 s e o resto do turno foi leve |
| `mesa_bots_turn_permits` / `mesa_bots_turn_thinking` / `mesa_bots_turn_queued` | atual | vez de pensar dos bots: quantas decisões de computador podem acontecer ao mesmo tempo, quantas acontecem agora e quantos bots esperam a vez |
| `mesa_bots_turn_wait_seconds` | resumo (p50, p95) | espera de cada decisão de bot pela vez de pensar |
| `mesa_bots_turn_overflow_total` | contador | decisões que esperaram mais de 30 s pela vez e pensaram sem ela (deveria ficar em zero) |
| `mesa_match_cpu_seconds` | resumo | `format`, `mode`, `players`: CPU de cada partida inteira, anotada quando a série acaba |
| `mesa_matches_started_total` | contador | `format`, `mode`, `players` |
| `mesa_matches_ended_total`, `mesa_match_duration_seconds` | contador, tempo | `format`, `mode`, `outcome` (`concluida`/`abandonada`) |
| `mesa_games_finished_total` | contador | `format`, `mode` (cada jogo de uma melhor de três) |
| `mesa_game_turns` | distribuição | `format`, `mode` (turnos de cada jogo) |
| `mesa_games_losses_total` | contador | `format`, `mode`, `reason` (`vida`/`comandante`/`grimorio`/`veneno`/`efeito`/`vitoria-alternativa`/`concedeu`/`empate`) |
| `mesa_games_vs_computer_total` | contador | `format`, `mode`, `style` (estilo do computador), `result` (`humano`/`computador`/`empate`) |
| `mesa_requests_rejected_total` | contador | `request` (o pedido; `partida` para as ações dentro dela, `invalido` sem tipo), `reason` (`deck`/`sala-inexistente`/`bloqueado`/`recusado`/`falha`) |
| `mesa_rooms_code_blocked_total` | contador | (buscas e códigos recusados por excesso de códigos errados do mesmo IP) |
| `mesa_cartas_hits_total`, `mesa_cartas_misses_total`, `mesa_cartas_scryfall_total`, `mesa_cartas_scryfall_failures_total` | contador | (cache de dados das cartas) |
| `mesa_ws_messages_received_total`, `mesa_ws_messages_invalid_total`, `mesa_tick_errors_total` | contador | |
| `mesa_tick_seconds` | tempo | |
| `mesa_feedback_received_total` | contador | `kind` (`sugestao`/`erro`), `attached` (com a partida) |
| `mesa_feedback_rejected_total` | contador | `reason` (`invalido`/`grande`/`limite`/`disco`/`erro`) |
| `mesa_feedback_bytes`, `mesa_feedback_files` | atual | |
| `jvm_*`, `process_*`, `system_cpu_usage` | JVM e processo (Micrometer) | |

Para conferir localmente com a ponte rodando: `curl http://127.0.0.1:7171/metrics`.

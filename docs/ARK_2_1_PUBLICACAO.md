# GameCycle 2.1 — ARK Companion / Stage 8 + Weekly
Data: 23/12/2026. Atualização incremental preparada a partir dos arquivos da main atual do GitHub. Produção não alterada.

## Entregas
- Home: jogos em primeiro lugar e "This week" abaixo; slides Verda e ARK, troca a cada 12 segundos, controles manuais e pausa; respeita redução de movimentos e pausa ao interagir.
- Verda: preservados os horários, seleção de fuso, dados e scripts existentes. Nenhuma alteração no dashboard ou API.
- ARK Overview: quatro imagens reais contextualizadas, degradê e identidade visual existente; links externos e créditos.
- Diretório oficial de ASA: ativado no código da versão, inclusive para preview; cache por localização de borda da Cloudflare e em memória, estado stale/unknown, atualização de dois minutos com aba visível (não representa disponibilidade ou ping real do usuário).
- Histórico continua desabilitado, sem banco ou coleta novos.
- Community Crunch: feed Steam oficial do ASA (app 2399830); filtra títulos Community Crunch, escolhe a edição mais recente; texto resumido por regras de temas, mapas, multiplicadores e datas quando reconhecíveis. Não utiliza IA paga nem copia matérias inteiras. O resumo inicial da edição 536 é editorial, baseado no anúncio do publisher. Edições seguintes podem apresentar somente destaques temáticos (não são leitura editorial completa). Link da fonte em cada edição.
- Cron sábado 08h Brasília (11h UTC). KV preserva última edição válida, sem regressão a edição antiga se o feed falhar. Primeira edição embutida como fallback; se KV não for ligado, a automação não funciona.
- Créditos não concedem licença. As imagens de inventário, sessão e artefato são capturas de terceiros, a sessão é ilustrativa (aba unofficial), demais imagens de divulgação da Wildcard. Revisar permissões antes de monetizar ou substituir por capturas próprias; imagens externas podem ser bloqueadas ou mudar. Não se presume autorização do publisher para a redistribuição comercial do diretório de servidores.

## Etapa 1 — Criar uma branch a partir da main atual
GitHub: https://github.com/lucaseduardo94/gamecycle.app
1. Verifique que a branch selecionada é main e que a 2.0 está publicada.
2. Seletor de branch > digite gamecycle-2-1 > Create branch ... from main.
3. Se a main mudou depois de 23/12/2026, confira diferenças antes de substituir arquivos.
4. Descompacte o ZIP em uma pasta local. NÃO envie o próprio ZIP nem a pasta que o contém.
5. Na raiz da branch gamecycle-2-1: Add file > Upload files. Arraste os CONTEÚDOS da pasta extraída mantendo hierarquia. Se o navegador não aceitar pastas, envie os arquivos da raiz e os arquivos de functions/api, docs e tests separadamente a partir das respectivas pastas no GitHub; não os coloque todos na raiz.
6. Confira antes de confirmar: index.html, landing.css, weekly-news.js, ark.html, ark-companion.css, ark-servers.js, gamecycle-worker.js, wrangler.jsonc, _routes.json, CREDITS.txt na raiz; ark-news.js E ark-servers.js em functions/api; testes em tests; este guia em docs.
7. Commit directly to gamecycle-2-1 com mensagem "GameCycle 2.1 — server browser and weekly news".

## Etapa 2 — Ativar automação semanal (obrigatório para o Crunch atualizar)
1. Cloudflare dashboard > Armazenamento e bancos de dados > Workers KV (ou KV).
2. Create namespace. Nome sugerido: gamecycle-ark-news. Se já existir, reutilize esse namespace.
3. Copie o ID do namespace, não um token de API.
4. No GitHub, branch gamecycle-2-1, abra wrangler.jsonc e clique no lápis Edit.
5. Imediatamente antes da linha "triggers": { acrescente este bloco (substituindo COPIE_O_ID pelo ID do namespace real):
   "kv_namespaces": [
     {"binding": "ARK_NEWS", "id": "COPIE_O_ID"}
   ],
6. Commit changes na branch gamecycle-2-1. Não coloque o ID no bloco previews: a prévia propositalmente usa a edição inicial sem escrever no KV de produção.
7. Cron já está declarado no wrangler.jsonc, fora de previews. Não adicione outro cron manualmente.
8. A edição 536 aparecerá imediatamente. A primeira busca agendada será no sábado seguinte ao deploy, às 08:00 (Brasília). Se não houver Crunch novo, mantém a edição anterior; se a consulta falhar, mantém o registro e tenta novamente no próximo sábado. O KV deve estar ligado antes do merge.

## Etapa 3 — Prévia
1. Compare & pull request; base main, compare gamecycle-2-1.
2. Aguarde o status do último commit (Cloudflare Workers Builds) verde. Abra o link Preview do bot. Não use uma versão anterior.
3. Na home, confira "This week" abaixo dos jogos; escolha ARK, teste Play/Pause e escolha World of Verda. Conferir horários e fuso.
4. Abra ARK, confira quatro imagens e navegue aos módulos. Acesse Server Browser, teste busca 6594, filtros e favoritos.
5. Na URL da prévia, /api/ark-servers deve retornar state fresh/stale e servers (nunca uma lista fabricada); /api/ark-news retorna number 536 inicialmente e automationConfigured false na prévia, esperado. A prévia não executa Cron.

## Etapa 4 — Go live após sua aprovação
1. Merge pull request > Confirm merge (não delete a branch até validar).
2. Cloudflare > Workers e Pages > gamecycle-app > Produção > Implantações; aguarde Pronto no commit novo.
3. Ctrl+F5 em https://gamecycle.app. Repita a validação de prévia.
4. Produção: https://gamecycle.app/api/ark-news deve retornar automationConfigured true. Cloudflare > Settings > Triggers: cron 0 11 * * SAT. Pode levar até 15 minutos para propagação. Se false, revisar binding ARK_NEWS do wrangler e deploy.
5. Após o próximo sábado, confirme checkedAt (timestamp da consulta bem-sucedida), a edição exibida e o registro community-crunch-v1 no namespace KV. Caso a edição não mude, pode simplesmente significar que não houve publicação nova.
6. Se o deploy falhar, não force merge adicional: veja o log e mantenha/retorne à versão anterior em Implantação > rollback. Se precisar desativar apenas a lista, ARK_SERVER_BROWSER_ENABLED = "false" tanto em vars como previews.vars.

## QA
- Consultas reais 23/12/2026: diretório HTTP 200 / 3004 registros, 2996 aceitos, 8 excluídos (não publicamos dados IP/session); feed Steam HTTP 200 / Crunch 536 identificado.
- Resposta real do diretório processada pelo mesmo handler e UI: 2996, paginação de 25; busca 6594 retornou 1 servidor, relatório stale corretamente identificado pela idade da captura.
- Testes de normalização, cache, erro, favoritos, filtros, roteamento, histórico e notícias (KV simulado, seleção de edição, retenção em erro).
- Suite Python: 20 testes passaram, sem skips (Chromium), larguras 320/390/768/1440. Teste adicional de rotação automática e pausa também passou.
- Capturas de render desktop/celular com imagens reais baixadas e verificadas, usando rotas locais de teste; origem externa HTTP 200 para as cinco imagens escolhidas (sem garantia futura de hotlink).
- Deploy Cloudflare e cron real ainda NÃO executados; dependem do upload, criação do KV e seus testes de prévia/produção.
- Referências: https://partner.steamgames.com/doc/webapi/isteamnews ; https://developers.cloudflare.com/workers/configuration/cron-triggers/ ; https://developers.cloudflare.com/workers/previews/configuration/ ; https://developers.cloudflare.com/kv/get-started/

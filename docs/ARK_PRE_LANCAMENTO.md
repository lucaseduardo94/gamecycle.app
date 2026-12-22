# GameCycle — ARK Companion | Etapa 7A: pré-lançamento

**Estado:** pacote de preparação local, aguardando upload manual e validação final de Lucas. Não aprovado para publicação. Nenhuma alteração remota ou deploy foi realizado nesta sessão.

- Branch de destino: `ark-companion`.
- Base confirmada no GitHub: `8d02fbd9cedd7931f22d3678dffee5c4c0cc524b` (etapa 6).
- Main preservada na auditoria: `5982e33b8314bbbb7a9815a4888957f804490f3f`. Conferir novamente antes de publicar.
- Data: 22/12/2026.

## Resultado da revisão técnica

| Área | Estado | Evidência / limite |
|---|---|---|
| Navegação e rotas | OK local | 52 páginas HTML examinadas; nenhum caminho local quebrado em href/src ou CSS url. Links externos não foram todos revalidados. |
| Bosses | Piloto funcional | 31 encontros em 11 mapas; 4 referências conferidas, 27 pendentes; setups para 4 encontros de The Island. Capas conceituais provisórias, não oficiais. |
| Leveling Calculator | OK lógica | 105 base, até 260 cap documentado; conferir patch atual e regras de bônus in-game antes de lançamento. |
| Server Browser | Bloqueado por design | Dupla aprovação necessária; sem autorização de uso da fonte e sem teste de CPU na Cloudflare. |
| Server Analytics | Bloqueado por design | Sem D1, cron, snapshots reais ou autorização. Sem backfill nem uptime inventado. |
| Maps & Resources | Piloto funcional | 13 registros: 12 com referência conferida (4 zonas indicativas e 9 entradas) e Cunning sem ponto; demais mapas e tributos sem dados. Não ampliar agora. |
| Shield | Removido na branch | Nenhuma ocorrência do tracker nos arquivos ARK, página inicial, redirecionamento ou funções verificadas; antigos serviços externos ainda precisam de inspeção antes de desligar. |
| World of Verda | Preservado | SHA dos arquivos world-of-verda.html, verda.js, verda-data.js, verda-reset.js e functions/api/verda.js idênticos entre main e ark-companion. |
| Performance | Revisão estática | 348.094 bytes nos dois atlas WebP de bosses; carregamento sob demanda já testado na etapa 5. Medida de CPU Worker e performance real pendentes. |
| Segredos | Triagem local | Nenhum padrão reconhecível de chave privada, token GitHub ou OpenAI/AWS encontrado nos arquivos de texto. Não substitui auditoria de credenciais/configuração externa. |
| Navegador | Revalidação pendente | Etapa 6: 18/18 passaram incluindo Chromium em 320/390/768/1440px. Nesta sessão: 14 passaram, 4 visuais foram pulados porque o executável Chromium temporário não estava disponível. Não houve alteração de UI. |

### Correção incluída
`functions/api/ark-servers.js` agora exige **ambas** as variáveis `ARK_SERVER_BROWSER_ENABLED=true` e `ARK_SOURCE_AUTHORIZED=true` antes de consultar a origem ou ler cache. Na ausência de qualquer uma retorna HTTP 503 disabled, sem dados. Isso impede ativação por engano com apenas um flag.

`tests/test_ark_servers.mjs` verifica ausência de cada flag e revogação de autorização após aquecer o cache, mantendo as verificações anteriores. Teste local: `python -m unittest discover -s tests -v` — 14 passaram / 4 pulados por falta de Chromium. Os testes usam fixtures, não consultas reais não autorizadas. Teste visual anterior registrado na etapa 6.

## Gate de publicação: NÃO LANÇAR AINDA

- [ ] Conferir em ambiente isolado a versão atual da branch e repetir as interações visuais (mobile e desktop).
- [ ] Lucas aprovar a navegação e a comunicação explícita de cobertura incompleta.
- [ ] Revisar dados prioritários no jogo e decidir quais registros pendentes permanecem identificados ou serão ocultados.
- [ ] Confirmar autorização escrita aplicável ao uso de ARK/IP e dados; revisão de direitos também para capa Steam de ARK já existente e imagens promocionais de World of Verda, principalmente se o site tiver anúncios. Arte conceitual própria não equivale a autorização da marca.
- [ ] Confirmar termos/limites da origem ASA e medir CPU/cotas num ambiente isolado **antes** de ativar Browser/Analytics. Não contratar recursos pagos sem nova autorização.
- [ ] Se houver lançamento parcial, aprovar expressamente o escopo com Server Browser/Analytics desligados e resolver direitos do conteúdo publicado. Não prometer servidores ao vivo até validação e ativação real.
- [ ] Verificar Workers Builds, branch de produção, Secrets/Variables, cron e vínculos no Cloudflare. Nenhum acesso à conta Cloudflare nesta auditoria; não alterar scripts Apps Script ou automações compartilhadas sem verificar o efeito.
- [ ] Registrar versão atual do Worker em Deployments e manter SHA de main como referência.
- [ ] Obter autorização explícita de Lucas para merge e deploy.

### Como avaliar a prévia quando chegar em casa
1. Baixe o repositório na branch `ark-companion` (Code > Download ZIP), após aplicar o pacote da etapa 7A. Extraia.
2. Para prévia estática, em um PC com Python instalado, abra um terminal na pasta extraída e rode `python -m http.server 8000`. Acesse http://localhost:8000/ark.html. Não é deploy e não requer Cloudflare. Não abra via file:// (os JSON carregam via HTTP).
3. Em Bosses, escolha The Island, abra Broodmother, altere Gamma/Beta/Alpha; confira checklist e link de artefato. Teste Astraeos e demais mapas. Na calculadora, marque ascensões, recarregue e confira persistência. Em Resources, Metal deve mostrar duas zonas; mudar Crystal/Obsidian, abrir artefato e testar mapa sem cobertura.
4. No servidor estático, a API não roda; os módulos de servidores devem indicar ausência de dados/API indisponível. Isso não valida o Worker. Para prévia com Worker real, configurar ambiente isolado com os gates desligados após resolver acesso/direitos; sem credenciais, cron ou D1 de produção. Não usar `wrangler deploy` no ambiente local.
5. Conferir World of Verda, a página inicial e /6594.html (redireciona a Server Browser). Repetir em celular ou largura ~390px; verificar ausência de scroll horizontal, navegação e estados vazios.

## Lançamento — somente após aprovação e gates
1. Confirmar que main ainda é a branch de produção e verificar o Worker correto (configuração documentada: gamecycle-app).
2. Abrir Pull Request no GitHub com base `main` e compare `ark-companion`. Conferir Files changed e checks. Não mesclar enquanto houver bloqueadores.
3. Só com aprovação de Lucas, fazer merge e acompanhar Workers Builds. Confirmar a versão implantada em gamecycle.app. Não ligar as variáveis nem criar cron automaticamente.
4. Smoke test: página inicial; /ark.html; /ark-bosses.html; /ark-map-the-island.html; /ark-leveling.html; /ark-resources.html; /ark-servers.html; /ark-history.html; /6594.html; /world-of-verda.html; /api/verda. Enquanto gates ARK estiverem desligados, as duas APIs ARK retornam 503 disabled sem consultar origem. Verda deve continuar atendendo.
5. Se houver erro crítico: interromper lançamento; Workers & Pages > Worker correto > Deployments > menu de três pontos da versão anterior conhecida > Rollback. Conferir que a versão antiga voltou e, no GitHub, preparar um revert do merge para evitar novo deploy da versão defeituosa. Não usar force push ou reset destrutivo. Rollback não altera o código Git.

## Referências operacionais
- GitHub: https://docs.github.com/en/repositories/working-with-files/managing-files/adding-a-file-to-a-repository
- Cloudflare rollback: https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/
- Studio Wildcard: https://survivetheark.com/index.php?/fan_content_guidelines/
- Guia original do projeto: docs/ARK_COMPANION_ROADMAP.md

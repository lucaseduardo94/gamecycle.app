# GAMECYCLE — ARK Companion v2
Status: planejado (22/12/2026). Branch de desenvolvimento: ark-companion.
Slogan: Your games. Your progress. One place.
Objetivo: transformar ARK: Survival Ascended em um companion de progressão, servidores e descoberta de recursos, mantendo a identidade da GAMECYCLE e os outros jogos intactos.

## Como executar
Lucas inicia uma etapa dizendo "Execute etapa N da adequação ARK". Ler este arquivo e o estado real do Git antes de editar. Executar apenas a etapa solicitada, em subentregas pequenas; não comprar créditos, contratar serviços pagos, habilitar cobrança ou avançar etapas automaticamente. Cota Plus depende de modelo/tarefa e tem limites de 5 horas e semanal; cada etapa é estimada como uma sessão diária, não um consumo garantido. Se houver interrupção, retomar do último commit. Registrar status, commits, testes, pendências e próximo passo neste arquivo ao concluir cada subentrega; nunca marcar como concluído sem cumprir o aceite. Não expor segredos. Não fazer deploy em produção antes da etapa 7 e aprovação de Lucas; usar branch/preview se disponível. Preservar rollback e não mexer em World of Verda ou outros jogos.

## Escopo
- Bosses (enciclopédia; por boss: Requirements, Recommended Setup, rewards e dificuldade; checklist e tracker de ascensões integrado na seção Bosses).
- Server Browser (oficiais ASA; filtros mapa/região/modo, nome, população, ping quando disponível, estado, favoritos, ranking, histórico de população e disponibilidade).
- Maps & Resources (enciclopédia de recursos e localização com dados e texto próprios; grade de coordenadas e filtros, guias originais, referências externas, conteúdo verificável; não reproduzir mapas proprietários nem importar base de terceiros sem licença).
- Remover Shield Tracker da experiência pública ARK, menus, links e agendamentos exclusivos após auditoria; preservar histórico/código em Git. Não remover automações compartilhadas. URLs antigas: redirecionamento compatível se possível.
- Fora de escopo: alertas Discord, servidores não oficiais, rastreamento de jogadores, outros jogos, contas/sincronização entre dispositivos (favoritos/checklists locais no MVP), cobrança e anúncios antes da autorização adequada, calculadoras genéricas independentes.

## Etapas (estimativa: 7 sessões de desenvolvimento; conteúdo completo e autorização podem exigir sessões extras)
- [ ] **1 — Fundação e migração da navegação.** Inspecionar repositório, padrão de deploy, rotas e dependências; criar layout ARK com três módulos e slogan, preservar visual global e demais jogos; retirar shield da navegação da versão de preview e tratar URLs legadas; definir schema versionado para dados de bosses e mapas, registro de fontes/licença. Aceite: navegação responsiva sem links mortos, nenhum widget shield no novo ARK, outros jogos intactos, build/testes e checkpoint.
- [ ] **2 — Boss Encyclopedia, Requirements.** Criar catálogo por mapa e boss, busca e dificuldade, páginas individuais, requisitos, tributos, artefatos, acesso, recompensas e tekgrams quando verificados; iniciar com catálogo The Island completo para os bosses aplicáveis, expandir todos os mapas ASA em lotes verificados. Usar dados factuais e fontes permitidas, indicar versão/data e ausências. Aceite: catálogo e páginas funcionais, dados iniciais verificados, sem campos inventados; backlog dos mapas restantes explícito.
- [ ] **3 — Recommended Setup e progressão.** Integrar composição recomendada, alternativas, função de cada dino, justificativas, faixas de HP/melee/sela somente com evidência e condições; checklist dos requisitos e multiplicador de tributos; tracker de ascensão (cap base e bônus por dificuldade, sem somar dificuldades mutuamente exclusivas; outras fontes de cap quando verificadas). Persistência local. Aceite: testes para dificuldade, duplicidade, persistência e total, conteúdo inicial validado e dados desconhecidos identificados.
- [ ] **4 — Server Browser ao vivo.** Provar previamente fonte autorizada de lista de oficiais ASA, termos, limites, campos, estabilidade e acesso; não adicionar scraping proibido. API/cache central; lista, paginação, busca, filtros de mapa/região/PvE/PvP, status atual, população, ping só se proveniente da fonte e rotulado; favoritos locais. Distinguir offline, desconhecido e dado desatualizado; sem dados fictícios em produção. Aceite: validação contra amostra de servidores reais, tratamento de falha e taxa de atualização exibida. Se fonte inviável, parar publicação deste módulo e documentar alternativas.
- [ ] **5 — Server Analytics.** Histórico próprio de snapshots com coleta programada, retenção/compactação, ranking por métrica declarada, gráficos de 24h/7d/30d conforme dados disponíveis, pico, quedas e uptime observado com lacunas sinalizadas. Dimensionar custo Cloudflare antes de habilitar; sem ultrapassar plano gratuito deliberadamente. Aceite: snapshots reais, testes de agregação e falhas de fonte, histórico começa na implantação (sem backfill inventado).
- [ ] **6 — Maps & Resources.** Motor original de enciclopédia: busca, filtros mapa/recurso, links entre tributos/artefatos e recursos, coordenadas LAT/LON, grade neutra original, detalhes e links às evidências; permitir favoritos/checklist local. Construir base piloto verificada, expandir em lotes; não importar wiki, imagens/mapas proprietários nem cópia de guias/transcrições. Aceite: piloto de um mapa com pontos verificados, proveniência e versão, busca funcional, registros não verificados ocultos/identificados e backlog dos demais mapas. Se direitos incertos, manter somente grade neutra/dados autorizados e links externos, sem imagens.
- [ ] **7 — QA, conteúdo e lançamento.** Conferir todos os módulos e completar lotes do catálogo e dos pontos prioritários; auditar licenças, fontes, performance, mobile, acessibilidade, links, disponibilidade, escopo de mudanças, custos, segredos, regressões e rollback; enviar preview e resumo; obter aprovação para merge/deploy, testar site público. Aceite: três módulos operacionais com cobertura declarada (não prometer enciclopédia exaustiva sem validação), remover rotinas exclusivas do shield com segurança, licença/restrições documentadas, nada monetizado sem autorização.

## Política editorial e direitos
Pesquisa factual pode usar patch notes, gameplay observado, documentação autorizada e vídeos específicos acessados legitimamente; não analisar automaticamente todos os vídeos, raspar YouTube, baixar/republicar vídeos/transcrições, reproduzir texto/imagens ou importar bases não licenciadas. Registrar URL, autor, data, versão/plataforma do jogo, timestamp quando útil, método de confirmação, licença, distinção entre observado/recomendado e decisão editorial. Corroborar alegações relevantes em fontes independentes ou testes próprios; links e embeds somente conforme termos. Aceitar contribuição de jogadores com consentimento/licença adequada, moderar e permitir correções. Não usar localização de jogadores individuais.
Cada registro tem identificador, tipo, mapa, versão, fonte, verificação, data, estado de revisão, titular/licença e autorização comercial (sim/não/pendente). Dados não verificados não são fatos confirmados. Separar motor/código próprio de ativos e dados de terceiros.
ARK Wiki: CC BY-NC-SA 4.0 para material que pode licenciar; não usar esse material como base comercial. https://ark.wiki.gg/wiki/ARK_Wiki:Copyrights
Studio Wildcard: regras atuais não autorizam genericamente monetização de websites com IP ARK; exceções descritas para vídeos/lives, entidades comerciais devem pedir aprovação para uso da IP. https://survivetheark.com/index.php?/fan_content_guidelines/
YouTube API: https://developers.google.com/youtube/terms/developer-policies
Antes de monetizar, confirmar direitos de cada ativo/dataset e obter autorização escrita quando aplicável e revisão jurídica; nunca prometer autorização pelo simples uso de código próprio ou atribuição. Incluir aviso de projeto independente, sem endosso. Não assumir que mapas do jogo, capturas ou nomes/logos promocionais estão livres para uso comercial.
Plano Plus: https://help.openai.com/pt-br/articles/20001625-understanding-chatgpt-and-codex-shared-usage-limits

## Registro de execução
| Etapa | Estado | Commit/testes/pendências |
|---|---|---|
| 1 | Não iniciada | — |
| 2 | Não iniciada | — |
| 3 | Não iniciada | — |
| 4 | Não iniciada | — |
| 5 | Não iniciada | — |
| 6 | Não iniciada | — |
| 7 | Não iniciada | — |

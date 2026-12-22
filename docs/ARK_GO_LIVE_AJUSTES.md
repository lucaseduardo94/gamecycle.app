# ARK Companion — ajustes finais para beta
22/12/2026 · pacote local sobre o snapshot de desenvolvimento após 7A.

## Alterações
- Overseer, Gamma / Beta / Alpha: Carcharodontosaurus ou Giganotosaurus como apoio opcional para limpar a Tek Cave. Confirmar entrada, restrições de criopods e recuperação no servidor; não são a equipe da arena final. Carcha preferível quando a entrada permitir. A arte conceitual própria foi substituída por uma forma cristalina angular; não é a arte oficial.
- Maps & Artifacts: URL antiga ark-resources.html preservada. Removidos materiais, zonas de farm, respectivos filtros e links de tributos; mantidos links de artefatos nos bosses. The Island: dez registros de artefatos, nove entradas de caverna documentadas; Cunning segue em revisão sem marcador por divergência de coordenadas. Demais mapas ainda sem catálogo local.
- Retirada da grade sem terreno. Link para o mapa interativo completo externo (CyNickal Software), que tem marcadores próprios de artefatos. Permite selecionar um print pessoal do mapa integral recortado exatamente à extensão GPS 0–100 em ambos os eixos, desenhando círculos nas entradas documentadas. O arquivo fica apenas na memória do navegador; nenhum upload, some ao mudar de mapa/recarregar. Não existe imagem oficial embutida no pacote; capas neutras anteriores da galeria também permanecem. Uso de imagens oficiais no produto monetizado depende de autorização apropriada.
- Produção, World of Verda, Worker, variáveis de fonte e cron não foram modificados nesta entrega.
- Verificação: a suíte local de testes não visuais passou; tentativa visual não pôde rodar porque Chromium está instalado sem seu binário de execução. Revalidação visual e preview de Worker ainda necessárias. GitHub não permitiu confirmar a cabeça remota nesta sessão. Confira a branch antes de copiar os arquivos; preserve alterações mais recentes.

## Aprovação antes de merge
O roteiro ARK_PRE_LANCAMENTO.md continua válido quanto aos gates, mas o teste de Metal/Crystal/Obsidian foi substituído pelo fluxo de artefatos abaixo. Este pacote não declara lançamento comercial aprovado. Confira direitos de imagem, marca e dados (incluindo artes legadas), limite de cotas e autorização das fontes. Manter ARK_SERVER_BROWSER_ENABLED e ARK_SOURCE_AUTHORIZED desligados enquanto pendentes; não ativar history/analytics nem configurar cron sem autorização. Para beta parcial, aprovar explicitamente o escopo com módulos sem dados sinalizados.

## Smoke test de prévia
- /ark.html e os cinco módulos: navegação e desktop/celular 320–390px.
- Bosses > The Island > Overseer > Gamma/Beta/Alpha: conferir capa, Giga/Carcha sob Recommended Setup e distinguir cave/arena.
- Maps & Artifacts: selecionar The Island, verificar os 10 registros, abrir o link externo e ativar marcadores de artefato; selecionar uma captura pessoal do mapa integral (sem margens), conferir nove círculos sobre o mapa; filtro Hunter mostra uma entrada; Cunning sem círculo; mudar mapa e verificar que imagem é removida. Favoritar/marcar como coletado e recarregar; a seleção persiste localmente.
- Bosses > Broodmother > artifact link; calculator e checklist; Server Browser e History devem informar fonte/API indisponível ou desativada com gates fechados.
- Home, World of Verda e /api/verda: conferir que comportamento preexistente continua funcionando.
- /6594.html deve continuar redirecionando ao Server Browser.
- Prévia estática não prova API ou deploy: validar em Worker isolado antes de merge, sem credenciais de produção nem cron.

Referências:
https://ark.wiki.gg/wiki/Tek_Cave
https://ark.wiki.gg/wiki/Overseer_Arena
https://cynickalsoftware.com/asa-spawn-map-the-island.html
https://survivetheark.com/index.php?/fan_content_guidelines/

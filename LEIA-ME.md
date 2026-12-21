# GameCycle 1.4 · World of Verda

Esta versão amplia a 1.3. A capa e o link “Open dashboard” levam à página world-of-verda.html. O painel acompanha o idioma inglês do site. A logo unificada mantém o mascote e o nome centralizados. As páginas de ARK, servidor 6594 e About seguem iguais à 1.3.

## Publicação no Cloudflare Workers

1. O projeto gamecycle-app usa Workers Builds na branch main. Mantenha wrangler.jsonc, gamecycle-worker.js e .assetsignore na raiz. O Worker atende /api/verda com a função em functions/api/verda.js. O restante do site usa os arquivos estáticos. O arquivo _routes.json serve apenas para instalações em Pages.
2. O comando de publicação é npx wrangler deploy a partir da raiz. A configuração também aceita o comando anterior com --assets=. Não é preciso publicar a planilha.
3. Confira o resultado de Workers Builds no commit publicado. Em /api/verda, verifique se o JSON tem version igual a 1 e now em milissegundos. Confira patch, login com 28 entradas, tower com 10 andares de chefe e prices com as faixas reconhecidas. Se uma fonte estiver indisponível, o campo pode vir nulo ou vazio.
4. Em /world-of-verda, escolha Brasília e confira o rodapé do painel. Cloudflare clock indica resposta do Worker. Os avisos de sincronização identificam quais fontes foram reconhecidas. Using saved guides indica que o navegador não conseguiu obter uma resposta utilizável.

## O que se atualiza

- O navegador calcula as contagens e o calendário pelo horário do servidor UTC+7. A virada diária equivale às 14h de Brasília. O reset de segunda-feira equivale às 14h de domingo em Brasília. O horário selecionado só muda a exibição.
- O painel recalcula a cada segundo enquanto visível, ao voltar à aba e ao abrir o site. Cada período começa com uma lista pessoal nova. Slot de login é informado pelo jogador e reinicia no mês do servidor. O jogo pode substituir o calendário padrão em meses especiais.
- A Function consulta páginas públicas oficiais sob demanda. O site consulta a Function ao abrir, na mudança de dia e em intervalos de 15 minutos com o painel visível. No Cloudflare, o cache local dura até 30 minutos ou 10 minutos se alguma fonte falhar. A chave muda à meia-noite do servidor. Não há tarefa em segundo plano sem visitantes.
- A Function procura o patch mais novo, inclusive revisões como 2026-12-21-2, o calendário padrão, baús da torre e preços em Gold de pacotes reconhecidos por nome e quantidade. As consultas só usam domínios e caminhos fixos. Uma nota nova gera alerta. Nenhum texto de patch vira automaticamente uma nova regra de loot.
- O navegador mantém dados incluídos no pacote se o formato da fonte mudar. Atualizações de mecânicas, atividades, taxas, cartas, itens novos ou eventos fora do calendário exigem revisão de verda-data.js, verda-reset.js e verda.js. Após conferir um patch, atualize reviewed com a identificação completa dele.
- A máquina tem 234 cartas entre as 275 catalogadas. O segundo patch de 21/12/2026 removeu as cartas de chefes da máquina e cancelou o destaque semanal. O catálogo do mercador omite uma oferta de carta de chefe ainda presente no guia e incompatível com a redação do segundo patch. As outras 37 entradas são possibilidades. Estoque, canal, mapa, encontros em andamento, ordens do mercado e classificação de jogadores dependem da consulta ao jogo ou à página oficial.
- O destaque semanal permite escolher um dos dez andares de chefe. Não há sorteio de um chefe diferente toda semana. A tabela informa qual recompensa volta com o reset.
- O painel usa apenas o armazenamento local do navegador para fuso, preferências, tarefas e histórico manual de preços. Não lê a conta do jogador e não usa a planilha privada. A prévia HTML separada funciona com os dados embutidos e o relógio do dispositivo.

## Referências

As fontes estão nas respectivas abas. A correção das cartas está em https://worldofverda.com/news/patch-2026-12-21-2 e o catálogo do mercador em https://worldofverda.com/wiki/guide/wanderer. Os créditos das imagens estão em CREDITS.txt.

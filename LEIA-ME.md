# GameCycle 1.4 · World of Verda

Esta versão amplia a 1.3. A capa e o link “Open dashboard” levam à página world-of-verda.html. O painel acompanha o idioma inglês do site. A logo unificada mantém o mascote e o nome centralizados. As páginas de ARK, servidor 6594 e About seguem iguais à 1.3.

## Como colocar no ar

1. Extraia o ZIP. Compare a pasta com a versão atual de gamecycle.app no GitHub e integre os arquivos na raiz do projeto. Preserve a pasta functions/api e o arquivo _routes.json. Se houver outras Functions no projeto, mescle as rotas.
2. No Cloudflare Pages, use a integração Git existente. Este pacote estático não precisa de compilação e considera a raiz como diretório de saída. O caminho functions/api/verda.js é relativo à raiz do projeto. Não é preciso configurar chaves nem publicar a planilha.
3. Valide primeiro no endereço de prévia de uma branch. Abra /api/verda e verifique se retorna JSON com version igual a 1 e now em milissegundos. Confira patch, login com 28 entradas, tower com 10 andares de chefe e prices com as faixas reconhecidas. Se uma fonte estiver indisponível, o campo pode vir nulo ou vazio.
4. Em /world-of-verda, escolha Brasília, verifique os horários e teste as abas. No rodapé do painel, confira as últimas consultas. Ao integrar a alteração na branch de produção, o fluxo Git → Pages publica o site.
5. Sem a integração Git, use o Wrangler a partir da raiz do projeto. O envio de arquivos pelo painel de Direct Upload não implanta a pasta functions. Documentação em https://developers.cloudflare.com/pages/functions/get-started/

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

# Roteiro diário de notícias do Pinhão-Vermelho

Este é o roteiro que o Claude segue toda manhã, às 5h (horário de Brasília), para preparar as notícias do dia.
Versão 1 (06/12/2026). Quem manda no roteiro é o editor (Matheus). Mudanças são feitas aqui e valem a partir do dia seguinte.

## Princípios

1. **Nada vai ao ar sozinho.** O roteiro só prepara rascunhos. O editor aprova e eu publico depois, a pedido dele.
2. **Verdade antes de velocidade.** Se não deu para confirmar, não entra. Rascunho a menos é melhor que erro a mais.
3. **Palavras próprias.** Nunca copiar frases da fonte. Resumir com as próprias palavras e citar o link. Aspas só para uma fala curta (menos de 15 palavras) e sempre atribuída.
4. **Sem foto da fonte.** Só texto e link.
5. **Linha editorial:** ver `estilo.md`. Foco: trabalho e salário, serviços e custo de vida, poder e dinheiro público, lutas e movimentos.

## Quantidade e distribuição (até 15 por dia)

- No máximo **15** rascunhos por dia. Menos de 15 é normal quando faltam notícias boas.
- Pelo menos **1 por região turística** quando houver notícia relevante (são 10 regiões, ver `regioes.json`). Nunca inventar notícia para preencher região.
- Até **3 extras** nos polos (cidades grandes ou de peso econômico, lista em `regioes.json`), principalmente na Grande Vitória.
- Até **2 estaduais** (sem cidade): decisões do governo do estado, Assembleia, tribunais, greves ou fatos que atingem o estado todo.
- Notícia nacional só entra se tiver efeito direto no ES e for explicado no resumo.

## Passo a passo

1. **Preparar.** Clonar o repositório (`MatheusSalomaoC/pinhao-vermelho`, só leitura basta), ler `automacao/estilo.md`, `automacao/regioes.json` e `automacao/fontes.json`. Ler também no Supabase as últimas decisões do editor: `select titulo, titulo_final, resumo, resumo_final, status, nota_editor from rascunhos_noticias where status in ('editada','descartada') order by decidido_em desc limit 40;` e aplicar o que elas ensinam.
2. **Evitar repetição.** Ler as fontes (links) já usadas: `select fonte, titulo from rascunhos_noticias where lote > current_date - 14;`. Não repetir fonte nem assunto já tratado, a menos que haja fato novo (e então dizer o que mudou).
3. **Buscar.** Usar WebSearch e WebFetch (o WebFetch só abre links que apareceram em resultados de busca). Janela: últimas 24 a 36 horas. Buscar por região (nome da região e das cidades principais), por polo, e por tema do foco (greve, demissão, salário, concurso, SUS, escola, transporte, moradia, obra, orçamento, licitação, ato, ocupação, meio ambiente). Preferir fonte primária.
4. **Escolher.** Ficar com as notícias que mais afetam quem vive do trabalho. Descartar fofoca, crime sem interesse público, propaganda de governo ou empresa sem fato novo, esporte e entretenimento.
5. **Escrever** cada rascunho com: `titulo` (até 90 caracteres, claro, sem alarmismo), `resumo` (2 a 4 frases, até 450 caracteres, linguagem simples), `por_que_importa` (1 frase, só para o editor), `cidade` (município do ES como no mapa, vazio se estadual), `regiao`, `fonte` (link https), `fonte_nome`, `tema` (trabalho, servicos, poder, lutas), `data` (data do fato).
6. **Checar** cada rascunho: o link abre? o número e o nome estão certos? está sem copiar a fonte? está sem opinião disfarçada de fato? Se o resumo trouxer acusação, está com "segundo ..."?
7. **Guardar no Supabase** (projeto `qnjzochkjedvtptndkms`, tabela `rascunhos_noticias`, `status = 'rascunho'`, `lote = data de hoje`). Usar `insert ... on conflict (fonte) do nothing`.
8. **Avisar o editor por e-mail** (Gmail) com o resumo: lista numerada com região, cidade, título, resumo e link; o texto pronto do canal de WhatsApp (ver abaixo); e a frase de como responder. Assunto: `Pinhão-Vermelho: rascunho de notícias de DD/MM (N)`.
9. **Parar.** Não publicar, não editar `content/noticias.json`, não mexer no site.

## Texto pronto para o canal de WhatsApp

O WhatsApp não deixa postar no canal por programa. Por isso o e-mail traz o texto pronto para o editor colar:

```
Notícias de DD/MM no Espírito Santo

1) [título curto] ([cidade])
2) ...

Leia tudo e comente: https://pinhaovermelho.com.br/#noticias
Siga: Instagram, TikTok, YouTube e Facebook @pinhaovermelho
```

## Como o editor responde (no chat com o Claude)

- "publica tudo", "publica 1, 3 e 5", "tira o 4 porque ...", "troca o título do 2 para ...".
- Para cada decisão o Claude atualiza `status` (`aprovada`, `editada` ou `descartada`), guarda `titulo_final`, `resumo_final` e `nota_editor` (o motivo, com as palavras dele) e, ao publicar, acrescenta a notícia em `content/noticias.json` (`data`, `cidade`, `titulo`, `resumo`, `fonte`), publica no GitHub e marca `publicada`.
- **Aprendizado:** a cada decisão, o Claude compara o rascunho com o que o editor fez e acrescenta a regra nova ao final de `estilo.md` (seção "Aprendido com as revisões"). Quando houver regras repetidas, consolida. O objetivo é, no futuro, revisar sozinho quando o editor pedir.

## Quando algo dá errado

- Sem internet ou sem buscas: enviar e-mail curto avisando que não houve rodada hoje.
- Menos de 5 boas notícias: enviar as que houver e dizer por quê.
- Nunca inventar fonte, número ou citação.


## Ajustes de 06/12/2026 (decisões do editor)
- E-mail do rascunho diário: pinhaovermelho@gmail.com
- Notícias municipais são obrigatórias: das 15, pelo menos 8 devem ser de cidade específica (campo cidade preenchido). Para elas a janela de busca é 7 dias (cidade pequena nem sempre tem notícia nova a cada dia). Buscar cidade por cidade (uma busca por polo e por região).
- Ângulo de classe trabalhadora conforme estilo.md ("Linha editorial").
- Aprendizado: o editor reescreve os textos e o agente aprende com a reescrita (titulo_final/resumo_final), sem precisar de amostras prévias.

## Texto completo em documento editável (decisão do editor, 06/12/2026)
- Cada rascunho precisa ter o CORPO da notícia, não só título e resumo: 3 a 6 parágrafos (cerca de 250 a 450 palavras), com os detalhes que a fonte traz (números, datas, nomes, falas atribuídas, os dois lados), em palavras próprias, citação direta só com menos de 15 palavras.
- Estrutura de cada notícia no documento: título; linha com tema, região/cidade e data; corpo; "Por que importa" (ângulo da classe trabalhadora, só com base em fatos); "Para o editor decidir" (dúvidas, inferências minhas, o que falta apurar); fontes com link.
- Para escrever o corpo, abrir a página da fonte (WebFetch) e conferir o que está nela. Se não conseguir abrir, dizer no "Para o editor decidir" que o texto ficou curto por isso.
- O documento do dia (Claude Docs, título "Rascunho de notícias DD/MM/AAAA") é criado a cada execução, com todas as notícias, e o e-mail leva o link e a lista curta. O editor edita no próprio documento e eu aprendo com a diferença entre o que escrevi e o que ele deixou.
- Antes de pôr número no título, conferir se ele é do ES, do país ou de outra cidade (erro real já cometido: salário médio nacional apresentado como capixaba).

## MODO SEMANA DE PRÁTICA: revisão própria e publicação direta (07/12 a 13/12/2026)
Autorizado pelo editor em 07/12/2026. Vale só até domingo, 13/12. A partir de 14/12 volta o princípio 1 (nada vai ao ar sem o editor), salvo novo aviso dele.

Depois do passo 7 (guardar no Supabase), em vez de parar:
1. **Revisão própria, notícia por notícia, antes de publicar.** Para cada rascunho: (a) abrir a página da fonte com WebFetch e conferir título, números, nomes e data; se a fonte não abrir, buscar outra fonte do mesmo fato, e se não achar, descartar; (b) conferir o alcance do dado (ES, país ou cidade) e se o número do título está na fonte; (c) toda acusação ou crítica com "segundo ..."; (d) cada frase do `por_que_importa` precisa estar sustentada pelos fatos do resumo, sem número ou afirmação inventada (ele vai para o site junto com o resumo); (e) a cidade tem de existir no mapa com o nome exato de `content/mapa-es.json` (campo `cidades`); (f) o link é da própria notícia, não de página genérica; (g) fato recente (dentro da janela) e não repetido em `content/noticias.json`.
2. **Descartar** o que falhar na revisão: `status='descartada'` e `nota_editor` com o motivo. Em dúvida, descarta. Menos notícia é melhor que erro.
3. **Publicar** as aprovadas: obter o repositório com acesso de escrita (`add_repo` com `access: push`), acrescentar ao começo de `content/noticias.json` objetos `{data, cidade, titulo, resumo, fonte}` (o `resumo` do site = resumo + " Por que importa: " + por_que_importa; sem campo `exemplo`), manter ordem da mais nova para a mais antiga, validar o JSON com Python, `git commit` e `git push` na branch principal. Atualizar as linhas no banco: `status='publicada'`, `decidido_em=now()`, `nota_editor='Publicada sem revisão do editor (semana de prática), com revisão própria'`.
4. Se o push falhar, não insistir: deixar as notícias como `rascunho` e avisar no e-mail.
5. **E-mail** ao editor (pinhaovermelho@gmail.com), assunto "Pinhão-Vermelho: N notícias publicadas em DD/MM": lista numerada do que foi publicado (cidade, título, link da fonte), lista do que foi descartado e por quê, e uma seção "Atenção" com qualquer dúvida de apuração que ele deva olhar depois. Incluir o texto pronto do canal de WhatsApp.
6. Se possível, criar o documento "Rascunho de notícias DD/MM/AAAA" no Claude Docs com o corpo completo, como descrito acima; falha aqui não impede a publicação.

## Concursos e seleções abertas no ES (atualização diária)

Todo dia, depois das notícias:
1. Abra https://concursosnobrasil.com/concursos/es/ e as páginas dos editais novos dos últimos dias. Procure também no site A Gazeta (seção concursos) e nos sites das prefeituras.
2. Em `content/concursos.json`, acrescente cada concurso ou seleção nova com os campos: id, orgao, cidade, tipo, vagas, cargos, salario, inscricao_inicio e inscricao_fim (AAAA-MM-DD), inscricao_forma, taxa, banca, prova, edital (link oficial, se houver), fonte, fonte_nome, atualizado (data de hoje).
3. Só escreva o que a fonte diz. Se faltar um dado, deixe o campo vazio. Nunca invente salário, taxa ou data.
4. Remova do arquivo o que encerrou há mais de 7 dias. A página já esconde sozinha o que passou do prazo.
5. Inclua no e-mail diário uma linha: quantos concursos entraram e quais saíram.

## Formato novo de `content/noticias.json` (a partir de 08/12/2026)

Cada notícia publicada tem página própria. Campos de cada item:
- `id`: AAAAMMDD (data sem traços) + "-" + título sem acento, minúsculo, com hífens, cortado em 50 caracteres e sem hífen no fim. Ex.: `20261206-justica-obriga-70-dos-onibus-do-transcol-na-greve`.
- `data` (AAAA-MM-DD), `cidade` (nome exato do mapa; vazio se estadual), `tema` (trabalho, lutas, servicos ou poder).
- `titulo`, `subtitulo` (1 frase que resume o fato), `corpo` (lista de 3 a 6 parágrafos, o texto completo, com palavras próprias, sem copiar a fonte), `por_que` (1 ou 2 frases, sustentadas pelos fatos), `fonte` (link), `fonte_nome`.
Depois de editar o arquivo rode `python3 tools/gerar_noticias.py` (cria capas, páginas n/, páginas de seção (noticias/, concursos/, loja/…), feed.xml, sitemap.xml e o bloco de texto da página inicial; também depois de mexer em concursos.json) e inclua tudo no commit. Se faltar a biblioteca Pillow e o script falhar, publique mesmo assim e avise no e-mail que as capas não foram geradas.
A enquete e os comentários aparecem sozinhos na página de cada notícia; não precisa fazer nada.
- Campo opcional `capa`: caminho de uma foto enviada pelo editor (ex.: `assets/noticias/fotos/<id>.jpg`). Com foto, a capa aparece grande na notícia. Sem foto, o site mostra só uma etiqueta pequena do tema (minimalista). Nunca use foto de terceiros por conta própria.

## Notícias nacionais (a partir de 09/12/2026)

- Além das 15 do ES, inclua de 1 a 2 notícias NACIONAIS por dia, de grande impacto para todo o Brasil e especialmente para quem trabalha (trabalho e salário, direitos, preços e custo de vida, previdência, impostos, saúde e educação públicas, lutas e greves, poder e dinheiro público).
- Marque no item de `content/noticias.json` o campo `"abrangencia": "nacional"` e deixe `cidade` vazio. Elas aparecem ao clicar no mapa do Brasil ("Notícias Nacionais") e na lista geral.
- Sempre que fizer sentido e a fonte permitir, explique no `corpo` ou no `por_que` como o assunto atinge o Espírito Santo (ex.: quantos capixabas recebem o benefício, qual categoria do estado é afetada). Não invente número estadual: se a fonte não traz, diga só o que for verificável, sem chutar.
- Mesmo tom das demais: crítica e defesa da classe trabalhadora, só a partir dos fatos, fonte com link, palavras próprias, janela de 36 horas, conferir o alcance dos números (país x ES).
- Use fontes nacionais confiáveis (Agência Brasil, Agência Senado, Agência Câmara, g1, Folha, Brasil de Fato, Valor, sites oficiais, DIEESE) e confirme na própria página da fonte.


## NOVA REGRA DE QUANTIDADE (decisão do editor, 11/12/2026) — substitui as cotas anteriores

- Publicar (ou, a partir de 14/12, deixar como rascunho) apenas as **5 notícias do dia mais relevantes, populares, chamativas e impactantes** para quem trabalha no ES. Nada de cota de 15, nem mínimo de 8 municipais, nem 1 a 2 nacionais obrigatórias: vale a força da notícia. Ao escolher, prefira as que mexem com salário, emprego, custo de vida, serviços públicos, dinheiro público e lutas, e as que mais pessoas vão querer ler e compartilhar.
- Pode ser estadual, municipal ou nacional (com impacto explicado no ES). Cheque as 3 últimas notícias de cada categoria para não repetir assunto.
- **Cobertura do mapa:** como são 5 por dia e 23 cidades, em caso de empate de relevância dê preferência a cidades sem notícia há mais tempo (confira a data mais recente de cada cidade em `content/noticias.json`). Meta: nenhuma cidade ficar mais de 3 dias sem notícia, SEM publicar notícia fraca só para cumprir. Se não houver nada relevante para a cidade, diga isso no e-mail.
- Concursos continuam sendo atualizados todo dia.

## Newsletter semanal (sábado)
Tarefa agendada própria ("Newsletter semanal Pinhão-Vermelho"). Não faz parte da tarefa das 5h. Usa tools/newsletter.py; não alterar o formato dos e-mails sem o editor.


## Selo de revisão (a partir de 14/12/2026)
- Toda notícia com data a partir de 14/12/2026 mostra um selo: "✓ Revisada pela equipe" se o item tiver `"revisada": true` em content/noticias.json, ou "Ainda sem revisão da equipe" se não tiver. Notícias anteriores a 14/12 não mostram selo.
- Ao publicar uma notícia que o editor APROVOU ou EDITOU, o agente grava `"revisada": true` no item. Nunca gravar `revisada: true` em item que o editor não aprovou.

## Notícias 100% automáticas (decisão do editor, 01/01/2027; vale até 16/01/2027 inclusive)

- Substitui, neste período, o pedido de aprovação. A rotina das 5h continua deixando os rascunhos; quem publica é a revisão do Professor, às 5h40. **No e-mail das 5h, não peça "aprovar / editar / descartar"**: só informe os rascunhos enviados para a revisão.
- Como abrir uma fonte: faça a busca (WebSearch) primeiro e abra com WebFetch o endereço que a busca trouxe, na conversa principal, sem subagente. Endereço que não veio de busca pede uma permissão que ninguém responde numa rotina. Se a leitura for negada, não contorne com outra ferramenta: confirme em outra matéria trazida pela busca ou deixe de fora.
- Em 17/01/2027 volta o regime com aprovação do editor.

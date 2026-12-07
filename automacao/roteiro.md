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

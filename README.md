# Pinhão-Vermelho

Site de formação, notícias e apoio. É um site estático: HTML, CSS e JavaScript puros, sem etapa de build. Todo o conteúdo fica em arquivos JSON na pasta `content/`.

## Estrutura

```
index.html          página única com as 3 partes (Formação, Notícias, Apoie)
style.css           visual
app.js              lógica: lê os arquivos de content/ e monta as telas
favicon.svg         ícone da aba (a adaga)
content/
  colunas.json      as 8 colunas de formação (título e descrição)
  pautas.json       títulos em preparação, por coluna
  glossario.json    termos clicáveis dentro dos textos
  noticias.json     lista de notícias
  config.json       chave Pix e nome do titular
  textos/
    indice.json     lista, em ordem, dos arquivos de texto publicados
    c1-t1.json      texto 1 da coluna 1 (e assim por diante)
```

## Publicar um texto novo

1. Crie `content/textos/cN-tM.json` (N = número da coluna, M = número do texto), copiando o formato de um existente:

```json
{
  "coluna": 1,
  "titulo": "Título do texto",
  "gancho": "Frase de abertura.",
  "base": "O conteúdo principal.",
  "aprofundar": "Para ir além: leituras e próximos passos.",
  "pergunta": { "p": "Pergunta?", "o": ["Opção A", "Opção B", "Opção C"], "c": 1 }
}
```

`c` é a posição da resposta certa, contando a partir de 0. O campo `pergunta` é opcional.

2. Acrescente o nome do arquivo ao final de `content/textos/indice.json`. A ordem dessa lista define a ordem dos textos dentro de cada coluna.

## Notícias, Pix e glossário

- Notícia nova: acrescente um bloco em `content/noticias.json` com `data` (AAAA-MM-DD), `titulo`, `resumo` e, se houver, `fonte` (só links que começam com `https://`). Apague os dois blocos com `"exemplo": true`.
- Chave Pix: preencha `pix` e `titular` em `content/config.json`.
- Termo novo no glossário: acrescente `["termo", "definição"]` em `content/glossario.json`.

## Conteúdo trancado (exige conta)

Tudo o que está neste repositório é público: qualquer pessoa pode abrir os arquivos JSON pelo navegador. Por isso, **nunca coloque aqui o texto completo de um conteúdo que exige conta**. Esse conteúdo deve ficar no banco de dados, protegido por regras de acesso (previsto: Supabase). A tela de login e o banco ainda não foram implementados.

## Como testar no computador

Abrir o `index.html` direto do arquivo não funciona, porque o navegador bloqueia a leitura dos JSON. Rode um servidor local na pasta do projeto:

```
python3 -m http.server 8000
```

e abra `http://localhost:8000`.

## Publicação

Pensado para o GitHub Pages: em Settings, Pages, escolha a branch `main` e a pasta raiz. A cada alteração enviada, o site é atualizado em cerca de um minuto.

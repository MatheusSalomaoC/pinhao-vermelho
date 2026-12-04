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
  config.json       chave Pix, nome do titular e endereço do site (url_base)
  textos/
    indice.json     lista, em ordem, dos arquivos de texto publicados
    c1-t1.json      texto 1 da coluna 1 (e assim por diante)
assets/
  capas/            imagens de capa dos textos e notícias (1200 x 630 px)
  icons/            ícones do aplicativo (192, 512, maskable e apple-touch)
  fonts/            fonte dos títulos (Pirata One, licença OFL incluída)
  pix-qr.png        QR code do Pix
  og-padrao.png     imagem de prévia usada quando um texto não tem capa
p/                  páginas de compartilhamento geradas (não edite à mão)
tools/gerar_paginas.py   gera as páginas de p/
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
  "data": "2027-01-04",
  "capa": "assets/capas/c1-t6.jpg",
  "pergunta": { "p": "Pergunta?", "o": ["Opção A", "Opção B", "Opção C"], "c": 1 }
}
```

- `data` (AAAA-MM-DD) é a data de publicação. Textos com até 2 dias de publicados ganham o selo NOVO.
- `capa` é a imagem de capa, em `assets/capas/`. O ideal é 1200 x 630 px. Ela aparece no topo do texto, nas listas, na busca e na prévia do WhatsApp.
- `pergunta` é opcional. `c` é a posição da resposta certa, contando a partir de 0.
- Parágrafos separados por uma linha em branco viram parágrafos no site.

2. Acrescente o nome do arquivo ao final de `content/textos/indice.json`. A ordem dessa lista define a ordem dos textos dentro de cada coluna.

3. Rode `python3 tools/gerar_paginas.py`. Ele cria a página de compartilhamento do texto em `p/`, que faz o WhatsApp mostrar o título, a frase de abertura e a capa quando o link é colado. Sem esse passo o texto aparece no site, mas a prévia fica sem a capa.

## Notícias, Pix e glossário

- Notícia nova: acrescente um bloco em `content/noticias.json` com `data` (AAAA-MM-DD), `titulo`, `resumo`, `capa` (opcional) e, se houver, `fonte` (só links que começam com `https://`). Notícias com até 2 dias ganham o selo NOVO. Apague os dois blocos com `"exemplo": true`.
- Chave Pix: preencha `pix` e `titular` em `content/config.json`.
- Termo novo no glossário: acrescente `["termo", "definição"]` em `content/glossario.json`.

## Busca, tema e tamanho da letra

- A busca (na página inicial e na aba Buscar) procura por palavra-chave nos títulos, aberturas e textos, e nas notícias. Ela ignora acentos e maiúsculas.
- O botão de tema alterna entre claro, escuro e preto e branco. Os botões A− e A+ mudam o tamanho da letra. As duas escolhas ficam salvas no aparelho do leitor.

## Conteúdo trancado (exige conta)

Tudo o que está neste repositório é público: qualquer pessoa pode abrir os arquivos JSON pelo navegador. Por isso, **nunca coloque aqui o texto completo de um conteúdo que exige conta**. Esse conteúdo deve ficar no banco de dados, protegido por regras de acesso (previsto: Supabase). A tela de login e o banco ainda não foram implementados.

## Como testar no computador

Abrir o `index.html` direto do arquivo não funciona, porque o navegador bloqueia a leitura dos JSON. Rode um servidor local na pasta do projeto:

```
python3 -m http.server 8000
```

e abra `http://localhost:8000`.

## Aplicativo instalável (PWA)

O site pode ser instalado na tela inicial do celular e abre sem internet depois da primeira visita. O `sw.js` busca sempre a versão mais nova quando há conexão e usa a cópia guardada quando não há. Se um dia for preciso forçar a limpeza das cópias antigas nos aparelhos, troque o número de `VERSAO` no começo do `sw.js`. Ao mudar o endereço do site (por exemplo, para um domínio próprio), confira `start_url` e `scope` no `manifest.webmanifest`: eles usam caminhos relativos e normalmente não precisam de ajuste.

## Publicação

Pensado para o GitHub Pages: em Settings, Pages, escolha a branch `main` e a pasta raiz. A cada alteração enviada, o site é atualizado em cerca de um minuto.

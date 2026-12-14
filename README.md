# Pinhão-Vermelho

Site de formação, notícias e apoio. É um site estático: HTML, CSS e JavaScript puros, sem etapa de build. Todo o conteúdo fica em arquivos JSON na pasta `content/`.

## Estrutura

```
index.html          página única com as abas Notícias, Formação, Reportagens, Apoie e Buscar
style.css           visual
app.js              lógica: lê os arquivos de content/ e monta as telas
mapa.js             mapa interativo do Espírito Santo (zoom, arrastar, toque na cidade)
favicon.svg         ícone da aba (a adaga)
content/
  colunas.json      os 19 temas da Formação (slug, título e descrição), na ordem em que aparecem
  formacao.json     citações e lema que abrem a página de Formação
  pautas.json       títulos em preparação, por tema (chave = slug do tema)
  glossario.json    termos clicáveis dentro dos textos
  noticias.json     lista de notícias
  mapa-es.json      contornos dos 78 municípios do ES (malha do IBGE, via github.com/tbrugz/geodata-br)
  reportagens/
    indice.json     lista das reportagens publicadas
    r1.json         uma reportagem (e assim por diante)
  config.json       chave Pix, nome do titular e endereço do site (url_base)
  textos/
    indice.json     lista, em ordem, dos arquivos de texto publicados
    luta-de-classes-1.json   texto 1 do tema Luta de Classes (e assim por diante)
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

1. Crie `content/textos/<slug>-<número>.json` (por exemplo `moradia-1.json`), copiando o formato de um existente. O `<slug>` é o campo `slug` do tema em `content/colunas.json`:

```json
{
  "coluna": "luta-de-classes",
  "titulo": "Título do texto",
  "gancho": "Frase de abertura.",
  "base": "O conteúdo principal.",
  "aprofundar": "Para ir além: leituras e próximos passos.",
  "data": "2027-01-04",
  "capa": "assets/capas/c1-t6.jpg",
  "pergunta": { "p": "Pergunta?", "o": ["Opção A", "Opção B", "Opção C"], "c": 1 }
}
```

- `data` (AAAA-MM-DD) é a data de publicação. Textos de formação com até 30 dias ganham o selo NOVO.
- `capa` é a imagem de capa, em `assets/capas/`. O ideal é 1200 x 630 px. Ela aparece no topo do texto, nas listas, na busca e na prévia do WhatsApp.
- `pergunta` é opcional. `c` é a posição da resposta certa, contando a partir de 0.
- Parágrafos separados por uma linha em branco viram parágrafos no site.

2. Acrescente o nome do arquivo ao final de `content/textos/indice.json`. A ordem dessa lista define a ordem dos textos dentro de cada coluna.

3. Rode `python3 tools/gerar_paginas.py`. Ele cria a página de compartilhamento do texto em `p/`, que faz o WhatsApp mostrar o título, a frase de abertura e a capa quando o link é colado. Sem esse passo o texto aparece no site, mas a prévia fica sem a capa.

## Temas da Formação

Os temas ficam em `content/colunas.json`. Na página, os que têm cursos (campo `cursos`, lista de títulos) sobem para o topo; os demais seguem a ordem do arquivo. Cada um tem `slug` (nome curto sem acento, usado nos links e nos arquivos), `titulo` e `descricao`. Para reordenar, mude a ordem da lista. Para criar um tema, acrescente um bloco novo. Os textos se ligam ao tema pelo `slug`, então reordenar não quebra nada. As citações do topo da página estão em `content/formacao.json`.

## Notícias, Pix e glossário

- Notícia nova: acrescente um bloco em `content/noticias.json` com `data` (AAAA-MM-DD), `titulo`, `resumo`, `cidade` (opcional), `capa` (opcional) e, se houver, `fonte` (só links que começam com `https://`). Notícias com até 2 dias ganham o selo NOVO. Apague os blocos com `"exemplo": true`.
- `cidade` é o nome do município do ES, como no mapa (por exemplo `"Cachoeiro de Itapemirim"`). Acentos e maiúsculas não importam. Sem `cidade`, ou com um nome que não existe no mapa, a notícia conta como estadual e aparece só na lista geral.
- Link direto para as notícias de uma cidade: `#noticias-` seguido do nome sem acento e com hífens, por exemplo `#noticias-vila-velha`.
- Chave Pix: preencha `pix` e `titular` em `content/config.json`.
- Termo novo no glossário: acrescente `["termo", "definição"]` em `content/glossario.json`.

## Reportagens

Crie `content/reportagens/rN.json` e acrescente o nome do arquivo em `content/reportagens/indice.json`:

```json
{
  "titulo": "Título da reportagem",
  "linha_fina": "Uma ou duas frases que resumem o que a reportagem revela.",
  "data": "2027-02-10",
  "cidade": "Serra",
  "autor": "Nome de quem assina",
  "capa": "assets/capas/r2.jpg",
  "corpo": "Primeiro parágrafo.\n\nSegundo parágrafo.\n\n## Intertítulo\n\nMais texto."
}
```

No `corpo`, parágrafos são separados por uma linha em branco e linhas que começam com `## ` viram intertítulos. Reportagens com até 7 dias ganham o selo NOVO. Depois rode `python3 tools/gerar_paginas.py`, que também cria a página de compartilhamento da reportagem.

## Busca, tema e tamanho da letra

- A busca (na página inicial e na aba Buscar) procura por palavra-chave em notícias (inclusive pelo nome da cidade), textos de formação e reportagens. Ela ignora acentos e maiúsculas.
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

## Último vídeo na página inicial
A capa e o link vêm de `content/video.json`. Quem atualiza é a tarefa `.github/workflows/ultimo-video.yml` (GitHub Actions), a cada hora, rodando `tools/ultimo_video.py`. Vale só vídeo longo (Shorts ficam de fora). Para atualizar na hora: aba Actions do GitHub → "Último vídeo do canal" → "Run workflow".

## Pílula Vermelha na Formação
A mesma tarefa guarda em `content/pilulas.json` todo vídeo do canal com "Pílula Vermelha" no título (Short ou longo) e a capa em `assets/pilulas/`. Vídeo apagado ou tirado do ar no YouTube precisa ser removido à mão desse arquivo.

## Publicação

Pensado para o GitHub Pages: em Settings, Pages, escolha a branch `main` e a pasta raiz. A cada alteração enviada, o site é atualizado em cerca de um minuto.

## Recursos de leitura e apoio (dezembro de 2026)

- **Trilha "Comece aqui"**: `content/trilha.json` lista, em ordem, os ids dos textos (nome do arquivo sem `.json`). Hoje está desligada (lista vazia). Quando houver formações reais, coloque os ids em `textos` e ela volta sozinha.
- **Continue de onde parou**: cartão na página inicial para formações (texto aberto e não marcado como lido) e reportagens (guarda até onde a pessoa rolou). Não vale para notícias. Fica só no aparelho do leitor.
- **Ferramentas no texto**: Ouvir (voz do aparelho), Leitura focada, Imprimir ou salvar PDF, Copiar com link, Cartão para compartilhar (imagem quadrada com a frase do gancho).
- **Apoio no fim do texto**: aparece depois de marcar como lido (e no fim das reportagens).
- **Quem somos** e **Como financiamos**: textos em `content/paginas.json` (revisar antes de divulgar).
- **Barra de meta** e **valores sugeridos** na página Apoie: em `content/config.json`, campo `meta` (`ativa`, `titulo`, `arrecadado`, `objetivo`, `para`) e `valores`. A barra só aparece com `"ativa": true`.
- **WhatsApp**: em `content/config.json`, `whatsapp` (número com DDI e DDD, ex.: `5527999999999`) liga o botão "Mande uma informação da sua cidade" no mapa; `canal_whatsapp` (link `https://whatsapp.com/channel/...`) liga o convite na página inicial. Vazios, os botões não aparecem.
- **Sumário** automático em reportagens com 3 ou mais intertítulos (`## `).

## Pendências para depois do DNS, do banco de dados e da automação

- Mapa de calor nas notícias (útil quando houver notícias reais todo dia).
- Apoio mensal recorrente e notificações do aplicativo (dependem de serviço externo).
- Enquete por notícia: autorizada, fazer DEPOIS que a automação de notícias estiver rodando.
- Trocar as notícias, a reportagem e os textos de exemplo por conteúdo real.

- Grupo de WhatsApp (o canal já está em `content/config.json`; o número para o formulário de pautas por WhatsApp ainda não foi informado).


## Contas (Supabase)

- `conta.js`: entrar, criar conta (código de convite opcional), recuperar senha, progresso sincronizado, textos trancados lidos do banco e painel da equipe (`#equipe`). Fala com o Supabase pela API REST, só com a chave pública (`content/config.json`, campo `supabase`).
- O banco é criado por `01_banco_pinhao_vermelho.sql` (guardado fora do repositório, no Supabase SQL Editor).
- Textos trancados: o JSON público só tem título e gancho (`"trancado": true`); o corpo fica na tabela `conteudo_trancado`.

## Avisos, pautas, privacidade e QR code (dezembro de 2026)

- **Receba avisos** (`#avisos`): e-mail, cidade opcional e caixa de consentimento (LGPD). Grava na tabela `contatos`. **Sair da lista** (`#sair-da-lista`) apaga o e-mail pela função `sair_da_lista`. Quem tem conta liga e desliga os avisos na tela Conta.
- **Envie uma pauta** (`#pauta`): cidade, mensagem (10 a 3000 caracteres) e contato opcional. Grava na tabela `pautas`. Os dois formulários têm um campo escondido contra robôs.
- **Painel da equipe** (`#equipe`): lista as pautas (com situação: nova, em apuração, publicada, descartada) e a lista de avisos. O administrador baixa um CSV (contatos do formulário e contas que aceitaram avisos, sem repetição) para importar no Brevo.
- **Política de privacidade** e **Termos de uso**: textos em `content/paginas.json` (`privacidade`, `termos`). São rascunhos e devem ser revisados por advogado antes de divulgar. Falta decidir quem aparece como responsável pelo tratamento dos dados.
- **QR code**: `tools/gerar_paginas.py` gera `assets/qr/<id>.png` para cada texto e reportagem (precisa do módulo `cv2`). O QR aparece só na versão impressa ou em PDF. Rode o script sempre que criar texto novo.
- **Senha**: nas telas de criar conta e nova senha há campo de confirmação e a opção "Mostrar senha".

## Números do site, sequência de dias e placas "Em breve" (dezembro de 2026)

- **Números do site** (`#numeros`, só equipe): visitas anônimas, visitantes diferentes, páginas mais vistas, origens, ações (compartilhar, copiar, imprimir...), contas, avisos e pautas. Dados nas tabelas `visitas` (sem IP, sem nome, número aleatório por aparelho) e nas funções `registrar_visita` e `painel_numeros`. Quem usa "não rastrear" não é contado. A equipe pode desligar a contagem das próprias visitas no painel.
- **Seu ritmo** (tela Conta): dias seguidos entrando (`dias_ativos`, `registrar_dia`, `minha_sequencia`), formações lidas e formações respondidas (`progresso`, itens `texto:` e `resp:`).
- **Formação em breve**: `"formacao_em_breve": true` em `content/config.json` esconde todos os textos e mostra a placa EM BREVE. Para reativar, troque para `false`.
- **Reportagens**: `content/reportagens/indice.json` está vazio (mostra a placa). A reportagem de exemplo `r1.json` continua na pasta, fora do índice.
- **Canal de WhatsApp**: link em `content/config.json` (`canal_whatsapp`). O WhatsApp não permite postar no canal por programa; as notícias do dia são preparadas em texto pronto para colar.

## Adiados (reler de tempos em tempos)

Atualizado em 12/12/2026.

**Feito em 07/12/2026: coluna Concursos (#concursos), página de cada notícia (#noticia/<id>) com capa, botões de compartilhar e enquete. Em andamento (desde 07/12)**
- Página própria para cada notícia (capa, subtítulo, corpo, fonte, compartilhar, enquete).
- Coluna "Concursos e seleções abertas no ES", atualizada pela automação.
- Resumo da automação: ver o resultado da publicação de 08/12 (se a tarefa conseguiu enviar ao GitHub).

**Semana que vem**
- Revisão crítica das notícias, a partir de 14/12 (a semana de 07 a 13/12 é de prática, com publicação direta).

**Adiados**

**Futuramente**
- Mapa de calor (Microsoft Clarity ou similar; exigiria atualizar Privacidade e aviso de cookies).

**Bem futuramente**
- Revisão jurídica da Privacidade e dos Termos (não há advogado).
- Trilha "Comece aqui", quando houver formações.
- Editor de textos no estilo Blogspot (por ora tudo passa pelo Claude).

## Comentários, sugestões e redes (dezembro de 2026)

- **Comentários** ao fim de cada texto e reportagem e (recolhidos) em cada notícia. Ler é livre; comentar, responder (um nível), mandar sugestão e responder a pergunta-relâmpago exigem conta. Sugestões não aparecem no site, só no painel da equipe. Tabela `comentarios` e funções `listar_comentarios`, `comentar`, `apagar_comentario`, `ocultar_comentario`, `comentarios_recentes`, `definir_apelido`. Limite de 10 envios por hora por conta. A equipe oculta ou apaga em `#equipe`. O nome mostrado é o apelido definido em Conta (padrão "Leitor xxxx", nunca o e-mail).
- **Pautas** agora exigem conta (tabela `pautas.user_id`, limite de 5 por hora); para quem não quer conta, o e-mail pinhaovermelho@gmail.com.
- **Redes sociais**: `redes` em `content/config.json` (links vazios não aparecem). Aparecem no rodapé, início, textos, reportagens, notícias, Em breve, Quem somos, Apoie e telas de agradecimento. Cliques são contados no painel como "Clicou na rede".

## Newsletter semanal (12/12/2026)
- No perfil (#conta) o leitor escolhe a cidade e liga "Newsletter semanal" (colunas `cidade`, `newsletter`, `token_newsletter` em `perfis`; RPC `definir_minha_newsletter`). Desliga ali ou pelo descadastro da Brevo.
- Botão "Excluir minha conta" no perfil (RPC `excluir_minha_conta`; apaga progresso, votos e comentários; o único admin não pode se excluir).

## Newsletter via Brevo (12/12/2026, substitui o envio pelo Gmail)
- Leitor liga a newsletter no perfil -> função `sincronizar-brevo` (Supabase) põe e-mail + CIDADE na lista "Newsletter semanal" da Brevo. Descadastro pela própria Brevo -> `brevo-webhook` desliga no perfil.
- Toda sexta 18h a tarefa agendada gera `python3 tools/newsletter.py --brevo saida`, cria o rascunho "Newsletter semanal AAAA-MM-DD" na Brevo (remetente nao-responda@pinhaovermelho.com.br), envia teste ao editor e agenda o envio para sábado 8h pela função `agendar-campanha` (sem revisão manual, decisão do editor em 12/12/2026).
- Configurado e testado em 12/12: segredos BREVO_API_KEY e WEBHOOK_SECRET no Supabase, webhook `site_pinhao_vermelho_descadastro` na Brevo, sincronização (lista "Newsletter semanal", atributo CIDADE) e blocos por cidade. Observação: no plano gratuito a Brevo coloca o selo "Sent with Brevo"; e-mail pode cair em Promoções do Gmail (decisão: manter o visual).

## Loja: preços (12/12/2026)
- Preços lidos nas páginas da Hotmart em 12/12/2026 e gravados em `content/loja.json` (`preco`, `preco_valor`, `preco_nota`): F1 completo R$ 97,90; cada ano do F1 R$ 24,90; F2 R$ 87,90; Ensino Médio R$ 74,90. Se mudarem na Hotmart, atualizar o JSON e rodar `python3 tools/gerar_noticias.py`.
- Autoria: todos os e-books da loja são da profª Letícia Lima (confirmado pelo editor).

## Selo de revisão (14/12/2026)
- Notícias de 14/12/2026 em diante mostram "✓ Revisada pela equipe" (`"revisada": true` em content/noticias.json) ou "Ainda sem revisão da equipe". Detalhes para a automação em automacao/roteiro.md.

## CAPTCHA (12/12/2026)
- Cloudflare Turnstile no entrar, criar conta e esqueci a senha (`conta.js`: tsMonta/tsBody). Chave pública em `content/config.json` (`turnstile_chave`); chave secreta só no Supabase (Authentication > Attack Protection). Ligado e testado pelo editor em 12/12. A Cloudflare tem o domínio adicionado como "Finish setup" (pendente): NÃO trocar nameservers.

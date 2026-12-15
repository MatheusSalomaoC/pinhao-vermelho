#!/usr/bin/env python3
"""Gera, para cada notícia de content/noticias.json:
 - capa ilustrativa em assets/noticias/<id>.png (1200x630, criada com Pillow, sem fotos de terceiros)
 - página de compartilhamento n/<id>.html (etiquetas og: + texto legível + redirecionamento)
e também o sitemap.xml e o robots.txt.
Uso: python3 tools/gerar_noticias.py  (rode sempre que mudar notícias)"""
import html, json, os, re
from PIL import Image, ImageDraw, ImageFont
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
J = lambda p: json.load(open(os.path.join(R, p), encoding="utf-8"))
cfg = J("content/config.json"); base = cfg["url_base"].rstrip("/") + "/"
N = J("content/noticias.json")
TEMAS = {"trabalho": ("Trabalho e salário", (143, 16, 36), (255, 255, 255)),
         "lutas": ("Lutas e movimentos", (90, 31, 130), (255, 255, 255)),
         "servicos": ("Serviços e custo de vida", (245, 196, 0), (43, 10, 20)),
         "poder": ("Poder e dinheiro público", (43, 10, 20), (245, 196, 0))}
FP = os.path.join(R, "assets/fonts/PirataOne-Regular.ttf")
FS = next((f for f in ("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", "C:/Windows/Fonts/arialbd.ttf") if os.path.exists(f)), "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf")
os.makedirs(os.path.join(R, "assets/noticias"), exist_ok=True)
os.makedirs(os.path.join(R, "n"), exist_ok=True)
for f in os.listdir(os.path.join(R, "n")):
    if f.endswith(".html"): os.remove(os.path.join(R, "n", f))

def capa(n):
    nome, bg, fg = TEMAS.get(n.get("tema"), TEMAS["trabalho"])
    im = Image.new("RGB", (1200, 630), bg); d = ImageDraw.Draw(im)
    claro = tuple(min(255, int(c + (255 - c) * .12)) for c in bg)
    for x in range(-630, 1200, 90):
        d.polygon([(x, 630), (x + 45, 630), (x + 675, 0), (x + 630, 0)], fill=claro)
    d.rectangle([0, 0, 1200, 18], fill=fg); d.rectangle([0, 612, 1200, 630], fill=fg)
    d.text((70, 80), nome.upper(), font=ImageFont.truetype(FS, 34), fill=fg)
    cid = n.get("cidade") or ("Brasil" if n.get("abrangencia") == "nacional" else "Espírito Santo")
    tam = 190
    while tam > 70 and ImageFont.truetype(FP, tam).getlength(cid) > 1060: tam -= 6
    d.text((70, 200), cid, font=ImageFont.truetype(FP, tam), fill=fg)
    d.text((70, 520), "Pinhão-Vermelho", font=ImageFont.truetype(FP, 64), fill=fg)
    d.text((70, 585), "pinhaovermelho.com.br", font=ImageFont.truetype(FS, 22), fill=fg)
    im.save(os.path.join(R, "assets/noticias", n["id"] + ".png"), optimize=True)


import datetime, shutil
TPL = open(os.path.join(R, "index.html"), encoding="utf-8").read()
TPL = re.sub(r"<main id=\"app\">.*?</main>", "<main id=\"app\"></main>", TPL, flags=re.S)
e = lambda s: html.escape(s or "", quote=True)
SITE = "Pinhão-Vermelho"
OGPAD = base + "assets/og-padrao.png"
FEED_LINK = '<link rel="alternate" type="application/rss+xml" title="Pinhão-Vermelho: notícias" href="feed.xml">'

def pagina(path_rel, titulo, desc, canon, main_html, pv, og=OGPAD, tipo="website", extra=""):
    t = TPL
    t = re.sub(r"<title>.*?</title>", "<title>%s</title>" % e(titulo), t, count=1)
    t = re.sub(r'<meta name="description" content="[^"]*">', '<meta name="description" content="%s">' % e(desc), t, count=1)
    t = re.sub(r'<meta property="og:type" content="[^"]*">', '<meta property="og:type" content="%s">' % tipo, t, count=1)
    t = re.sub(r'<meta property="og:title" content="[^"]*">', '<meta property="og:title" content="%s">' % e(titulo), t, count=1)
    t = re.sub(r'<meta property="og:description" content="[^"]*">', '<meta property="og:description" content="%s"><meta property="og:url" content="%s">' % (e(desc), e(canon)), t, count=1)
    t = re.sub(r'<meta property="og:image" content="[^"]*">', '<meta property="og:image" content="%s">' % e(og), t, count=1)
    t = re.sub(r'<link rel="canonical"[^>]*>', "", t)
    head_add = '<link rel="canonical" href="%s">%s%s' % (e(canon), FEED_LINK if "feed.xml" not in t else "", extra)
    if pv:
        head_add += '<script>window.PV_PAGE=%s;</script>' % json.dumps(pv)
        t = t.replace('<meta charset="utf-8">', '<meta charset="utf-8"><base href="/">', 1)
    t = t.replace('<link rel="stylesheet"', head_add + '<link rel="stylesheet"', 1)
    t = t.replace('<main id="app"></main>', '<main id="app">%s</main>' % main_html, 1)
    full = os.path.join(R, path_rel)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    open(full, "w", encoding="utf-8").write(t)

def datapt(d): 
    y, m, dd = d.split("-"); return "%s/%s/%s" % (dd, m, y)
def mdparas(txt):
    out = []
    for bloco in re.split(r"\n\s*\n", txt.strip()):
        b = bloco.strip()
        if b.startswith("## "): out.append("<h2>%s</h2>" % e(b[3:]))
        else: out.append("<p>%s</p>" % e(b).replace("\n", "<br>"))
    return "".join(out)

# --- limpa pastas geradas
for d in ("n", "noticias", "concursos", "loja", "apoie", "quem-somos", "como-financiamos"):
    shutil.rmtree(os.path.join(R, d), ignore_errors=True)
os.makedirs(os.path.join(R, "n"), exist_ok=True)
os.makedirs(os.path.join(R, "assets/noticias"), exist_ok=True)

N.sort(key=lambda n: (n["data"], n["id"]), reverse=True)
urls = []   # (loc, lastmod)
MENU_EST = ('<p class="ui"><a href="/noticias/">Todas as notícias</a> · <a href="/concursos/">Concursos no ES</a> · '
            '<a href="/loja/">Loja</a> · <a href="/apoie/">Apoie</a> · <a href="/quem-somos/">Quem somos</a></p>')

# --- notícias individuais
for n in N:
    foto = n.get("capa") and os.path.exists(os.path.join(R, n["capa"]))
    if not foto: capa(n)
    img = base + (n["capa"] if foto else "assets/noticias/" + n["id"] + ".png")
    url = base + "n/" + n["id"] + ".html"
    corpo = "".join("<p>%s</p>" % e(p) for p in n["corpo"])
    onde = n.get("cidade") or ("Brasil" if n.get("abrangencia") == "nacional" else "Espírito Santo")
    selo = ("" if n["data"] < "2026-12-14" else (' · <span class="selo rev">✓ Revisada pela equipe</span>' if n.get("revisada") is True else ' · <span class="selo">Ainda sem revisão da equipe</span>'))
    main = ('<p class="ui"><a href="/noticias/">← Todas as notícias</a></p><article><p class="ui mut">%s · %s%s</p><h1>%s</h1><p class="lead"><em>%s</em></p>%s'
            '<div class="aviso pqi"><p><b>Por que importa.</b> %s</p></div><p>Fonte original: <a href="%s" rel="noopener">%s</a>. Resumo com palavras próprias; o site usa IA e pode errar, confira a fonte.</p></article>%s'
            % (datapt(n["data"]), e(onde), selo, e(n["titulo"]), e(n["subtitulo"]), corpo, e(n["por_que"]), e(n["fonte"]), e(n["fonte_nome"]), MENU_EST))
    ld = json.dumps({"@context": "https://schema.org", "@type": "NewsArticle", "headline": n["titulo"], "datePublished": n["data"],
                     "image": [img], "description": n["subtitulo"], "mainEntityOfPage": url, "articleSection": onde,
                     "author": {"@type": "Organization", "name": SITE}, "publisher": {"@type": "Organization", "name": SITE}}, ensure_ascii=False)
    pagina("n/%s.html" % n["id"], n["titulo"] + " | " + SITE, n["subtitulo"], url, main, "noticia/" + n["id"], og=img, tipo="article",
           extra='<script type="application/ld+json">%s</script>' % ld)
    urls.append((url, n["data"]))

# --- lista de notícias
dias = {}
for n in N: dias.setdefault(n["data"], []).append(n)
lista = "".join('<h2>%s</h2><ul>%s</ul>' % (datapt(d), "".join('<li><a href="/n/%s.html">%s</a> <span class="mut">(%s)</span><br>%s</li>' % (n["id"], e(n["titulo"]), e(n.get("cidade") or ("Brasil" if n.get("abrangencia") == "nacional" else "ES")), e(n["subtitulo"])) for n in L)) for d, L in dias.items())
pagina("noticias/index.html", "Notícias do Espírito Santo para quem trabalha | " + SITE,
       "Notícias de cada cidade do Espírito Santo e do Brasil, do ponto de vista de quem trabalha, com fonte original.",
       base + "noticias/", "<h1>Notícias</h1><p>O Espírito Santo, cidade por cidade, e o que acontece no Brasil, do ponto de vista de quem trabalha. Sempre com a fonte original.</p>" + lista + MENU_EST, "noticias")
urls.append((base + "noticias/", N[0]["data"] if N else None))

# --- concursos
CO = J("content/concursos.json")
hoje = datetime.date.today().isoformat()
abertos = [c for c in CO if not c.get("inscricao_fim") or c["inscricao_fim"] >= hoje]
def cli(c):
    campos = [("Vagas", c["vagas"]), ("Cargos", c["cargos"]), ("Salário", c["salario"]), ("Inscrição", (datapt(c["inscricao_inicio"]) + " a " if c.get("inscricao_inicio") else "até ") + datapt(c["inscricao_fim"]) if c.get("inscricao_fim") else ""), ("Taxa", c.get("taxa")), ("Banca", c.get("banca")), ("Prova", c.get("prova"))]
    return '<article><h2>%s</h2><p>%s%s</p><ul>%s</ul><p><a href="%s" rel="noopener">Fonte: %s</a></p></article>' % (e(c["orgao"]), e(c["tipo"]), (" · " + e(c["cidade"])) if c.get("cidade") else "", "".join("<li><b>%s:</b> %s</li>" % (a, e(b)) for a, b in campos if b), e(c["fonte"]), e(c.get("fonte_nome") or "fonte"))
pagina("concursos/index.html", "Concursos e seleções abertas no ES | " + SITE,
       "Concursos públicos e processos seletivos abertos no Espírito Santo, com prazo, salário, taxa e link do edital.",
       base + "concursos/", "<h1>Concursos e seleções abertas no ES</h1><p>Vagas públicas no Espírito Santo, com prazo, salário e link da fonte. Confira sempre o edital oficial: o site usa IA e pode errar.</p>" + "".join(cli(c) for c in abertos) + MENU_EST, "concursos")
urls.append((base + "concursos/", None))

# --- loja
LJ = J("content/loja.json")
def prods(cats):
    for c in cats:
        for p in c.get("produtos", []): yield p, c
        yield from prods(c.get("filhos", []))
def loja_html(cats, nivel=2):
    out = ""
    for c in cats:
        out += "<h%d>%s</h%d><p>%s</p>" % (nivel, e(c["titulo"]), nivel, e(c.get("descricao", "")))
        if c.get("professora"): out += "<p>%s. %s</p>" % (e(c["professora"]["nome"]), e(c["professora"]["texto"]))
        out += "".join('<p><b><a href="/loja/produto/%s/">%s</a></b>: %s (%s)</p>' % (p["id"], e(p["titulo"]), e(p["breve"]), e(p["preco"])) for p in c.get("produtos", []))
        out += loja_html(c.get("filhos", []), nivel + 1)
    return out
pagina("loja/index.html", "Loja: material didático para escolas, professores e famílias | " + SITE,
       "Atividades de Língua Portuguesa e Literatura do 1º ano ao Ensino Médio, em PDF, em parceria com a professora Letícia Lima.",
       base + "loja/", "<h1>Loja</h1><p>%s</p>%s%s" % (e(LJ.get("intro", "")), loja_html(LJ.get("categorias", [])), MENU_EST), "loja")
urls.append((base + "loja/", None))
for p, c in prods(LJ.get("categorias", [])):
    u = base + "loja/produto/%s/" % p["id"]; img = base + p["imagem"]
    main = ('<p class="ui"><a href="/loja/">← Loja</a></p><h1>%s</h1><p class="lead"><em>%s</em></p><img class="prod-foto" src="/%s" alt="Capa do material: %s" width="720" height="720"><p class="prod-preco"><b>%s</b></p><p>%s</p><p class="ui mut">%s · %s</p><p><a class="btn" href="%s" rel="noopener noreferrer">Comprar na Hotmart</a></p>%s'
            % (e(p["titulo"]), e(p["subtitulo"]), e(p["imagem"]), e(p["titulo"]), e(p["preco"]), e(p["descricao"]), e(p["atividades"]), e(p["formato"]), e(p["link"]), MENU_EST))
    ld = json.dumps({"@context": "https://schema.org", "@type": "Product", "name": "Leitura, Língua e Literatura: " + p["titulo"], "description": p["descricao"], "image": [img], "brand": {"@type": "Brand", "name": SITE}, "offers": {"@type": "Offer", "priceCurrency": "BRL", "price": p["preco_valor"], "url": p["link"], "availability": "https://schema.org/InStock"}}, ensure_ascii=False)
    pagina("loja/produto/%s/index.html" % p["id"], p["titulo"] + " | Loja | " + SITE, p["breve"], u, main, "loja/produto/" + p["id"], og=img,
           extra='<script type="application/ld+json">%s</script>' % ld)
    urls.append((u, None))

# --- páginas de texto
PG = J("content/paginas.json")
for slug, tit in (("quem-somos", "Quem somos"), ("como-financiamos", "Como financiamos")):
    if slug in PG:
        pagina("%s/index.html" % slug, tit + " | " + SITE, PG[slug]["corpo"].split("\n")[0][:160], base + slug + "/", "<h1>%s</h1>%s%s" % (tit, mdparas(PG[slug]["corpo"]), MENU_EST), slug)
        urls.append((base + slug + "/", None))
pagina("apoie/index.html", "Apoie o Pinhão-Vermelho | " + SITE, "Apoie o Pinhão-Vermelho por Pix ou com apoio mensal no Apoia-se. Sem patrocínio de empresas.",
       base + "apoie/", "<h1>Apoie o site</h1><p>O Pinhão-Vermelho é um projeto coletivo e colaborativo, sem financiamento público ou privado. Dependemos da contribuição de quem lê para seguir produzindo e manter o site no ar. Apoie por Pix ou com apoio mensal no Apoia-se.</p>" + MENU_EST, "apoie")
urls.append((base + "apoie/", None))

# --- página inicial (bloco rastreável dentro do index.html)
bloco = ('<div id="seo"><h1>Pinhão-Vermelho</h1><p>Notícias e formação do Espírito Santo, do ponto de vista de quem trabalha.</p><h2>Últimas notícias</h2><ul>%s</ul><h2>Concursos abertos</h2><ul>%s</ul>%s</div>'
         % ("".join('<li><a href="/n/%s.html">%s</a></li>' % (n["id"], e(n["titulo"])) for n in N[:10]),
            "".join('<li><a href="/concursos/">%s</a></li>' % e(c["orgao"]) for c in abertos[:8]), MENU_EST))
idx = open(os.path.join(R, "index.html"), encoding="utf-8").read()
idx = re.sub(r'<main id="app">.*?</main>', lambda m: '<main id="app">%s</main>' % bloco, idx, flags=re.S)
if 'rel="canonical"' not in idx:
    idx = idx.replace('<link rel="icon"', '<link rel="canonical" href="%s"><link rel="icon"' % base, 1)
if "feed.xml" not in idx:
    idx = idx.replace('<link rel="icon"', FEED_LINK + '<link rel="icon"', 1)
open(os.path.join(R, "index.html"), "w", encoding="utf-8").write(idx)
urls.insert(0, (base, N[0]["data"] if N else None))

# --- sitemap, robots, feed
# as páginas p/ só redirecionam para #texto-... (servem à prévia do WhatsApp): ficam fora do sitemap
open(os.path.join(R, "sitemap.xml"), "w", encoding="utf-8").write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "".join("<url><loc>%s</loc>%s</url>\n" % (html.escape(u), ("<lastmod>%s</lastmod>" % d) if d else "") for u, d in urls) + "</urlset>\n")
open(os.path.join(R, "robots.txt"), "w").write("User-agent: *\nAllow: /\nSitemap: %ssitemap.xml\n" % base)
def rfc(d): return datetime.datetime.strptime(d, "%Y-%m-%d").replace(hour=12).strftime("%a, %d %b %Y %H:%M:%S -0300")
itens = "".join("<item><title>%s</title><link>%s</link><guid isPermaLink=\"true\">%s</guid><pubDate>%s</pubDate><description>%s</description></item>\n" % (html.escape(n["titulo"]), base + "n/" + n["id"] + ".html", base + "n/" + n["id"] + ".html", rfc(n["data"]), html.escape(n["subtitulo"])) for n in N[:40])
open(os.path.join(R, "feed.xml"), "w", encoding="utf-8").write('<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>Pinhão-Vermelho: notícias</title><link>%s</link><description>Notícias do Espírito Santo e do Brasil, do ponto de vista de quem trabalha.</description><language>pt-BR</language>\n%s</channel></rss>\n' % (base, itens))
print(len(N), "notícias;", len(urls), "URLs no sitemap; feed.xml gerado")

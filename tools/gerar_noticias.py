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
FS = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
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

mapa = J("content/mapa-es.json") if os.path.exists(os.path.join(R, "content/mapa-es.json")) else {"cidades": []}
for n in N:
    foto = n.get('capa') and os.path.exists(os.path.join(R, n['capa']))
    if not foto: capa(n)
    e = lambda s: html.escape(s or "", quote=True)
    url = base + "n/" + n["id"] + ".html"; dest = base + "#noticia/" + n["id"]
    img = base + (n["capa"] if foto else "assets/noticias/" + n["id"] + ".png")
    corpo = "".join("<p>%s</p>" % e(p) for p in n["corpo"])
    ld = json.dumps({"@context": "https://schema.org", "@type": "NewsArticle", "headline": n["titulo"], "datePublished": n["data"],
                     "image": [img], "description": n["subtitulo"], "mainEntityOfPage": url,
                     "author": {"@type": "Organization", "name": "Pinhão-Vermelho"}, "publisher": {"@type": "Organization", "name": "Pinhão-Vermelho"}}, ensure_ascii=False)
    open(os.path.join(R, "n", n["id"] + ".html"), "w", encoding="utf-8").write(f"""<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(n['titulo'])} | Pinhão-Vermelho</title>
<meta name="description" content="{e(n['subtitulo'])}">
<link rel="canonical" href="{e(url)}">
<meta property="og:type" content="article"><meta property="og:site_name" content="Pinhão-Vermelho">
<meta property="og:title" content="{e(n['titulo'])}"><meta property="og:description" content="{e(n['subtitulo'])}">
<meta property="og:image" content="{e(img)}"><meta property="og:url" content="{e(url)}">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">{ld}</script>
<script>location.replace({json.dumps(dest)});</script></head>
<body><article><h1>{e(n['titulo'])}</h1><p><em>{e(n['subtitulo'])}</em></p>{corpo}
<p><strong>Por que importa:</strong> {e(n['por_que'])}</p>
<p>Fonte: <a href="{e(n['fonte'])}">{e(n['fonte_nome'])}</a></p>
<p><a href="{e(dest)}">Abrir no Pinhão-Vermelho</a></p></article></body></html>
""")
urls = [base] + [base + "n/" + n["id"] + ".html" for n in N]
for pdir in ("p",):
    if os.path.isdir(os.path.join(R, pdir)):
        urls += [base + pdir + "/" + f for f in sorted(os.listdir(os.path.join(R, pdir))) if f.endswith(".html")]
open(os.path.join(R, "sitemap.xml"), "w", encoding="utf-8").write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "".join("<url><loc>%s</loc></url>\n" % html.escape(u) for u in urls) + "</urlset>\n")
open(os.path.join(R, "robots.txt"), "w").write("User-agent: *\nAllow: /\nSitemap: %ssitemap.xml\n" % base)
print(len(N), "notícias, capas e páginas geradas")

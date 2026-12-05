#!/usr/bin/env python3
"""Gera uma página de compartilhamento para cada texto e reportagem em p/<id>.html.

Por que existe: o WhatsApp e as redes sociais só leem o HTML bruto da página,
sem executar JavaScript. Cada página gerada traz o título, a frase de abertura
e a imagem de capa do texto nas etiquetas "og:", e depois leva o leitor ao texto.

Uso (na pasta do projeto):  python3 tools/gerar_paginas.py
Rode sempre que criar ou alterar um texto ou uma capa.
"""
import html, json, os, sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def ler(caminho):
    with open(os.path.join(RAIZ, caminho), encoding="utf-8") as f:
        return json.load(f)

config = ler("content/config.json")
base = config["url_base"].rstrip("/") + "/"
indice = ler("content/textos/indice.json")

pasta = os.path.join(RAIZ, "p")
os.makedirs(pasta, exist_ok=True)
for antigo in os.listdir(pasta):
    if antigo.endswith(".html"):
        os.remove(os.path.join(pasta, antigo))

itens = []
for arquivo in indice:
    t = ler("content/textos/" + arquivo)
    itens.append((arquivo[:-5], t["titulo"], t.get("gancho", ""), t.get("capa") or "", "#texto-"))
caminho_rep = os.path.join(RAIZ, "content/reportagens/indice.json")
if os.path.exists(caminho_rep):
    for arquivo in ler("content/reportagens/indice.json"):
        r = ler("content/reportagens/" + arquivo)
        itens.append((arquivo[:-5], r["titulo"], r.get("linha_fina", ""), r.get("capa") or "", "#reportagem-"))

for id_, titulo_txt, resumo, capa, rota in itens:
    t = {"titulo": titulo_txt, "gancho": resumo}
    if capa and not os.path.exists(os.path.join(RAIZ, capa)):
        print("AVISO: capa não encontrada para", id_, "->", capa, file=sys.stderr)
        capa = ""
    imagem = base + (capa or "assets/og-padrao.png")
    titulo = html.escape(t["titulo"] + " | Pinhão-Vermelho", quote=True)
    descricao = html.escape(t.get("gancho", ""), quote=True)
    url = base + "p/" + id_ + ".html"
    destino = base + rota + id_
    pagina = f"""<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{titulo}</title>
<meta name="description" content="{descricao}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Pinhão-Vermelho">
<meta property="og:title" content="{html.escape(t['titulo'], quote=True)}">
<meta property="og:description" content="{descricao}">
<meta property="og:image" content="{html.escape(imagem, quote=True)}">
<meta property="og:url" content="{html.escape(url, quote=True)}">
<meta name="twitter:card" content="summary_large_image">
<script>location.replace({json.dumps(destino)});</script>
</head>
<body>
<p><a href="{html.escape(destino, quote=True)}">Abrir o texto: {html.escape(t['titulo'])}</a></p>
</body>
</html>
"""
    with open(os.path.join(pasta, id_ + ".html"), "w", encoding="utf-8") as f:
        f.write(pagina)
    print("ok", id_)

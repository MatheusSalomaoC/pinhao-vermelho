#!/usr/bin/env python3
"""Busca o último vídeo longo do canal no YouTube (sem Shorts) e grava
content/video.json e a capa em assets/video/. Só usa a biblioteca padrão.
Roda sozinho a cada hora (.github/workflows/ultimo-video.yml)."""
import hashlib, json, os, time, urllib.request
import xml.etree.ElementTree as ET
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CANAL = "UCdSAqNKuOvaC7HfawEjgnAA"
# "UULF" + id do canal sem o "UC" = lista só dos vídeos longos
FEED = "https://www.youtube.com/feeds/videos.xml?playlist_id=UULF" + CANAL[2:]
NS = {"a": "http://www.w3.org/2005/Atom", "yt": "http://www.youtube.com/xml/schemas/2015"}

def baixar(url):
    for i in range(4):
        try:
            with urllib.request.urlopen(url, timeout=30) as r:
                return r.read()
        except Exception as e:
            erro = e
            time.sleep(5 * (i + 1))
    raise erro

def main():
    try:
        itens = ET.fromstring(baixar(FEED)).findall("a:entry", NS)
    except Exception as e:  # o YouTube falha às vezes: mantém o vídeo atual
        print("::warning::Não consegui ler o canal: %s" % e)
        return
    if not itens:
        print("::warning::Lista de vídeos vazia")
        return
    v = max(itens, key=lambda x: x.findtext("a:published", "", NS))
    vid = v.findtext("yt:videoId", "", NS)
    try:
        img = baixar("https://i.ytimg.com/vi/%s/maxresdefault.jpg" % vid)
    except Exception:
        img = baixar("https://i.ytimg.com/vi/%s/hqdefault.jpg" % vid)
    # o código no nome faz o celular baixar de novo quando a miniatura muda
    nome = "%s-%s.jpg" % (vid, hashlib.md5(img).hexdigest()[:8])
    pasta = os.path.join(R, "assets", "video")
    os.makedirs(pasta, exist_ok=True)
    for f in os.listdir(pasta):
        if f != nome:
            os.remove(os.path.join(pasta, f))
    with open(os.path.join(pasta, nome), "wb") as f:
        f.write(img)
    dado = {"id": vid, "titulo": v.findtext("a:title", "", NS),
            "url": "https://www.youtube.com/watch?v=" + vid,
            "data": v.findtext("a:published", "", NS)[:10],
            "capa": "assets/video/" + nome}
    with open(os.path.join(R, "content", "video.json"), "w", encoding="utf-8", newline="\n") as f:
        json.dump(dado, f, ensure_ascii=False, indent=2)
        f.write("\n")
    print(vid, dado["titulo"])

if __name__ == "__main__":
    main()

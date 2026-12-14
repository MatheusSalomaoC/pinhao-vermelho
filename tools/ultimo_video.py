#!/usr/bin/env python3
"""Lê o canal no YouTube e atualiza:
- content/video.json + assets/video/: último vídeo longo (sem Shorts), da página inicial;
- content/pilulas.json + assets/pilulas/: todos os vídeos da série "Pílula Vermelha"
  (Shorts ou longos), da página Formação. A série é reconhecida pelo título.
Só usa a biblioteca padrão.
Roda sozinho a cada hora (.github/workflows/ultimo-video.yml)."""
import hashlib, json, os, re, time, urllib.request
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

def pilulas():
    """Junta as Pílulas novas às já guardadas. O YouTube só lista os 15 vídeos
    mais recentes, por isso a lista nunca é refeita do zero."""
    try:
        itens = ET.fromstring(baixar("https://www.youtube.com/feeds/videos.xml?channel_id=" + CANAL)).findall("a:entry", NS)
    except Exception as e:
        print("::warning::Não consegui ler o canal (Pílulas): %s" % e)
        return
    arq = os.path.join(R, "content", "pilulas.json")
    guardadas = {}
    if os.path.exists(arq):
        with open(arq, encoding="utf-8") as f:
            guardadas = {p["id"]: p for p in json.load(f)}
    pasta = os.path.join(R, "assets", "pilulas")
    os.makedirs(pasta, exist_ok=True)
    for v in itens:
        titulo = v.findtext("a:title", "", NS)
        if not re.search(r"p[íi]lula\s+vermelha", titulo, re.I):
            continue
        vid = v.findtext("yt:videoId", "", NS)
        img = None
        for tipo in ("oardefault", "hqdefault"):  # oardefault = capa em pé (Shorts)
            try:
                with urllib.request.urlopen("https://i.ytimg.com/vi/%s/%s.jpg" % (vid, tipo), timeout=30) as r:
                    img = r.read()
                break
            except Exception:
                pass
        if img is None:
            continue
        nome = "%s-%s.jpg" % (vid, hashlib.md5(img).hexdigest()[:8])
        for f in os.listdir(pasta):
            if f.startswith(vid + "-") and f != nome:
                os.remove(os.path.join(pasta, f))
        with open(os.path.join(pasta, nome), "wb") as f:
            f.write(img)
        n = re.search(r"vermelha\D{0,4}(\d+)", titulo, re.I)
        guardadas[vid] = {"id": vid, "n": int(n.group(1)) if n else 0, "titulo": titulo,
                          "data": v.findtext("a:published", "", NS)[:10], "capa": "assets/pilulas/" + nome}
    lista = sorted(guardadas.values(), key=lambda p: (p["n"], p["data"]))
    with open(arq, "w", encoding="utf-8", newline="\n") as f:
        json.dump(lista, f, ensure_ascii=False, indent=2)
        f.write("\n")
    print("Pílulas:", len(lista))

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
    pilulas()

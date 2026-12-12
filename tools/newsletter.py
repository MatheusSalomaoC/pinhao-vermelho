#!/usr/bin/env python3
"""Gera a newsletter semanal do Pinhão-Vermelho (um e-mail por leitor).

Uso:
  python3 tools/newsletter.py --brevo pasta_saida [--hoje AAAA-MM-DD]   (campanha única para a Brevo)
  python3 tools/newsletter.py usuarios.json pasta_saida [--hoje AAAA-MM-DD]

usuarios.json: lista de {"email": "...", "cidade": "Colatina", "token": "<uuid>"}
Para cada leitor cria pasta_saida/<n>.json com {to, subject, html, text} e
pasta_saida/indice.json. A tarefa agendada de sábado envia cada um pelo Gmail.
"""
import json, os, re, sys, html, datetime

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
J = lambda p: json.load(open(os.path.join(R, p), encoding="utf-8"))
E = lambda s: html.escape(str(s or ""), quote=True)
CFG = J("content/config.json")
BASE = (CFG.get("url_base") or "https://pinhaovermelho.com.br/").rstrip("/") + "/"
NOT = J("content/noticias.json")
CONC = J("content/concursos.json")

PUR, YEL, RED, BG, CARD, LINE, FG, MUT = "#5a1f82", "#f5c400", "#8f1024", "#fff3bd", "#fffbe6", "#e3cc72", "#2b0a14", "#6e4a55"
TITULO = "font-family:Impact,'Arial Narrow',Arial,sans-serif;font-weight:400;text-transform:uppercase;letter-spacing:.03em;"
SERIF = "font-family:Georgia,'Times New Roman',serif;"

def dbr(iso):
    p = str(iso).split("-"); return "%s/%s/%s" % (p[2], p[1], p[0]) if len(p) == 3 else str(iso)

def vagas(c):
    m = re.search(r"\d[\d.]*", str(c.get("vagas") or ""))
    return int(m.group(0).replace(".", "")) if m else 0

def sel(hoje, cidade):
    ini = (hoje - datetime.timedelta(days=7)).isoformat()
    sem = [n for n in NOT if str(n.get("data", "")) >= ini]
    sem.sort(key=lambda n: (n["data"], n.get("id", "")), reverse=True)
    nac = [n for n in sem if n.get("abrangencia") == "nacional"][:3]
    local = [n for n in sem if n.get("cidade") == cidade and n.get("abrangencia") != "nacional"][:4]
    ids = {n["id"] for n in local}
    est = [n for n in sem if n.get("abrangencia") != "nacional" and n["id"] not in ids]
    est = [n for n in sorted(est, key=lambda n: (not not n.get("cidade"), -int(n["data"].replace("-", ""))))][:4]
    hj = hoje.isoformat()
    conc = [c for c in CONC if c.get("inscricao_fim") and c["inscricao_fim"] >= hj and (not c.get("inscricao_inicio") or c["inscricao_inicio"] <= hj)]
    conc.sort(key=vagas, reverse=True)
    return local, est, nac, conc[:3]

def item(n, mostra_cidade):
    onde = n.get("cidade") or ("Brasil" if n.get("abrangencia") == "nacional" else "Espírito Santo")
    return ('<tr><td style="padding:12px 16px;border-top:1px solid %s;">'
            '<div style="font:12px Arial,sans-serif;color:%s;">%s</div>'
            '<a href="%sn/%s.html" style="%s font-size:20px;line-height:1.25;color:%s;text-decoration:none;font-weight:bold;">%s</a>'
            '<div style="%s font-size:15px;line-height:1.5;color:%s;margin-top:4px;">%s</div></td></tr>'
            % (LINE, MUT, dbr(n["data"]) + ((" · " + E(onde)) if mostra_cidade else ""), BASE, E(n["id"]), SERIF, PUR, E(n["titulo"]), SERIF, FG, E(n.get("subtitulo", ""))))

def bloco(titulo, linhas_html):
    return ('<tr><td style="padding:18px 20px 0;"><table role="presentation" width="100%%" cellpadding="0" cellspacing="0" bgcolor="%s" style="background-color:%s;border:1px solid %s;border-radius:8px;">'
            '<tr><td style="padding:12px 16px 8px;"><span style="%s font-size:22px;color:%s;">%s</span></td></tr>%s</table></td></tr>'
            % (CARD, CARD, LINE, TITULO, PUR, E(titulo), linhas_html))

def botao(href, rot, cor=RED):
    return ('<table role="presentation" cellpadding="0" cellspacing="0" style="display:inline-block;margin:4px 6px 4px 0;"><tr>'
            '<td bgcolor="%s" style="background-color:%s;border-radius:6px;"><a href="%s" style="display:inline-block;color:#ffffff;font:bold 15px Arial,sans-serif;text-decoration:none;padding:12px 18px;"><font color="#ffffff">%s</font></a></td></tr></table>' % (cor, cor, E(href), E(rot)))

def monta(u, hoje):
    cidade = u["cidade"]
    local, est, nac, conc = sel(hoje, cidade)
    partes = []
    if local:
        partes.append(bloco("Notícias de %s" % cidade, "".join(item(n, False) for n in local)))
    else:
        partes.append(bloco("Notícias de %s" % cidade, '<tr><td style="padding:4px 16px 14px;%s font-size:15px;color:%s;">Não publicamos notícias de %s nesta semana. Tem alguma pauta? <a href="%s#pauta" style="color:%s;">Mande para a gente</a>.</td></tr>' % (SERIF, MUT, E(cidade), BASE, PUR)))
    if est:
        partes.append(bloco("O que mais importa no estado", "".join(item(n, True) for n in est)))
    if nac:
        partes.append(bloco("O que importa no Brasil", "".join(item(n, False) for n in nac)))
    if conc:
        li = "".join('<tr><td style="padding:10px 16px;border-top:1px solid %s;%s font-size:16px;color:%s;"><b>%s</b><br><span style="font:13px Arial,sans-serif;color:%s;">%s · %s · inscrição até %s</span></td></tr>'
                     % (LINE, SERIF, FG, E(c["orgao"]), MUT, E(c.get("vagas", "")), E(c.get("cidade") or "Estado"), dbr(c["inscricao_fim"])) for c in conc)
        li += '<tr><td style="padding:6px 16px 14px;">%s</td></tr>' % botao(BASE + "concursos/", "Ver todos os concursos", PUR)
        partes.append(bloco("Concursos abertos com mais vagas", li))
    apoio = ('<tr><td style="padding:6px 16px 4px;%s font-size:15px;line-height:1.5;color:%s;">O Pinhão-Vermelho não tem patrocínio de empresas. Quem sustenta o site é quem lê. Você pode ajudar de três formas:</td></tr>'
             '<tr><td style="padding:4px 16px 4px;%s font-size:15px;color:%s;"><b>1. Pix:</b> chave <b>%s</b></td></tr>'
             '<tr><td style="padding:4px 16px 14px;">%s%s</td></tr>'
             % (SERIF, FG, SERIF, FG, E(CFG.get("pix", "")), botao(CFG.get("apoiase", BASE), "2. Apoio mensal no Apoia-se"), botao(BASE + "loja/", "3. Visitar a loja", PUR)))
    partes.append(bloco("Como apoiar o Pinhão-Vermelho", apoio))
    cancel = "%s#cancelar-newsletter-%s" % (BASE, u["token"])
    ate = hoje.strftime("%d/%m")
    corpo = ('<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Pinhão-Vermelho da semana</title></head>'
             '<body bgcolor="%s" style="margin:0;padding:0;background-color:%s;"><table role="presentation" width="100%%" cellpadding="0" cellspacing="0" bgcolor="%s" style="background-color:%s;"><tr><td align="center">'
             '<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%%;max-width:600px;">'
             '<tr><td bgcolor="%s" style="background-color:%s;border-bottom:4px solid %s;padding:16px 20px;"><table role="presentation" cellpadding="0" cellspacing="0"><tr>'
             '<td style="padding-right:12px;"><img src="%sassets/icons/icon-192.png" width="52" height="52" alt="" style="display:block;border-radius:10px;"></td>'
             '<td><div style="%s font-size:28px;font-weight:bold;color:%s;line-height:1;">Pinhão-Vermelho</div><div style="font:13px Arial,sans-serif;color:#3a0a16;margin-top:4px;">Notícias e formação do Espírito Santo, do ponto de vista de quem trabalha.</div></td></tr></table></td></tr>'
             '<tr><td style="padding:22px 20px 0;"><div style="%s font-size:30px;line-height:1.1;color:%s;">A semana em resumo</div>'
             '<div style="%s font-size:16px;line-height:1.5;color:%s;margin-top:8px;">Olá! Aqui está o resumo do Pinhão-Vermelho até %s, com as notícias de <b>%s</b>, do estado e do Brasil.</div></td></tr>'
             '%s'
             '<tr><td style="padding:22px 20px 8px;font:12px/1.6 Arial,sans-serif;color:%s;">Você recebe este e-mail porque ligou a newsletter na sua conta do Pinhão-Vermelho (cidade escolhida: %s). '
             'O site usa inteligência artificial para buscar e resumir notícias e pode errar: confira sempre a fonte original, que está em cada notícia.<br><br>'
             '<a href="%s" style="color:%s;">Cancelar a newsletter</a> · <a href="%s#conta" style="color:%s;">Mudar minha cidade</a> · <a href="%s" style="color:%s;">Abrir o site</a></td></tr>'
             '</table></td></tr></table></body></html>'
             % (BG, BG, BG, BG, YEL, YEL, PUR, BASE, TITULO, RED, TITULO, PUR, SERIF, FG, ate, E(cidade), "".join(partes), MUT, E(cidade), cancel, PUR, BASE, PUR, BASE, PUR))
    linhas = ["Pinhão-Vermelho: a semana em resumo (%s)" % ate, ""]
    for tit, L in (("Notícias de %s" % cidade, local), ("No estado", est), ("No Brasil", nac)):
        if L:
            linhas += [tit.upper()] + ["- %s: %sn/%s.html" % (n["titulo"], BASE, n["id"]) for n in L] + [""]
    if conc:
        linhas += ["CONCURSOS COM MAIS VAGAS"] + ["- %s (%s), até %s" % (c["orgao"], c.get("vagas", ""), dbr(c["inscricao_fim"])) for c in conc] + [BASE + "concursos/", ""]
    linhas += ["APOIE: Pix %s | Apoia-se %s | Loja %sloja/" % (CFG.get("pix", ""), CFG.get("apoiase", ""), BASE), "", "Cancelar a newsletter: " + cancel]
    return ("Pinhão-Vermelho da semana: %s e o que importa (%s)" % (cidade, ate)), corpo, "\n".join(linhas)


def monta_brevo(hoje):
    """Uma única campanha para a lista inteira: blocos por cidade escolhidos pela
    condição {% if contact.CIDADE == ... %} da Brevo. Descadastro pela tag {{ unsubscribe }}."""
    ini = (hoje - datetime.timedelta(days=7)).isoformat()
    sem = [n for n in NOT if str(n.get("data", "")) >= ini]
    sem.sort(key=lambda n: (n["data"], n.get("id", "")), reverse=True)
    nac = [n for n in sem if n.get("abrangencia") == "nacional"][:3]
    nn = [n for n in sem if n.get("abrangencia") != "nacional"]
    est = sorted(nn, key=lambda n: (bool(n.get("cidade")), -int(n["data"].replace("-", ""))))[:5]
    cidades = sorted({n["cidade"] for n in nn if n.get("cidade")})
    hj = hoje.isoformat()
    conc = [c for c in CONC if c.get("inscricao_fim") and c["inscricao_fim"] >= hj and (not c.get("inscricao_inicio") or c["inscricao_inicio"] <= hj)]
    conc.sort(key=vagas, reverse=True); conc = conc[:3]
    q = lambda c: c.replace('"', "")
    # bloco local por cidade
    ramos = []
    for i, c in enumerate(cidades):
        itens = [n for n in nn if n.get("cidade") == c][:4]
        ramos.append(('{%% %s contact.CIDADE == "%s" %%}' % ("if" if i == 0 else "elif", q(c))) + bloco("Notícias de %s" % c, "".join(item(n, False) for n in itens)))
    sem_local = bloco("Notícias da sua cidade", '<tr><td style="padding:4px 16px 14px;%s font-size:15px;color:%s;">Não publicamos notícias de {{ contact.CIDADE }} nesta semana. Tem alguma pauta? <a href="%s#pauta" style="color:%s;">Mande para a gente</a>.</td></tr>' % (SERIF, MUT, BASE, PUR))
    local = (("".join(ramos) + "{% else %}" + sem_local + "{% endif %}") if ramos else sem_local)
    est_html = ""
    for n in est:
        it = item(n, True)
        est_html += ('{%% if contact.CIDADE != "%s" %%}%s{%% endif %%}' % (q(n["cidade"]), it)) if n.get("cidade") else it
    partes = [local, bloco("O que mais importa no estado", est_html) if est else "", bloco("O que importa no Brasil", "".join(item(n, False) for n in nac)) if nac else ""]
    if conc:
        li = "".join('<tr><td style="padding:10px 16px;border-top:1px solid %s;%s font-size:16px;color:%s;"><b>%s</b><br><span style="font:13px Arial,sans-serif;color:%s;">%s · %s · inscrição até %s</span></td></tr>'
                     % (LINE, SERIF, FG, E(c["orgao"]), MUT, E(c.get("vagas", "")), E(c.get("cidade") or "Estado"), dbr(c["inscricao_fim"])) for c in conc)
        li += '<tr><td style="padding:6px 16px 14px;">%s</td></tr>' % botao(BASE + "concursos/", "Ver todos os concursos", PUR)
        partes.append(bloco("Concursos abertos com mais vagas", li))
    apoio = ('<tr><td style="padding:6px 16px 4px;%s font-size:15px;line-height:1.5;color:%s;">O Pinhão-Vermelho não tem patrocínio de empresas. Quem sustenta o site é quem lê. Você pode ajudar de três formas:</td></tr>'
             '<tr><td style="padding:4px 16px 4px;%s font-size:15px;color:%s;"><b>1. Pix:</b> chave <b>%s</b></td></tr>'
             '<tr><td style="padding:4px 16px 14px;">%s%s</td></tr>'
             % (SERIF, FG, SERIF, FG, E(CFG.get("pix", "")), botao(CFG.get("apoiase", BASE), "2. Apoio mensal no Apoia-se"), botao(BASE + "loja/", "3. Visitar a loja", PUR)))
    partes.append(bloco("Como apoiar o Pinhão-Vermelho", apoio))
    ate = hoje.strftime("%d/%m")
    html_ = ('<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Pinhão-Vermelho da semana</title></head>'
             '<body bgcolor="%s" style="margin:0;padding:0;background-color:%s;"><table role="presentation" width="100%%" cellpadding="0" cellspacing="0" bgcolor="%s" style="background-color:%s;"><tr><td align="center">'
             '<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%%;max-width:600px;">'
             '<tr><td bgcolor="%s" style="background-color:%s;border-bottom:4px solid %s;padding:16px 20px;"><table role="presentation" cellpadding="0" cellspacing="0"><tr>'
             '<td style="padding-right:12px;"><img src="%sassets/icons/icon-192.png" width="52" height="52" alt="" style="display:block;border-radius:10px;"></td>'
             '<td><div style="%s font-size:28px;font-weight:bold;color:%s;line-height:1;">Pinhão-Vermelho</div><div style="font:13px Arial,sans-serif;color:#3a0a16;margin-top:4px;">Notícias e formação do Espírito Santo, do ponto de vista de quem trabalha.</div></td></tr></table></td></tr>'
             '<tr><td style="padding:22px 20px 0;"><div style="%s font-size:30px;line-height:1.1;color:%s;">A semana em resumo</div>'
             '<div style="%s font-size:16px;line-height:1.5;color:%s;margin-top:8px;">Olá! Aqui está o resumo do Pinhão-Vermelho até %s, com as notícias de <b>{{ contact.CIDADE }}</b>, do estado e do Brasil.</div></td></tr>'
             '%s'
             '<tr><td style="padding:22px 20px 8px;font:12px/1.6 Arial,sans-serif;color:%s;">Você recebe este e-mail porque ligou a newsletter na sua conta do Pinhão-Vermelho (cidade escolhida: {{ contact.CIDADE }}). '
             'O site usa inteligência artificial para buscar e resumir notícias e pode errar: confira sempre a fonte original, que está em cada notícia.<br><br>'
             '<a href="{{ unsubscribe }}" style="color:%s;">Cancelar a newsletter</a> · <a href="%s#conta" style="color:%s;">Mudar minha cidade</a> · <a href="%s" style="color:%s;">Abrir o site</a></td></tr>'
             '</table></td></tr></table></body></html>'
             % (BG, BG, BG, BG, YEL, YEL, PUR, BASE, TITULO, RED, TITULO, PUR, SERIF, FG, ate, "".join(partes), MUT, PUR, BASE, PUR, BASE, PUR))
    return "Pinhão-Vermelho da semana: {{ contact.CIDADE }} e o que importa (%s)" % ate, html_

def main():
    a = [x for x in sys.argv[1:] if not x.startswith("--")]
    hoje = datetime.date.today()
    if "--hoje" in sys.argv: hoje = datetime.date.fromisoformat(sys.argv[sys.argv.index("--hoje") + 1])
    if "--brevo" in sys.argv:
        assunto, corpo = monta_brevo(hoje)
        os.makedirs(a[0], exist_ok=True)
        open(os.path.join(a[0], "campanha.html"), "w", encoding="utf-8").write(corpo)
        json.dump({"assunto": assunto, "nome": "Newsletter semanal %s" % hoje.isoformat()}, open(os.path.join(a[0], "campanha.json"), "w", encoding="utf-8"), ensure_ascii=False)
        print("campanha Brevo gerada em", a[0], len(corpo), "bytes"); return
    usuarios = json.load(open(a[0], encoding="utf-8")); saida = a[1]; os.makedirs(saida, exist_ok=True)
    idx = []
    for i, u in enumerate(usuarios, 1):
        if not u.get("cidade") or not u.get("token") or not u.get("email"): continue
        s, h, t = monta(u, hoje)
        json.dump({"to": u["email"], "subject": s, "html": h, "text": t}, open(os.path.join(saida, "%d.json" % i), "w", encoding="utf-8"), ensure_ascii=False)
        idx.append({"n": i, "to": u["email"], "tamanho_html": len(h)})
    json.dump(idx, open(os.path.join(saida, "indice.json"), "w"), ensure_ascii=False, indent=1)
    print(len(idx), "e-mails gerados em", saida)

if __name__ == "__main__": main()

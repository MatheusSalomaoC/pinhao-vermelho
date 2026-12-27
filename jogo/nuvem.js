/* Luta de Classes: login do site, conteúdo e progresso no banco.
   Só usa a chave pública. Quem protege os textos e o progresso são as regras do banco (RLS). */
var Nuvem = (function () {
  "use strict";
  var cfg = null, sessao = "", seq = 0, andando = null, pendente = null;

  function ler() { try { return JSON.parse(localStorage.getItem("sessao")); } catch (e) { return null; } }
  function erro(tipo, msg) { var e = new Error(msg || tipo); e.tipo = tipo; return e; }
  function json(url) { return fetch(url, { cache: "no-cache" }).then(function (r) { if (!r.ok) throw erro("rede"); return r.json(); }, function () { throw erro("rede"); }); }

  function token() {
    var s = ler();
    if (!s || !s.access_token) return Promise.reject(erro("negado"));
    if (s.expires_at - Date.now() / 1000 > 60) return Promise.resolve(s.access_token);
    return fetch(cfg.url + "/auth/v1/token?grant_type=refresh_token", {
      method: "POST", headers: { apikey: cfg.chave, "Content-Type": "application/json" }, body: JSON.stringify({ refresh_token: s.refresh_token })
    }).then(function (r) {
      return r.json().then(function (j) {
        if (!r.ok || !j.access_token) {
          var outra = ler();                                          /* outra aba pode ter renovado antes */
          if (outra && outra.access_token !== s.access_token) return outra.access_token;
          throw erro(r.status >= 500 ? "rede" : "negado");
        }
        try { localStorage.setItem("sessao", JSON.stringify({ access_token: j.access_token, refresh_token: j.refresh_token, expires_at: j.expires_at || Math.floor(Date.now() / 1000) + (+j.expires_in || 3600) })); } catch (e) {}
        return j.access_token;
      });
    }, function () { throw erro("rede"); });
  }
  function pedir(caminho, corpo, saindo) {
    return token().then(function (tk) {
      return fetch(cfg.url + "/rest/v1/" + caminho, {
        method: corpo ? "POST" : "GET", keepalive: !!saindo,
        headers: { apikey: cfg.chave, Authorization: "Bearer " + tk, "Content-Type": "application/json" }, body: corpo ? JSON.stringify(corpo) : undefined
      }).catch(function () { throw erro("rede"); });
    }).then(function (r) {
      if (r.status === 401 || r.status === 403) throw erro("negado");
      if (!r.ok) throw erro("rede", "HTTP " + r.status);
      return r.status === 201 || r.status === 204 ? null : r.json();
    });
  }

  function abrir() {
    sessao = Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 12); seq = 0;
    return json("/content/config.json").then(function (c) {
      cfg = c.supabase;
      return pedir("rpc/jogo_abrir", { p_sessao: sessao });
    });
  }
  /* O conteúdo vem em partes: prologo:t1, prologo:t2... (trechos), prologo:conversas e prologo:geral. */
  function conteudo() {
    return pedir("jogo_conteudo?or=(id.like.prologo:*,id.like.cap1:*)&select=id,corpo").then(function (r) {
      if (!r.length) throw erro("negado");
      var c = { trechos: [] };
      r.forEach(function (l) {
        var k = l.id.split(":")[1];
        if (l.id.indexOf("cap1:") === 0) {                            /* cap1:geral, cap1:conversas e cap1:b1 a b18 (cinco trechos cada) */
          if (k[0] === "b" && +k.slice(1)) c.trechos = c.trechos.concat(l.corpo); else { c.cap1 = c.cap1 || {}; if (k === "conversas") c.cap1.conversas = l.corpo; else Object.keys(l.corpo).forEach(function (x) { c.cap1[x] = l.corpo[x]; }); }
          return;
        }
        if (k === "geral") Object.keys(l.corpo).forEach(function (x) { c[x] = l.corpo[x]; });
        else if (k === "conversas") c.conversas = l.corpo; else c.trechos.push(l.corpo);
      });
      c.trechos.sort(function (a, b) { return a.id.slice(1) - b.id.slice(1); });
      if (c.cap1) ["falas", "passeio"].forEach(function (x) { Object.keys(c.cap1[x]).forEach(function (y) { c[x][y] = c.cap1[x][y]; }); });
      if (c.cap1) Object.keys(c.cap1.ajuda).forEach(function (y) { c.exp.lugares[y] = c.cap1.ajuda[y]; });
      return c;
    });
  }
  /* Um pedido por vez; se chegar outro no meio, só o mais novo é enviado depois. */
  function salvar(estado, saindo) {
    if (andando && !saindo) { pendente = estado; return andando; }
    var p = pedir("rpc/jogo_salvar", { p_sessao: sessao, p_seq: ++seq, p_estado: estado }, saindo).then(function (r) {
      if (!r.ok) throw erro("outro");
      return r;
    });
    andando = p;
    var fim = function () { if (andando === p) andando = null; };
    p.then(fim, fim);
    return p.then(function (r) { if (pendente) { var e = pendente; pendente = null; return salvar(e); } return r; });
  }
  /* Sugestões: qualquer conta envia (até 10 por dia); só o administrador lê. Quem garante isso é o banco. */
  function sugerir(sobre, mensagem) { return pedir("jogo_sugestoes", { sobre: sobre, mensagem: mensagem }); }
  function sugestoes() { return pedir("jogo_sugestoes?select=sobre,mensagem,criado_em&order=criado_em.desc&limit=100"); }
  /* Loja: saldo de Monetka, preços e compras. A conta é toda feita no banco. */
  function loja() { return pedir("rpc/jogo_loja", {}); }
  function comprar(id, preco) { return pedir("rpc/jogo_comprar", { p_id: id, p_preco: preco }); }
  function creditar(quem, valor) { return pedir("rpc/jogo_monetka_creditar", { p_quem: quem, p_valor: valor }); }   /* o banco só aceita do administrador */
  /* Recompensa diária: o dia, a sequência e a Monetka são decididos no banco, com o relógio dele. */
  function recompensa() { return pedir("rpc/jogo_recompensa", {}); }
  function recompensaPegar(dia) { return pedir("rpc/jogo_recompensa_pegar", { p_dia: dia }); }
  return { recompensa: recompensa, recompensaPegar: recompensaPegar, loja: loja, comprar: comprar, creditar: creditar, sugerir: sugerir, sugestoes: sugestoes, abrir: abrir, conteudo: conteudo, salvar: salvar, json: json };
})();

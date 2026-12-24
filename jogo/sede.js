/* Luta de Classes: a Sede do Pinhão Vermelho. Loja (só vitrine), Apoia-se, Estúdio (vídeos), Redação (notícias), Sugestões e Provador.
   Recebe de telas.js as ferramentas de que precisa (H). Nada aqui dá vantagem no jogo. */
var Sede = function (H) {
  "use strict";
  var el = H.el, btn = H.btn, ic = H.ic, guardado = {};
  var APOIA = "https://apoia.se/pinhaovermelho", CANAL = "https://www.youtube.com/@pinhaovermelho";
  function data(d) { return String(d || "").slice(0, 10).split("-").reverse().join("/"); }
  function fora(rotulo, url, classe, icone) { return el("a", { class: "btn " + (classe || ""), href: url, target: "_blank", rel: "noopener" }, [icone ? el("span", { html: ic(icone) }) : null, el("span", { txt: rotulo })]); }
  function traz(url) { return guardado[url] || (guardado[url] = Nuvem.json(url).catch(function (e) { delete guardado[url]; throw e; })); }
  /* painel que espera uma lista do site chegar */
  function comLista(c, url, mostra, vazio) {
    var a = el("p", { class: "nota", txt: "Carregando…" }); c.appendChild(a);
    traz(url).then(function (l) { if (!a.isConnected) return; a.remove(); mostra(l); }).catch(function () { if (a.isConnected) a.textContent = vazio || "Não consegui carregar agora. Confira a internet e abra de novo."; });
  }

  /* ---- Loja: só vitrine, só visual ---- */
  var VITRINE = [["Roupas do boneco", "Camiseta e jaqueta do Pinhão, macacão e roupas de época.", "roupa"], ["Cartas", "Molduras e roupas para as cartas que você já ganhou.", "album"], ["Bandeiras", "Tecidos, mastros e símbolos novos.", "exclusiva"]];
  function loja() {
    H.abrirPainel("Loja", function (c) {
      c.appendChild(el("p", { class: "selo-breve", txt: "Em breve" }));
      c.appendChild(el("p", { class: "grande", txt: "Aqui só vai ter visual. Nada dá vantagem, e nada é vendido por sorteio." }));
      if (window.Boneco && Boneco.SKINS) c.appendChild(el("div", { class: "araras" }, Boneco.SKINS.map(function (k) { return el("button", { type: "button", "aria-label": "Provar: " + k.nome, clique: function () { provador(k.id); } }, el("span", { html: vestido(k, k.foco) })); })));
      VITRINE.forEach(function (v) { c.appendChild(H.cartao(v[2], v[0], v[1])); });
      c.appendChild(el("h3", { class: "sec", txt: "Para a sua casa" })); c.appendChild(el("p", { class: "nota", txt: "Só para olhar por enquanto: nada está à venda." })); c.appendChild(H.casa.vitrine());
      c.appendChild(btn("Provar no meu boneco", function () { provador(); }, "am", "roupa"));
      c.appendChild(el("p", { class: "nota", css: "margin-top:12px", txt: "O que for comprado aqui fica para sempre." }));
    }, "loja");
  }
  function apoia() {
    H.abrirPainel("Apoia-se", function (c) {
      c.appendChild(el("p", { class: "grande", txt: "O Pinhão Vermelho é feito com o apoio de quem lê e assiste." }));
      c.appendChild(el("ul", { class: "topicos" }, ["Quando a loja abrir, quem apoia todo mês vai usar todo o visual dela enquanto for apoiador.", "Se parar de apoiar, o visual volta a ser o de antes. O que foi comprado na loja continua seu.", "Apoiar não deixa o grupo mais forte: todo mundo joga por igual."].map(function (t) { return el("li", {}, [el("span", { html: ic("certo") }), el("span", { txt: t })]); })));
      c.appendChild(fora("Conhecer o Apoia-se do Pinhão", APOIA, "am", "caixinha"));
      c.appendChild(el("p", { class: "nota", css: "margin-top:12px", txt: "Abre em outra aba, no site do Apoia-se. O visual para apoiadores ainda não está funcionando no jogo." }));
    }, "apoiase");
  }

  /* ---- Provador ---- */
  function vestido(k, foco) { var s = H.s(); return H.boneco(H.junta(s.boneco || Boneco.PADRAO, k ? k.muda : {}), foco ? { foco: foco } : {}); }
  function provador(qual) {
    var usa = typeof qual === "string" ? qual : "";
    H.abrirPainel("Provador", function (c) {
      var L = (window.Boneco && Boneco.SKINS) || [], k = L.filter(function (x) { return x.id === usa; })[0];
      c.appendChild(el("div", { class: "espelho", html: vestido(k) }));
      c.appendChild(el("p", { class: "provando", txt: k ? k.nome + " · em breve na loja" : "Toque em uma peça para provar." }));
      c.appendChild(el("div", { class: "araras" }, L.map(function (x) { return el("button", { type: "button", "aria-pressed": String(usa === x.id), "aria-label": x.nome, clique: function () { usa = usa === x.id ? "" : x.id; H.refaz(); } }, el("span", { html: vestido(x, x.foco) })); })));
      c.appendChild(btn("Voltar à loja", loja, "cl"));
    }, "provador");
  }

  /* ---- Estúdio: a miniatura vem do nosso site; o tocador do YouTube só carrega depois do toque ---- */
  function estudio() {
    H.abrirPainel("Estúdio", function (c) {
      comLista(c, "/assets/video/lista.json", function (l) {
        l.filter(function (v) { return /^[\w-]{11}$/.test(v.id) && /^assets\/video\/[\w.-]+$/.test(v.capa); }).forEach(function (v) {
          var tela = el("button", { type: "button", class: "tv", "aria-label": "Assistir: " + v.titulo, clique: function () {
            H.silencio(true);
            tela.replaceWith(el("iframe", { class: "tv", src: "https://www.youtube-nocookie.com/embed/" + v.id + "?autoplay=1&rel=0", title: v.titulo, allow: "autoplay; encrypted-media; picture-in-picture; fullscreen", allowfullscreen: true, referrerpolicy: "strict-origin-when-cross-origin" }));
          } }, [el("img", { src: "/" + v.capa, alt: "", loading: "lazy" }), el("i", { "aria-hidden": "true", html: ic("video") })]);
          c.appendChild(el("article", { class: "video" }, [tela, el("h3", { txt: v.titulo }), el("p", { txt: "Pinhão Vermelho · " + data(v.data) }), el("a", { href: "https://www.youtube.com/watch?v=" + v.id, target: "_blank", rel: "noopener", txt: "Abrir no YouTube" })]));
        });
        c.appendChild(fora("Ver o canal inteiro", CANAL, "cl", "video"));
      });
    }, "estudio");
  }

  /* ---- Redação: notícias e reportagens de verdade, do portal ---- */
  function redacao() {
    H.abrirPainel("Redação", function (c) {
      var rep = el("div"), not = el("div");
      c.appendChild(el("h3", { class: "sec", txt: "Últimas notícias" })); c.appendChild(not);
      c.appendChild(el("h3", { class: "sec", txt: "Reportagens" })); c.appendChild(rep);
      comLista(not, "/content/noticias.json", function (l) {
        l.map(function (x, i) { return [x, i]; }).sort(function (a, b) { return String(b[0].data).localeCompare(String(a[0].data)) || a[1] - b[1]; }).slice(0, 12).forEach(function (p) {
          var x = p[0]; not.appendChild(el("button", { type: "button", class: "materia", clique: function () { noticia(x); } }, [el("small", { txt: data(x.data) + " · " + (x.cidade || "Espírito Santo") }), el("b", { txt: x.titulo })]));
        });
        not.appendChild(fora("Ver todas no portal", "/#noticias", "cl", "jornal"));
      });
      comLista(rep, "/content/reportagens/indice.json", function (l) {
        if (!l.length) return rep.appendChild(el("p", { class: "lembrete", txt: "Em breve: a primeira reportagem está em produção." }));
        rep.appendChild(fora("Ler as reportagens no portal", "/#reportagens", "cl", "jornal"));
      }, "Em breve.");
    }, "redacao");
  }
  function noticia(x) {
    H.abrirPainel("Notícia", function (c) {
      c.appendChild(el("small", { class: "nota", txt: data(x.data) + " · " + (x.cidade || "Espírito Santo") }));
      c.appendChild(el("h3", { class: "manchete", txt: x.titulo }));
      if (x.subtitulo) c.appendChild(el("p", { class: "grande", txt: x.subtitulo }));
      [].concat(x.corpo || []).forEach(function (p) { c.appendChild(el("p", { css: "margin-bottom:10px", txt: p })); });
      if (x.por_que) c.appendChild(el("p", { class: "lembrete" }, [el("b", { txt: "Por que importa: " }), x.por_que]));
      if (x.id) c.appendChild(fora("Abrir no portal, com a fonte", "/#noticia/" + encodeURIComponent(x.id), "cl", "jornal"));
      c.appendChild(btn("Voltar à redação", redacao, "cl"));
    });
  }

  /* ---- Sugestões ---- */
  function sugestoes() {
    var sobre = "jogo", texto = "", enviada = false;
    H.abrirPainel("Sugestões", function (c) {
      if (enviada) { c.appendChild(H.cartao("certo", "Sugestão enviada!", "Valeu! A equipe do Pinhão vai ler.")); enviada = false; }
      c.appendChild(el("div", { class: "abas duas", role: "tablist" }, [["jogo", "Para o jogo"], ["site", "Para o site"]].map(function (a) { return el("button", { type: "button", role: "tab", "aria-selected": String(sobre === a[0]), txt: a[1], clique: function () { sobre = a[0]; H.refaz(); } }); })));
      var campo = el("textarea", { class: "campo", rows: 5, maxlength: 1000, "aria-label": "Sua sugestão", placeholder: "O que você mudaria?" }); campo.value = texto; campo.addEventListener("input", function () { texto = campo.value; });
      c.appendChild(campo);
      var b = btn("Enviar sugestão", function () {
        var t = texto.trim(); if (t.length < 5) { H.aviso("Escreva um pouco mais.", "lapis"); return campo.focus(); }
        b.disabled = true;
        Nuvem.sugerir(sobre, t).then(function () { texto = ""; enviada = true; H.refaz(); }).catch(function (e) { b.disabled = false; H.aviso(e.message === "HTTP 400" ? "São até 10 sugestões por dia. Tente amanhã." : "Não consegui enviar agora. Tente de novo.", "relogio"); });
      }, "am", "ideia");
      c.appendChild(b);
      var caixa = el("div"); c.appendChild(caixa);
      /* só o administrador recebe alguma coisa aqui: o banco não entrega para mais ninguém */
      Nuvem.sugestoes().then(function (l) {
        if (!l || !l.length || !caixa.isConnected) return;
        caixa.appendChild(el("h3", { class: "sec", txt: "Recebidas (só você vê): " + l.length }));
        l.forEach(function (x) { caixa.appendChild(el("div", { class: "recebida" }, [el("small", { txt: (x.sobre === "site" ? "Site" : "Jogo") + " · " + new Date(x.criado_em).toLocaleDateString("pt-BR") }), el("p", { txt: x.mensagem })])); });
      }).catch(function () {});
    }, "sugestoes");
  }
  return { loja: loja, apoia: apoia, estudio: estudio, redacao: redacao, sugestoes: sugestoes, provador: function () { provador(); } };
};

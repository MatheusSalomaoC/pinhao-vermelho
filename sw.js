/* Service worker do Pinhão-Vermelho: deixa o site funcionar sem internet.
   - Páginas, scripts, estilos e conteúdo: tenta a internet primeiro (para o leitor
     ver sempre a versão mais nova) e usa a cópia guardada se a conexão falhar.
   - Imagens e fontes: usa a cópia guardada e atualiza em segundo plano.
   Para forçar a limpeza das cópias antigas, troque o número de VERSAO. */
var VERSAO = "v41";
var CACHE = "pinhao-" + VERSAO;
var BASICOS = [
  "./", "index.html", "style.css", "mapa.js", "app.js", "conta.js", "mascote.js", "favicon.svg", "manifest.webmanifest",
  "assets/fonts/PirataOne-Regular.ttf", "assets/fonts/Anton-Regular.ttf", "assets/pix-qr.png",
  "assets/icons/icon-192.png", "assets/icons/icon-512.png",
  "content/colunas.json", "content/pautas.json", "content/glossario.json",
  "content/noticias.json", "content/config.json", "content/textos/indice.json",
  "content/mapa-es.json", "content/formacao.json", "content/reportagens/indice.json",
  "content/trilha.json", "content/paginas.json", "content/video.json", "content/pilulas.json"
];

function json(url) { return fetch(url, { cache: "no-cache" }).then(function (r) { return r.json(); }); }

function guardarConteudo(cache) {
  var urls = [];
  return Promise.all([json("content/textos/indice.json"), json("content/noticias.json"),
    json("content/reportagens/indice.json").catch(function () { return []; })]).then(function (r) {
    r[1].forEach(function (n) { if (n.capa) urls.push(n.capa); });
    r[2].forEach(function (f) {
      urls.push("content/reportagens/" + f);
      json("content/reportagens/" + f).then(function (x) { if (x.capa) caches.open(CACHE).then(function (c) { c.add(x.capa).catch(function () {}); }); }, function () {});
    });
    return Promise.all(r[0].map(function (f) {
      urls.push("content/textos/" + f);
      return json("content/textos/" + f).then(function (t) { if (t.capa) urls.push(t.capa); }, function () {});
    }));
  }).then(function () {
    return Promise.all(urls.map(function (u) { return cache.add(u).catch(function () {}); }));
  }).catch(function () {});
}

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (cache) {
    return Promise.all(BASICOS.map(function (u) { return cache.add(u).catch(function () {}); }))
      .then(function () { return guardarConteudo(cache); });
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf("pinhao-") === 0 && k !== CACHE; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

function internetPrimeiro(req) {
  return new Promise(function (resolve) {
    var resolvido = false;
    var prazo = setTimeout(function () {
      caches.match(req).then(function (c) { if (c && !resolvido) { resolvido = true; resolve(c); } });
    }, 4000);
    fetch(req, { cache: "no-cache" }).then(function (r) {
      clearTimeout(prazo);
      if (r && r.ok) { var copia = r.clone(); caches.open(CACHE).then(function (c) { c.put(req, copia); }); }
      if (!resolvido) { resolvido = true; resolve(r); }
    }, function () {
      clearTimeout(prazo);
      caches.match(req).then(function (c) { if (!resolvido) { resolvido = true; resolve(c || Response.error()); } });
    });
  });
}

function copiaPrimeiro(req) {
  return caches.match(req).then(function (c) {
    var rede = fetch(req).then(function (r) {
      if (r && r.ok) { var copia = r.clone(); caches.open(CACHE).then(function (ca) { ca.put(req, copia); }); }
      return r;
    }, function () { return c || Response.error(); });
    return c || rede;
  });
}

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  var tipo = req.destination;
  if (tipo === "image" || tipo === "font") e.respondWith(copiaPrimeiro(req));
  else e.respondWith(internetPrimeiro(req));
});

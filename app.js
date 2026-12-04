/* Pinhão-Vermelho: lê os arquivos de content/ e monta as telas. */
var COLS=[],TEXTS=[],TBY={},PAUTAS={},GL=[],NOT=[],CFG={pix:"",titular:""};
var D='<svg class="dg" viewBox="0 0 48 48" aria-hidden="true"><use href="#adaga"/></svg>';
var tip=document.getElementById("tip"),app=document.getElementById("app");
var lidos=[];

/* ---------- utilidades ---------- */
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function norm(s){return String(s||"").normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase()}
function lsGet(k,d){try{var v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(e){return d}}
function lsSet(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
function J(u){return fetch(u,{cache:"no-cache"}).then(function(r){if(!r.ok)throw new Error(u);return r.json()})}
function fdata(s){var p=String(s).split("-");return p.length===3?p[2]+"/"+p[1]+"/"+p[0]:esc(s)}
function isNovo(s){if(!s)return false;var p=String(s).split("-"),d=new Date(+p[0],+p[1]-1,+p[2]),n=new Date();if(isNaN(d))return false;n=new Date(n.getFullYear(),n.getMonth(),n.getDate());var k=Math.round((n-d)/864e5);return k>=0&&k<=2}
function novo(s,g){return isNovo(s)?'<span class="novo'+(g?' g':'')+'">NOVO</span>':''}
function capaOk(c){return typeof c==="string"&&c.indexOf("assets/")===0&&c.indexOf("..")<0}
function capaImg(c,cls,alt){return capaOk(c)?'<img class="'+cls+'" src="'+esc(c)+'" alt="'+esc(alt||"")+'" loading="lazy">':''}
function paras(s){return String(s||"").split(/\n\s*\n/).map(function(p){return '<p>'+gl(esc(p).replace(/\n/g,"<br>"))+'</p>'}).join("")}
function reEsc(s){return s.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")}
function gl(html){
if(!GL.length)return html;
var ts=GL.map(function(g){return g[0]}).sort(function(a,b){return b.length-a.length});
var re=new RegExp("("+ts.map(reEsc).join("|")+")","gi"),visto={};
return html.replace(re,function(m){var k=m.toLowerCase();if(visto[k])return m;visto[k]=1;
var i=GL.findIndex(function(g){return g[0].toLowerCase()===k});return '<button class="gl" type="button" data-k="'+i+'">'+m+'</button>'})}
function shareUrl(id){return new URL("p/"+id+".html",document.baseURI).href}

/* ---------- carregar conteúdo ---------- */
function carregar(){
return Promise.all([J("content/colunas.json"),J("content/pautas.json"),J("content/glossario.json"),J("content/noticias.json"),J("content/config.json"),J("content/textos/indice.json")]).then(function(r){
COLS=r[0].map(function(c){return{t:c.titulo,d:c.descricao}});PAUTAS=r[1];GL=r[2];CFG=r[4];
NOT=r[3].map(function(n,i){return{i:i,d:n.data,t:n.titulo,r:n.resumo,f:n.fonte,ex:n.exemplo,c:n.capa}});
return Promise.all(r[5].map(function(f){return J("content/textos/"+f)})).then(function(ts){
ts.forEach(function(t,k){var id=r[5][k].replace(/\.json$/,""),i=t.coluna-1;
var o={id:id,col:t.coluna,t:t.titulo,g:t.gancho,b:t.base,a:t.aprofundar,q:t.pergunta,lock:t.trancado,d:t.data,c:t.capa};
(TEXTS[i]=TEXTS[i]||[]).push(o);TBY[id]=o})})})}

/* ---------- telas ---------- */
function nTexts(){return Object.keys(TBY).length}
function itemTexto(t){
return '<a class="item" href="#texto-'+esc(t.id)+'">'+capaImg(t.c,"thumb","")+'<span class="tx">'+esc(t.t)+'</span>'+novo(t.d)+(t.lock?'<span class="ok">Exige conta</span>':lidos.indexOf(t.id)>-1?'<span class="ok">'+D+' Lido</span>':'')+'</a>'}

var SVGBUSCA='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/></svg>';
function buscaHTML(){return '<div class="busca">'+SVGBUSCA+'<input id="q" type="search" autocomplete="off" placeholder="Buscar textos e notícias" aria-label="Buscar textos e notícias" aria-controls="res"></div><div id="res" aria-live="polite"></div>'}
function buscar(q){
var termos=norm(q).split(/\s+/).filter(Boolean);
if(!termos.length||norm(q).trim().length<2)return null;
var base=[];
Object.keys(TBY).forEach(function(id){var t=TBY[id];base.push({tipo:"Formação",href:"#texto-"+id,t:t.t,d:t.d,c:t.c,k:norm(t.t),corpo:norm(t.t+" "+t.g+" "+(t.lock?"":t.b+" "+(t.a||"")))})});
NOT.forEach(function(n){base.push({tipo:"Notícia",href:"#noticia-"+n.i,t:n.t,d:n.d,c:n.c,k:norm(n.t),corpo:norm(n.t+" "+n.r)})});
var res=base.filter(function(x){return termos.every(function(w){return x.corpo.indexOf(w)>-1})});
res.sort(function(a,b){var ta=termos.every(function(w){return a.k.indexOf(w)>-1})?0:1,tb=termos.every(function(w){return b.k.indexOf(w)>-1})?0:1;return ta-tb});
return res}
function ligarBusca(esconder){
var inp=document.getElementById("q"),out=document.getElementById("res"),alvo=esconder?document.getElementById(esconder):null;
inp.addEventListener("input",function(){
var r=buscar(inp.value);
if(r===null){out.innerHTML="";if(alvo)alvo.style.display="";return}
if(alvo)alvo.style.display="none";
if(!r.length){out.innerHTML='<div class="plan">'+D+'<span>Nenhum resultado para “'+esc(inp.value.trim())+'”. Tente outra palavra.</span></div>';return}
var h='<p class="nres">'+r.length+(r.length===1?' resultado':' resultados')+'</p>';
r.forEach(function(x){h+='<a class="item" href="'+x.href+'">'+capaImg(x.c,"thumb","")+'<span class="tx">'+esc(x.t)+'<small>'+x.tipo+'</small></span>'+novo(x.d)+'</a>'});
out.innerHTML=h})}

function home(){
app.innerHTML='<div class="hero">'+D+'<h1>Pinhão-Vermelho</h1><blockquote class="lema">“A emancipação dos trabalhadores será obra dos próprios trabalhadores.”<cite>Marx</cite></blockquote></div>'
+buscaHTML()+'<div id="portas"><div class="sep">'+D+'</div><div class="grid">'
+'<a class="door" href="#formacao">'+D+'<div><b>Formação</b><span>Textos curtos de formação marxista, em 8 colunas. '+nTexts()+' no ar, mais a cada semana.</span></div></a>'
+'<a class="door" href="#noticias">'+D+'<div><b>Notícias</b><span>O que está acontecendo, explicado do ponto de vista de quem trabalha.</span></div></a>'
+'<a class="door" href="#apoie">'+D+'<div><b>Apoie o site</b><span>Contribua por Pix e ajude a produzir mais conteúdo.</span></div></a></div><div id="instalar" class="instalar" hidden></div></div>';
ligarBusca("portas");mostraInstalar()}
function paginaBusca(){app.innerHTML='<h1>Buscar</h1><p class="mut">Procure por palavra-chave em todos os textos e notícias.</p>'+buscaHTML();ligarBusca();document.getElementById("q").focus()}

function formacao(){var h='<h1>Formação</h1><p class="mut">Escolha uma coluna e comece por onde fizer sentido.</p><div class="grid">';
COLS.forEach(function(c,i){var ts=TEXTS[i]||[],n=ts.length,p=PAUTAS[i]?PAUTAS[i].length:0,r=ts.filter(function(t){return lidos.indexOf(t.id)>-1}).length,nv=ts.some(function(t){return isNovo(t.d)});
h+='<a class="col" href="#coluna-'+(i+1)+'"><b>'+esc(c.t)+(nv?' <span class="novo">NOVO</span>':'')+'</b><span>'+esc(c.d)+'</span>'+(n?'<div class="bar"><i style="width:'+Math.round(r/n*100)+'%"></i></div><span>'+r+' de '+n+' lidos</span>':'<br><span>'+(p?'Em preparação':'Pautas em 2027')+'</span>')+'</a>'});
app.innerHTML=h+'</div>'}
function col(n){var i=n-1,c=COLS[i];if(!c)return formacao();var h='<a class="back" href="#formacao">Voltar às colunas</a><h1>'+esc(c.t)+'</h1><p class="mut">'+esc(c.d)+'</p>';
(TEXTS[i]||[]).forEach(function(t){h+=itemTexto(t)});
if(PAUTAS[i]){h+='<h2>Em preparação</h2>';PAUTAS[i].forEach(function(p){h+='<div class="plan">'+D+'<span>'+esc(p)+'</span></div>'})}
if(!TEXTS[i]&&!PAUTAS[i])h+='<div class="plan">'+D+'<span>Os textos desta coluna entram em 2027.</span></div>';
app.innerHTML=h}
function txt(id){var t=TBY[id];if(!t)return formacao();var i=t.col-1,done=lidos.indexOf(id)>-1;
document.title=t.t+" | Pinhão-Vermelho";
var msg=encodeURIComponent(t.t+" "+shareUrl(id));
var h='<a class="back" href="#coluna-'+t.col+'">'+esc(COLS[i].t)+'</a>'+(isNovo(t.d)?'<div>'+novo(t.d,true)+'</div>':'')+'<h1>'+esc(t.t)+'</h1>'+capaImg(t.c,"capa",t.t)+'<p class="hook">'+gl(esc(t.g))+'</p>';
if(t.lock){app.innerHTML=h+'<div class="gate"><p class="ui"><b>Este conteúdo é para quem tem conta.</b></p><p>O login ainda está em preparação. Em breve você poderá entrar e ler o texto completo.</p><button class="btn alt" type="button" disabled>Entrar (em breve)</button></div>';return}
h+=paras(t.b);if(t.a)h+='<div class="box"><p><span class="lbl ui">Para ir além</span></p>'+paras(t.a)+'</div>';
if(t.q){h+='<h2>Pergunta-relâmpago</h2><div class="q"><p>'+esc(t.q.p)+'</p>';t.q.o.forEach(function(o,k){h+='<button type="button" data-q="'+k+'">'+esc(o)+'</button>'});h+='</div>'}
h+='<div class="sep">'+D+'</div><p><button class="btn'+(done?' on':'')+'" id="lido" type="button">'+(done?'Marcado como lido':'Marcar como lido')+'</button><a class="btn alt" target="_blank" rel="noopener" href="https://wa.me/?text='+msg+'">Compartilhar no WhatsApp</a></p>';
var irm=TEXTS[i],pos=irm.indexOf(t);if(irm[pos+1])h+='<p><a class="btn alt" href="#texto-'+esc(irm[pos+1].id)+'">Próximo texto</a></p>';
app.innerHTML=h;
document.getElementById("lido").onclick=function(){var k=lidos.indexOf(id);if(k>-1)lidos.splice(k,1);else lidos.push(id);lsSet("lidos2",lidos);txt(id)};
var c=app.querySelectorAll("[data-q]");c.forEach(function(b){b.onclick=function(){var k=+b.getAttribute("data-q");c.forEach(function(x){x.disabled=true});b.className=k===t.q.c?"right":"wrong";c[t.q.c].className="right"}})}

function noticias(alvo){var h='<h1>Notícias</h1><p class="mut">O que está acontecendo, em linguagem simples.</p>';
if(!NOT.length)h+='<div class="plan">'+D+'<span>Ainda não há notícias publicadas.</span></div>';
NOT.slice().sort(function(a,b){return String(b.d).localeCompare(String(a.d))}).forEach(function(x){
h+='<article class="news" id="n'+x.i+'">'+(isNovo(x.d)?'<div>'+novo(x.d,true)+'</div>':'')+capaImg(x.c,"capa",x.t)+'<small>'+fdata(x.d)+(x.ex?'<span class="tag">Exemplo</span>':'')+'</small><h3>'+esc(x.t)+'</h3>'+paras(x.r)+(x.f&&String(x.f).indexOf("https://")===0?'<p><a href="'+esc(x.f)+'" target="_blank" rel="noopener">Ler a matéria original</a></p>':'')+'</article>'});
app.innerHTML=h;
if(alvo!=null){var e=document.getElementById("n"+alvo);if(e){e.classList.add("alvo");e.scrollIntoView()}}}

function apoie(){var h='<h1>Apoie o site</h1><p>O Pinhão-Vermelho é um projeto coletivo e colaborativo, sem financiamento público ou privado. Por isso, dependemos da contribuição de quem lê para seguir produzindo e manter o site no ar.</p><div class="sep">'+D+'</div><h2>Pix</h2><div class="pix">';
if(CFG.pix){h+='<img class="qr" src="assets/pix-qr.png" alt="QR code do Pix. Aponte a câmera do aplicativo do seu banco." width="220" height="220"><p class="ui" style="text-align:center"><b>Ou use a chave Pix'+(CFG.titular?' ('+esc(CFG.titular)+')':'')+'</b></p><code id="pixk">'+esc(CFG.pix)+'</code><button class="btn" id="cp" type="button">Copiar chave</button><span id="cpm" class="mut" role="status"></span>'}
else h+='<p class="mut">A chave Pix ainda não foi cadastrada.</p>';
h+='</div><h2>Outras formas de apoiar</h2><ul class="mk"><li>'+D+'<span>Apoio mensal recorrente (em breve)</span></li><li>'+D+'<span>Materiais e publicações do movimento (em breve)</span></li><li>'+D+'<span>Compartilhar os textos com colegas de trabalho: não custa nada e ajuda muito</span></li></ul>';
app.innerHTML=h;
var b=document.getElementById("cp");if(b)b.onclick=function(){var m=document.getElementById("cpm");try{navigator.clipboard.writeText(CFG.pix).then(function(){m.textContent=" Chave copiada."},function(){m.textContent=" Não deu para copiar. Toque na chave para selecionar."})}catch(e){m.textContent=" Não deu para copiar. Toque na chave para selecionar."}}}

/* ---------- rotas ---------- */
function route(){var h=location.hash.slice(1)||"inicio",s="";tip.style.display="none";document.title="Pinhão-Vermelho";
if(h==="formacao"){formacao();s="formacao"}
else if(h.indexOf("coluna-")===0){col(+h.slice(7));s="formacao"}
else if(h.indexOf("texto-")===0){txt(h.slice(6));s="formacao"}
else if(h==="noticias"){noticias();s="noticias"}
else if(h.indexOf("noticia-")===0){noticias(h.slice(8));s="noticias"}
else if(h==="apoie"){apoie();s="apoie"}
else if(h==="busca"){paginaBusca();s="busca"}
else home();
document.querySelectorAll("#nav a").forEach(function(a){if(a.getAttribute("data-s")===s)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current")});
if(!(h.indexOf("noticia-")===0))window.scrollTo(0,0)}

/* ---------- tema e tamanho da letra ---------- */
var TEMAS=["claro","escuro","pb"],NOMES={claro:"Claro",escuro:"Escuro",pb:"P&B"},FONTES=[85,100,115,130,150];
function temaAtual(){var t=document.documentElement.getAttribute("data-theme");return TEMAS.indexOf(t)>-1?t:"claro"}
function mostraTema(){var t=temaAtual(),b=document.getElementById("tema");b.textContent="\u25D0 "+NOMES[t];b.setAttribute("aria-label","Tema atual: "+NOMES[t]+". Toque para trocar entre claro, escuro e preto e branco.")}
function fonteAtual(){var f=parseInt(getComputedStyle(document.documentElement).getPropertyValue("--fs"),10)||100;var k=0;FONTES.forEach(function(v,i){if(Math.abs(v-f)<Math.abs(FONTES[k]-f))k=i});return k}
function aplicaFonte(k,salvar){k=Math.max(0,Math.min(FONTES.length-1,k));document.documentElement.style.setProperty("--fs",FONTES[k]+"%");if(salvar){try{localStorage.setItem("fonte",FONTES[k])}catch(e){}}
document.getElementById("fmenos").disabled=k===0;document.getElementById("fmais").disabled=k===FONTES.length-1}
document.getElementById("tema").onclick=function(){var t=TEMAS[(TEMAS.indexOf(temaAtual())+1)%TEMAS.length];document.documentElement.setAttribute("data-theme",t);try{localStorage.setItem("tema",t)}catch(e){}mostraTema()};
document.getElementById("fmenos").onclick=function(){aplicaFonte(fonteAtual()-1,true)};
document.getElementById("fmais").onclick=function(){aplicaFonte(fonteAtual()+1,true)};
mostraTema();aplicaFonte(fonteAtual());

/* ---------- glossário ---------- */
document.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest(".gl");if(b){var g=GL[+b.getAttribute("data-k")];tip.innerHTML="<b>"+esc(g[0])+":</b> "+esc(g[1]);tip.style.display="block"}else tip.style.display="none"});

/* ---------- instalar como aplicativo (PWA) ---------- */
var promptInstalar=null;
window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();promptInstalar=e;mostraInstalar()});
window.addEventListener("appinstalled",function(){promptInstalar=null;lsSet("instalar_off",true);mostraInstalar()});
function jaInstalado(){return (window.matchMedia&&matchMedia("(display-mode: standalone)").matches)||navigator.standalone===true}
function ehIOS(){return /iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1)}
function mostraInstalar(){var el=document.getElementById("instalar");if(!el)return;
if(jaInstalado()||lsGet("instalar_off",false)){el.hidden=true;return}
var h='<b>Instale o Pinhão-Vermelho no celular</b>';
if(promptInstalar)h+='<span>Abre direto da tela inicial e funciona mesmo sem internet.</span><button class="btn" id="inst" type="button">Instalar</button><button class="btn alt" id="inst-x" type="button">Agora não</button>';
else if(ehIOS())h+='<span>No iPhone: toque no botão Compartilhar do Safari e escolha “Adicionar à Tela de Início”.</span><button class="btn alt" id="inst-x" type="button">Entendi</button>';
else{el.hidden=true;return}
el.innerHTML=h;el.hidden=false;
var i=document.getElementById("inst");if(i)i.onclick=function(){promptInstalar.prompt();promptInstalar.userChoice.then(function(){promptInstalar=null;mostraInstalar()})};
document.getElementById("inst-x").onclick=function(){lsSet("instalar_off",true);el.hidden=true}}
if("serviceWorker" in navigator){window.addEventListener("load",function(){navigator.serviceWorker.register("sw.js").catch(function(){})})}

/* ---------- início ---------- */
lidos=lsGet("lidos2",[]);
window.addEventListener("hashchange",route);
carregar().then(route,function(){app.innerHTML='<h1>Não foi possível carregar o conteúdo</h1><p>Abra o site pelo endereço publicado. Abrir o arquivo index.html direto do computador não funciona.</p>'});

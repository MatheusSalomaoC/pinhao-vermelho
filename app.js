var COLS=[],TEXTS={},PAUTAS={},GL=[],NOT=[],CFG={pix:"",titular:""};
function J(u){return fetch(u,{cache:"no-cache"}).then(function(r){if(!r.ok)throw new Error(u);return r.json()})}
function carregar(){
return Promise.all([J("content/colunas.json"),J("content/pautas.json"),J("content/glossario.json"),J("content/noticias.json"),J("content/config.json"),J("content/textos/indice.json")]).then(function(r){
COLS=r[0].map(function(c){return{t:c.titulo,d:c.descricao}});PAUTAS=r[1];GL=r[2];
NOT=r[3].map(function(n){return{d:n.data,t:n.titulo,r:n.resumo,f:n.fonte,ex:n.exemplo}});CFG=r[4];
return Promise.all(r[5].map(function(f){return J("content/textos/"+f)})).then(function(ts){
ts.forEach(function(t){var i=t.coluna-1;(TEXTS[i]=TEXTS[i]||[]).push({t:t.titulo,g:t.gancho,b:t.base,a:t.aprofundar,q:t.pergunta,lock:t.trancado})})})})}

var D='<svg class="dg" viewBox="0 0 48 48" aria-hidden="true"><use href="#adaga"/></svg>';
var tip=document.getElementById("tip"),app=document.getElementById("app");
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function load(){try{return JSON.parse(localStorage.getItem("lidos")||"[]")}catch(e){return[]}}
function save(a){try{localStorage.setItem("lidos",JSON.stringify(a))}catch(e){}}
var lidos=load();
function gl(s){GL.forEach(function(g,i){var r=new RegExp(g[0],"i");s=s.replace(r,function(m){return '<button class="gl" type="button" data-k="'+i+'">'+m+'</button>'})});return s}
function nTexts(){var n=0;for(var k in TEXTS)n+=TEXTS[k].length;return n}
function home(){
app.innerHTML='<div class="hero">'+D+'<h1>Pinhão-Vermelho</h1><p class="mut">Entenda o mundo em poucos minutos, acompanhe o que importa e ajude a manter este espaço de pé.</p></div><div class="sep">'+D+'</div><div class="grid">'
+'<a class="door" href="#formacao">'+D+'<div><b>Formação</b><span>Textos curtos de formação marxista, em 8 colunas. '+nTexts()+' no ar, mais a cada semana.</span></div></a>'
+'<a class="door" href="#noticias">'+D+'<div><b>Notícias</b><span>O que está acontecendo, explicado do ponto de vista de quem trabalha.</span></div></a>'
+'<a class="door" href="#apoie">'+D+'<div><b>Apoie o site</b><span>Contribua por Pix e ajude a produzir mais conteúdo.</span></div></a></div>'}
function formacao(){var h='<h1>Formação</h1><p class="mut">Escolha uma coluna e comece por onde fizer sentido.</p><div class="grid">';
COLS.forEach(function(c,i){var n=(TEXTS[i]||[]).length,p=PAUTAS[i]?PAUTAS[i].length:0,r=0;(TEXTS[i]||[]).forEach(function(_,j){if(lidos.indexOf(i+"-"+j)>-1)r++});
h+='<a class="col" href="#coluna-'+(i+1)+'"><b>'+c.t+'</b><span>'+c.d+'</span>'+(n?'<div class="bar"><i style="width:'+Math.round(r/n*100)+'%"></i></div><span>'+r+' de '+n+' lidos</span>':'<br><span>'+(p?'Em preparação':'Pautas em 2027')+'</span>')+'</a>'});
app.innerHTML=h+'</div>'}
function col(n){var i=n-1,c=COLS[i];if(!c)return formacao();var h='<a class="back" href="#formacao">Voltar às colunas</a><h1>'+c.t+'</h1><p class="mut">'+c.d+'</p>';
(TEXTS[i]||[]).forEach(function(t,j){h+='<a class="item" href="#texto-'+n+'-'+(j+1)+'"><span>'+t.t+'</span>'+(t.lock?'<span class="ok">Exige conta</span>':lidos.indexOf(i+"-"+j)>-1?'<span class="ok">'+D+' Lido</span>':'')+'</a>'});
if(PAUTAS[i]){h+='<h2>Em preparação</h2>';PAUTAS[i].forEach(function(p){h+='<div class="plan">'+D+'<span>'+p+'</span></div>'})}
if(!TEXTS[i]&&!PAUTAS[i])h+='<div class="plan">'+D+'<span>Os textos desta coluna entram em 2027.</span></div>';
app.innerHTML=h}
function txt(n,m){var i=n-1,j=m-1,t=(TEXTS[i]||[])[j];if(!t)return formacao();var id=i+"-"+j,done=lidos.indexOf(id)>-1;
var msg=encodeURIComponent(t.t+" "+location.href);
var h='<a class="back" href="#coluna-'+n+'">'+COLS[i].t+'</a><h1>'+t.t+'</h1><p class="hook">'+t.g+'</p>';
if(t.lock){app.innerHTML=h+'<div class="gate"><p class="ui"><b>Este conteúdo é para quem tem conta.</b></p><p>O login ainda está em preparação. Em breve você poderá entrar e ler o texto completo.</p><button class="btn alt" type="button" disabled>Entrar (em breve)</button></div>';return}
h+='<p>'+gl(t.b)+'</p><div class="box"><p><span class="lbl ui">Para ir além</span><br>'+gl(t.a)+'</p></div>';
if(t.q){h+='<h2>Pergunta-relâmpago</h2><div class="q"><p>'+t.q.p+'</p>';t.q.o.forEach(function(o,k){h+='<button type="button" data-q="'+k+'">'+o+'</button>'});h+='</div>'}
h+='<div class="sep">'+D+'</div><p><button class="btn'+(done?' on':'')+'" id="lido" type="button">'+(done?'Marcado como lido':'Marcar como lido')+'</button><a class="btn alt" target="_blank" rel="noopener" href="https://wa.me/?text='+msg+'">Compartilhar no WhatsApp</a></p>';
if(TEXTS[i][j+1])h+='<p><a class="btn alt" href="#texto-'+n+'-'+(j+2)+'">Próximo texto</a></p>';
app.innerHTML=h;
document.getElementById("lido").onclick=function(){var k=lidos.indexOf(id);if(k>-1)lidos.splice(k,1);else lidos.push(id);save(lidos);txt(n,m)};
var c=app.querySelectorAll("[data-q]");c.forEach(function(b){b.onclick=function(){var k=+b.getAttribute("data-q");c.forEach(function(x){x.disabled=true});b.className=k===t.q.c?"right":"wrong";c[t.q.c].className="right"}})}
function fdata(s){var p=s.split("-");return p[2]+"/"+p[1]+"/"+p[0]}
function noticias(){var h='<h1>Notícias</h1><p class="mut">O que está acontecendo, em linguagem simples.</p>';
if(!NOT.length)h+='<div class="plan">'+D+'<span>Ainda não há notícias publicadas.</span></div>';
NOT.forEach(function(x){h+='<article class="news"><small>'+fdata(x.d)+(x.ex?'<span class="tag">Exemplo</span>':'')+'</small><h3>'+esc(x.t)+'</h3><p>'+esc(x.r)+'</p>'+(x.f&&x.f.indexOf("https://")===0?'<p><a href="'+esc(x.f)+'" target="_blank" rel="noopener">Ler a matéria original</a></p>':'')+'</article>'});
app.innerHTML=h}
function apoie(){var h='<h1>Apoie o site</h1><p>O Pinhão-Vermelho é gratuito e aberto. Cada contribuição ajuda a manter o site no ar e a produzir mais textos de formação.</p><div class="sep">'+D+'</div><h2>Pix</h2><div class="pix">';
if(CFG.pix){h+='<p class="ui"><b>Chave Pix'+(CFG.titular?' ('+esc(CFG.titular)+')':'')+'</b></p><code id="pixk">'+esc(CFG.pix)+'</code><button class="btn" id="cp" type="button">Copiar chave</button><span id="cpm" class="mut" role="status"></span>'}
else h+='<p class="mut">A chave Pix ainda não foi cadastrada.</p>';
h+='</div><h2>Outras formas de apoiar</h2><ul class="mk"><li>'+D+'<span>Apoio mensal recorrente (em breve)</span></li><li>'+D+'<span>Materiais e publicações do movimento (em breve)</span></li><li>'+D+'<span>Compartilhar os textos com colegas de trabalho: não custa nada e ajuda muito</span></li></ul>';
app.innerHTML=h;
var b=document.getElementById("cp");if(b)b.onclick=function(){var m=document.getElementById("cpm");try{navigator.clipboard.writeText(CFG.pix).then(function(){m.textContent=" Chave copiada."},function(){m.textContent=" Não deu para copiar. Toque na chave para selecionar."})}catch(e){m.textContent=" Não deu para copiar. Toque na chave para selecionar."}}}
function route(){var h=location.hash.slice(1)||"inicio",p=h.split("-"),s="";tip.style.display="none";
if(p[0]==="formacao"){formacao();s="formacao"}else if(p[0]==="coluna"){col(+p[1]);s="formacao"}else if(p[0]==="texto"){txt(+p[1],+p[2]);s="formacao"}
else if(p[0]==="noticias"){noticias();s="noticias"}else if(p[0]==="apoie"){apoie();s="apoie"}else home();
document.querySelectorAll("#nav a").forEach(function(a){if(a.getAttribute("data-s")===s)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current")});
window.scrollTo(0,0)}
document.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest(".gl");if(b){var g=GL[+b.getAttribute("data-k")];tip.innerHTML="<b>"+g[0]+":</b> "+g[1];tip.style.display="block"}else tip.style.display="none"});
document.getElementById("tema").onclick=function(){var r=document.documentElement,d=r.getAttribute("data-theme")==="dark"||(!r.getAttribute("data-theme")&&matchMedia("(prefers-color-scheme: dark)").matches);r.setAttribute("data-theme",d?"light":"dark")};
window.addEventListener("hashchange",route);
carregar().then(route,function(e){document.getElementById("app").innerHTML='<h1>Não foi possível carregar o conteúdo</h1><p>Abra o site pelo endereço publicado. Abrir o arquivo index.html direto do computador não funciona.</p>'});

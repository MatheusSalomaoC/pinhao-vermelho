/* Pinhão-Vermelho: lê os arquivos de content/ e monta as telas. */
var TRILHA=null,PAG={};
var LOJA={},CONC=[],COLS=[],CBY={},FORM={},TEXTS={},TBY={},PAUTAS={},GL=[],NOT=[],VIDEO=null,PIL=[],REP=[],RBY={},MAPA=null,CFG={pix:"",titular:""};
var NOVO_DIAS={noticia:2,formacao:30,reportagem:7};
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
function isNovo(s,dias){if(!s)return false;dias=dias==null?2:dias;var p=String(s).split("-"),d=new Date(+p[0],+p[1]-1,+p[2]),n=new Date();if(isNaN(d))return false;n=new Date(n.getFullYear(),n.getMonth(),n.getDate());var k=Math.round((n-d)/864e5);return k>=0&&k<=dias}
function novo(s,g,dias){return isNovo(s,dias)?'<span class="novo'+(g?' g':'')+'">NOVO</span>':''}
function capaOk(c){return typeof c==="string"&&c.indexOf("assets/")===0&&c.indexOf("..")<0}
function capaImg(c,cls,alt){return capaOk(c)?'<img class="'+cls+'" src="'+esc(c)+'" alt="'+esc(alt||"")+'" loading="lazy">':''}
function paras(s){return String(s||"").split(/\n\s*\n/).map(function(p){p=p.trim();if(p.indexOf("## ")===0)return '<h2>'+esc(p.slice(3))+'</h2>';return '<p>'+gl(esc(p).replace(/\n/g,"<br>"))+'</p>'}).join("")}
function reEsc(s){return s.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")}
function gl(html){
if(!GL.length)return html;
var ts=GL.map(function(g){return g[0]}).sort(function(a,b){return b.length-a.length});
var re=new RegExp("("+ts.map(reEsc).join("|")+")","gi"),visto={};
return html.replace(re,function(m){var k=m.toLowerCase();if(visto[k])return m;visto[k]=1;
var i=GL.findIndex(function(g){return g[0].toLowerCase()===k});return '<button class="gl" type="button" data-k="'+i+'">'+m+'</button>'})}
function zapNum(){var n=String(CFG.whatsapp||"").replace(/\D/g,"");return n.length>=10&&n.length<=15?n:""}
function redesLista(){var r=(CFG&&CFG.redes)||{},o=[["instagram","Instagram"],["tiktok","TikTok"],["youtube","YouTube"],["facebook","Facebook"]],l=[];
o.forEach(function(x){var u=String(r[x[0]]||"");if(u.indexOf("https://")===0)l.push([x[0],x[1],u])});
var z=zapCanal();if(z)l.push(["whatsapp","Canal no WhatsApp",z]);var g=String(CFG.grupo_whatsapp||"");if(g.indexOf("https://chat.whatsapp.com/")===0)l.push(["whatsapp-grupo","Grupo no WhatsApp",g]);return l}
function redesLinks(){return redesLista().map(function(x){return '<a class="rede" data-rede="'+x[0]+'" target="_blank" rel="noopener" href="'+esc(x[2])+'">'+esc(x[1])+'</a>'}).join("")}
function redesBloco(t){var l=redesLinks();return l?'<div class="redes"><b>'+esc(t||"Siga o Pinhão-Vermelho nas redes")+'</b><p>Notícias, vídeos curtos e avisos. Siga, compartilhe e chame mais gente.</p><div class="redes-l">'+l+'</div></div>':''}
function redesLinha(t){var l=redesLinks();return l?'<p class="redes-ln ui">'+esc(t||"Siga nas redes:")+' '+l+'</p>':''}
function zapCanal(){var u=String(CFG.canal_whatsapp||"");return u.indexOf("https://")===0?u:""}
function fmtBR(n){return Number(n).toLocaleString("pt-BR")}
function copiar(texto,msgId,ok){var m=document.getElementById(msgId);function fim(t){if(m)m.textContent=" "+t}try{navigator.clipboard.writeText(texto).then(function(){fim(ok)},function(){fim("Não deu para copiar.")})}catch(e){fim("Não deu para copiar.")}}
function pararVoz(){try{if(window.speechSynthesis)speechSynthesis.cancel()}catch(e){}}
function sairFoco(){document.body.classList.remove("foco");var b=document.getElementById("foco-sai");if(b)b.remove()}
function entrarFoco(){document.body.classList.add("foco");window.scrollTo(0,0);if(document.getElementById("foco-sai"))return;var b=document.createElement("button");b.id="foco-sai";b.type="button";b.className="btn";b.textContent="Sair da leitura focada";b.onclick=sairFoco;document.body.appendChild(b)}
function alternarVoz(id,btn){var ss=window.speechSynthesis;
if(!ss||!window.SpeechSynthesisUtterance){btn.textContent="Seu aparelho não lê em voz alta";btn.disabled=true;return}
if(ss.speaking||ss.pending){pararVoz();btn.textContent="Ouvir";return}
var t=TBY[id],partes=[t.t,t.g].concat(String(t.b||"").split(/\n\s*\n/),t.a?String(t.a).split(/\n\s*\n/):[]).map(function(p){return p.replace(/^## /,"").trim()}).filter(Boolean);
partes.forEach(function(p,k){var u=new SpeechSynthesisUtterance(p);u.lang="pt-BR";if(k===partes.length-1)u.onend=function(){btn.textContent="Ouvir"};u.onerror=function(){btn.textContent="Ouvir"};ss.speak(u)});
btn.textContent="Parar de ouvir"}
function quebra(x,s,max){var pal=s.split(/\s+/),ls=[],l="";pal.forEach(function(p){var tt=l?l+" "+p:p;if(x.measureText(tt).width>max&&l){ls.push(l);l=p}else l=tt});if(l)ls.push(l);return ls}
function cartaoCitacao(id){var t=TBY[id],msg=document.getElementById("b-msg");
function aviso(s){if(msg)msg.textContent=" "+s}
aviso("Gerando o cartão…");
try{
var xs=new XMLSerializer(),defs=document.querySelector("body > svg defs"),g=document.getElementById("adaga");
var svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">'+xs.serializeToString(defs)+xs.serializeToString(g)+'</svg>';
var img=new Image(),carregou=new Promise(function(ok,no){img.onload=ok;img.onerror=no;img.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg)});
var fonte=document.fonts&&document.fonts.load?document.fonts.load('64px Anton'):Promise.resolve();
Promise.all([fonte,carregou]).then(function(){
var W=1080,c=document.createElement("canvas");c.width=W;c.height=W;var x=c.getContext("2d");
x.fillStyle="#f5c400";x.fillRect(0,0,W,W);x.strokeStyle="#5a1f82";x.lineWidth=20;x.strokeRect(10,10,W-20,W-20);
x.drawImage(img,W/2-95,60,190,190);
var frase="“"+String(t.g).trim()+"”",tam=76,ls;
for(;tam>=34;tam-=2){x.font="italic "+tam+"px Georgia, 'Times New Roman', serif";ls=quebra(x,frase,W-200);if(ls.length*tam*1.32<=520)break}
x.fillStyle="#2b0a14";x.textAlign="center";x.textBaseline="alphabetic";
var h=ls.length*tam*1.32,y=290+(520-h)/2+tam;
ls.forEach(function(l,k){x.fillText(l,W/2,y+k*tam*1.32)});
x.font="30px Georgia, serif";x.fillStyle="#5a1f82";
var tl=quebra(x,t.t,W-200).slice(0,2);tl.forEach(function(l,k){x.fillText(l,W/2,850+k*38)});
x.font='72px Anton, Impact, sans-serif';x.fillStyle="#8f1024";x.fillText("Pinhão-Vermelho",W/2,970);
x.font="26px Georgia, serif";x.fillStyle="#2b0a14";x.fillText(new URL(document.baseURI).host,W/2,1020);
c.toBlob(function(b){var url=URL.createObjectURL(b),box=document.getElementById("cartao-prev");if(!box)return;
box.innerHTML='<img class="cartao-img" alt="Cartão com a frase do texto" src="'+url+'"><p><button class="btn" type="button" id="cartao-env">Compartilhar ou baixar</button></p>';
aviso("");
document.getElementById("cartao-env").onclick=function(){var f=new File([b],"cartao-pinhao-vermelho.png",{type:"image/png"});
if(navigator.canShare&&navigator.canShare({files:[f]})){navigator.share({files:[f],title:t.t}).catch(function(){})}
else{var a=document.createElement("a");a.href=url;a.download="cartao-pinhao-vermelho.png";document.body.appendChild(a);a.click();a.remove()}}},"image/png")
}).catch(function(){aviso("Não foi possível gerar o cartão neste aparelho.")})
}catch(e){aviso("Não foi possível gerar o cartão neste aparelho.")}}
function apoioFim(){return '<div class="apoio-fim"><b>O Pinhão-Vermelho vive de quem lê.</b><p>Se este texto foi útil, ajude a produzir os próximos. Qualquer valor ajuda.</p><a class="btn" href="#apoie">Apoie por Pix</a></div>'+redesBloco()}
function qrImg(id){return '<img class="so-print qr" src="assets/qr/'+esc(id)+'.png" alt="QR code para abrir este texto no site" onerror="this.remove()">'}
function shareUrl(id){return new URL("p/"+id+".html",document.baseURI).href}

/* ---------- carregar conteúdo ---------- */
function carregar(){
return Promise.all([J("content/colunas.json"),J("content/pautas.json"),J("content/glossario.json"),J("content/noticias.json"),J("content/config.json"),J("content/textos/indice.json"),J("content/reportagens/indice.json").catch(function(){return[]}),J("content/mapa-es.json").catch(function(){return null}),J("content/formacao.json").catch(function(){return{}}),J("content/trilha.json").catch(function(){return null}),J("content/paginas.json").catch(function(){return{}}),J("content/concursos.json").catch(function(){return[]}),J("content/loja.json").catch(function(){return{}}),J("content/video.json").catch(function(){return null}),J("content/pilulas.json").catch(function(){return[]})]).then(function(r){
FORM=r[8]||{};TRILHA=r[9]&&r[9].textos?r[9]:null;PAG=r[10]||{};CONC=r[11]||[];LOJA=r[12]||{};VIDEO=r[13];PIL=r[14]||[];
MAPA=r[7];
COLS=r[0].map(function(c){var o={s:c.slug,t:c.titulo,d:c.descricao,cursos:c.cursos||[]};CBY[c.slug]=o;return o});PAUTAS=r[1];GL=r[2];CFG=r[4];
NOT=r[3].map(function(n,i){var co=n.corpo||[];return{i:i,id:n.id||"",d:n.data,t:n.titulo,sub:n.subtitulo||"",co:co,pq:n.por_que||"",tema:n.tema||"",fn:n.fonte_nome||"",r:n.subtitulo?[n.subtitulo].concat(co,n.por_que?["Por que importa: "+n.por_que]:[]).join("\n\n"):n.resumo,f:n.fonte,ex:n.exemplo,c:n.capa||"",nac:n.abrangencia==="nacional",rv:n.revisada===true,cid:n.cidade?slugify(n.cidade):""}});
var pr=Promise.all(r[6].map(function(f){return J("content/reportagens/"+f).then(function(o){var id=f.replace(/\.json$/,"");var x={id:id,t:o.titulo,lf:o.linha_fina,d:o.data,c:o.capa,au:o.autor,cid:o.cidade,b:o.corpo,ex:o.exemplo};RBY[id]=x;return x})})).then(function(a){REP=a.sort(function(x,y){return String(y.d).localeCompare(String(x.d))})});
return Promise.all(r[5].map(function(f){return J("content/textos/"+f)})).then(function(ts){
ts.forEach(function(t,k){var id=r[5][k].replace(/\.json$/,""),sl=t.coluna;
var o={id:id,col:t.coluna,t:t.titulo,g:t.gancho,b:t.base,a:t.aprofundar,q:t.pergunta,lock:t.trancado,d:t.data,c:t.capa};
if(!CBY[sl])return;(TEXTS[sl]=TEXTS[sl]||[]).push(o);TBY[id]=o})}).then(function(){if(CFG.formacao_em_breve){TEXTS={};TBY={};TRILHA=null}return pr})})}
function slugify(s){return norm(s).replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")}

/* ---------- telas ---------- */
function nTexts(){return Object.keys(TBY).length}
function itemTexto(t){
return '<a class="item" href="#texto-'+esc(t.id)+'">'+capaImg(t.c,"thumb","")+'<span class="tx">'+esc(t.t)+'</span>'+novo(t.d,false,NOVO_DIAS.formacao)+(t.lock?'<span class="ok">Exige conta</span>':lidos.indexOf(t.id)>-1?'<span class="ok">'+D+' Lido</span>':'')+'</a>'}

var SVGBUSCA='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/></svg>';
function buscaHTML(){return '<div class="busca">'+SVGBUSCA+'<input id="q" type="search" autocomplete="off" placeholder="Buscar notícias, textos e reportagens" aria-label="Buscar notícias, textos e reportagens" aria-controls="res"></div><div id="res" aria-live="polite"></div>'}
function buscar(q){
var termos=norm(q).split(/\s+/).filter(Boolean);
if(!termos.length||norm(q).trim().length<2)return null;
var base=[];
REP.forEach(function(x){base.push({tipo:"Reportagem",href:"#reportagem-"+x.id,t:x.t,d:x.d,c:x.c,dias:NOVO_DIAS.reportagem,k:norm(x.t),corpo:norm(x.t+" "+(x.lf||"")+" "+(x.b||"")+" "+(x.cid||""))})});
Object.keys(TBY).forEach(function(id){var t=TBY[id];base.push({tipo:"Formação",href:"#texto-"+id,t:t.t,d:t.d,c:t.c,dias:NOVO_DIAS.formacao,k:norm(t.t),corpo:norm(t.t+" "+t.g+" "+(t.lock?"":t.b+" "+(t.a||"")))})});
NOT.forEach(function(n){base.push({tipo:"Notícia"+(n.cid&&MAPA?", "+nomeCidade(n.cid):""),href:"#noticia-"+n.i,t:n.t,d:n.d,c:n.c,dias:NOVO_DIAS.noticia,k:norm(n.t),corpo:norm(n.t+" "+n.r+" "+nomeCidade(n.cid))})});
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
r.forEach(function(x){h+='<a class="item" href="'+x.href+'">'+capaImg(x.c,"thumb","")+'<span class="tx">'+esc(x.t)+'<small>'+esc(x.tipo)+'</small></span>'+novo(x.d,false,x.dias)+'</a>'});
out.innerHTML=h})}

var repAtual=null,rolTimer=null;
window.addEventListener("scroll",function(){if(!repAtual||rolTimer)return;rolTimer=setTimeout(function(){rolTimer=null;if(!repAtual)return;var m=document.documentElement.scrollHeight-window.innerHeight;if(m>0)lsSet("ult_rep",{id:repAtual,f:Math.min(1,window.scrollY/m)})},400)},{passive:true});
function homeExtras(){var h="",ult=lsGet("ultimo",null),ur=lsGet("ult_rep",null);
if(ult&&TBY[ult]&&lidos.indexOf(ult)<0)h+='<a class="door cont" href="#texto-'+esc(ult)+'">'+D+'<div><b>Continue de onde parou</b><span>'+esc(TBY[ult].t)+'</span></div></a>';
if(ur&&RBY[ur.id]&&ur.f>0.05&&ur.f<0.9)h+='<a class="door cont" data-ret="'+esc(ur.id)+'" href="#reportagem-'+esc(ur.id)+'">'+D+'<div><b>Continue a reportagem</b><span>'+esc(RBY[ur.id].t)+'</span></div></a>';
if(TRILHA){var ids=TRILHA.textos.filter(function(i){return TBY[i]});if(ids.length){var r=ids.filter(function(i){return lidos.indexOf(i)>-1}).length;
h+='<a class="door tri" href="#comece">'+D+'<div><b>'+esc(TRILHA.titulo||"Comece aqui")+'</b><span>'+esc(TRILHA.descricao||"")+' '+r+' de '+ids.length+' lidos.</span></div></a>'}}
return h}
function comece(){if(!TRILHA)return home();var ids=TRILHA.textos.filter(function(i){return TBY[i]});if(!ids.length)return home();
var h='<a class="back" href="#inicio">Início</a><h1>'+esc(TRILHA.titulo||"Comece aqui")+'</h1><p>'+esc(TRILHA.descricao||"")+'</p>';
ids.forEach(function(id,k){h+='<div class="passo"><span class="n" aria-hidden="true">'+(k+1)+'</span>'+itemTexto(TBY[id])+'</div>'});
if(!ids.length)h+='<div class="plan">'+D+'<span>A trilha está em preparação.</span></div>';
app.innerHTML=h}
function pagina(slug){var p=PAG[slug];if(!p)return home();document.title=p.titulo+" | Pinhão-Vermelho";
app.innerHTML='<h1>'+esc(p.titulo)+'</h1>'+paras(p.corpo)+'<div class="sep">'+D+'</div><p><a class="btn" href="#apoie">Apoie o site</a></p>'+redesBloco()}
function numVagas(c){var m=String(c.vagas||"").match(/\d[\d.]*/);return m?parseInt(m[0].replace(/\./g,""),10):0}
function homeDestaques(){var hj=hojeISO(),h="";
var ult=NOT.slice().sort(function(a,b){return String(b.d).localeCompare(String(a.d))||b.i-a.i}).slice(0,3);
if(ult.length){h+='<section class="dest"><h2>Últimas notícias</h2>'+ult.map(function(x){var c=cidadeValida(x);return'<a class="dest-it" href="'+(x.id?'#noticia/'+esc(x.id):'#noticias')+'"><span class="ui mut">'+fdata(x.d)+' · '+(c?esc(nomeCidade(c)):x.nac?'Nacional':'Estadual')+'</span><b>'+esc(x.t)+'</b></a>'}).join("")+'<p class="ui"><a href="#noticias">Ver todas as notícias →</a></p></section>'}
var cs=CONC.filter(function(c){return c.inscricao_fim&&c.inscricao_fim>=hj&&(!c.inscricao_inicio||c.inscricao_inicio<=hj)}).sort(function(a,b){return numVagas(b)-numVagas(a)}).slice(0,3);
if(cs.length){h+='<section class="dest"><h2>Concursos em destaque</h2><p class="ui mut">Os abertos com mais vagas. Inscrição até a data indicada.</p>'+cs.map(function(c){return'<a class="dest-it" href="#concursos"><span class="ui mut">'+esc(c.cidade||"Estado")+' · até '+dBR(c.inscricao_fim)+'</span><b>'+esc(c.orgao)+'</b><span class="ui">'+esc(c.vagas)+'</span></a>'}).join("")+'<p class="ui"><a href="#concursos">Ver todos os concursos →</a></p></section>'}
return h}
function videoBloco(){var v=VIDEO;if(!v||!v.url||!capaOk(v.capa)||v.url.indexOf("https://www.youtube.com/")!==0)return"";
return'<section class="dest video-home"><h2>Último vídeo</h2><a href="'+esc(v.url)+'" target="_blank" rel="noopener"><span class="vcapa"><img src="'+esc(v.capa)+'" alt="" width="1280" height="720"><i aria-hidden="true"></i></span><b>'+esc(v.titulo)+'</b><span class="ui mut">'+fdata(v.data)+' · Assistir no YouTube</span></a></section>'}
function avisoCursos(){return COLS.some(function(c){return c.cursos&&c.cursos.length})?'<a class="selo-cursos" href="#formacao" aria-label="Vêm aí os primeiros cursos de formação. Ver a prévia"><b>Vêm aí</b><span>cursos de formação</span><i>Ver prévia →</i></a>':''}
function home(){
app.innerHTML='<section class="hero hero-foto" aria-label="Pinhão-Vermelho"><div class="hero-in"><h1>Pinhão-Vermelho</h1><p class="hero-sub">Notícias e formação do Espírito Santo, do ponto de vista de quem trabalha.</p><p class="hero-cta"><a class="hbtn" href="#noticias">Ler as notícias</a><a class="hbtn vazio" href="#formacao">Formação</a></p><blockquote class="lema">“A emancipação dos trabalhadores será obra dos próprios trabalhadores.”<cite>Marx</cite></blockquote></div>'+avisoCursos()+'</section>'
+'<div class="busca-home">'+buscaHTML()+'</div>'+videoBloco()+homeDestaques()+'<div id="portas"><div class="grid">'+homeExtras()
+'<a class="door" href="#noticias">'+D+'<div><b>Notícias</b><span>O que acontece no Espírito Santo, cidade por cidade, do ponto de vista de quem trabalha.</span></div></a>'
+'<a class="door" href="#concursos">'+D+'<div><b>Concursos no ES</b><span>Concursos e seleções abertas no estado, com prazo, salário e link do edital.</span></div></a>'
+'<a class="door" href="#formacao">'+D+'<div><b>Formação</b><span>'+(CFG.formacao_em_breve?'Textos curtos de formação marxista, em '+COLS.length+' colunas. Em planejamento.':'Textos curtos de formação marxista, em '+COLS.length+' colunas. '+nTexts()+' no ar, mais a cada semana.')+'</span></div></a>'
+'<a class="door" href="#reportagens">'+D+'<div><b>Reportagens</b><span>Matérias aprofundadas sobre o estado: quem decide, quem paga a conta e quem resiste.</span></div></a>'
+'<a class="door" href="#apoie">'+D+'<div><b>Apoie o site</b><span>Contribua por Pix ou com apoio mensal e ajude a produzir mais conteúdo.</span></div></a>'+(sbCfg()?'<a class="door" href="#avisos">'+D+'<div><b>Receba avisos</b><span>Textos novos e reportagens no seu e-mail. Você escolhe e pode sair quando quiser.</span></div></a><a class="door" href="#pauta">'+D+'<div><b>Envie uma pauta</b><span>Viu algo na sua cidade que precisa ser apurado? Conte para a gente.</span></div></a>':'')+(zapCanal()?'<a class="door" target="_blank" rel="noopener" href="'+esc(zapCanal())+'">'+D+'<div><b>Receba no WhatsApp</b><span>Acompanhe os textos novos pelo canal do Pinhão-Vermelho.</span></div></a>':'')+'</div>'+redesBloco()+'<div id="instalar" class="instalar" hidden></div></div>';
ligarBusca("portas");mostraInstalar();
app.querySelectorAll("[data-ret]").forEach(function(a){a.addEventListener("click",function(){try{sessionStorage.setItem("retomar",a.getAttribute("data-ret"))}catch(e){}})})}
function paginaBusca(){app.innerHTML='<h1>Buscar</h1><p class="mut">Procure por palavra-chave em notícias, textos e reportagens.</p>'+buscaHTML();ligarBusca();document.getElementById("q").focus()}

function citacoes(){var h='<div class="abertura">';
(FORM.citacoes||[]).forEach(function(c){h+='<blockquote class="cit"><p>“'+esc(c.texto)+'”</p><cite>'+esc(c.autor)+'</cite></blockquote>'});
return h+'</div>'}
function lemaForm(){return FORM.lema?'<p class="lema-form">'+esc(FORM.lema)+'</p>':''}
function embreve(msg){return '<div class="embreve" role="status"><b>EM BREVE</b>'+(msg?'<span>'+esc(msg)+'</span>':'')+redesLinha("Enquanto isso, acompanhe nas redes:")+'</div>'}
function pilulasBloco(){var l=PIL.filter(function(p){return/^[\w-]{11}$/.test(p.id)&&capaOk(p.capa)});if(!l.length)return"";
return'<section class="pilulas" aria-label="Série Pílula Vermelha"><h2>Pílula Vermelha</h2><p class="ui mut">Série em vídeos curtos. Toque para assistir no YouTube.</p><div class="pil-fila">'+l.map(function(p){return'<a href="https://www.youtube.com/watch?v='+p.id+'" target="_blank" rel="noopener"><img src="'+esc(p.capa)+'" alt="" width="270" height="480" loading="lazy"><span>'+esc(p.titulo)+'</span></a>'}).join("")+'</div></section>'}
function colsOrdem(){return COLS.slice().sort(function(a,b){return(b.cursos||[]).length-(a.cursos||[]).length})}
function cursosHTML(c){return c.cursos&&c.cursos.length?'<ul class="cursos">'+c.cursos.map(function(n){return'<li>Curso: '+esc(n.titulo)+(n.sub?'<small>'+esc(n.sub)+'</small>':'')+'</li>'}).join("")+'</ul>':''}
function planejando(){return'<div class="embreve plano" role="status"><b>AJUDE A FINANCIAR AS FORMAÇÕES</b><span>Os primeiros cursos estão sendo pensados com calma. Para gravar, ainda faltam câmera e microfone.</span>'+(CFG.apoiase?'<a class="btn" href="'+esc(CFG.apoiase)+'" target="_blank" rel="noopener">Ajude a comprar os equipamentos no Apoia-se</a>':'')+redesLinha("Enquanto isso, acompanhe nas redes:")+'</div>'}
function formacao(){if(CFG.formacao_em_breve){var q='<h1>Formação</h1>'+lemaForm()+planejando()+'<div class="temas">';
colsOrdem().forEach(function(c){var k=c.cursos&&c.cursos.length;q+='<div class="tema off'+(k?' com-curso':'')+'"><span class="novo p em">'+(k?'EM PLANEJAMENTO':'EM BREVE')+'</span><b>'+esc(c.t)+'</b><span class="ds">'+esc(c.d)+'</span>'+cursosHTML(c)+'</div>'});app.innerHTML=q+'</div>'+pilulasBloco()+citacoes();return}
var h='<h1>Formação</h1>'+lemaForm()+'<p class="mut">Escolha um tema e comece por onde fizer sentido.</p><div class="temas">';
colsOrdem().forEach(function(c){var ts=TEXTS[c.s]||[],n=ts.length,p=PAUTAS[c.s]?PAUTAS[c.s].length:0,r=ts.filter(function(t){return lidos.indexOf(t.id)>-1}).length,nv=ts.some(function(t){return isNovo(t.d,NOVO_DIAS.formacao)});
h+='<a class="tema" href="#coluna-'+esc(c.s)+'">'+(nv?'<span class="novo p">NOVO</span>':'')+'<b>'+esc(c.t)+'</b><span class="ds">'+esc(c.d)+'</span>'+cursosHTML(c)+(n?'<span class="pr"><span class="bar"><i style="width:'+Math.round(r/n*100)+'%"></i></span>'+r+' de '+n+' lidos</span>':'<span class="pr">'+(p?'Em preparação':c.cursos.length?'Em planejamento':'Em breve')+'</span>')+'</a>'});
app.innerHTML=h+'</div>'+pilulasBloco()+citacoes()}
function col(sl){var c=CBY[sl];if(!c||CFG.formacao_em_breve)return formacao();var h='<a class="back" href="#formacao">Voltar aos temas</a><h1>'+esc(c.t)+'</h1><p class="mut">'+esc(c.d)+'</p>';
(TEXTS[sl]||[]).forEach(function(t){h+=itemTexto(t)});
if(PAUTAS[sl]){h+='<h2>Em preparação</h2>';PAUTAS[sl].forEach(function(p){h+='<div class="plan">'+D+'<span>'+esc(p)+'</span></div>'})}
if(!TEXTS[sl]&&!PAUTAS[sl])h+='<div class="plan">'+D+'<span>Os textos deste tema entram em breve.</span></div>';
app.innerHTML=h}
function txt(id,corpo){var t=TBY[id];if(!t)return formacao();pararVoz();sairFoco();var done=lidos.indexOf(id)>-1;
document.title=t.t+" | Pinhão-Vermelho";
var msg=encodeURIComponent(t.t+" "+shareUrl(id));
var h='<a class="back" href="#coluna-'+esc(t.col)+'">'+esc(CBY[t.col].t)+'</a>'+(isNovo(t.d,NOVO_DIAS.formacao)?'<div>'+novo(t.d,true,NOVO_DIAS.formacao)+'</div>':'')+'<h1>'+esc(t.t)+'</h1>';
if(t.lock&&!corpo)return contaTrancado(id,h+capaImg(t.c,"capa",t.t)+'<p class="hook">'+gl(esc(t.g))+'</p>');
if(corpo)t=Object.assign({},t,{b:corpo.base||"",a:corpo.aprofundar,q:corpo.pergunta});
lsSet("ultimo",id);
h+='<div class="ferr ui"><button type="button" id="b-voz">Ouvir</button><button type="button" id="b-foco">Leitura focada</button><button type="button" id="b-imp">Imprimir ou salvar PDF</button></div>'+capaImg(t.c,"capa",t.t)+'<p class="hook">'+gl(esc(t.g))+'</p>';
h+=paras(t.b);if(t.a)h+='<div class="box"><p><span class="lbl ui">Para ir além</span></p>'+paras(t.a)+'</div>';
if(t.q){h+='<h2>Pergunta-relâmpago</h2>'+(typeof precisaConta==="function"&&precisaConta()?'<p class="aviso ui" id="q-gate">Para responder, <a href="#entrar" data-volta="1">entre ou crie uma conta</a>.</p>':'')+'<div class="q"><p>'+esc(t.q.p)+'</p>';t.q.o.forEach(function(o,k){h+='<button type="button" data-q="'+k+'">'+esc(o)+'</button>'});h+='</div>'}
h+='<div class="sep">'+D+'</div><p><button class="btn'+(done?' on':'')+'" id="lido" type="button">'+(done?'Marcado como lido':'Marcar como lido')+'</button><a class="btn alt" target="_blank" rel="noopener" href="https://wa.me/?text='+msg+'">Compartilhar no WhatsApp</a><button class="btn alt" id="b-cop" type="button">Copiar com link</button><button class="btn alt" id="b-cartao" type="button">Cartão para compartilhar</button><span id="b-msg" class="mut ui" role="status"></span></p><div id="cartao-prev"></div>';
h+=done?apoioFim():redesBloco();
var irm=TEXTS[t.col],pos=irm.indexOf(TBY[id]);if(irm[pos+1])h+='<p><a class="btn alt" href="#texto-'+esc(irm[pos+1].id)+'">Próximo texto</a></p>';
h+='<div class="coment" data-ck="texto-'+esc(id)+'" data-ab="1"></div>';
h+='<p class="so-print">Pinhão-Vermelho. '+esc(shareUrl(id))+'</p>'+qrImg(id);
app.innerHTML=h;
document.getElementById("lido").onclick=function(){var k=lidos.indexOf(id);if(k>-1)lidos.splice(k,1);else lidos.push(id);lsSet("lidos2",lidos);contaLido(id,lidos.indexOf(id)>-1);txt(id,corpo)};
document.getElementById("b-voz").onclick=function(){alternarVoz(id,this)};
document.getElementById("b-foco").onclick=entrarFoco;
document.getElementById("b-imp").onclick=function(){window.print()};
document.getElementById("b-cop").onclick=function(){copiar("“"+String(t.g).trim()+"” "+t.t+"\n"+shareUrl(id),"b-msg","Frase e link copiados.")};
document.getElementById("b-cartao").onclick=function(){cartaoCitacao(id)};
app.querySelectorAll("[data-volta]").forEach(function(l){l.onclick=function(){try{sessionStorage.setItem("voltar",location.hash)}catch(e){}}});
var c=app.querySelectorAll("[data-q]");c.forEach(function(b){b.onclick=function(){if(typeof precisaConta==="function"&&precisaConta()){var g=document.getElementById("q-gate");if(g)g.scrollIntoView({block:"center"});return}var k=+b.getAttribute("data-q");c.forEach(function(x){x.disabled=true});b.className=k===t.q.c?"right":"wrong";c[t.q.c].className="right";if(typeof contaResp==="function")contaResp(id)}})}

/* ---------- notícias com mapa ---------- */
function nomeCidade(sl){if(!sl||!MAPA)return "";for(var i=0;i<MAPA.cidades.length;i++)if(MAPA.cidades[i].slug===sl)return MAPA.cidades[i].nome;return ""}
function cidadeValida(n){return n.cid&&nomeCidade(n.cid)?n.cid:""}
function chaveNoticia(x){if(x.id)return "noticia-"+x.id;return "noticia-"+String(x.d).replace(/\D/g,"")+"-"+slugify(x.t).slice(0,50)}
var BR_SVG='<svg viewBox="0 0 100 100" width="64" height="64" aria-hidden="true" focusable="false"><path d="M56.5 4.0 L59.5 10.1 L60.7 12.4 L59.7 14.3 L64.4 16.8 L70.4 17.3 L74.8 21.0 L81.5 22.0 L87.6 22.5 L92.1 26.4 L97.0 28.4 L98.0 32.6 L97.0 37.0 L92.6 42.0 L88.9 46.9 L87.6 53.8 L87.1 60.5 L85.2 64.9 L82.7 69.1 L80.2 71.6 L73.8 72.6 L69.1 74.3 L65.4 77.8 L63.9 81.2 L63.7 85.2 L60.5 90.1 L55.6 95.0 L52.1 98.0 L49.4 92.6 L41.7 89.4 L46.4 84.4 L49.4 82.2 L51.1 78.8 L49.1 74.1 L47.2 73.8 L46.7 69.6 L41.0 69.1 L40.3 64.2 L41.0 58.3 L39.8 55.1 L35.3 55.1 L35.3 50.6 L29.6 46.9 L22.5 40.5 L16.1 42.0 L12.4 41.7 L8.7 39.5 L5.0 38.3 L3.0 35.6 L5.0 33.3 L2.0 30.9 L11.1 25.2 L11.4 17.3 L12.1 13.1 L17.3 9.9 L18.0 11.9 L25.9 10.4 L34.1 2.0 L35.8 3.7 L36.3 9.9 L40.0 11.6 L44.4 10.1 L50.6 9.4 L54.6 6.9 Z" fill="currentColor" stroke="none"/><circle cx="83.9" cy="63.0" r="2.2" fill="#f5c400" stroke="#2b0a14" stroke-width=".8"/></svg>';
var TEMA_N={trabalho:"Trabalho e salário",lutas:"Lutas e movimentos",servicos:"Serviços e custo de vida",poder:"Poder e dinheiro público"};
function selo(x){if(!x.d||x.d<"2026-12-14")return"";return x.rv?'<span class="selo rev">\u2713 Revisada pela equipe</span>':'<span class="selo">Ainda sem revisão da equipe</span>'}
function cartaoNoticia(x){var c=cidadeValida(x),lk=x.id?'#noticia/'+x.id:'';
return '<article class="news" id="n'+x.i+'">'+(isNovo(x.d,NOVO_DIAS.noticia)?'<div>'+novo(x.d,true,NOVO_DIAS.noticia)+'</div>':'')+capaImg(x.c,"capa",x.t)
+'<small>'+fdata(x.d)+' '+(TEMA_N[x.tema]?'<span class="chip t-'+esc(x.tema)+'">'+esc(TEMA_N[x.tema])+'</span> ':'')+(c?'<button class="local" type="button" data-cid="'+esc(c)+'">'+esc(nomeCidade(c))+'</button>':(x.nac?'<span class="local est">Nacional</span>':'<span class="local est">Estadual</span>'))+(x.ex?'<span class="tag">Exemplo</span>':'')+' '+selo(x)+'</small>'
+'<h3>'+(lk?'<a href="'+lk+'">'+esc(x.t)+'</a>':esc(x.t))+'</h3>'+(x.sub?'<p>'+esc(x.sub)+'</p>':paras(x.r))
+(lk?'<p class="ui"><a class="btn" href="'+lk+'">Ler a notícia completa</a></p>':'')
+(x.f&&String(x.f).indexOf("https://")===0?'<p class="ui"><a href="'+esc(x.f)+'" target="_blank" rel="noopener">Ler a matéria original</a></p>':'')+(lk?'':'<div class="coment" data-ck="'+esc(chaveNoticia(x))+'"></div>')+'</article>'}
function linkNoticia(x){return String(CFG.url_base||"https://pinhaovermelho.com.br/").replace(/\/?$/,"/")+"n/"+x.id+".html"}
function barraCompartilhar(x){var u=linkNoticia(x),t=encodeURIComponent(x.t+" "+u);
return '<p class="comp ui" role="group" aria-label="Compartilhar esta notícia"><b>Compartilhe:</b> <a class="btn" target="_blank" rel="noopener" href="https://wa.me/?text='+t+'">WhatsApp</a><a class="btn alt" target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u='+encodeURIComponent(u)+'">Facebook</a><a class="btn alt" target="_blank" rel="noopener" href="https://t.me/share/url?url='+encodeURIComponent(u)+'&text='+encodeURIComponent(x.t)+'">Telegram</a><button class="btn alt" type="button" data-copia="'+esc(u)+'">Copiar link</button><span class="mut" role="status"></span></p>'}
function noticiaPagina(id){var x=NOT.filter(function(n){return n.id===id})[0];if(!x){noticias("");return}
document.title=x.t+" | Pinhão-Vermelho";var c=cidadeValida(x);
var h='<p class="ui"><a href="#noticias">← Todas as notícias</a></p>'+capaImg(x.c,"capa",x.t)
+'<p class="ui mut">'+fdata(x.d)+' · '+(c?'<a href="#noticias-'+esc(c)+'">'+esc(nomeCidade(c))+'</a>':x.nac?'<a href="#noticias-brasil">Nacional</a>':'Estadual')+(TEMA_N[x.tema]?' <span class="chip t-'+esc(x.tema)+'">'+esc(TEMA_N[x.tema])+'</span>':'')+(selo(x)?' · '+selo(x):'')+'</p>'
+'<h1>'+esc(x.t)+'</h1>'+(x.sub?'<p class="lead"><em>'+esc(x.sub)+'</em></p>':'')+barraCompartilhar(x)
+(x.co.length?x.co.map(function(p){return'<p>'+esc(p)+'</p>'}).join(''):paras(x.r))
+(x.pq?'<div class="aviso pqi"><p><b>Por que importa.</b> '+esc(x.pq)+'</p></div>':'')
+barraCompartilhar(x)
+(x.f&&String(x.f).indexOf("https://")===0?'<p>Fonte original: <a href="'+esc(x.f)+'" target="_blank" rel="noopener">'+esc(x.fn||"ler a matéria")+'</a>. O texto acima é um resumo com palavras próprias; o site usa IA e pode errar, confira a fonte.</p>':'')
+'<div class="sep">'+D+'</div><div class="enq" data-id="'+esc(x.id)+'"></div>'
+'<div class="coment" data-ck="'+esc(chaveNoticia(x))+'" data-ab="1"></div>'
+(c?'<p class="ui"><a class="btn alt" href="#noticias-'+esc(c)+'">Mais notícias de '+esc(nomeCidade(c))+'</a></p>':'')
+barraCompartilhar(x);
app.innerHTML=h;
app.querySelectorAll("[data-copia]").forEach(function(b){b.onclick=function(){var m=b.parentNode.querySelector("span");try{navigator.clipboard.writeText(b.getAttribute("data-copia")).then(function(){m.textContent=" Link copiado."},function(){m.textContent=" Não deu para copiar."})}catch(e){m.textContent=" Não deu para copiar."}}});
app.querySelectorAll(".enq").forEach(function(e){if(typeof iniciarEnquete==="function")iniciarEnquete(e)})}
function mande(sl){var el=document.getElementById("mande");if(!el)return;var n=zapNum();if(!n){el.innerHTML="";return}
var onde=sl==='brasil'?'o Brasil':sl?nomeCidade(sl):"o Espírito Santo";
el.innerHTML='<div class="mande">'+D+'<div><b>Viu algo na sua cidade?</b><span>Mande uma informação, denúncia ou foto por WhatsApp'+(sl?' sobre '+esc(onde):'')+'. Não publicamos o seu nome sem a sua autorização.</span><a class="btn" target="_blank" rel="noopener" href="https://wa.me/'+n+'?text='+encodeURIComponent("Olá! Tenho uma informação de "+onde+": ")+'">Enviar pelo WhatsApp</a></div></div>'}
function noticias(slug,alvo){
var cont={},ord=NOT.slice().sort(function(a,b){return String(b.d).localeCompare(String(a.d))});
ord.forEach(function(n){var c=cidadeValida(n);if(c)cont[c]=(cont[c]||0)+1});
if(slug&&slug!=="brasil"&&!nomeCidade(slug))slug="";
var h='<h1>Notícias</h1><p class="mut">O Espírito Santo, cidade por cidade. Toque numa cidade do mapa para ver só as notícias dela, ou leia tudo o que acontece no estado.</p>';
var sobre='<details class="aviso" id="nt-sobre"><summary><b>Sobre esta página e o uso de IA</b></summary><p><b>Para que serve.</b> Reunir as principais e mais relevantes notícias para o povo trabalhador. Sempre indicamos a fonte original, com link, para você ler a reportagem completa. E estamos abertos ao diálogo com o público: comente nas notícias ou <a href="#pauta">mande uma pauta</a>.</p>'
+'<p><b>Atenção.</b> O site usa inteligência artificial (IA) para buscar e resumir notícias. Desde 14/12/2026, tudo passa por revisão dos nossos membros, mas estamos sujeitos a erros. Se encontrar algum, avise pelos comentários ou pela pauta, e confira sempre a fonte original creditada.</p></details>';
if(MAPA){
var op='<option value="">Todas as notícias ('+NOT.length+')</option><option value="brasil">Notícias nacionais ('+NOT.filter(function(n){return n.nac}).length+')</option>';
MAPA.cidades.forEach(function(c){op+='<option value="'+c.slug+'">'+esc(c.nome)+(cont[c.slug]?' ('+cont[c.slug]+')':'')+'</option>'});
h+='<div class="mapas"><div id="mapa"></div><button type="button" class="br" id="mapa-br" aria-label="Ver só as notícias nacionais">'+BR_SVG+'<span>Notícias Nacionais</span></button></div><div class="mapa-barra"><label for="cid-sel" class="ui">Cidade</label><select id="cid-sel">'+op+'</select></div>'
+'<div class="legenda ui"><span><i class="sw tem"></i>Tem notícia</span><span><i class="sw sel"></i>Cidade escolhida</span><span class="mut">Dois dedos ou + e − para aproximar</span></div>'}
h+=sobre+'<div id="mande"></div>';
h+='<div id="nt-lista"></div>'+redesLinha("Acompanhe também nas redes:");
app.innerHTML=h;
var lista=document.getElementById("nt-lista"),selEl=document.getElementById("cid-sel"),mapa=null;
function mostra(sl,rolar){
var itens=sl==='brasil'?ord.filter(function(n){return n.nac}):sl?ord.filter(function(n){return cidadeValida(n)===sl}):ord;
var nome=sl==='brasil'?'Notícias nacionais':nomeCidade(sl),t='<div class="nt-cab"><h2>'+(sl?esc(nome):'Todas as notícias')+'</h2><span class="mut">'+itens.length+(itens.length===1?' notícia':' notícias')+'</span>'+(sl?'<button class="btn alt" type="button" id="nt-todo">Ver todas as notícias</button>':'')+'</div>';
if(!NOT.length)t+='<div class="plan">'+D+'<span>Ainda não há notícias publicadas.</span></div>';
else if(!itens.length)t+='<div class="plan">'+D+'<span>Ainda não há notícias de '+esc(nome)+'. Escolha outra cidade ou veja todas.</span></div>';
var lim=12;if(alvo!=null&&alvo!==""){itens.forEach(function(x,ix){if(String(x.i)===String(alvo)&&ix+1>lim)lim=ix+1})}
itens.slice(0,lim).forEach(function(x){t+=cartaoNoticia(x)});
if(itens.length>lim)t+='<p class="ui" style="text-align:center"><button class="btn alt" type="button" id="nt-mais">Mostrar mais notícias ('+(itens.length-lim)+' restantes)</button></p>';
lista.innerHTML=t;
var bm=document.getElementById("nt-mais");if(bm)bm.onclick=function(){var ps=document.createElement("div"),h2="";itens.slice(lim,lim+12).forEach(function(x){h2+=cartaoNoticia(x)});ps.innerHTML=h2;var pai=bm.parentNode;while(ps.firstChild)lista.insertBefore(ps.firstChild,pai);lim+=12;if(itens.length>lim)bm.textContent="Mostrar mais notícias ("+(itens.length-lim)+" restantes)";else pai.remove()};
var b=document.getElementById("nt-todo");if(b)b.onclick=function(){escolhe("",true)};
if(rolar)lista.scrollIntoView({block:"start"})}
function escolhe(sl,moverMapa,rolar){
if(mapa){if(sl&&sl!=="brasil")mapa.selecionar(sl,moverMapa);else mapa.mostrarTudo()}
var bb=document.getElementById("mapa-br");if(bb)bb.classList.toggle("on",sl==="brasil");
if(selEl)selEl.value=sl||"";
try{history.replaceState(null,"",location.pathname+(sl?"#noticias-"+sl:"#noticias"))}catch(e){}
document.title=(sl==="brasil"?"Notícias nacionais":sl?"Notícias de "+nomeCidade(sl):"Notícias")+" | Pinhão-Vermelho";
mostra(sl,rolar);mande(sl)}
if(MAPA){mapa=criarMapa(document.getElementById("mapa"),MAPA,{contagem:cont,aoEscolher:function(sl){escolhe(sl,false)}});
selEl.onchange=function(){escolhe(selEl.value,true)};var bbr=document.getElementById("mapa-br");if(bbr)bbr.onclick=function(){escolhe("brasil",false,true)}}
lista.addEventListener("click",function(e){var b=e.target.closest(".local[data-cid]");if(b){escolhe(b.getAttribute("data-cid"),true);document.getElementById("mapa").scrollIntoView({block:"start"})}});
escolhe(slug,true);
if(alvo!=null&&alvo!==""){var e=document.getElementById("n"+alvo);if(e){e.classList.add("alvo");e.scrollIntoView()}}}

/* ---------- reportagens ---------- */
function metaRep(x){var m=[fdata(x.d)];if(x.cid)m.push(esc(x.cid));if(x.au)m.push("Por "+esc(x.au));return m.join(", ")}
function reportagens(){var h='<h1>Reportagens</h1><p class="mut">Matérias aprofundadas sobre o Espírito Santo: quem decide, quem paga a conta e quem resiste.</p>';
if(!REP.length)h+=embreve("A primeira reportagem está em produção.");
REP.forEach(function(x){h+='<a class="rep" href="#reportagem-'+esc(x.id)+'">'+capaImg(x.c,"capa","")+'<div class="rep-tx">'+(isNovo(x.d,NOVO_DIAS.reportagem)?'<div>'+novo(x.d,true,NOVO_DIAS.reportagem)+'</div>':'')
+'<small>'+metaRep(x)+(x.ex?'<span class="tag">Exemplo</span>':'')+'</small><h3>'+esc(x.t)+'</h3>'+(x.lf?'<p>'+esc(x.lf)+'</p>':'')+'<span class="leia">Ler a reportagem</span></div></a>'});
app.innerHTML=h}
function reportagem(id){var x=RBY[id];if(!x)return reportagens();pararVoz();sairFoco();document.title=x.t+" | Pinhão-Vermelho";
var msg=encodeURIComponent(x.t+" "+shareUrl(id));
var hs=String(x.b||"").split(/\n\s*\n/).map(function(p){return p.trim()}).filter(function(p){return p.indexOf("## ")===0}).map(function(p){return p.slice(3)});
var toc=hs.length>=3?'<details class="sumario ui"><summary>Neste texto</summary><ol>'+hs.map(function(t,k){return '<li><button type="button" data-h="'+k+'">'+esc(t)+'</button></li>'}).join("")+'</ol></details>':'';
var h='<a class="back" href="#reportagens">Reportagens</a>'+(isNovo(x.d,NOVO_DIAS.reportagem)?'<div>'+novo(x.d,true,NOVO_DIAS.reportagem)+'</div>':'')+'<h1>'+esc(x.t)+'</h1>'+(x.lf?'<p class="linha-fina">'+esc(x.lf)+'</p>':'')
+'<p class="meta mut">'+metaRep(x)+(x.ex?'<span class="tag">Exemplo</span>':'')+'</p><div class="ferr ui"><button type="button" id="b-foco">Leitura focada</button><button type="button" id="b-imp">Imprimir ou salvar PDF</button></div>'+capaImg(x.c,"capa",x.t)+toc+'<div class="corpo">'+paras(x.b)+'</div>'
+'<div class="sep">'+D+'</div><p><a class="btn" target="_blank" rel="noopener" href="https://wa.me/?text='+msg+'">Compartilhar no WhatsApp</a><a class="btn alt" href="#reportagens">Outras reportagens</a></p>'+apoioFim()+'<div class="coment" data-ck="reportagem-'+esc(id)+'" data-ab="1"></div><p class="so-print">Pinhão-Vermelho. '+esc(shareUrl(id))+'</p>'+qrImg(id);
app.innerHTML=h;
var ur=lsGet("ult_rep",null),ret=false;try{ret=sessionStorage.getItem("retomar")===id;sessionStorage.removeItem("retomar")}catch(e){}
var f0=ret&&ur&&ur.id===id?ur.f:0;lsSet("ult_rep",{id:id,f:f0});repAtual=id;
if(f0>0.05)setTimeout(function(){window.scrollTo(0,f0*(document.documentElement.scrollHeight-window.innerHeight))},80);
document.getElementById("b-foco").onclick=entrarFoco;document.getElementById("b-imp").onclick=function(){window.print()};
app.querySelectorAll("[data-h]").forEach(function(b){b.onclick=function(){var el=app.querySelectorAll(".corpo h2")[+b.getAttribute("data-h")];if(el)el.scrollIntoView({behavior:"smooth",block:"start"})}})}

function metaBarra(){var m=CFG.meta;if(!m||!m.ativa||!(+m.objetivo>0))return "";var a=+m.arrecadado||0,o=+m.objetivo,p=Math.max(0,Math.min(100,Math.round(a/o*100)));
return '<div class="meta-barra"><p class="ui"><b>'+esc(m.titulo||"Meta do mês")+'</b></p><div class="bar big" role="img" aria-label="'+p+' por cento da meta"><i style="width:'+p+'%"></i></div><p class="ui">R$ '+fmtBR(a)+' de R$ '+fmtBR(o)+' ('+p+'%)'+(m.para?'. '+esc(m.para):'')+'</p></div>'}
function valoresHTML(){var v=(CFG.valores||[]).filter(function(n){return +n>0});if(!v.length)return "";
return '<p class="ui"><b>Quanto contribuir?</b> Qualquer valor ajuda.</p><div class="valores">'+v.map(function(n){return '<button class="btn alt" type="button" data-v="'+(+n)+'">R$ '+(+n)+'</button>'}).join("")+'</div><p id="valor-msg" class="mut ui" role="status"></p>'}
function apoie(){var h='<h1>Apoie o site</h1><p>O Pinhão-Vermelho é um projeto coletivo e colaborativo, sem financiamento público ou privado. Por isso, dependemos da contribuição de quem lê para seguir produzindo e manter o site no ar.</p>'+metaBarra()+'<div class="sep">'+D+'</div><h2>Pix</h2><div class="pix">';
if(CFG.pix){h+='<img class="qr" src="assets/pix-qr.png" alt="QR code do Pix. Aponte a câmera do aplicativo do seu banco." width="220" height="220"><p class="ui" style="text-align:center"><b>Ou use a chave Pix'+(CFG.titular?' ('+esc(CFG.titular)+')':'')+'</b></p><code id="pixk">'+esc(CFG.pix)+'</code><button class="btn" id="cp" type="button">Copiar chave</button><span id="cpm" class="mut" role="status"></span>'+valoresHTML()}
else h+='<p class="mut">A chave Pix ainda não foi cadastrada.</p>';
h+='</div>'+(CFG.apoiase?'<h2>Apoio mensal</h2><p>Prefere contribuir todo mês? Apoie pelo Apoia-se, uma plataforma de financiamento coletivo brasileira, e escolha o valor que cabe no seu bolso.</p><p><a class="btn" target="_blank" rel="noopener" href="'+esc(CFG.apoiase)+'">Apoiar todo mês no Apoia-se</a></p>':'')+'<h2>Outras formas de apoiar</h2><ul class="mk">'+(CFG.apoiase?'':'<li>'+D+'<span>Apoio mensal recorrente (em breve)</span></li>')+'<li>'+D+'<span>Materiais e publicações do movimento (em breve)</span></li><li>'+D+'<span>Compartilhar os textos com colegas de trabalho: não custa nada e ajuda muito</span></li></ul><p><a href="#como-financiamos">Como financiamos o projeto</a></p>';
app.innerHTML=h;
app.querySelectorAll("[data-v]").forEach(function(b){b.onclick=function(){var m=document.getElementById("valor-msg");if(m)m.textContent="No aplicativo do seu banco, escolha Pix, cole a chave acima e digite R$ "+b.getAttribute("data-v")+"."}});
var b=document.getElementById("cp");if(b)b.onclick=function(){var m=document.getElementById("cpm");try{navigator.clipboard.writeText(CFG.pix).then(function(){m.textContent=" Chave copiada."},function(){m.textContent=" Não deu para copiar. Toque na chave para selecionar."})}catch(e){m.textContent=" Não deu para copiar. Toque na chave para selecionar."}}}

/* ---------- loja e janela de apoio ---------- */
var LJ_ICON={"lapis": "<path d=\"M14 50l4-12L44 12l8 8-26 26z\"/><path d=\"M40 16l8 8M18 38l8 8\"/>", "livro": "<path d=\"M32 18C24 12 14 12 8 14v32c6-2 16-2 24 4 8-6 18-6 24-4V14c-6-2-16-2-24 4z\"/><path d=\"M32 18v32\"/>", "capelo": "<path d=\"M32 14l26 12-26 12L6 26z\"/><path d=\"M16 32v12c8 6 24 6 32 0V32M58 26v14\"/>", "lousa": "<path d=\"M8 12h48v30H8z\"/><path d=\"M24 52h16M32 42v10M16 22h20M16 30h12\"/><path d=\"M44 24l2 4 4 .6-3 3 .8 4-3.8-2-3.8 2 .8-4-3-3 4-.6z\"/>"};
function ljIcone(n){return'<span class="cat-ic"><svg viewBox="0 0 64 64" width="56" height="56" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(LJ_ICON[n]||LJ_ICON.livro)+'</svg></span>'}
function ljAcha(partes){var no={filhos:LOJA.categorias||[]},tr=[];for(var i=0;i<partes.length;i++){var f=(no.filhos||[]).filter(function(c){return c.id===partes[i]})[0];if(!f)return null;no=f;tr.push(f)}return{no:no,tr:tr}}
function ljProduto(id){var ach=null;(function v(l,tr){(l||[]).forEach(function(c){(c.produtos||[]).forEach(function(p){if(p.id===id)ach={p:p,tr:tr.concat(c)}});v(c.filhos,tr.concat(c))})})(LOJA.categorias,[]);return ach}
function ljCaminho(tr){return tr.map(function(c,i){return c.id}).join("/")}
function ljMigalhas(tr,fim){var h='<p class="ui migalhas"><a href="#loja">Loja</a>',ac=[];tr.forEach(function(c){ac.push(c.id);h+=' › <a href="#loja/'+esc(ac.join("/"))+'">'+esc(c.titulo)+'</a>'});return h+(fim?' › '+esc(fim):'')+'</p>'}
function ljCaixa(c,base){return'<a class="cat" href="#loja/'+esc(base?base+"/"+c.id:c.id)+'">'+ljIcone(c.icone)+'<b>'+esc(c.titulo)+'</b><span class="ds">'+esc(c.descricao||"")+'</span></a>'}
function loja(path){document.title="Loja | Pinhão-Vermelho";var cs=LOJA.categorias||[];
if(!cs.length){app.innerHTML='<h1>Loja</h1><p>Aqui ficarão os produtos do Pinhão-Vermelho.</p>'+embreve("Os primeiros produtos chegam em breve.");return}
var P=(path||"").split("/").filter(Boolean),h;
if(P[0]==="produto"){var q=ljProduto(P[1]);if(!q){location.hash="#loja";return}var p=q.p;document.title=p.titulo+" | Loja | Pinhão-Vermelho";
h=ljMigalhas(q.tr,p.titulo)+'<img class="prod-foto" src="'+esc(p.imagem)+'" alt="Capa do material: '+esc(p.titulo)+', '+esc(q.tr[q.tr.length-1].titulo)+'" width="720" height="720"><h1>'+esc(p.titulo)+'</h1><p class="lead"><em>'+esc(p.subtitulo)+'</em></p><p class="prod-preco"><b>'+esc(p.preco)+'</b></p><p>'+esc(p.descricao)+'</p><p class="ui mut">'+esc(p.atividades)+' · '+esc(p.formato)+'</p><p class="ui"><a class="btn" href="'+esc(p.link)+'" target="_blank" rel="noopener noreferrer">Comprar na Hotmart</a></p><p class="ui mut">Você será levado à Hotmart, site externo de pagamento. '+esc(LOJA.preco_nota||'O preço e as formas de pagamento aparecem lá.')+'</p>';app.innerHTML=h;return}
var a=P.length?ljAcha(P):{no:{filhos:cs},tr:[]};if(!a){location.hash="#loja";return}
var no=a.no;h=P.length?ljMigalhas(a.tr):"";h+='<h1>'+esc(P.length?no.titulo:"Loja")+'</h1>';
if(!P.length)h+='<p>'+esc(LOJA.intro||"")+'</p>';else if(no.descricao&&!no.professora)h+='<p>'+esc(no.descricao)+'</p>';
if(no.professora){var pr=no.professora;h+='<div class="prof"><img src="'+esc(pr.foto)+'" alt="Foto da '+esc(pr.nome)+'" width="400" height="375"><div><span class="chip">'+esc(pr.rotulo)+'</span><h2>'+esc(pr.nome)+'</h2><p>'+esc(pr.texto)+'</p><ul class="mk">'+(pr.pontos||[]).map(function(t){return'<li>'+D+'<span>'+esc(t)+'</span></li>'}).join("")+'</ul></div></div>'}
if(no.filhos){h+='<div class="cats">'+no.filhos.map(function(c){return ljCaixa(c,ljCaminho(a.tr))}).join("")+(P.length?'':'<div class="cat off">'+ljIcone("livro")+'<span class="novo p em">EM BREVE</span><b>Mais categorias</b><span class="ds">Novos produtos chegam em breve.</span></div>')+'</div>'}
if(no.produtos){h+='<div class="prods">'+no.produtos.map(function(p){return'<article class="prod"><a href="#loja/produto/'+esc(p.id)+'"><img src="'+esc(p.imagem)+'" alt="Capa do material: '+esc(p.titulo)+'" width="720" height="720" loading="lazy"></a><h3>'+esc(p.titulo)+'</h3><p>'+esc(p.breve)+'</p><p class="prod-preco"><b>'+esc(p.preco)+'</b></p><p class="ui prod-bt"><a class="btn alt" href="#loja/produto/'+esc(p.id)+'">Saiba mais</a><a class="btn" href="'+esc(p.link)+'" target="_blank" rel="noopener noreferrer">Compre</a></p></article>'}).join("")+'</div>'}
app.innerHTML=h}
var APOIO_VISTO=false;
function fecharApoio(){var m=document.getElementById("modal-apoio");if(m&&!m.classList.contains("saindo")){m.classList.add("saindo");var lento=!(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches);setTimeout(function(){m.remove()},lento?210:0);document.body.classList.remove("modal-aberto");if(m._foco&&m._foco.focus)try{m._foco.focus()}catch(e){}}}
function janelaApoio(){if(APOIO_VISTO||document.getElementById("modal-apoio"))return;APOIO_VISTO=true;
var m=document.createElement("div");m.id="modal-apoio";m._foco=document.activeElement;
m.innerHTML='<div class="mod-fundo" data-fecha="1"></div><div class="mod-caixa" role="dialog" aria-modal="true" aria-labelledby="mod-t"><button type="button" class="mod-x" data-fecha="1">Fechar ✕</button><h2 id="mod-t">Ajude o Pinhão-Vermelho a continuar</h2><p>Somos um projeto coletivo, sem patrocínio de empresas. Quem sustenta o site é quem lê. Escolha como apoiar:</p>'
+'<div class="mod-item"><b>Apoio por Pix</b>'+(CFG.pix?'<span>Chave: <code>'+esc(CFG.pix)+'</code></span><button type="button" class="btn" id="mod-pix">Copiar chave Pix</button> <span class="mut" id="mod-pm" role="status"></span>':'<span>Em breve.</span>')+' <a href="#apoie" data-fecha="1">Ver QR code e valores</a></div>'
+(CFG.apoiase?'<div class="mod-item"><b>Apoio mensal no Apoia-se</b><span>Contribua todo mês, com o valor que couber no seu bolso.</span><a class="btn" href="'+esc(CFG.apoiase)+'" target="_blank" rel="noopener">Apoiar no Apoia-se</a></div>':'')
+'<div class="mod-item"><b>Loja</b><span>Já temos produtos! Material didático para escolas, professores e famílias, em parceria com a profª Letícia Lima. Cada compra também ajuda o site a continuar.</span><a class="btn" href="#loja" data-fecha="1">Visitar a loja</a></div></div>';
document.body.appendChild(m);document.body.classList.add("modal-aberto");
m.addEventListener("click",function(e){var t=e.target.closest?e.target.closest("[data-fecha]"):null;if(t)fecharApoio()});
m.addEventListener("keydown",function(e){if(e.key==="Escape")fecharApoio();if(e.key==="Tab"){var f=m.querySelectorAll("button,a[href]");if(!f.length)return;var a=f[0],z=f[f.length-1];if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}}});
var bp=document.getElementById("mod-pix");if(bp)bp.onclick=function(){var p=document.getElementById("mod-pm");try{navigator.clipboard.writeText(CFG.pix).then(function(){p.textContent="Chave copiada."},function(){p.textContent="Não deu para copiar."})}catch(e){p.textContent="Não deu para copiar."}};
var x=m.querySelector(".mod-x");if(x)x.focus()}
/* ---------- concursos ---------- */
function dBR(iso){if(!iso)return"";var p=iso.split("-");return p[2]+"/"+p[1]+"/"+p[0]}
function hojeISO(){var d=new Date();return d.getFullYear()+"-"+("0"+(d.getMonth()+1)).slice(-2)+"-"+("0"+d.getDate()).slice(-2)}
function concursos(){document.title="Concursos e seleções abertas no ES | Pinhão-Vermelho";var hj=hojeISO();
var L=CONC.filter(function(c){return !c.inscricao_fim||c.inscricao_fim>=hj});
function dias(c){return c.inscricao_fim?Math.round((new Date(c.inscricao_fim+"T12:00:00")-new Date(hj+"T12:00:00"))/864e5):999}
function aberta(c){return !c.inscricao_inicio||c.inscricao_inicio<=hj}
L.sort(function(a,b){var x=aberta(a)?0:1,y=aberta(b)?0:1;if(x!==y)return x-y;return String(a.inscricao_fim).localeCompare(String(b.inscricao_fim))});
var at=CONC.reduce(function(m,c){return c.atualizado>m?c.atualizado:m},"");
var h='<h1>Concursos e seleções abertas no ES</h1><p>Vagas públicas no Espírito Santo, com prazo, salário e link da fonte. Concurso é caminho de trabalho com estabilidade e direitos, e muita gente perde o prazo por falta de informação.</p>'
+'<div class="aviso"><p><b>Atenção:</b> o site usa inteligência artificial (IA) para reunir estas informações e pode errar. Confira sempre datas, taxas e requisitos no edital oficial antes de se inscrever.</p>'+(at?'<p>Última atualização: '+dBR(at)+'.</p>':'')+'</div>';
if(!L.length)h+='<p class="mut">Nenhuma inscrição aberta ou prevista no momento. Volte em breve.</p>';
var cids=[];L.forEach(function(c){var k=c.cidade||"Todo o estado";if(cids.indexOf(k)<0)cids.push(k)});cids.sort(function(a,b){return a.localeCompare(b,"pt")});
if(cids.length>1)h+='<div class="mapa-barra"><label for="conc-cid" class="ui">Filtrar por cidade</label><select id="conc-cid"><option value="">Todas ('+L.length+')</option>'+cids.map(function(k){return'<option value="'+esc(k)+'">'+esc(k)+' ('+L.filter(function(c){return (c.cidade||"Todo o estado")===k}).length+')</option>'}).join("")+'</select></div>';
L.forEach(function(c){var d=dias(c),sel=aberta(c)?(d===0?"Último dia de inscrição":d<=3?"Encerra em "+d+(d===1?" dia":" dias"):"Inscrições abertas"):"Abre em "+dBR(c.inscricao_inicio);
var per=c.inscricao_inicio&&c.inscricao_fim?dBR(c.inscricao_inicio)+" a "+dBR(c.inscricao_fim):c.inscricao_fim?"Até "+dBR(c.inscricao_fim):"";
h+='<article class="conc" data-cid="'+esc(c.cidade||"Todo o estado")+'"><h2>'+esc(c.orgao)+'</h2><p class="ui"><b>'+esc(sel)+'</b> · '+esc(c.tipo)+(c.cidade?' · '+esc(c.cidade):'')+'</p><ul class="mk">'
+[["Vagas",c.vagas],["Cargos",c.cargos],["Salário",c.salario],["Inscrição",per],["Como se inscrever",c.inscricao_forma],["Taxa",c.taxa],["Banca",c.banca],["Prova",c.prova]].filter(function(x){return x[1]}).map(function(x){return'<li>'+D+'<span><b>'+x[0]+':</b> '+esc(x[1])+'</span></li>'}).join("")+'</ul>'
+'<p class="ui">'+(c.edital?'<a target="_blank" rel="noopener" href="'+esc(c.edital)+'">Edital oficial</a> · ':'')+'<a target="_blank" rel="noopener" href="'+esc(c.fonte)+'">Fonte: '+esc(c.fonte_nome||"link")+'</a></p></article>'});
h+='<p><a href="#pauta">Viu um concurso que não está aqui? Mande para a gente.</a></p>';app.innerHTML=h;
var fs=document.getElementById("conc-cid");if(fs)fs.onchange=function(){var v=fs.value;[].forEach.call(document.querySelectorAll("article.conc"),function(a){a.style.display=(!v||a.getAttribute("data-cid")===v)?"":"none"})}}

/* ---------- rotas ---------- */
function route(){var h=location.hash.slice(1)||window.PV_PAGE||"inicio",s="";if(h!=="inicio")fecharApoio();repAtual=null;tip.style.display="none";pararVoz();sairFoco();document.title="Pinhão-Vermelho";
if(h==="formacao"){formacao();s="formacao"}
else if(h.indexOf("coluna-")===0){col(h.slice(7));s="formacao"}
else if(h.indexOf("texto-")===0){txt(h.slice(6));s="formacao"}
else if(h==="noticias"){noticias("");s="noticias"}
else if(h.indexOf("noticias-")===0){noticias(h.slice(9));s="noticias"}
else if(h.indexOf("noticia/")===0){noticiaPagina(h.slice(8));s="noticias"}
else if(h.indexOf("noticia-")===0){noticias("",h.slice(8));s="noticias"}
else if(h==="reportagens"){reportagens();s="reportagens"}
else if(h.indexOf("reportagem-")===0){reportagem(h.slice(11));s="reportagens"}
else if(h==="concursos"){concursos();s="concursos"}
else if(h==="loja"||h.indexOf("loja/")===0){loja(h.slice(5));s="loja"}
else if(h==="apoie"){apoie();s="apoie"}
else if(h==="busca"){paginaBusca();s="busca"}
else if(h==="comece"){comece();s="formacao"}
else if(h==="privacidade"||h==="termos"){pagina(h)}
else if(h.indexOf("cancelar-newsletter-")===0&&typeof paginaCancelaNews==="function"){paginaCancelaNews(h.slice(20));s=""}
else if(typeof CONTA_ROTAS!=="undefined"&&CONTA_ROTAS.indexOf(h)>-1){contaRota(h);s=(h==="avisos"||h==="pauta"||h==="sair-da-lista")?"":"conta"}
else if(h==="quem-somos"||h==="como-financiamos"){pagina(h)}
else{home();janelaApoio()}
if(h!=="inicio"&&document.title==="Pinhão-Vermelho"&&s){var na=document.querySelector('#nav a[data-s="'+s+'"]');var nt=na&&(na.getAttribute("aria-label")||na.textContent.trim());if(nt)document.title=nt+" | Pinhão-Vermelho"}
document.querySelectorAll("#nav a").forEach(function(a){if(a.getAttribute("data-s")===s)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current")});
app.classList.remove("entra");void app.offsetWidth;app.classList.add("entra");if(!(h.indexOf("noticia-")===0))window.scrollTo(0,0);if(typeof contaVisita==="function")contaVisita(h)}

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
carregar().then(function(){var rr=document.getElementById("rodape-redes");if(rr)rr.innerHTML=redesLinha("Siga nas redes:");contaIniciar();route()},function(){app.innerHTML='<h1>Não foi possível carregar o conteúdo</h1><p>Abra o site pelo endereço publicado. Abrir o arquivo index.html direto do computador não funciona.</p>'});
/* boneco do Marx (mascote): carregado aqui para valer em todas as páginas */
(function(){var m=document.createElement("script");m.src="mascote.js";document.body.appendChild(m)})();

/* Pinhão-Vermelho: contas, progresso sincronizado, conteúdo trancado e painel da equipe.
   Fala com o Supabase direto pela API REST (sem biblioteca externa).
   Só usa a chave pública; quem protege os dados são as regras (RLS) do banco. */
var SESS=lsGet("sessao",null),PERFIL=null,TRANC={},AVISO_CONTA="";

function sbCfg(){var s=CFG&&CFG.supabase;return s&&/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(s.url||"")&&s.chave?s:null}
function agora(){return Math.floor(Date.now()/1e3)}
function jwtDados(t){try{var p=String(t).split(".")[1].replace(/-/g,"+").replace(/_/g,"/");while(p.length%4)p+="=";return JSON.parse(decodeURIComponent(escape(atob(p))))}catch(e){return {}}}
function eu(){return SESS?jwtDados(SESS.access_token):{}}
function guardaSessao(j){
if(!j||!j.access_token){SESS=null;PERFIL=null;TRANC={};try{localStorage.removeItem("sessao")}catch(e){}return}
SESS={access_token:j.access_token,refresh_token:j.refresh_token,expires_at:j.expires_at||agora()+(+j.expires_in||3600)};lsSet("sessao",SESS)}

/* Volta do link do e-mail (confirmação ou recuperar senha): o Supabase manda os dados no endereço depois do # */
(function(){var h=location.hash.slice(1);if(h.indexOf("access_token=")<0&&h.indexOf("error_description=")<0)return;
var p=new URLSearchParams(h),destino="#conta";
if(p.get("access_token")){guardaSessao({access_token:p.get("access_token"),refresh_token:p.get("refresh_token"),expires_in:p.get("expires_in"),expires_at:+p.get("expires_at")||0});
if(p.get("type")==="recovery")destino="#nova-senha";else AVISO_CONTA="E-mail confirmado. Bem-vindo(a)!"}
else{AVISO_CONTA="O link não funcionou ou já venceu. Entre com e-mail e senha ou peça um novo.";destino="#entrar"}
try{history.replaceState(null,"",location.pathname+location.search+destino)}catch(e){location.hash=destino}})();

function renovar(){var c=sbCfg();if(!SESS||!c)return Promise.resolve(null);
return fetch(c.url+"/auth/v1/token?grant_type=refresh_token",{method:"POST",headers:{apikey:c.chave,"Content-Type":"application/json"},body:JSON.stringify({refresh_token:SESS.refresh_token})})
.then(function(r){return r.json().then(function(j){if(!r.ok||!j.access_token){guardaSessao(null);return null}guardaSessao(j);return SESS.access_token})},function(){return SESS?SESS.access_token:null})}
function tokenAtual(){if(!SESS)return Promise.resolve(null);return SESS.expires_at-agora()>60?Promise.resolve(SESS.access_token):renovar()}

/* CAPTCHA (Cloudflare Turnstile): só aparece se config.json tiver "turnstile_chave". O Supabase confere o token no servidor. */
var TS={id:null,tok:""};
function tsAtivo(){return !!(CFG&&CFG.turnstile_chave)}
function tsMonta(idCaixa){TS.tok="";TS.id=null;if(!tsAtivo())return;var cx=document.getElementById(idCaixa);if(!cx)return;
function rende(){if(!window.turnstile||!document.getElementById(idCaixa))return;TS.id=window.turnstile.render("#"+idCaixa,{sitekey:CFG.turnstile_chave,language:"pt-br",callback:function(t){TS.tok=t},"expired-callback":function(){TS.tok=""},"error-callback":function(){TS.tok=""}})}
if(window.turnstile){rende();return}
if(!document.getElementById("ts-js")){var sc=document.createElement("script");sc.id="ts-js";sc.src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";sc.async=true;document.head.appendChild(sc)}
var n=0,iv=setInterval(function(){n++;if(window.turnstile){clearInterval(iv);rende()}else if(n>100)clearInterval(iv)},100)}
function tsCaixa(id){return tsAtivo()?'<div id="'+id+'" class="ts-caixa"></div>':''}
function tsBody(b){if(tsAtivo())b.gotrue_meta_security={captcha_token:TS.tok};return b}
function tsFalta(m){if(tsAtivo()&&!TS.tok){m.textContent="Marque a caixa \u201cn\u00e3o sou um rob\u00f4\u201d antes de continuar.";return true}return false}
function tsReset(){TS.tok="";try{if(window.turnstile&&TS.id!==null)window.turnstile.reset(TS.id)}catch(x){}}
function sb(path,o,anonimo){o=o||{};var c=sbCfg();if(!c)return Promise.reject(new Error("As contas ainda não estão disponíveis."));
return (anonimo?Promise.resolve(null):tokenAtual()).then(function(tk){
var h={apikey:c.chave,"Content-Type":"application/json"};if(tk)h.Authorization="Bearer "+tk;if(o.prefer)h.Prefer=o.prefer;
return fetch(c.url+path,{method:o.method||"GET",headers:h,body:o.body==null?undefined:JSON.stringify(o.body)}).then(function(r){
return r.text().then(function(t){var j=null;try{j=t?JSON.parse(t):null}catch(e){}
if(!r.ok){var e=new Error(msgErro(j,r.status));e.codigo=(j&&(j.error_code||j.code))||"";e.status=r.status;throw e}
return j})},function(){throw new Error("Sem conexão. Tente de novo.")})})}
function msgErro(j,st){var m=j&&(j.msg||j.message||j.error_description||j.error)||"";var k=j&&(j.error_code||"");
if(k==="invalid_credentials"||/invalid login/i.test(m))return "E-mail ou senha incorretos.";
if(k==="email_not_confirmed"||/not confirmed/i.test(m))return "Confirme seu e-mail antes de entrar. Procure a mensagem na caixa de entrada e no spam.";
if(k==="weak_password"||/at least \d+ char/i.test(m))return "Senha fraca. Use pelo menos 8 caracteres.";
if(k==="over_email_send_rate_limit"||st===429)return "Muitas tentativas. Espere alguns minutos e tente de novo.";
if(k==="user_already_exists")return "Este e-mail já tem conta. Use Entrar.";
if(k==="signup_disabled")return "Novos cadastros estão desativados no momento.";
if(/Código de convite/.test(m))return m;
return m||("Erro "+st)}

/* ---------- perfil e sincronização ---------- */
function acesso(){return !!(PERFIL&&(PERFIL.liberado||PERFIL.papel==="colaborador"||PERFIL.papel==="admin"))}
function ehEquipe(){return !!(PERFIL&&(PERFIL.papel==="colaborador"||PERFIL.papel==="admin"))}
function ehAdmin(){return !!(PERFIL&&PERFIL.papel==="admin")}
function carregarPerfil(){if(!SESS)return Promise.resolve(null);
return sb("/rest/v1/perfis?select=papel,liberado,aceita_avisos,apelido,cidade,newsletter&id=eq."+encodeURIComponent(eu().sub||"")).then(function(r){PERFIL=r&&r[0]?r[0]:{papel:"leitor",liberado:false,aceita_avisos:false};return PERFIL},function(e){if(e.status===401){guardaSessao(null)}PERFIL=null;throw e})}
function sincronizar(){if(!SESS)return Promise.resolve();contaDia();
return sb("/rest/v1/progresso?select=item,lido").then(function(rows){
var srv={},nv=[],enviar=[];(rows||[]).forEach(function(r){if(r.item.indexOf("texto:")===0)srv[r.item.slice(6)]=r.lido});
Object.keys(srv).forEach(function(k){if(srv[k]&&TBY[k]&&nv.indexOf(k)<0)nv.push(k)});
lidos.forEach(function(k){if(!(k in srv)){if(nv.indexOf(k)<0)nv.push(k);enviar.push(k)}});
var mudou=nv.length!==lidos.length||nv.some(function(k){return lidos.indexOf(k)<0});
lidos.length=0;nv.forEach(function(k){lidos.push(k)});lsSet("lidos2",lidos);
var p=enviar.length?sb("/rest/v1/progresso",{method:"POST",prefer:"resolution=merge-duplicates,return=minimal",body:enviar.map(function(k){return{user_id:eu().sub,item:"texto:"+k,lido:true}})}):Promise.resolve();
return p.then(function(){var h=location.hash.slice(1);if(mudou&&(h===""||h==="inicio"||h==="formacao"||h.indexOf("coluna-")===0))route()})}).catch(function(){})}
function contaLido(id,lido){if(!SESS)return;sb("/rest/v1/progresso",{method:"POST",prefer:"resolution=merge-duplicates,return=minimal",body:[{user_id:eu().sub,item:"texto:"+id,lido:!!lido,atualizado_em:new Date().toISOString()}]}).catch(function(){})}

function atualizaNav(){var a=document.getElementById("nav-conta");if(!a)return;
if(!sbCfg()){a.hidden=true;return}a.hidden=false;a.setAttribute("aria-label",SESS?"Minha conta":"Entrar na conta");a.title=SESS?"Minha conta":"Entrar";a.setAttribute("href",SESS?"#conta":"#entrar")}
function contaIniciar(){atualizaNav();
if(SESS)carregarPerfil().then(function(){return sincronizar()}).then(function(){var h=location.hash.slice(1);if(h==="conta"||h==="equipe")route();else{app.querySelectorAll(".coment[data-ok]").forEach(function(e){e.removeAttribute("data-ok")});comentariosVarrer()}}).catch(function(){})}

/* ---------- conteúdo trancado ---------- */
function gateHTML(cab,corpo){return cab+'<div class="gate">'+corpo+'</div>'}
function contaTrancado(id,cab){
if(!sbCfg()){app.innerHTML=gateHTML(cab,'<p class="ui"><b>Este conteúdo é para quem tem conta.</b></p><p>O login ainda está em preparação.</p>');return}
if(!SESS){sessionStorage.setItem("voltar","#texto-"+id);app.innerHTML=gateHTML(cab,'<p class="ui"><b>Este conteúdo é para quem tem acesso liberado.</b></p><p>Entre na sua conta. Se ainda não tem, crie uma e use o código de convite que recebeu.</p><a class="btn" href="#entrar">Entrar ou criar conta</a>');return}
if(!PERFIL){app.innerHTML=cab+'<p class="mut ui" role="status">Verificando o seu acesso…</p>';
carregarPerfil().then(function(){txt(id)},function(e){app.innerHTML=cab+'<p class="ui">Não deu para verificar o acesso agora. '+esc(e.message)+'</p><p><button class="btn" type="button" id="t-de-novo">Tentar de novo</button></p>';var b=document.getElementById("t-de-novo");if(b)b.onclick=function(){txt(id)}});return}
if(acesso()){
if(TRANC[id])return txt(id,TRANC[id]);
app.innerHTML=cab+'<p class="mut ui" role="status">Abrindo o texto…</p>';
sb("/rest/v1/conteudo_trancado?select=corpo&id=eq."+encodeURIComponent(id)).then(function(r){
if(r&&r[0]&&r[0].corpo){TRANC[id]=r[0].corpo;txt(id,TRANC[id])}
else app.innerHTML=cab+'<p class="ui">O texto completo ainda não foi publicado para leitores com acesso. Volte em breve.</p>'},function(e){app.innerHTML=cab+'<p class="ui">Não foi possível abrir o texto. '+esc(e.message)+'</p>'});return}
app.innerHTML=gateHTML(cab,'<p class="ui"><b>Sua conta ainda não tem acesso a este conteúdo.</b></p><p>Se você recebeu um código de convite da equipe, digite abaixo.</p>'+formCodigo("t"));
ligaCodigo("t",function(){txt(id)})}

function formCodigo(p){return '<form id="'+p+'-cod" class="form" novalidate><label class="ui" for="'+p+'-c">Código de convite</label><input id="'+p+'-c" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="40"><button class="btn" type="submit">Usar código</button><p id="'+p+'-m" class="ui" role="status"></p></form>'}
function ligaCodigo(p,depois){var f=document.getElementById(p+"-cod");if(!f)return;f.onsubmit=function(e){e.preventDefault();var v=document.getElementById(p+"-c").value.trim(),m=document.getElementById(p+"-m"),b=f.querySelector("button");
if(!v){m.textContent="Digite o código.";return}b.disabled=true;m.textContent="Verificando…";
sb("/rest/v1/rpc/usar_convite",{method:"POST",body:{p_codigo:v}}).then(function(){return renovar()}).then(function(){return carregarPerfil()}).then(function(){depois()},function(er){b.disabled=false;m.textContent=er.message})}}

/* ---------- telas ---------- */
function ckVer(id){return '<label class="ui chk"><input type="checkbox" id="'+id+'"> Mostrar senha</label>'}
function verSenha(idCheck,ids){var c=document.getElementById(idCheck);if(!c)return;c.onchange=function(){ids.forEach(function(i){var e=document.getElementById(i);if(e)e.type=c.checked?"text":"password"})}}
function campo(id,rot,tipo,extra){return '<label class="ui" for="'+id+'">'+rot+'</label><input id="'+id+'" type="'+tipo+'" '+(extra||"")+'>'}
function paginaEntrar(modo){
if(!sbCfg()){app.innerHTML='<h1>Conta</h1><p>As contas ainda não estão disponíveis.</p>';return}
if(SESS){location.hash="#conta";return}
modo=modo==="criar"?"criar":"entrar";document.title=(modo==="criar"?"Criar conta":"Entrar")+" | Pinhão-Vermelho";
var h='<h1>'+(modo==="criar"?"Criar conta":"Entrar")+'</h1>';
if(AVISO_CONTA){h+='<p class="aviso ui" role="status">'+esc(AVISO_CONTA)+'</p>';AVISO_CONTA=""}
h+='<p class="mut">'+(modo==="criar"?'Com uma conta, o seu progresso de leitura acompanha você em qualquer aparelho. Os textos trancados só abrem para quem recebeu um código de convite da equipe.':'Entre para ver o seu progresso em qualquer aparelho e ler os textos liberados para você.')+'</p>';
h+='<form id="f-conta" class="form" novalidate>'+campo("c-email","E-mail","email",'autocomplete="email" inputmode="email" required')
+campo("c-senha","Senha"+(modo==="criar"?" (mínimo de 8 caracteres)":""),"password",'autocomplete="'+(modo==="criar"?"new-password":"current-password")+'" minlength="8" required');
if(modo==="criar")h+=campo("c-senha2","Repita a senha","password",'autocomplete="new-password" minlength="8" required');h+=ckVer("c-ver");
if(modo==="criar")h+=campo("c-cod","Código de convite (opcional)","text",'autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="40"')+'<p class="mut ui peq">Sem código, a conta é criada normalmente e você pode usar um código depois, na tela Conta.</p>';
h+=tsCaixa("ts-c")+'<button class="btn" type="submit" id="c-ok">'+(modo==="criar"?"Criar conta":"Entrar")+'</button><p id="c-msg" class="ui" role="status"></p></form>';
if(modo==="entrar")h+='<p class="ui"><a href="#esqueci">Esqueci minha senha</a></p><p class="ui">Ainda não tem conta? <a href="#criar-conta">Criar conta</a></p>';
else h+='<p class="ui">Já tem conta? <a href="#entrar">Entrar</a></p><p class="mut ui peq">Ao criar a conta, você concorda com os <a href="#termos">Termos de uso</a> e a <a href="#privacidade">Política de privacidade</a>. Guardamos o seu e-mail para o login e o progresso, e você escolhe depois se quer receber avisos. Não vendemos os seus dados.</p>';
app.innerHTML=h;tsMonta("ts-c");verSenha("c-ver",["c-senha","c-senha2"]);
document.getElementById("f-conta").onsubmit=function(e){e.preventDefault();var em=document.getElementById("c-email").value.trim(),se=document.getElementById("c-senha").value,m=document.getElementById("c-msg"),b=document.getElementById("c-ok");
if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)){m.textContent="Digite um e-mail válido.";return}
if(se.length<8){m.textContent="A senha precisa ter pelo menos 8 caracteres.";return}
if(modo==="criar"&&document.getElementById("c-senha2").value!==se){m.textContent="As duas senhas não são iguais.";return}
if(tsFalta(m))return;b.disabled=true;m.textContent=modo==="criar"?"Criando a conta…":"Entrando…";
if(modo==="criar"){var cod=document.getElementById("c-cod").value.trim();
sb("/auth/v1/signup?redirect_to="+encodeURIComponent(CFG.url_base||location.origin+"/"),{method:"POST",body:tsBody({email:em,password:se,data:cod?{convite:cod}:{}})},true).then(function(){
app.innerHTML='<h1>Quase lá</h1><p>Enviamos uma mensagem para <b>'+esc(em)+'</b>. Abra o e-mail e clique no link para confirmar a conta. Se não achar, olhe o spam.</p>'+(cod?'<p class="mut">O código de convite que você digitou será aplicado à conta. Se ele for inválido ou já tiver sido usado, você poderá digitar outro depois, na tela Conta.</p>':'')+'<p><a class="btn" href="#entrar">Ir para Entrar</a></p>'},function(er){b.disabled=false;tsReset();m.textContent=er.message})}
else sb("/auth/v1/token?grant_type=password",{method:"POST",body:tsBody({email:em,password:se})},true).then(function(j){guardaSessao(j);atualizaNav();return carregarPerfil().then(sincronizar)}).then(function(){var v=sessionStorage.getItem("voltar");sessionStorage.removeItem("voltar");location.hash=v||"#conta"},function(er){b.disabled=false;tsReset();m.textContent=er.message})};
document.getElementById("c-email").focus()}

function paginaEsqueci(){if(!sbCfg()||SESS){location.hash="#conta";return}
app.innerHTML='<h1>Esqueci minha senha</h1><p class="mut">Digite o e-mail da conta. Enviaremos um link para você escolher uma senha nova.</p><form id="f-esq" class="form" novalidate>'+campo("e-email","E-mail","email",'autocomplete="email" inputmode="email" required')+''+tsCaixa("ts-e")+'<button class="btn" type="submit" id="e-ok">Enviar link</button><p id="e-msg" class="ui" role="status"></p></form><p class="ui"><a href="#entrar">Voltar</a></p>';tsMonta("ts-e");
document.getElementById("f-esq").onsubmit=function(e){e.preventDefault();var em=document.getElementById("e-email").value.trim(),m=document.getElementById("e-msg"),b=document.getElementById("e-ok");
if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)){m.textContent="Digite um e-mail válido.";return}if(tsFalta(m))return;b.disabled=true;m.textContent="Enviando…";
sb("/auth/v1/recover?redirect_to="+encodeURIComponent(CFG.url_base||location.origin+"/"),{method:"POST",body:tsBody({email:em})},true).then(function(){m.textContent="Se este e-mail tem conta, o link está a caminho. Olhe também o spam.";tsReset()},function(er){b.disabled=false;tsReset();m.textContent=er.message})};
document.getElementById("e-email").focus()}

function paginaNovaSenha(){if(!SESS){location.hash="#entrar";return}
app.innerHTML='<h1>Nova senha</h1><form id="f-ns" class="form" novalidate>'+campo("n-senha","Nova senha (mínimo de 8 caracteres)","password",'autocomplete="new-password" minlength="8" required')+campo("n-senha2","Repita a nova senha","password",'autocomplete="new-password" minlength="8" required')+ckVer("n-ver")+'<button class="btn" type="submit" id="n-ok">Salvar senha</button><p id="n-msg" class="ui" role="status"></p></form>';
document.getElementById("f-ns").onsubmit=function(e){e.preventDefault();var s=document.getElementById("n-senha").value,m=document.getElementById("n-msg"),b=document.getElementById("n-ok");
if(s.length<8){m.textContent="A senha precisa ter pelo menos 8 caracteres.";return}
if(document.getElementById("n-senha2").value!==s){m.textContent="As duas senhas não são iguais.";return}b.disabled=true;m.textContent="Salvando…";
sb("/auth/v1/user",{method:"PUT",body:{password:s}}).then(function(){AVISO_CONTA="Senha alterada.";location.hash="#conta"},function(er){b.disabled=false;m.textContent=er.message})};
verSenha("n-ver",["n-senha","n-senha2"]);document.getElementById("n-senha").focus()}

var PAPEIS={leitor:"Leitor",colaborador:"Colaborador",admin:"Administrador"};
function paginaConta(){if(!sbCfg()){app.innerHTML='<h1>Conta</h1><p>As contas ainda não estão disponíveis.</p>';return}
if(!SESS){location.hash="#entrar";return}document.title="Conta | Pinhão-Vermelho";
if(!PERFIL){app.innerHTML='<h1>Conta</h1><p class="mut ui" role="status">Carregando…</p>';carregarPerfil().then(paginaConta,function(e){if(!SESS){location.hash="#entrar";return}app.innerHTML='<h1>Conta</h1><p class="ui">Não foi possível carregar agora. '+esc(e.message)+'</p>'});return}
var d=eu(),h='<h1>Conta</h1>';
if(AVISO_CONTA){h+='<p class="aviso ui" role="status">'+esc(AVISO_CONTA)+'</p>';AVISO_CONTA=""}
h+='<div class="box"><p class="ui"><b>'+esc(d.email||"")+'</b></p><p class="ui mut">Papel: '+esc(PAPEIS[PERFIL.papel]||PERFIL.papel)+'</p><p class="ui">Textos trancados: <b>'+(acesso()?"liberados para você":"ainda não liberados")+'</b></p></div>';
if(!acesso()){var pend=d.user_metadata&&d.user_metadata.convite;
h+='<h2>Tenho um código de convite</h2>'+(pend?'<p class="aviso ui">O código digitado no cadastro não valeu (inválido, vencido ou já usado). Digite outro abaixo.</p>':'<p class="mut">Se a equipe te passou um código, digite aqui para liberar os textos trancados.</p>')+formCodigo("k")}
h+='<h2>Avisos por e-mail</h2><p><label class="ui chk"><input type="checkbox" id="k-avisos"'+(PERFIL.aceita_avisos?' checked':'')+'> Quero receber avisos do Pinhão-Vermelho por e-mail (novos textos, convites, campanhas). Posso desligar quando quiser.</label></p><p id="k-am" class="ui mut" role="status"></p>';
if(ehEquipe())h+='<h2>Equipe</h2><p><a class="btn" href="#equipe">Painel da equipe</a><a class="btn alt" href="#numeros">Números do site</a></p>';
h+='<h2>Newsletter semanal</h2><p class="mut">A newsletter é um e-mail que enviamos uma vez por semana, aos sábados, com um resumo do que importa: as notícias da sua cidade (quando houver), as principais notícias do estado e do Brasil, os concursos abertos com mais vagas e as formas de apoiar o site. Escolha sua cidade e ligue a opção. Você pode desligar quando quiser aqui ou pelo link no fim de cada e-mail.</p><form id="k-fnl" class="form" novalidate><label class="ui" for="k-cid">Minha cidade no Espírito Santo</label><select id="k-cid"><option value="">Escolha sua cidade</option>'+((MAPA&&MAPA.cidades)||[]).map(function(c){return'<option value="'+esc(c.nome)+'"'+(PERFIL.cidade===c.nome?' selected':'')+'>'+esc(c.nome)+'</option>'}).join("")+'</select><p><label class="ui chk"><input type="checkbox" id="k-nl"'+(PERFIL.newsletter?' checked':'')+'> Quero receber a newsletter semanal no e-mail da minha conta ('+esc(d.email||"")+').</label></p><button class="btn" type="submit">Salvar</button><p id="k-nlm" class="ui" role="status"></p></form>';
h+='<h2>Senha e saída</h2><p><a class="btn alt" href="#nova-senha">Trocar senha</a><button class="btn alt" type="button" id="k-sair">Sair</button></p>';
h+='<h2>Excluir minha conta</h2><p class="mut">Se você excluir a conta, apagamos para sempre o seu acesso, o seu progresso de leitura, os seus votos e os seus comentários (e as respostas a eles). Isso não pode ser desfeito.</p><p><button class="btn perigo" type="button" id="k-exc">Excluir minha conta</button></p><div id="k-exc-c" hidden><p class="aviso ui"><b>Tem certeza?</b> Para confirmar, digite <b>EXCLUIR</b> abaixo.</p><input id="k-exc-t" type="text" autocomplete="off" aria-label="Digite EXCLUIR para confirmar"><p><button class="btn perigo" type="button" id="k-exc-ok" disabled>Excluir para sempre</button><button class="btn alt" type="button" id="k-exc-no">Cancelar</button></p><p id="k-exc-m" class="ui" role="status"></p></div>';
h=h.replace('<h2>Avisos por e-mail</h2>','<div id="k-ritmo"></div><h2>Nome nos comentários</h2><p class="mut">É o nome que aparece ao lado dos seus comentários. Não use o e-mail.</p><form id="k-fap" class="form" novalidate><label class="ui" for="k-ap">Nome ou apelido</label><input id="k-ap" type="text" maxlength="30" autocomplete="nickname" value="'+esc(PERFIL.apelido||"")+'" placeholder="Leitor"><button class="btn" type="submit">Salvar nome</button><p id="k-apm" class="ui" role="status"></p></form><h2>Avisos por e-mail</h2>');
app.innerHTML=h;ritmoConta();
document.getElementById("k-fap").onsubmit=function(e){e.preventDefault();var v=document.getElementById("k-ap").value.trim(),m=document.getElementById("k-apm");m.textContent="Salvando…";sb("/rest/v1/rpc/definir_apelido",{method:"POST",body:{p_apelido:v}}).then(function(){PERFIL.apelido=v||null;m.textContent=v?"Pronto. Você aparece como "+v+".":"Pronto. Você aparece como Leitor."},function(er){m.textContent=er.message})};
ligaCodigo("k",function(){AVISO_CONTA="Código aceito. Seus textos trancados foram liberados.";paginaConta()});
document.getElementById("k-avisos").onchange=function(){var v=this.checked,m=document.getElementById("k-am");m.textContent="Salvando…";sb("/rest/v1/rpc/definir_meus_avisos",{method:"POST",body:{p_aceita:v}}).then(function(){PERFIL.aceita_avisos=v;m.textContent=v?"Pronto. Você vai receber os avisos.":"Pronto. Você não vai receber avisos."},function(e){m.textContent=e.message})};
document.getElementById("k-fnl").onsubmit=function(e){e.preventDefault();var cid=document.getElementById("k-cid").value,on=document.getElementById("k-nl").checked,m=document.getElementById("k-nlm");
if(on&&!cid){m.textContent="Escolha a sua cidade para receber a newsletter.";return}m.textContent="Salvando…";
sb("/rest/v1/rpc/definir_minha_newsletter",{method:"POST",body:{p_cidade:cid||null,p_ativa:on}}).then(function(){PERFIL.cidade=cid||null;PERFIL.newsletter=on;sb("/functions/v1/sincronizar-brevo",{method:"POST",body:{}}).catch(function(){});m.textContent=on?"Pronto. Você vai receber a newsletter aos sábados, com as notícias de "+cid+".":"Pronto. Você não vai receber a newsletter."},function(er){m.textContent=er.message})};
var xb=document.getElementById("k-exc"),xc=document.getElementById("k-exc-c"),xt=document.getElementById("k-exc-t"),xo=document.getElementById("k-exc-ok");
xb.onclick=function(){xc.hidden=false;xb.hidden=true;xt.focus()};
document.getElementById("k-exc-no").onclick=function(){xc.hidden=true;xb.hidden=false;xt.value="";xo.disabled=true};
xt.oninput=function(){xo.disabled=xt.value.trim().toUpperCase()!=="EXCLUIR"};
xo.onclick=function(){var m=document.getElementById("k-exc-m");xo.disabled=true;m.textContent="Excluindo…";sb("/functions/v1/sincronizar-brevo",{method:"POST",body:{remover:true}}).catch(function(){}).then(function(){return sb("/rest/v1/rpc/excluir_minha_conta",{method:"POST",body:{}})}).then(function(){guardaSessao(null);atualizaNav();PERFIL=null;app.innerHTML='<h1>Conta excluída</h1><p>Sua conta e os seus dados foram apagados. Obrigado por ter feito parte do Pinhão-Vermelho.</p><p><a class="btn" href="#inicio">Voltar ao início</a></p>'},function(er){xo.disabled=false;m.textContent=/unico administrador/.test(er.message||"")?"Você é o único administrador. Passe o papel de administrador para outra pessoa antes de excluir a conta.":(er.message||"Não foi possível excluir agora.")})};
document.getElementById("k-sair").onclick=function(){sb("/auth/v1/logout",{method:"POST"}).catch(function(){}).then(function(){guardaSessao(null);atualizaNav();location.hash="#entrar"})}}

/* ---------- painel da equipe ---------- */
function dataCurta(s){var d=new Date(s);return isNaN(d)?"":d.toLocaleDateString("pt-BR")}
function statusConvite(c){if(c.usado_em)return "usado em "+dataCurta(c.usado_em);if(c.expira_em&&new Date(c.expira_em)<new Date())return "vencido";return "disponível"}
function paginaEquipe(){if(!sbCfg()||!SESS){location.hash="#entrar";return}document.title="Equipe | Pinhão-Vermelho";
if(!PERFIL){app.innerHTML='<h1>Equipe</h1><p class="mut ui" role="status">Carregando…</p>';carregarPerfil().then(paginaEquipe,function(e){app.innerHTML='<h1>Equipe</h1><p class="ui">'+esc(e.message)+'</p>'});return}
if(!ehEquipe()){app.innerHTML='<h1>Equipe</h1><p>Esta área é só para a equipe.</p>';return}
var h='<a class="back" href="#conta">Conta</a><h1>Painel da equipe</h1><p><a class="btn" href="#numeros">Números do site</a></p><h2>Gerar código de convite</h2><p class="mut">Cada código vale para uma pessoa só. Quem usar ganha acesso aos textos trancados.</p><form id="f-conv" class="form" novalidate>'
+campo("v-quem","Para quem é (só uma anotação sua)","text",'maxlength="120"')
+'<label class="ui" for="v-dias">Validade</label><select id="v-dias"><option value="">Sem validade</option><option value="7">7 dias</option><option value="30" selected>30 dias</option><option value="90">90 dias</option></select>'
+(ehAdmin()?'<label class="ui" for="v-papel">Papel que o código concede</label><select id="v-papel"><option value="leitor">Leitor (acesso aos textos trancados)</option><option value="colaborador">Colaborador (também gera convites)</option><option value="admin">Administrador</option></select>':'')
+'<button class="btn" type="submit" id="v-ok">Gerar código</button><p id="v-msg" class="ui" role="status"></p></form><div id="v-res"></div>'
+'<h2>Convites recentes</h2><div id="lista-conv" class="ui mut">Carregando…</div><h2>Pautas recebidas</h2><div id="lista-pautas" class="ui mut">Carregando…</div><h2>Comentários e sugestões</h2><div id="lista-coment" class="ui mut">Carregando…</div><h2>Lista de avisos</h2><div id="lista-avisos" class="ui mut">Carregando…</div>';
if(ehAdmin())h+='<h2>Contas</h2><div id="lista-contas" class="ui mut">Carregando…</div>';
app.innerHTML=h;
document.getElementById("f-conv").onsubmit=function(e){e.preventDefault();var m=document.getElementById("v-msg"),b=document.getElementById("v-ok"),d=document.getElementById("v-dias").value,pp=document.getElementById("v-papel");
b.disabled=true;m.textContent="Gerando…";
sb("/rest/v1/rpc/criar_convite",{method:"POST",body:{p_para_quem:document.getElementById("v-quem").value.trim()||null,p_validade_dias:d?+d:null,p_papel:pp?pp.value:"leitor"}}).then(function(cod){b.disabled=false;m.textContent="";
document.getElementById("v-res").innerHTML='<div class="box"><p class="ui">Código gerado:</p><p class="codigo">'+esc(cod)+'</p><p><button class="btn" type="button" id="v-cop">Copiar</button><span id="v-cm" class="mut ui"></span></p></div>';
document.getElementById("v-cop").onclick=function(){copiar(cod,"v-cm","Copiado.")};document.getElementById("v-quem").value="";listaConvites()},function(er){b.disabled=false;m.textContent=er.message})};
listaConvites();listaPautas();listaComentarios();listaAvisos();if(ehAdmin())listaContas()}
function listaConvites(){var el=document.getElementById("lista-conv");if(!el)return;
sb("/rest/v1/convites?select=codigo,para_quem,papel_concedido,criado_em,expira_em,usado_em&order=criado_em.desc&limit=30").then(function(r){
if(!r||!r.length){el.textContent="Nenhum convite ainda.";return}
el.className="ui";el.innerHTML=r.map(function(c){return '<div class="lin"><b class="cd">'+esc(c.codigo)+'</b><span>'+esc(c.para_quem||"(sem anotação)")+' · '+esc(PAPEIS[c.papel_concedido]||c.papel_concedido)+' · '+esc(statusConvite(c))+'</span></div>'}).join("")},function(e){el.textContent=e.message})}
var CONTAS=[];
function listaContas(){var el=document.getElementById("lista-contas");if(!el)return;
sb("/rest/v1/rpc/listar_contas",{method:"POST",body:{}}).then(function(r){CONTAS=r||[];desenhaContas()},function(e){el.textContent=e.message})}
function desenhaContas(){var el=document.getElementById("lista-contas");if(!el)return;var meu=eu().sub,q=(document.getElementById("busca-contas")||{}).value||"";
var lib=CONTAS.filter(function(c){return c.liberado||c.papel!=="leitor"}).length,av=CONTAS.filter(function(c){return c.aceita_avisos});
var h='<p>'+CONTAS.length+' contas · '+lib+' com acesso · '+av.length+' aceitam avisos</p><p><button class="btn alt" type="button" id="c-mails">Copiar e-mails de quem aceita avisos</button><span id="c-mm" class="mut"></span></p><input id="busca-contas" class="filtro" type="search" placeholder="Filtrar por e-mail" value="'+esc(q)+'" autocomplete="off">';
CONTAS.filter(function(c){return norm(c.email).indexOf(norm(q))>-1}).forEach(function(c){var eMeu=c.id===meu;
h+='<div class="conta-it"><p><b>'+esc(c.email)+'</b>'+(eMeu?' (você)':'')+'</p><p class="mut">'+esc(PAPEIS[c.papel]||c.papel)+' · '+(c.liberado||c.papel!=="leitor"?'com acesso':'sem acesso')+' · '+(c.aceita_avisos?'aceita avisos':'não recebe avisos')+' · criada em '+esc(dataCurta(c.criado_em))+(c.convite_para?' · convite: '+esc(c.convite_para):'')+'</p>';
if(!eMeu)h+='<p><button class="btn alt" type="button" data-a="lib" data-id="'+esc(c.id)+'">'+(c.liberado?'Tirar acesso':'Liberar acesso')+'</button><select data-a="pap" data-id="'+esc(c.id)+'" aria-label="Papel de '+esc(c.email)+'"><option value="leitor"'+(c.papel==="leitor"?" selected":"")+'>Leitor</option><option value="colaborador"'+(c.papel==="colaborador"?" selected":"")+'>Colaborador</option><option value="admin"'+(c.papel==="admin"?" selected":"")+'>Administrador</option></select><button class="btn alt perigo" type="button" data-a="exc" data-id="'+esc(c.id)+'">Excluir conta</button><span class="mut" data-m="'+esc(c.id)+'"></span></p>';
h+='</div>'});
el.className="ui";el.innerHTML=h;
var bq=document.getElementById("busca-contas");bq.oninput=function(){var p=bq.selectionStart;desenhaContas();var n=document.getElementById("busca-contas");n.focus();try{n.setSelectionRange(p,p)}catch(e){}};
document.getElementById("c-mails").onclick=function(){var l=av.map(function(c){return c.email}).join(", ");if(!l){document.getElementById("c-mm").textContent=" Ninguém aceitou avisos ainda.";return}copiar(l,"c-mm","E-mails copiados.")};
el.querySelectorAll("[data-a]").forEach(function(x){var id=x.getAttribute("data-id"),a=x.getAttribute("data-a"),c=CONTAS.filter(function(k){return k.id===id})[0],m=el.querySelector('[data-m="'+id+'"]');
function falha(e){if(m)m.textContent=" "+e.message}
if(a==="lib")x.onclick=function(){sb("/rest/v1/rpc/definir_liberado",{method:"POST",body:{p_user:id,p_liberado:!c.liberado}}).then(listaContas,falha)};
if(a==="pap")x.onchange=function(){sb("/rest/v1/rpc/definir_papel",{method:"POST",body:{p_user:id,p_papel:x.value}}).then(listaContas,falha)};
if(a==="exc")x.onclick=function(){if(x.getAttribute("data-ok")!=="1"){x.setAttribute("data-ok","1");x.textContent="Confirmar: excluir de vez";return}
sb("/rest/v1/rpc/excluir_conta",{method:"POST",body:{p_user:id}}).then(listaContas,falha)}})}

/* ---------- rotas ---------- */
var CONTA_ROTAS=["entrar","criar-conta","esqueci","nova-senha","conta","equipe","numeros","avisos","pauta","sair-da-lista"];
function contaRota(h){if(h==="avisos")paginaAvisos();else if(h==="pauta")paginaPauta();else if(h==="sair-da-lista")paginaSair();else if(h==="entrar")paginaEntrar("entrar");else if(h==="criar-conta")paginaEntrar("criar");else if(h==="esqueci")paginaEsqueci();else if(h==="nova-senha")paginaNovaSenha();else if(h==="equipe")paginaEquipe();else if(h==="numeros")paginaNumeros();else paginaConta()}

/* ---------- formulários públicos (avisos, pautas, sair da lista) ---------- */
function cidadesDatalist(){return '<datalist id="lista-cidades">'+((MAPA&&MAPA.cidades)||[]).map(function(c){return '<option value="'+esc(c.nome)+'">'}).join("")+'</datalist>'}
function emailOk(e){return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)&&e.length<=254}
function msgForm(er){return er.status===400?"Confira os dados digitados e tente de novo.":er.message}
function semForm(){app.innerHTML='<h1>Indisponível</h1><p>Este formulário ainda não está disponível.</p>'}
function robo(){return '<div class="oculto" aria-hidden="true"><label>Não preencha este campo<input id="f-site" tabindex="-1" autocomplete="off"></label></div>'}

function paginaAvisos(){if(!sbCfg())return semForm();document.title="Receba avisos | Pinhão-Vermelho";
app.innerHTML='<h1>Receba avisos</h1><p class="mut">Textos novos, reportagens e convocações do Pinhão-Vermelho no seu e-mail. Sem spam e sem vender o seu contato.</p><form id="f-av" class="form" novalidate>'
+campo("a-email","E-mail","email",'autocomplete="email" inputmode="email" required')+campo("a-cid","Sua cidade (opcional)","text",'list="lista-cidades" maxlength="80" autocomplete="off"')+cidadesDatalist()+robo()
+'<label class="ui chk"><input type="checkbox" id="a-ok"> Concordo em receber avisos do Pinhão-Vermelho por e-mail e com a <a href="#privacidade">Política de privacidade</a>. Posso sair da lista quando quiser.</label><button class="btn" type="submit" id="a-bt">Quero receber</button><p id="a-m" class="ui" role="status"></p></form><p class="mut ui peq">Já está na lista e quer sair? <a href="#sair-da-lista">Sair da lista</a>.</p>';
document.getElementById("f-av").onsubmit=function(e){e.preventDefault();var em=document.getElementById("a-email").value.trim(),cid=document.getElementById("a-cid").value.trim(),m=document.getElementById("a-m"),b=document.getElementById("a-bt");
function pronto(){app.innerHTML='<h1>Pronto!</h1><p>O e-mail <b>'+esc(em)+'</b> está na lista de avisos. Você pode sair quando quiser, pela página <a href="#sair-da-lista">Sair da lista</a>.</p><p><a class="btn" href="#inicio">Voltar ao início</a></p>'+redesBloco()}
if(document.getElementById("f-site").value){pronto();return}
if(!emailOk(em)){m.textContent="Digite um e-mail válido.";return}
if(!document.getElementById("a-ok").checked){m.textContent="Marque a caixa de consentimento para entrar na lista.";return}
b.disabled=true;m.textContent="Enviando…";
sb("/rest/v1/contatos",{method:"POST",prefer:"return=minimal",body:{email:em,cidade:cid||null,consentimento:true,origem:"site"}},true).then(pronto,function(er){if(er.status===409||/duplicate|unique/i.test(er.message))pronto();else{b.disabled=false;m.textContent=msgForm(er)}})};
document.getElementById("a-email").focus()}

function paginaPauta(){if(!sbCfg())return semForm();document.title="Envie uma pauta | Pinhão-Vermelho";
if(!SESS){sessionStorage.setItem("voltar","#pauta");app.innerHTML='<h1>Envie uma pauta</h1><div class="gate"><p class="ui"><b>Para enviar uma pauta, entre na sua conta.</b></p><p>Pedimos a conta para evitar spam e robôs. A criação é rápida e gratuita.</p><a class="btn" href="#entrar">Entrar ou criar conta</a></div><p class="mut ui peq">Prefere não usar conta? Escreva para <a href="mailto:pinhaovermelho@gmail.com">pinhaovermelho@gmail.com</a>.</p>';return}
app.innerHTML='<h1>Envie uma pauta</h1><p class="mut">Viu algo na sua cidade que precisa ser apurado? Conte aqui: um problema no bairro, uma demissão, uma obra, uma denúncia. A equipe lê tudo.</p><form id="f-pa" class="form" novalidate>'
+campo("p-cid","Cidade (opcional)","text",'list="lista-cidades" maxlength="80" autocomplete="off"')+cidadesDatalist()
+'<label class="ui" for="p-msg">O que aconteceu?</label><textarea id="p-msg" maxlength="3000" required></textarea><p class="mut ui peq contador" id="p-cont">0 de 3000</p>'
+campo("p-con","Como podemos falar com você (opcional)","text",'maxlength="200" autocomplete="off" placeholder="E-mail ou WhatsApp"')+robo()
+'<button class="btn" type="submit" id="p-bt">Enviar</button><p id="p-m" class="ui" role="status"></p></form>'
+'<p class="mut ui peq">A pauta fica ligada à sua conta apenas para a equipe evitar spam. Não publicamos o seu nome. Se não quiser ser contatado, deixe o contato em branco. Este formulário não garante anonimato absoluto. Em casos de risco, procure também o seu sindicato ou apoio jurídico, ou escreva para <a href="mailto:pinhaovermelho@gmail.com">pinhaovermelho@gmail.com</a> ou entre no <a target="_blank" rel="noopener" href="'+esc(CFG.grupo_whatsapp||"#")+'">grupo do WhatsApp</a>. Veja a <a href="#privacidade">Política de privacidade</a>.</p>';
var tx=document.getElementById("p-msg");tx.oninput=function(){document.getElementById("p-cont").textContent=tx.value.length+" de 3000"};
document.getElementById("f-pa").onsubmit=function(e){e.preventDefault();var msg=tx.value.trim(),m=document.getElementById("p-m"),b=document.getElementById("p-bt");
function pronto(){app.innerHTML='<h1>Recebemos, obrigado!</h1><p>A equipe vai ler e apurar. Só publicamos o que for apurado.</p><p><a class="btn" href="#inicio">Voltar ao início</a></p>'+redesBloco()}
if(document.getElementById("f-site").value){pronto();return}
if(msg.length<10){m.textContent="Escreva um pouco mais, com pelo menos 10 caracteres.";return}
b.disabled=true;m.textContent="Enviando…";
sb("/rest/v1/pautas",{method:"POST",prefer:"return=minimal",body:{cidade:document.getElementById("p-cid").value.trim()||null,mensagem:msg,contato:document.getElementById("p-con").value.trim()||null}}).then(pronto,function(er){b.disabled=false;m.textContent=msgForm(er)})};
tx.focus()}

function paginaCancelaNews(tk){if(!sbCfg())return semForm();document.title="Cancelar newsletter | Pinhão-Vermelho";
if(!/^[0-9a-f-]{36}$/i.test(tk)){app.innerHTML='<h1>Link inválido</h1><p>Este link de cancelamento não é válido. Entre na sua <a href="#conta">Conta</a> para desligar a newsletter.</p>';return}
app.innerHTML='<h1>Cancelar a newsletter</h1><p class="mut ui" role="status">Cancelando…</p>';
sb("/rest/v1/rpc/cancelar_newsletter",{method:"POST",body:{p_token:tk}},true).then(function(ok){app.innerHTML='<h1>Pronto</h1><p>'+(ok?'Você não vai mais receber a newsletter semanal.':'A newsletter já estava desligada para este e-mail.')+' Se mudar de ideia, ligue de novo na tela <a href="#conta">Conta</a>.</p><p><a class="btn" href="#inicio">Voltar ao início</a></p>'},function(er){app.innerHTML='<h1>Não deu certo</h1><p>'+esc(msgForm(er))+' Tente de novo ou entre na sua <a href="#conta">Conta</a>.</p>'})}
function paginaSair(){if(!sbCfg())return semForm();document.title="Sair da lista | Pinhão-Vermelho";
app.innerHTML='<h1>Sair da lista de avisos</h1><p class="mut">Digite o e-mail que você cadastrou. Ele será removido da lista. Se você tem conta, também pode desligar os avisos na tela <a href="#conta">Conta</a>.</p><form id="f-sa" class="form" novalidate>'+campo("s-email","E-mail","email",'autocomplete="email" inputmode="email" required')+'<button class="btn" type="submit" id="s-bt">Sair da lista</button><p id="s-m" class="ui" role="status"></p></form>';
document.getElementById("f-sa").onsubmit=function(e){e.preventDefault();var em=document.getElementById("s-email").value.trim(),m=document.getElementById("s-m"),b=document.getElementById("s-bt");
if(!emailOk(em)){m.textContent="Digite um e-mail válido.";return}b.disabled=true;m.textContent="Enviando…";
sb("/rest/v1/rpc/sair_da_lista",{method:"POST",body:{p_email:em}},true).then(function(){app.innerHTML='<h1>Pronto</h1><p>Se o e-mail <b>'+esc(em)+'</b> estava na lista, ele foi removido. Você não receberá mais avisos.</p><p><a class="btn" href="#inicio">Voltar ao início</a></p>'},function(er){b.disabled=false;m.textContent=msgForm(er)})};
document.getElementById("s-email").focus()}

/* ---------- painel da equipe: pautas e lista de avisos ---------- */
var ST={nova:"Nova",em_apuracao:"Em apuração",publicada:"Publicada",descartada:"Descartada"};
function listaPautas(){var el=document.getElementById("lista-pautas");if(!el)return;
sb("/rest/v1/pautas?select=id,cidade,mensagem,contato,status,criado_em&order=criado_em.desc&limit=50").then(function(r){
if(!document.body.contains(el))return;
if(!r||!r.length){el.textContent="Nenhuma pauta recebida ainda.";return}
el.className="ui";el.innerHTML=r.map(function(p){return '<div class="conta-it"><p class="mut">'+esc(dataCurta(p.criado_em))+(p.cidade?' · '+esc(p.cidade):'')+(p.contato?' · contato: '+esc(p.contato):' · sem contato')+'</p><p>'+esc(p.mensagem).replace(/\n/g,"<br>")+'</p><p><select data-pid="'+esc(p.id)+'" aria-label="Situação da pauta">'+Object.keys(ST).map(function(k){return '<option value="'+k+'"'+(p.status===k?" selected":"")+'>'+ST[k]+'</option>'}).join("")+'</select><span class="mut" data-pm="'+esc(p.id)+'"></span></p></div>'}).join("");
el.querySelectorAll("[data-pid]").forEach(function(x){x.onchange=function(){var id=x.getAttribute("data-pid"),m=el.querySelector('[data-pm="'+id+'"]');m.textContent=" Salvando…";
sb("/rest/v1/pautas?id=eq."+encodeURIComponent(id),{method:"PATCH",prefer:"return=minimal",body:{status:x.value}}).then(function(){m.textContent=" Salvo."},function(e){m.textContent=" "+e.message})}})},function(e){el.textContent=e.message})}
function csvCel(v){return '"'+String(v==null?"":v).replace(/"/g,'""')+'"'}
function baixarCSV(linhas){var csv="﻿EMAIL,CIDADE,ORIGEM\n"+linhas.map(function(l){return [l.email,l.cidade,l.origem].map(csvCel).join(",")}).join("\n");
var a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));a.download="lista-avisos-pinhao-vermelho.csv";document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},500)}
function listaAvisos(){var el=document.getElementById("lista-avisos");if(!el)return;
sb("/rest/v1/contatos?select=email,cidade,criado_em&order=criado_em.desc&limit=1000").then(function(r){r=r||[];if(!document.body.contains(el))return;
var h='<p>'+r.length+(r.length===1?' contato':' contatos')+' no formulário de avisos.</p><p><button class="btn alt" type="button" id="av-cop">Copiar e-mails dos contatos</button><span id="av-m" class="mut"></span></p>';
if(ehAdmin())h+='<p><button class="btn alt" type="button" id="av-csv">Baixar lista completa para o Brevo (CSV)</button><span id="av-m2" class="mut"></span></p><p class="mut peq">Junta os contatos do formulário e as contas que aceitaram avisos, sem repetir e-mails.</p>';
el.className="ui";el.innerHTML=h;
document.getElementById("av-cop").onclick=function(){var l=r.map(function(c){return c.email}).filter(Boolean).join(", ");if(!l){document.getElementById("av-m").textContent=" Nenhum contato ainda.";return}copiar(l,"av-m","E-mails copiados.")};
var bc=document.getElementById("av-csv");if(bc)bc.onclick=function(){var m=document.getElementById("av-m2");m.textContent=" Montando…";
sb("/rest/v1/rpc/listar_contas",{method:"POST",body:{}}).then(function(cs){var vistos={},linhas=[];
(cs||[]).filter(function(c){return c.aceita_avisos}).forEach(function(c){var k=String(c.email).toLowerCase();if(!vistos[k]){vistos[k]=1;linhas.push({email:c.email,cidade:"",origem:"conta"})}});
r.forEach(function(c){var k=String(c.email||"").toLowerCase();if(k&&!vistos[k]){vistos[k]=1;linhas.push({email:c.email,cidade:c.cidade||"",origem:"formulario"})}});
if(!linhas.length){m.textContent=" Ninguém na lista ainda.";return}baixarCSV(linhas);m.textContent=" "+linhas.length+" e-mails no arquivo."},function(e){m.textContent=" "+e.message})}},function(e){el.textContent=e.message})}


/* ---------- contagem anônima de visitas ---------- */
var VIS_ULT="";
function vid(){var v=lsGet("vid",null);if(!v||!/^[a-z0-9-]{8,40}$/.test(v)){v=(window.crypto&&crypto.randomUUID?crypto.randomUUID():String(Date.now())+"-"+Math.random().toString(36).slice(2,10)).toLowerCase();lsSet("vid",v)}return v}
function semContar(){return lsGet("sem_contar",false)===true||navigator.doNotTrack==="1"||window.doNotTrack==="1"||navigator.globalPrivacyControl===true}
function enviarVisita(rota,origem){if(!sbCfg()||semContar())return;rota=String(rota).toLowerCase().replace(/[^a-z0-9_:#\/.-]/g,"-").slice(0,80);if(!rota)return;
sb("/rest/v1/rpc/registrar_visita",{method:"POST",body:{p_visitante:vid(),p_rota:rota,p_origem:origem||null}},true).catch(function(){})}
function contaVisita(h){h=h||"inicio";if(h===VIS_ULT)return;VIS_ULT=h;
if(["entrar","criar-conta","esqueci","nova-senha","conta","equipe","numeros"].indexOf(h)>-1)return;
var o=null;try{if(!sessionStorage.getItem("vis_o")){sessionStorage.setItem("vis_o","1");var r=document.referrer;if(r){var u=new URL(r);if(u.hostname!==location.hostname)o=u.hostname.toLowerCase().replace(/^www\./,"").slice(0,80)}}}catch(e){}
enviarVisita(h,o)}
document.addEventListener("click",function(e){var t=e.target.closest&&e.target.closest("button,a");if(!t)return;var id=t.id||"",hr=t.getAttribute("href")||"";
var rd=t.getAttribute("data-rede");if(rd){enviarVisita("ev:rede-"+rd);return}
var ev=id==="b-cop"?"copiar":id==="b-imp"?"imprimir":id==="b-cartao"?"cartao":(id==="lido"&&!t.classList.contains("on"))?"lido":/wa\.me\/\?text/.test(hr)?"zap":/whatsapp\.com\/channel/.test(hr)?"canal":"";
if(ev)enviarVisita("ev:"+ev)});

/* ---------- dias seguidos e perguntas respondidas ---------- */
function hojeSP(){try{return new Date().toLocaleDateString("sv-SE",{timeZone:"America/Sao_Paulo"})}catch(e){return new Date().toISOString().slice(0,10)}}
function contaDia(){if(!SESS)return Promise.resolve();var k=(eu().sub||"")+"|"+hojeSP();if(lsGet("dia_reg",null)===k)return Promise.resolve();
return sb("/rest/v1/rpc/registrar_dia",{method:"POST",body:{}}).then(function(){lsSet("dia_reg",k)},function(){})}
function contaResp(id){enviarVisita("ev:pergunta");if(!SESS)return;
sb("/rest/v1/progresso",{method:"POST",prefer:"resolution=merge-duplicates,return=minimal",body:[{user_id:eu().sub,item:"resp:"+id,lido:true,atualizado_em:new Date().toISOString()}]}).catch(function(){})}
function numCard(v,l){return '<div class="num"><b>'+(+v||0)+'</b><span>'+esc(l)+'</span></div>'}
function ritmoConta(){var el=document.getElementById("k-ritmo");if(!el||!SESS)return;
contaDia().then(function(){return Promise.all([sb("/rest/v1/rpc/minha_sequencia",{method:"POST",body:{}}),sb("/rest/v1/progresso?select=item&lido=eq.true&item=like.resp:*")])}).then(function(r){
if(!document.body.contains(el))return;var s=r[0]||{};
el.innerHTML='<h2>Seu ritmo</h2><div class="seq">'+numCard(s.atual,"dias seguidos entrando no site")+numCard(s.maior,"maior sequência")+numCard(s.total,"dias em que você entrou")+numCard(lidos.length,"formações lidas")+numCard((r[1]||[]).length,"formações respondidas")+'</div>'}).catch(function(){})}

/* ---------- números do site (só equipe) ---------- */
var EVT={"ev:zap":"Compartilhou no WhatsApp","ev:copiar":"Copiou frase e link","ev:imprimir":"Imprimiu ou salvou em PDF","ev:cartao":"Gerou cartão de citação","ev:pergunta":"Respondeu a pergunta-relâmpago","ev:lido":"Marcou texto como lido","ev:canal":"Clicou no canal de WhatsApp"};
function evNome(e){if(EVT[e])return EVT[e];if(e.indexOf("ev:rede-")===0)return "Clicou na rede: "+e.slice(8);return e}
function rotaNome(r){var m={inicio:"Início",formacao:"Formação",noticias:"Notícias",reportagens:"Reportagens",apoie:"Apoie",busca:"Busca",avisos:"Receba avisos",pauta:"Envie uma pauta","quem-somos":"Quem somos","como-financiamos":"Como financiamos",concursos:"Concursos",loja:"Loja","noticias-brasil":"Notícias nacionais",privacidade:"Privacidade",termos:"Termos",comece:"Comece aqui"};
if(m[r])return m[r];if(r.indexOf("noticia/")===0){var nn=(typeof NOT!=="undefined"?NOT:[]).filter(function(x){return x.id===r.slice(8)})[0];return "Notícia: "+(nn?nn.t:r.slice(8))}if(r.indexOf("loja/produto/")===0)return "Produto: "+r.slice(13);if(r.indexOf("loja/")===0)return "Loja: "+r.slice(5);var i=r.indexOf("-"),p=i>-1?r.slice(0,i):r,id=i>-1?r.slice(i+1):"";
if(p==="texto")return "Texto: "+(TBY[id]?TBY[id].t:id);if(p==="reportagem")return "Reportagem: "+(RBY[id]?RBY[id].t:id);if(p==="coluna")return "Tema: "+(CBY[id]?CBY[id].t:id);
if(r.indexOf("noticias-")===0)return "Notícias: "+(nomeCidade(id)||id);return r}
function paginaNumeros(){if(!sbCfg()||!SESS){location.hash="#entrar";return}document.title="Números | Pinhão-Vermelho";
if(!PERFIL){app.innerHTML='<h1>Números do site</h1><p class="mut ui" role="status">Carregando…</p>';carregarPerfil().then(paginaNumeros,function(e){app.innerHTML='<h1>Números do site</h1><p class="ui">'+esc(e.message)+'</p>'});return}
if(!ehEquipe()){app.innerHTML='<h1>Números do site</h1><p>Esta área é só para a equipe.</p>';return}
var dias=lsGet("num_dias",30);
app.innerHTML='<a class="back" href="#equipe">Painel da equipe</a><h1>Números do site</h1><p class="ui"><button class="btn alt" type="button" data-d="7">7 dias</button><button class="btn alt" type="button" data-d="30">30 dias</button><button class="btn alt" type="button" data-d="90">90 dias</button></p><p class="mut ui" id="n-atu" role="status">Carregando…</p><div id="n-corpo"><p class="mut ui" role="status">Carregando…</p></div>'
+'<p><label class="ui chk"><input type="checkbox" id="n-sem"'+(lsGet("sem_contar",false)===true?' checked':'')+'> Não contar as minhas visitas neste aparelho</label></p>'
+'<p class="mut ui peq">As visitas são contadas sem nome, e-mail ou IP. Cada aparelho recebe um número aleatório só para contar visitantes diferentes. Quem usa o aviso "não rastrear" do navegador não é contado. Este painel não mostra comentários nem respostas porque o site não tem essa função: as mensagens chegam em Pautas recebidas. Curtidas, comentários e alcance do Instagram, do TikTok e do WhatsApp ficam nos próprios aplicativos.</p>';
document.getElementById("n-sem").onchange=function(){lsSet("sem_contar",this.checked)};
function ir(n,quieto){lsSet("num_dias",n);var el=document.getElementById("n-corpo");if(!el)return;if(!quieto)el.innerHTML='<p class="mut ui" role="status">Carregando…</p>';
app.querySelectorAll("[data-d]").forEach(function(b){b.className="btn"+(+b.getAttribute("data-d")===n?"":" alt")});
sb("/rest/v1/rpc/painel_numeros",{method:"POST",body:{p_dias:n}}).then(function(r){if(!document.body.contains(el))return;desenhaNumeros(el,r||{});var at=document.getElementById("n-atu");if(at)at.textContent="Atualizado às "+new Date().toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"})+". Atualiza sozinho a cada minuto."},function(e){if(document.body.contains(el))el.innerHTML='<p class="ui">'+esc(e.message)+'</p>'})}
app.querySelectorAll("[data-d]").forEach(function(b){b.onclick=function(){ir(+b.getAttribute("data-d"))}});ir(dias);
var tm=setInterval(function(){if(!document.getElementById("n-corpo")){clearInterval(tm);return}if(document.hidden)return;ir(lsGet("num_dias",30),true)},60000)}
function desenhaNumeros(el,r){var h='',pd=r.por_dias||r.por_dia||[],mx=1;pd.forEach(function(d){if(d.visitas>mx)mx=d.visitas});
h+='<h2>Visitas nos últimos '+r.dias+' dias</h2><div class="nums">'+numCard(r.visitas,"páginas vistas")+numCard(r.visitantes,"visitantes diferentes")+numCard(r.recorrentes,"voltaram em outro dia")+numCard(r.hoje_visitas,"páginas vistas hoje")+numCard(r.hoje_visitantes,"visitantes hoje")+'</div>';
h+='<div class="barras" role="img" aria-label="Páginas vistas por dia">'+pd.map(function(d){var p=String(d.dia).slice(0,10).split("-");return '<i title="'+p[2]+"/"+p[1]+": "+d.visitas+" vistas, "+d.visitantes+' visitantes" style="height:'+Math.max(2,Math.round(d.visitas/mx*100))+'%"></i>'}).join("")+'</div><p class="mut ui peq">Cada barra é um dia. Passe o dedo ou o mouse para ver o valor.</p>';
function tab(tit,cab,linhas){return '<h2>'+tit+'</h2>'+(linhas.length?'<table class="tab ui"><thead><tr>'+cab.map(function(x,i){return '<th'+(i?' class="n"':'')+'>'+esc(x)+'</th>'}).join("")+'</tr></thead><tbody>'+linhas.map(function(l){return '<tr>'+l.map(function(x,i){return '<td'+(i?' class="n"':'')+'>'+esc(x)+'</td>'}).join("")+'</tr>'}).join("")+'</tbody></table>':'<p class="mut ui">Ainda sem dados.</p>')}
h+=tab("Páginas mais vistas",["Página","Vistas","Visitantes"],(r.paginas||[]).map(function(p){return [rotaNome(p.rota),p.visitas,p.visitantes]}));
h+=tab("De onde vêm",["Origem","Vistas"],(r.origens||[]).map(function(o){return [o.origem,o.visitas]}));
h+=tab("O que as pessoas fizeram",["Ação","Vezes"],(r.eventos||[]).map(function(o){return [evNome(o.evento),o.total]}));
var ps=r.pautas_por_status||{};
h+='<h2>Comunidade</h2><div class="nums">'+numCard(r.contas_total,"contas criadas")+numCard(r.contas_novas,"contas novas no período")+numCard(r.leitores_ativos,"contas que entraram no período")+numCard(r.contas_avisos+r.contatos_total,"pessoas na lista de avisos")+numCard(r.contatos_novos,"inscrições novas em avisos")+numCard(r.pautas_novas,"pautas novas")+numCard(ps.nova||0,"pautas ainda não vistas")+numCard(r.textos_lidos,"textos marcados como lidos")+numCard(r.perguntas_respondidas,"perguntas respondidas")+'</div>';
el.innerHTML=h}


/* ---------- comentários, respostas e sugestões ---------- */
function precisaConta(){return !!sbCfg()&&!SESS}
function dataBR(s){var d=new Date(s);return isNaN(d)?"":d.toLocaleDateString("pt-BR")}
function comentarioHTML(c){return '<div class="cm'+(c.pai_id?' resp':'')+'" id="cm-'+esc(c.id)+'"><p class="cm-cab ui"><b>'+esc(c.apelido)+'</b>'+(c.equipe?'<span class="tag">Equipe</span>':'')+' <span class="mut">'+dataBR(c.criado_em)+'</span></p><p>'+esc(c.corpo).replace(/\n/g,"<br>")+'</p><p class="cm-ac ui">'
+(SESS&&!c.pai_id?'<button type="button" class="lk" data-resp="'+esc(c.id)+'">Responder</button>':'')+(SESS&&(c.meu||ehEquipe())?'<button type="button" class="lk" data-apagar="'+esc(c.id)+'">Apagar</button>':'')+'</p></div>'}
function iniciarComentarios(el){el.setAttribute("data-ok","1");var ck=el.getAttribute("data-ck");if(!sbCfg()||!ck){el.innerHTML="";return}
function abrir(){el.innerHTML='<h2>Comentários</h2><p class="mut ui" role="status">Carregando…</p>';
sb("/rest/v1/rpc/listar_comentarios",{method:"POST",body:{p_chave:ck}},!SESS).then(function(rows){if(document.body.contains(el))desenha(rows||[])},function(e){if(document.body.contains(el))el.innerHTML='<h2>Comentários</h2><p class="ui">'+esc(e.message)+'</p>'})}
function enviar(tipo,texto,pai,m,bt,ok){if(texto.trim().length<2){m.textContent="Escreva um pouco mais.";return}
bt.disabled=true;m.textContent="Enviando…";
sb("/rest/v1/rpc/comentar",{method:"POST",body:{p_chave:ck,p_tipo:tipo,p_corpo:texto,p_pai:pai||null}}).then(ok,function(e){bt.disabled=false;m.textContent=e.message})}
function desenha(rows){var tops=rows.filter(function(r){return !r.pai_id}),h='<h2>Comentários'+(rows.length?' ('+rows.length+')':'')+'</h2>';
if(!tops.length)h+='<p class="mut ui">Ainda não há comentários. Seja a primeira pessoa a comentar.</p>';
tops.forEach(function(t){h+=comentarioHTML(t);rows.filter(function(r){return r.pai_id===t.id}).forEach(function(r){h+=comentarioHTML(r)})});
if(SESS){var nome=(PERFIL&&PERFIL.apelido)||"Leitor";
h+='<form class="form cm-f" novalidate><label class="ui">Tipo<select name="tp"><option value="comentario">Comentário (aparece no site)</option><option value="sugestao">Sugestão para a equipe (não aparece no site)</option></select></label><label class="ui">Mensagem<textarea name="tx" maxlength="1000" rows="4"></textarea></label><button class="btn" type="submit">Enviar</button><p class="ui" role="status" data-m></p></form><p class="mut ui peq">Você aparece como <b>'+esc(nome)+'</b>. Para mudar, vá em <a href="#conta">Conta</a>. Comentários com ofensa, spam ou dados pessoais de terceiros são ocultados pela equipe.</p>'}
else h+='<p class="aviso ui">Para comentar, responder e mandar sugestões, <a href="#entrar" data-volta="1">entre ou crie uma conta</a>.</p>';
el.innerHTML=h;
el.querySelectorAll("[data-volta]").forEach(function(a){a.onclick=function(){try{sessionStorage.setItem("voltar",location.hash||"#inicio")}catch(e){}}});
var f=el.querySelector(".cm-f");if(f)f.onsubmit=function(e){e.preventDefault();var tp=f.tp.value,m=f.querySelector("[data-m]"),bt=f.querySelector("button");
enviar(tp,f.tx.value,null,m,bt,function(){if(tp==="sugestao"){f.tx.value="";bt.disabled=false;m.textContent="Sugestão enviada para a equipe. Obrigado!"}else abrir()})};
el.querySelectorAll("[data-resp]").forEach(function(b){b.onclick=function(){var pai=b.getAttribute("data-resp"),box=document.getElementById("cm-"+pai);if(box.querySelector(".cm-r"))return;
var d=document.createElement("form");d.className="form cm-r";d.setAttribute("novalidate","");d.innerHTML='<label class="ui">Sua resposta<textarea name="tx" maxlength="1000" rows="3"></textarea></label><button class="btn" type="submit">Responder</button><button class="btn alt" type="button" data-cancel="1">Cancelar</button><p class="ui" role="status" data-m></p>';box.appendChild(d);d.tx.focus();
d.querySelector("[data-cancel]").onclick=function(){d.remove()};
d.onsubmit=function(e){e.preventDefault();enviar("comentario",d.tx.value,pai,d.querySelector("[data-m]"),d.querySelector("button"),abrir)}}});
el.querySelectorAll("[data-apagar]").forEach(function(b){b.onclick=function(){if(!b.getAttribute("data-c")){b.setAttribute("data-c","1");b.textContent="Confirmar: apagar";return}
b.disabled=true;sb("/rest/v1/rpc/apagar_comentario",{method:"POST",body:{p_id:b.getAttribute("data-apagar")}}).then(abrir,function(e){b.disabled=false;b.textContent=e.message})}})}
if(el.getAttribute("data-ab")==="1")abrir();else{el.innerHTML='<button class="btn alt" type="button">Comentários e sugestões</button>';el.querySelector("button").onclick=abrir}}
function comentariosVarrer(){app.querySelectorAll(".coment:not([data-ok])").forEach(iniciarComentarios)}
try{new MutationObserver(comentariosVarrer).observe(app,{childList:true,subtree:true})}catch(e){}

function listaComentarios(){var el=document.getElementById("lista-coment");if(!el)return;
sb("/rest/v1/rpc/comentarios_recentes",{method:"POST",body:{p_limite:60}}).then(function(r){if(!document.body.contains(el))return;
if(!r||!r.length){el.textContent="Nenhum comentário ou sugestão ainda.";return}
el.innerHTML=r.map(function(x){return '<div class="lin" id="cr-'+esc(x.id)+'"><b>'+esc(x.apelido)+'</b> <span class="tag">'+(x.tipo==="sugestao"?"Sugestão":"Comentário")+'</span>'+(x.oculto?' <span class="tag">Oculto</span>':'')+' <span class="mut">'+dataBR(x.criado_em)+' em '+esc(rotaNome(x.chave))+'</span><br>'+esc(x.corpo).replace(/\n/g,"<br>")+'<br>'
+(x.tipo==="comentario"?'<button class="btn alt" type="button" data-o="'+esc(x.id)+'" data-v="'+(x.oculto?"0":"1")+'">'+(x.oculto?"Mostrar":"Ocultar")+'</button>':'')+'<button class="btn alt perigo" type="button" data-a="'+esc(x.id)+'">Apagar</button></div>'}).join("");
el.querySelectorAll("[data-o]").forEach(function(b){b.onclick=function(){b.disabled=true;sb("/rest/v1/rpc/ocultar_comentario",{method:"POST",body:{p_id:b.getAttribute("data-o"),p_oculto:b.getAttribute("data-v")==="1"}}).then(listaComentarios,function(e){b.disabled=false;b.textContent=e.message})}});
el.querySelectorAll("[data-a]").forEach(function(b){b.onclick=function(){if(!b.getAttribute("data-c")){b.setAttribute("data-c","1");b.textContent="Confirmar: apagar";return}b.disabled=true;sb("/rest/v1/rpc/apagar_comentario",{method:"POST",body:{p_id:b.getAttribute("data-a")}}).then(listaComentarios,function(e){b.disabled=false;b.textContent=e.message})}})},
function(e){if(document.body.contains(el))el.textContent=e.message})}

/* ---------- enquete dentro da página da notícia ---------- */
function iniciarEnquete(el){if(el.getAttribute("data-ok"))return;el.setAttribute("data-ok","1");var id=el.getAttribute("data-id");if(!sbCfg()||!id){el.innerHTML="";return}
var OP=[["muito","Muito: mexe com a minha vida"],["pouco","Um pouco"],["nada","Quase nada"]];
function carrega(msg){sb("/rest/v1/rpc/resultado_enquete",{method:"POST",body:{p_id:id}},!SESS).then(function(r){if(document.body.contains(el))desenha(r||{},msg)},function(){if(document.body.contains(el))el.innerHTML=""})}
function desenha(r,msg){var tot=(r.muito||0)+(r.pouco||0)+(r.nada||0);
var h='<h2>Enquete</h2><p><b>Esta notícia mexe com a sua vida?</b></p><div class="enq-op">';
OP.forEach(function(o){var n=r[o[0]]||0,p=tot?Math.round(100*n/tot):0;
h+='<button class="btn'+(r.meu===o[0]?'':' alt')+'" type="button" data-v="'+o[0]+'" aria-pressed="'+(r.meu===o[0])+'">'+esc(o[1])+'</button><div class="enq-b" aria-hidden="true"><i style="width:'+p+'%"></i></div><p class="ui mut enq-n">'+n+(n===1?' voto':' votos')+' ('+p+'%)</p>'});
h+='<p class="ui mut" role="status" id="enq-m">'+(msg||(SESS?(r.meu?'Seu voto está registrado. Toque em outra opção para mudar.':'Toque para votar.'):'Para votar, <a href="#entrar" data-volta="1">entre ou crie uma conta</a>. Os resultados são abertos a todos.'))+'</p></div>';
el.innerHTML=h;
el.querySelectorAll("[data-volta]").forEach(function(a){a.onclick=function(){try{sessionStorage.setItem("voltar",location.hash||"#inicio")}catch(e){}}});
el.querySelectorAll("[data-v]").forEach(function(b){b.onclick=function(){if(!SESS){location.hash="#entrar";try{sessionStorage.setItem("voltar",location.hash)}catch(e){}return}
b.disabled=true;sb("/rest/v1/rpc/votar_noticia",{method:"POST",body:{p_id:id,p_opcao:b.getAttribute("data-v")}}).then(function(){carrega("Voto registrado. Obrigado!")},function(e){b.disabled=false;var m=document.getElementById("enq-m");if(m)m.textContent=e.message})}})}
carrega()}
function enqueteVarrer(){app.querySelectorAll(".enq:not([data-ok])").forEach(iniciarEnquete)}
try{new MutationObserver(enqueteVarrer).observe(app,{childList:true,subtree:true})}catch(e){}

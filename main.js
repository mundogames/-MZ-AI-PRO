import { APP, PLANS } from './app.js';
import { services, apiConfigured } from './api.js';
import { toast } from './toast.js';

const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const pageNames={chat:'GUNNER',code:'Laboratório de código',projects:'Os meus projetos',files:'Biblioteca de ficheiros',plans:'Planos e pagamentos',settings:'Configurações',help:'Centro de ajuda'};
let attachments=[],busy=false,selectedPlan=null,currentConversationId=null,googleScriptPromise=null;
if(!apiConfigured())document.body.classList.add('api-unconfigured');

function navigate(page){
  if(!pageNames[page])return;
  $$('.page').forEach(p=>p.classList.toggle('active',p.id===`page-${page}`));
  $$('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.page===page));
  $('#pageHeading').textContent=pageNames[page];
  $('#sidebar').classList.remove('open');$('#scrim').classList.remove('visible');
  history.replaceState(null,'',`#${page}`);
  if(page==='projects')loadProjects();
  if(page==='files')loadFiles();
  if(page==='plans')loadPlans();
}
$$('[data-page]').forEach(b=>b.addEventListener('click',()=>navigate(b.dataset.page)));
const moreToggle=$('#profileMoreToggle'),moreMenu=$('#profileMoreMenu');
function closeProfileMenu(){moreMenu.hidden=true;moreToggle.setAttribute('aria-expanded','false');}
moreToggle.addEventListener('click',e=>{e.stopPropagation();const opening=moreMenu.hidden;moreMenu.hidden=!opening;moreToggle.setAttribute('aria-expanded',String(opening));});
moreMenu.addEventListener('click',e=>{const item=e.target.closest('button');if(!item)return;closeProfileMenu();if(item.dataset.page)navigate(item.dataset.page);else if(item.dataset.action==='account')accountModal();});
document.addEventListener('click',e=>{if(!e.target.closest('.profile-actions'))closeProfileMenu();});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeProfileMenu();});

$('#menuToggle').addEventListener('click',()=>{$('#sidebar').classList.toggle('open');$('#scrim').classList.toggle('visible')});
$('#scrim').addEventListener('click',()=>{$('#sidebar').classList.remove('open');$('#scrim').classList.remove('visible')});

function setService(ok,label){const el=$('#serviceStatus');if(!el)return;el.innerHTML=`<i class="${ok?'online':''}"></i> ${label}`;}
async function checkHealth(){
  if(!apiConfigured())return;
  try{const h=await services.health();setService(h.status==='ok','MZ AI WORKSPACE');}
  catch{setService(false,'Workspace');}
}
function setBalance(value){
  const v=Number.isFinite(Number(value))?String(value):'—';
  $('#tokenBalance').textContent=v;$('#topTokenBalance').textContent=v;
}
async function refreshAccount(){
  if(!apiConfigured())return;
  try{
    const [me,balance]=await Promise.all([services.me(),services.tokenBalance()]);
    const user=me.user||me;
    $('#accountState').textContent=user.name||user.email||'Conta ativa';
    $('#settingsAccountStatus').textContent=user.email||'Sessão ativa';
    $('.avatar').textContent=(user.name||user.email||'U').slice(0,1).toUpperCase();
    $('#accountSessionText').textContent=user.email||'Sessão iniciada.';
    setBalance(balance.balance);
  }catch{}
}
function accountModal(open=true){$('#accountModal').hidden=!open;}
const preferenceKey='mz-ai-pro-preferences';
function readPreferences(){try{return JSON.parse(localStorage.getItem(preferenceKey)||'{}')}catch{return {}}}
function applyPreferences(prefs=readPreferences()){
  const selectedTheme=prefs.theme||'dark';
  const theme=selectedTheme==='system'?(window.matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'):selectedTheme;
  document.documentElement.dataset.theme=theme;
  document.documentElement.style.colorScheme=theme;

  document.documentElement.dataset.fontSize=prefs.fontSize||'normal';
  document.documentElement.dataset.reduceMotion=prefs.reduceMotion?'true':'false';
  const themeSelect=$('#themePreference'),fontSelect=$('#fontPreference'),motion=$('#motionPreference');
  if(themeSelect)themeSelect.value=selectedTheme;
  if(fontSelect)fontSelect.value=prefs.fontSize||'normal';
  if(motion)motion.checked=Boolean(prefs.reduceMotion);
}
function savePreference(key,value){
  const prefs=readPreferences();prefs[key]=value;
  try{localStorage.setItem(preferenceKey,JSON.stringify(prefs));applyPreferences(prefs);toast('Preferência guardada neste dispositivo.');}
  catch{toast('Não foi possível guardar a preferência neste dispositivo.');}
}
$('#themePreference').addEventListener('change',e=>savePreference('theme',e.target.value));
$('#fontPreference').addEventListener('change',e=>savePreference('fontSize',e.target.value));
$('#motionPreference').addEventListener('change',e=>savePreference('reduceMotion',e.target.checked));
$('#resetPreferences').addEventListener('click',()=>{
  if(!window.confirm('Repor as preferências visuais e de acessibilidade deste dispositivo?'))return;
  try{localStorage.removeItem(preferenceKey);applyPreferences({});toast('Preferências repostas.');}
  catch{toast('Não foi possível repor as preferências.');}
});
applyPreferences();
if(window.matchMedia){const systemTheme=window.matchMedia('(prefers-color-scheme: light)');systemTheme.addEventListener?.('change',()=>{if(readPreferences().theme==='system')applyPreferences();});}

$$('[data-action="account"]').forEach(b=>b.addEventListener('click',()=>accountModal()));
$$('[data-action="close-account"]').forEach(b=>b.addEventListener('click',()=>accountModal(false)));
$('#accountModal').addEventListener('click',e=>{if(e.target.id==='accountModal')accountModal(false)});
$$('[data-action="new-chat"]').forEach(b=>b.addEventListener('click',()=>{
  $('#messages').replaceChildren();$('#welcomeBlock').hidden=false;$('#prompt').value='';
  attachments=[];currentConversationId=null;renderAttachments();navigate('chat');$('#prompt').focus();
}));

function renderAttachments(){
  const wrap=$('#attachmentList');wrap.replaceChildren();
  attachments.forEach((f,i)=>{
    const chip=document.createElement('span');chip.className='attachment-chip';chip.textContent=`${f.name} `;
    const remove=document.createElement('button');remove.type='button';remove.textContent='×';remove.setAttribute('aria-label',`Remover ${f.name}`);
    remove.addEventListener('click',()=>{attachments.splice(i,1);renderAttachments()});
    chip.append(remove);wrap.append(chip);
  });
}
$('#fileInput').addEventListener('change',e=>{
  for(const f of e.target.files){
    if(attachments.length>=APP.maxFiles){toast(`Podes anexar até ${APP.maxFiles} ficheiros por mensagem.`);break;}
    if(f.size>APP.maxFileBytes){toast(`${f.name}: o ficheiro ultrapassa 10 MB.`);continue;}
    attachments.push(f);
  }
  renderAttachments();e.target.value='';
});
$('[data-prompt]').forEach(b=>b.addEventListener('click',()=>{
  $('#prompt').value=b.dataset.prompt;
  $('#prompt').focus();
  if(apiConfigured())$('#chatForm').requestSubmit();
  else toast('Tarefa selecionada. A ligação ao servidor é necessária para iniciar a execução.');
}));

function escapeHtml(value){return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function renderMarkdown(value){
  let safe=escapeHtml(value);
  safe=safe.replace(/```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g,(_,lang,code)=>`<pre><code>${code}</code></pre>`);
  safe=safe.replace(/`([^`]+)`/g,'<code>$1</code>').replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>').replace(/^### (.+)$/gm,'<strong>$1</strong>').replace(/\n/g,'<br>');
  return safe;
}
function addMessage(role,text){
  const item=document.createElement('article');item.className=`message ${role}`;
  const badge=document.createElement('div');badge.className='message-avatar';badge.textContent=role==='user'?'U':'✦';
  const body=document.createElement('div');body.className='message-body';
  const label=document.createElement('b');label.textContent=role==='user'?'Tu':'MZ AI PRO';
  const content=document.createElement('div');content.className='message-content';
  if(role==='assistant')content.innerHTML=renderMarkdown(text);else content.textContent=text;
  body.append(label,content);
  if(role==='assistant'){
    const copy=document.createElement('button');copy.type='button';copy.className='copy-answer';copy.textContent='Copiar resposta';
    copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(text);toast('Resposta copiada.')}catch{toast('Não foi possível copiar neste navegador.')}});
    body.append(copy);
  }
  item.append(badge,body);$('#messages').append(item);item.scrollIntoView({behavior:'smooth',block:'end'});
}
function showChatError(message){addMessage('assistant',message);}
$('#chatForm').addEventListener('submit',async e=>{
  e.preventDefault();if(busy)return;
  const prompt=$('#prompt').value.trim();if(!prompt&&!attachments.length)return;
  if(!apiConfigured()){toast('O assistente será ativado quando a ligação ao servidor estiver configurada.');return;}
  busy=true;const send=$('.send-btn');send.disabled=true;
  addMessage('user',prompt||`Ficheiros: ${attachments.map(f=>f.name).join(', ')}`);
  $('#welcomeBlock').hidden=true;$('#prompt').value='';
  const form=new FormData();form.append('message',prompt);
  if(currentConversationId)form.append('conversationId',currentConversationId);
  attachments.forEach(f=>form.append('files',f));attachments=[];renderAttachments();
  const pending=document.createElement('article');pending.className='message assistant pending-message';pending.innerHTML='<div class="message-avatar">✦</div><div class="message-body"><b>MZ AI PRO</b><div class="message-content">A preparar a resposta…</div></div>';$('#messages').append(pending);
  try{
    const data=await services.chat(form);pending.remove();
    currentConversationId=data.conversationId||currentConversationId;
    const answer=data.message?.content||data.reply||data.content;
    if(typeof answer!=='string'||!answer.trim())throw new Error('O serviço respondeu sem conteúdo. Tenta novamente.');
    addMessage('assistant',answer);
    if(data.tokenBalance!==undefined)setBalance(data.tokenBalance);
  }catch(err){pending.remove();showChatError(err.message||'Não foi possível concluir o pedido. Tenta novamente.');}
  finally{busy=false;send.disabled=false;}
});
$('#prompt').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();$('#chatForm').requestSubmit();}});
$('#prompt').addEventListener('input',e=>{e.target.style.height='auto';e.target.style.height=`${Math.min(e.target.scrollHeight,140)}px`;});

$('#micButton').addEventListener('click',()=>{
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR){toast('O ditado por voz não é suportado neste navegador.');return;}
  const recognition=new SR();recognition.lang='pt-MZ';
  recognition.onresult=e=>{$('#prompt').value+=($('#prompt').value?' ':'')+e.results[0][0].transcript;$('#prompt').dispatchEvent(new Event('input'));};
  recognition.onerror=()=>toast('Não foi possível aceder ao microfone.');
  recognition.start();
});

const editor=$('#codeEditor');
function updateLines(){const n=editor.value.split('\n').length;$('#lineNumbers').textContent=Array.from({length:n},(_,i)=>i+1).join('\n');$('#lineNumbers').scrollTop=editor.scrollTop;}
function preview(){const doc=editor.value;$('#preview').srcdoc=doc;$('#previewState').textContent='Pré-visualização atualizada';$('#dirtyMark').textContent='';}
editor.addEventListener('input',()=>{$('#dirtyMark').textContent='•';updateLines();});
editor.addEventListener('scroll',()=>{$('#lineNumbers').scrollTop=editor.scrollTop;});
$('#runCode').addEventListener('click',preview);
$('#downloadCode').addEventListener('click',()=>{
  const a=document.createElement('a'),url=URL.createObjectURL(new Blob([editor.value],{type:'text/html'}));
  a.href=url;a.download='mz-ai-pro-projeto.html';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
});
$('#copyCode').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(editor.value);toast('Código copiado.')}catch{toast('Não foi possível copiar neste navegador.')}});
updateLines();preview();

function renderResources(container,items,type){
  container.replaceChildren();
  items.forEach(item=>{
    const card=document.createElement('article');card.className='resource-card';
    const title=document.createElement('h3');title.textContent=item.name||item.title||'Sem título';
    const desc=document.createElement('p');desc.textContent=item.description||item.mimeType||'';
    const meta=document.createElement('small');meta.textContent=item.updatedAt?new Date(item.updatedAt).toLocaleDateString('pt-MZ'):item.createdAt?new Date(item.createdAt).toLocaleDateString('pt-MZ'):'';
    card.append(title,desc,meta);container.append(card);
  });
  const empty=type==='project'?$('#projectsEmpty'):$('#filesEmpty');
  empty.hidden=items.length>0;
}
async function loadProjects(){
  if(!apiConfigured())return;
  try{const data=await services.projects();renderResources($('#projectList'),data.items||[], 'project');}
  catch{toast('Não foi possível carregar os projetos.');}
}
async function loadFiles(){
  if(!apiConfigured())return;
  try{const data=await services.files();renderResources($('#fileList'),data.items||[], 'file');}
  catch{toast('Não foi possível carregar a biblioteca.');}
}
$('#createProject').addEventListener('click',()=>{$('#projectModal').hidden=false;$('#projectName').focus();});
if($('#closeProjectModal')) $('#closeProjectModal').addEventListener('click',()=>$('#projectModal').hidden=true);
if($('#projectModal')) $('#projectModal').addEventListener('click',e=>{if(e.target.id==='projectModal')$('#projectModal').hidden=true;});
$('#projectForm').addEventListener('submit',async e=>{
  e.preventDefault();if(!apiConfigured()){toast('Não foi possível criar o projeto neste momento.');return;}
  const submit=$('button[type="submit"]',e.currentTarget);submit.disabled=true;
  const payload={name:$('#projectName').value.trim(),description:$('#projectDescription').value.trim(),type:$('#projectType').value};
  try{await services.createProject(payload);$('#projectModal').hidden=true;e.currentTarget.reset();toast('Projeto criado.');loadProjects();}
  catch(err){toast(err.message||'Não foi possível criar o projeto.');}
  finally{submit.disabled=false;}
});
$('#libraryUpload').addEventListener('change',async e=>{
  const chosen=[...e.target.files];if(!chosen.length)return;
  if(!apiConfigured()){toast('Não foi possível enviar os ficheiros neste momento.');e.target.value='';return;}
  for(const file of chosen){
    if(file.size>APP.maxFileBytes){toast(`${file.name}: o ficheiro ultrapassa 10 MB.`);continue;}
    const form=new FormData();form.append('file',file);
    try{await services.uploadFile(form);toast(`${file.name}: envio concluído.`);}
    catch(err){toast(err.message||`Não foi possível enviar ${file.name}.`);}
  }
  e.target.value='';loadFiles();
});

async function loadPlans(){
  if(!apiConfigured())return;
  try{
    const data=await services.plans();
    (data.plans||[]).forEach(plan=>{
      const card=$(`.plan-select[data-plan="${plan.id}"]`)?.closest('.plan-card');
      if(card&&plan.active===false)card.classList.add('inactive-plan');
    });
  }catch{}
}
function selectPlan(planId){
  selectedPlan=PLANS.find(p=>p.id===planId);if(!selectedPlan)return;
  $('.plan-card').forEach(card=>{
    const active=card.querySelector('.plan-select')?.dataset.plan===planId;
    card.classList.toggle('selected-plan',active);
    card.setAttribute('aria-pressed',String(active));
  });
  $('#paymentSummary').innerHTML=`<div><span>Plano selecionado</span><b>${selectedPlan.name}</b></div><div><span>Valor total</span><b>${selectedPlan.price} MT</b></div><div><span>Duração</span><b>${selectedPlan.validity}</b></div>`;
  $('#paymentResult').textContent='';
  $('#paymentPanel').hidden=false;
  $('#paymentPanel').scrollIntoView({behavior:'smooth',block:'center'});
  $('#paymentPhone').focus({preventScroll:true});
}
$('.plan-card').forEach(card=>{
  const button=card.querySelector('.plan-select');
  if(!button)return;
  card.tabIndex=0;card.setAttribute('role','button');card.setAttribute('aria-label',`Selecionar plano ${button.dataset.plan}`);
  card.addEventListener('click',event=>{
    if(event.target.closest('button,a,input'))return;
    selectPlan(button.dataset.plan);
  });
  card.addEventListener('keydown',event=>{
    if(event.target!==card)return;
    if(event.key==='Enter'||event.key===' '){event.preventDefault();selectPlan(button.dataset.plan);}
  });
  button.addEventListener('click',()=>selectPlan(button.dataset.plan));
});
$('#closePayment').addEventListener('click',()=>$('#paymentPanel').hidden=true);
$('#createPayment').addEventListener('click',async()=>{
  const phone=$('#paymentPhone').value.trim();
  if(!selectedPlan){toast('Seleciona um plano primeiro.');return;}
  if(!/^(?:\+?258)?\s?8[2-7]\d{7}$/.test(phone.replace(/[\s-]/g,''))){toast('Introduz um número M-Pesa válido de Moçambique.');return;}
  if(!apiConfigured()){toast('Não foi possível iniciar o pagamento neste momento.');return;}
  const button=$('#createPayment');button.disabled=true;$('#paymentResult').textContent='A criar o pedido de pagamento…';
  try{
    const result=await services.createPayment({planId:selectedPlan.id,method:'mpesa',phoneNumber:phone});
    const payment=result.payment||result;
    $('#paymentResult').textContent=`Pedido ${payment.reference||payment.id||''} criado. Estado: ${payment.status||'pendente'}.`;
  }catch(err){$('#paymentResult').textContent=err.message||'Não foi possível criar o pedido de pagamento.';}
  finally{button.disabled=false;}
});

async function loadGoogleIdentity(){
  if(!APP.googleClientId)throw new Error('Não foi possível iniciar a autenticação neste momento.');
  if(window.google?.accounts?.id)return;
  if(!googleScriptPromise)googleScriptPromise=new Promise((resolve,reject)=>{
    const script=document.createElement('script');script.src='https://accounts.google.com/gsi/client';script.async=true;script.defer=true;
    script.onload=resolve;script.onerror=()=>reject(new Error('Não foi possível carregar o serviço de autenticação.'));document.head.append(script);
  });
  await googleScriptPromise;
}
$('#googleSignIn').addEventListener('click',async()=>{
  const button=$('#googleSignIn');button.disabled=true;
  try{
    await loadGoogleIdentity();
    window.google.accounts.id.initialize({client_id:APP.googleClientId,callback:async response=>{
      try{await services.googleAuth(response.credential);toast('Sessão iniciada.');accountModal(false);refreshAccount();}
      catch(err){toast(err.message||'Não foi possível iniciar sessão.');}
    }});
    window.google.accounts.id.prompt();
  }catch(err){toast(err.message);}
  finally{button.disabled=false;}
});

const hash=location.hash.slice(1);navigate(pageNames[hash]?hash:'chat');
checkHealth();refreshAccount();
console.info(`${APP.name} ${APP.version} · interface inicializada`);

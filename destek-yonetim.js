/* V903 — Support admin: session-scoped login, all data from authenticated Edge function. */
(function(){
'use strict';const g=id=>document.getElementById(id),cfg=window.CN_SUPPORT_CONFIG||{};
const ready=!!(cfg.url&&cfg.publishableKey&&/^https:\/\/[^/]+\.supabase\.co\/?$/.test(cfg.url));
const base=(cfg.url||'').replace(/\/$/,''),apiUrl=base+'/functions/v1/'+(cfg.functionName||'support-api');
let credentials=null,tickets=[],active=null,filter='all',poll=null;
const key='cn_support_v903_admin_session';
function show(id){['setup','login','work'].forEach(x=>g(x).hidden=x!==id);}
function status(text,error,login){let el=g(login?'loginMessage':'workMessage');el.textContent=text||'';el.classList.toggle('error',!!error);}
function niceDate(s){if(!s)return'';let d=new Date(s);return isNaN(d)?'':d.toLocaleString('tr-TR',{dateStyle:'short',timeStyle:'short'});}
async function req(endpoint,body,token){let response=await fetch(base+endpoint,{method:'POST',headers:{'Content-Type':'application/json','apikey':cfg.publishableKey,...(token?{'Authorization':'Bearer '+token}:{})},body:JSON.stringify(body)});let data={};try{data=await response.json();}catch(e){}if(!response.ok||data.ok===false)throw new Error(data.error||data.msg||data.error_description||data.message||'Sunucu hatası');return data;}
async function api(action,data){if(!credentials?.access_token)throw new Error('Oturum açmanız gerekiyor.');try{return await req('/functions/v1/'+(cfg.functionName||'support-api'),{action,...data},credentials.access_token);}catch(e){if(/401|Oturum|yetki|yetkili|Unauthorized|JWT|expired/i.test(e.message)){await refreshAuth();return req('/functions/v1/'+(cfg.functionName||'support-api'),{action,...data},credentials.access_token);}throw e;}}
function saveSession(v){credentials=v;try{sessionStorage.setItem(key,JSON.stringify(v));}catch(_e){/* Oturum bu sekmede bellekte kalır. */}}
function resetSession(){credentials=null;active=null;try{sessionStorage.removeItem(key);}catch(_e){}g('logout').hidden=true;g('adminIdentity').textContent='Personel girişi gerekli';if(poll)clearInterval(poll);show('login');}
async function refreshAuth(){if(!credentials?.refresh_token){resetSession();throw new Error('Oturum sona erdi.');}try{let data=await req('/auth/v1/token?grant_type=refresh_token',{refresh_token:credentials.refresh_token});saveSession(data);}
catch(e){resetSession();throw new Error('Oturum süresi doldu; yeniden giriş yapın.');}}
async function start(){show('work');g('logout').hidden=false;g('adminIdentity').textContent=credentials.user?.email||'Yetkili personel';try{await listTickets();}catch(e){status(e.message,true);if(/yetkili|yetki|Unauthorized/i.test(e.message))resetSession();}if(poll)clearInterval(poll);poll=setInterval(()=>{if(!document.hidden)listTickets(true);},30000);}
function badge(s){return s==='answered'?'Yanıtlandı':s==='closed'?'Kapatıldı':'Bekliyor';}
function pillClass(s){return s==='answered'?'pill answered':s==='closed'?'pill closed':'pill';}
async function listTickets(silent){try{const data=await api('agent_list',{});tickets=data.tickets||[];const totals=data.totals||{};
 ['all','waiting','answered','closed'].forEach(x=>{const id=x[0].toUpperCase()+x.slice(1);g('stat'+id).textContent=totals[x]??'—';});
 drawList();if(!silent)status('Gelen talepler güncellendi.');}
 catch(e){status(e.message,true);}}
function drawList(){const search=g('search').value.trim().toLocaleLowerCase('tr');const host=g('ticketList');host.replaceChildren();
 const visible=tickets.filter(t=>(filter==='all'||t.status===filter)&&(!search||(t.subject||'').toLocaleLowerCase('tr').includes(search)||(t.id||'').toLocaleLowerCase('tr').includes(search)));
 if(!visible.length){let p=document.createElement('p');p.className='empty';p.textContent='Bu filtreye uygun talep bulunamadı.';host.append(p);return;}
 visible.forEach(t=>{let button=document.createElement('button');button.className='item '+(active===t.id?'selected':'');button.type='button';button.setAttribute('role','listitem');
 let a=document.createElement('div'),h=document.createElement('h3'),p=document.createElement('p');h.textContent=t.subject;p.textContent='#'+t.id.slice(0,8).toUpperCase()+' · '+niceDate(t.updated_at);a.append(h,p);
 let chip=document.createElement('span');chip.className=pillClass(t.status);chip.textContent=badge(t.status);button.append(a,chip);button.addEventListener('click',()=>openTicket(t.id));host.append(button);});}
async function openTicket(id){active=id;drawList();g('noSelection').hidden=true;g('selectedTicket').hidden=false;g('messages').replaceChildren();try{const data=await api('agent_get',{ticket_id:id});renderTicket(data);}catch(e){status(e.message,true);}}
function renderTicket(data){let t=data.ticket;g('selectedId').textContent='#'+t.id.slice(0,8).toUpperCase()+' · '+niceDate(t.created_at);g('selectedSubject').textContent=t.subject;
 let chip=g('selectedStatus');chip.className=pillClass(t.status);chip.textContent=badge(t.status);const host=g('messages');host.replaceChildren();
 (data.messages||[]).forEach(m=>{let b=document.createElement('div');b.className='bubble '+(m.sender==='agent'?'agent':'visitor');const body=document.createElement('div');body.textContent=m.body;
 let meta=document.createElement('small');meta.textContent=(m.sender==='agent'?'Klinik':'Ziyaretçi')+' · '+niceDate(m.created_at);b.append(body,meta);host.append(b);});host.scrollTop=host.scrollHeight;}
g('loginForm').addEventListener('submit',async e=>{e.preventDefault();let button=g('loginBtn');button.disabled=true;status('Giriş kontrol ediliyor…',false,true);
 try{let data=await req('/auth/v1/token?grant_type=password',{email:g('email').value.trim(),password:g('password').value});saveSession(data);g('password').value='';await start();}catch(err){status('Giriş yapılamadı: '+err.message,true,true);}finally{button.disabled=false;}});
g('logout').addEventListener('click',()=>{resetSession();status('Oturum kapatıldı.',false,true);});
g('refreshList').addEventListener('click',()=>listTickets());g('search').addEventListener('input',drawList);
document.querySelectorAll('[data-filter]').forEach(button=>button.addEventListener('click',()=>{filter=button.dataset.filter;document.querySelectorAll('[data-filter]').forEach(b=>b.classList.toggle('active',b===button));drawList();}));
g('replyForm').addEventListener('submit',async e=>{e.preventDefault();if(!active)return;const body=g('replyBody').value.trim();if(body.length<2)return status('Yanıt en az 2 karakter olmalıdır.',true);
 g('replyButton').disabled=true;try{const data=await api('agent_reply',{ticket_id:active,body});g('replyBody').value='';renderTicket(data);await listTickets(true);status('Yanıt gönderildi ve talep yanıtlandı olarak işaretlendi.');}
 catch(err){status(err.message,true);}finally{g('replyButton').disabled=false;}});
[['markWaiting','waiting'],['markAnswered','answered'],['markClosed','closed']].forEach(([id,s])=>g(id).addEventListener('click',async()=>{if(!active)return;try{let data=await api('agent_status',{ticket_id:active,status:s});renderTicket(data);await listTickets(true);status('Talep durumu güncellendi.');}catch(e){status(e.message,true);}}));
if(!ready){show('setup');return;}
try{credentials=JSON.parse(sessionStorage.getItem(key)||'null');}catch(_e){}
if(credentials?.access_token){start();}else show('login');
})();

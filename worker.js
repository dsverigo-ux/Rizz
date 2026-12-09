
const ORIGIN="https://dsverigo-ux.github.io";
const CORS={"Access-Control-Allow-Origin":ORIGIN,"Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type","Vary":"Origin","Cache-Control":"no-store"};
const json=(data,status=200,headers={})=>Response.json(data,{status,headers:{"Cache-Control":"no-store",...headers}});
const enc=new TextEncoder();
async function hmac(key,message){
 const k=await crypto.subtle.importKey("raw",typeof key==="string"?enc.encode(key):key,{name:"HMAC",hash:"SHA-256"},false,["sign"]);
 return new Uint8Array(await crypto.subtle.sign("HMAC",k,enc.encode(message)));
}
async function verifiedUser(raw,token){
 if(typeof raw!=="string"||raw.length>20000||!token)return null;
 const p=new URLSearchParams(raw),hash=p.get("hash"),date=Number(p.get("auth_date"));
 if(!/^[a-f0-9]{64}$/i.test(hash||"")||!Number.isFinite(date)||date<Date.now()/1000-86400||date>Date.now()/1000+60)return null;
 p.delete("hash");if(new Set(p.keys()).size!==[...p.keys()].length)return null;
 const check=[...p.entries()].sort(([a],[b])=>a<b?-1:a>b?1:0).map(([k,v])=>k+"="+v).join("\n");
 const actual=Array.from(await hmac(await hmac("WebAppData",token),check),b=>b.toString(16).padStart(2,"0")).join("");
 let diff=0;for(let j=0;j<64;j++)diff|=actual.charCodeAt(j)^hash.toLowerCase().charCodeAt(j);if(diff)return null;
 try{const u=JSON.parse(p.get("user"));if(!Number.isSafeInteger(u.id)||u.id<=0)return null;return {id:String(u.id),name:[u.first_name,u.last_name].filter(Boolean).join(" ").slice(0,200),username:String(u.username||"").slice(0,100)}}catch{return null}
}
function store(env){return env.RSVP.get(env.RSVP.idFromName("corporate-2026-12-18"))}
export class RsvpStore{
 constructor(ctx){this.sql=ctx.storage.sql;this.sql.exec("CREATE TABLE IF NOT EXISTS responses (id TEXT PRIMARY KEY, name TEXT NOT NULL, username TEXT NOT NULL, answer TEXT NOT NULL CHECK(answer IN ('yes','no')), created_at TEXT NOT NULL)")}
 async fetch(request){const path=new URL(request.url).pathname;
 if(path==="/stats"){const rows=this.sql.exec("SELECT name, username, answer, created_at FROM responses ORDER BY created_at ASC").toArray();const yes=rows.filter(r=>r.answer==="yes").length;return json({yes,no:rows.length-yes,total:rows.length,rows})}
 if(path!=="/answer")return json({error:"not found"},404);
 const {user,answer}=await request.json();if(answer)this.sql.exec("INSERT OR IGNORE INTO responses (id,name,username,answer,created_at) VALUES (?,?,?,?,?)",user.id,user.name,user.username,answer,new Date().toISOString());
 const row=this.sql.exec("SELECT answer FROM responses WHERE id=?",user.id).toArray()[0];return json({ok:true,answer:row?.answer??null})
 }
}
const ADMIN_HTML='<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>RIZZ — ответы</title><style>body{font:16px system-ui;max-width:760px;margin:40px auto;padding:24px;color:#111;background:#fff}h1{font-size:34px;letter-spacing:-1px}input,button{font:inherit;padding:12px;border:1px solid #ccc}button{background:#111;color:#fff;cursor:pointer}form{display:flex;flex-wrap:wrap;gap:8px}table{width:100%;border-collapse:collapse;font-size:14px}td,th{text-align:left;padding:9px 5px;border-bottom:1px solid #ddd;overflow-wrap:anywhere}#summary{font-size:20px}</style><small>RIZZ / ADMIN</small><h1>Ответы гостей</h1><form id="form"><input id="secret" type="password" placeholder="Ключ доступа" autocomplete="off" required><button>Показать / обновить</button></form><p id="summary" role="status"></p><table hidden id="table"><thead><tr><th>Гость</th><th>Ответ</th><th>Время (МСК)</th></tr></thead><tbody></tbody></table><script>document.getElementById("form").addEventListener("submit",async e=>{e.preventDefault();const s=document.getElementById("secret"),out=document.getElementById("summary"),t=document.getElementById("table"),body=t.querySelector("tbody");t.hidden=true;body.replaceChildren();out.textContent="Загрузка…";try{const r=await fetch("/stats",{method:"POST",headers:{Authorization:"Bearer "+s.value},cache:"no-store"});if(!r.ok)throw Error(r.status===403?"Неверный ключ.":"Не удалось получить ответы.");const d=await r.json();out.textContent="Да: "+d.yes+"  /  Нет: "+d.no+"  /  Всего: "+d.total;for(const row of d.rows){const tr=document.createElement("tr");for(const value of [row.name+(row.username?" (@"+row.username+")":""),row.answer==="yes"?"Да":"Нет",new Date(row.created_at).toLocaleString("ru-RU",{timeZone:"Europe/Moscow"})]){const td=document.createElement("td");td.textContent=value;tr.append(td)}body.append(tr)}t.hidden=false}catch(err){out.textContent=err.message}});</script></html>';
const ADMIN_HEADERS={"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store","Referrer-Policy":"no-referrer","X-Frame-Options":"DENY","X-Content-Type-Options":"nosniff","Content-Security-Policy":"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"};
const APP="https://dsverigo-ux.github.io/Rizz/";
export default {
 async fetch(request,env){
  const path=new URL(request.url).pathname;

  if(path==="/health"&&request.method==="GET")return json({rsvp:!!(env.RSVP&&env.BOT_TOKEN),version:1},env.RSVP&&env.BOT_TOKEN?200:503);
  if(path==="/rsvp"){
   if(request.headers.get("Origin")!==ORIGIN)return json({error:"forbidden"},403,{});
   if(request.method==="OPTIONS")return new Response(null,{status:204,headers:CORS});
   if(request.method!=="POST")return json({error:"method"},405,CORS);
   if(!env.RSVP||!env.BOT_TOKEN)return json({error:"not configured"},503,CORS);
   try{const {initData,answer}=await request.json();if(answer!==null&&answer!=="yes"&&answer!=="no")return json({error:"answer"},400,CORS);
    const user=await verifiedUser(initData,env.BOT_TOKEN);if(!user)return json({error:"unauthorized"},401,CORS);
    const r=await store(env).fetch("https://rsvp.internal/answer",{method:"POST",body:JSON.stringify({user,answer})});return new Response(r.body,{status:r.status,headers:{"Content-Type":"application/json",...CORS}});
   }catch{return json({error:"save failed"},500,CORS)}
  }
  if(path==="/admin"&&request.method==="GET")return new Response(ADMIN_HTML,{headers:ADMIN_HEADERS});
  if(path==="/stats"&&request.method==="POST"){const secret=env.ADMIN_SECRET||env.WEBHOOK_SECRET;if(!secret||request.headers.get("Authorization")!=="Bearer "+secret)return json({error:"forbidden"},403);if(!env.RSVP)return json({error:"not configured"},503);return store(env).fetch("https://rsvp.internal/stats")}

  if(path==="/activate" && request.method==="GET") return new Response("<!doctype html><html lang=\"ru\"><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>RIZZ — подключение</title><style>body{font:16px system-ui;margin:0;color:#111;background:#fff}main{max-width:420px;margin:12vh auto;padding:24px}h1{font-size:34px;letter-spacing:-1px}input,button{box-sizing:border-box;width:100%;padding:16px;font:inherit;border:1px solid #ccc;border-radius:4px}button{background:#111;color:#fff;margin-top:12px}p{line-height:1.5}#result{white-space:pre-wrap}</style><main><small>RIZZ / ADMIN</small><h1>Подключить бота</h1><p>Введите WEBHOOK_SECRET из настроек Cloudflare. Не токен бота.</p><form id=\"form\"><input id=\"secret\" type=\"password\" placeholder=\"WEBHOOK_SECRET\" required autocomplete=\"off\" autocapitalize=\"off\" spellcheck=\"false\"><button>Подключить бота ↗</button></form><p id=\"result\" role=\"status\"></p></main><script>document.getElementById('form').addEventListener('submit',async e=>{e.preventDefault();const s=document.getElementById('secret'),b=e.currentTarget.querySelector('button'),out=document.getElementById('result');b.disabled=true;out.textContent='Подключение…';try{const r=await fetch('/setup',{method:'POST',headers:{Authorization:'Bearer '+s.value},cache:'no-store'});const d=await r.json().catch(()=>null);out.textContent=r.ok&&d?.ok?'Бот подключён. Откройте Telegram и отправьте /start.':r.status===403?'Неверный секрет.':r.status===503?'Не настроен BOT_TOKEN.':'Ошибка подключения: '+r.status;if(r.ok&&d?.ok)s.value='';}catch{out.textContent='Ошибка сети. Попробуйте снова.'}finally{b.disabled=false}});</script></html>",{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store","Referrer-Policy":"no-referrer","X-Frame-Options":"DENY","X-Content-Type-Options":"nosniff","Content-Security-Policy":"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"}});
  if(path==="/setup" && request.method==="POST"){
   if(!env.WEBHOOK_SECRET || request.headers.get("Authorization")!=="Bearer "+env.WEBHOOK_SECRET) return new Response("Forbidden",{status:403});
   if(!env.BOT_TOKEN) return new Response("Missing BOT_TOKEN",{status:503});
   const r=await fetch("https://api.telegram.org/bot"+env.BOT_TOKEN+"/setWebhook",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({url:"https://rizz-bot.ds-verigo.workers.dev/webhook",secret_token:env.WEBHOOK_SECRET,allowed_updates:["message"]})});
   return new Response(await r.text(),{status:r.status,headers:{"Content-Type":"application/json"}});
  }
  if(path!=="/webhook") return new Response("RIZZ Bot online");
  if(request.method!=="POST") return new Response("Method not allowed",{status:405});
  if(!env.WEBHOOK_SECRET || request.headers.get("X-Telegram-Bot-Api-Secret-Token")!==env.WEBHOOK_SECRET) return new Response("Forbidden",{status:403});
  if(!env.BOT_TOKEN) return new Response("Not configured",{status:503});
  const update=await request.json(); const msg=update.message;
  if(msg?.chat?.type==="private" && /^\/start(?:@\w+)?(?:\s|$)/.test(msg.text||"")){
   const r=await fetch("https://api.telegram.org/bot"+env.BOT_TOKEN+"/sendMessage",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({chat_id:msg.chat.id,text:"Чак Норрис уже подтвердил участие.\n\nТеперь твоя очередь.",reply_markup:{inline_keyboard:[[{text:"Открыть приглашение ↗",web_app:{url:APP}}]]}})});
   if(!r.ok) return new Response("Telegram error",{status:502});
  }
  return new Response("OK");
 }
};
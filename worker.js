const APP="https://dsverigo-ux.github.io/Rizz/";
export default {
 async fetch(request,env){
  const path=new URL(request.url).pathname;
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
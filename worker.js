const APP="https://dsverigo-ux.github.io/Rizz/";
export default {
 async fetch(request,env){
  const path=new URL(request.url).pathname;
  if(path==="/setup" && request.method==="POST"){
   if(!env.WEBHOOK_SECRET || request.headers.get("Authorization")!=="Bearer "+env.WEBHOOK_SECRET) return new Response("Forbidden",{status:403});
   if(!env.BOT_TOKEN) return new Response("Missing BOT_TOKEN",{status:503});
   const r=await fetch("https://api.telegram.org/bot"+env.BOT_TOKEN+"/setWebhook",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({url:new URL("/webhook",request.url).href,secret_token:env.WEBHOOK_SECRET,allowed_updates:["message"]})});
   return new Response(await r.text(),{status:r.status,headers:{"Content-Type":"application/json"}});
  }
  if(path!=="/webhook") return new Response("RIZZ Bot online");
  if(request.method!=="POST") return new Response("Method not allowed",{status:405});
  if(!env.WEBHOOK_SECRET || request.headers.get("X-Telegram-Bot-Api-Secret-Token")!==env.WEBHOOK_SECRET) return new Response("Forbidden",{status:403});
  if(!env.BOT_TOKEN) return new Response("Not configured",{status:503});
  const update=await request.json(); const msg=update.message;
  if(msg?.chat?.type==="private" && /^\/start(?:@\w+)?(?:\s|$)/.test(msg.text||"")){
   const r=await fetch("https://api.telegram.org/bot"+env.BOT_TOKEN+"/sendMessage",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({chat_id:msg.chat.id,text:"18 декабря. 19:00.\n\nЕсть планы?",reply_markup:{inline_keyboard:[[{text:"Открыть приглашение ↗",web_app:{url:APP}}]]}})});
   if(!r.ok) return new Response("Telegram error",{status:502});
  }
  return new Response("OK");
 }
};
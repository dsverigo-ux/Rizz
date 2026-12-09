(()=>{
 const tg=window.Telegram?.WebApp, initData=tg?.initData;
 if(!initData)return; // ordinary browser is a design preview, not a vote
 const api="https://rizz-bot.ds-verigo.workers.dev/rsvp";
 const actions=document.querySelector(".actions"),links=[...actions.querySelectorAll("a.choice")];
 const status=document.createElement("p");
 status.setAttribute("role","status");status.setAttribute("aria-live","polite");
 status.style.cssText="font-size:13px;color:#777;margin:12px 0 0";status.hidden=true;actions.after(status);
 let busy=false,confirmed=null;
 function message(text){status.textContent=text;status.hidden=!text}
 function setBusy(v){busy=v;for(const link of links)link.setAttribute("aria-disabled",String(v))}
 function resetHash(){if(location.hash)history.replaceState(null,"",location.pathname+location.search)}
 function show(answer){if(answer!=="yes"&&answer!=="no")return false;confirmed=answer;message("");location.replace("#"+answer);return true}
 async function call(answer){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
  try{
   const r=await fetch(api,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({initData,answer}),cache:"no-store",signal:controller.signal});
   if(!r.ok||!r.headers.get("content-type")?.includes("application/json"))throw Error("save failed");
   const result=await r.json();if(result.ok!==true)throw Error("save failed");return result;
  }finally{clearTimeout(timer)}
 }
 resetHash();
 window.addEventListener("hashchange",()=>{if(confirmed){if(location.hash!=="#"+confirmed)location.replace("#"+confirmed)}else resetHash()});
 for(const link of links)link.addEventListener("click",async e=>{
  e.preventDefault();if(busy||confirmed)return;
  setBusy(true);message("Сохраняем ответ…");
  try{const r=await call(link.hash.slice(1));if(!show(r.answer))throw Error("missing answer")}
  catch{message("Ответ пока не сохранён. Нажмите ещё раз.")}
  finally{setBusy(false)}
 });
 // Restore previous vote on re-open without creating a new record.
 setBusy(true);
 call(null).then(r=>show(r.answer)).catch(()=>{}).finally(()=>setBusy(false));
})();
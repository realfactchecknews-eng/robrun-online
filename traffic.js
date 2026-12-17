(()=>{
 if(location.protocol!=='https:'||navigator.globalPrivacyControl||navigator.doNotTrack==='1')return
 const params=new URLSearchParams(location.search)
 const hosts={telegram:['t.me','telegram.org'],steam:['steamcommunity.com','steampowered.com'],discord:['discord.com','discord.gg'],vk:['vk.com','vk.ru'],youtube:['youtube.com','youtu.be'],tiktok:['tiktok.com'],google:['google.com','google.ru'],yandex:['ya.ru','yandex.com','yandex.ru']}
 let source=params.get('utm_source')?.toLowerCase(),host=''
 try{host=new URL(document.referrer).hostname}catch{}
 if(!Object.hasOwn(hosts,source)){
 if(host===location.hostname)return
 source=window.Telegram?.WebApp?.initData?'telegram':Object.keys(hosts).find(k=>hosts[k].some(h=>host===h||host.endsWith('.'+h)))||(host?'other':'direct')
 }
 const section=document.body.dataset.topic||({areas:'map',trade:'barter',sets:'collections',scan:'scanner',items:'items',farm:'farm',servers:'servers'})[params.get('tab')]||'home'
 function count(event){fetch('https://robrun-reminders.realfactchecknews.workers.dev/count',{method:'POST',body:source+'|'+section+'|'+event,keepalive:true,referrerPolicy:'no-referrer',credentials:'omit'}).catch(()=>{})}
 count('open')
 document.addEventListener('click',e=>{const a=e.target.closest('a');if(a?.hostname==='t.me')count('bot');else if(a?.hasAttribute('data-open'))count('app')})
})()
;(()=>{
 if(location.hostname!=='xn--80ab1bbjc.online'||location.protocol!=='https:'||window.top!==window||window.Telegram?.WebApp?.initData||/tgWebApp/i.test(location.href)||navigator.globalPrivacyControl||navigator.doNotTrack==='1')return
 const id=115172305,key='rr-analytics-choice'
 let choice
 try{choice=localStorage.getItem(key)}catch{return}
 function start(){
  if(window.ym)return
  const ym=window.ym=function(){(ym.a=ym.a||[]).push(arguments)}
  ym.l=Date.now()
  ym(id,'init',{webvisor:false,clickmap:false,trackLinks:false,accurateTrackBounce:true,sendTitle:true})
  const js=document.createElement('script')
  js.async=true;js.src='https://mc.yandex.ru/metrika/tag.js?id='+id
  document.head.append(js)
 }
 const box=document.createElement('aside')
 box.style.cssText='position:fixed;bottom:calc(84px + env(safe-area-inset-bottom));right:12px;width:min(385px,calc(100vw - 24px));padding:14px;border:1px solid #51565e;background:#1d2029;color:#fff;z-index:1000;border-radius:16px;font:14px/1.4 system-ui;box-shadow:0 6px 24px #0005'
 box.innerHTML='Разрешить Яндекс Метрику? Она использует cookie, чтобы показать, откуда приходят игроки. <a style="color:#c4fc50" href="/privacy.html">Подробнее</a><div style="display:flex;gap:8px;margin-top:12px"><button type="button">Отклонить</button><button type="button">Разрешить</button></div>'
 box.querySelectorAll('button').forEach((b,i)=>{
  b.style.cssText='border:0;border-radius:10px;font:600 14px system-ui;min-height:40px;flex:1;background:'+(i?'#c4fc50;color:#131512':'#363b47;color:white')
  b.onclick=()=>{
   try{localStorage.setItem(key,i?'yes':'no')}catch{}
   box.hidden=true
   if(i)start();else if(window.ym)location.reload()
  }
 })
 box.hidden=!!choice
 document.body.append(box)
 const reset=document.createElement('button')
 reset.textContent='Настройки аналитики'
 reset.style.cssText='display:block;background:none;border:0;color:#b5bbca;padding:12px;margin:auto;font:14px system-ui;cursor:pointer'
 reset.onclick=()=>{box.hidden=false}
 document.querySelector('footer')?.append(reset)
 if(choice==='yes')start()
})()

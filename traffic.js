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

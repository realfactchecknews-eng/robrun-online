// Run from the repository root with node scripts/catalog.cjs. Read trusted app constants only.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const read=f=>fs.readFileSync(f,'utf8'), write=(f,s)=>fs.writeFileSync(f,s)
const src=read('index.html')
function part(a,b){
  const i=src.indexOf(a),j=src.indexOf(b,i+1)
  assert(i>=0&&j>i,a)
  return src.slice(i,j)
}
const data=vm.runInNewContext([
  ...['data.js','guide.js','poi.js'].map(read),
  part('const atlas=','let mapId'),part('const findBush=','\n'),
  part('const landmarks=','let district='),part('const sections=','let branch='),
  part('const subjectNotes=','function itemText'),part('const effects=','function studyInfo'),
  part('const isShotgun=','const gLabels='),part('const metricNames=','const remaining='),part('const sets=',',iconVectors='),
  part('const exchanges=','const itemName='),part('const recipes=','const owned='),
  part('const possibleLoot=','for(const [id,indexes]'),
  '({isShotgun,goods,facts,tree,weapons,poi,atlas,landmarks,districts,sections,cars,subjectNotes,categoryNotes,effects,metricNames,modelNode,modelPrice,bonusNames,recipes,possibleLoot,extraLoot,findBush})'
].join(';\n'))
const {isShotgun,goods,facts,tree,weapons,poi,atlas,landmarks,districts,sections,cars,subjectNotes,categoryNotes,effects,metricNames,modelNode,modelPrice,bonusNames,recipes,possibleLoot,extraLoot,findBush}=data
const entries=new Map(), byId=id=>entries.get(id)
function add(id,name,cat,attrs={}){
  if(!id)return
  if(!byId(id))entries.set(id,{id,name,cat})
  Object.assign(byId(id),attrs)
}
goods.forEach((g,i)=>add(g[6],g[0],g[2],{g,i}))
tree.forEach((t,j)=>add(t[0],t[1],sections[t[2]],{t,j,name:t[1]}))
weapons.forEach((w,k)=>add(modelNode(w)?.[0]||w[0],w[1],'Оружие',{w,k,name:w[1]}))
const fix=id=>/^car_parts_\d+$/.test(id)?id.replace('car_parts_','car_parts_parts_'):id
for(const p of poi){
  for(const [name,n,id] of p[5])add(id,bonusNames[id]||name,'Для доступа')
  for(const a of p[6]){a[1]=fix(a[1]);add(a[1],a[0],'Добыча')}
}
for(const r of recipes){
  if(r.tier===4)add(r.icon,r.name,'Бартер')
  for(const [id] of r.parts)add(id,bonusNames[id]||({police_badge_1:'Жетон сержанта'})[id],'Для обмена')
}
for(const [id,ids] of Object.entries({...extraLoot,...possibleLoot,cargo_bush_growing_1:findBush}))
  for(const i of ids)if(!poi[i][6].some(a=>a[1]===id))poi[i][6].push([byId(id).name,id])
const all=[...entries.values()]
const root='https://xn--80ab1bbjc.online'
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const num=n=>Number(n).toLocaleString('ru-RU'), money=n=>'$'+num(n)
const abc=Object.fromEntries([...'абвгдеёжзийклмнопрстуфхцчшщъыьэюя'].map((l,i)=>[l,'a b v g d e yo zh z i y k l m n o p r s t u f kh ts ch sh sch _ y _ e yu ya'.split(' ')[i]]))
const slug=s=>s.toLowerCase().replace(/[а-яё]/g,c=>abc[c]).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')
function distinguish(list){
  for(const a of list)a.title=a.name
  for(const hint of ['hint','cat','number']){
    const dup=list.filter(a=>list.some(b=>a!==b&&a.title===b.title))
    for(const a of dup)if(a[hint]&&!a.title.includes(a[hint]))a.title+=' · '+a[hint]
  }
  const paths=new Set()
  for(const a of list){
    a.path='/'+a.hub+'/'+slug(a.title)+'/'
    if(paths.has(a.path))a.path=a.path.slice(0,-1)+'-'+a.number+'/'
    assert(!paths.has(a.path)&&!a.path.includes('//'),a.path)
    paths.add(a.path)
  }
}
const spots=poi.map(([map,x,y,name,sub,need,loot,,stats],i)=>({
  map,x,y,name,sub,need,loot,stats,i,hub:'locations',cat:atlas[map][0],
  hint:sub.includes(' · ')?sub.split(' · ')[0]:atlas[map][0],
  number:'№'+(1+poi.slice(0,i).filter(p=>p[0]===map&&p[3]===name).length)
}))

for(const a of all){
  if(a.id.startsWith('tattoo_set'))a.cat='Татуировки'
  a.hub=a.w?'weapons':'items'
  a.required=spots.filter(p=>p.need.some(v=>v[2]===a.id))
  a.found=spots.filter(p=>p.loot.some(v=>v[1]===a.id)||facts[a.id]?.loc?.includes(p.name))
  for(const p of a.found)if(!p.loot.some(v=>v[1]===a.id))p.loot.push([a.name,a.id])
  a.hint=a.required[0]?.title||a.g?.[3]||a.cat
  a.number='вариант '+(all.filter(b=>b.name===a.name&&b.cat===a.cat&&b.hint===a.hint).indexOf(a)+1)
}
distinguish([...all,...spots])
const groups={items:'Предметы',weapons:'Оружие',locations:'Локации'}
const link=(url,name)=>`<a href="${esc(url)}">${esc(name)}</a>`
const nav=Object.entries({...groups,map:'Карта',keys:'Ключи',barter:'Бартер',collections:'Коллекции',farm:'Кусты',scanner:'Сканер',servers:'Серверы',wipe:'Вайп'}).map(([k,v])=>link('/'+k+'/',v)).join('')
const pages=new Map(),titles=new Set()
function page(path,hub,title,desc,hero,body,action,label,art='',hidden=false){
  assert(!titles.has(title)&&!pages.has(path),title)
  titles.add(title)
  const url=root+path,heading=esc(title+' в ROB RUN'),summary=esc(desc)
  const crumbs=[['ROBRUN APP','/'],[groups[hub],'/'+hub+'/']]
  if(art||path!=='/'+hub+'/')crumbs.push([title,path])
  const schema={'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:crumbs.map(([name,p],i)=>({'@type':'ListItem',position:i+1,name,item:root+p}))}
  const html=`<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${heading} — ROBRUN APP</title><meta name="description" content="${summary}"><link rel="canonical" href="${url}">${hidden?'<meta name="robots" content="noindex,follow">':''}
<meta property="og:title" content="${heading}"><meta property="og:description" content="${summary}"><meta property="og:url" content="${url}"><meta property="og:type" content="article"><meta property="og:image" content="${root}/preview.png">
<link rel="stylesheet" href="/seo.css"><link rel="stylesheet" href="/catalog.css"><script type="application/ld+json">${JSON.stringify(schema).replaceAll('<','\\u003c')}</script><script defer src="/traffic.js"></script></head>
<body data-topic="${hub==='locations'?'map':'items'}"><header><a data-open class="logo" href="/">ROB<i>RUN</i> APP</a><a href="https://t.me/robrunapp_bot">В Telegram ↗</a></header>
<main><nav aria-label="Справочник">${Object.keys(groups).map(k=>link('/'+k+'/',groups[k])).join('')}</nav>
<section>${art}<small>${esc(hero)}</small><h1>${esc(title)}</h1><p>${esc(desc.replace(title+" в ROB RUN. ",""))}</p><a class="cta" data-open href="${esc(action)}">${esc(label)} →</a></section>
${body}<h2>Справочник ROB RUN</h2><nav>${nav}</nav></main><footer>Независимый справочник игроков · <a href="/privacy.html">Конфиденциальность</a></footer></body></html>\n`
  assert(!/undefined|NaN|\[object Object\]/.test(html),path)
  pages.set(path,{html,hidden})
}
function icon(a,big=false){
  const key=(a.t?.[0]||a.id).replace('car_parts_parts_','car_parts_').replace('CargoProductionWorkbenchUpgradeConverter1','cargo_production_workbench_upgrade_converter_1')
  if(key.startsWith('tattoo_set'))return ''
  const url=/^cargo_bush_(growing|mature)_1$/.test(key)?'assets/cargo/'+key.slice(6):'shared/items/'+key
  return `<img class="${big?'art':'icon'}" alt="" referrerpolicy="no-referrer" ${big?'':'loading="lazy"'} src="https://robrun.info/${url}.webp" onerror="this.onerror=()=>this.remove();this.src='https://robrunwiki.com/icons/${key}.png'">`
}
const row=(a,tag='')=>`<a class="row" href="${a.path}">${a.id?icon(a):''}<b>${esc(a.title)}</b><span>${esc(tag)} ↗</span></a>`
const block=(h,body)=>body?'<h2>'+esc(h)+'</h2>'+body:''
const stats=items=>items.length?'<dl>'+items.map(([l,v])=>'<div><dt>'+esc(l)+'</dt><dd>'+esc(v)+'</dd></div>').join('')+'</dl>':''
const itemLink=id=>link(byId(id).path,byId(id).title)
const price=a=>a.w?modelPrice(a.w):a.t?.[4]
const range=(g,q=1)=>money(g[4]*q)+(g[5]>g[4]?' – '+money(g[5]*q):'')
const blurb=a=>a.w?'Урон '+a.w[2]+' · '+money(price(a)):a.g?.[4]?money(a.g[4]):a.t?'Покупка '+money(price(a)):a.g?.[3]||''
const guess=(id,i)=>possibleLoot[id]?.includes(i)
const crop='cargo_bush_growing_1'
function recipeBox(a){
  const matches=recipes.filter(r=>!r.paused&&(r.parts.some(x=>x[0]===a.id)||r.tier===4&&r.icon===a.id))
  return block('Коллекции и бартер',matches.map(r=>{
    const trade=r.tier===4
    return `<article><h3>${trade?'Ленни · ':'Ящик · '}${esc(r.name)}</h3><p>${r.parts.map(([id,n])=>itemLink(id)+' × '+n).join(' + ')}${r.fee?' + '+money(r.fee):''}</p><p>${trade?'Мотель Ленни, дверь SALOON. Накопительные предметы нужно заполнить.':'Цена ящика '+money(r.price)+'. Разница с продажей по отдельности без бонусов '+money(r.gain)+'.'}</p><a data-open href="/?tab=${trade?'trade':'sets'}&amp;recipe=${r.i}">Проверить запас →</a></article>`
  }).join(''))
}
function mapHint(a){
  if(a.cat==='Грузы')return '<p>Проверь грузовые места отдельно от ячеек багажника. '+link('/locations/#map-2','Карта центра сбыта →')+'</p>'
  return ''
}
function study(a){
  if(!a.t)return ''
  const path=[]
  for(let b=a;b?.t;b=byId(b.t[7])){assert(!path.includes(b));path.unshift(b)}
  const years=Math.max(...path.map(b=>b.t[6]))
  const next=all.filter(b=>b.t?.[7]===a.id)
  return block('Изучение у Ленни','<p>Полный путь с нуля обойдётся в '+money(path.reduce((s,b)=>s+b.t[3],0))+' без покупки. '+(years?'Требуемый срок от '+years+' лет.':'')+'</p><ol>'+path.map(b=>'<li>'+(a===b?esc(a.title):itemLink(b.id))+' · '+money(b.t[3])+'</li>').join('')+'</ol><a class="tile" data-open href="/?tab=progress&amp;study='+a.j+'">Отметить изученные шаги →</a>')+block('Дальше по ветке',next.map(b=>row(b,money(b.t[3]))).join(''))
}
for(const a of all){
  const {w,g,t,id,cat,title,required,found}=a,f=facts[id]||{},bits=[],table=[]
  let details='',action='/?tab=items',label='Открыть инвентарь'
  if(g){
    action+='&entry='+a.i
    label='Открыть в приложении'
    if(g[4]!=null){
      bits.push((cat==='Грузы'?'Стоимость':'Цена у скупщика')+' за штуку '+range(g)+'.')
      table.push(['За штуку',range(g)])
      const size=f.sz?.[0]*f.sz?.[1]
      if(size>1)table.push(['За ячейку, от',money(Math.round(g[4]/size))])
      if(f.st>1)table.push(['За полную стопку',range(g,f.st)])
    }
    if(f.sz)table.push(['Размер',f.sz.join(' × ')])
    if(f.st)table.push(['В стопке',f.st+' шт.'])
    if(g[3])table.push(['Редкость',g[3]])
  }
  if(t){
    if(!g){action='/?tab=progress&study='+a.j;label='Открыть в дереве'}
    table.push(['Изучить этот шаг',money(t[3])],['Покупка',money(t[4])],['Поставки Ленни',t[5]?'Тир '+t[5]:'Старт'])
  }
  if(w){
    action='/?tab=weapons&compare='+a.k;label='Сравнить оружие'
    bits.push((isShotgun(w)?'Расчёт для 8 дробин по 9 урона. При полном попадании урон ':'Урон ')+w[2]+', в голову '+w[3]+'. Магазин на '+w[5]+' патр. Базовая цена '+money(price(a))+'.')
    details=block('Характеристики',stats(metricNames.map((name,i)=>[name,w[2+i]+['','',' выстр./мин',' патр.',' м',''][i]]))+'<p class="note">Данные для ROB RUN 0.7.0. Урон в секунду указан без перезарядки.'+(isShotgun(w)?' Оценка без брони и разброса. Для головы применён множитель 1,5 до округления.':'')+'</p>'+link('/?tab=weapons&model='+a.k,'Открыть модель в приложении →'))
    if(!t)table.push(['Покупка',money(price(a))])
    const family=all.filter(b=>b!==a&&b.w&&b.name.split(' Mk')[0]===a.name.split(' Mk')[0])
    details+=block('Другие версии',family.map(b=>row(b,'Магазин '+b.w[5]+' · '+b.w[6]+' м')).join(''))
  }else{
    if(required.length)bits.push('Где пригодится — '+required.slice(0,2).map(p=>p.title).join(', ')+'.')
    const known=found.filter(p=>!guess(id,p.i))
    if(known.length)bits.push('Можно найти в локации «'+known[0].title+'».')
    if(t)bits.push('Изучение у Ленни '+money(t[3])+', покупка '+money(t[4])+'.')
    const use=recipes.find(r=>!r.paused&&r.parts.some(x=>x[0]===id))
    if(use)bits.push((use.tier===4?'Нужен для обмена у Ленни на «':'Входит в коллекцию «')+use.name+'».')
    if(!g&&!t){
      if(required.length||found.length){action='/?tab=areas&spot='+(required[0]||found[0]).i;label='Показать место'}
      else if(use){action='/?tab='+(use.tier===4?'trade':'sets')+'&recipe='+use.i;label='Проверить запас'}
    }
    const boost={fan_1:12,water_pump_2:14,uv_lamp_3:24}[id]
    const note=cat==='Татуировки'?'Татуировщик отмечен на карте тюрьмы. Внешний вид персонажа можно проверить в игре.':boost?'Скорость роста кустов увеличивается на '+boost+'%.':(t&&effects.find(([re])=>re.test(id))?.[1])||subjectNotes.find(([re])=>re.test(id))?.[1]||categoryNotes[cat]
    if(note)bits.push(note)
    if(cat==='Татуировки')details+=row(spots.find(p=>p.name==='Татуировщик'),'На карте')
    if(cat==='Ключи'||cat==='Для доступа')details+='<p>'+link('/keys/','Сверить ключи для других зданий →')+'</p>'
    const car=cars.find(c=>c[0]===id)
    if(car)details+=block('Транспорт',stats(['Скорость','Разгон','Управляемость','Багажник','Грузовые места','Сиденья','Уровень поселения'].map((l,i)=>[l,car[i+1]]).filter(x=>x[1]!=null&&x[1]!==0)))
    if([crop,'cargo_bush_mature_1','bush_drugs_1'].includes(id))details+=block('Урожай','<p>Один куст даёт 2–4 пакета. На полном столе шесть кустов, то есть 12–24 пакета за сбор. Цикл занимает 60 минут, со всеми улучшениями — 40 минут.</p>'+link('/farm/','Настроить таймер сбора →'))
  }
  const short=bits.splice(0,1)[0]||[cat,g?.[1],g?.[3]].filter(Boolean).join(' · ')
  if(t&&bits.some(b=>b.startsWith('Изучение у Ленни')))bits.splice(bits.findIndex(b=>b.startsWith('Изучение у Ленни')),1)
  details+=stats(table)+bits.map(s=>'<p>'+esc(s)+'</p>').join('')
  details+=block('Где понадобится',required.map(p=>row(p,'× '+p.need.find(v=>v[2]===id)[1])).join(''))
  details+=block('Где искать',found.length?'<p>Выпадение не гарантировано. '+(found.some(p=>guess(id,p.i))?'Подсказки по контейнеру основаны на его типе.':'')+'</p>'+found.map(p=>row(p,guess(id,p.i)?'По контейнеру':p.cat)).join(''):'')
  const more=[...new Set(f.loc||[])].filter(n=>!found.some(p=>p.name===n))
  if(more.length)details+='<p>'+esc(more.join(' · '))+'</p>'
  details+=mapHint(a)
  const related=all.filter(b=>b!==a&&b.cat===cat).sort((b,c)=>Number(c.name===a.name)-Number(b.name===a.name)||Math.abs(b.g?.[4]-g?.[4])-Math.abs(c.g?.[4]-g?.[4]))
  details+=recipeBox(a)+study(a)+block(w?'Ещё оружие':'В этой категории',related.slice(0,4).map(b=>row(b,blurb(b))).join(''))
  page(a.path,a.hub,title,title+' в ROB RUN. '+short,cat+(g?.[1]&&g[1]!==title?' / '+g[1]:''),details,action,label,icon(a,true),id==='vendor_tree_unknown_item')
}
const ratio=[1320/1020,1920/950,1,1,9/7]
for(const p of spots){
  const {map,x,y,title,cat,sub,need,loot,i}=p
  const nearby=spots.filter(q=>q!==p&&q.map===map)
  const dist=q=>Math.hypot((q.x-x)*ratio[map],q.y-y)
  nearby.sort((a,b)=>dist(a)-dist(b))
  const direction=q=>['вправо','вправо вниз','вниз','влево вниз','влево','влево вверх','вверх','вправо вверх'][(Math.round(Math.atan2(q.y-y,(q.x-x)*ratio[map])*4/Math.PI)+8)%8]
  const lead=need.length?'Для комнат и контейнеров пригодятся '+need.map(([n,count])=>n+(count>1?' × '+count:'')).join(', ')+'.':'Ближайший ориентир — «'+nearby[0].title+'». От него двигайся '+direction({x:2*x-nearby[0].x,y:2*y-nearby[0].y})+' по карте.'
  const action='/?tab=areas&spot='+i
  let body=`<a class="plan" data-open href="/?tab=areas&amp;spot=${i}" style="aspect-ratio:${ratio[map]}"><img src="https://robrunwiki.net/assets/${atlas[map][1]}.webp" referrerpolicy="no-referrer" alt="Карта · ${esc(cat)}" onerror="this.remove()"><i style="left:${x}%;top:${y}%"></i></a><p class="note">От левого края ${x.toFixed(1)}%, от верхнего ${y.toFixed(1)}%. Нажми на карту для увеличения.</p>`
  body+=block('Что взять с собой',need.length?'<p>Список для разных дверей и контейнеров. Для одной комнаты может понадобиться только часть снаряжения.</p>'+need.map(([,n,id])=>row(byId(id),'× '+n)).join(''):'')
  body+=block('Возможная добыча',loot.length?'<p>Состав меняется от захода к заходу. Подсказки по типу контейнера отмечены отдельно.</p>'+loot.map(([,id])=>row(byId(id),guess(id,i)?'По контейнеру':blurb(byId(id)))).join(''):'')
  body+=block('Что внутри',stats(p.stats))
  const district=districts.find(a=>a[0]===i)
  if(district){
    const [,level,near]=district
    body+=block('Поселения и бонусы',stats([['Уровень района',level],['Центр сбыта','+'+level*10+'%']])+'<p>Для аренды ищи свободный участок в поселении с владельцем. '+(level===1?'Для первого участка подготовь наличные.':'Нужен документ · '+itemLink('plot_sale_'+level)+'.')+'</p><p>Для владения поселением без хозяина нужен документ · '+itemLink('settlement_sale_'+level)+'.</p>'+near.map(j=>'<article><h3>'+esc(landmarks[j][0])+'</h3>'+esc(landmarks[j][1])+'</article>').join(''))
  }
  if(map===2)body+=block('Продажа в центре сбыта','<p>Для продажи скупщику нужен свой участок в этом районе или членство в клане, который им владеет. В районах I, II и III уровня бонус составляет 10%, 20% и 30% соответственно.</p>'+link('/locations/#map-1','Районы штата →'))
  if(i>=2&&i<=5)body+=block('Продажа лута','<p>Перед продажей проверь, какие вещи нужны для ящика или обмена у Ленни.</p>'+link('/scanner/','Проверить инвентарь →'))
  if(i===118||i===139)body+=block('Бартер','<p>Для обмена найди дверь SALOON в мотеле Ленни. Накопительные предметы нужно заполнить.</p>'+link('/barter/','Посмотреть обмены →'))
  if([116,117,118].includes(i))body+=block('Подробная карта',link('/locations/#map-'+({116:0,117:4,118:3}[i]),'Все точки на карте →'))
  body+=block('Рядом на карте',nearby.slice(0,5).map(q=>row(q,direction(q))).join(''))
  page(p.path,'locations',title,title+' в ROB RUN. '+lead,[...new Set([cat,sub])].join(' / '),body,action,'Открыть на карте')
}
function directory(hub,title,desc,action,label,sets){
  const tabs=sets.map(([name],i)=>link('#'+(hub==='locations'?'map':'group')+'-'+i,name)).join('')
  const html=sets.map(([name,list],i)=>`<h2 id="${hub==='locations'?'map':'group'}-${i}">${esc(name)} · ${list.length}</h2><div class="listing">${list.map(a=>row(a,a.id?blurb(a):a.sub)).join('')}</div>`).join('')
  page('/'+hub+'/',hub,title,desc,'Справочник игрока','<nav>'+tabs+'</nav>'+html,action,label)
}
const items=all.filter(a=>!a.w),guns=all.filter(a=>a.w)
const grouped=list=>[...new Set(list.map(a=>a.cat))].sort().map(cat=>[cat,list.filter(a=>a.cat===cat).sort((a,b)=>a.title.localeCompare(b.title,'ru'))])
directory('items','Предметы и цены','В справочнике ROB RUN собрано '+items.length+' карточек. Проверь цену продажи, рецепты и места добычи. Для поиска по названию открой приложение.','/?tab=items','Найти предмет',grouped(items))
directory('weapons','Оружие и характеристики',guns.length+' моделей и модификаций ROB RUN. Сравни базовую цену, урон, дальность и размер магазина.','/?tab=weapons','Сравнить оружие',[['По названию',guns.sort((a,b)=>a.title.localeCompare(b.title))]])
directory('locations','Локации и добыча',spots.length+' точек на пяти картах ROB RUN. Выбери место, чтобы проверить ключи, возможную добычу и ближайшие ориентиры.','/?tab=areas','Открыть карту',atlas.map(([name],i)=>[name,spots.filter(p=>p.map===i)]))
const base=['','map/','keys/','barter/','collections/','farm/','wipe/','servers/','scanner/']
const urls=base.map(s=>'/'+s)
for(const [path,{html,hidden}] of pages){
  fs.mkdirSync('.'+path,{recursive:true})
  write('.'+path+'index.html',html)
  if(!hidden)urls.push(path)
}
for(const path of base){
  const file='./'+path+'index.html'
  let html=read(file)
  if(!html.includes(root+'/weapons/'))html=html.replace('<a href="'+root+'/items/">',link(root+'/weapons/','Оружие')+link(root+'/locations/','Локации')+'<a href="'+root+'/items/">')
  if(path==='map/'||path==='keys/')html=html.replace(/<a data-open class="row" href="\/\?tab=areas&amp;spot=(\d+)">/g,(_,n)=>'<a class="row" href="'+spots[n].path+'">')
  write(file,html)
}
write('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls.map(u=>'<url><loc>'+root+u+'</loc></url>\n').join('')+'</urlset>\n')
console.log({items:items.length,guns:guns.length,spots:spots.length,urls:urls.length})

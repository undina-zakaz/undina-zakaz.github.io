(()=>{
const nav=document.createElement('button'), root=document.createElement('section')
nav.className='nav-item'
nav.dataset.view='analytics'
nav.innerHTML='<span>▥</span> Аналитика'
document.querySelector('.nav-item[data-view="overview"]').after(nav)
root.id='view-analytics'
root.className='view'
$('view-overview').after(root)
const style=document.createElement('style')
style.textContent=`
#view-analytics{--pink:#ffa1b8;--edge:#40343f;color:#faf5fa;font-size:14px;color-scheme:dark;overflow-wrap:anywhere}
#view-analytics :is(h1,h2,b){color:inherit;margin:0}
#view-analytics h2{font-size:17px;margin-bottom:12px}
#view-analytics small{display:block;color:#bfaebb;margin:6px 0;font-size:12px}
#view-analytics :is(button,input,select){background:#302632;border:1px solid var(--edge);color:inherit;min-height:38px;border-radius:11px;padding:8px 11px;font:inherit;width:auto;max-width:100%;min-width:0}
#view-analytics button:hover,#view-analytics .on{background:#562f43;border-color:#bc718a;color:#ffcbda}
#view-analytics .flexa{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
#view-analytics article{border:1px solid var(--edge);border-radius:20px;padding:19px;background:linear-gradient(130deg,#271e28,#18151c);min-width:0;margin-top:14px}
#view-analytics .pair,#view-analytics .kpis{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 14px}
#view-analytics .kpis{grid-template-columns:repeat(4,minmax(0,1fr))}
#view-analytics strong{display:block;font-size:clamp(18px,1.65vw,29px);letter-spacing:-.04em;margin:8px 0}
#view-analytics .arow{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:9px;align-items:center;border-bottom:1px solid #ffffff0f;padding:9px 0}
#view-analytics .arow button:first-child{text-align:left;padding:6px;background:none;border:0}
#view-analytics .arow i{display:block;height:3px;border-radius:4px;margin-top:6px}
#view-analytics .ring{border-radius:50%;width:140px;aspect-ratio:1;display:grid;place-items:center;margin:15px auto}
#view-analytics .ring b{width:115px;aspect-ratio:1;border-radius:50%;background:#211b24;display:grid;place-items:center}
#view-analytics .week{display:flex;align-items:end;gap:4%;height:174px;margin:12px 0}
#view-analytics .week div{text-align:center;flex:1;min-width:0}
#view-analytics .week i{display:block;width:45%;margin:auto;border-radius:6px;background:linear-gradient(#ffacc1,#936ba8)}
#view-analytics table{min-width:0;width:100%;font-size:13px}
#view-analytics :is(th,td){white-space:normal;background:none;padding:9px 6px;color:inherit}
#view-analytics .plot{overflow:auto;margin-top:14px}
#view-analytics svg{min-width:560px;width:100%;display:block}
#view-analytics dialog{background:#211a24;color:white;max-width:94vw;width:720px;border:1px solid var(--edge);border-radius:20px;padding:20px;max-height:88dvh;overflow:auto}
#view-analytics dialog::backdrop{background:#07050bd9}
#view-analytics .tag{font-size:11px;color:var(--pink);letter-spacing:.18em;margin-bottom:7px}
@media(max-width:1120px){#view-analytics .kpis{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:760px){#view-analytics .pair{display:block}#view-analytics article{padding:13px}#view-analytics .kpis{gap:0 8px}#view-analytics .week small{font-size:10px}#view-analytics .arow{font-size:13px}}
`
document.head.append(style)
const palette=['#ff99b6','#b6a0ff','#7cdecc','#ffcb86','#91bcff','#e792e9']
const day=86400000, iso=t=>new Date(t).toISOString().slice(0,10), label=s=>s.slice(8)+'.'+s.slice(5,7)
const n=x=>Number(x).toLocaleString('ru-RU',{maximumFractionDigits:3})
const rub=x=>x==null?'—':n(Math.round(x*100)/100)+' ₽'
const short=x=>x>=1000000?n(Math.round(x/10000)/100)+' млн':x>=1000?n(Math.round(x/100)/10)+' к':n(Math.round(x))
const sum=(a,f)=>a.reduce((s,x)=>s+f(x),0)
const unique=a=>new Set(a).size
let days=30,done=false,metric='sales',mode='Линии',selected=[],groups=[],productsMap,history,rows,dates,owner,seq=0,sort='sales',query='',filter='',end
const empty='<small>За этот период позиций нет.</small>'
const btn=(a,t,on=false)=>'<button type="button" class="'+(on?'on':'')+'" data-a="'+a+'">'+esc(t)+'</button>'
async function pages(make){
 const result=[]
 for(let i=0;;i+=500){
  const {data,error}=await make().range(i,i+499)
  if(error)throw error
  result.push(...data)
  if(data.length<500)return result
 }
}
async function load(){
 const run=++seq,sid=context.store.id
 owner=context.employee.role==='owner'
 root.innerHTML='<article>Загружаю продажи…</article>'
 end=Math.floor((Date.now()+4*3600000)/day)*day
 dates=Array.from({length:days*2},(_,i)=>iso(end+(i-days*2+1)*day))
 const from=s=>s+'T00:00:00+04:00'
 try{
 const [os,ps,cs,h]=await Promise.all([
 pages(()=>supabaseClient.from('orders').select('id,status,created_at,total,order_items(product_id,product_name,quantity,subtotal)').eq('store_id',sid).gte('created_at',from(dates[0])).lt('created_at',from(iso(end+day))).order('id')),
 pages(()=>supabaseClient.from('products').select('id,name,unit,category_id').eq('store_id',sid).order('id')),
 pages(()=>supabaseClient.from('categories').select('id,name').eq('store_id',sid).order('id')),
 owner?pages(()=>supabaseClient.from('undina_cost_history').select('*').order('valid_from',{ascending:false}).order('product_id')):[]])
 if(run!==seq||context?.store.id!==sid)return
 productsMap=new Map(ps.map(p=>[p.id,p]))
 const cats=new Map(cs.map(c=>[c.id,c.name]))
 history=new Map()
 for(const c of h){if(!history.has(c.product_id))history.set(c.product_id,[])
 history.get(c.product_id).push(c)}
 rows=[]
 for(const o of os){
 if(o.status==='Отменён'||done&&o.status!=='Выполнен')continue
 const d=iso(Date.parse(o.created_at)+14400000)
 if(Math.abs(sum(o.order_items,x=>+x.subtotal)-Number(o.total))>.01)throw Error('Сумма позиций расходится с заказом. Проверьте состав заказов и доступ к нему.')
 for(const x of o.order_items){
 const p=productsMap.get(x.product_id),cost=history.get(x.product_id)?.find(c=>c.valid_from<=d)?.cost
 rows.push({d,id:o.id,status:o.status,key:'p'+(x.product_id||x.product_name),pid:p?.id,name:p?.name||x.product_name,cat:cats.get(p?.category_id)||'Без категории',unit:p?.unit?.trim().toLowerCase().replace(/\.$/,'')||'ед.',qty:+x.quantity,sales:+x.subtotal,profit:cost==null?null:+x.subtotal-cost*x.quantity})
 }}
 render()
 }catch(e){if(run===seq)root.innerHTML='<article>Не удалось загрузить аналитику. '+esc(e.message)+' '+btn('refresh','Повторить')+'</article>'}
}
function value(list,k){
 if(k==='count')return unique(list.map(x=>x.id))
 if(list.some(x=>x[k]==null))return null
 return sum(list,x=>x[k])
}
const fmt=(x,k)=>k==='count'||k==='qty'?n(x):rub(x)
function delta(x,y){return x==null||y==null?'Нет закупочной цены':y===0?(x?'Нет базы сравнения':'Без изменений'):(x>y?'+':'')+n(Math.round((x-y)*1000/Math.abs(y))/10)+'%'}
function aggregate(key,name,list){
 const now=list.filter(x=>x.d>=dates[days]),prev=list.filter(x=>x.d<dates[days])
 return {key,name,now,prev,sales:value(now,'sales'),count:value(now,'count'),profit:value(now,'profit'),qty:value(now,'qty'),unit:unique(now.map(x=>x.unit))===1?now[0]?.unit:null}
}
function group(list,k){
 const map=new Map()
 for(const x of list){let id=k==='cat'?'c'+x.cat:x.key
 if(!map.has(id))map.set(id,[])
 map.get(id).push(x)}
 return [...map].map(([id,a])=>aggregate(id,k==='cat'?a[0].cat:a[0].name,a)).filter(g=>g.now.length).sort((a,b)=>b.sales-a.sales)
}
let all,categories,items
function row(g){
 const i=groups.indexOf(g),share=all.sales?100*g.sales/all.sales:0
 return '<div class="arow" draggable="true" data-i="'+i+'"><button data-a="detail:'+i+'">'+meatPhoto(g.key.startsWith('c')?({Свинина:'Шея',Курица:'Филе куриное',Индейка:'Индейка',Утка:'Утка',Фарш:'Фарш'}[g.name]||g.now[0].name):g.now[0].name)+esc(g.name)+'<small>'+g.count+' зак. · '+(g.unit?n(g.qty)+' '+esc(g.unit)+' · ':'')+n(Math.round(share*10)/10)+'%</small><i style="background:'+palette[i%6]+';width:'+Math.min(100,share)+'%"></i></button><b>'+rub(g.sales)+'</b>'+btn('add:'+i,selected.includes(g.key)?'✓':'+')+'</div>'
}
function render(){
 all=aggregate('','',rows)
 categories=group(rows,'cat');items=group(rows,'key');groups=categories.concat(items)
 selected=selected.filter(k=>groups.some(g=>g.key===k))
 if(!selected.length)selected=categories.slice(0,2).map(g=>g.key)
 const booked=done?'Выручка':'Сумма заказов'
 function spark(k){
 const a=dates.slice(days).map(d=>{
 const list=all.now.filter(x=>x.d===d)
 return k==='avg'?value(list,'sales')/(value(list,'count')||1):value(list,k)
 })
 if(a.some(x=>x==null)||!a.some(Boolean))return ''
 const lo=Math.min(...a),hi=Math.max(...a),color=k==='sales'||k==='avg'?'#ff92b2':'#bc9ffc'
 const pts=a.map((v,i)=>[i*240/(days-1),31-27*(v-lo)/(hi-lo||1)])
 const line=pts.slice(1).reduce((path,[x,y],i)=>{const [px,py]=pts[i],m=(px+x)/2;return path+' C'+m+' '+py+' '+m+' '+y+' '+x+' '+y},'M0 '+pts[0][1])
 return '<svg class="spark" viewBox="0 0 240 38" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="sp'+k+'" x2="0" y2="1"><stop stop-color="'+color+'" stop-opacity=".28"/><stop offset="1" stop-color="'+color+'" stop-opacity="0"/></linearGradient></defs><path d="'+line+' L240 38H0Z" fill="url(#sp'+k+')"/><path d="'+line+'" fill="none" stroke="'+color+'" stroke-width="1.7" vector-effect="non-scaling-stroke"/></svg>'
 }
 const kpi=(title,v,p)=>'<article><small>'+title+'</small><strong>'+rub(v)+'</strong><small>'+delta(v,p)+'</small>'+spark(title===booked?'sales':title==='Средний чек'?'avg':'profit')+'</article>'
 const average=a=>value(a,'sales')/(value(a,'count')||1)
 let angle=0
 const segments=categories.map((g,i)=>{let a=angle;angle+=360*g.sales/(all.sales||1);return palette[i%6]+' '+a+'deg '+angle+'deg'}).join(',')
 const weekly=Array.from({length:7},(_,i)=>value(all.now.filter(x=>(new Date(x.d).getUTCDay()+6)%7===i),'sales'))
 const max=Math.max(...weekly)
 root.innerHTML=`<div class="tag">УНДИНА / ПРОДАЖИ</div><div class="flexa"><h1 style="flex:1">Аналитика</h1>${btn('refresh','Обновить')}</div>
 <small>По дате заказа · Ульяновск · ${label(dates[days])} — ${label(iso(end))} · сравнение с ${label(dates[0])} — ${label(dates[days-1])}</small>
 <div class="compactActions">${[7,30,90].map(d=>btn('days:'+d,d+' дн.',days===d)).join('')}${btn('all','Без отмен',!done)}${btn('done','Выполненные',done)}${owner?btn('cost','Закупочные цены'):''}</div>
 <div class="kpis">${kpi(booked,all.sales,value(all.prev,'sales'))}<article><small>Заказы</small><strong>${all.count}</strong><small>${delta(all.count,value(all.prev,'count'))}</small>${spark('count')}</article>${kpi('Средний чек',average(all.now),average(all.prev))}${owner?kpi(done?'Валовая прибыль':'Ожидаемая прибыль',all.profit,value(all.prev,'profit')):kpi('Выполнено на',value(all.now.filter(x=>x.status==='Выполнен'),'sales'),value(all.prev.filter(x=>x.status==='Выполнен'),'sales'))}</div>
 ${owner&&all.profit==null?'<small>Для расчёта прибыли укажи закупочные цены на даты заказов. Не хватает цен по позициям: '+items.filter(g=>g.profit==null).length+'.</small>':''}
 <div class="pair"><article><h2>Категории</h2>${categories.length?'<div class="split"><div class="ring" style="background:conic-gradient('+segments+')"><b>'+short(all.sales)+' ₽</b></div><div>'+categories.map(row).join('')+'</div></div>':empty}</article>
 <article><h2>По дням недели</h2><small>${max?'Лидер по сумме · '+['Пн','Вт','Ср','Чт','Пт','Сб','Вс'][weekly.indexOf(max)]:'Нет продаж'}</small><div class="week">${weekly.map((v,i)=>'<div title="'+rub(v)+'"><small>'+short(v)+'</small><i class="'+(v===max?'best':'')+'" style="height:'+146*v/(max||1)+'px"></i><small>'+['Пн','Вт','Ср','Чт','Пт','Сб','Вс'][i]+'</small></div>').join('')}</div><small>Суммы за все дни выбранного периода, ₽</small></article></div>
 <article id="uCompare"></article>
 <article><h2>Лучшие позиции</h2><div class="flexa"><input id="uSearch" placeholder="Найти товар" value="${esc(query)}"><select id="uFilter"><option value="">Все категории</option>${categories.map(g=>'<option>'+esc(g.name)+'</option>').join('')}</select><select id="uSort"><option value="sales">По сумме</option><option value="count">По заказам</option>${owner?'<option value="profit">По прибыли</option>':''}</select></div><div id="uRank"></div></article><dialog id="uInfo"></dialog>`
 $('uSort').value=sort;$('uFilter').value=filter
 if(!$('uFilter').value)filter=''
 $('uSearch').oninput=e=>{query=e.target.value;rank()}
 $('uFilter').onchange=e=>{filter=e.target.value;rank()}
 $('uSort').onchange=e=>{sort=e.target.value;rank()}
 rank();compare()
}
function rank(){
 $('uRank').innerHTML=items.filter(g=>(!filter||g.now[0].cat===filter)&&g.name.toLowerCase().includes(query.trim().toLowerCase())).sort((a,b)=>(b[sort]??-Infinity)-(a[sort]??-Infinity)).map(row).join('')||empty
}
function plot(series,k,type){
 const ds=dates.slice(days)
 if(type==='Таблица')return '<div class="plot"><table><thead><tr><th>Дата</th>'+series.map(s=>'<th>'+esc(s.name)+'</th>').join('')+'</tr></thead><tbody>'+ds.map((d,i)=>'<tr><td>'+label(d)+'</td>'+series.map(s=>'<td>'+fmt(s.v[i],k)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
 const vals=series.flatMap(s=>s.v),lo=Math.min(0,...vals),hi=Math.max(1,...vals),w=Math.max(640,days*(type==='Линии'?10:27)),step=(w-85)/days
 const X=i=>68+step*(i+.5),Y=v=>20+177*(hi-v)/(hi-lo)
 let svg=''
 for(let i=0;i<=4;i++){
 let v=lo+(hi-lo)*i/4
 svg+='<path stroke="#ffffff18" d="M65 '+Y(v)+'H'+w+'"/><text x="1" y="'+(Y(v)+4)+'">'+short(Math.round(v*100)/100)+'</text>'
 }
 ds.forEach((d,i)=>{if(i%Math.ceil(49/step)===0)svg+='<text x="'+X(i)+'" y="221" text-anchor="middle">'+label(d)+'</text>'})
 series.forEach(({name,v},j)=>{
 const color=palette[j],bw=step*.8/series.length
 if(type==='Линии')svg+='<polyline fill="none" stroke="'+color+'" stroke-width="2.6" points="'+v.map((a,i)=>X(i)+','+Y(a)).join(' ')+'"/>'
 v.forEach((a,i)=>{svg+=(type==='Линии'?'<circle cx="'+X(i)+'" cy="'+Y(a)+'" r="3"':'<rect x="'+(X(i)-step*.4+j*bw)+'" y="'+Math.min(Y(a),Y(0))+'" width="'+bw*.9+'" height="'+Math.abs(Y(a)-Y(0))+'"')+' fill="'+color+'"><title>'+esc(name)+' · '+label(ds[i])+' · '+fmt(a,k)+'</title>'+(type==='Линии'?'</circle>':'</rect>')})
 })
 return '<div class="plot"><svg viewBox="0 0 '+w+' 234" style="min-width:'+w+'px" fill="#c6b7c8" font-size="12">'+svg+'</svg></div>'
}
function daily(a,k,start=days){return dates.slice(start,start+days).map(d=>value(a.filter(x=>x.d===d),k))}
function compare(){
 const list=selected.map(id=>groups.find(g=>g.key===id))
 let warning=''
 if(metric==='profit'&&list.some(g=>g.profit==null))warning='Сначала укажи закупочные цены для всех выбранных товаров.'
 if(metric==='qty'&&(list.some(g=>!g.unit)||unique(list.map(g=>g.unit))>1))warning='Для сравнения количества выбери одинаковые единицы измерения.'
 $('uCompare').innerHTML=`<h2>Сравнение товаров и категорий</h2><small>До четырёх позиций. Перетащи строку сюда или нажми «+».</small>
 <div class="flexa">${[['sales',done?'Выручка':'Сумма'],['qty','Количество'],['count','Заказы'],...(owner?[['profit','Прибыль']]:[])].map(([k,t])=>btn('metric:'+k,t,metric===k)).join('')}<span style="flex:1"></span>${['Линии','Столбцы','Таблица'].map(t=>btn('mode:'+t,t,mode===t)).join('')}</div>
 <div class="kpis">${list.map((g,i)=>'<article class="choice" style="--series:'+palette[i]+'">'+btn('add:'+groups.indexOf(g),'×')+meatPhoto(g.now[0].name)+esc(g.name)+'<strong>'+((metric==='qty'&&!g.unit)?'—':fmt(g[metric],metric)+(metric==='qty'?' '+esc(g.unit):''))+'</strong><small>'+delta(g[metric],value(g.prev,metric))+'</small></article>').join('')}</div>
 ${!list.length?empty:warning?'<p>'+warning+'</p>':plot(list.map(g=>({name:g.name,v:daily(g.now,metric)})),metric,mode)}`
}
function modal(title,body){
 const d=$('uInfo')
 d.innerHTML='<div class="flexa"><h2 style="flex:1">'+esc(title)+'</h2>'+btn('close','Закрыть')+'</div>'+body
 if(!d.open)d.showModal()
 d.scrollTop=0
}
function detail(g){
 const x=g.now[0],cat=g.key.startsWith('c')
 modal(g.name,`${meatPhoto(x.name)}<strong>${rub(g.sales)}</strong><small>${g.count} зак. · ${delta(g.sales,value(g.prev,'sales'))} к прошлому периоду</small>
 <span style="color:#ff99b6">● Выбранный период</span> <span style="color:#b6a0ff">● Предыдущий</span>
 ${plot([{name:'Сейчас',v:daily(g.now,'sales')},{name:'Ранее',v:daily(g.prev,'sales',0)}],'sales','Столбцы')}
 ${owner?'<p>Закупка · '+rub(g.profit==null?null:g.sales-g.profit)+'<br>Валовая прибыль · '+rub(g.profit)+'<br>Маржа · '+(g.profit!=null&&g.sales?n(Math.round(1000*g.profit/g.sales)/10)+'%':'—')+'</p>':''}
 ${cat?items.filter(i=>i.now[0].cat===g.name).map(row).join(''):'<p>Количество · '+n(g.qty)+' '+esc(x.unit)+'<br>Средняя цена продажи · '+(g.qty?rub(g.sales/g.qty):'—')+'</p>'+(owner&&x.pid?btn('cost:'+x.pid,'Ввести закупочную цену'):'')}
 ${btn('add:'+groups.indexOf(g),selected.includes(g.key)?'Убрать из сравнения':'Добавить в сравнение')}`)
}
function costs(pid){
 const ps=[...productsMap.values()].sort((a,b)=>a.name.localeCompare(b.name,'ru'))
 if(!ps.length)return modal('Закупочные цены',empty)
 modal('Закупочные цены',`<small>Цена за единицу применяется с указанного дня до следующего изменения. Повторный ввод на ту же дату заменит цену и пересчитает прибыль.</small>
 <form id="uCosts"><select id="uProduct">${ps.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.name)+' · '+esc(p.unit)+'</option>').join('')}</select><p><label>Действует с <input type="date" required name="start" value="${iso(end)}"></label></p><div class="flexa"><input required type="number" step=".01" min="0" placeholder="Цена, ₽" name="cost"><button>Сохранить</button></div><p id="uError"></p></form><div id="uHistory"></div>`)
 if(pid)$('uProduct').value=pid
 const show=()=>{$('uHistory').innerHTML=(history.get($('uProduct').value)||[]).map(c=>'<p>'+esc(c.valid_from)+' · '+rub(c.cost)+'</p>').join('')||'<small>Цен пока нет.</small>'}
 $('uProduct').onchange=show;show()
 $('uCosts').onsubmit=async e=>{
 e.preventDefault()
 const form=new FormData(e.target),id=$('uProduct').value,run=seq
 e.submitter.disabled=true
 const {error}=await supabaseClient.from('undina_cost_history').upsert({product_id:id,valid_from:form.get('start'),cost:Number(form.get('cost'))},{onConflict:'product_id,valid_from'})
 if(run!==seq)return
 if(error){$('uError').textContent=error.message;e.submitter.disabled=false;return}
 $('uInfo').close();toast('Закупочная цена сохранена');await load()
 }
}
function toggle(i){
 const g=groups[i]
 if(!g)return
 if(selected.includes(g.key))selected=selected.filter(k=>k!==g.key)
 else if(selected.length<4)selected.push(g.key)
 else {if($('uInfo').open)$('uInfo').close();return toast('Убери одну из четырёх позиций')}
 if($('uInfo').open)$('uInfo').close()
 if(selected.includes(g.key))toast('В сравнении · '+g.name)
 root.querySelectorAll('[data-i]').forEach(el=>el.lastElementChild.textContent=selected.includes(groups[el.dataset.i].key)?'✓':'+')
 compare()
}
root.onclick=e=>{
 const a=e.target.closest('[data-a]')?.dataset.a
 if(!a)return
 const [action,v]=a.split(':')
 switch(action){
 case 'days':days=Number(v);return load()
 case 'all':case 'done':done=action==='done';return load()
 case 'refresh':return load()
 case 'metric':metric=v;return compare()
 case 'mode':mode=v;return compare()
 case 'add':return toggle(+v)
 case 'detail':return detail(groups[+v])
 case 'cost':if(owner)costs(v);return
 case 'close':$('uInfo').close()
 }
}
root.ondragstart=e=>{const el=e.target.closest('[data-i]');if(el)e.dataTransfer.setData('application/x-undina',el.dataset.i)}
root.ondragover=e=>{if(e.target.closest('#uCompare'))e.preventDefault()}
root.ondrop=e=>{if(!e.target.closest('#uCompare'))return;e.preventDefault()
 const i=e.dataTransfer.getData('application/x-undina')
 if(i&&groups[i]&&!selected.includes(groups[i].key))toggle(i)}
nav.onclick=()=>{showView('analytics');$('crumbName').textContent='Аналитика';load()}
supabaseClient.auth.onAuthStateChange(event=>{
 if(event==='SIGNED_OUT'){
 seq++;root.querySelector('dialog')?.close();root.innerHTML=''
 selected=[];groups=[];rows=[];history=null;productsMap=null;all=null;items=[];categories=[]
 metric=sort='sales';filter=query=''
 if(root.classList.contains('active'))showView('overview')
 }
})
})()

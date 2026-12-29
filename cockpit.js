(()=>{
const d=document.createElement('dialog')
d.className='modal'
document.body.append(d)
let serial=0
d.addEventListener('close',()=>{serial++;d.innerHTML=''})
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-read]')
 if(!b)return
 const o=orders.find(x=>x.id===b.dataset.read)
 if(!o)return
 const run=++serial
 d.innerHTML='<button class="icon-close" style="float:right" aria-label="Закрыть">×</button><div class="eyebrow">ЗАКАЗ № '+esc(o.id.slice(0,8).toUpperCase())+'</div><h2>'+esc(o.customer_id||o.crm_customer_id?customerName(o.crm_customer_id,o.customer_id):o.customer_name)+'</h2><p>'+esc(dateFmt(o.created_at))+' · '+esc(o.status)+'</p><div id="uContents">Загрузка…</div>'
 d.querySelector('button').onclick=()=>d.close()
 d.showModal()
 const {data,error}=await supabaseClient.from('order_items').select('product_name,quantity,price,subtotal').eq('order_id',o.id)
 if(run!==serial||!d.open)return
 $('uContents').innerHTML=error?esc(error.message):data.map(x=>'<div class="lineItem">'+meatPhoto(x.product_name)+'<div style="flex:1">'+esc(x.product_name)+'<small>'+esc(x.quantity)+' × '+money(x.price)+'</small></div><b>'+money(x.subtotal)+'</b></div>').join('')+'<h2>Итого '+money(o.total)+'</h2><p>'+esc(o.comment||'')+'</p>'
})
supabaseClient.auth.onAuthStateChange(event=>{if(event==='SIGNED_OUT')d.close()})
document.querySelector('[data-view="ai"]').onclick=()=>{
 const valid=orders.filter(o=>o.status!=='Отменён')
 const open=valid.filter(o=>o.status==='Новый')
 const old=tasks.filter(t=>t.status==='open'&&t.due_at&&new Date(t.due_at)<new Date())
 const quiet=mergedCustomers().map(c=>({c,last:valid.find(o=>o.customer_id===c.id||o.crm_customer_id===c.id)})).filter(x=>!x.last||Date.now()-Date.parse(x.last.created_at)>7*86400000)
 const panel=(name,n,body,link,title)=>'<article class="panel"><div class="eyebrow">'+esc(name)+'</div><h2>'+n+'</h2>'+body+'<button class="btn secondary" data-to="'+link+'">'+title+' →</button></article>'
 $('focusU').innerHTML=panel('Новые заказы',open.length,open.slice(0,5).map(o=>'<p><button class="orderRef" data-read="'+esc(o.id)+'">'+esc(o.customer_name||customerName(o.crm_customer_id,o.customer_id))+' · '+money(o.total)+'</button></p>').join('')||'<p>Все заказы обработаны</p>','orders','К заказам')+panel('Без заказов за 7 дней',quiet.length,quiet.map(({c,last})=>'<p>'+esc(c.organization_name)+'<small class="muted" style="display:block">'+(last?dateFmt(last.created_at):'Ещё не заказывали')+'</small></p>').join('')||'<p>Все клиенты активны</p>','clients','К клиентам')+panel('Просроченные задачи',old.length,old.map(t=>'<p>'+esc(t.title)+' · '+dateFmt(t.due_at)+'</p>').join('')||'<p>Всё вовремя</p>','tasks','К задачам')
}
$('focusU').onclick=e=>{if(e.target.dataset.to)showView(e.target.dataset.to)}
document.addEventListener('click',e=>{if(!e.target.closest('#sidebar,#mobileMenu'))$('sidebar').classList.remove('open')})
})()

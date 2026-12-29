// Isolated data source for the public walkthrough. No network or production credentials.
(()=>{
const key='undina.showcase.v1', day=86400000
const today=Math.floor((Date.now()+14400000)/day)*day
const stamp=i=>new Date(today-i*day+6*3600000).toISOString()
const store={id:'demo',slug:'example',name:'Ундина · демонстрация'}
const categories=['Свинина','Курица','Индейка','Утка','Фарш'].map((name,i)=>({store_id:'demo',id:'c'+i,name}))
const products=['Шея свиная','Рёбра свиные','Грудинка свиная','Филе куриной грудки','Голень куриная','Крыло куриное','Стейк из индейки','Грудка утиная','Фарш свиной'].map((name,i)=>{
 const cat=categories[[0,0,0,1,1,1,2,3,4][i]]
 return {id:'p'+i,store_id:'demo',name,unit:'кг',is_active:true,price:[445,325,355,319,189,205,490,745,297][i],category_id:cat.id,category_name:cat.name}
})
const customers=['Бистро «Мята»','Кафе «Причал»','Гриль-бар «Искра»','Кухня № 5','Ресторан «Сад»','Столовая «Перерыв»','Пекарня «Зерно»','Кафе «Липа»'].map((organization_name,i)=>({id:'org'+i,organization_name,contact_name:['Алина','Олег','Анна','Стас','Роман','Лев','Ольга','Игорь'][i],store_id:'demo',created_at:stamp(180),phone:''}))
const buyer={...customers[0],id:'buyer',full_name:'Алина'}
const sample={store_id:'demo',id:'local',role:'owner',full_name:'Руководитель',is_active:true}
let saved={}
try{saved=JSON.parse(sessionStorage.getItem(key)||'{}')}catch{}
const state={...{orders:[],customers:[],tasks:[],status:{},costs:[]},...saved}
function save(){try{sessionStorage.setItem(key,JSON.stringify(state))}catch{}}
const price=(p,c)=>c.id==='org0'&&p.id==='p0'?419:p.price
function makeOrder(id,c,items,time,status,comment='',web=false){
 const order_items=items.map(x=>{
 const p=products.find(o=>o.id===x.product_id),v=web?price(p,c):p.price
 return {...x,order_id:id,product_name:p.name,price:v,subtotal:Math.round(v*x.quantity*100)/100}
 })
 return {id,created_at:time,store_id:store.id,crm_customer_id:c.id,customer_id:web?'buyer':null,customer_name:c.organization_name,customer_phone:c.phone,status,comment,source:web?'Кабинет':'CRM',total:order_items.reduce((s,x)=>s+x.subtotal,0),order_items}
}
let seed=889
function rnd(n){seed=(seed*16807)%2147483647;return Math.floor(seed/2147483647*n)}
const orders=[]
for(let d=0;d<180;d++){
 const count=1+rnd(2)+(d<30&&d%3===0?1:0)
 for(let j=0;j<count;j++){
 const c=customers[rnd(d<12?6:8)]
 const start=rnd(9),items=Array.from({length:2+rnd(3)},(_,k)=>({product_id:products[(start+2*k)%9].id,quantity:2+rnd(15)}))
 orders.push(makeOrder('U'+(9000000-orders.length),c,items,stamp(d),d===0?'Новый':d===1?'В работе':d%37===12?'Отменён':'Выполнен','',c.id==='org0'))
 }}
const db={orders:[...state.orders,...orders],products,categories,crm_customers:[...state.customers,...customers],customers:[],crm_tasks:[...state.tasks,...['Уточнить объём поставки на пятницу','Согласовать цену на свиную шею','Напомнить о повторном заказе'].map((title,i)=>({id:'t'+i,store_id:'demo',title,customer_id:'org'+i,due_at:stamp(-i),status:'open',priority:i?'normal':'high'}))],crm_employees:[sample],undina_cost_history:[...state.costs,...products.map((p,i)=>({product_id:p.id,cost:[359,252,268,255,140,159,392,588,225][i],valid_from:'2020-01-01'}))]}
db.order_items=db.orders.flatMap(o=>o.order_items)
for(const item of [...db.orders,...db.crm_tasks])item.status=state.status[item.id]||item.status
const ok=data=>({data,error:null})
function from(table){
 let a=[...(db[table]||[])],patch
 return {
 select(){return this},
 eq(k,v){a=a.filter(x=>x[k]===v);return this},
 gte(k,v){a=a.filter(x=>Date.parse(x[k])>=Date.parse(v));return this},
 lt(k,v){a=a.filter(x=>Date.parse(x[k])<Date.parse(v));return this},
 order(k,opt){if(k==='valid_from')a.sort((x,y)=>y[k].localeCompare(x[k]));return this},
 range(start,end){return ok(a.slice(start,end+1))},
 maybeSingle(){return ok(table==='customers'?buyer:a[0])},
 update(p){patch=p;return this},
 insert(record){const x={...record,id:crypto.randomUUID(),created_at:new Date().toISOString(),status:'open'}
 db[table].unshift(x);state[table==='crm_customers'?'customers':'tasks'].unshift(x);save();return ok(x)},
 upsert(c){for(const list of [state.costs,db.undina_cost_history]){
 const i=list.findIndex(x=>x.product_id===c.product_id&&x.valid_from===c.valid_from)
 if(i>=0)list.splice(i,1)
 list.unshift(c)}
 save();return ok(c)},
 then(resolve){if(patch){for(const x of a){Object.assign(x,patch);state.status[x.id]=x.status}save()}resolve(ok(a))}
 }
}
function rpc(name,args){
 if(name==='crm_get_context')return ok({store,employee:sample})
 if(name==='get_store_info')return ok(store)
 if(name==='get_store_catalog')return ok({store,categories,products:products.map(p=>({...p,price:price(p,customers[0])}))})
 if(['place_order','crm_create_order'].includes(name)){
 const web=name==='place_order',c=web?customers[0]:db.crm_customers.find(x=>x.id===args.p_customer_id)
 const order=makeOrder(crypto.randomUUID(),c,args.p_items,new Date().toISOString(),'Новый',args.p_comment,web)
 state.orders.unshift(order);db.orders.unshift(order);db.order_items.push(...order.order_items);save()
 return ok(order.id)}
 return {error:{message:'Доступно в рабочей версии'}}
}
const shop=!!document.getElementById('storefront')
window.supabase={createClient:()=>({from,rpc,auth:{getSession:async()=>ok({session:{user:shop?buyer:sample}}),onAuthStateChange(){},signOut(){location.href='demo.html';return ok(null)}}})}
document.addEventListener('DOMContentLoaded',()=>{
 if(shop){
 document.getElementById('logout-btn').hidden=true
 document.getElementById('welcome-text').textContent='Бистро «Мята» · индивидуальная цена на шею — 419 ₽/кг'
 return
 }
 const link=document.getElementById('clientLink')
 link.href='shop-demo.html?store=example'
 const v=location.hash.slice(1)
 const b=document.querySelector('[data-view="'+(['orders','products','clients','overview','tasks','ai'].includes(v)?v:'analytics')+'"]')
 if(b)b.click()
 document.getElementById('logoutButton').onclick=e=>{e.stopImmediatePropagation();sessionStorage.removeItem(key);location.href='demo.html'}
}, {once:true})
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
})()

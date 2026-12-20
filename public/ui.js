import {plan} from './plan.js'
const $=id=>document.getElementById(id)
const base=location.hostname.endsWith('github.io')?'https://kexi-study-26.helpfuldeck8.chatgpt.site':''
const today=new Date(Date.now()+28800000).toISOString().slice(0,10)
$('day').textContent=today.replaceAll('-',' / ')
$('health').href=base+'/health'
let tasks=[],timer
function notify(message){
 if($('modal').open){$('warning').textContent=message;return}
 $('msg').textContent=message
 $('msg').hidden=false
 clearTimeout(timer)
 timer=setTimeout(()=>$('msg').hidden=true,3600)
}
async function api(path,method='GET',body){
 const res=await fetch(base+'/api/'+path,{method,headers:{Authorization:sessionStorage.keyId||'','Content-Type':'application/json'},body:JSON.stringify(body)})
 const data=await res.json()
 if(!res.ok){
  if(res.status===401)reset()
  throw Error(data.error)
 }
 return data
}
function reset(){
 sessionStorage.removeItem('keyId')
 $('board').hidden=$('exit').hidden=true
 $('welcome').hidden=false
 $('user').textContent='课间任务规划'
 $('modal').close()
}
window.onunhandledrejection=e=>notify(e.reason.message)
async function enter(path,body={}){
 sessionStorage.keyId=(await api(path,'POST',body)).token
 $('auth').reset()
 await refresh()
}
$('demo').onclick=()=>enter('demo')
$('auth').onsubmit=e=>{e.preventDefault();enter(e.submitter.value,Object.fromEntries(new FormData(e.target)))}
$('exit').onclick=async()=>{await api('logout','POST',{});reset()}
async function refresh(){
 const data=await api('tasks')
 tasks=data.tasks
 $('user').textContent=data.name.startsWith('体验-')?'演示账号':data.name
 $('board').hidden=$('exit').hidden=false
 $('welcome').hidden=true
 draw()
}
function element(tag,text){
 const el=document.createElement(tag)
 el.textContent=text
 return el
}
function draw(){
 const n=$('budget').valueAsNumber
 const valid=Number.isInteger(n)&&n>0&&n<=480
 const chosen=valid?plan(tasks,n):[]
 $('choices').replaceChildren(...chosen.map(t=>element('div',t.title+'　'+t.minutes+' min')))
 const sum=chosen.reduce((s,t)=>s+t.minutes,0)
 $('total').textContent=!valid?'请填 1–480 的整数':sum?'共 '+sum+' 分钟 · 剩余 '+(n-sum)+' 分钟':'暂无合适任务'
 const f=$('filter').selectedIndex
 const list=tasks.filter(t=>(!f||t.done===f-1)&&t.title.toLowerCase().includes($('search').value.trim().toLowerCase()))
 $('rows').replaceChildren()
 for(const t of list){
  const row=element('div',''),btn=element('button',t.done?'✓':''),del=element('button','×'),info=element('div','')
  row.className=t.done?'done row':'row'
  btn.ariaLabel=t.done?'撤销完成':'标为完成'
  del.ariaLabel='删除'
  const update=async(m,b)=>{await api('tasks/'+t.id,m,b);await refresh()}
  btn.onclick=()=>update('PATCH',{done:1-t.done})
  del.onclick=()=>{if(confirm('删除「'+t.title+'」？'))update('DELETE')}
  const due=element('small',t.minutes+' 分钟　·　'+(t.due===today?'今天':t.due)+' 截止')
  if(!t.done&&t.due<today)due.style.color='#b74321'
  info.append(element('b',t.title),due)
  row.append(btn,info)
  if(chosen.includes(t))row.append(element('em','本次推荐'))
  row.append(del)
  $('rows').append(row)
 }
 if(!list.length)$('rows').append(element('p','没有符合条件的任务'))
 $('count').textContent='已完成 '+tasks.filter(t=>t.done).length+' / '+tasks.length+' 项'
}
for(const id of ['search','filter','budget'])$(id).oninput=draw
$('newTask').onclick=()=>{
 $('warning').textContent=''
 $('add').reset()
 $('add').elements.due.value=today
 $('modal').showModal()
}
$('cancel').onclick=()=>$('modal').close()
$('add').onsubmit=async e=>{
 e.preventDefault()
 const data=Object.fromEntries(new FormData(e.target))
 await api('tasks','POST',{...data,minutes:Number(data.minutes)})
 $('modal').close()
 $('filter').selectedIndex=0
 $('search').value=''
 await refresh()
}
if(sessionStorage.keyId)refresh()

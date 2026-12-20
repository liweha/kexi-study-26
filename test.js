import test from 'node:test'
import assert from 'node:assert/strict'
import {plan} from './public/plan.js'
import {database} from './local.js'
import worker from './dist/server/index.js'
const DB=database()
async function api(path,method='GET',body,token='',status=200){
 const r=await worker.fetch(new Request('http://localhost/api/'+path,{method,body:JSON.stringify(body),headers:{'content-type':'application/json',Authorization:token}}),{DB})
 assert.equal(r.status,status)
 return r.json()
}
const demo=async()=>(await api('demo','POST',{})).token
test('register, logout, reject invalid login and sign back in',async()=>{
 const user={name:'test',password:crypto.randomUUID()}
 const {token}=await api('register','POST',user)
 await api('logout','POST',{},token)
 await api('tasks','GET',undefined,token,401)
 await api('login','POST',{...user,password:crypto.randomUUID()},'',401)
 await api('login','POST',user)
})
test('validate date, create, finish, reopen and remove',async()=>{
 const t=await demo(), item={title:'作业',minutes:10,due:'2027-02-28'}
 await api('tasks','POST',{...item,due:'2027-02-30'},t,400)
 await api('tasks','POST',item,t)
 const list=async()=>(await api('tasks','GET',undefined,t)).tasks.find(x=>x.title===item.title)
 const path='tasks/'+(await list()).id
 for(const done of [1,0]){
  await api(path,'PATCH',{done},t)
  assert.equal((await list()).done,done)
 }
 await api(path,'DELETE',undefined,t)
 assert.equal(await list(),undefined)
})
test('deny cross-account update and deletion',async()=>{
 const a=await demo(),b=await demo()
 const {tasks}=await api('tasks','GET',undefined,a)
 assert.equal(tasks.length,5)
 for(const m of ['PATCH','DELETE'])await api('tasks/'+tasks[0].id,m,{done:1},b,404)
})
test('use exact 25 minute budget',()=>{
 const items=[15,20,10].map(minutes=>({minutes}))
 assert.deepEqual(plan(items,25).map(x=>x.minutes),[15,10])
})

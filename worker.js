const bytes=s=>new TextEncoder().encode(s)
const hex=b=>Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,'0')).join('')
const digest=async s=>hex(await crypto.subtle.digest('SHA-256',bytes(s)))
async function derive(password,salt){
 const key=await crypto.subtle.importKey('raw',bytes(password),'PBKDF2',false,['deriveBits'])
 return hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:bytes(salt),iterations:100000},key,256))
}
let initialized
async function init(db){
 for(const schema of [
 'users(id TEXT PRIMARY KEY,name TEXT UNIQUE,salt TEXT,hash TEXT)',
 'sessions(token TEXT PRIMARY KEY,uid TEXT,expiry INTEGER)',
 'tasks(id TEXT PRIMARY KEY,uid TEXT,title TEXT,minutes INTEGER,due TEXT,done INTEGER DEFAULT 0)']){
  await db.prepare('CREATE TABLE IF NOT EXISTS '+schema).run()
 }
 await db.prepare('CREATE INDEX IF NOT EXISTS by_user ON tasks(uid,due)').run()
}
const json=(v,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'no-store'}})
const error=(status,error)=>json({error},status)
const page=n=>new Response('<meta charset=utf-8><title>课隙</title><main style="font:24px sans-serif;margin:15%">'+n+(n===404?' 页面不存在':' 服务暂时不可用')+' · <a href="/">返回课隙</a></main>',{status:n,headers:{'Content-Type':'text/html;charset=utf-8'}})
async function handle(r,db,p){
 const m=r.method
 if(m==='OPTIONS')return new Response(null,{status:204})
 if(!p.startsWith('/api/')&&p!='/health'){
  const file=p==='/'?'/index.html':p
  if(!Object.hasOwn(assets,file))return page(404)
  return new Response(assets[file],{headers:{'Content-Type':(file.endsWith('js')?'text/javascript':file.endsWith('css')?'text/css':'text/html')+';charset=utf-8'}})
 }
 if(!initialized)initialized=init(db).catch(e=>{initialized=null;throw e})
 await initialized
 const q=(sql,...a)=>db.prepare(sql).bind(...a)
 if(p==='/health'){
  await db.prepare('SELECT id FROM users LIMIT 1').first()
  return json({status:'ok',database:'ok',time:new Date().toISOString()})
 }
 let b={}
 if(['POST','PATCH'].includes(m)){
  if(!r.headers.get('content-type')?.startsWith('application/json'))return error(400,'需要 JSON')
  try{b=await r.json()}catch{return error(400,'格式错误')}
  if(!b||typeof b!=='object')return error(400,'格式错误')
 }
 const demo=p==='/api/demo'
 const uuid=()=>crypto.randomUUID()
 const insert=(uid,title,minutes,due,done=0)=>q('INSERT INTO tasks VALUES (?,?,?,?,?,?)',uuid(),uid,title,minutes,due,done).run()
 if(m==='POST'&&[ '/api/login','/api/register','/api/demo'].includes(p)){
  const name=demo?'体验-'+uuid():String(b.name||'').trim()
  if(!demo&&(!/^[\p{L}\d_]{2,20}$/u.test(name)||typeof b.password!=='string'||b.password.length<8||b.password.length>100))return error(400,'用户名用 2–20 个文字、数字或下划线，密码需 8–100 位')
  let uid=uuid()
  if(p==='/api/login'){
   const u=await q('SELECT * FROM users WHERE name=?',name).first()
   if(!u||u.hash!==await derive(b.password,u.salt))return error(401,'用户名或密码错误')
   uid=u.id
  }else{
   const salt=uuid()
   if(!(await q('INSERT OR IGNORE INTO users VALUES (?,?,?,?)',uid,name,salt,demo?null:await derive(b.password,salt)).run()).meta.changes)return error(409,'用户名已被使用')
   if(demo){
    for(const [title,min,d,done] of [['整理实验课截图',15,0,0],['复习数据结构第三章',40,1,0],['提交英语听力作业',10,1,0],['给小组发演示提纲',5,2,0],['核对本周课表',5,0,1]]){
     await insert(uid,title,min,new Date(Date.now()+28800000+d*86400000).toISOString().slice(0,10),done)
    }
   }
  }
  const token=uuid()
  await q('INSERT INTO sessions VALUES (?,?,?)',await digest(token),uid,Date.now()+86400000).run()
  return json({token})
 }
 const token=await digest(r.headers.get('Authorization')||'')
 const user=await q('SELECT users.id,name FROM sessions JOIN users ON users.id=uid WHERE token=? AND expiry>?',token,Date.now()).first()
 if(!user)return error(401,'请重新登录')
 const uid=user.id
 if(p==='/api/logout'&&m==='POST')await q('DELETE FROM sessions WHERE token=?',token).run()
 else if(p==='/api/tasks'&&m==='GET')return json({name:user.name,tasks:(await q('SELECT id,title,minutes,due,done FROM tasks WHERE uid=? ORDER BY due,rowid',uid).all()).results})
 else if(p==='/api/tasks'&&m==='POST'){
  const {title,minutes,due}=b
  if(typeof title!=='string'||!title.trim()||title.length>60||!Number.isInteger(minutes)||minutes<1||minutes>480||!/^\d{4}-\d\d-\d\d$/.test(due)||!Number.isFinite(Date.parse(due))||new Date(due).toISOString().slice(0,10)!==due)return error(400,'请检查标题、时长和日期')
  await insert(uid,title.trim(),minutes,due)
 }else if(/^\/api\/tasks\/[\w-]+$/.test(p)&&['PATCH','DELETE'].includes(m)){
  const id=p.split('/').pop()
  if(m==='PATCH'&&![0,1].includes(b.done))return error(400,'状态无效')
  const stmt=m==='DELETE'?q('DELETE FROM tasks WHERE id=? AND uid=?',id,uid):q('UPDATE tasks SET done=? WHERE id=? AND uid=?',b.done,id,uid)
  if(!(await stmt.run()).meta.changes)return error(404,'任务不存在')
 }else return error(404,'接口不存在')
 return json({ok:true})
}
export default {async fetch(r,{DB}){
 const p=new URL(r.url).pathname
 let res
 try{res=await handle(r,DB,p)}catch(e){console.error(e.name);res=p.startsWith('/api/')||p==='/health'?error(500,'服务暂不可用'):page(500)}
 res.headers.set('Access-Control-Allow-Origin','*')
 res.headers.set('Access-Control-Allow-Headers','authorization,content-type')
 res.headers.set('Access-Control-Allow-Methods','GET,POST,PATCH,DELETE,OPTIONS')
 console.log(r.method,p,res.status)
 return res
}}

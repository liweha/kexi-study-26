import {DatabaseSync} from 'node:sqlite'
import {createServer} from 'node:http'
import worker from './dist/server/index.js'
export function database(file=':memory:'){
 const db=new DatabaseSync(file)
 return {prepare(sql){
  const stmt=db.prepare(sql)
  function bind(...args){return {bind,run:()=>({meta:stmt.run(...args)}),first:()=>stmt.get(...args),all:()=>({results:stmt.all(...args)})}}
  return bind()
 }}
}
if(import.meta.main){
 const DB=database('study.db')
 createServer(async(req,res)=>{
  const parts=[]
  for await(const chunk of req)parts.push(chunk)
  const r=await worker.fetch(new Request('http://localhost'+req.url,{method:req.method,headers:req.headers,body:parts.length?Buffer.concat(parts):undefined}),{DB})
  res.writeHead(r.status,Object.fromEntries(r.headers))
  res.end(Buffer.from(await r.arrayBuffer()))
 }).listen(Number(process.env.PORT||8787),'127.0.0.1',()=>console.log('http://127.0.0.1:'+(process.env.PORT||8787)))
}

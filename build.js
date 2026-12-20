import {readFileSync as read,writeFileSync as write,mkdirSync,cpSync} from 'node:fs'
mkdirSync('dist/server',{recursive:true})
cpSync('.openai','dist/.openai',{recursive:true})
cpSync('public','dist/client',{recursive:true})
const assets=Object.fromEntries(['index.html','ui.js','plan.js','style.css'].map(f=>['/'+f,read('public/'+f,'utf8')]))
write('dist/server/index.js','const assets='+JSON.stringify(assets)+';\n'+read('worker.js','utf8'))

import {execFileSync} from 'node:child_process'
import {readFileSync,readdirSync} from 'node:fs'
for(const dir of ['.','public']) for(const f of readdirSync(dir).filter(x=>x.endsWith('.js'))){
 const file=dir+'/'+f
 execFileSync(process.execPath,['--check',file])
 if(/\bdebugger\b|\.innerHTML\s*=|\beval\(/.test(readFileSync(file,'utf8')))throw Error(file)
 console.log('checked',file)
}

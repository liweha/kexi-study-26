export function plan(tasks,left){
 return tasks.filter(t=>{
  if(t.done||t.minutes>left)return false
  left-=t.minutes
  return true
 })
}


export const $=id=>document.getElementById(id)
export const show=(id,visible=true)=>$(id).hidden=!visible
export const text=(id,value)=>$(id).textContent=value
export const pad=n=>String(n).padStart(2,'0')
export const tick=()=>new Promise(resolve=>requestAnimationFrame(resolve))
let toastTimer
export function toast(message){
  clearTimeout(toastTimer)
  text('toast',String(message).slice(0,230))
  show('toast')
  toastTimer=setTimeout(()=>show('toast',false),3600)
}
export async function copy(value){
  const str=String(value)
  try{
    await navigator.clipboard.writeText(str)
  }catch{
    const area=document.createElement('textarea')
    area.value=str
    area.style.cssText='position:fixed;top:0;opacity:0'
    document.body.append(area)
    area.select()
    let ok=false
    try{ok=document.execCommand('copy')}catch{}
    area.remove()
    if(!ok){prompt('请复制本局种子',str);return}
  }
  toast('已复制种子 '+str)
}
export function save(v){
  const url=URL.createObjectURL(new Blob([JSON.stringify(v)+'\n'],{type:'application/json'}))
  const link=document.createElement('a')
  link.download='苏打湾-'+v.seed+'.json'
  link.href=url
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(()=>URL.revokeObjectURL(url),30000)
}
export async function readFile(file,max){
  if(!file.size||file.size>max)throw Error('文件为空或过大')
  return new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer())
}
export function wait(label,progress){
  const d=$('busy')
  text('status',label)
  d.querySelector('progress').value=progress
  if(!d.open)d.showModal()
}
export function stopWaiting(){
  $('busy').close()
  show('cancel',false)
}
export function compute(seed,files){
  wait('正在载入本地 Bot',0)
  show('cancel')
  const addr=URL.createObjectURL(new Blob([window.SODA_WORKER],{type:'text/javascript'}))
  return new Promise((resolve,reject)=>{
    let task
    function finish(e,record){
      task?.terminate()
      URL.revokeObjectURL(addr)
      $('cancel').onclick=null
      show('cancel',false)
      if(e)reject(Error(e))
      else resolve(record)
    }
    $('cancel').onclick=()=>finish('已取消本次试跑')
    try{
      task=new Worker(addr)
      task.onmessage=({data})=>{
        if(data.progress!=null)wait('本地试跑 '+Math.floor(data.progress*100)+'%',data.progress)
        else finish(data.error,data.record)
      }
      task.onerror=e=>finish(e.message||'浏览器未能启动本地线程，请使用新版 Chrome / Edge')
      task.postMessage({seed,files})
    }catch(e){finish(e.message)}
  })
}
// A few short non-musical physical cues. No recordings or background track.
let ctx,last=0
export function sound(on){
  if(on){
    ctx??=new AudioContext()
    ctx.resume().catch(()=>{})
  }else ctx?.suspend().catch(()=>{})
}
export function effect(kind){
  if(!ctx||ctx.state!=='running'||ctx.currentTime-last<.29)return
  const spec={jump:[175,450,.1],clash:[160,50,.092],respawn:[320,690,.15],finish:[510,1050,.22]}[kind]
  if(!spec)return
  last=ctx.currentTime
  const o=ctx.createOscillator(),g=ctx.createGain(),[a,b,d]=spec
  o.type='sine'
  o.frequency.setValueAtTime(a,last)
  o.frequency.exponentialRampToValueAtTime(b,last+d)
  g.gain.setValueAtTime(.065,last)
  g.gain.exponentialRampToValueAtTime(.0001,last+d)
  o.connect(g).connect(ctx.destination)
  o.start(last);o.stop(last+d+.01)
}

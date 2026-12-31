import {match,record,table,verify,replayStep} from '../engine/match'
import {HZ,GOAL,stages,stageAt,LIMIT} from '../engine/course'
import {colors} from '../viewer/art'
import {frameBuffer,chooseCamera} from './frames'
import {chart} from '../scene/chart'
import {$,show,text,pad,tick,wait,stopWaiting,toast,sound,effect} from './local'
import {createWorld} from '../scene/live'

const small=()=>innerWidth<760||innerHeight<500
function hardware(){
  try{
    const c=document.createElement('canvas')
    const gl=c.getContext('webgl2',{failIfMajorPerformanceCaveat:true})
    if(!gl)return false
    const ext=gl.getExtension('WEBGL_debug_renderer_info')
    const software=ext&&/SwiftShader|llvmpipe|software/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL))
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return !software
  }catch{return false}
}
const keys=new Set(),tags=[],dots=[]
const activeKeys=new Set(['KeyA','KeyD','KeyW','KeyS','ShiftLeft','ShiftRight','Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'])
let jump=false
function input(){
  const down=(...codes)=>codes.some(code=>keys.has(code))
  const action=[down('KeyW','ArrowUp')-down('KeyS','ArrowDown'),
    down('KeyD','ArrowRight')-down('KeyA','ArrowLeft'),jump||down('Space'),down('ShiftLeft','ShiftRight')]
  jump=false
  return [action]
}
function clear(){
  keys.clear();jump=false
  for(const el of document.querySelectorAll('.down'))el.classList.remove('down')
}

export function theater({onFinish,onBack,onFailure}){
  let three=hardware(),world,light=chart(),stage,paused=false,running=false
  let game,film,manual,tape,board,watched=-1,rate=1,skip=false,fold=false,mute=true
  let prev=0,remaining=0,leadIn=0,cut=true,lastList='',lastStage=-1,lastDraw=0
  function viewLabel(){
    text('view',three?'画面 · 3D':'画面 · 俯视')
    text('renderMode',three?'俯视':'3D')
  }
  viewLabel()
  $('view').onclick=()=>{three=!three;viewLabel()}
  const foldList=()=>{
    text('fold',fold?'前五追踪 ▾':'前五追踪 ▴')
    show('rank',!fold)
  }
  $('fold').onclick=()=>{fold=!fold;foldList();lastList='';if(!fold)ranks()}
  function selectSeat(n){
    watched=n;cut=true
    $('watch').value=String(n)
    if(paused)render(1)
  }
  $('watch').onchange=()=>{selectSeat(+$('watch').value);$('watch').blur()}
  $('speed').onclick=()=>{
    rate=rate===1?2:rate===2?4:rate===4?8:rate===8?.5:1
    text('speed',rate+'×')
  }
  $('sound').onclick=()=>{
    try{sound(mute);mute=!mute}catch{return toast('此浏览器未启用音效')}
    $('sound').setAttribute('aria-pressed',String(!mute))
    text('sound',mute?'音效关':'音效开')
  }
  function pause(value){
    if(!running||skip)return
    clear()
    paused=value
    prev=performance.now()
    text('pause',paused?'继续':'暂停')
    $('center').classList.toggle('pill',paused)
    text('center',paused?'Ⅱ　已暂停':'')
    show('center',paused)
  }
  $('pause').onclick=()=>pause(!paused)
  $('skip').onclick=()=>{
    if(!running||manual||skip)return
    pause(false);skip=true
    wait('快进至全员结算',game.tick/(HZ*LIMIT))
  }
  let resumeState=false
  function confirmExit(){
    if(!running||skip||$('busy').open||$('exit').open)return
    resumeState=paused;pause(true)
    $('exit').showModal()
  }
  $('back').onclick=confirmExit
  $('resume').onclick=()=>{$('exit').close();pause(resumeState)}
  $('exit').oncancel=()=>pause(resumeState)
  $('leave').onclick=()=>{
    running=false;clear();$('exit').close()
    onBack(game.seed)
  }
  $('busy').oncancel=e=>{e.preventDefault();if(!$('cancel').hidden)$('cancel').click()}
  window.addEventListener('keydown',e=>{
    if(!running||skip||$('exit').open||$('busy').open||e.target.tagName==='SELECT')return
    if(e.code==='Escape'){confirmExit();return}
    if(e.code==='KeyP'&&!e.repeat){pause(!paused);return}
    if(e.code==='Space'&&!manual&&e.target.tagName!=='BUTTON'){
      e.preventDefault();if(!e.repeat)pause(!paused);return
    }
    if(!manual||paused||!activeKeys.has(e.code))return
    e.preventDefault()
    keys.add(e.code)
    if(e.code==='Space'&&!e.repeat)jump=true
  })
  window.addEventListener('keyup',e=>keys.delete(e.code))
  window.addEventListener('blur',()=>{clear();if(manual&&running)pause(true)})
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&running)pause(true)})
  for(const btn of document.querySelectorAll('[data-key]')){
    btn.onpointerdown=e=>{
      if(!running||!manual||paused)return
      e.preventDefault()
      btn.setPointerCapture(e.pointerId)
      btn.classList.add('down')
      keys.add(btn.dataset.key)
      if(btn.dataset.key==='Space')jump=true
    }
    btn.onlostpointercapture=btn.onpointercancel=btn.onpointerup=()=>{
      btn.classList.remove('down');keys.delete(btn.dataset.key)
    }
  }
  function setupHud(){
    lastStage=-1;lastList='';fold=small();foldList()
    text('liveSeed','种子 '+game.seed+' ⧉')
    text('liveRule',game.rule.label)
    text('speed','1×');text('pause','暂停')
    show('speed',!manual);show('skip',!manual)
    show('touch',manual&&(navigator.maxTouchPoints>0||matchMedia('(pointer: coarse)').matches))
    $('watch').replaceChildren(new Option('自动跟拍',-1))
    tags.length=dots.length=0
    const labels=$('labels'),progress=$('dots')
    labels.replaceChildren();progress.replaceChildren()
    game.names.forEach((name,i)=>{
      $('watch').add(new Option(pad(i+1)+' '+name,i))
      const tag=document.createElement('span'),dot=document.createElement('b')
      for(const el of [tag,dot])el.style.setProperty('--color',colors[i])
      tags.push(tag);dots.push(dot)
      labels.append(tag);progress.append(dot)
    })
    selectSeat(manual||game.custom.length?0:-1)
  }
  async function setupView(){
    if(three&&!world){
      try{
        world=await createWorld(wait)
        world.canvas.addEventListener('webglcontextlost',e=>{
          e.preventDefault()
          if(three&&running)switchToChart('3D 画面中断，已切到俯视')
        })
      }catch{three=false;toast('未能载入 3D，已使用俯视画面')}
    }
    stage=three?world:light
    $('screen').replaceChildren(stage.canvas)
    viewLabel()
    cut=true
  }
  function switchToChart(message){
    three=false;viewLabel()
    stage=light;cut=true
    $('screen').replaceChildren(light.canvas)
    toast(message)
  }
  $('renderMode').onclick=async()=>{
    if(skip||!running)return
    const old=paused
    pause(true)
    three=!three
    try{await setupView();render(1)}catch(e){switchToChart(e.message)}
    finally{stopWaiting();pause(old)}
  }
  function ranks(){
    const list=board.filter(q=>q.rank<=5)
    const hash=list.map(v=>[v.i,v.rank,Math.floor(v.metres),v.reason].join('.')).join('|')
    if(hash===lastList||fold)return
    lastList=hash
    const root=$('rank')
    root.replaceChildren()
    for(const row of list.slice(0,5)){
      const el=document.createElement('button')
      el.style.setProperty('--color',colors[row.i])
      for(const [type,value] of [['b',row.rank],['span',pad(row.i+1)+' '+row.name],['small',row.reason==='finish'?'完赛':Math.floor(row.metres)+'m']]){
        const child=document.createElement(type)
        child.textContent=value;el.append(child)
      }
      el.onclick=()=>selectSeat(row.i)
      root.append(el)
    }
  }
  function render(alpha){
    const views=film.read(alpha)
    const cam=chooseCamera(views,board,watched)
    const {pick}=cam,me=views[pick].m
    const scale=Math.min(three?1440:1920,Math.round(innerWidth*Math.min(devicePixelRatio,1.7)))/innerWidth
    const w=Math.round(innerWidth*scale),h=Math.min(1920,Math.round(innerHeight*scale))
    let marks
    try{marks=stage.draw(views,cam,w,h,cut)}
    catch(err){
      if(!three)throw err
      switchToChart('3D 暂不可用，已切到俯视')
      marks=stage.draw(views,cam,w,h,true)
    }
    cut=false
    for(let i=0;i<tags.length;i++){
      tags[i].hidden=true
      dots[i].style.left=(100*game.crew[i].best/GOAL)+'%'
      dots[i].className=i===pick?'pick':''
    }
    const boxes=[]
    for(const {i,x,y} of marks.sort((a,b)=>(b.i===pick)-(a.i===pick))){
      const main=i===pick
      if(x<.018||x>.982||y<.1||y>.95)continue
      const cx=x*innerWidth,cy=y*innerHeight-(three?Math.min(innerWidth,innerHeight)/(cam.range*1.05):Math.min(innerWidth,innerHeight)/(cam.range*.78))
      if(!main&&boxes.some(([x,y,w])=>Math.abs(cx-x)<w+14&&Math.abs(cy-y)<27))continue
      boxes.push([cx,cy,main?55:14])
      const tag=tags[i]
      tag.hidden=false
      tag.style.left=cx+'px'
      tag.style.top=cy+'px'
      tag.className=main?'tag pick':'tag'
      tag.textContent=pad(i+1)+(main?' '+game.names[i]+(me.wet?' · '+me.respawnIn.toFixed(1)+'s':''):'')
    }
    const time=game.tick/HZ
    text('clock',pad(Math.floor(time/60))+':'+pad(Math.floor(time%60))+'.'+pad((game.tick*5)%100))
    const current=stageAt(me.x)
    if(lastStage!==current){
      lastStage=current
      text('checkpoint',pad(current+1)+' / 45　'+stages[current].name)
      text('tip',stages[current].hint)
    }
    text('hint',manual?(me.wet&&pick===0?'浮板还有 '+me.respawnIn.toFixed(1)+' 秒到达':'W S 前后 · A D 横移 · 空格跳 · Shift 制动'):
      (tape?'回放　':'')+'跟拍 '+pad(pick+1)+' '+game.names[pick]+'　'+me.best.toFixed(1)+' m')
    ranks()
  }
  function step(){
    if(tape)replayStep(game,tape)
    else game.advance(manual?input():[])
    if(!skip){
      const events=film.capture()
      if(!mute&&rate<=2)for(const {i,e} of events)if(i===(watched===-1?board[0].i:watched))effect(e.type)
    }
  }
  function update(now){
    if(!running)return
    try{
      const dt=Math.min(.25,Math.max(0,(now-prev)/1000))
      prev=now
      if(skip){
        const until=performance.now()+25
        do{step()}while(!game.ended&&performance.now()<until)
        wait('快进至全员结算',game.tick/(HZ*LIMIT))
      }else if(!paused){
        if(leadIn>0){
          leadIn-=dt
          show('center',leadIn>0)
          text('center',leadIn>.46?String(Math.ceil(leadIn-.46)):'开跑！')
        }else{
          remaining+=dt*rate*HZ
          while(remaining>=1&&!game.ended){
            step();remaining--
          }
          if(now-lastDraw>=(three?1000/60-1:1000/50-1)){
            board=table(game);render(remaining);lastDraw=now
          }
        }
      }
      if(game.ended){
        running=false
        stopWaiting()
        if(tape)verify(game,tape)
        onFinish(record(game))
      }else requestAnimationFrame(update)
    }catch(e){running=false;stopWaiting();onFailure(e)}
  }
  return async (seed,hand,track)=>{
    manual=hand;tape=track
    game=await match(seed,tape?.players??(manual?['我']:[]))
    film=frameBuffer(game);board=table(game)
    paused=skip=false;rate=1;remaining=0;leadIn=manual?3.46:1.46
    clear()
    await setupView()
    setupHud()
    show('race');show('lobby',false);show('scores',false)
    render(1)
    $('center').classList.remove('pill')
    text('center',manual?'3':'1');show('center')
    stopWaiting()
    await tick()
    running=true
    prev=lastDraw=performance.now()
    requestAnimationFrame(update)
  }
}

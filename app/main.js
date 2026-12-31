import {seedKey,freshSeed} from '../engine/luck'
import {scripts,validate} from '../engine/match'
import {RULES,labelFor,flavor} from '../engine/rules'
import {sky,logo} from './art'
import {theater} from './race'
import {$,text,show,pad,copy,save,readFile,wait,stopWaiting,compute,toast} from './local'

sky($('night'))
logo($('poster'))
let files=[],hand=false,mode='auto',last=null,activeSeed,loading=false
const open=theater({onFinish:finish,onBack:home,onFailure:error})
const seed=()=>seedKey($('seed').value)
function home(current=activeSeed){
  stopWaiting()
  activeSeed=current
  show('scores',false);show('race',false);show('lobby')
  $('seed').value=current
  setup(hand)
  preview()
  window.scrollTo(0,0)
}
function error(e){
  home()
  toast(e.message||e)
}
function preview(){
  try{
    const v=seed(),rule=RULES[v%RULES.length]
    text('rule',rule.label+' · '+labelFor(rule))
    text('ruleDesc',flavor[rule.id])
    text('symbol',['↔','☾','↓','»','◷','≈','◆'][v%7])
    show('card');show('error',false)
    $('start').disabled=$('copy').disabled=false
  }catch(e){
    show('card',false);show('error')
    text('error',e.message)
    $('start').disabled=$('copy').disabled=true
  }
}
function setup(manual){
  hand=manual
  $('manual').setAttribute('aria-pressed',String(hand))
  $('auto').setAttribute('aria-pressed',String(!hand))
  show('party',!!files.length&&!hand)
  if(files.length)text('roster',files.length+' 份 Bot · '+(16-files.length)+' 只内置猫')
  show('playHint',hand)
  text('start',hand?'我来跑 01 号':'开始比赛')
}
$('manual').onclick=()=>setup(true)
$('auto').onclick=()=>setup(false)
$('roll').onclick=()=>{
  const v=Number($('seed').value)
  $('seed').value=freshSeed(v)
  preview()
}
$('seed').oninput=preview
$('seed').onkeydown=e=>{if(e.key==='Enter'&&!$('start').disabled)$('start').click()}
$('copy').onclick=()=>copy(seed())
$('resultSeed').onclick=$('liveSeed').onclick=()=>copy(activeSeed)
$('save').onclick=()=>save(last)
$('return').onclick=()=>home()
$('clear').onclick=()=>{files=[];setup(false)}
$('pickBots').onclick=()=>$('botFiles').click()
$('pickTape').onclick=()=>$('tapeFile').click()
$('botFiles').onchange=async event=>{
  const list=[...event.target.files]
  event.target.value=''
  if(!list.length)return
  try{
    if(list.length>16)throw Error('最多同时选 16 份 JS')
    const rows=scripts(await Promise.all(list.map(async f=>({name:f.name,source:await readFile(f,262144)}))))
    files=rows.map(({name,source})=>({name:name+'.js',source}))
    setup(false);toast('已排好席位 · 01 号 '+rows[0].name)
  }catch(e){toast(e.message)}
}
$('tapeFile').onchange=async event=>{
  const f=event.target.files[0]
  event.target.value=''
  if(!f)return
  try{
    const data=validate(JSON.parse(await readFile(f,6*1024*1024)))
    await launch(data.seed,'record',data)
  }catch(e){toast(e.message)}
}
async function launch(value,kind,source=null){
  if(loading)return
  loading=true
  try{
    activeSeed=seedKey(value)
    mode=kind
    wait('准备起跑',.04)
    const track=kind==='bots'?validate(await compute(activeSeed,files)):source
    await open(activeSeed,kind==='hand',track)
  }catch(e){error(e)}
  finally{loading=false}
}
$('start').onclick=()=>launch(seed(),hand?'hand':files.length?'bots':'auto')
$('again').onclick=()=>launch(last.seed,mode,mode==='record'?last:null)
$('next').onclick=()=>launch(freshSeed(last.seed),mode==='record'?'auto':mode)
function finish(rec){
  last=rec
  show('race',false);show('scores')
  text('resultSeed','种子 '+rec.seed+'　复制')
  const finishers=rec.results.filter(r=>r.reason==='finish').length
  const win=rec.results.filter(r=>r.rank===1).map(r=>r.name).join('、')
  const first=rec.results.find(r=>r.i===0)
  const extra=rec.players.length===1?'　·　'+first.name+' 排名 '+first.rank:''
  text('summary',RULES[rec.seed%7].label+'　·　'+finishers+' / 16 通关　·　'+(finishers?'冠军 ':'最远 ')+win+extra)
  text('again',mode==='record'?'再看回放':'同种子复赛')
  text('next',mode==='record'?'随机示例局':'随机下一局')
  const body=$('results');body.replaceChildren()
  for(const row of rec.results){
    const tr=document.createElement('tr')
    if(row.rank<=5)tr.className='top'
    if(row.i<rec.players.length)tr.classList.add('custom')
    const cells=[row.rank,pad(row.i+1)+' '+row.name,row.metres.toFixed(2)+' m',
      row.reason==='finish'?row.seconds.toFixed(2)+' s':'未完赛',row.falls,row.saves]
    for(const v of cells){
      const td=document.createElement('td')
      td.textContent=v;tr.append(td)
    }
    body.append(tr)
  }
  document.querySelector('.tablebox').scrollTop=0
  window.scrollTo(0,0)
}
function details(legal){
  text('title',legal?'素材与许可':'苏打湾玩法')
  show('guide',!legal);show('notice',legal)
  if(legal)text('notice',window.SODA_LEGAL)
  $('details').showModal();$('details').scrollTop=0
}
$('help').onclick=()=>details(false)
$('legal').onclick=()=>details(true)
$('close').onclick=()=>$('details').close()
home(freshSeed())

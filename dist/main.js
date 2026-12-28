'use strict'
const $=s=>document.getElementById(s)
const data=[
 ['接话','浏览器扩展','关联评论与上文，生成候选回复，选好后填入草稿。','left top'],
 ['FitTogether',studies.FitTogether.category,'拍照估算一餐，核对份量后保存。两个人可以按授权查看彼此的记录。','right top'],
 ['DoWhat','个人健身训练','按目标选课，跟练打卡和力量训练记在一起。','left bottom'],
 ['MotionGit','云端视频制作','将五段素材按顺序排列，对齐配音和字幕，导出竖屏短片。','right bottom']
]
// The directory plays a trailer. Expanding the same card opens the working demo.
const media=[
 {promo:'0',demo:'jiehua-demo',silent:true},
 {promo:'fit-promo',demo:'fit-demo-v2',portrait:true},
 {promo:'dowhat-v2',demo:'dowhat-demo',portrait:true},
 {promo:'motiongit',demo:'motiongit-demo'}
]
const resume=$('resume')
let fromCV=false,scrollBack=0
function showCV(restore=false){
 if(opened!==null||closing||gesture||resume.open)return
 stopPreview()
 resume.showModal()
 resume.scrollTop=restore?scrollBack:0
}
$('bio').onclick=()=>showCV()
$('dismiss').onclick=()=>resume.close()
resume.onclick=e=>{if(e.target===resume)resume.close()}
resume.onclose=()=>{suppressHover=true;syncPreview()}
for(const i of [1,0,2,3]){
 const b=document.createElement('button'),n=document.createElement('strong'),d=document.createElement('span'),v=document.createElement('em')
 n.textContent=data[i][0];d.textContent=data[i][1];v.textContent='播放演示'
 b.append(n,d,v)
 if(studies[data[i][0]].recording||data[i][0]==='DoWhat')b.append(node('small',data[i][2],'mealSummary'))
 b.onclick=()=>{scrollBack=resume.scrollTop;resume.close();fromCV=true;open(i,b)}
 $('cvprojects').append(b)
}
const deck=$('deck'),home=$('home'),panel=$('panel'),reduce=matchMedia('(prefers-reduced-motion: reduce)')
let order=[0,1,2,3],active=1,mode='fan',gesture=null,opened=null,closing=false,returnEl,token=0
let dragPose=null,suppressHover=false,prevPoint=null,layer=10
const poses=[],cards=[],rows=[],videos=[]
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
const useList=()=>mode==='list'
// Only the selected directory card may own a trailer source.
const trailer=document.createElement('video')
trailer.className='trailer'
trailer.defaultMuted=trailer.muted=trailer.playsInline=trailer.loop=true
trailer.preload='none'
trailer.setAttribute('aria-hidden','true')
const controls=$('previewControls'),sound=$('sound'),playPause=$('playPause')
let previewIndex=null,previewTimer,inView=false,resumePlayback=false
function updateControls(){
 sound.setAttribute('aria-label',trailer.muted?'打开声音':'静音')
 playPause.setAttribute('aria-label',trailer.paused?'播放宣传片':'暂停宣传片')
 controls.classList.toggle('paused',trailer.paused)
 controls.classList.toggle('muted',trailer.muted)
}
function stopPreview(){
 clearTimeout(previewTimer)
 if(previewIndex===null)return
 previewIndex=null
 resumePlayback=false
 controls.hidden=true
 trailer.pause()
 trailer.removeAttribute('src')
 trailer.load()
 trailer.remove()
 trailer.classList.remove('playing')
}
function canPreview(){
 return useList()&&media[active].promo&&opened===null&&!closing&&!resume.open&&inView&&!document.hidden
}
function syncPreview(){
 if(previewIndex===active&&useList()&&opened===null&&!resume.open){
  if(!canPreview()){
   resumePlayback=resumePlayback||!trailer.paused
   trailer.pause()
  }else if(resumePlayback){
   resumePlayback=false
   trailer.play().catch(updateControls)
  }
  return
 }
 stopPreview()
 if(!canPreview())return
 const i=active
 const frame=cards[i].querySelector('.frame')
 const file=media[i].promo
 previewTimer=setTimeout(()=>{
  if(i!==active||!canPreview())return
  previewIndex=i
  trailer.muted=true
  sound.hidden=!!media[i].silent
  trailer.poster=file+'.webp'
  frame.append(trailer)
  trailer.src=file+'.mp4'
  placeControls(poses[i].now)
  controls.hidden=false
  updateControls()
  if(!reduce.matches&&!navigator.connection?.saveData)trailer.play().catch(updateControls)
 },180)
}
trailer.onplaying=()=>{
 if(previewIndex===active&&canPreview())trailer.classList.add('playing')
 else trailer.pause()
 updateControls()
}
trailer.onpause=updateControls
trailer.onerror=()=>{
 if(previewIndex!==null){
  trailer.classList.remove('playing')
  controls.hidden=true
 }
}
playPause.onclick=()=>trailer.paused?trailer.play().catch(updateControls):trailer.pause()
sound.onclick=()=>{
 trailer.muted=!trailer.muted
 if(!trailer.muted&&trailer.paused)trailer.play().catch(updateControls)
 updateControls()
}
new IntersectionObserver(([entry])=>{
 inView=entry.isIntersecting&&entry.intersectionRatio>=.25
 syncPreview()
},{threshold:[0,.25]}).observe($('preview'))
document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&opened!==null)videos[opened].pause()
 syncPreview()
})
window.addEventListener('pagehide',()=>{stopPreview();if(opened!==null)videos[opened].pause()})
window.addEventListener('pageshow',syncPreview)
const demoViewport=new IntersectionObserver(entries=>{
 for(const {target,isIntersecting} of entries)if(!isIntersecting)target.pause()
})
function slots(){
 const w=innerWidth,h=innerHeight
 if(w<680 && h>w){
   let s=Math.min(w*.425,h*.203)
   return order.map((_,j)=>({x:w/2+(j%2?1:-1)*s*.455,y:h*.507+(j>1?1:-1)*s*.46,w:s,h:s,r:[-8,5,4,-6][j],o:1}))
 }
 let s=Math.min(w*.233,h*.348,445), gap=s*.827
 return order.map((_,j)=>({x:w/2+(j-1.5)*gap,y:h*.53+([.107,-.054,-.054,.107][j])*s,w:s,h:s,r:[-12,-4,4,12][j],o:1}))
}
function rectPose(el){
 let r=el.getBoundingClientRect()
 return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height,r:0,o:1}
}
function target(i){
 if(opened===i){
  const box=rectPose($('stage'))
  box.y+=panel.scrollTop
  return box
 }
 if(dragPose && gesture?.i===i)return {...dragPose}
 if(useList()){
  let box=rectPose($('preview'))
  if(active!==i){box.o=0;box.y+=12}
  return box
 }
 let box=slots()[order.indexOf(i)]
 if(active===i&&opened===null){
   box.y-=box.h*.05;box.w*=1.038;box.h=box.w;box.r*=.48
 }
 return box
}
function placeControls(v){
 controls.style.transform='translate3d('+(v.x+v.w/2-10)+'px,'+(v.y+v.h/2-10)+'px,0) translate(-100%,-100%)'
}
function draw(i,v){
 if(previewIndex===i)placeControls(v)
 const el=cards[i]
 el.style.width=v.w+'px';el.style.height=v.h+'px'
 el.style.transform='translate3d('+(v.x-v.w/2)+'px,'+(v.y-v.h/2)+'px,0) rotate('+v.r+'deg)'
 el.style.opacity=clamp(v.o,0,1)
}
let frame=0,last=0
function wake(){
 if(!frame){last=performance.now();frame=requestAnimationFrame(tick)}
}
function tick(time){
 const elapsed=clamp((time-last)/1000,.001,.16);last=time
 const steps=Math.max(6,Math.ceil(elapsed/.008))
 let again=false
 for(let i=0;i<4;i++){
  const m=poses[i],dragging=dragPose&&gesture?.i===i
  if(!m.to)continue
  const k=dragging?46:opened===i||closing?16.5:17
  const damping=dragging?1:opened!==null||closing||useList()?1:.78
  let busy=false
  for(let key of ['x','y','w','h','r','o']){
    let a=m.now[key],v=m.v[key]||0,b=m.to[key]
    const w=key==='o'?24:k,z=key==='o'?1:damping,dt=elapsed/steps
    for(let step=0;step<steps;step++){v+=(w*w*(b-a)-2*z*w*v)*dt;a+=v*dt}
    if(reduce.matches || (Math.abs(a-b)<.0015&&Math.abs(v)<.03)) {a=b;v=0}
    else busy=true
    m.now[key]=a;m.v[key]=v
  }
  if(i===opened&&time-m.openedAt>700){m.now={...m.to};m.v={};busy=false}
  draw(i,m.now)
  if(!busy)m.to=null
  again=again||busy
 }
 frame=again?requestAnimationFrame(tick):0
}
function layout(immediate=false){
 const listing=useList()
 cards.forEach((el,i)=>{
  const sel=active===i,expanded=i===opened,dragging=!!dragPose&&gesture?.i===i
  el.classList.toggle('high',sel)
  el.classList.toggle('drag',dragging)
  el.classList.toggle('showing',listing||expanded)
  el.classList.toggle('expanded',expanded)
  const dist=order.indexOf(i)-order.indexOf(active)
  el.classList.toggle('rightward',dist>0)
  el.style.zIndex=expanded?80:sel?layer:5-Math.abs(dist)
  el.style.pointerEvents=expanded?'auto':(listing&&!sel||opened!==null||closing)?'none':'auto'
  el.setAttribute('aria-hidden',listing&&!sel?'true':'false')
  el.tabIndex=listing&&!sel||opened!==null||closing?-1:0
  rows[i].classList.toggle('on',sel)
  const dest=target(i),m=poses[i]
  if(immediate||!m.now){m.now=dest;m.to=null;m.v={};draw(i,dest)}
  else m.to=dest
 })
 $('restore').hidden=order.every((v,j)=>v===j)
 if(!immediate)wake()
}
function select(i,force=false){
 if(active===i&&!force)return
 active=i
 syncPreview()
 const cap=$('caption')
 cap.replaceChildren(document.createTextNode(data[i][0]),document.createElement('i'),document.createElement('span'))
 cap.lastChild.textContent=data[i][1]
 if(!reduce.matches)cap.animate([{opacity:.3,transform:'translateY(4px)'},{opacity:1,transform:'translateY(0)'}],{duration:220,easing:'ease-out'})
 layout()
}
function switchMode(to){
 if(gesture||opened!==null||closing)return
 if(to==='list')order.forEach(i=>$('items').append(rows[i]))
 mode=to
 syncPreview()
 document.body.classList.toggle('index',useList())
 $('index').inert=!useList()
 document.querySelector('.intro').inert=useList()
 $('under').inert=useList()
 $('fan').setAttribute('aria-pressed',!useList());$('list').setAttribute('aria-pressed',useList())
 suppressHover=true
 layout()
}
// Reorder the underlying slots while the selected print stays under the pointer.
function start(e,i){
 if(resume.open||gesture||useList()||opened!==null||closing||!e.isPrimary||e.button!==0)return
 const n=poses[i].now
 gesture={i,id:e.pointerId,x:e.clientX,y:e.clientY,base:{...n},before:[...order],last:e.clientX,time:performance.now()}
 cards[i].setPointerCapture(e.pointerId)
 select(i)
}
function drag(e){
 const g=gesture
 if(!g||g.id!==e.pointerId)return
 let dx=e.clientX-g.x,dy=e.clientY-g.y
 if(!dragPose&&Math.hypot(dx,dy)<6)return
 if(!dragPose)document.body.classList.add('dragging')
 const b=g.base,s=b.w*1.055,now=performance.now()
 let velocity=(e.clientX-g.last)/Math.max(10,now-g.time)
 g.time=now;g.last=e.clientX
 dragPose={x:clamp(b.x+dx,s*.3,innerWidth-s*.3),y:clamp(b.y+dy-6,s*.35,innerHeight-s*.35),w:s,h:s,r:clamp(velocity*2.6+dx*.012,-9,9),o:1}
 const slotsNow=slots(),dist=slotsNow.map(a=>Math.hypot(a.x-dragPose.x,(a.y-dragPose.y)*(innerWidth<680?1:.24)))
 const idx=order.indexOf(g.i),next=dist.indexOf(Math.min(...dist))
 if(next!==idx&&dist[next]+b.w*.085<dist[idx]){
  order.splice(idx,1);order.splice(next,0,g.i)
 }
 layout()
}
function release(e,cancel=false){
 const g=gesture
 if(!g||(e&&g.id!==e.pointerId))return
 const moved=!!dragPose
 gesture=dragPose=null
 document.body.classList.remove('dragging')
 if(cards[g.i].hasPointerCapture(g.id))cards[g.i].releasePointerCapture(g.id)
 if(cancel)order=g.before
 if(moved||cancel){
  if(moved&&e)prevPoint=[e.clientX,e.clientY]
  suppressHover=true
  for(let key in poses[g.i].v)poses[g.i].v[key]*=.24
  layout()
 }else open(g.i,cards[g.i])
}
function stopFilm(i){
 const video=videos[i]
 demoViewport.unobserve(video)
 video.pause()
 video.removeAttribute('src')
 video.load()
 cards[i].classList.remove('unavailable')
 cards[i].classList.remove('ready')
 videos[i].tabIndex=-1;videos[i].inert=true
}
function node(tag,value,className){
 const element=document.createElement(tag)
 if(className)element.className=className
 element.textContent=value
 return element
}
const story=$('story'),chapters=$('chapters')
function showDetails(i){
 const name=data[i][0],study=studies[name]
 panel.classList.toggle('vertical',!!media[i].portrait)
 panel.classList.toggle('meal',!!study.recording||name==='DoWhat')
 $('statsNote').hidden=!study.statsNote
 $('statsNote').textContent=study.statsNote||''
 panel.scrollTop=0
 $('reelCaption').hidden=!study.caption
 $('reelCaption').textContent=study.caption||''
 $('caseName').textContent=name
 $('area').textContent=study.category
 $('period').textContent=study.date
 $('lead').textContent=study.lead
 $('stage').style.aspectRatio=['16 / 9','720 / 1600','1170 / 2532','1280 / 720'][i]
 $('stats').replaceChildren(...study.stats.map(([count,unit,label])=>{
  const item=node('div',''),number=node('dd',count)
  number.append(node('span',unit))
  item.append(node('dt',label),number)
  return item
 }))
 $('account').replaceChildren(...study.sections.map(([title,description])=>{
  const block=node('section','')
  block.append(node('h3',title),node('p',description))
  return block
 }))
 for(const [title,...paragraphs] of study.details||[]){
  const block=node('details','')
  block.append(node('summary',title),...paragraphs.map(text=>node('p',text)))
  $('account').append(block)
 }
 if(study.flows){
  const flows=node('div','','paths')
  for(const [label,...steps] of study.flows){
   const row=node('div','','path')
   row.append(node('strong',label),...steps.map(step=>node('span',step)))
   flows.append(row)
  }
  $('account').lastElementChild.append(flows)
 }
 if(study.screenshots){
  const pair=node('div','','trainingShots')
  for(const [src,label] of study.screenshots){
   const figure=node('figure',''),img=new Image(390,844)
   img.alt=label
   img.src=src
   figure.append(img,node('figcaption',label))
   pair.append(figure)
  }
  $('account').lastElementChild.append(pair)
 }
 if(study.links){
  const links=node('div','','projectLinks')
  for(const [label,url] of study.links){
   const a=node('a',label,'original')
   a.href=url
   a.target='_blank'
   a.rel='noopener'
   a.onclick=()=>videos[i].pause()
   links.append(a)
  }
  $('account').append(links)
 }
 if(study.recording){
  const a=node('a','看原始操作录屏','original')
  a.href=study.recording
  a.target='_blank'
  a.rel='noopener'
  a.onclick=()=>videos[i].pause()
  $('account').append(a)
 }
 const video=videos[i]
 chapters.replaceChildren(...study.chapters.map(([at,label])=>{
  const b=node('button','')
  b.append(node('time','0:'+String(Math.floor(at)).padStart(2,'0')),node('span',label))
  b.onclick=()=>{
   if(opened!==i)return
   const box=$('stage').getBoundingClientRect()
   if(box.top<60||box.bottom>innerHeight)panel.scrollTo({top:Math.max(0,box.top+panel.scrollTop-78),behavior:reduce.matches?'instant':'smooth'})
   video.currentTime=at
   video.play().catch(()=>{})
  }
  return b
 }))
 function markChapter(){
  if(opened!==i)return
  const idx=study.chapters.findLastIndex(([start])=>start<=video.currentTime+.01)
  Array.from(chapters.children).forEach((b,k)=>{
   if(k===idx)b.setAttribute('aria-current','true')
   else b.removeAttribute('aria-current')
  })
 }
 video.ontimeupdate=markChapter
 markChapter()
}
panel.addEventListener('click',e=>{
 if(e.target===story||e.target===panel)close()
})
new ResizeObserver(()=>{
 if(opened!==null&&panel.classList.contains('study'))layout()
}).observe(story.querySelector('.storyGrid'))
function open(i,origin){
 if(resume.open||opened!==null||gesture||closing)return
 const id=++token
 returnEl=origin
 select(i);opened=i
 poses[i].openedAt=performance.now()
 stopPreview()
 showDetails(i)
 panel.inert=false;home.inert=true
 document.body.classList.add('modal')
 cards.forEach((el,j)=>{el.inert=j!==i})
 const el=cards[i],video=videos[i]
 panel.append(el)
 // Keep player and controls inside the dialog's accessibility tree.
 el.style.position=media[i].promo?'absolute':'fixed';el.removeAttribute('role');el.removeAttribute('aria-label')
 if(media[i].promo)video.poster=media[i].demo+'.webp'
 video.muted=true
 video.src=video.dataset.src
 video.preload='metadata'
 demoViewport.observe(video)
 video.removeAttribute('inert');video.tabIndex=0;video.currentTime=0
 el.classList.remove('unavailable')
 video.onerror=()=>{if(opened===i)el.classList.add('unavailable')}
 if(!reduce.matches&&!document.hidden)video.play().catch(()=>{})
 layout()
 $('close').focus({preventScroll:true})
 setTimeout(()=>{if(token===id&&opened===i)el.classList.add('ready')},reduce.matches?0:330)
}
function close(next=null){
 if(opened===null||closing)return
 const i=opened,id=++token,el=cards[i]
 if(panel.classList.contains('study')){
  // The expanded card uses document coordinates inside the scrollable detail view.
  const pose=poses[i]
  pose.now.y-=panel.scrollTop
  pose.to=null
  pose.v={}
  if(pose.now.y+pose.now.h/2<0)pose.now.o=0
  draw(i,pose.now)
 }
 videos[i].ontimeupdate=null
 stopFilm(i)
 deck.append(el)
 el.style.position=''
 el.setAttribute('role','button');el.setAttribute('aria-label','播放 '+data[i][0]+' 演示')
 opened=null;closing=true;suppressHover=true
 document.body.classList.remove('modal')
 panel.inert=true
 layout()
 el.style.zIndex=79
 setTimeout(()=>{
  if(token!==id)return
  closing=false;home.inert=false
  cards.forEach(c=>c.inert=false)
  layout()
  if(next!==null)open(next,useList()?rows[next]:cards[next])
  else if(fromCV){fromCV=false;showCV(true);$('cvprojects').querySelectorAll('button')[[1,0,2,3].indexOf(i)].focus({preventScroll:true})}
  else if(returnEl)returnEl.focus({preventScroll:true})
  syncPreview()
 },reduce.matches?0:505)
}
function shift(dir){
 if(gesture||closing)return
 const to=order[(order.indexOf(active)+dir+4)%4]
 suppressHover=true
 if(opened!==null){close(to);return}
 select(to)
 if(cards.includes(document.activeElement)||rows.includes(document.activeElement))(useList()?rows[to]:cards[to]).focus({preventScroll:true})
}
function reset(){
 if(gesture||opened!==null||closing)return
 order=[0,1,2,3];if(useList())rows.forEach(r=>$('items').append(r));select(1,true);layout()
}
data.forEach(([name,sub,desc,pos],i)=>{
 const el=document.createElement('div')
 el.setAttribute('role','button');el.setAttribute('aria-label','播放 '+name+' 演示')
 el.className='card';el.style.setProperty('--pos',pos)
 el.innerHTML='<div class="frame"><div class="art"></div><div class="label">'+name+'<b></b></div><div class="play"></div><video inert class="film" muted playsinline controls preload="none" tabindex="-1" aria-label="'+name+' 流程演示" data-src="'+media[i].demo+'.mp4"></video></div>'
 if(media[i].promo){
  el.classList.add('has-trailer')
  el.querySelector('.frame').style.setProperty('--poster','url("'+media[i].promo+'.webp")')
 }
 const retry=document.createElement('button')
 retry.textContent='视频未加载，点击重试';retry.className='retry'
 retry.onclick=()=>{el.classList.remove('unavailable');videos[i].load();videos[i].play().catch(()=>{})}
 el.querySelector('.frame').append(retry)
 deck.append(el);cards.push(el);videos.push(el.querySelector('video'));poses.push({v:{}})
 let row=document.createElement('button');row.innerHTML=name+'<span>'+sub+'</span>'
 if(studies[name].recording||name==='DoWhat')row.append(node('small',desc,'mealSummary'))
 $('items').append(row);rows.push(row)
 // On touch screens the first tap takes the place of hovering a new row.
 let touchSelect=false
 row.onpointerdown=e=>{touchSelect=(e.pointerType!=='mouse'||innerWidth<=680)&&active!==i&&!!media[i].promo}
 row.onclick=e=>{
  if(touchSelect&&e.detail){touchSelect=false;select(i);return}
  open(i,row)
 }
 row.onpointerenter=e=>{if(innerWidth>680&&e.pointerType==='mouse'&&!gesture&&!suppressHover&&opened===null&&!closing)select(i)}
 row.onfocus=()=>{if(!closing&&opened===null)select(i)}
 el.onpointerdown=e=>start(e,i)
 el.onlostpointercapture=e=>release(e,true)
 
 el.onfocus=()=>{if(!gesture&&opened===null&&!closing)select(i)}
 el.onclick=e=>{if(useList()&&opened===null&&!closing||e.detail===0&&opened===null&&!closing)open(i,el)}
 el.onkeydown=e=>{if(opened===null&&['Enter',' '].includes(e.key)){e.preventDefault();open(i,el)}}
})
window.addEventListener('pointermove',e=>{
 if(resume.open)return
 if(gesture){drag(e);prevPoint=[e.clientX,e.clientY];return}
 if(prevPoint&&Math.hypot(e.clientX-prevPoint[0],e.clientY-prevPoint[1])<(suppressHover?8:1))return
 prevPoint=[e.clientX,e.clientY];suppressHover=false
 if(opened===null&&!closing&&e.pointerType==='mouse'&&(!useList()||innerWidth>680)){
  const idx=(useList()?rows:cards).findIndex(c=>c.contains(e.target))
  if(idx>=0)select(idx)
 }
})
window.addEventListener('pointerup',e=>release(e))
window.addEventListener('pointercancel',e=>release(e,true))
window.addEventListener('blur',()=>release(null,true))
window.addEventListener('keydown',e=>{
 if(resume.open)return
 if(e.key==='Escape'){if(gesture)release(null,true);else if(!document.fullscreenElement)close();return}
 if(opened!==null){
  if(!story.hidden&&e.target!==videos[opened]&&['PageDown','PageUp','Home','End'].includes(e.key)){
   e.preventDefault()
   const to=e.key==='Home'?0:e.key==='End'?panel.scrollHeight:panel.scrollTop+panel.clientHeight*.8*(e.key==='PageDown'?1:-1)
   panel.scrollTo({top:to,behavior:reduce.matches?'instant':'smooth'})
  }
  if(e.key==='Tab'){
   const markers=story.hidden?[]:Array.from(chapters.children)
   const player=cards[opened].classList.contains('unavailable')?cards[opened].querySelector('.retry'):videos[opened]
   const tabs=[$('close'),player,...markers,...$('account').querySelectorAll('summary,a.original'),$('another')]
   e.preventDefault();tabs[(tabs.indexOf(document.activeElement)+(e.shiftKey?tabs.length-1:1))%tabs.length].focus()
  }

  return
 }
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();shift(e.key==='ArrowRight'?1:-1)}
 if(e.key==='Enter'&&e.target===document.body)open(active,cards[active])
})
$('shade').onclick=()=>close()
$('close').onclick=()=>close()
$('another').onclick=()=>shift(1)
$('prev').onclick=()=>shift(-1)
$('next').onclick=()=>shift(1)
$('reset').onclick=()=>{reset();switchMode('fan')}
$('restore').onclick=reset
$('list').onclick=()=>switchMode('list')
$('fan').onclick=()=>switchMode('fan')
window.addEventListener('resize',()=>{if(gesture)release(null,true);layout(true)})
$('index').ontransitionend=()=>layout()
select(1,true);layout(true)
if(!reduce.matches){
 cards.forEach((c,i)=>{const a=poses[i].now;poses[i].now={...a,x:innerWidth/2+(a.x-innerWidth/2)*.3,y:a.y+50,r:0,o:0}})
 layout()
}

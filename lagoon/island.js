// A map has the same paths by day and by night. A visit stays in this browser.
{
 const coast=$('#coast'),terrain=$('.isleTerrain'),lamp=$('#flipLight'),zoom=$('#zoomMap')
 const flags=all('.flag',coast),stories=all('.spotStory'),dots=all('.stopDots button')
 const walker=$('.walker'),arc=$('.way')
 const quiet=quietMotion
 const visits=new Set(pref('isle',[]).filter(id=>flags.some(b=>b.dataset.place===id)))
 let active=-1,walking,dragging,block=0
 const indexAt=()=>flags.findIndex(b=>b.dataset.place===location.hash.slice(1))
 const number=n=>(n+flags.length)%flags.length
 const anchor=(i)=>[flags[i].offsetLeft/terrain.offsetWidth*1000,flags[i].offsetTop/terrain.offsetHeight*625]
 const harbor=i=>{
  const [x,y]=anchor(i)
  const padding=(flags[i].offsetWidth/2+walker.offsetWidth/2+4)*1000/terrain.offsetWidth
  return [x+(i===2?-1:1)*Math.max(69,padding),y+24]
 }
 function moveTo(x,y){
  walker.style.left=x/10+'%';walker.style.top=y/6.25+'%'
 }
 function travel(i,prev){
  cancelAnimationFrame(walking)
  const [x,y]=harbor(i)
  arc.removeAttribute('d')
  if(prev<0||prev===i||quiet()){moveTo(x,y);return}
  const startX=parseFloat(walker.style.left)*10,startY=parseFloat(walker.style.top)*6.25
  const cx=(startX+x)*.5,cy=Math.max(26,(startY+y)*.5-Math.min(146,Math.abs(x-startX)*.35))
  const start=performance.now(),duration=Math.max(420,Math.min(920,Math.hypot(startX-x,startY-y)*1.25))
  arc.style.opacity=1
  function frame(now){
   const u=Math.min(1,(now-start)/duration),a=u*u*(3-2*u)
   const mx=startX+(cx-startX)*a,my=startY+(cy-startY)*a
   const tx=mx*(1-a)+(cx+(x-cx)*a)*a,ty=my*(1-a)+(cy+(y-cy)*a)*a
   arc.setAttribute('d',`M${startX},${startY} Q${mx},${my} ${tx},${ty}`)
   moveTo(tx,ty)
   if(u<1)walking=requestAnimationFrame(frame)
   else{
    motion(walker,[{scale:'.82'},{scale:'1.14',offset:.52},{scale:'1'}],360)
    arc.style.opacity=0
    motion(arc,[{opacity:.92},{opacity:0}],760)
   }
  }
  walking=requestAnimationFrame(frame)
 }
 const center=()=>{
  const flag=flags[active]
  if(coast.classList.contains('closer'))coast.scrollTo({left:flag.offsetLeft-coast.clientWidth*.5,top:flag.offsetTop-coast.clientHeight*.5,behavior:quiet()?'instant':'smooth'})
 }
 function choose(i,write=true){
  const prev=active
  active=number(i)
  const id=flags[active].dataset.place
  if(write)history.replaceState(null,'','#'+id)
  visits.add(id);put('isle',[...visits])
  flags.forEach((b,j)=>{
   b.classList.toggle('visited',visits.has(b.dataset.place))
   b.setAttribute('aria-pressed',j===active)
   dots[j].setAttribute('aria-pressed',j===active)
   stories[j].hidden=j!==active
  })
  const tally=$('#footprints')
  tally.textContent=visits.size===flags.length?'六处都逛过了':'逛过 '+visits.size+' / '+flags.length+' 处'
  travel(active,prev);center()
  if(prev!==-1&&prev!==active)motion(stories[active],[{opacity:.32,translate:'0 7px'},{opacity:1,translate:'none'}],420)
 }
 const followUrl=()=>choose(Math.max(0,indexAt()),false)
 flags.forEach((flag,i)=>{
  flag.onclick=()=>{if(performance.now()>=block)choose(i)}
  dots[i].onclick=()=>choose(i)
 })
 $('#nextStop').onclick=()=>choose(active+1)
 $('#prevStop').onclick=()=>choose(active-1)
 $('#copyStop').onclick=()=>copyText(canonical+'#'+flags[active].dataset.place)
 function light(){
  const night=root.dataset.theme==='night'
  $('span',lamp).textContent=night?'看白天':'看夜景'
  $('use',lamp).setAttribute('href','/lagoon/ui.svg#'+(night?'sun':'moon'))
 }
 lamp.onclick=theme
 light()
 new MutationObserver(light).observe(root,{attributes:true,attributeFilter:['data-theme']})
 function zoomName(){
  const large=coast.classList.contains('closer'),name=large?'查看全岛':'放大地图'
  zoom.setAttribute('aria-pressed',large)
  zoom.setAttribute('aria-label',name)
  $('span',zoom).textContent=name
 }
 function switchZoom(){
  coast.classList.toggle('closer')
  zoomName()
  center()
 }
 zoom.onclick=switchZoom;zoomName()
 coast.addEventListener('pointerdown',e=>{
  if(e.pointerType==='touch'||!coast.classList.contains('closer')||e.button!==0)return
  dragging={x:e.clientX,y:e.clientY,top:coast.scrollTop,left:coast.scrollLeft,id:e.pointerId}
 })
 coast.addEventListener('pointermove',e=>{
  if(!dragging)return
  const dx=e.clientX-dragging.x,dy=e.clientY-dragging.y
  if(dx*dx+dy*dy>25){
   if(!coast.hasPointerCapture(e.pointerId))coast.setPointerCapture(e.pointerId)
   coast.classList.add('dragging')
   block=performance.now()+180
   coast.scrollBy({left:dragging.left-dx-coast.scrollLeft,top:dragging.top-dy-coast.scrollTop,behavior:'instant'})
  }
 })
 function release(){dragging=null;coast.classList.remove('dragging')}
 addEventListener('pointerup',release);addEventListener('pointercancel',release)
 addEventListener('hashchange',followUrl)
 addEventListener('keydown',e=>{
  if(panel.open||e.target.closest('input,textarea')||e.metaKey||e.altKey||e.ctrlKey||e.shiftKey)return
  if(e.key==='Escape'&&coast.classList.contains('closer'))switchZoom()
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
   e.preventDefault();choose(active+(e.key==='ArrowLeft'?-1:1))
   if(e.target.matches('.flag'))flags[active].focus({preventScroll:true})
  }
 })
 followUrl()
 const water=$('canvas',terrain),ctx=water.getContext('2d')
 let frame,visible=true,last=0,nowT=0,head=0,pulses=[]
 function ripple(e){
  if(quiet()||e.target.closest('button')||dragging||performance.now()-head<86)return
  const box=water.getBoundingClientRect()
  const x=(e.clientX-box.left)/box.width,y=(e.clientY-box.top)/box.height
  if(y>.8||x<.07||x>.915||y<.075||((x-.488)**2+(y-.427)**2<.007)){
   head=performance.now();pulses.push([x*1000,y*625,nowT])
  }
 }
 coast.addEventListener('pointermove',ripple,{passive:true})
 coast.addEventListener('pointerdown',ripple,{passive:true})
 function paint(now){
  frame=requestAnimationFrame(paint)
  if(now-last<32)return
  nowT+=Math.min(now-last,50)/1000
  last=now
  const night=root.dataset.theme==='night'
  ctx.clearRect(0,0,1000,625)
  ctx.globalCompositeOperation='lighter'
  ctx.fillStyle=night?'#74e9ff':'#ffebaa'
  for(let i=1;i<=165;i++){
   let x=i*.61803%1,y=i*.46271%1
   if(y<.83&&x>.076&&x<.921&&y>.07&&Math.pow(x-.48,2)+Math.pow(y-.426,2)>.005)continue
   const hour=nowT*(.51+i%4*.215)+13*i
   ctx.globalAlpha=.24*(1+Math.cos(hour*2))
   ctx.beginPath()
   ctx.ellipse(x*1000+Math.sin(hour)*9,y*625+Math.cos(hour)*2,2+Math.sin(hour),.75,0,0,7);ctx.fill()
  }
  ctx.strokeStyle='#c6fcff'
  pulses=pulses.filter(([,,at])=>nowT-at<1)
  for(const [x,y,at] of pulses){
   const age=nowT-at
   ctx.globalAlpha=.57*(1-age)
   ctx.beginPath();ctx.ellipse(x,y,age*29,age*12,0,0,7);ctx.stroke()
  }
  ctx.save()
  ctx.translate(875,268);ctx.scale(Math.cos(nowT*.92),1)
  const g=ctx.createLinearGradient(1,0,175,0)
  g.addColorStop(0,'rgba(255,220,134,.94)');g.addColorStop(1,'rgba(255,207,103,0)')
  ctx.globalAlpha=night?.63:.18;ctx.fillStyle=g
  ctx.beginPath();ctx.moveTo(0,-3);ctx.lineTo(185,-33);ctx.lineTo(185,35);ctx.lineTo(0,3);ctx.fill()
  ctx.restore()
  if(night){
   for(let j=0;j<28;j++){
    const x=130+(j*213%681)+9*Math.cos(j+nowT),y=110+(j*87%307)+10*Math.sin(nowT*.81+j)
    ctx.globalAlpha=.18*(1+Math.cos(nowT*2.1+j));ctx.fillStyle='#ffdf77'
    ctx.beginPath();ctx.arc(x,y,3.4,0,7);ctx.fill()
    ctx.globalAlpha*=2
    ctx.beginPath();ctx.arc(x,y,1.4,0,7);ctx.fill()
   }
  }
 }
 function sync(){
  cancelAnimationFrame(frame)
  if(document.hidden||!visible||quiet()){
   ctx.clearRect(0,0,1000,625)
   cancelAnimationFrame(walking)
   arc.removeAttribute('d')
   if(active>=0)moveTo(...harbor(active))
   return
  }
  frame=requestAnimationFrame(paint)
 }
 new ResizeObserver(([entry])=>{
  const d=Math.min(1.75,devicePixelRatio)
  water.width=entry.contentRect.width*d;water.height=entry.contentRect.height*d
  ctx.setTransform(water.width/1000,0,0,water.height/625,0,0)
  cancelAnimationFrame(walking);arc.removeAttribute("d");moveTo(...harbor(active))
  sync()
 }).observe(terrain)
 new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync()}).observe(terrain)
 document.addEventListener('visibilitychange',sync)
 reduced.addEventListener('change',sync)
 new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['class']})
}

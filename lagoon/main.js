const $=(sel,el=document)=>el.querySelector(sel),all=(sel,el=document)=>[...el.querySelectorAll(sel)]
const root=document.documentElement, reduced=matchMedia('(prefers-reduced-motion:reduce)')
// Read the preference at the change event, never inside requestAnimationFrame.
// Chromium can consume a pending MediaQueryList change if .matches is read by a frame first.
let reduceMotion=reduced.matches
reduced.addEventListener('change',event=>{reduceMotion=event.matches})
const pref=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}}
const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}}
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const motion=(el,frames,duration=420)=>{if(!quietMotion()&&!el.closest('.still'))el.animate(frames,{duration,easing:'cubic-bezier(.2,.82,.26,1)'})}
const panel=$('#panel'),body=$('section',panel)
function show(html,cls=''){
 panel.className=cls
 body.innerHTML=html
 if(!panel.open)panel.showModal()
 panel.scrollTop=0
}
$('#close').onclick=()=>panel.close()
panel.onclick=e=>{if(e.target===panel||panel.className==='lightbox')panel.close()}
const themeButton=$('#theme')
const quietMotion=()=>reduceMotion||root.classList.contains('motionOff')
let lightEffect
function syncThemeButton(){
 const text=root.dataset.theme==='night'?'切换到浅色':'切换到深色'
 themeButton.title=text
 themeButton.setAttribute('aria-label',text)
}
function switchLight(e){
 const change=()=>{
  const value=root.dataset.theme==='night'?'day':'night'
  root.dataset.theme=value
  syncThemeButton()
  try{localStorage.theme=value}catch{}
 }
 if(lightEffect){lightEffect.skipTransition();change();return}
 if(!document.startViewTransition||panel.open||quietMotion()||$('#coast')){
  change()
  return
 }
 const box=themeButton.getBoundingClientRect()
 const x=e?.clientX||box.left+box.width/2||innerWidth*.5,y=e?.clientY||box.top+box.height/2||innerHeight*.4
 root.style.setProperty('--origin-x',x+'px')
 root.style.setProperty('--origin-y',y+'px')
 root.classList.add('switchLight')
 const effect=document.startViewTransition(change)
 lightEffect=effect
 const done=()=>{if(lightEffect===effect){root.classList.remove('switchLight');lightEffect=null}}
 effect.ready.catch(()=>{})
 effect.finished.then(done,done)
}
function updateMotion(){
 const section=$('[data-group="move"]',body)
 if(section)section.hidden=reduceMotion
 if(!quietMotion())return
 lightEffect?.skipTransition()
 for(const animation of document.getAnimations()){
  if(animation.effect?.target?.ownerDocument===document)animation.cancel()
 }
 for(const key of ['--tx','--ty'])$('#feature')?.style.removeProperty(key)
}
reduced.addEventListener('change',updateMotion)
addEventListener('motionchange',updateMotion)
themeButton.onclick=switchLight
syncThemeButton()
// A cached article or list may return with an older theme or motion preference.
addEventListener('pageshow',e=>{
 if(!e.persisted)return
 reduceMotion=reduced.matches
 try{root.dataset.theme=localStorage.theme||'day'}catch{}
 syncThemeButton()
 root.classList.toggle('motionOff',pref('paused',false))
 dispatchEvent(new Event('motionchange'))
})

// Chrome can route a second tap to the captured root while the theme is changing.
let secondTap
function overLight(event){
 const {left,top,right,bottom}=themeButton.getBoundingClientRect()
 return right>left&&event.clientX>=left&&event.clientX<right&&event.clientY>=top&&event.clientY<bottom
}
document.addEventListener('pointerdown',e=>{
 secondTap=lightEffect&&e.target===root&&e.button===0&&overLight(e)
 if(secondTap)lightEffect.skipTransition()
},true)
document.addEventListener('click',e=>{
 if(secondTap&&e.target===root&&overLight(e))switchLight(e)
 secondTap=false
},true)
function readPath(){try{return decodeURIComponent(location.pathname)}catch{return location.pathname}}
let catalog,full
const get=(url)=>fetch('/'+url).then(r=>{if(!r.ok)throw Error(r.status);return r.json()})
const load=()=>catalog??=get('lagoon/index.json?v=30').catch(err=>{catalog=null;throw err})
function entries(ps){return ps.map(p=>`<a href="/${esc(p.path)}" class="entry"><time>${esc(p.day)}</time>${esc(p.title)}</a>`).join('')||'<p>这里还没有文章。</p>'}
const saved=()=>pref('saved',[])
const withEssays=ps=>ps.flatMap(p=>p.hasEssay?[p,{...p,path:'essays/'+p.slug+'/',title:p.title+' · 随笔',text:p.essayText||'',intro:p.essayIntro||p.essayText?.slice(0,76)||'',context:0,turns:null,sections:null,essay:true}]:[p])
if($('#lucky'))$('#lucky').onclick=async()=>{
 try{
  const ps=await load()
  location.href='/'+ps[Math.floor(Math.random()*ps.length)].path
 }catch{toast('文章列表暂时没载入，请稍后再试')}
}
const feature=$('#feature')
if(pref('paused',false))root.classList.add('motionOff')
if(feature){
 let plume=[-500,-500,0],aim=[-500,-500,0],ripples=[],lastRipple=-1
 feature.addEventListener('pointermove',e=>{
  const b=feature.getBoundingClientRect()
  if(!playing||reduceMotion)return
  aim=[e.clientX-b.left,e.clientY-b.top,1]
  if(!scene&&aim[1]>h*.54&&t-lastRipple>.14){ripples.push([t,...aim]);lastRipple=t}
 },{passive:true})
 feature.addEventListener('pointerleave',()=>aim[2]=0)
 let scene=0,t=0,elapsed=0,playing=!pref('paused',false),visible=true,frame,last,points=[]
 const seal=$('#seal'),controls=all('.scenes button'),cv=$('canvas'),ctx=cv.getContext('2d')
 // The timer counts visible time only. Looking at the article or tabbing to it freezes it.
 const delay=9800
 let inspecting=false
 feature.addEventListener('pointerenter',e=>{inspecting=e.pointerType==='mouse'})
 feature.addEventListener('pointerleave',()=>{inspecting=false})
 function switchTo(i){
  elapsed=0
  feature.style.setProperty('--elapsed',0)
  if((i+controls.length)%controls.length===scene)return
  scene=(i+controls.length)%controls.length; tint(scene)
  all('.backdrop',feature).forEach(img=>img.classList.toggle('current',Number(img.dataset.stage)===scene))
  seal.disabled=scene!==0
  seal.tabIndex=scene?-1:0
  feature.dataset.scene=scene
  controls.forEach((el,j)=>{
   el.setAttribute('aria-pressed',j===scene)
   all('.slide',feature)[j].hidden=j!==scene
  })
  motion($('.slide:not([hidden]) div'),[{opacity:0,translate:'0 4px'},{opacity:0,offset:.33},{opacity:1,translate:'0'}],390)
  if(scene===0)motion($('#island'),[{translate:'0 3%'},{translate:'0 0'}],370)
  draw()
 }
 controls.forEach((b,i)=>b.onclick=()=>switchTo(i))
 let begin,stopTap=0
 feature.addEventListener('click',e=>{if(performance.now()<stopTap){e.stopImmediatePropagation();e.preventDefault()}},true)
 feature.addEventListener('dragstart',e=>e.preventDefault())
 feature.addEventListener('pointercancel',()=>begin=null)
 feature.addEventListener('pointerdown',e=>{begin=e.isPrimary&&e.button===0?[e.clientX,e.clientY]:null})
 feature.addEventListener('pointerup',e=>{
  if(!begin)return
  let dx=begin[0]-e.clientX
  if(Math.abs(dx)>50&&Math.abs(e.clientY-begin[1])<Math.abs(dx)*.65){stopTap=performance.now()+230;switchTo(scene+Math.sign(dx))}
  begin=null
 })
 feature.addEventListener('keydown',e=>{if(!e.metaKey&&!e.ctrlKey&&!e.altKey&&['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();switchTo(scene+(e.key==='ArrowRight'?1:-1));controls[scene].focus()}})
 seal.onclick=()=>{
  motion($('#island'),[{transform:'none'},{transform:'translateY(4%) rotate(3deg)',offset:.15},{transform:'translateY(-9%) rotate(-5deg)',offset:.48},{transform:'translateY(2%) rotate(1deg)',offset:.79},{transform:'none'}],820)
  if(!playing||reduceMotion)return
  const r=seal.getBoundingClientRect(),f=feature.getBoundingClientRect()
  for(let i=0;i<26;i++)points.push({x:r.left-f.left+r.width*(i%2?.18:.82),y:r.bottom-f.top-25,vx:(i%2?-1:1)*(30+Math.random()*145),vy:-80-Math.random()*245,at:t})
 }
 let w,h
 function draw(){
  ctx.clearRect(0,0,w,h)
  if(!playing||!visible||reduceMotion||document.hidden)return
  plume=plume.map((n,i)=>n+(aim[i]-n)*.3)
  if(scene){
   weather(ctx,scene,w,h,t,plume)
   return
  }
  ripples=ripples.filter(([a])=>t-a<1.1)
  for(const [a,x,y] of ripples){
   const age=(t-a)/1.1
   ctx.strokeStyle='rgba(230,254,255,'+(.7*(1-age))+')'
   ctx.beginPath();ctx.ellipse(x,y,age*58,age*16,0,0,7);ctx.stroke()
  }
  for(let i=1;i<=66;i++){
   const a=t*(.45+i%5*.2)+i*16,x=(i*.618034%1)*w+Math.cos(a*.3)*8
   const y=scene===1?(i*.414%1)*h:h*(.6+.395*(i*.414%1))+Math.sin(a)*2
   const r=(1+Math.sin(a))*(i%9?1:3.4)
   ctx.fillStyle='rgba(255,255,255,.85)'
   ctx.beginPath()
   if(i%9){ctx.ellipse(x,y,scene===1?r:r*3,r*.56,0,0,7)}else{
    for(let j=0;j<8;j++){const l=r*(j%2?.28:1.25);ctx.lineTo(x+Math.cos(j*Math.PI/4)*l,y+Math.sin(j*Math.PI/4)*l)}
   }ctx.fill()
  }
  points=points.filter(p=>t-p.at<.92)
  for(const p of points){
   let u=t-p.at
   ctx.fillStyle=scene===1?'#ffe483':'#fff'
   ctx.beginPath();ctx.arc(p.x+p.vx*u,p.y+p.vy*u+347*u*u,5*(1-u),0,7);ctx.fill()
  }
 }
 function tick(now){
  if(!playing||!visible||document.hidden||reduceMotion)return
  if(!last||now-last>30){
   const delta=Math.min(now-(last||now),65)
   t+=delta/1000
   last=now
   const focused=feature.contains(document.activeElement)&&document.activeElement.id!=='motion'
   if(!inspecting&&!begin&&!focused&&!panel.open){
    elapsed+=delta
    if(elapsed>=delay)switchTo(scene+1)
    else feature.style.setProperty('--elapsed',(elapsed/delay).toFixed(3))
   }
   draw()
  }
  frame=requestAnimationFrame(tick)
 }
 function refresh(){
  cancelAnimationFrame(frame)
  feature.classList.toggle('still',!playing||!visible||reduceMotion)
  $('#motion').hidden=reduceMotion
  $('#motion').title=playing?'暂停动画':'播放动画'
  $('#motion').setAttribute('aria-label',$('#motion').title)
  last=0
  if(playing&&visible&&!document.hidden&&!reduceMotion)frame=requestAnimationFrame(tick)
  else ctx.clearRect(0,0,w,h)
 }
 $('#motion').onclick=()=>liveMotion(!playing)
 addEventListener('motionchange',()=>{playing=!root.classList.contains('motionOff');refresh()})
 // The system can hide just the water layer. Its size can change while the hero stays put.
 new ResizeObserver(([entry])=>{
  const scale=Math.min(devicePixelRatio,2)
  w=entry.contentRect.width;h=entry.contentRect.height
  cv.width=Math.round(w*scale);cv.height=Math.round(h*scale)
  ctx.setTransform(scale,0,0,scale,0,0)
  draw()
 }).observe(cv)
 new IntersectionObserver(([e])=>{visible=e.isIntersecting;refresh()}).observe(feature)
 document.addEventListener('visibilitychange',refresh);reduced.addEventListener('change',refresh)

 function tint(n){
  const c=all('.slide',feature)[n].dataset.tone
  root.style.setProperty('--tone',c)
  $('meta[name="theme-color"]').content=c
  points.length=0
 }
 $('#prev').onclick=()=>switchTo(scene-1)
 $('#next').onclick=()=>switchTo(scene+1)
 feature.addEventListener('click',e=>{if(!e.target.closest('#motion'))elapsed=0},true)
 addEventListener('pointerup',()=>begin=null)
 addEventListener('blur',()=>{begin=null;inspecting=false})
 refresh()
}

function byDay(ps){
 const groups={}
 for(const p of ps)(groups[p.day]??=[]).push(p)
 return groups
}
function calendar(ps,year){
 let y=year||ps[0].day.slice(0,4)
 const years=[...new Set(ps.map(p=>p.day.slice(0,4)))]
 const days=byDay(ps)
 const pad=n=>String(n).padStart(2,'0')
 function paint(){
  let dots=''
  for(let m=1;m<13;m++)for(let d=1;d<=31;d++){
   if(d>new Date(+y,m,0).getDate()){dots+='<i></i>';continue}
   const date=y+'-'+pad(m)+'-'+pad(d),n=days[date]?.length||0
   dots+=`<button data-day="${date}" class="${n?'written':''}" style="--op:${Math.min(1,.37+n*.17)}" title="${date} · ${n} 篇" aria-label="${date} · ${n} 篇" ${n?'':'disabled'}></button>`
  }
  show(`<h2 id="panelTitle">写作日历　<select aria-label="日历年份">${years.map(a=>`<option ${a===y?'selected':''}>${a}</option>`).join('')}</select></h2><small>每行一个月，从 1 月开始。颜色越深，收录的文章越多。</small><div class="dots">${dots}</div><div id="dayList"></div>`)
  $('select',body).onchange=e=>{y=e.target.value;paint()}
  const buttons=all('.written',body)
  buttons.forEach(b=>b.onclick=()=>{
   buttons.forEach(a=>a.setAttribute('aria-pressed',a===b))
   $('#dayList').innerHTML=entries(days[b.dataset.day])
  })
  buttons.at(-1)?.click()
 }
 paint()
}
if($('#bars')||$('.pins'))load().then(ps=>{
 const bars=$('#bars'),year=$('#year'),week='一二三四五六日'
 function chart(){
  const subset=ps.filter(p=>p.day.startsWith(year.value))
  const groups=Array.from(week,(_,i)=>subset.filter(p=>(new Date(p.day).getUTCDay()+6)%7===i))
  const max=Math.max(...groups.map(a=>a.length))
  $('#numbers').innerHTML=`<b>${subset.length}</b> 篇　·　周${week[groups.findIndex(g=>g.length===max)]}收录最多，共 ${max} 篇`
  bars.replaceChildren()
  groups.forEach((g,i)=>{
   const b=document.createElement('button')
   b.innerHTML=`<small>${g.length}</small><i style="--h:${g.length/max*58}%"></i>${week[i]}`
   b.title='星期'+week[i]+' · '+g.length+' 篇';b.setAttribute('aria-label',b.title)
   if(!g.length)b.className='zero'
   b.onclick=()=>{
    all('button',bars).forEach(a=>a.classList.toggle('awake',a===b))
    show(`<h2 id="panelTitle">${year.value||'历年'} · ${b.title}</h2>`+entries(g))
   }
   bars.append(b)
  })
 }
 if(bars){
  const appear=new IntersectionObserver(([e])=>{
   if(!e.isIntersecting)return
   appear.disconnect()
   all('i',bars).forEach((el,i)=>motion(el,[{transform:'scaleY(0)'},{transform:'none'}],300+i*30))
  })
  appear.observe(bars)
 }
 if(year)year.onchange=chart
 if(bars)$('#calendar').onclick=()=>calendar(ps,year.value)
 if(bars)chart()
 if($('#finish')){
  const when=new Date()
  when.setDate(when.getDate()+ps.length-1)
  $('#finish').textContent='今天读第一篇，读完这 '+ps.length+' 篇就是 '+when.toLocaleDateString('zh-CN',{dateStyle:'long'})+'。'
  $('#pick').href='/'+ps[Math.floor(Math.random()*ps.length)].path
  const reveal=new IntersectionObserver(([e])=>{
   if(!e.isIntersecting)return
   reveal.disconnect()
   motion($('.recap'),[{opacity:.1,transform:'translateY(22px)'},{opacity:1,transform:'none'}],660)
  })
  reveal.observe($('.recap'))
  const stamp=new IntersectionObserver(es=>es.forEach(e=>{
   if(!e.isIntersecting)return
   stamp.unobserve(e.target)
   motion(e.target,[{opacity:0,transform:'scale(1.12) rotate(-6deg)'},{opacity:1,transform:'scale(.94)',offset:.72},{transform:'none'}],420+Number(e.target.dataset.pin)%3*130)
  }))
  all('[data-pin]').forEach(b=>stamp.observe(b))
 }
 const old=ps.filter(p=>!p.slug).reverse()
 const nights=old.filter(p=>{let h=(new Date(p.date).getUTCHours()+8)%24;return h<5})
 const peak=Object.values(byDay(old)).sort((a,b)=>b.length-a.length)[0]
 const gap=Math.round((Date.parse(ps.filter(p=>p.slug).at(-1)?.day)-Date.parse(old.at(-1).day))/86400000)
 const awards=[
 ['第一次起飞','2021 年 1 月 3 日，用 Notepad++ 手敲的第一篇博客。',old.find(p=>p.title.includes('第一篇博客'))],
 ['百篇纪念','写到第 100 篇时，博客里还满是大学的课。',old[99]],
 ['熬夜大王',`大学时有 ${nights.length} 篇文章的时间戳落在凌晨 0 点到 5 点。${(new Date(nights[0].date).getUTCHours()+8)%24} 点还在发文。`,nights[0]],
 ['一天几更',`${peak[0].day} 一天收录了 ${peak.length} 篇，大学期间最多的一天。`,peak[0]],
 ['终于想起密码',`距离大学最后一篇，隔了 ${gap} 天才迎来下一批稿子。`,ps.filter(p=>p.slug).at(-1)],
 ['脑洞大开','六岁时想过“我为什么是我”，后来把这个问题写进了博客。',ps.find(p=>p.slug==='words')],
 ['装潢队长','把当年折腾 Butterfly 主题踩过的坑，写成了教程。',old.find(p=>p.title.includes('配置butterfly'))],
 ['暑假也刷题','2021 年的暑假，留下了四篇 LeetCode 训练记录。',old.find(p=>p.title.includes('leetcode训练（四）'))],
 ['终于考完了','大学的最后一门考试，给复习笔记系列画了句号。',old.at(-1)]
 ]
 all('[data-pin]').forEach((b,i)=>{
  const [name,desc,p]=awards[i]
  $('span',b).textContent=name;b.setAttribute('aria-label',name);b.title=name
  if(!p){b.hidden=true;return}
  b.onclick=()=>{
   show(`<div class="prize">${$('i',b).outerHTML}<h2 id="panelTitle">${name}</h2><p>${desc}</p><a class="primary" href="/${esc(p.path)}">阅读这篇文章 →</a></div>`)
   const badge=$('.pin',body)
   badge.onanimationend=()=>motion(badge,[{transform:'none'},{transform:`translateY(-${5+i}px) rotate(${i%2?-9:9}deg)`},{transform:'none'}],950)
  }
 })
}).catch(()=>{
 const stats=$('#numbers')
 if(stats)stats.textContent='数据未能载入，请刷新页面。'
 for(const box of all('.pins')){
  const link=document.createElement('a')
  link.href='/badges/'
  link.textContent='重新打开徽章墙 ↗'
  box.replaceChildren(link)
 }
})
// Keep the paragraph under the reader's eye when reflow changes its offset.
function holdReadingPlace(){
 const page=$('article')
 if(!page)return ()=>{}
 const focusY=Math.min(innerHeight*.31,233)
 let before=page.getBoundingClientRect(),children=page.children,anchor
 if(before.top<focusY&&before.bottom>focusY&&children.length){
  let lo=0,hi=children.length-1
  while(lo<hi){
   const m=(lo+hi)>>1
   if(children[m].getBoundingClientRect().bottom<focusY)lo=m+1
   else hi=m
  }
  anchor=children[lo]
 }else if(before.bottom<=focusY)anchor=$('#comments').getBoundingClientRect().top<innerHeight*.5?$('#comments'):$('.signature')
 if(!anchor)return ()=>{}
 // For a long paragraph, identify a visible character when the browser supports it.
 const rect=anchor.getBoundingClientRect()
 const x=Math.max(8,rect.left+rect.width*.44)
 let marker
 try{
  const at=document.caretPositionFromPoint?.(x,focusY)
  if(at){marker=new Range();marker.setStart(at.offsetNode,at.offset);marker.collapse(true)}
  else marker=document.caretRangeFromPoint?.(x,focusY)
  if(marker&&anchor.contains(marker.startContainer)&&marker.startContainer.nodeType===3){
   const point=marker.getBoundingClientRect()
   if(point.height&&Math.abs(point.top-focusY)<point.height+2)anchor=marker
  }
 }catch{}
 before=anchor.getBoundingClientRect()
 const fraction=Math.max(0,Math.min(1,(focusY-before.top)/Math.max(1,before.height)))
 const goal=before.top+fraction*before.height
 return ()=>{
  const after=anchor.getBoundingClientRect()
  const amount=after.top+fraction*after.height-goal
  if(Math.abs(amount)>.5)scrollBy({top:amount,behavior:'instant'})
 }
}
const sizes=['','20px','22px','15px']
function size(n){
 if(!Number.isInteger(n)||n<0||n>=sizes.length)n=0
 root.style.setProperty('--size',sizes[n])
 put('size',n)
}
function focusColumn(next){
 root.classList.toggle('single',next)
 put('single',next)
}
function liveMotion(on){
 root.classList.toggle('motionOff',!on)
 put('paused',!on)
 window.dispatchEvent(new Event('motionchange'))
}
function readerMenu(){
 // Take the text anchor before a modal covers it. Reuse it through all adjustments.
 const restore=holdReadingPlace()
 const ctrl=new AbortController(),{signal}=ctrl
 const align=()=>{if(!signal.aborted)restore()}
 let changed=false
 function reflow(apply){
  changed=true
  apply()
  align()
  requestAnimationFrame(align)
 }
 panel.addEventListener('close',()=>{
  if(!changed)return
  // A slow WebKit page can still settle on the initial fragment after the sheet closed.
  const stop=()=>ctrl.abort()
  for(const kind of ['pointerdown','wheel','touchmove','keydown','pagehide','hashchange']){
   addEventListener(kind,stop,{signal,passive:true,once:true})
  }
  align()
  requestAnimationFrame(align)
  const settle=()=>requestAnimationFrame(()=>{
   align()
   requestAnimationFrame(()=>{align();stop()})
  })
  if(document.readyState==='complete')settle()
  else{
   addEventListener('load',settle,{signal,once:true})
   addEventListener('scroll',align,{signal,passive:true})
   setTimeout(stop,9000)
  }
 },{once:true})
 const groups=[
  ['size','字号',[[3,'小'],[0,'默认'],[1,'大'],[2,'特大']]],
  ['leading','行间距',[[0,'默认'],[1,'宽松']]],
  ['layout','布局',[[0,'带侧栏'],[1,'专注阅读']]],
  ['light','外观',[[0,'日间'],[1,'夜间']]],
  ['move','动画',[[0,'暂停'],[1,'播放']]]
 ]
 show(`<h2 id="panelTitle">阅读设置</h2><div class="sample" tabindex="0" role="region" aria-label="阅读预览">${esc($('.digestText p')?.textContent||doc.dataset.title)}</div>
 ${groups.map(([key,label,entries])=>`<div class="line" data-group="${key}" role="group" aria-label="${label}"><span>${label}</span><div class="choice">${entries.map(([value,text])=>`<button data-value="${value}">${text}</button>`).join('')}</div></div>`).join('')}
 <div class="line"><button class="normal" id="resetReader">恢复默认</button><button class="primary" id="finishReader">继续阅读</button></div>`,'readerBox')
 function refresh(){
  const states={size:pref('size',0),leading:+root.classList.contains('roomy'),layout:+root.classList.contains('single'),light:+(root.dataset.theme==='night'),move:+!root.classList.contains('motionOff')}
  for(const group of all('[data-group]',body)){
   const key=group.dataset.group
   group.hidden=key==='layout'&&innerWidth<=1000||key==='move'&&reduceMotion
   for(const btn of all('button',group)){
    const v=Number(btn.dataset.value)
    btn.setAttribute('aria-pressed',v===states[key])
    btn.onclick=()=>{
     reflow(()=>{
      if(key==='size')size(v)
      if(key==='leading'){root.classList.toggle('roomy',!!v);put('roomy',!!v)}
      if(key==='light'&&v!==states.light)switchLight()
      if(key==='move')liveMotion(!!v)
      if(key==='layout')focusColumn(!!v)
     })
     refresh()
    }
   }
  }
 }
 $('#resetReader').onclick=()=>{
  reflow(()=>{
   size(0);focusColumn(false);root.classList.remove('roomy')
   put('roomy',false)
   if(root.dataset.theme==='night')switchLight()
   liveMotion(true)
  })
  refresh()
 }
 $('#finishReader').onclick=()=>panel.close()
 refresh()
}

if($('article')){
 const key=readPath().slice(1).replace(/index\.html$/,'')
 const mark=$('#bookmark')
 function sync(){mark.setAttribute('aria-pressed',saved().includes(key));mark.title=saved().includes(key)?'取消收藏':'收藏文章';mark.setAttribute('aria-label',mark.title)}
 mark.onclick=()=>{let s=saved();put('saved',s.includes(key)?s.filter(x=>x!==key):[...s,key]);sync()}
 sync()
 size(pref('size',0))
 root.classList.toggle('roomy',!!pref('roomy',false))
 $('#size').onclick=$('#preferences').onclick=readerMenu
 const illustrations=all('article img')
 illustrations.forEach(img=>{
  img.onclick=e=>{e.preventDefault();openGallery(img,illustrations.filter(el=>el.isConnected))}
  if(!img.closest('a')){img.tabIndex=0;img.setAttribute('role','button');img.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();img.click()}}}
  const failed=()=>{if(!img.isConnected)return;const a=document.createElement('a');a.href=img.src;a.textContent='原图未加载 · '+(img.alt||'打开原图');a.target='_blank';a.rel='noreferrer';img.replaceWith(a)}
  img.onerror=failed;if(img.complete&&!img.naturalWidth)failed()
 })
}

const doc=document.body
const key=readPath().slice(1).replace(/index\.html$/,'')
const activePath=()=>readPath().replace(/index\.html$/,'')
const canonical=$('link[rel=canonical]').href
const historyList=()=>pref('trail',[])
let messageTime
function toast(t){$('#toast').textContent=t;clearTimeout(messageTime);messageTime=setTimeout(()=>$('#toast').textContent='',2300)}
async function copyText(t){
 try{await navigator.clipboard.writeText(t);toast('已复制')}catch{show(`<h2 id="panelTitle">复制内容</h2><textarea readonly>${esc(t)}</textarea>`);$('textarea',body).select()}
}
function single(){
 panel.close()
 const restore=holdReadingPlace()
 focusColumn(!root.classList.contains('single'))
 restore()
}
const theme=e=>switchLight(e)
const markRead=()=>{
 all('.card[data-path]').forEach(a=>$('.unread',a).textContent=historyList().includes(a.dataset.path)?'已读':'未读')
}
if($('article'))put('trail',[key,...historyList().filter(x=>x!==key)].slice(0,300))
markRead()
window.addEventListener('pageshow',markRead)
const jumpTop=()=>goToY(0)
const label=$('.pageName'),up=$('#toTop')
label.textContent=doc.dataset.title;up.onclick=label.onclick=jumpTop
const tocLinks=all('.toc a').map(a=>[a,document.getElementById(decodeURIComponent(a.hash.slice(1)))]).filter(([,e])=>e)
let lastY=scrollY,lastActive,scheduled=false
function scrollUI(){
 scheduled=false
 const y=scrollY,far=y>90
 doc.classList.toggle('scrolled',far)
 if(Math.abs(y-lastY)>4||!far){doc.classList.toggle('down',far&&y>lastY);lastY=y}
 // On a reading page both indicators refer to the article, excluding the footer and comments.
 if(article)updateChapter()
 const percent=article?percentCached:Math.round(y/Math.max(1,root.scrollHeight-innerHeight)*100)
 up.tabIndex=far?0:-1
 const value=up.matches(':hover')&&innerWidth>760?'返回顶部':Math.max(0,Math.min(percent,100)).toString()
 if(up.textContent!==value)up.textContent=value
 if(tocLinks.length){
  let ci=0,cj=tocLinks.length
  while(ci+1<cj){const m=(ci+cj)>>1;if(tocLinks[m][1].getBoundingClientRect().top<135)ci=m;else cj=m}
  const active=tocLinks[ci][0]
  if(lastActive!==active){
   lastActive?.classList.remove('active');lastActive?.removeAttribute('aria-current')
   active.classList.add('active');active.setAttribute('aria-current','location');lastActive=active
   const list=active.parentElement
   list.scrollTop=active.offsetTop-list.offsetTop-list.clientHeight/2
  }
 }
}
function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(scrollUI)}}
addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule)
up.onmouseenter=up.onmouseleave=schedule
schedule()
const portrait=$('#portrait')
if(portrait){
 const open=value=>{
  portrait.classList.toggle('open',value)
  portrait.setAttribute('aria-pressed',value)
 }
 portrait.onclick=()=>{
  portrait.classList.add('byClick')
  open(!portrait.classList.contains('open'))
 }
 portrait.onpointerleave=()=>portrait.classList.remove('byClick')
 portrait.onkeydown=e=>{if(e.key==='Escape')open(false)}
}
const browse=$('#browseMenu')
if(browse){
 const close=()=>{browse.open=false}
 document.addEventListener('click',e=>{if(!browse.contains(e.target))close()})
 document.addEventListener('focusin',e=>{if(!browse.contains(e.target))close()})
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&browse.open&&!panel.open){
   close()
   $('summary',browse).focus({preventScroll:true})
  }
 })
 browse.addEventListener('click',e=>{if(e.target.closest('a'))close()})
 browse.addEventListener('toggle',()=>{
  if(!browse.open)return
  const edge=innerHeight-12,menu=$('.browsePanel',browse)
  const bottom=menu.getBoundingClientRect().bottom
  const room=browse.getBoundingClientRect().top-$('#nav').offsetHeight-6
  if(bottom>edge&&room>0)scrollBy({top:Math.min(room,bottom-edge),behavior:quietMotion()?'instant':'smooth'})
 })
 addEventListener('pagehide',close)
}
let pointerFrame=0,eventPos
document.addEventListener('pointermove',e=>{
 if(e.pointerType==='touch'||reduceMotion||root.classList.contains('motionOff'))return
 eventPos=e
 if(pointerFrame)return
 pointerFrame=requestAnimationFrame(()=>{
  pointerFrame=0
  const {target,clientX:x,clientY:y}=eventPos
  if(!target.isConnected||quietMotion())return
  const box=target.closest('#feature,.box.reactive,.chapterWindow')
  if(!box||box===feature&&!feature.matches(':hover'))return
  const r=box.getBoundingClientRect()
  if(box===feature){
   box.style.setProperty('--tx',((x-r.left)/r.width-.5)*29+'px')
   box.style.setProperty('--ty',((y-r.top)/r.height-.5)*17+'px')
  }else{
   box.style.setProperty('--x',x-r.left+'px')
   box.style.setProperty('--y',y-r.top+'px')
  }
 })
},{passive:true})
feature?.addEventListener('pointerleave',()=>{feature.style.setProperty('--tx','0px');feature.style.setProperty('--ty','0px')})
// Keep thumbnails in the list's own stacking context on both forward and back navigation.
// Only the theme switch takes a document snapshot. Links use ordinary history/scroll restoration.
const pager=$('.pager')
if(pager){
 const list=$('#feed')||$('#archive'),cards=[...list.children],size=20
 const filter=$('#shelfQuery'),sort=$('#shelfOrder'),empty=$('#noTitles')
 const years=all('.yearRow button[data-year]'),scope=list.dataset.scope
 const toAll=$('#globalArchive'),clearWords=$('#clearWords'),clearYear=$('#clearYear')
 const pageState=()=>filter?{filter:filter.value,order:sort.value}:{}
 let year=''
 function showScope(chosen,words,hasYear){
  if(!filter)return
  empty.hidden=!!chosen.length
  $('#shelfCount').textContent=chosen.length+' 篇'
  if(years.length){
   for(const b of years)b.setAttribute('aria-pressed',b.dataset.year===year)
   toAll.href=year?'/archives/'+year+'/':'/archives/'
   toAll.firstChild.nodeValue=year?'全站 '+year+' 年归档 ':'全站归档 '
  }
  if(!chosen.length){
   const noneInYear=year&&!hasYear
   $('p',empty).textContent=noneInYear?`「${scope}」在 ${year} 年没有文章。`:
    `${scope==='全站'?'本页':'「'+scope+'」'}${year?'在 '+year+' 年':''}没有匹配的文章。`
   clearWords.hidden=!words.length||!!noneInYear
   clearYear.hidden=!year
   clearYear.textContent=words.length?'不限年份，保留关键词':'查看全部年份'
  }
  if(list.dataset.order!==sort.value){
   list.dataset.order=sort.value
   list.replaceChildren(...(sort.value==='asc'?[...cards].reverse():cards))
  }
 }
 function paginate(page,action='restore'){
  const words=terms(filter?.value||'')
  const group=year?cards.filter(el=>el.dataset.year===year):cards
  const chosen=words.length?group.filter(el=>words.every(w=>el.dataset.search.includes(w))):group
  const max=Math.max(1,Math.ceil(chosen.length/size))
  const n=Math.min(max,Math.max(1,Math.trunc(+page)||1))
  const order=sort?.value==='asc'?[...chosen].reverse():chosen
  const active=new Set(order.slice((n-1)*size,n*size))
  for(const card of cards)card.hidden=!active.has(card)
  showScope(chosen,words,group.length>0)
  pager.hidden=max<=1
  if(max>1){
   const button=(x,str)=>`<button data-n="${x}" class="${n===x?'active':''}" aria-label="${str==='‹'?'上一页':str==='›'?'下一页':'第 '+x+' 页'}"${n===x?' aria-current="page"':''}>${str||x}</button>`
   let html=n>1?button(n-1,'‹'):''
   for(let i=1;i<=max;i++)html+=i===1||i===max||Math.abs(n-i)<2?button(i):Math.abs(i-n)===2?'…':''
   pager.innerHTML=html+(n<max?button(n+1,'›'):'')+`<input type="text" inputmode="numeric" placeholder="跳转" aria-label="输入页码回车跳转">`
   all('button',pager).forEach(b=>b.onclick=()=>paginate(b.dataset.n,'page'))
   $('input',pager).onkeydown=e=>{if(e.key==='Enter')paginate(e.target.value,'page')}
  }else pager.replaceChildren()
  const url=new URL(location.href)
  if(n===1)url.searchParams.delete('page')
  else url.searchParams.set('page',n)
  if(year)url.searchParams.set('year',year)
  else url.searchParams.delete('year')
  // Keywords and sort are local history state. Year and page are shareable.
  if(action!=='restore'||url.href!==location.href){
   const push=action==='year'||action==='page'&&url.href!==location.href
   history[push?'pushState':'replaceState']({...history.state,...pageState()},'',url)
  }
  if(action==='page'){
   const start=filter||$('a:not([hidden])',list)
   start?.focus({preventScroll:true})
   ;(filter?.closest('.yearRow,.library')||list).scrollIntoView()
  }
  if(action==='year'||action==='page')motion(chosen.length?list:empty,[{opacity:.6},{opacity:1}],155)
 }
 const restore=()=>{
  const params=new URL(location.href).searchParams
  if(filter){
   filter.value=history.state?.filter||''
   sort.value=history.state?.order==='asc'?'asc':'desc'
   year=years.find(el=>el.dataset.year===params.get('year'))?.dataset.year||''
  }
  paginate(params.get('page'))
 }
 restore()
 addEventListener('popstate',restore)
 if(filter){
  for(const b of years)b.onclick=()=>{
   if(b.dataset.year===year)return
   year=b.dataset.year
   paginate(1,'year')
  }
  filter.oninput=sort.onchange=()=>paginate(1,'query')
  filter.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)$('.entry:not([hidden])',list)?.click()}
  clearWords.onclick=()=>{filter.value='';paginate(1,'query');filter.focus()}
  clearYear.onclick=()=>{years[0].click();years[0].focus({preventScroll:true})}
 }
}
if($('#fieldQuery')){
 const list=$('.clusters'),filter=$('#fieldQuery'),sort=$('#fieldOrder'),empty=$('#noFields')
 const tags=Array.from(list.children,el=>{
  const name=$(':scope > a b',el).textContent
  const articles=all('.mini',el)
  return {el,name,articles,recent:el.dataset.date,count:articles.length}
 })
 const orderByName=new Intl.Collator('zh-Hans-CN',{numeric:true})
 function screen(){
  const words=terms(filter.value)
  let n=0
  for(const {el,name,articles} of tags){
   const group=name.toLowerCase(),matches=words.every(w=>group.includes(w))
   const subset=matches?articles:articles.filter(a=>words.every(w=>group.includes(w)||$('span',a).textContent.toLowerCase().includes(w)))
   el.hidden=!subset.length
   if(el.hidden)continue
   ++n
   const visible=new Set(subset.slice(0,list.classList.contains('tags')?3:10))
   for(const a of articles)a.hidden=!visible.has(a)
  }
  empty.hidden=!!n
  $('#fieldCount').textContent=n+' / '+tags.length
  history.replaceState({...history.state,topic:filter.value,order:sort.value},'')
 }
 function resort(){
  const ordered=tags.slice()
  if(sort.value==='name')ordered.sort((a,b)=>orderByName.compare(a.name,b.name))
  if(sort.value==='new')ordered.sort((a,b)=>b.recent.localeCompare(a.recent))
  list.replaceChildren(...ordered.map(t=>t.el))
  screen()
  if(document.activeElement===sort)motion(list,[{opacity:.4,translate:'0 7px'},{opacity:1,translate:'none'}])
 }
 filter.value=history.state?.topic||''
 sort.value=['new','name'].includes(history.state?.order)?history.state.order:'count'
 filter.oninput=screen
 filter.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)$('.cluster:not([hidden])>a',list)?.click()}
 sort.onchange=resort
 $('button',empty).onclick=()=>{filter.value='';screen();filter.focus()}
 resort()
}
const mini=ps=>ps.map(p=>`<a class="mini" href="/${esc(p.path)}"><span>${esc(p.title)}</span><small>${p.day.slice(5)}</small></a>`).join('')
const printTones=['#295e64','#86522e','#955149','#1d6054','#4d6552','#965039','#315975','#295d59']
const thumbs=ps=>`<div class="thumbs">${ps.map(p=>{
 const [i,name]=p.art,tone=printTones[i%printTones.length]
 if(p.scene)return `<a href="/${esc(p.path)}"><span class="cover photoThumb"><img alt="" loading="lazy" src="/lagoon/paper/${esc(p.slug)}-mini.webp"></span><b>${esc(p.title)}</b></a>`
 return `<a href="/${esc(p.path)}"><span class="cover" style="--paint:${tone}"><b>${esc(name)}</b><i class="obj" style="background-image:url('/lagoon/paper/ink-${i}.webp')"></i></span><b>${esc(p.title)}</b></a>`
}).join('')}</div>`
const field=()=>`<input type="search" aria-label="搜索文章" placeholder="搜索标题、标签、正文或原话" enterkeyhint="search" maxlength="128" autofocus>`
function terms(q){return [...new Set(q.trim().toLowerCase().split(/\s+/u).filter(Boolean))]}
function paintWords(text,words){
 if(!words.length)return esc(text)
 const pattern=new RegExp(words.map(s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).sort((a,b)=>b.length-a.length).join('|'),'giu')
 let out='',n=0
 for(const match of text.matchAll(pattern)){
  out+=esc(text.slice(n,match.index))+'<mark>'+esc(match[0])+'</mark>'
  n=match.index+match[0].length
 }
 return out+esc(text.slice(n))
}
function findPassages(item,words){
 const {p,content}=item
 const offsets=p.sections||[[0,'',0]]
 const best=new Map()
 for(let i=0;i<offsets.length;i++){
  const [offset,id,turn]=offsets[i]
  const last=offsets[i+1]?.[0]??content.length
  if(turn&&id==='turn-'+turn&&words.every(w=>p.turns[turn-1].toLowerCase().includes(w))){
   best.set(turn,{id,turn,score:words.length+1,pos:offset,start:offset,end:last})
   continue
  }
  const part=content.slice(offset,last)
  const hits=words.map(w=>part.indexOf(w)).filter(n=>n>=0)
  if(!hits.length){
   if(turn&&!best.has(turn)&&id==='turn-'+turn&&words.some(w=>p.turns[turn-1].toLowerCase().includes(w))){
    best.set(turn,{id,turn,score:.5,pos:offset,start:offset,end:last})
   }
   continue
  }
  const pos=Math.min(...hits)
  const score=hits.length+(pos<=35 ? .25 : 0)
  if(!best.has(turn)||best.get(turn).score<score)best.set(turn,{id,turn,score,pos:offset+pos,start:offset,end:last})
 }
 return [...best.values()].sort((a,b)=>b.score-a.score||a.pos-b.pos)
}
function foundRow(item,words){
 const {p,title}=item
 const hits=findPassages(item,words)
 const titleMatch=words.every(w=>title.includes(w)||title.includes(w.replaceAll('和','与')))
 const link=hit=>'/'+esc(p.path)+(hit?.id?'#'+encodeURIComponent(hit.id):'')
 const hit=hits[0],go=titleMatch?null:hit
 const paint=str=>paintWords(str,words)
 const excerpt=()=>{
  if(!hit||titleMatch)return paint(p.intro||p.text.slice(0,84)||'旧文仅收录标题')
  let start=Math.max(hit.start,hit.pos-25)
  if(start>0&&/[\uDC00-\uDFFF]/.test(p.text[start]))start--
  const end=Math.min(hit.end,start+Math.max(108,words[0].length+38))
  return (start>hit.start?'…':'')+paint(p.text.slice(start,end).replace(/\s+/g,' ').trim())+(end<hit.end?'…':'')
 }
 const label=go?.turn?'第 '+go.turn+' 轮　'+p.turns[go.turn-1]:p.context?p.context+' 轮对话':p.kind
 const scene=turnScene(p.slug,(go?.turn||0)-1)
 const [i,name]=p.art,tone=printTones[i%printTones.length]
 const cover=p.scene?`<img class="foundArt" src="/lagoon/paper/${scene}-mini.webp" loading="lazy" alt="">`:
  `<span aria-hidden="true" class="cover" style="--paint:${tone}"><b>${esc(name)}</b><i class="obj" style="background-image:url('/lagoon/paper/ink-${i}.webp')"></i></span>`
 const other=p.context&&hits.filter(h=>h!==go)
 const more=other?.length?`<div class="otherHits"><small>相关轮次</small>${other.sort((a,b)=>a.turn-b.turn).map(seg=>`<a href="${link(seg)}" title="${esc(p.turns[seg.turn-1])}">第 ${seg.turn} 轮</a>`).join('')}</div>`:''
 return `<div class="foundRow"><a href="${link(go)}">${cover}<div><small><time${go?.turn?' class="turnDate"':''}>${p.day}　</time>${paint(label)}</small><b>${paint(p.title)}</b><p>${excerpt()}</p></div></a>${more}</div>`
}
function search(query=''){
 if(typeof query!=='string')query=''
 show(`<h2 id="panelTitle">搜索</h2>${field()}<span id="foundFocus" class="srOnly" aria-live="polite" aria-atomic="true"></span><div id="results">正在读取文章…</div>`,'wide finder')
 const input=$('input',body),result=$('#results')
 input.value=query
 input.focus()
 let items,selected=-1,links=[]
 function render(){
  if(!items||!result.isConnected)return
  selected=-1
  $('#foundFocus',body).textContent=''
  result.scrollTop=0
  const words=terms(input.value)
  if(!words.length){
   const fresh=items.filter(x=>!x.p.essay).map(x=>x.p)
   result.innerHTML=`<h3>最近发布</h3>${thumbs(fresh.slice(0,6))}<h3>重读旧文</h3>${thumbs(fresh.filter(p=>!p.slug).filter((p,i)=>i%23===0).slice(0,6))}<h3>常用标签</h3><div class="cloud">${$('.cloud')?.innerHTML||'<a href="/tags/">浏览全部标签</a>'}</div>`
  }else{
   const matches=[]
   for(const item of items){
    const {title,head,content}=item
    let score=0
    for(const word of words){
     const n=title===word?12:title.includes(word)?7:head.includes(word)?3:content.includes(word)?1:0
     if(!n){
      if(word.includes('和')&&title.includes(word.replaceAll('和','与'))){score+=6;continue}
      score=0;break
     }
     score+=n
    }
    if(score)matches.push([item,score])
   }
   matches.sort(([,a],[,b])=>b-a)
   const n=matches.length
   result.innerHTML=`<div class="line howMany"><strong role="status">${n?'找到 '+n+' 篇':'没有找到匹配的文章'}</strong><small>${n?'↑ ↓ 选择　回车打开':'试试缩短关键词'}</small></div>`+
    (n?`<div class="hits">${matches.map(([item])=>foundRow(item,words)).join('')}</div>`:`<div class="noMatches"><a href="/tags/">查看全部标签 ↗</a><a href="/contexts/">按轮次找对话 ↗</a></div>`)
  }
  links=all('a',result)
 }
 ;(full??=get('content.json?v=30')).then(ps=>{
  items=withEssays(ps).map(p=>({p,title:p.title.toLowerCase(),head:[p.kind,...p.tags.map(t=>t.name),...p.turns||[]].join(' ').toLowerCase(),content:p.text.toLowerCase()}))
  render()
 }).catch(()=>{full=null;result.textContent='索引暂时无法加载，请重新打开搜索。'})
 result.onclick=e=>{
  const a=e.target.closest('a')
  if(!a||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||a.pathname!==location.pathname||!a.hash)return
  const section=document.getElementById(a.hash.slice(1))
  if(section){e.preventDefault();panel.close();takeAnchor(section)}
 }
 input.oninput=render
 input.onkeydown=e=>{
  if(e.isComposing||!links.length)return
  if(e.key==='Enter'){
   e.preventDefault()
   const link=links[Math.max(0,selected)]
   link?.click()
  }
  if(e.key==='ArrowUp'||e.key==='ArrowDown'){
   e.preventDefault()
   links[selected]?.classList.remove('chosen')
   selected=e.key==='ArrowDown'?(selected+1)%links.length:selected<=0?links.length-1:selected-1
   links[selected].classList.add('chosen')
   const title=$('div>b,:scope>b:last-child',links[selected])||links[selected]
   $('#foundFocus',body).textContent=`第 ${selected+1} 项，${title.textContent}`
   links[selected].scrollIntoView({block:'nearest',behavior:'instant'})
  }
 }
}
$('#search').onclick=search
const tools=`<div class="actions"><button data-theme-switch>切换明暗</button><button data-single>切换栏数</button><a href="/saved/">我的收藏</a><button data-music>小宁电台</button><button data-find>搜索</button></div>`
function heatmap(ps){
 const end=new Date(),start=new Date(Date.UTC(end.getFullYear(),end.getMonth(),end.getDate()))
 start.setUTCDate(start.getUTCDate()-175-(start.getUTCDay()+6)%7)
 const groups=byDay(ps)
 return `<div class="heat">${Array.from({length:182},(_,i)=>{
  const day=new Date(+start+i*864e5).toISOString().slice(0,10),group=groups[day]
  return group?`<a href="/${esc(group[0].path)}" title="${day} · ${group.length} 篇" style="opacity:${Math.min(1,.36+group.length*.15)}"></a>`:'<i></i>'
 }).join('')}</div>`
}
function drawer(){
 show(`<h2 id="panelTitle">胡小宁的博客</h2>${tools}<a class="subscribe" href="/feed.xml">订阅博客 ↗</a><div class="columns">${$('footer .columns').innerHTML}</div>`,'drawer')
}
async function board(){
 show(`<div class="welcome"><h2 id="panelTitle">中控台</h2>${tools}</div><div class="boardGrid"></div>`,'board')
 const area=$('.boardGrid')
 try{
 const ps=await load()
 const library=withEssays(ps)
 const history=historyList().map(k=>library.find(p=>p.path===k)).filter(Boolean)
 area.innerHTML=`<div class="box"><h3>最近 26 周收录</h3>${heatmap(ps)}<a href="/stats/">查看全部统计 ↗</a><h3>最近文章</h3>${mini(ps.slice(0,9))}</div><div class="box"><h3>继续阅读</h3>${mini(history.slice(0,7))||'<small>还没读过文章</small>'}<h3>我的收藏</h3>${mini(library.filter(p=>saved().includes(p.path)))||'<small>在文章页点击收藏，保存在此浏览器。</small>'}</div><div class="box"><h3>最近讨论</h3><div class="recentThreads"></div><h3>专栏</h3><div class="cloud">${all('nav .menu')[1].lastElementChild.innerHTML}</div><h3>常用快捷键</h3><p>/　搜索文章</p><p>Shift + D　切换明暗</p><p>Esc　关闭面板</p><p>← →　切换精选封面</p></div>`
 const comments=$('.recentThreads',area);comments.textContent='正在读取…'
 issues().then(rows=>comments.innerHTML=rows.slice(0,5).map(t=>`<a class="mini" href="${esc(t.html_url)}">${esc(t.title)}</a>`).join('')||'<a href="/comments/">还没有留言，去留言板 ↗</a>').catch(()=>comments.innerHTML='<a href="/comments/">前往留言板 ↗</a>')
 }catch{area.textContent='暂时无法加载文章，请重试'}
}
$('#drawer').onclick=drawer
$('#console').onclick=board
$('.compactTool').onclick=$('#helper').onclick=()=>show(`<h2 id="panelTitle">小宁的工具箱</h2>${tools}<h3>逛一逛</h3><div class="actions"><a href="/island/">小宁岛</a><a href="/badges/">徽章墙</a><a href="/stats/">写作日历</a><a href="/comments/">给我留言</a><a href="/about/">关于我</a></div>`)
document.addEventListener('click',async e=>{
 const a=e.target.closest('a,button')
 if(!a)return
 if(!e.metaKey&&!e.ctrlKey&&a.matches('[href="/saved/"]')){
  e.preventDefault()
  let ps
  try{ps=withEssays(await load()).filter(p=>saved().includes(p.path))}
  catch{return show('<h2 id="panelTitle">我的收藏</h2><p>文章列表未能载入，收藏仍保存在本机。</p>')}
  show(`<h2 id="panelTitle">我的收藏</h2><p>保存在这台设备的浏览器里</p>${ps.length?thumbs(ps):'在文章页点击“收藏”，就能在这里找到它。'}`)
 }else if(a.hasAttribute('data-theme-switch'))theme(e)
 else if(a.hasAttribute('data-music')){panel.close();$('#radio').click()}
 else if(a.hasAttribute('data-single'))single()
 else if(a.hasAttribute('data-find'))search()
 else if(a.matches('dialog a[href^="#"]'))panel.close()
})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){$('.context')?.remove();if(panel.open){e.preventDefault();panel.close();return}}
 if(panel.open||e.target.matches('input,textarea,[contenteditable]'))return
 if(e.key==='/'||((e.metaKey||e.ctrlKey)&&e.key==='k')){e.preventDefault();search()}
 if(e.shiftKey&&e.key==='D')theme()
 if(feature&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.target.closest('#feature,select,#browseMenu')&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();$(e.key==='ArrowLeft'?'#prev':'#next').click()}
})
document.addEventListener('contextmenu',e=>{
 if(e.shiftKey||panel.open||innerWidth<800||e.target.closest('input,textarea,pre,code,img')||getSelection().toString())return
 const link=e.target.closest('a')?.href||canonical
 if(!/^https?:/.test(link))return
 e.preventDefault()
 $('.context')?.remove()
 const menu=document.createElement('div')
 menu.className='context'
 menu.innerHTML=`<a href="${esc(link)}" target="_blank" rel="noopener">新窗口打开 ↗</a><button>复制链接</button><button>切换明暗</button><button>搜索文章</button><button>返回顶部 ↑</button>`
 doc.append(menu)
 menu.style.left=Math.min(e.clientX,innerWidth-menu.offsetWidth-8)+'px'
 menu.style.top=Math.min(e.clientY,innerHeight-menu.offsetHeight-8)+'px'
 all('button',menu).forEach((b,i)=>b.onclick=[()=>copyText(link),theme,search,jumpTop][i])
})
for(const evt of ['click','scroll','resize'])addEventListener(evt,()=>$('.context')?.remove())


if($('#rotate')){
 const words=['尝到酸味吗？','做梦吗？','看见红色吗？']
 let n=0
 $('#nextThought').onclick=()=>{
  $('#rotate').textContent=words[++n%words.length]
  motion($('#rotate'),[{translate:'0 4px',opacity:.2},{translate:'none',opacity:1}],280)
 }
 $('#album').onclick=()=>{
  const images=all('.moment img')
  openGallery(images[0],images)
 }
}
if($('#friend')){
 const friends=all('.friends a')
 $('#friend').oninput=e=>{
  friends.forEach(a=>a.hidden=!a.textContent.toLowerCase().includes(e.target.value.toLowerCase()))
  $('#noFriend').hidden=friends.some(a=>!a.hidden)
 }
 $('#visit').onclick=()=>{
  const visible=friends.filter(a=>!a.hidden)
  if(visible.length)visible[Math.floor(Math.random()*visible.length)].click()
  else toast('先清空搜索框')
 }
}
if($('#plot'))load().then(ps=>{
 const buttons=all('.months .years button')
 buttons.forEach(b=>b.onclick=()=>{
  buttons.forEach(a=>{a.classList.toggle('active',a===b);a.setAttribute('aria-pressed',a===b)})
  const months=Array.from({length:12},(_,i)=>ps.filter(p=>p.day.startsWith(b.textContent+'-'+String(i+1).padStart(2,'0'))))
  const peak=Math.max(...months.map(m=>m.length))
  $('#plot').innerHTML=months.map((m,i)=>`<button title="${i+1} 月收录 ${m.length} 篇" aria-label="${b.textContent} 年 ${i+1} 月，${m.length} 篇"><b>${m.length}</b><i style="--h:${m.length/peak*72}%"${m.length?'':' class="empty"'}></i><span>${i+1}<span>月</span></span></button>`).join('')
  all('button',$('#plot')).forEach((a,i)=>a.onclick=()=>show(`<h2 id="panelTitle">${b.textContent} 年 ${i+1} 月</h2>`+entries(months[i])))
 })
 buttons[0].click()
}).catch(()=>{$('#plot').textContent='月度统计暂时无法加载。'})
const article=$('article')
if(article){
 $('#focus').onclick=single
 $('#copy').onclick=()=>copyText(canonical)
 $('#share').onclick=async()=>{
  if(!navigator.share)return copyText(canonical)
  try{await navigator.share({text:doc.dataset.title,url:canonical})}catch(err){if(err.name!=='AbortError')copyText(canonical)}
 }
 $('#outline').onclick=openOutline
 $('#jacket').onclick=()=>$('.panorama')?openGallery($('.panorama'),[$('.panorama')]):show($('#jacket').innerHTML,'lightbox')
 // Tables, formulae and code only enter the tab order while they actually overflow.
 const wide=all('table,.katex-display,.plates,figure.highlight,pre',article).filter(box=>!box.hasAttribute('tabindex'))
 const syncWidth=new ResizeObserver(entries=>{
  for(const {target:el} of entries){
   if(el.clientWidth&&el.scrollWidth>el.clientWidth+1&&['auto','scroll'].includes(getComputedStyle(el).overflowX)){
    el.tabIndex=0
   }else el.removeAttribute('tabindex')
  }
 })
 wide.forEach(el=>syncWidth.observe(el))
 $('#fold').onclick=e=>e.currentTarget.setAttribute('aria-expanded',!$('.digest').classList.toggle('folded'))
 const blocks=all('p,h1,h2,h3,h4,li,pre,blockquote,th,td',article).filter(el=>el.textContent.trim()&&!el.querySelector('p,li')&&!el.closest('details.source'))
 $('#locate input').onfocus=()=>$('#matches').hidden=false
 $('#locate input').oninput=()=>$('#matches').replaceChildren()
 $('#locate').onsubmit=e=>{
  e.preventDefault()
  const q=$('input',e.target).value.trim().toLowerCase();if(!q)return
  const matches=blocks.filter(p=>p.textContent.toLowerCase().includes(q))
  const area=$('#matches')
  area.hidden=false
  area.innerHTML=matches.length?`<small>找到 ${matches.length} 段</small>`:'<small>本文没有找到这个词，试试更短的关键词。</small>'
  matches.forEach(p=>{
   const b=document.createElement('button'),t=p.textContent,pos=t.toLowerCase().indexOf(q)
   b.textContent=t.slice(Math.max(0,pos-16),pos+35)
   b.onclick=()=>{area.hidden=true;goToBlock(p,'center');motion(p,[{background:'var(--soft)'},{background:'var(--line)'},{background:'transparent'}],2500)}
   area.append(b)
  })
 }
 const speech=window.speechSynthesis
 const playButtons=all('[data-read]'),rates=[1,1.25,1.5,2,.8]
 const fragments=blocks.filter(el=>!el.closest('figure,pre,table')).flatMap(el=>(el.textContent.trim().match(/[^。！？；\n]{1,150}[。！？；]?/g)||[]).map(t=>[t,el]))
 let cursor=0,rate=0,reading=false,current,token=0
 function reset(rewind=false){
  token++;reading=false;audioUI();speech?.cancel();current?.classList.remove('spoken')
  if(rewind)cursor=0
  playButtons.forEach(b=>b.textContent=cursor?'继续':'播放')
  $('#voice').textContent='浏览器朗读'
  $('#stop').hidden=!cursor
  $('.player i').style.width=cursor/Math.max(1,fragments.length)*100+'%'
 }
 function say(){
  if(!reading)return
  if(cursor>=fragments.length){reset(true);return}
  const [t,el]=fragments[cursor]
  const u=new SpeechSynthesisUtterance(t),id=++token
  u.lang='zh-CN';u.rate=rates[rate]
  current?.classList.remove('spoken');current=el;el.classList.add('spoken')
  if(el.getBoundingClientRect().top>innerHeight*.83||el.getBoundingClientRect().bottom<70)goToBlock(el,'center')
  const pct=Math.floor(cursor/fragments.length*100)
  $('.player i').style.width=pct+'%';$('#voice').textContent='朗读中 '+pct+'%'
  u.onend=()=>{if(id===token){cursor++;say()}}
  u.onerror=()=>{if(id===token){reset();toast('当前设备无法朗读，请检查中文语音包')}}
  speech.speak(u)
 }
 function talk(){
  if(!speech||!fragments.length)return toast('当前设备或文章没有可用的朗读内容')
  if(reading){reset();return}
  reading=true;audioUI();$('#stop').hidden=false;playButtons.forEach(b=>b.textContent='暂停');say()
 }
 playButtons.forEach(b=>b.onclick=talk)
 $('#listen').onclick=talk
 function audioUI(){
  $('#listen').setAttribute('aria-pressed',String(reading))
  $('#listen').setAttribute('aria-label',reading?'暂停朗读':'朗读正文')
  all('[data-listen-from]').forEach(b=>b.textContent=reading&&b.dataset.listenFrom===activeSpeech?'暂停朗读':'从这里听')
 }
 let activeSpeech=''
 $('#speed').onclick=e=>{rate=(rate+1)%rates.length;e.target.textContent=rates[rate]+'×';if(reading){reset();talk()}}
 article.addEventListener('click',e=>{
  const b=e.target.closest('[data-listen-from]')
  if(!b)return
  if(reading&&activeSpeech===b.dataset.listenFrom)return reset()
  activeSpeech=b.dataset.listenFrom
  const line=b.closest('.respond')
  const start=fragments.findIndex(([,el])=>line.compareDocumentPosition(el)&Node.DOCUMENT_POSITION_FOLLOWING)
  if(start<0)return toast('这段内容无法朗读')
  reset();cursor=start;talk()
 })
 $('#stop').onclick=()=>reset(true)
 addEventListener('pagehide',()=>{if(reading)reset(true)})
}
let audio,interval
function stopMusic(){
 clearInterval(interval);audio?.close();audio=null;$('#radio').classList.remove('playing');$('#radio span').textContent='小宁电台'
}
$('#radio').onclick=()=>{
 if(audio)return stopMusic()
 if(!window.AudioContext)return toast('浏览器不支持音频')
 audio=new AudioContext()
 const notes=[64,71,76,78,76,71,66,0,62,69,74,76,73,69,64,0,59,66,71,73,74,78,76,0,57,64,69,71,73,71,69,0]
 let step=0
 function pulse(){
  if(!audio||document.hidden)return
  const pitch=notes[step%notes.length],now=audio.currentTime
  function tone(k,g){
   const osc=audio.createOscillator(),gain=audio.createGain()
   osc.frequency.value=440*2**((k-69)/12)
   gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(g,now+.035);gain.gain.exponentialRampToValueAtTime(.0001,now+2.2)
   osc.connect(gain).connect(audio.destination);osc.start();osc.stop(now+2.25)
  }
  if(pitch)tone(pitch,.075)
  if(step%8===0){tone(pitch-12,.065);tone(pitch-5,.035)}
  step++
 }
 pulse();interval=setInterval(pulse,395)
 $('#radio').classList.add('playing');$('#radio span').textContent='浅水 · 暂停'
}
addEventListener('pagehide',stopMusic)
const repo='1905060202/1905060202.github.io'
const repoURL='https://github.com/'+repo+'/issues'
const api='https://api.github.com/repos/'+repo+'/issues'
let issueCache
async function jsonGet(url){
 const r=await fetch(url,{signal:AbortSignal.timeout(9500)})
 if(!r.ok)throw Error(r.status)
 return r.json()
}
function issues(force=false){
 if(force)issueCache=null
 return issueCache??=jsonGet(api+'?state=all&sort=updated&per_page=100').then(rows=>rows.filter(r=>!r.pull_request&&r.title.startsWith('【博客】'))).catch(e=>{issueCache=null;throw e})
}
let quoteOrigin=null
function renderMessage(content){
 const message=document.createElement('div')
 message.className='discussionText'
 function inline(el,str){
  const formatting=/\x60([^\x60\n]+)\x60|\*\*([^*\n]+)\*\*|\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g
  let pos=0
  for(const m of str.matchAll(formatting)){
   const tag=document.createElement(m[1]?'code':m[2]?'b':'a')
   if(m[4]){
    try{
     const url=new URL(m[4])
     if(!['https:','http:'].includes(url.protocol))continue
     tag.href=url.href;tag.target='_blank';tag.rel='nofollow noopener noreferrer'
    }catch{continue}
   }
   tag.textContent=m[1]||m[2]||m[3]
   el.append(str.slice(pos,m.index),tag);pos=m.index+m[0].length
  }
  el.append(str.slice(pos))
 }
 let block=null
 for(const line of content.replace(/\r\n?/g,'\n').split('\n')){
  if(!line.trim()){block=null;continue}
  const quote=/^>\s?/.test(line),tag=quote?'blockquote':'p'
  if(block?.localName!==tag){
   block=document.createElement(tag);message.append(block)
  }else block.append(document.createElement('br'))
  inline(block,quote?line.replace(/^>\s?/,''):line)
 }
 return message
}
if($('#comments')){
 const form=$('#discuss'),text=$('textarea',form),area=$('#threads')
 const topic='【博客】'+doc.dataset.title,cache='draft:'+key
 const status=$('#saveNote')
 let selected='',timerDraft,stored=pref(cache,''),dirty=false,rangeOrigin,selectionRange
 const sourceKey='draftOrigin:'+key
 const returnButton=document.createElement('button')
 returnButton.id='returnToLine';returnButton.type='button';returnButton.textContent='↖ 回到引用处'
 returnButton.hidden=true
 $('.conversationHead').append(returnButton)
 function useOrigin(source){
  quoteOrigin=source&&article?.children[source.index]&&text.value.startsWith(source.prefix)?source:null
  returnButton.hidden=!quoteOrigin
 }
 returnButton.onclick=()=>{
  if(!quoteOrigin)return
  const origin=quoteOrigin,part=article.children[origin.index]
  if(!part)return
  const box=part.getBoundingClientRect()
  const t=selectionRange?.getBoundingClientRect()?.top??(box.top+box.height*origin.fraction)
  text.blur()
  if(location.hash==='#comments'){
   const hash=tocLinks.find(([link])=>link.hash===origin.turn)?.[0].hash||'#article-container'
   history.pushState(null,'',hash)
  }
  goToY(scrollY+t-Math.max(120,innerHeight*.28))
  motion(part,[{backgroundColor:'var(--line)'},{backgroundColor:'var(--soft)'},{backgroundColor:'transparent'}],2500)
 }

 function counter(){$('#limit').textContent=text.value.length+' / 480'}
 function saveDraft(showToast=false){
  clearTimeout(timerDraft)
  if(!dirty&&!showToast)return
  if(!showToast&&pref(cache,'')!==stored){
   status.textContent='另一页有新草稿，点保存可覆盖'
   return
  }
  try{
   if(text.value&&quoteOrigin)put(sourceKey,quoteOrigin)
   else localStorage.removeItem(sourceKey)
   if(text.value)localStorage.setItem(cache,JSON.stringify(text.value))
   else localStorage.removeItem(cache)
   stored=text.value;dirty=false
   status.textContent=stored?'已存在本机':'输入时自动保存在本机'
   if(showToast)toast(stored?'草稿已保存在本机':'草稿已清空')
  }catch{status.textContent='浏览器未能保存，请先复制文字'}
 }
 function edited(){
  if(quoteOrigin&&!text.value.startsWith(quoteOrigin.prefix))useOrigin(null)
  dirty=true;counter()
  status.textContent='正在保存…'
  clearTimeout(timerDraft)
  timerDraft=setTimeout(saveDraft,420)
 }
 text.value=stored;counter();useOrigin(pref(sourceKey,null))
 if(stored)status.textContent='已恢复本机草稿'
 text.oninput=edited
 addEventListener('pagehide',()=>saveDraft())
 addEventListener('storage',e=>{
  if(e.key!==cache)return
  if(dirty||document.activeElement===text){status.textContent='另一页有新草稿，点保存可覆盖';return}
  text.value=stored=pref(cache,'');counter();selectionRange=null;useOrigin(pref(sourceKey,null))
  status.textContent=stored?'已同步本机草稿':'输入时自动保存在本机'
 })
 function wrap(token){
  const start=text.selectionStart,end=text.selectionEnd
  if(text.value.length+2*token.length>text.maxLength)return toast('格式会让评论超过 480 字')
  const previous=text.value.slice(start,end)
  text.setRangeText(token+previous+token,start,end,'end')
  text.focus({preventScroll:true});text.setSelectionRange(start+token.length,end+token.length)
  edited()
 }
 $('.makeBold').onclick=()=>wrap('**')
 $('.makeCode').onclick=()=>wrap(String.fromCharCode(96))
 $('#quote').hidden=!article
 if(article){
  const cite=document.createElement('button')
  cite.id='cite';cite.className='glass';cite.textContent='引用并评论';cite.hidden=true
  const cut=document.createElement('button')
  cut.id='clipQuote';cut.className='glass';cut.textContent='存明信片';cut.hidden=true
  doc.append(cite,cut)
  let timer
  function hide(){clearTimeout(timer);cite.hidden=cut.hidden=true}
  let tracking=false
  const discard=()=>{tracking=false;hide()}
  function position(){
   if(!tracking||!rangeOrigin||panel.open)return
   const r=rangeOrigin.range.getBoundingClientRect()
   if(!r.width||r.bottom<60||r.top>innerHeight-10){hide();return}
   const wasHidden=cite.hidden
   cite.hidden=cut.hidden=false
   const width=cite.offsetWidth+cut.offsetWidth+6
   const left=Math.max(8,Math.min(innerWidth-width-8,r.left+r.width/2-width/2))
   const below=r.top<120||matchMedia('(pointer: coarse)').matches&&r.bottom<innerHeight-136
   cite.style.left=left+'px'
   cite.style.top=Math.max(12,Math.min(innerHeight-54,below?r.bottom+12:r.top-52))+'px'
   cut.style.left=(left+cite.offsetWidth+6)+'px'
   cut.style.top=cite.style.top
   if(wasHidden){
    motion(cut,[{opacity:0,translate:'0 8px'},{opacity:1,translate:'none'}],265)
    motion(cite,[{opacity:0,translate:'0 6px'},{opacity:1,translate:'none'}],200)
   }
  }
  function moveSelection(){
   if(!tracking)return
   clearTimeout(timer)
   if(!cite.hidden)position()
   timer=setTimeout(position,150)
  }
  addEventListener('scroll',moveSelection,{passive:true})
  addEventListener('resize',moveSelection)
  addEventListener('keydown',e=>{if(e.key==='Escape')discard()})
  document.addEventListener('selectionchange',()=>{
   discard()
   const sel=getSelection()
   if(!sel?.rangeCount||!article.contains(sel.anchorNode)||!article.contains(sel.focusNode)||!sel.toString().trim())return
   selected=Array.from(sel.toString().trim()).slice(0,180).join('')
   const range=sel.getRangeAt(0).cloneRange(),r=range.getBoundingClientRect()
   let part=range.startContainer
   while(part&&part.parentElement!==article)part=part.parentElement
   if(part?.getBoundingClientRect){
    const box=part.getBoundingClientRect(),rect=article.getBoundingClientRect()
    rangeOrigin={range,index:Array.prototype.indexOf.call(article.children,part),fraction:Math.max(0,(r.top-box.top)/Math.max(1,box.height)),percent:Math.min(99,Math.max(1,Math.round((r.top-rect.top)*100/Math.max(1,rect.height)))),turn:$('aside .toc .active')?.hash||''}
   }else rangeOrigin=null
   tracking=!!rangeOrigin
   timer=setTimeout(position,200)
  })
  cut.onpointerdown=cite.onpointerdown=e=>e.preventDefault()
  cut.onclick=()=>{discard();getSelection()?.removeAllRanges();makeCard(selected,rangeOrigin?.range)}
  cite.onclick=()=>{discard();$('#quote').click()}
 }
 $('#quote').onclick=()=>{
  if(!selected)return toast('先在正文里选中一句话')
  const quote='> '+selected.replaceAll('\n','\n> ')+'\n\n'
  if(!text.value.startsWith(quote)){
   if(quote.length+text.value.length>480)return toast('加上这段引用会超过 480 字，请缩短选文或评论')
   text.value=quote+text.value
  }
  if(rangeOrigin){
   const {range,...origin}=rangeOrigin
   selectionRange=range
   useOrigin({...origin,prefix:quote.slice(0,36)})
  }
  edited();getSelection()?.removeAllRanges()
  // Leave the original deep link before focusing the composer. WebKit may otherwise
  // re-anchor to the quoted heading when a late image or a dialog changes the layout.
  if(location.hash!=='#comments')location.hash='comments'
  text.focus({preventScroll:true});text.setSelectionRange(text.value.length,text.value.length)
  // Let the selection clear and the editor lay out first, including on a slow initial load.
  requestAnimationFrame(()=>{
   const r=text.getBoundingClientRect()
   if(document.activeElement===text&&(r.top<65||r.bottom>innerHeight))goToBlock(text,'center')
  })
 }
 $('#preview').onclick=()=>{
  show(`<h2 id="panelTitle">评论预览</h2><div class="previewText"></div><div class="line"><small>尚未发布</small><button class="primary" id="backToEdit">继续编辑</button></div>`,'checkDraft')
  $('.previewText',body).append(renderMessage(text.value.trim()||'还没有输入评论'))
  $('#backToEdit').onclick=()=>{
   panel.close()
   text.focus({preventScroll:true})
   const r=text.getBoundingClientRect()
   if(r.top<65||r.bottom>innerHeight)goToBlock(text,'center')
  }
 }
 $('#draft').onclick=()=>{
  if(pref(cache,'')!==stored&&!confirm('用这里的内容覆盖另一页刚保存的草稿？'))return
  saveDraft(true)
 }
 form.onsubmit=e=>{
  e.preventDefault()
  if(!text.value.trim()){text.focus();return}
  saveDraft()
  const url=repoURL+'/new?title='+encodeURIComponent(topic)+'&body='+encodeURIComponent(canonical+'\n\n'+text.value.trim())
  window.open(url,'_blank','noopener,noreferrer')
 }
 const external=repoURL+'?q='+encodeURIComponent('is:issue in:title "'+topic+'"')
 function render(r,sub=false){
  const row=document.createElement('div')
  row.className=sub?'reply':'thread'
  const who=document.createElement('div'),link=document.createElement('a'),date=document.createElement('small')
  who.className='speaker'
  const name=r.user?.login||'GitHub',avatar=document.createElement('span')
  avatar.textContent=name.slice(0,1).toUpperCase()
  date.textContent=r.created_at.slice(0,10)
  link.href=r.html_url;link.target='_blank';link.rel='noopener noreferrer';link.textContent='回复 ↗'
  who.append(avatar,name,date,link)
  const content=(r.body||'').replace(/\r\n/g,'\n').trim()
  row.append(who,renderMessage(content.startsWith(canonical)?content.slice(canonical.length).trim():content))
  return row
 }
 let seq=0
 async function readComments(force=false){
  const n=++seq
  $('#refresh').disabled=true
  $('#refresh').textContent='读取中…'
  area.textContent='正在读取公开讨论…'
  try{
   const rows=(await issues(force)).filter(r=>r.title===topic)
   if(n!==seq)return
   area.replaceChildren()
   $('#commentCount').textContent=rows.reduce((sum,r)=>sum+1+r.comments,0)
   if(!rows.length)area.textContent='最近的公开讨论里还没有这篇文章的留言。'
   for(const r of rows){
    const row=render(r)
    area.append(row)
    if(r.comments)jsonGet(api+'/'+r.number+'/comments?per_page=100').then(rs=>rs.forEach(c=>row.append(render(c,true)))).catch(()=>row.append('回复加载失败，请到 GitHub 查看。'))
   }
  }catch{if(n===seq)area.textContent='暂时无法读取公开讨论。'}
  if(n===seq){
   $('#refresh').disabled=false
   $('#refresh').textContent='刷新'
  }
  if(n===seq)area.insertAdjacentHTML('beforeend',`<p><a href="${esc(external)}" target="_blank" rel="noopener">在 GitHub 查看完整讨论 ↗</a></p>`)
 }
 $('#refresh').onclick=()=>readComments(true)
 const watch=new IntersectionObserver(([e])=>{if(e.isIntersecting){watch.disconnect();readComments()}},{rootMargin:'400px'})
 watch.observe(form)
}

if($('#savedList'))load().then(ps=>{
 const items=withEssays(ps).filter(p=>saved().includes(p.path))
 $('#savedList').innerHTML=items.length?thumbs(items):'<a href="/archives/">选一篇文章开始收藏 ↗</a>'
}).catch(()=>{$('#savedList').textContent='文章列表未能载入，收藏仍保存在本机。'})

// Draw the cover in CSS coordinates so the cursor and the particles share a frame.
const sky=$('.atmosphere')
if(sky&&sky.getContext('2d')){
 const ctx=sky.getContext('2d'),art=Number(sky.parentElement.dataset.art)
 const scene=['genes','beehive','story','intelligence','clean','words','relationships','flame','lottery','feedback','drama','freedom','dice','faith','choices'].indexOf(sky.parentElement.dataset.sceneId)
 const image=$('.panorama'),point=({5:[.58,.64],7:[.916,.20],8:[.826,.27],9:[.838,.205],10:[.879,.61],12:[.49,.20],13:[.881,.16],14:[.667,.168]})[scene]
 let lamp=null
 const relight=()=>{if(point)lamp=lightPoint(image,...point)}
 image?.addEventListener('load',relight)
 const dots=Array.from({length:78},()=>[Math.random(),Math.random(),Math.random()*6.28])
 let w,h,seen=false,id,t=0,prev=0,x=-500,y=0,px=x,py=y,power=0,inside=false
 const dot=(a,b,r,alpha)=>{
  ctx.globalAlpha=alpha;ctx.beginPath();ctx.arc(a,b,r,0,Math.PI*2);ctx.fill()
 }
 function paint(now){
  const dt=Math.min(48,now-prev);prev=now;t+=dt*.001
  const k=1-Math.exp(-dt*.012)
  px+=(x-px)*k;py+=(y-py)*k;power+=(Number(inside)-power)*k
  ctx.clearRect(0,0,w,h)
  if(scene!==-1){
   if(scene>4)localWeather(ctx,scene,w,h,t,[px,py,power],lamp)
   else weather(ctx,scene,w,h,t,[px,py,power])
   id=requestAnimationFrame(paint)
   return
  }
  ctx.fillStyle=ctx.strokeStyle='#fff'
  const narrow=w<761,cy=h*(narrow?.32:.51),cx=w*(narrow?.5:.79)
  const size=Math.min(w/2,320),follow=power*.046
  ctx.save()
  ctx.translate(cx+(px-cx)*follow,cy+(py-cy)*follow)
  ctx.rotate(-.35)
  for(let j=0;j<3;j++){
   ctx.globalAlpha=.13-j*.025;ctx.lineWidth=.9;ctx.beginPath()
   if(art===0){
    if(j===2)break
    for(let i=-60;i<=60;i++){
     const a=i*size/30,b=Math.sin(i*.116+t*.54)*size*.32*(j?1:-1)
     ctx.lineTo(a,b)
    }
    ctx.stroke()
    for(let i=-60;i<=60;i+=2){
     const a=i*size/30,b=Math.sin(i*.116+t*.54)*size*.32*(j?1:-1)
     dot(a,b,1.7,.4)
     if(!j){ctx.globalAlpha=.11;ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(a,-b);ctx.stroke()}
    }
   }else{
    const a=size*(1.18+j*.34),b=size*(.36+j*.18),phase=t*(.28+j*.06)+2*j+art
    ctx.ellipse(0,0,a,b,0,0,Math.PI*2);ctx.stroke()
    dot(a*Math.cos(phase),b*Math.sin(phase),3,.64)
   }
  }
  ctx.restore()
  for(const [u,v,f] of dots){
   let a=u*w+Math.sin(f+t*.32)*14,b=v*h+Math.cos(f+t*.44)*15
   const dx=a-px,dy=b-py,r=power*Math.max(0,1-Math.hypot(dx,dy)/166)
   a+=dx*r*.66;b+=dy*r*.66
   dot(a,b,.5+v*1.05+r*2,Math.min(.95,.29+.2*Math.sin(f+t)+r))
  }
  id=requestAnimationFrame(paint)
 }
 function sync(){
  cancelAnimationFrame(id)
  if(!seen||document.hidden||reduceMotion||root.classList.contains('motionOff')){ctx.clearRect(0,0,w,h);return}
  id=requestAnimationFrame(paint)
 }
 new ResizeObserver(([e])=>{
  const d=Math.min(devicePixelRatio,1.5)
  w=e.contentRect.width;h=e.contentRect.height
  sky.width=w*d;sky.height=h*d;ctx.setTransform(d,0,0,d,0,0)
  relight();sync()
 }).observe(sky)
 new IntersectionObserver(([e])=>{seen=e.isIntersecting;sync()}).observe(sky)
 sky.parentElement.addEventListener('pointermove',e=>{
  x=e.clientX;y=e.clientY-sky.getBoundingClientRect().top
  if(!inside){px=x;py=y;inside=true}
 })
 sky.parentElement.addEventListener('pointerleave',()=>inside=false)
 document.addEventListener('visibilitychange',sync);reduced.addEventListener('change',sync)
 addEventListener('motionchange',sync)
}

// Remember a paragraph, not a screen coordinate. Reflow and font size can change.
if(article){
 const slot=($('.turn')?'logResume:':'resume:')+key,point=pref(slot,null),parts=Array.from(article.children)
 let rememberTimer
 if(point&&parts[point.index]&&point.percent>=1&&point.percent<100){
  const jump=document.createElement('button')
  jump.textContent='接着读 · '+point.percent+'%'
  jump.id='resume'
  jump.onclick=()=>{
   const part=parts[point.index],r=part.getBoundingClientRect()
   goToY(scrollY+r.top+r.height*point.fraction-108)
   motion(part,[{background:'var(--line)'},{background:'transparent'}],2300)
  }
  $('.meta').append(jump)
 }
 function remember(){
  clearTimeout(rememberTimer)
  const rect=article.getBoundingClientRect()
  if(rect.top>0||!parts.length)return
  if(rect.bottom<160){
   if(quoteOrigin){const {prefix,...spot}=quoteOrigin;return put(slot,spot)}
   return put(slot,null)
  }
  let low=0,high=parts.length-1
  while(low<high){const mid=(low+high)>>1;if(parts[mid].getBoundingClientRect().bottom<110)low=mid+1;else high=mid}
  let index=low
  if(index<0)return
  const r=parts[index].getBoundingClientRect()
  put(slot,{index,percent:Math.max(1,Math.min(99,Math.round((110-rect.top)*100/rect.height))),fraction:Math.min(1,Math.max(0,(110-r.top)/Math.max(1,r.height))),turn:$('.toc .active')?.hash||''})
 }
 addEventListener('scroll',()=>{clearTimeout(rememberTimer);rememberTimer=setTimeout(remember,340)},{passive:true})
 addEventListener('pagehide',remember)
}

// Keep a wide flyout open while crossing the gap diagonally.
{
 const nav=$('header nav'), menus=all('.menu',nav)
 let active,timer
 function open(item){
  clearTimeout(timer)
  active?.classList.remove('expanded')
  active=item
  active?.classList.add('expanded')
 }
 for(const item of menus){
  item.addEventListener('pointerenter',e=>{
   if(e.pointerType==='touch')return
   clearTimeout(timer)
   if(!active||active===item)open(item)
   else timer=setTimeout(()=>open(item),165)
  })
  item.addEventListener('pointerleave',()=>{
   clearTimeout(timer)
   timer=setTimeout(()=>open(null),200)
  })
  item.addEventListener('focusin',()=>open(null))
 }
 nav.addEventListener('keydown',e=>{if(e.key==='Escape'){open(null);document.activeElement.blur()}})
 nav.classList.add('enhanced')
 addEventListener('pageshow',()=>open(null))
}

// The panorama stays still. Independent light, pollen and ripples share its coordinates.
// Anchor simulated light in image space, including object-fit cropping on a phone.
function lightPoint(img,u,v){
 if(!img?.naturalWidth)return null
 const [x,y]=getComputedStyle(img).objectPosition.split(' ').map(n=>parseFloat(n)/100)
 const w=img.offsetWidth,h=img.offsetHeight,scale=Math.max(w/img.naturalWidth,h/img.naturalHeight)
 return [x*w+(u-x)*img.naturalWidth*scale,y*h+(v-y)*img.naturalHeight*scale]
}
function localWeather(ctx,scene,w,h,t,near,lamp){
 if(!w||!h)return
 const [mx,my,power]=near
 const snow=scene===7,rain=scene===6,comet=scene===8,sea=scene===11||scene===5
 ctx.save()
 const count=Math.min(190,18+Math.floor(w*h/(rain?2250:snow?5150:7050)))
 const light=sea?'#fffbdc':rain?'#dceffd':snow||comet?'#ebf9ff':scene===10?'#ffd2b0':'#ffdd8e'
 ctx.fillStyle=ctx.strokeStyle=light
 ctx.globalCompositeOperation=rain||snow?'source-over':'lighter'
 for(let i=1;i<count;i++){
  const f=i*2.35,u=i*.618033%1,v=i*.754877%1,s=.54+i%7*.097,clock=t*s+f
  let x=u*w+Math.sin(clock*.53)*18,y=v*h+Math.cos(clock*.6)*16
  let radius=.6+v*1.18,alpha=.095+.09*Math.cos(clock)
  if(rain){
   y=h*((v+t*1.12*s)%1)
   x=w*u-y*.09+24
   alpha=.13+u*.13
   if(x>.54*w&&x<.89*w&&y>.25*h&&i%4)continue
  }else if(snow){
   y=h*((v+t*.12*s)%1)
   x=w*u+Math.sin(clock)*23-.08*y
   radius=.75+1.45*(i%3)*.66
   alpha=.29+.23*Math.cos(clock)
  }else if(sea){
   if(scene===11&&u>.45&&u<.92&&v>.32&&v<.87)continue
   if(scene===5){x=u*w*.53;y=h*(.57+.43*v)}
   radius=1.25+1.2*Math.sin(clock*2.5)
   alpha=.2+.17*Math.cos(clock*2.6)
  }else if(comet){
   x=u*w;y=v*h*.74
   alpha=.28+Math.cos(clock)*.24
  }else if(scene===14){
   x=w*((u+t*.018*s)%1)
   y=h*(.42+.59*v)+Math.sin(clock)*22
   alpha=.34+.28*Math.cos(clock)
  }else{
   x=w*(u*.74+.21)+Math.sin(clock)*13
   y=h*((v+1-t*.033*s%1)%1)
  }
  const dx=x-mx,dy=y-my,k=power*Math.max(0,1-Math.hypot(dx,dy)/136)
  x+=dx*k*.48;y+=dy*k*.48
  ctx.globalAlpha=Math.min(.92,alpha+k*.53)
  ctx.beginPath()
  if(rain){ctx.moveTo(x,y);ctx.lineTo(x-1.5*s,y+17*s)}
  else if(sea)ctx.ellipse(x,y,radius*3,.48+.4*k,0,0,7)
  else ctx.arc(x,y,radius+.8*k,0,7)
  if(rain)ctx.stroke()
  else ctx.fill()
 }
 if(comet){
  const age=t%8.4
  if(age<1.3){
   const x=w*(.06+age*.36),y=h*(.05+age*.23)
   const glow=ctx.createLinearGradient(x-85,y-17,x,y)
   glow.addColorStop(0,'#c7fbff00');glow.addColorStop(1,'#fffdd7')
   ctx.globalAlpha=Math.sin(Math.PI*age/1.3)*.75
   ctx.lineWidth=1.5;ctx.strokeStyle=glow
   ctx.beginPath();ctx.moveTo(x-85,y-17);ctx.lineTo(x,y);ctx.stroke()
  }
 }
 if(sea||rain){
  for(let i=0;i<6;i++){
   const age=(t*(rain?.86:.34)+.156*i)%1
   const x=(.05+.067*i)*w,y=h*(.74+.086*(i%3))
   ctx.strokeStyle=light;ctx.globalAlpha=.29*(1-age)
   ctx.beginPath();ctx.ellipse(x,y,age*31,age*8,0,0,7);ctx.stroke()
  }
 }
 if(lamp){
  const [x,y]=lamp
  const approach=power*Math.max(0,1-Math.hypot(mx-x,my-y)/115)
  const flicker=.45+.23*Math.sin(t*5)+.12*Math.cos(t*13)+.1*Math.cos(t*25)
  const r=Math.max(35,h*(.085+flicker*.056+approach*.13))
  const g=ctx.createRadialGradient(x,y,0,x,y,r)
  const cool=scene===5||scene===9||scene===10
  g.addColorStop(0,cool?'#bcf6ff':'#ffb958')
  g.addColorStop(1,cool?'#58baff00':'#ffac4600')
  ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.08+flicker*.2+approach*.36
  ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r)
 }
 ctx.restore()
}


function weather(ctx,scene,w,h,time,near){
 if(!w||!h)return
 const [mx,my,force]=near||[-1000,-1000,0]
 ctx.save()
 const lagoon=scene===0,fireflies=scene===1,coast=scene===2,cabin=scene===3,petals=scene===4
 const count=Math.min(124,Math.ceil(w*h/4800)+22)
 const color=fireflies?'#ffe897':cabin?'#8cfbea':coast?'#ffe8bb':petals?'#ffddc9':'#ceeaff'
 ctx.fillStyle=ctx.strokeStyle=color
 ctx.globalCompositeOperation=petals?'source-over':'lighter'
 for(let i=1;i<=count;i++){
  const u=(i*.6180339)%1,v=(i*.7548776)%1,seed=i*2.35,speed=.37+(i%6)*.085
  const clock=time*speed+seed
  let x=u*w+Math.cos(clock)*8,y=v*h+Math.sin(clock)*6
  let size=.65+v,alpha=.26+Math.sin(clock*1.8)*.2
  if(fireflies){
   y=h*(.4+.59*v)+24*Math.sin(clock*1.4)
   x+=26*Math.sin(clock*.88)
   size*=1.4
  }else if(coast){
   x=w*((u-.43*time*speed%1+1)%1)
   y=h*(.82+.19*v)
   size*=2
  }else if(cabin){
   x+=16*Math.cos(clock*.8)
   y=h*(.44+.24*v)
   alpha*=.58
  }else if(petals){
   if(i%3)continue
   x=w*((u+.027*time*speed)%1)+14*Math.sin(clock)
   y=h*((time*speed*.078+v)%1)
   size*=3.3
  }
  const dx=x-mx,dy=y-my,a=force*Math.max(0,1-Math.hypot(dx,dy)/154)
  x+=a*dx*.75;y+=a*dy*.75
  ctx.globalAlpha=Math.min(.95,alpha+a*.64)
  ctx.beginPath()
  if(petals)ctx.ellipse(x,y,size,Math.abs(Math.sin(clock))*2+.38,clock,0,Math.PI*2)
  else if(coast||lagoon&&v>.7)ctx.ellipse(x,y,3*size,.6+1.4*a,0,0,Math.PI*2)
  else ctx.arc(x,y,size+a*1.7,0,Math.PI*2)
  ctx.fill()
  if(fireflies||a>.46||lagoon&&v<.55&&i%9===0){
   ctx.globalAlpha*=.19
   ctx.beginPath();ctx.arc(x,y,3*size+a*3,0,Math.PI*2);ctx.fill()
  }
 }
 if(lagoon||petals){
  for(let i=0;i<4;i++){
   const t=(time*.19+i*.249)%1
   ctx.globalAlpha=(1-t)*.32
   ctx.beginPath();ctx.ellipse(w*(.585+.113*i),h*(.78+.045*(i%3)),w*t*.059,11*t,0,0,7);ctx.stroke()
  }
 }
 ctx.restore()
}

function goToY(top){
 const quiet=reduceMotion||root.classList.contains('motionOff')
 const far=Math.abs(top-scrollY)>2.5*innerHeight
 scrollTo({top:Math.max(0,top),behavior:quiet||far?'instant':'smooth'})
 if(far&&!quiet){
  const surface=$('.paper')||$('main')
  if(surface)motion(surface,[{opacity:.55},{opacity:1}],270)
 }
}
function goToBlock(target,where='start'){
 const r=target.getBoundingClientRect()
 const offset=where==='center'&&r.height<innerHeight-180?(innerHeight-r.height)*.5:98
 goToY(scrollY+r.top-offset)
}

function openOutline(){
 if(!recordSlug){
  show(`<h2 id="panelTitle">文章目录</h2><div class="toc">${$('aside .toc>div:last-child').outerHTML}</div>`,'outlinePanel')
 }else{
  const headings=all('.turn, [id^="part-"]',article)
  const here=headings.findLast(h=>h.getBoundingClientRect().top<135)
  const parts=turnHeads.map(()=>[])
  let index=-1
  for(const h of headings)if(h.classList.contains('turn'))index++;else if(index>=0)parts[index].push(h)
  const name=h=>h.textContent.trim().replace(/\s+/g,' ')
  const anchor=(h,text)=>`<a href="#${esc(h.id)}"${h===here?' class="active" aria-current="location"':''}>${esc(text||name(h))}</a>`
  const list=turnHeads.map((h,i)=>{
   if(!parts[i].length)return `<div class="oneTurn">${anchor(h)}</div>`
   return `<details ${currentChapter===i?'open':''}><summary><span>${esc(name(h))}</span><small>${parts[i].length} 节</small></summary>
    ${anchor(h,'从提问读起')+parts[i].map(t=>anchor(t)).join('')}</details>`
  }).join('')
  show(`<h2 id="panelTitle">文章目录</h2><div class="sectionFilter"><input type="search" aria-label="搜索本篇小标题" placeholder="查找 ${headings.length-turnHeads.length} 个小标题"></div><div class="toc"><div class="parts">
  <a href="#article-container">正文开头</a>${list}<a href="#further">延伸阅读</a><a href="#comments">评论</a></div></div><p hidden class="nothing">没有找到这个小标题。</p>`,'outlinePanel')
  const input=$('input',body),set=all('.parts>details,.parts>.oneTurn',body)
  input.oninput=()=>{
   const term=input.value.trim().toLowerCase()
   for(const [i,group] of set.entries()){
    const match=!term||name(turnHeads[i]).toLowerCase().includes(term)
    const entries=all('a',group)
    for(const a of entries)a.hidden=!match&&!a.textContent.toLowerCase().includes(term)
    group.hidden=!entries.some(a=>!a.hidden)
    if(group.tagName==='DETAILS')group.open=term?!group.hidden:i===currentChapter
   }
   all('.parts>a',body).forEach(a=>a.hidden=!!term)
   $('.nothing',body).hidden=set.some(group=>!group.hidden)
   $('.parts',body).scrollTop=0
  }
  input.onkeydown=e=>{
   if(e.key==='Enter'&&!e.isComposing)$('.parts details[open] a:not([hidden]),.parts .oneTurn a:not([hidden])',body)?.click()
  }
 }
 const active=$('.active',body),list=$('.toc>div',body)
 if(active)list.scrollTop=active.getBoundingClientRect().top-list.getBoundingClientRect().top-list.clientHeight*.36
}
function turnScene(slug,index){
 return slug==='genes'?(index===6?'beehive':index===7?'intelligence':'genes'):slug
}
function chapterScenery(){
 const button=document.createElement('button')
 button.className='chapterWindow reactive'
 button.setAttribute('aria-label','查看每轮小标题')
 const places=recordSlug==='genes'?['genes','beehive','intelligence']:recordSlug==='clean'?['clean']:[]
 const mounts=places.map(key=>`<img src="/lagoon/paper/${key}-mini.webp" alt="" data-place="${key}">`)
 button.innerHTML=mounts.join('')+'<span>分节目录 <i>↗</i></span><small></small><b></b>'
 $('aside .toc .line').after(button)
 button.onclick=openOutline
 if(!places.length)button.classList.add('simple')
 const bar=$('b',button),place=$('small',button)
 const base=root.style.getPropertyValue('--tone'),theme=$('meta[name="theme-color"]')
 let previous
 return (idx,fraction)=>{
  if(idx!==previous){
   const key=turnScene(recordSlug,idx)
   const tone=key==='beehive'?'#875122':key==='intelligence'?'#225d52':base
   all('img',button).forEach(img=>img.classList.toggle('here',img.dataset.place===key))
   if(theme.content!==tone){
    root.style.setProperty('--tone',tone)
    theme.content=tone
   }
   previous=idx
  }
  const pct=idx===-1?'':'本轮 '+Math.round(fraction*100)+'%'
  if(place.textContent!==pct)place.textContent=pct
  bar.style.transform='scaleX('+fraction+')'
 }
}

async function makeCard(excerpt,range){
 const original=$('.mast').dataset.sceneId,title=doc.dataset.title
 let chapter=original
 const date=$('.meta a').textContent.trim()
 let url=canonical,source=$('.turn')?'上下文记录':'随笔'
 if(!key.startsWith('notes/')&&!key.startsWith('essays/'))source='大学笔记'
 if(range){
  const el=range.startContainer.nodeType===1?range.startContainer:range.startContainer.parentElement
  const part=all('h1[id],h2[id],h3[id],h4[id]',article).findLast(h=>h.contains(el)||!!(h.compareDocumentPosition(el)&Node.DOCUMENT_POSITION_FOLLOWING))
  const turn=all('.turn',article).findLast(h=>h.contains(el)||!!(h.compareDocumentPosition(el)&Node.DOCUMENT_POSITION_FOLLOWING))
  if(part)url+='#'+encodeURIComponent(part.id)
  if(turn){
   chapter=turnScene(original,turnHeads.indexOf(turn))
   source=(el.closest('.ask')?'胡小宁':el.closest('.turn')?'小节标题':'ChatGPT')+'　·　第 '+turn.id.slice(5)+' 轮'
  }
 }
 const quote=excerpt||$('.digestText p').textContent.trim()
 const img=chapter&&chapter===original?$('.panorama'):new Image()
 if(!img.getAttribute('src'))img.src='/lagoon/paper/'+(chapter||'campus')+'.webp'
 let dark=root.dataset.theme==='night',objectUrl,sequence=0
 if(panel.open)panel.close()
 show(`<h2 id="panelTitle">小宁岛明信片</h2><div class="cardStage"><span>正在排版…</span><img alt="" hidden></div><div class="cardActions"><button id="paperColor">换纸色</button><a id="saveCard" class="primary" hidden>保存图片</a></div><small>仅在浏览器生成，扫码回到${url.includes('#')?'这一节':'原文'}。</small>`,'cardWindow')
 const stage=$('.cardStage'),preview=$('img',stage),save=$('#saveCard'),mode=$('#paperColor')
 async function draw(){
  const id=++sequence
  try{
   const {drawCard}=await import('/lagoon/postcard.js?v=30')
   const file=await drawCard({image:img,quote,title,date,url,night:dark,source,accent:root.style.getPropertyValue('--tone').trim()||'#165774'})
   if(!stage.isConnected||!panel.open||sequence!==id)return
   if(objectUrl)URL.revokeObjectURL(objectUrl)
   objectUrl=URL.createObjectURL(file)
   preview.src=objectUrl;preview.alt=title+'　'+quote
   preview.hidden=false;$('span',stage).hidden=true
   save.download='小宁岛 · '+title.replace(/[\\/:*?"<>|]/g,'')+'.png'
   save.href=objectUrl;save.hidden=false
   mode.textContent=dark?'换浅色纸':'换深色纸'
   motion(preview,[{opacity:.4,transform:'translateY(9px) rotate(-1.8deg)'},{opacity:1,transform:'none'}],510)
  }catch{
   $('span',stage).textContent='图像没有生成，请检查网络后重试。'
   preview.hidden=true;$('span',stage).hidden=false;save.hidden=true
   mode.textContent='重新生成'
  }
 }
 mode.onclick=()=>{dark=!dark;draw()}
 panel.addEventListener('close',function release(){
  if(panel.open&&stage.isConnected)return
  sequence++;if(objectUrl)URL.revokeObjectURL(objectUrl)
  panel.removeEventListener('close',release)
 })
 await draw()
}
if($('#savePicture'))$('#savePicture').onclick=()=>makeCard()

function openGallery(img,images){
 let index=images.indexOf(img)
 const count=images.length
 const stop=new AbortController(),opts={signal:stop.signal}

 show(`<div class="stage"><img alt=""></div><div class="framebar"><button id="backImage" aria-label="上一张">‹</button><span id="frameCount"></span><button id="forwardImage" aria-label="下一张">›</button><button id="zoomImage">放大</button>${img.matches('.panorama')?'<button id="frameCard">存明信片</button>':''}</div><div class="frameTitle" id="panelTitle"></div>`,'gallery')
 const stage=$('.stage',body),figure=$('img',stage),zoom=$('#zoomImage')
 function scale(large){
  stage.classList.toggle('magnified',large)
  zoom.textContent=large?'适应窗口':'放大'
  zoom.setAttribute('aria-pressed',large)
  if(large){
   stage.scrollLeft=(stage.scrollWidth-stage.clientWidth)/2
   stage.scrollTop=0
  }
 }
 function display(delta){
  index=(index+delta+count)%count
  const source=images[index]
  stage.classList.toggle('vector',source.closest('.diagram')!=null)
  figure.alt=source.alt||'文章插图'
  figure.src=source.dataset.full||source.currentSrc||source.src
  scale(false)
  $('#backImage').hidden=$('#forwardImage').hidden=count===1
  $('#frameCount').textContent=count===1?'':(index+1)+' / '+count
  $('#panelTitle',body).textContent=(source.closest('.plates')?'重绘插图 · ':'')+(source.alt||'')
  motion(figure,[{opacity:.3,translate:delta*20+'px 0'},{opacity:1,translate:'none'}],335)
 }
 display(0)
 $('#backImage').onclick=()=>display(-1)
 $('#forwardImage').onclick=()=>display(1)
 zoom.onclick=()=>scale(!stage.classList.contains('magnified'))
 if($('#frameCard'))$('#frameCard').onclick=()=>{stop.abort();makeCard()}
 let swipe
 stage.onpointerdown=e=>{swipe=[e.clientX,e.clientY]}
 stage.onpointerup=e=>{
  if(!swipe)return
  const dx=e.clientX-swipe[0],dy=e.clientY-swipe[1]
  if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)&&!stage.matches('.magnified')&&count>1)display(dx<0?1:-1)
  else if(e.target===figure&&Math.hypot(dx,dy)<7)zoom.click()
  else if(e.target===stage&&Math.hypot(dx,dy)<7)panel.close()
  swipe=null
 }
 figure.draggable=false
 panel.addEventListener('keydown',e=>{
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();display(e.key==='ArrowRight'?1:-1)}
  if(e.key==='+'||e.key==='=')scale(true)
  if(e.key==='-')scale(false)
 },opts)
 panel.addEventListener('close',()=>stop.abort(),{once:true})
}

const recordSlug=doc.classList.contains('transcript')?key.split('/')[1]:null
const turnHeads=recordSlug?all('article .turn'):[]
const phaseBar=article?document.createElement('div'):null
const clockLabel=article?document.createElement('button'):null
const readerPace=article?document.createElement('span'):null
let currentChapter=-2,percentCached=-1,controlTimer,updateWindow,beyond=false
if(article){
 const returnControls=()=>doc.classList.add('controlsShown')
 addEventListener('scroll',()=>{
  if(innerWidth>1000)return
  clearTimeout(controlTimer)
  doc.classList.remove('controlsShown')
  controlTimer=setTimeout(returnControls,360)
 },{passive:true})
 document.addEventListener('touchend',()=>{if(doc.classList.contains('inText'))returnControls()},{passive:true})
}
if(article){
 phaseBar.className='readProgress';phaseBar.setAttribute('aria-hidden','true')
 $('header').append(phaseBar)
 clockLabel.id='position';clockLabel.className='glass'
 clockLabel.setAttribute('aria-label','查看阅读位置和目录')
 clockLabel.onclick=openOutline
 $('.dock').insertBefore(clockLabel,$('#listen'))
 const headline=document.createElement('span')
 headline.textContent='正文'
 clockLabel.append(headline,readerPace)
 if(recordSlug){
  const controls=document.createElement('div')
  controls.className='turnStep'
  controls.innerHTML='<button aria-label="上一轮">‹</button><span></span><button aria-label="下一轮">›</button>'
  $('.toc .line').append(controls)
  updateWindow=chapterScenery()
  all('button',controls).forEach((b,i)=>b.onclick=()=>{
   const target=turnHeads[currentChapter+(i?1:-1)]
   if(target)takeAnchor(target)
  })
  all('.respond').forEach((line,i)=>{
   const speak=document.createElement('button')
   speak.textContent='从这里听'
   speak.dataset.listenFrom='turn-'+(i+1)
   line.insertBefore(speak,$('[data-turn]',line))
  })
 }
 schedule()
}
function takeAnchor(target){
 const hash='#'+encodeURIComponent(target.id)
 if(location.hash!==hash)history.pushState(null,'',hash)
 if(panel.open)panel.close()
 goToBlock(target)
 if(target.matches('h1,h2,h3,h4')){
  target.tabIndex=-1;target.focus({preventScroll:true})
  motion(target,[{background:'var(--soft)'},{background:'transparent'}],1000)
 }
}
document.addEventListener('click',e=>{
 if(e.defaultPrevented||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return
 const a=e.target.closest('a[href^="#"]')
 if(!a||!article||!a.hash)return
 let target
 try{target=document.getElementById(decodeURIComponent(a.hash.slice(1)))}catch{}
 if(target){e.preventDefault();takeAnchor(target)}
})
function updateChapter(){
 const box=article.getBoundingClientRect()
 const progress=Math.max(0,Math.min(1,(105-box.top)/Math.max(1,box.height)))
 const pct=Math.round(progress*100)
 if(percentCached!==pct){
  readerPace.textContent=pct+'%'
  percentCached=pct
 }
 phaseBar.style.transform='scaleX('+progress+')'
 doc.classList.toggle('inText',box.top<140&&box.bottom>100)
 if(!recordSlug)return
 const idx=turnHeads.findLastIndex(h=>h.getBoundingClientRect().top<135)
 const top=turnHeads[idx]?.getBoundingClientRect().top??135
 const end=turnHeads[idx+1]?.getBoundingClientRect().top??box.bottom
 updateWindow?.(idx,Math.max(0,Math.min(1,(135-top)/Math.max(1,end-top))))
 const pastEnd=box.bottom<122
 if(idx===currentChapter&&pastEnd===beyond)return
 beyond=pastEnd
 currentChapter=idx
 const controls=$('.turnStep')
 $('span',controls).textContent=idx===-1?turnHeads.length+' 轮':String(idx+1).padStart(2,'0')+' / '+String(turnHeads.length).padStart(2,'0')
 all('button',controls).forEach((b,i)=>b.disabled=i?idx>=turnHeads.length-1:idx<=0)
 $('span',clockLabel).textContent=idx===-1?'正文':turnHeads[idx].textContent.replace(/^\d+\s+/,'')
 if(pastEnd){label.textContent=doc.dataset.title;$('span',clockLabel).textContent='读完了'}
 else if(idx>=0)label.textContent=turnHeads[idx].textContent
 else label.textContent=doc.dataset.title
}
if(article){
 all('[data-copy-code]',article).forEach(b=>b.onclick=()=>copyText($('code',b.closest('.snippet')).textContent))
 let turns
 all('[data-turn]',article).forEach(b=>b.onclick=async()=>{
  try{
   const log=await (turns??=get('lagoon/records/'+recordSlug+'.json?v=30'))
   const md=log[Number(b.dataset.turn)][1]
   const clean=md.replace(/:chatgpt-content-reference\{index="\d+"\}/g,'').replace(/(\w+)(.*?)/g,(_,name,data)=>{
    if(name==='url'){const [text,url]=data.split('');return '['+text+']('+url+')'}
    if(name==='entity')return JSON.parse(data)[1]
    return ''
   })
   await copyText(clean)
  }catch{turns=null;toast('暂时无法复制，请稍后重试')}
 })
}
all('.journal').forEach(section=>{
 const start=$('.contextStart',section)
 const point=pref('logResume:'+start.pathname.slice(1))
 if(point?.turn&&/^#turn-\d+$/.test(point.turn)){
  const link=all('.jumpList a',section).find(a=>a.hash===point.turn)
  if(link){link.classList.add('bookmarked');start.href=link.href;start.firstChild.textContent='继续第 '+Number(point.turn.slice(6))+' 轮 '}
 }
})

if($('#beaconScene')){
 const scene=$('#beaconScene'),beam=$('.beam'),beacon=$('.beacon')
 const hint=readPath().split('/').filter(s=>s&&s!=='index.html').at(-1)?.replace(/\.html?$/i,'').replaceAll('-',' ').trim()||''
 const query=/^[\p{L}\p{N} ]{2,42}$/u.test(hint)&&hint!=='404'?hint:''
 let lamp
 function positionLight(){
  lamp=lightPoint(scene,.878,.125)
  if(!lamp)return
  beam.style.left=lamp[0]+'px'
  beam.style.top=lamp[1]+'px'
  beam.classList.add('lit')
 }
 scene.addEventListener('load',positionLight)
 new ResizeObserver(positionLight).observe(scene)
 positionLight()
 function rotate(e){
  if(!lamp||reduceMotion||root.classList.contains('motionOff'))return
  const b=beacon.getBoundingClientRect()
  const angle=Math.atan2(lamp[1]+b.top-e.clientY,lamp[0]+b.left-e.clientX)
  beam.style.setProperty('--tilt',Math.max(-1.18,Math.min(.36,angle))+'rad')
 }
 beacon.addEventListener('pointermove',rotate)
 beacon.addEventListener('pointerdown',rotate)
 beacon.addEventListener('pointerleave',()=>beam.style.removeProperty('--tilt'))
 $('#lookUp').onclick=()=>search(query)
 if(query)load().then(ps=>{
  const related=ps.filter(p=>p.title.toLowerCase().includes(query.toLowerCase())||p.path.split('/').includes(query))
  if(related.length){
   const other=ps.filter(p=>!related.includes(p)&&p.tags.some(t=>related[0].tags.includes(t)))
   $('#suggestions').innerHTML='<h2>你可能在找</h2>'+thumbs([...related,...other].slice(0,3))
  }
 }).catch(()=>{})
}

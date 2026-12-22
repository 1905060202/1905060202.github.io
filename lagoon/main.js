const $=(sel,el=document)=>el.querySelector(sel),all=(sel,el=document)=>[...el.querySelectorAll(sel)]
const root=document.documentElement, reduced=matchMedia('(prefers-reduced-motion:reduce)')
const pref=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}}
const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}}
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const motion=(el,frames,duration=420)=>{if(!reduced.matches&&!el.closest('.still'))el.animate(frames,{duration,easing:'cubic-bezier(.2,.82,.26,1)'})}
const panel=$('#panel'),body=$('section',panel)
function show(html,cls=''){
 panel.className=cls
 body.innerHTML=html
 if(!panel.open)panel.showModal()
 panel.scrollTop=0
}
$('#close').onclick=()=>panel.close()
panel.onclick=e=>{if(e.target===panel||panel.className==='lightbox')panel.close()}
$('#theme').onclick=()=>{
 const theme=root.dataset.theme==='night'?'day':'night'
 root.dataset.theme=theme
 try{localStorage.theme=theme}catch{}
}
let catalog,full
const get=(url)=>fetch('/'+url).then(r=>{if(!r.ok)throw Error(r.status);return r.json()})
const load=()=>catalog??=get('lagoon/index.json?v=22').catch(err=>{catalog=null;throw err})
function entries(ps){return ps.map(p=>`<a href="/${esc(p.path)}" class="entry"><time>${esc(p.day)}</time>${esc(p.title)}</a>`).join('')||'<p>这里还没有文章。</p>'}
const saved=()=>pref('saved',[])
if($('#lucky'))$('#lucky').onclick=async()=>{
 const ps=await load()
 location.href='/'+ps[Math.floor(Math.random()*ps.length)].path
}
const feature=$('#feature')
if(feature){
 let scene=0,t=0,playing=!pref('paused',reduced.matches),visible=true,frame,last,points=[]
 const seal=$('#seal'),controls=all('.scenes button'),cv=$('canvas'),ctx=cv.getContext('2d')
 function switchTo(i){
  scene=(i+5)%5; tint(scene)
  feature.dataset.scene=scene
  controls.forEach((el,j)=>{
   el.setAttribute('aria-pressed',j===scene)
   all('.slide')[j].hidden=all('img',seal)[j].hidden=j!==scene
  })
  motion($('.copy'),[{transform:'translateY(16px)',opacity:.2},{transform:'none',opacity:1}])
  motion($('#island'),[{transform:'translateY(10%) rotate(6deg) scale(.88)',opacity:.1},{transform:'translateY(-3%) scale(1.03)',opacity:1,offset:.65},{transform:'none'}],680)
  draw()
 }
 controls.forEach((b,i)=>b.onclick=()=>switchTo(i))
 let begin,stopTap=0
 feature.addEventListener('click',e=>{if(performance.now()<stopTap){e.stopImmediatePropagation();e.preventDefault()}},true)
 feature.addEventListener('pointercancel',()=>begin=null)
  feature.addEventListener('pointerdown',e=>{begin=[e.clientX,e.clientY]})
 feature.addEventListener('pointerup',e=>{
  if(!begin)return
  let dx=begin[0]-e.clientX
  if(Math.abs(dx)>50&&Math.abs(e.clientY-begin[1])<Math.abs(dx)*.65){stopTap=performance.now()+300;switchTo(scene+Math.sign(dx))}
  begin=null
 })
 feature.addEventListener('keydown',e=>{if(['ArrowRight','ArrowLeft'].includes(e.key)){switchTo(scene+(e.key==='ArrowRight'?1:-1));controls[scene].focus()}})
 seal.onclick=()=>{
  motion($('#island'),[{transform:'none'},{transform:'translateY(4%) rotate(3deg)',offset:.15},{transform:'translateY(-9%) rotate(-5deg)',offset:.48},{transform:'translateY(2%) rotate(1deg)',offset:.79},{transform:'none'}],820)
  if(!playing||reduced.matches)return
  const r=seal.getBoundingClientRect(),f=feature.getBoundingClientRect()
  for(let i=0;i<26;i++)points.push({x:r.left-f.left+r.width*(i%2?.18:.82),y:r.bottom-f.top-25,vx:(i%2?-1:1)*(30+Math.random()*145),vy:-80-Math.random()*245,at:t})
 }
 let w,h
 function draw(){
  ctx.clearRect(0,0,w,h)
  for(let i=1;i<=115;i++){
   const a=t*(.45+i%5*.2)+i*16,x=(i*.618034%1)*w+Math.cos(a*.3)*8
   const y=scene===1?(i*.414%1)*h:h*(.78+.215*(i*.414%1))+Math.sin(a)*2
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
  if(!playing||!visible||document.hidden||reduced.matches)return
  if(!last||now-last>30){t+=Math.min((now-(last||now))/1000,.05);last=now;draw()}
  frame=requestAnimationFrame(tick)
 }
 function refresh(){
  cancelAnimationFrame(frame)
  feature.classList.toggle('still',!playing||!visible||reduced.matches)
  $('#motion').hidden=reduced.matches
  $('#motion').setAttribute('aria-label',playing?'暂停动画':'播放动画')
  draw();frame=requestAnimationFrame(tick)
 }
 $('#motion').onclick=()=>{playing=!playing;put('paused',!playing);refresh()}
 new ResizeObserver(()=>{w=cv.offsetWidth;h=cv.offsetHeight;let scale=Math.min(devicePixelRatio,2);cv.width=w*scale;cv.height=h*scale;ctx.scale(scale,scale);draw()}).observe(feature)
 new IntersectionObserver(([e])=>{visible=e.isIntersecting;refresh()}).observe(feature)
 document.addEventListener('visibilitychange',refresh);reduced.addEventListener('change',refresh)

 function tint(n){
  const c=['#087c9d','#24428b','#b4572a','#157769','#984976'][n]
  root.style.setProperty('--tone',c)
  $('meta[name="theme-color"]').content=c
  points.length=0
 }
 $('#prev').onclick=()=>switchTo(scene-1)
 $('#next').onclick=()=>switchTo(scene+1)
 let started=performance.now()
 feature.addEventListener('click',()=>started=performance.now(),true)
 setInterval(()=>{
  if(!playing||reduced.matches||document.hidden||!visible||feature.matches(':hover,:focus-within')||panel.open){started=performance.now();return}
  if(performance.now()-started>9800){switchTo(scene+1);started=performance.now()}
 },400)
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
   b.innerHTML=`<i style="--c:${['#71dcbe','#49cce0','#8bbcfb','#9fa9fa','#ffad8b','#ffcf61','#82e0c5'][i]};--h:${Math.round(17+g.length/max*57)}%"></i>${week[i]}`
   b.title='星期'+week[i]+' · '+g.length+' 篇';b.setAttribute('aria-label',b.title)
   if(!g.length)b.className='zero'
   b.onclick=()=>{
    all('button',bars).forEach(a=>a.classList.toggle('awake',a===b))
    show(`<h2 id="panelTitle">${year.value||'历年'} · ${b.title}</h2>`+entries(g))
   }
   bars.append(b)
  })
 }
 if(bars)new IntersectionObserver(([e])=>{if(e.isIntersecting)all('i',bars).forEach((el,i)=>motion(el,[{transform:'scaleY(.08)'},{transform:'scaleY(1.06)',offset:.82},{transform:'none'}],500+i*65))}).observe(bars)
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
}).catch(()=>{$('#numbers').textContent='数据未能载入，请刷新页面。'})
if($('article')){
 const key=decodeURIComponent(location.pathname).slice(1).replace(/index\.html$/,'')
 const mark=$('#bookmark')
 function sync(){mark.setAttribute('aria-pressed',saved().includes(key));mark.title=saved().includes(key)?'取消收藏':'收藏文章';mark.setAttribute('aria-label',mark.title)}
 mark.onclick=()=>{let s=saved();put('saved',s.includes(key)?s.filter(x=>x!==key):[...s,key]);sync()}
 sync()
 const sizes=['','20px','22px','16px']
 function size(n){root.style.setProperty('--size',sizes[n]);put('size',n)}
 size(pref('size',0));$('#size').onclick=()=>size((pref('size',0)+1)%sizes.length)
 all('article img').forEach(img=>{
  img.onclick=e=>{e.preventDefault();show('<img alt="文章插图">','lightbox');$('img',body).src=img.src}
  const failed=()=>{if(!img.isConnected)return;const a=document.createElement('a');a.href=img.src;a.textContent='原图未加载 · '+(img.alt||'打开原图');a.target='_blank';a.rel='noreferrer';img.replaceWith(a)}
  img.onerror=failed;if(img.complete&&!img.naturalWidth)failed()
 })
}

const doc=document.body
const key=decodeURIComponent(location.pathname).slice(1).replace(/index\.html$/,'')
const activePath=()=>decodeURIComponent(location.pathname).replace(/index\.html$/,'')
const canonical=$('link[rel=canonical]').href
const historyList=()=>pref('trail',[])
let messageTime
function toast(t){$('#toast').textContent=t;clearTimeout(messageTime);messageTime=setTimeout(()=>$('#toast').textContent='',2300)}
async function copyText(t){
 try{await navigator.clipboard.writeText(t);toast('已复制')}catch{show(`<h2 id="panelTitle">复制内容</h2><textarea readonly>${esc(t)}</textarea>`);$('textarea',body).select()}
}
function single(){
 root.classList.toggle('single')
 put('single',root.classList.contains('single'));panel.close()
}
const theme=()=>$('#theme').click()
const markRead=()=>{
 all('.card[data-path]').forEach(a=>$('.unread',a).textContent=historyList().includes(a.dataset.path)?'已读':'未读')
}
if($('article'))put('trail',[key,...historyList().filter(x=>x!==key)].slice(0,300))
markRead()
window.addEventListener('pageshow',markRead)
const jumpTop=()=>scrollTo({top:0,behavior:reduced.matches?'instant':'smooth'})
const label=$('.pageName'),up=$('#toTop')
label.textContent=doc.dataset.title;up.onclick=label.onclick=jumpTop
const tocLinks=all('.toc a').map(a=>[a,document.getElementById(decodeURIComponent(a.hash.slice(1)))]).filter(([,e])=>e)
let lastY=scrollY,lastActive,percent=0,scheduled=false
function scrollUI(){
 scheduled=false
 const y=scrollY,far=y>90
 doc.classList.toggle('scrolled',far)
 if(Math.abs(y-lastY)>4||!far){doc.classList.toggle('down',far&&y>lastY);lastY=y}
 percent=Math.round(y/Math.max(1,root.scrollHeight-innerHeight)*100)
 up.textContent=up.matches(':hover')?'返回顶部':Math.min(percent,100)
 if(tocLinks.length){
  const active=tocLinks.filter(([,e])=>e.getBoundingClientRect().top<130).at(-1)?.[0]||tocLinks[0][0]
  if(lastActive!==active){
   lastActive?.classList.remove('active');active.classList.add('active');lastActive=active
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
if(portrait)portrait.onclick=()=>portrait.classList.toggle('open')
if($('#shift')){
 const rail=$('.rail')
 $('#shift').onclick=()=>rail.scrollTo({left:rail.scrollLeft+rail.clientWidth>=rail.scrollWidth-2?0:rail.scrollLeft+rail.clientWidth*.75,behavior:'smooth'})
 rail.onwheel=e=>{if(e.deltaY&&rail.scrollWidth>rail.clientWidth&&((e.deltaY>0&&rail.scrollLeft+rail.clientWidth<rail.scrollWidth-1)||(e.deltaY<0&&rail.scrollLeft>0))){e.preventDefault();rail.scrollLeft+=e.deltaY}}
 if($('.selected',rail))rail.scrollLeft=$('.selected',rail).offsetLeft-rail.offsetLeft-120
}
let pointerFrame=0,eventPos
document.addEventListener('pointermove',e=>{
 if(e.pointerType==='touch'||reduced.matches)return
 eventPos=e
 if(pointerFrame)return
 pointerFrame=requestAnimationFrame(()=>{
  pointerFrame=0
  const {target,clientX:x,clientY:y}=eventPos
  if(!target.isConnected)return
  const box=target.closest('.reactive,#feature,.mast,.thumbs a,.entry,#jacket')
  if(!box)return
  const r=box.getBoundingClientRect(),u=(x-r.left)/r.width,v=(y-r.top)/r.height
  const props={x:x-r.left+'px',y:y-r.top+'px',dx:(u-.5)*22+'px',dy:(v-.5)*14+'px',hx:u*100+'%',hy:v*100+'%',tx:(u-.5)*29+'px',ty:(v-.5)*17+'px',rx:(.5-v)*18+'deg',ry:(u-.5)*22+'deg',mx:u*100+'%',my:v*100+'%'}
  for(const k in props)box.style.setProperty('--'+k,props[k])
  if(box===feature)root.style.setProperty('--spot',100*u+'%')
 })
},{passive:true})
feature?.addEventListener('pointerleave',()=>{feature.style.setProperty('--tx','0px');feature.style.setProperty('--ty','0px')})
const routeCover=(target,vt)=>{
 if(reduced.matches||!target||!vt)return
 target.style.viewTransitionName='article-cover'
 vt.finished.finally(()=>target.style.removeProperty('view-transition-name'))
}
const matchCover=url=>url&&all('a[href] .cover').find(el=>el.closest('a').pathname===new URL(url).pathname&&el.getBoundingClientRect().width)
addEventListener('pageswap',e=>routeCover(matchCover(e.activation?.entry?.url)||$('#jacket .cover'),e.viewTransition))
addEventListener('pagereveal',e=>routeCover($('#jacket .cover')||matchCover(window.navigation?.activation?.from?.url),e.viewTransition))
const pager=$('.pager')
if(pager){
 const list=$('#feed')||$('#archive'),cards=[...list.children],size=20,max=Math.ceil(cards.length/size)
 function paginate(page,move){
  const n=Math.min(max,Math.max(1,Math.trunc(+page)||1))
  cards.forEach((a,i)=>a.hidden=Math.floor(i/size)!==n-1)
  if(max<=1)return
  const button=(x,str)=>`<button data-n="${x}" class="${n===x?'active':''}">${str||x}</button>`
  let html=n>1?button(n-1,'‹'):''
  for(let i=1;i<=max;i++)html+=i===1||i===max||Math.abs(n-i)<2?button(i):Math.abs(i-n)===2?'…':''
  pager.innerHTML=html+(n<max?button(n+1,'›'):'')+`<input type="text" inputmode="numeric" placeholder="跳转" aria-label="输入页码回车跳转">`
  all('button',pager).forEach(b=>b.onclick=()=>paginate(b.dataset.n,true))
  $('input',pager).onkeydown=e=>{if(e.key==='Enter')paginate(e.target.value,true)}
  if(move){
   const url=new URL(location.href);url.searchParams.set('page',n);history.pushState({},'',url)
   list.scrollIntoView();motion(list,[{opacity:.3,translate:'0 14px'},{opacity:1,translate:'none'}])
  }
 }
 const restore=()=>paginate(new URL(location.href).searchParams.get('page'))
 restore();addEventListener('popstate',restore)
}
const mini=ps=>ps.map(p=>`<a class="mini" href="/${esc(p.path)}"><span>${esc(p.title)}</span><small>${p.day.slice(5)}</small></a>`).join('')
const thumbs=ps=>`<div class="thumbs">${ps.map(p=>{
 const [i,name,tone]=p.art
 return `<a href="/${esc(p.path)}"><span class="cover" style="--paint:${tone}"><b>${esc(name)}</b><i class="obj o${i%16} ${i>=16?'tech':''}" style="--ox:${i%4*100/3}%;--oy:${Math.floor(i%16/4)*100/3}%"></i></span><b>${esc(p.title)}</b></a>`
}).join('')}</div>`
const field=()=>`<input type="search" aria-label="搜索文章" placeholder="搜索标题、标签或正文" autofocus>`
function search(){
 show(`<h2 id="panelTitle">搜索</h2>${field()}<div id="results">正在读取文章…</div>`,'wide')
 const input=$('input',body),result=$('#results')
 input.focus()
 let items=[]
 function render(){
  const words=input.value.toLowerCase().trim().split(/\s+/).filter(Boolean)
  const matches=items.map(p=>{
   const head=(p.title+' '+p.kind+' '+p.tags.map(t=>t.name).join(' ')).toLowerCase()
   const score=words.map(w=>p.title.toLowerCase().includes(w)?5:head.includes(w)?3:p.text.toLowerCase().includes(w)?1:0)
   return [p,score.includes(0)?0:score.reduce((a,b)=>a+b,1)]
  }).filter(([,v])=>v).sort((a,b)=>b[1]-a[1]).map(([p])=>p)
  result.innerHTML=words.length?`<h3>${matches.length} 篇匹配</h3>`+(matches.length?thumbs(matches):'没有找到，换个关键词试试。'):`<h3>最近发布</h3>${thumbs(items.slice(0,6))}<h3>重读旧文</h3>${thumbs(items.filter(p=>!p.slug).filter((p,i)=>i%23===0).slice(0,6))}<h3>常用标签</h3><div class="cloud">${$('.cloud')?.innerHTML||'<a href="/tags/">浏览全部标签</a>'}</div>`
 }
 ;(full??=get('content.json?v=22')).then(ps=>{items=ps;render()}).catch(()=>{full=null;result.textContent='索引暂时无法加载，请重新打开搜索。'})
 input.oninput=render
 input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)$('a',result)?.click()}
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
 const history=historyList().map(k=>ps.find(p=>p.path===k)).filter(Boolean)
 area.innerHTML=`<div class="box"><h3>最近 26 周收录</h3>${heatmap(ps)}<a href="/stats/">查看全部统计 ↗</a><h3>最近文章</h3>${mini(ps.slice(0,9))}</div><div class="box"><h3>继续阅读</h3>${mini(history.slice(0,7))||'<small>还没读过文章</small>'}<h3>我的收藏</h3>${mini(ps.filter(p=>saved().includes(p.path)))||'<small>在文章页点击收藏，保存在此浏览器。</small>'}</div><div class="box"><h3>最近讨论</h3><div class="recentThreads"></div><h3>专栏</h3><div class="cloud">${all('nav .menu')[1].lastElementChild.innerHTML}</div><h3>常用快捷键</h3><p>/　搜索文章</p><p>Shift + D　切换明暗</p><p>Esc　关闭面板</p><p>← →　切换精选封面</p></div>`
 const comments=$('.recentThreads',area);comments.textContent='正在读取…'
 issues().then(rows=>comments.innerHTML=rows.slice(0,5).map(t=>`<a class="mini" href="${esc(t.html_url)}">${esc(t.title)}</a>`).join('')||'<a href="/comments/">还没有留言，去留言板 ↗</a>').catch(()=>comments.innerHTML='<a href="/comments/">前往留言板 ↗</a>')
 }catch{area.textContent='暂时无法加载文章，请重试'}
}
$('#drawer').onclick=drawer
$('#console').onclick=board
$('#helper').onclick=()=>show(`<h2 id="panelTitle">小宁的工具箱</h2>${tools}<h3>逛一逛</h3><div class="actions"><a href="/badges/">徽章墙</a><a href="/stats/">写作日历</a><a href="/comments/">给我留言</a><a href="/about/">关于我</a></div>`)
document.addEventListener('click',async e=>{
 const a=e.target.closest('a,button')
 if(!a)return
 if(!e.metaKey&&!e.ctrlKey&&a.matches('[href="/saved/"]')){
  e.preventDefault();const ps=(await load()).filter(p=>saved().includes(p.path))
  show(`<h2 id="panelTitle">我的收藏</h2><p>保存在这台设备的浏览器里</p>${ps.length?thumbs(ps):'在文章页点击“收藏”，就能在这里找到它。'}`)
 }else if(a.hasAttribute('data-theme-switch'))theme()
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
 if(feature&&!e.target.closest('#feature')&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();$(e.key==='ArrowLeft'?'#prev':'#next').click()}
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
 const words=['酸味吗？','做梦吗？','看见红色吗？']
 let n=0;setInterval(()=>{if(document.hidden||reduced.matches)return;$('#rotate').textContent=words[++n%words.length];motion($('#rotate'),[{translate:'0 10px',opacity:.1},{translate:'none',opacity:1}])},3100)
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
  buttons.forEach(a=>a.classList.toggle('active',a===b))
  const months=Array.from({length:12},(_,i)=>ps.filter(p=>p.day.startsWith(b.textContent+'-'+String(i+1).padStart(2,'0'))))
  const peak=Math.max(...months.map(m=>m.length))
  $('#plot').innerHTML=months.map((m,i)=>`<button title="${i+1} 月收录 ${m.length} 篇"><b>${m.length}</b><i style="--h:${m.length/peak*72+2}%"></i>${i+1}月</button>`).join('')
  all('button',$('#plot')).forEach((a,i)=>a.onclick=()=>show(`<h2 id="panelTitle">${b.textContent} 年 ${i+1} 月</h2>`+entries(months[i])))
 })
 buttons[0].click()
})
const article=$('article')
if(article){
 $('#focus').onclick=single
 $('#copy').onclick=()=>copyText(canonical)
 $('#share').onclick=async()=>{
  if(!navigator.share)return copyText(canonical)
  try{await navigator.share({text:doc.dataset.title,url:canonical})}catch(err){if(err.name!=='AbortError')copyText(canonical)}
 }
 $('#outline').onclick=()=>show(`<h2 id="panelTitle">文章目录</h2><div class="toc">${$('aside .toc>div:last-child').outerHTML}</div>`)
 $('#jacket').onclick=()=>show($('#jacket').innerHTML,'lightbox')
 const mast=$('.mast')
 mast.addEventListener('pointermove',e=>{
  if(reduced.matches)return
  mast.style.setProperty('--mx',e.clientX+'px')
  mast.style.setProperty('--my',e.clientY-mast.getBoundingClientRect().top+'px')
 })
 $('#fold').onclick=()=>$('.digest').classList.toggle('folded')
 const blocks=all('p,h1,h2,h3,h4,li,pre,blockquote',article).filter(el=>el.textContent.trim()&&!el.querySelector('p,li'))
 $('#locate').onsubmit=e=>{
  e.preventDefault()
  const q=$('input',e.target).value.trim().toLowerCase()
  const matches=blocks.filter(p=>p.textContent.toLowerCase().includes(q))
  const area=$('#matches')
  area.innerHTML=matches.length?`<small>找到 ${matches.length} 段</small>`:'<small>本文没有找到这个词，试试更短的关键词。</small>'
  matches.forEach(p=>{
   const b=document.createElement('button'),t=p.textContent,pos=t.toLowerCase().indexOf(q)
   b.textContent=t.slice(Math.max(0,pos-16),pos+35)
   b.onclick=()=>{p.scrollIntoView({block:'center'});motion(p,[{background:'var(--soft)'},{background:'var(--line)'},{background:'transparent'}],2500)}
   area.append(b)
  })
 }
 const speech=window.speechSynthesis
 const playButtons=all('[data-read]'),rates=[1,1.25,1.5,2,.8]
 const fragments=blocks.filter(el=>!el.closest('figure,pre,table')).flatMap(el=>(el.textContent.trim().match(/[^。！？；\n]{1,150}[。！？；]?/g)||[]).map(t=>[t,el]))
 let cursor=0,rate=0,reading=false,current,token=0
 function reset(rewind=false){
  token++;reading=false;speech?.cancel();current?.classList.remove('spoken')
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
  if(el.getBoundingClientRect().top>innerHeight*.83||el.getBoundingClientRect().bottom<70)el.scrollIntoView({block:'center'})
  const pct=Math.floor(cursor/fragments.length*100)
  $('.player i').style.width=pct+'%';$('#voice').textContent='朗读中 '+pct+'%'
  u.onend=()=>{if(id===token){cursor++;say()}}
  u.onerror=()=>{if(id===token){reset();toast('当前设备无法朗读，请检查中文语音包')}}
  speech.speak(u)
 }
 function talk(){
  if(!speech||!fragments.length)return toast('当前设备或文章没有可用的朗读内容')
  if(reading){reset();return}
  reading=true;$('#stop').hidden=false;playButtons.forEach(b=>b.textContent='暂停');say()
 }
 playButtons.forEach(b=>b.onclick=talk)
 $('#listen').onclick=talk
 $('#speed').onclick=e=>{rate=(rate+1)%rates.length;e.target.textContent=rates[rate]+'×';if(reading){reset();talk()}}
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
if($('#comments')){
 const form=$('#discuss'),text=$('textarea',form),area=$('#threads')
 const topic='【博客】'+doc.dataset.title,cache='draft:'+key
 let selected=''
 function counter(){$('#limit').textContent=text.value.length+' / 480'}
 text.value=pref(cache,'');counter()
 text.oninput=counter
 $('#quote').hidden=!article
 if(article){
  const cite=document.createElement('button')
  cite.id='cite';cite.className='glass';cite.textContent='引用并评论';cite.hidden=true
  doc.append(cite)
  let timer
  function hide(){clearTimeout(timer);cite.hidden=true}
  addEventListener('scroll',hide,{passive:true})
  addEventListener('resize',hide)
  addEventListener('keydown',e=>{if(e.key==='Escape')hide()})
  document.addEventListener('selectionchange',()=>{
   hide()
   const sel=getSelection()
   if(!sel?.rangeCount||!article.contains(sel.anchorNode)||!article.contains(sel.focusNode)||!sel.toString().trim())return
   selected=Array.from(sel.toString().trim()).slice(0,180).join('')
   const r=sel.getRangeAt(0).getBoundingClientRect()
   timer=setTimeout(()=>{
    cite.style.left=Math.max(10,Math.min(innerWidth-130,r.left+r.width/2-60))+'px'
    cite.style.top=Math.min(innerHeight-54,r.top<120?r.bottom+10:r.top-52)+'px'
    cite.hidden=false
    motion(cite,[{opacity:0,translate:'0 6px'},{opacity:1,translate:'none'}],200)
   },200)
  })
  cite.onpointerdown=e=>e.preventDefault()
  cite.onclick=()=>{hide();$('#quote').click()}
 }
 $('#quote').onclick=()=>{
  if(!selected)return toast('先在正文里选中一句话')
  const quote='> '+selected.replaceAll('\n','\n> ')+'\n\n'
  if(quote.length+text.value.length>480)return toast('加上这段引用会超过 480 字，请缩短选文或评论')
  if(!text.value.startsWith(quote))text.value=quote+text.value
  counter();getSelection()?.removeAllRanges()
  text.focus({preventScroll:true});text.setSelectionRange(text.value.length,text.value.length)
  form.scrollIntoView({block:'center'})
 }
 $('#preview').onclick=()=>show(`<h2 id="panelTitle">评论预览</h2><p style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(text.value||'还没有输入评论')}</p>`)
 $('#draft').onclick=()=>{put(cache,text.value);toast(text.value?'草稿已保存在本机':'草稿已清空')}
 form.onsubmit=e=>{
  e.preventDefault()
  if(!text.value.trim())return
  const url=repoURL+'/new?title='+encodeURIComponent(topic)+'&body='+encodeURIComponent(canonical+'\n\n'+text.value.trim())
  window.open(url,'_blank','noopener,noreferrer')
 }
 const external=repoURL+'?q='+encodeURIComponent('is:issue in:title "'+topic+'"')
 function render(r,sub=false){
  const row=document.createElement('div')
  row.className=sub?'reply':'thread'
  const who=document.createElement('strong'),link=document.createElement('a'),date=document.createElement('small')
  date.textContent=r.created_at.slice(0,10)
  link.href=r.html_url;link.target='_blank';link.rel='noopener noreferrer';link.textContent='回复 ↗'
  who.append(r.user?.login||'GitHub',date,link)
  row.append(who,(r.body||'').replace(canonical,'').trim())
  return row
 }
 let seq=0
 async function readComments(force=false){
  const n=++seq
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
  if(n===seq)area.insertAdjacentHTML('beforeend',`<p><a href="${esc(external)}" target="_blank" rel="noopener">在 GitHub 查看完整讨论 ↗</a></p>`)
 }
 $('#refresh').onclick=()=>readComments(true)
 const watch=new IntersectionObserver(([e])=>{if(e.isIntersecting){watch.disconnect();readComments()}},{rootMargin:'400px'})
 watch.observe(form)
}

if($('#savedList'))load().then(ps=>{
 const items=ps.filter(p=>saved().includes(p.path))
 $('#savedList').innerHTML=items.length?thumbs(items):'<a href="/archives/">选一篇文章开始收藏 ↗</a>'
})

// Draw the cover in CSS coordinates so the cursor and the particles share a frame.
const sky=$('.atmosphere')
if(sky&&sky.getContext('2d')){
 const ctx=sky.getContext('2d'),art=Number($('#jacket .cover').dataset.art)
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
  if(!seen||document.hidden||reduced.matches){ctx.clearRect(0,0,w,h);return}
  id=requestAnimationFrame(paint)
 }
 new ResizeObserver(([e])=>{
  const d=Math.min(devicePixelRatio,1.5)
  w=e.contentRect.width;h=e.contentRect.height
  sky.width=w*d;sky.height=h*d;ctx.setTransform(d,0,0,d,0,0)
  sync()
 }).observe(sky)
 new IntersectionObserver(([e])=>{seen=e.isIntersecting;sync()}).observe(sky)
 sky.parentElement.addEventListener('pointermove',e=>{
  x=e.clientX;y=e.clientY-sky.getBoundingClientRect().top
  if(!inside){px=x;py=y;inside=true}
 })
 sky.parentElement.addEventListener('pointerleave',()=>inside=false)
 document.addEventListener('visibilitychange',sync);reduced.addEventListener('change',sync)
}

// Remember a paragraph, not a screen coordinate. Reflow and font size can change.
if(article){
 const slot='resume:'+key,point=pref(slot,null),parts=Array.from(article.children)
 let rememberTimer
 if(point&&parts[point.index]&&point.percent>3&&point.percent<99){
  const jump=document.createElement('button')
  jump.textContent='接着读 · '+point.percent+'%'
  jump.id='resume'
  jump.onclick=()=>{
   const part=parts[point.index],r=part.getBoundingClientRect()
   scrollTo({top:scrollY+r.top+r.height*point.fraction-108})
   motion(part,[{background:'var(--line)'},{background:'transparent'}],2300)
  }
  $('.meta').append(jump)
 }
 function remember(){
  clearTimeout(rememberTimer)
  const rect=article.getBoundingClientRect()
  if(rect.top>0||!parts.length)return
  if(rect.bottom<160)return put(slot,null)
  let index=parts.findIndex(p=>p.getBoundingClientRect().bottom>=110)
  if(index<0)return
  const r=parts[index].getBoundingClientRect()
  put(slot,{index,percent:Math.round((110-rect.top)*100/rect.height),fraction:Math.max(0,(110-r.top)/Math.max(1,r.height))})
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

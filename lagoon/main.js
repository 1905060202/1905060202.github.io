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
const load=()=>catalog??=get('lagoon/index.json').catch(err=>{catalog=null;throw err})
function entries(ps){return ps.map(p=>`<a href="/${esc(p.path)}" class="entry"><time>${esc(p.day)}</time>${esc(p.title)}</a>`).join('')||'<p>这里还没有文章。</p>'}
const saved=()=>pref('saved',[])
function search(){
 show('<h2 id="panelTitle">搜索文章</h2><input type="search" placeholder="标题、标签或正文" aria-label="关键词" autofocus><div id="results"></div>')
 const input=$('input',body),result=$('#results')
 input.focus()
 let items=[]
 function render(){
  const words=input.value.toLowerCase().trim().split(/\s+/).filter(Boolean)
  const matches=items.map(p=>{
   const head=(p.title+' '+p.kind+' '+p.tags.map(t=>t.name).join(' ')).toLowerCase()
   const score=words.map(w=>head.includes(w)?2:p.text.toLowerCase().includes(w)?1:0)
   return [p,score.includes(0)?0:score.reduce((a,b)=>a+b,1)]
  }).filter(([,v])=>v).sort((a,b)=>b[1]-a[1]).map(([p])=>p)
  result.innerHTML=`<small>${words.length?matches.length+' 篇匹配':'最近更新'}</small>`+(matches.length?entries(words.length?matches:matches.slice(0,6)):'没有找到，试试换个关键词。')
 }
 result.textContent='正在读取索引…'
 ;(full??=get('content.json')).then(ps=>{items=ps;render()}).catch(()=>{full=null;result.textContent='索引暂时无法加载，请重新打开搜索。'})
 input.oninput=render
 input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)$('a',result)?.click()}
}
$('#search').onclick=search
document.addEventListener('keydown',e=>{
 if(!panel.open&&(e.key==='/'||((e.metaKey||e.ctrlKey)&&e.key==='k'))){e.preventDefault();search()}
})
if($('#saved'))$('#saved').onclick=async()=>show('<h2 id="panelTitle">我的收藏</h2><small>保存在这台设备的浏览器里</small>'+entries((await load()).filter(p=>saved().includes(p.path))))
if($('#lucky'))$('#lucky').onclick=async()=>{
 const ps=await load()
 location.href='/'+ps[Math.floor(Math.random()*ps.length)].path
}
const feature=$('#feature')
if(feature){
 let scene=0,t=0,playing=!pref('paused',reduced.matches),visible=true,frame,last,points=[]
 const seal=$('#seal'),controls=all('.scenes button'),cv=$('canvas'),ctx=cv.getContext('2d')
 function switchTo(i){
  scene=(i+3)%3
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
 let begin
 feature.addEventListener('pointerdown',e=>{begin=[e.clientX,e.clientY]})
 feature.addEventListener('pointerup',e=>{
  if(!begin)return
  let dx=begin[0]-e.clientX
  if(Math.abs(dx)>50&&Math.abs(e.clientY-begin[1])<Math.abs(dx)*.65)switchTo(scene+Math.sign(dx))
  begin=null
 })
 feature.addEventListener('keydown',e=>{if(['ArrowRight','ArrowLeft'].includes(e.key)){switchTo(scene+(e.key==='ArrowRight'?1:-1));controls[scene].focus()}})
 seal.onclick=()=>{
  motion($('#island'),[{transform:'none'},{transform:'translateY(4%) rotate(3deg)',offset:.15},{transform:'translateY(-9%) rotate(-5deg)',offset:.48},{transform:'translateY(2%) rotate(1deg)',offset:.79},{transform:'none'}],820)
  if(!playing||reduced.matches){switchTo(scene+1);return}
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
 function filter(kind){
  let n=0
  all('#feed .row').forEach(row=>{row.hidden=!(kind==='全部'||row.dataset.kind===kind)||++n>6})
  motion($('#feed'),[{opacity:.38},{opacity:1}],240)
 }
 all('.tabs button').forEach(b=>b.onclick=()=>{all('.tabs button').forEach(k=>k.setAttribute('aria-pressed',k===b));filter(b.textContent)})
 filter('全部')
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
if($('#bars'))load().then(ps=>{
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
 new IntersectionObserver(([e])=>{if(e.isIntersecting)all('i',bars).forEach((el,i)=>motion(el,[{transform:'scaleY(.08)'},{transform:'scaleY(1.06)',offset:.82},{transform:'none'}],500+i*65))}).observe(bars)
 year.onchange=chart
 $('#calendar').onclick=()=>calendar(ps,year.value)
 chart()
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
 function progress(){$('#progress').style.width=100*scrollY/Math.max(1,root.scrollHeight-innerHeight)+'%'}
 window.addEventListener('scroll',progress,{passive:true});progress()
 all('article img').forEach(img=>{
  img.onclick=e=>{e.preventDefault();show('<img alt="文章插图">','lightbox');$('img',body).src=img.src}
  const failed=()=>{if(!img.isConnected)return;const a=document.createElement('a');a.href=img.src;a.textContent='原图未加载 · '+(img.alt||'打开原图');a.target='_blank';a.rel='noreferrer';img.replaceWith(a)}
  img.onerror=failed;if(img.complete&&!img.naturalWidth)failed()
 })
}

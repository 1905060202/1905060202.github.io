import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {load} from 'cheerio'
import {marked} from 'marked'
import sanitize from 'sanitize-html'

process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const read=f=>fs.readFileSync(f,'utf8')
const write=(f,s)=>{fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,s)}
const json=f=>JSON.parse(read(f))
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const base='https://1905060202.github.io'
const site='胡小宁的博客'
const data=json('content.json')
const posts=data.filter(p=>/^202[12]\//.test(p.path))
const byPath=new Map()
for(const p of posts){
  for(const tag of p.tags)if(/^(java|python|hadoop)$/i.test(tag.slug))tag.slug=tag.slug.toLowerCase()
  const $=load(read(p.path+'index.html')),article=$('#article-container')
  if(!article.length)throw Error(p.path)
  article.find('img').each((_,im)=>{
    const src=$(im).attr('src').replace(/^\.\.\/images\//,'/images/')
    $(im).attr({src,loading:'lazy',decoding:'async',referrerpolicy:'no-referrer'})
  })
  article.find('a[target="_blank"]').attr('rel','noopener noreferrer')
  byPath.set(p.path,article.html())
  p.day=p.path.slice(0,10).replaceAll('/','-')
  p.kind=p.categories[0]?.name||'其他'
  p.intro=p.text.replace(/@Author：CQYN/g,'').trim().slice(0,80)
}
const makeLabel=name=>({name,slug:/^(java|python|hadoop)$/i.test(name)?name.toLowerCase():name})
for(const file of fs.readdirSync('_studio/posts').filter(f=>f.endsWith('.md')).sort().reverse()){
  if(!/^\d{4}-\d\d-\d\d-[a-z0-9-]+\.md$/.test(file))throw Error(file)
  const slug=file.slice(11,-3),url='notes/'+slug+'/',day=file.slice(0,10)
  if(byPath.has(url))throw Error('重复路径 '+url)
  const [meta,...lines]=read('_studio/posts/'+file).split('\n')
  const {title,category,tags,intro,note}=JSON.parse(meta)
  const body=sanitize(marked.parse(lines.join('\n')),{
    allowedTags:[...sanitize.defaults.allowedTags,'img'],allowedAttributes:{a:['href','title'],img:['src','alt','title']}})
  const $=load(body,null,false)
  $('h2,h3,h4').each((i,h)=>$(h).attr('id','s'+i))
  const text=$.root().text().trim()
  if(!title||!category||!text||!Array.isArray(tags))throw Error(file)
  byPath.set(url,$.html())
  posts.push({path:url,day,title,kind:category,note,date:day+'T12:00:00+08:00',tags:tags.map(makeLabel),categories:[makeLabel(category)],intro:intro||text.slice(0,70),text,slug})
}
posts.sort((a,b)=>b.day.localeCompare(a.day))
for(const p of posts.filter(x=>x.slug)){
 const $=load(byPath.get(p.path),null,false)
 $('a[href^="/notes/"]').each((_,el)=>{
  if(!byPath.has($(el).attr('href').slice(1)))$(el).replaceWith(esc($(el).text()))
 })
 byPath.set(p.path,$.html())
}
const minutes=p=>Math.max(1,Math.ceil(p.text.length/400))
const ico=n=>`<svg class="ico ${n==="copy"?"copy-icon":n}" aria-hidden="true"><use href="/lagoon/ui.svg#${n}"></use></svg>`
const btn=(id,n,t)=>`<button id="${id}" class="round" aria-label="${t}" title="${t}">${ico(n)}</button>`
const pin=i=>`<i class="pin p${i}" style="background-position:${i%3*50}% ${Math.floor(i/3)*50}%" aria-hidden="true"></i>`
const chart=`<section class="chart"><div class="line"><h2>写作节奏</h2><select id="year" aria-label="选择年份"><option value="">历年</option>${[...new Set(posts.map(p=>p.day.slice(0,4)))].map(y=>`<option>${y}</option>`).join('')}</select></div><div id="numbers"></div><div id="bars"></div><button id="calendar">查看写作日历 ${ico('chevron-right')}</button></section>`
const wall=`<div class="pins">${Array.from({length:9},(_,i)=>`<button data-pin="${i}">${pin(i)}<span></span></button>`).join('')}</div>`

const palettes=['#6963cd','#24448f','#ce746a','#16786f','#b25931','#c44b67','#a44b31','#2279bf','#3459a7','#21698e','#ae5c3d','#493489','#1b6c5a','#bf543d','#3258b6','#50843a']
palettes.push('#207bb0','#295599','#357869','#9f592c','#2d549e','#126d80','#385183','#31586c','#3f4a8e','#b15f32','#926226','#9e444e','#364c97','#297984','#b65465','#225f86')
const jackets=json('_studio/covers.json')
const extras={genes:[0,'基因意识'],beehive:[1,'硅基生命'],clean:[2,'自然之美'],intelligence:[3,'智能时代'],story:[4,'叙事本身'],relationships:[5,'长期关系'],freedom:[6,'欲望自由'],feedback:[7,'正向反馈'],dice:[14,'冒险之旅'],faith:[15,'接纳宽恕'],drama:[14,'韩剧偏见'],words:[8,'语言边界'],lottery:[11,'宇宙彩票'],flame:[10,'火焰'],choices:[6,'选择宿命']}
const rules=[[/大数据|Spark|Kafka|数据分析/,9,'数据分析'],[/设计模式|系统设计|架构/,3,'系统设计'],[/Java|JVM|Spring|SSM|Tomcat/i,10,'Java'],[/机器学习|智能|统计学习|神经网络/,0,'人工智能'],[/MySQL|数据库|Redis/i,9,'数据库'],[/面试|职业|实习|总结/,13,'求职手记'],[/hexo|butterfly|wordpress|博客|Typora/i,15,'博客折腾'],[/心理|展望|理想|思考|社会|闲言/,11,'随想'],[/网络|通信|socket|Linux|操作系统|shell/i,12,'系统网络'],[/算法|数据结构|leetcode|acwing/i,6,'算法笔记'],[/web|vue|javascript|前端/i,7,'前端开发'],[/python|爬虫/i,12,'Python'],[/复习|题库|考研|考试/,8,'考试笔记']]
const years=[...new Set(posts.map(p=>p.day.slice(0,4)))]
const total=posts.reduce((n,p)=>n+p.text.replace(/\s/g,'').length,0)
const count=n=>n.toLocaleString('zh-CN')
const addr=p=>'/'+esc(p.path)
const enc=encodeURIComponent
const gh='https://github.com/1905060202/1905060202.github.io'
const labels=part=>[...new Map(posts.flatMap(p=>p[part]).map(t=>[t.slug,t])).values()].map(t=>({...t,ps:posts.filter(p=>p[part].some(x=>x.slug===t.slug))})).sort((a,b)=>b.ps.length-a.ps.length)
const cats=labels('categories'),tags=labels('tags')
const friends=json('_studio/links.json')
for(const p of posts){
 const [i,label]=extras[p.slug]||jackets[p.title]||rules.find(([re])=>re.test(p.title))?.slice(1)||[8,p.kind.slice(0,4)]
 const shift=p.slug?0:Array.from(p.title).reduce((n,c)=>n+c.codePointAt(0),0)%47-23
 const color=palettes[i].replace(/[0-9a-f]{2}/g,(x,k)=>Math.max(16,Math.min(223,parseInt(x,16)+(k===1?shift:-shift))).toString(16).padStart(2,'0'))
 p.art=[i,label,color]
}
const art=(i)=>`<i class="obj o${i%16} ${i>=16?'tech':''}" style="--ox:${i%4*100/3}%;--oy:${Math.floor(i%16/4)*100/3}%"></i>`
const cover=p=>`<span aria-hidden="true" class="cover" data-art="${p.art[0]}" style="--paint:${p.art[2]}"><b>${esc(p.art[1])}</b>${art(p.art[0])}</span>`
const find=slug=>posts.find(p=>p.slug===slug)||posts[0]
const picks=['genes','beehive','story','intelligence','clean'].map(find)
const must=[...picks,find('words'),find('choices'),...posts.filter(x=>/第一篇博客|最后一门考试|象牙塔里的思考|回首与展望/.test(x.title))]
const cols=['思考','生活','人工智能','项目实战','经验分享','编程随想','数据分析','计算机基础','闲言碎语','脚本语言','编程语言','通信技术','技术']
const menus=[
 ['文库',[['全部文章','/archives/','files'],['分类列表','/categories/','layers'],['标签列表','/tags/','tags']]],
 ['专栏',[['意识与智能','/topics/mind/','sparkles'],['生活随笔','/topics/life/','leaf'],['大学笔记','/topics/campus/','book-open'],['项目实战','/categories/项目实战/','code']]],
 ['友链',[['友链列表','/link/','link'],['留言板','/comments/','message-circle'],['申请友链',gh+'/issues/new?title=友链申请','heart']]],
 ['我的',[['我的收藏','/saved/','bookmark'],['徽章墙','/badges/','award'],['数据统计','/stats/','chart-column'],['关于我','/about/','user']]]
]
const links=items=>items.map(([n,u,i])=>`<a href="${u}">${ico(i)}${n}</a>`).join('')
const navbar=menus.map(([n,items])=>`<div class="menu"><a href="${items[0][1]}">${n}</a><div class="fly">${links(items)}</div></div>`).join('')
const brand=`<img class="face" src="/lagoon/ning.webp" alt="">胡小宁`
const navigation=`<header id="nav"><div class="wrap bar"><div class="brand glass">${btn('drawer','menu','站点导航')}<a href="/">${brand}</a></div><div class="center"><nav class="glass">${navbar}</nav><button class="glass pageName" title="回到顶部"></button></div><div class="glass tools">${btn('lucky','dices','随机文章')}${btn('search','search','搜索文章 (/)')}${btn('console','layout-dashboard','中控台')}<button id="toTop" aria-label="回到顶部"></button></div></div></header>`
const strip=(active='精选')=>`<section class="strip"><div class="rail">${[['精选','/','star'],['重读','/must/','flame'],['收藏','/saved/','bookmark'],['全部文章','/archives/','files'],...cols.filter(n=>cats.some(c=>c.name===n)).map(n=>[n,'/categories/'+n+'/'])].map(([n,url,i])=>`<a class="${active===n?'selected':''}" href="${url}">${i?ico(i):''}${n}</a>`).join('')}</div>${btn('shift','chevrons-right','滚动分类')}<a href="/categories/">更多</a></section>`
const recent=ps=>ps.map(p=>`<a class="mini" href="${addr(p)}"><span>${esc(p.title)}</span><small>${p.day.slice(5).replace('-','/')}</small></a>`).join('')
const heading=(i,text,url)=>`<div class="line"><h3>${ico(i)}${text}</h3>${url?`<a href="${url}">更多 ↗</a>`:''}</div>`
const profile=`<div class="profile reactive"><a class="motto" href="/about/">虽千万人吾往矣</a><button id="portrait" aria-label="小宁的自我介绍"><span><img src="/lagoon/ning.webp" alt="小宁"><i>${ico('headphones')}</i></span><b>我用这个博客记下大学时踩过的坑。<br><br>现在还写游戏、摄影，还有人为什么会有意识。</b></button><div class="line"><a href="/about/"><strong>胡小宁</strong><small>写代码，也写脑子里的事</small></a><a class="round" aria-label="关于我" href="/about/">${ico('user')}</a><a class="round" aria-label="GitHub" href="https://github.com/1905060202">${ico('code')}</a></div></div>`
const cloud=tags.slice(0,12).map(t=>`<a href="/tags/${esc(t.slug)}/"># ${esc(t.name)} <small>${t.ps.length}</small></a>`).join('')
const rss=`<a class="subscribe" href="/feed.xml">${ico('rss')}订阅博客<span class="round">${ico('arrow-right')}</span></a>`
const side=(toc='',post=false)=>`<aside>${profile}<div class="sticky">${toc}${rss}
<section class="box medals">${heading('award','徽章墙','/badges/')}${wall}</section>
<section class="box ranking">${heading('flame','值得重读','/must/')}${recent(must.slice(0,5))}</section>
${post?'':chart}
<section class="box">${heading('tags','标签','/tags/')}<div class="cloud">${cloud}</div></section>
<section class="box">${heading('chart-column','网站统计','/stats/')}<p>文章总数 <b>${posts.length}</b></p><p>归档日期 <b>${new Set(posts.map(p=>p.day)).size} 天</b></p><p>正文字符 <b>${count(total)}</b></p></section></div></aside>`
const footer=`<footer><div class="wrap"><div class="social"><a href="/feed.xml" aria-label="RSS">${ico('rss')}</a><a href="/comments/" aria-label="留言">${ico('message-circle')}</a><a href="/" aria-label="首页"><img src="/lagoon/ning.webp" alt=""></a><a href="/stats/" aria-label="统计">${ico('chart-column')}</a><a href="https://github.com/1905060202" aria-label="GitHub">${ico('code')}</a></div><div class="columns">${menus.map(([n,items])=>`<div><b>${n}</b>${links(items)}</div>`).join('')}<div><b>旧时光</b>${years.map(y=>`<a href="/archives/${y}/">${y} 年</a>`).join('')}</div><div><b>朋友们</b>${friends.map(f=>`<a href="${esc(f.url)}">${esc(f.title)}</a>`).join('')}</div></div></div>
<div class="bottom"><div class="line wrap"><b>© 2021 – ${years[0]} 胡小宁</b><a href="/comments/">留言</a><a href="/feed.xml">订阅</a><button data-theme-switch>切换主题</button><a href="${gh}">源码 ↗</a></div></div></footer>`
const urls=new Set()
function page(url,title,html,type='inner',tone='#4361de',desc='虽千万人吾往矣',canonical=url){
 urls.add(url)
 write(url+'index.html',`<!doctype html><html lang="zh-CN" style="--tone:${tone}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${title?esc(title)+' · ':''}${site}</title><meta name="description" content="${esc(desc)}"><meta name="theme-color" content="${tone}"><link rel="canonical" href="${base}/${esc(canonical)}">
<meta property="og:title" content="${esc(title||site)}"><meta property="og:image" content="${base}/lagoon/ning.webp"><link rel="icon" href="/lagoon/logo.svg"><link rel="alternate" type="application/rss+xml" href="/feed.xml">
<script>try{document.documentElement.dataset.theme=localStorage.theme||'day';document.documentElement.classList.toggle('single',localStorage.single==='true')}catch{}</script>
<link rel="stylesheet" href="/lagoon/style.css?v=23"><script defer src="/lagoon/main.js?v=23"></script></head>
<body class="${type}" data-title="${esc(title||site)}">${navigation}${html}${footer}
<div class="dock">${type==='reading'?btn('outline','list','文章目录')+btn('listen','mic','朗读正文'):''}${btn('theme','moon','切换明暗')}<button id="radio" class="glass" title="播放或暂停小宁电台">${ico('music-2')}<span>小宁电台</span></button></div>
<button id="helper" title="小宁的工具箱" aria-label="小宁的工具箱"><img src="/lagoon/ning.webp" alt=""></button>
<dialog id="panel" aria-labelledby="panelTitle">${btn('close','x','关闭')}<section></section></dialog><output id="toast" role="status"></output></body></html>`)
}
const card=(p,i)=>`<a class="card box reactive" href="${addr(p)}" data-path="${esc(p.path)}">${cover(p)}<div class="caption"><small>${esc(p.kind)}　${!i?'最新　':''}<span class="unread">未读</span></small><h2>${esc(p.title)}</h2><div class="line"><span>${p.tags.slice(0,2).map(t=>'# '+esc(t.name)).join('　')}</span><time>${p.day.replaceAll('-','/')}</time></div></div></a>`
const pager=`<div class="pager"></div>`
const feature=`<section id="feature" data-scene="0" aria-label="精选文章"><div class="sky"></div><div class="water"></div><canvas aria-hidden="true"></canvas><div class="copy">${picks.map((p,i)=>`<a class="slide" href="${addr(p)}" ${i?'hidden':''}><h1>${esc(p.title)}</h1></a>`).join('')}</div><div id="island"><div class="ripples"><i></i><i></i></div><button id="seal" aria-label="逗逗小宁">${['swim','moon','read','ning','swim'].map((n,i)=>`<img draggable="false" src="/lagoon/${n}.webp" alt="" ${i?'hidden':'fetchpriority="high"'}>`).join('')}</button></div>
<div class="featurebar">${ico('star')} 全站推荐 <div class="scenes">${picks.map((p,i)=>`<button aria-label="${esc(p.title)}" aria-pressed="${i===0}"></button>`).join('')}</div><button id="motion" class="round" aria-label="暂停动画">${ico('pause')}${ico('play')}</button>${btn('prev','chevron-left','上一张')}${btn('next','chevron-right','下一张')}</div></section>`
page('','',`<main class="wrap home">${strip()}<div class="layout"><div>${feature}<div id="feed" class="cards">${posts.map(card).join('')}</div>${pager}</div>${side()}</div></main>`,'landing','#087c9d')


const comments=`<section id="comments"><h2>${ico('message-circle')} 评论 <span id="commentCount"></span></h2>
<form id="discuss"><div class="compose"><textarea maxlength="480" placeholder="写下你的想法…" aria-label="评论" required></textarea><div class="line"><button type="button" id="quote">引用选文</button><button type="button" id="preview">预览</button><small id="limit">0 / 480</small></div></div><div class="actions"><button class="action">前往 GitHub 确认发布 ↗</button><button type="button" id="draft">存为本机草稿</button><button type="button" id="refresh">刷新</button></div></form><div id="threads" aria-live="polite"></div></section>`
const breadcrumb=(p)=>`<div class="pills"><a href="${p.categories.length?'/categories/'+esc(p.categories[0].slug)+'/':'/archives/'}">${esc(p.kind)}</a>${p.tags.slice(0,3).map(t=>`<a href="/tags/${esc(t.slug)}/"># ${esc(t.name)}</a>`).join('')}</div>`
function synopsis(p,$){
 if(p.slug)return p.intro
 const heads=$('h1,h2,h3').toArray().map(h=>$(h).text().trim()).filter(t=>t.length>1&&t.length<32&&!/前言|目录|写在前面/.test(t))
 const ps=$('p').toArray().map(h=>$(h).text().trim()).filter(t=>t.length>12&&!/https?:|@Author/.test(t))
 return heads.length>2?'本篇内容包含'+heads.slice(0,6).join('、')+'。':ps[0]?.slice(0,115)||p.intro||($('img').length?'这篇笔记以图片为主，点击图片可放大查看。':'旧站只留下了这篇文章的标题。')
}
for(const [i,p] of posts.entries()){
 const html=byPath.get(p.path),$=load(html,null,false)
 const sections=$('h1[id],h2[id],h3[id]').toArray().filter(h=>$(h).text().trim())
 const toc=`<section class="box toc">${heading('list','文章目录')}<div><a href="#article-container">正文</a>${sections.map(h=>`<a href="#${enc(h.attribs.id)}">${esc($(h).text())}</a>`).join('')}<a href="#further">延伸阅读</a><a href="#comments">评论</a></div></section>`
 const next=posts[i+1]||posts[0],prev=posts[i-1]||posts.at(-1)
 const related=posts.filter(x=>x!==p&&x!==prev&&x!==next).sort((a,b)=>score(b)-score(a)).slice(0,6)
 function score(x){return (p.kind===x.kind?2:0)+x.tags.filter(t=>p.tags.some(u=>u.slug===t.slug)).length*3}
 const summary=synopsis(p,$)
 page(p.path,p.title,`<div class="mast"><div class="fog"></div><canvas class="atmosphere" aria-hidden="true"></canvas><div class="wrap mastin"><div><div class="pills"><a href="/about/">胡小宁</a>${breadcrumb(p)}</div><h1>${esc(p.title)}</h1><div class="pills meta"><a href="/archives/${p.day.slice(0,4)}/">${ico('calendar-days')}${p.day}</a><button data-read>${ico('audio-lines')}朗读</button><span>${ico('clock')}${html.trim()?minutes(p)+' 分钟':'仅标题'}</span><button id="bookmark">${ico('bookmark')}收藏</button><a href="#comments">${ico('message-circle')}评论</a></div></div><button id="jacket" title="放大封面" aria-label="放大封面">${cover(p)}</button></div></div>
<main class="sheet"><div class="wrap layout"><div class="paper box">
<section class="digest"><div class="line"><button id="fold">${ico('bot')} ${p.slug?'文章导读':'内容摘录'} ${ico('chevron-right')}</button><small>小宁伴读</small></div><div class="digestText">${cover(p)}<p>${esc(summary)}</p></div><form id="locate"><input type="search" aria-label="在本文查找" placeholder="输入关键词，跳到相关段落" required><button>查找 ↵</button></form><div id="matches"></div></section>
<section class="player"><i></i>${ico('mic')}<span id="voice">浏览器朗读</span><button id="speed">1×</button><button data-read class="action">${ico('play')}播放</button><button id="stop" hidden>停止</button></section>
${p.note?`<p class="note">${esc(p.note)}</p>`:''}<article id="article-container">${html}</article>
<div class="signature"><a href="/about/">${brand}</a><strong>${esc(p.title)}</strong><small>${p.day} 发布于胡小宁的博客</small>${breadcrumb(p)}<div class="actions">${btn('size','book-open','切换字号')}${btn('copy','copy','复制链接')}${btn('share','share-2','分享文章')}${btn('focus','expand','切换专注阅读')}</div></div>
<div id="further">${[prev,next].map((q,n)=>`<a href="${addr(q)}">${cover(q)}<div><small>${n?'下一篇 →':'← 上一篇'}</small><b>${esc(q.title)}</b></div></a>`).join('')}</div><h2>${ico('book-marked')} 延伸阅读</h2><div class="thumbs">${related.map(q=>`<a href="${addr(q)}">${cover(q)}<b>${esc(q.title)}</b></a>`).join('')}</div>${comments}</div>${side(toc,true)}</div></main>`,'reading',p.art[2],summary)
}
const titleBlock=name=>`<h1 class="big">${esc(name)}</h1>`
function archive(url,name,ps,extra='',canonical=url){
 const main=url==='archives/',head=main?'站内全部文章。':name
 page(url,name,`<main class="wrap">${titleBlock(head)}${strip(main?'全部文章':name)}<div class="layout"><div><div class="box library"><div class="years"><a href="/archives/" class="${main?'active':''}">全部</a>${years.map(y=>`<a href="/archives/${y}/" class="${name===y?'active':''}">${y}</a>`).join('')}<small>${ps.length} 篇</small></div><div id="archive">${ps.map(p=>`<a class="entry" href="${addr(p)}">${cover(p)}<div><strong>${esc(p.title)}</strong><small>${esc(p.kind)}　/　${p.day}</small></div>${ico('chevron-right')}</a>`).join('')}</div></div>${pager}</div>${side()}</div></main>`,'inner',ps[0]?.art[2],undefined,canonical)
}
archive('archives/','文章归档',posts)
archive('must/','重读',must)
archive('topics/mind/','意识与智能',posts.filter(p=>/意识|感知|智能|生命|神经网络|学习方法/.test(p.title)))
archive('topics/life/','生活随笔',posts.filter(p=>['闲言碎语','生活','思考'].includes(p.kind)))
archive('topics/campus/','大学笔记',posts.filter(p=>!p.slug))
for(const [part,groups,name] of [['tags',tags,'标签'],['categories',cats,'分类']]){
 const isTag=part==='tags'
 const content=groups.map(t=>{
  if(/[/\\?#]|^\.+$/.test(t.slug)||!t.slug)throw Error(t.slug)
  const url=part+'/'+t.slug+'/'
  archive(url,t.name,t.ps)
  return `<section class="box cluster reactive"><a href="/${esc(url)}">${ico(isTag?'tags':'layers')}<b>${esc(t.name)}</b>${t.ps.length}</a><div>${recent(t.ps.slice(0,isTag?3:10))}</div></section>`
 }).join('')
 page(part+'/',name,`<main class="wrap">${titleBlock('按'+groups.length+'个'+name+'浏览文章。')}<div class="actions sub"><a href="/tags/">${ico('tags')} ${tags.length}</a><a href="/archives/">${ico('files')} ${posts.length}</a><a href="/categories/">${ico('layers')} ${cats.length}</a></div><div class="clusters ${part}">${content}</div></main>`)
}
page('about/','关于我',`<main class="wrap">${titleBlock('我和这个博客的故事。')}<div class="bento">
<div class="box intro reactive"><p>你好，很高兴你来了</p><h2>我是胡小宁</h2><p>大学时用 Hexo 搭了这个站。现在，它又更新了。</p><img src="/lagoon/ning.webp" alt="小宁"></div>
<div class="box reactive"><small>最近在想</small><h2>如果机器有感受<br>它能尝到<em id="rotate">酸味吗？</em></h2><a href="/topics/mind/">去读意识系列 ↗</a></div>
<div class="box skills reactive"><small>大学时期</small><h2>折腾过的技术</h2><div class="tape">${[0,1].map(n=>`<div>${[0,1].map(()=>[7,9,12,10,8,3,0].map((i,j)=>`<a href="/topics/campus/" style="background:${palettes[i]}">${art(i)}${['Web','SQL','Linux','Java','算法','数据','AI'][j]}</a>`).join('')).join('')}</div>`).join('')}</div></div>
<div class="box life reactive"><small>时间线</small><h2>博客里的几年</h2>${[...years].reverse().map(y=>`<a href="/archives/${y}/"><b>${y}</b>${y==='2021'?'Notepad++ 里敲下第一篇博客':y==='2022'?'实习、面试和大学的最后一门考试':'重拾写作'}<i></i></a>`).join('')}</div>
<a class="box hobby reactive" href="${addr(find('story'))}"><small>相机、手柄和沙发</small><h2>我喜欢的其实是叙事本身</h2>${art(4)}</a>
<a class="box hobby space reactive" href="${addr(find('beehive'))}"><small>思考</small><h2>硅基生命会有什么感觉？</h2><img src="/lagoon/moon.webp" alt=""></a>
<a class="box reactive" href="/stats/"><small>网站统计</small><h2>${posts.length} 篇文章 ↗</h2>${count(total)} 个正文字符</a><a class="box reactive" href="/badges/"><small>我的收藏柜</small><h2>徽章墙 ↗</h2><div class="tiny">${pin(0)}${pin(1)}${pin(2)}</div></a></div></main>`,'inner','#0b83a3')
page('link/','友链',`<main class="wrap">${titleBlock('天涯若比邻。')}<div class="actions sub"><a href="${gh}/issues/new?title=友链申请">申请友链 ↗</a><button id="visit">${ico('dices')}随机访问</button><input type="search" placeholder="搜索友链" aria-label="搜索友链" id="friend"></div><h2>大学时收藏的博客</h2><div class="friends">${friends.map((f,i)=>`<a href="${esc(f.url)}" class="box reactive" target="_blank" rel="noopener">${cover({art:[[15,11,8,7][i],'',palettes[[15,11,8,7][i]]]})}<div><b>${esc(f.title)}</b><small>${esc(f.desc)}</small></div></a>`).join('')}</div><p id="noFriend" hidden>没有匹配的友链</p></main>`)
page('saved/','我的收藏',`<main class="wrap">${titleBlock('我的收藏。')}<p>只保存在这台设备的浏览器里。</p><div id="savedList" class="thumbs"></div></main>`)
page('comments/','留言板',`<main class="wrap">${titleBlock('给胡小宁留言。')}<div class="layout"><div class="box paper">${comments}</div>${side()}</div></main>`)
const recap=`<section class="recap box"><h2>如果每天读一篇</h2><p id="finish"></p><a id="pick" href="/archives/">抽一篇开始 →</a></section>`
page('badges/','徽章墙',`<main class="wrap">${titleBlock('每一枚徽章都有出处。')}<div class="layout"><div><div class="awards box">${wall}</div>${recap}</div><aside>${profile}${chart}</aside></div></main>`,'inner','#af562b')
page('stats/','数据统计',`<main class="wrap">${titleBlock('博客里的写作记录。')}<div class="numbers">${[['files','文章总数',posts.length],['pencil','正文字符',count(total)],['layers','分类',cats.length],['tags','标签',tags.length],['calendar-days','归档日期',new Set(posts.map(p=>p.day)).size+' 天'],['book-open','最长一篇',count(Math.max(...posts.map(p=>p.text.length)))+' 字符']].map(([i,t,v])=>`<div class="box reactive"><small>${ico(i)}${t}</small><strong>${v}</strong></div>`).join('')}</div><section class="box months">${heading('chart-column','每月收录')}<div class="years">${years.map(y=>`<button>${y}</button>`).join('')}</div><div id="plot"></div></section><div class="statrow">${chart}<div class="box dist"><h2>分类分布</h2>${cats.map(c=>`<a href="/categories/${esc(c.slug)}/">${esc(c.name)}<i style="width:${c.ps.length/cats[0].ps.length*55}%"></i>${c.ps.length}</a>`).join('')}</div></div>${recap}</main>`)
write('feed.xml',`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${site}</title><link>${base}/</link><description>胡小宁的文章</description>${posts.slice(0,25).map(p=>`<item><title>${esc(p.title)}</title><link>${base}/${esc(encodeURI(p.path))}</link><guid>${base}/${esc(encodeURI(p.path))}</guid><pubDate>${new Date(p.date).toUTCString()}</pubDate><description>${esc(p.intro)}</description></item>`).join('')}</channel></rss>`)

for(const n of [4,7]){
 for(const date of new Set(posts.map(p=>p.day.slice(0,n))))archive('archives/'+date.replace('-','/')+'/',date,posts.filter(p=>p.day.startsWith(date)))
}
// Retain all Hexo pagination URLs and their corresponding subsets.
const legacy=posts.filter(p=>!p.slug)
for(const parent of ['page','archives','categories','tags']){
 for(const file of fs.readdirSync(parent,{recursive:true})){
  const url=(parent+'/'+file).replace(/index.html$/,'')
  if(!file.endsWith('index.html')||urls.has(url))continue
  if(!url.includes('page/')){
    if(read(url+'index.html').includes('id="archive"'))fs.rmSync(url+'index.html')
    continue
  }
  const [scope,key]=url.split('/'),num=Number(url.match(/page\/(\d+)/)?.[1]||1)
  let subset=legacy
  if(scope==='archives'&&/^\d/.test(key))subset=legacy.filter(p=>p.day.startsWith(key))
  if(scope==='categories'||scope==='tags')subset=legacy.filter(p=>p[scope].some(t=>t.slug===key))
  archive(url,'旧站归档 · 第 '+num+' 页',subset.slice((num-1)*10,num*10),'','archives/')
 }
}
for(const p of data.filter(p=>p.slug&&!byPath.has(p.path))){
 if(/^notes\/[a-z0-9-]+\/$/.test(p.path))fs.rmSync(p.path+'index.html',{force:true})
}
write('content.json',JSON.stringify(posts))
write('lagoon/index.json',JSON.stringify(posts.map(({path,day,date,title,kind,slug,art,tags})=>({path,day,date,title,kind,slug,art,tags:tags.map(t=>t.name)}))))
write('sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${[...urls].map(u=>`<url><loc>${base}/${esc(encodeURI(u))}</loc></url>`).join('')}</urlset>`)
write('search.xml',`<?xml version="1.0" encoding="utf-8"?><search>${posts.map(p=>`<entry><title>${esc(p.title)}</title><url>/${esc(p.path)}</url><content>${esc(p.text)}</content></entry>`).join('')}</search>`)
console.log(posts.length+' articles, '+urls.size+' pages')

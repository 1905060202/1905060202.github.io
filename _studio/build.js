import fs from 'node:fs'
import {mapPage,islandStop} from './island.js'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {load} from 'cheerio'
import {record,rich} from './record.js'

process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const read=f=>fs.readFileSync(f,'utf8')
const write=(f,s)=>{fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,s)}
const json=f=>JSON.parse(read(f))
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const base='https://1905060202.github.io'
const site='胡小宁的博客'
const data=json('content.json')
const diagramLinks=html=>html.match(/lagoon\/records\/(?:flow|svg)-[a-f0-9]{12}\.svg/g)||[]
const retired=new Set()
for(const {slug,hasEssay} of data.filter(p=>p.slug&&/^[a-z0-9-]+$/.test(p.slug))){
 for(const folder of hasEssay?['notes','essays']:['notes']){
  const file=folder+'/'+slug+'/index.html'
  if(fs.existsSync(file))for(const link of diagramLinks(read(file)))retired.add(link)
 }
}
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
  const body=rich(lines.join('\n'))
  const $=load(body,null,false)
  $('h2,h3,h4').each((i,h)=>$(h).attr('id','s'+i))
  const text=$.root().text().trim()
  if(!title||!category||(!text&&!fs.existsSync('lagoon/records/'+slug+'.json'))||!Array.isArray(tags))throw Error(file)
  byPath.set(url,$.html())
  posts.push({path:url,day,title,kind:category,note,date:day+'T12:00:00+08:00',tags:tags.map(makeLabel),categories:[makeLabel(category)],intro:intro||text.slice(0,70),text,slug})
}
const scenes={
 genes:['#175364','小宁在湖边仰望发光的双螺旋','从一次本能反应，聊到机器会不会有感觉。'],
 beehive:['#875122','夜里的蜂巢城和一只发光的蜜蜂','蜜蜂能理解人类为它造的蜂箱吗？'],
 story:['#99412b','小宁开着红色敞篷车穿过日落时分的海岸','相机、游戏机和客厅里的那张沙发。'],
 intelligence:['#225d52','夜航观测站里，小宁正在和机器人聊天','工厂有了电，传动轴为什么还在转？'],
 clean:['#88494a','小宁在晨雾里看湖水中的倒影','镜子凑近一点，还是有一块淡淡的青。'],
 words:['#0b6476','海边的咖啡桌上，小宁正在拍一瓶沾着水珠的可乐'],
 relationships:['#296650','一阵雨落在湖面，两只小海豹挤在一把红伞下'],
 flame:['#315371','雪后的长椅上，小宁和朋友坐在同一盏灯旁'],
 lottery:['#204e80','戴上太空头盔的小宁在礁石上仰望流星'],
 feedback:['#96501d','深夜的工作台，小宁正装配一个机器人'],
 drama:['#844326','夜里的沙发，小宁捧着爆米花看剧'],
 freedom:['#136b68','小宁躺在一叶木舟上，听着海风'],
 dice:['#893d38','小宁、桌上的骰子和一只小龙'],
 faith:['#525f49','雨后的站台，小宁捧着花，远处的列车离开了'],
 choices:['#4e6240','傍晚的山路在小宁脚下分岔']
}
const sceneImage=(slug,mini=false)=>`/lagoon/paper/${slug}${mini?'-mini':''}.webp`
const essays=new Map()
for(const p of posts.filter(p=>p.slug&&fs.existsSync('lagoon/records/'+p.slug+'.json'))){
 const log=record(p.slug)
 if(p.text){
  const essay={...p,path:'essays/'+p.slug+'/',title:p.title+' · 随笔',essay:true}
  essays.set(p.slug,essay)
  byPath.set(essay.path,byPath.get(p.path))
  p.hasEssay=true
  p.essayText=essay.text
  p.essayIntro=essay.intro
 }
 byPath.set(p.path,log.html)
 p.context=log.count
 p.turns=log.headings
 p.sections=log.sections
 p.text=log.text
 p.note=p.hasEssay?'':p.note
 if(p.slug==='genes'||p.slug==='clean')p.intro=p.slug==='genes'?'从“进化心理学讲了啥”聊起。第五轮谈意识，第七轮谈蜜蜂和硅基生命，最后一轮回到人工智能的技术演化。':'我想把一个人从出生到衰老的过程画出来。聊到第六轮，我们开始写代码。'
 else if(!p.intro)p.intro=p.turns[0]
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
const pin=i=>`<i class="pin" style="background-image:url('/lagoon/paper/badge-${i}.webp')" aria-hidden="true"></i>`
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
 if(scenes[p.slug])p.scene=true
}
const art=i=>`<i class="obj" aria-hidden="true" style="background-image:url('/lagoon/paper/ink-${i}.webp')"></i>`
const inks=['#295e64','#86522e','#955149','#1d6054','#4d6552','#965039','#315975','#295d59']
const ink=p=>inks[p.art[0]%inks.length]
const cover=p=>`<span aria-hidden="true" class="cover" data-art="${p.art[0]}" style="--paint:${ink(p)}"><b>${esc(p.art[1])}</b>${art(p.art[0])}</span>`
const miniCover=p=>p.scene?`<span class="cover photoThumb" data-photo="${p.slug}"><img src="${sceneImage(p.slug,true)}" loading="lazy" alt=""></span>`:cover(p)
const find=slug=>posts.find(p=>p.slug===slug)||posts[0]
const picks=['genes','beehive','story','intelligence','clean'].map(find)
const must=[...picks,find('words'),find('choices'),...posts.filter(x=>/第一篇博客|最后一门考试|象牙塔里的思考|回首与展望/.test(x.title))]
const cols=['思考','生活','人工智能','项目实战','经验分享','编程随想','数据分析','计算机基础','闲言碎语','脚本语言','编程语言','通信技术','技术']
const menus=[
 ['文库',[['全部文章','/archives/','files'],['小宁岛','/island/','compass'],['分类列表','/categories/','layers'],['标签列表','/tags/','tags']]],
 ['专栏',[['上下文记录','/contexts/','message-circle'],['意识与智能','/topics/mind/','sparkles'],['生活随笔','/topics/life/','leaf'],['大学笔记','/topics/campus/','book-open'],['项目实战','/categories/项目实战/','code']]],
 ['友链',[['友链列表','/link/','link'],['留言板','/comments/','message-circle'],['申请友链',gh+'/issues/new?title=友链申请','heart']]],
 ['我的',[['我的收藏','/saved/','bookmark'],['徽章墙','/badges/','award'],['数据统计','/stats/','chart-column'],['关于我','/about/','user']]]
]
const links=items=>items.map(([n,u,i])=>`<a href="${u}">${ico(i)}${n}</a>`).join('')
const navbar=menus.map(([n,items])=>`<div class="menu"><a href="${items[0][1]}">${n}</a><div class="fly">${links(items)}</div></div>`).join('')
const brand=`<img class="face" src="/lagoon/paper/ning.webp" alt="">胡小宁`
const navigation=`<header id="nav"><div class="wrap bar"><div class="brand glass">${btn('drawer','menu','站点导航')}<button class="compactTool" aria-label="小宁的工具箱"><img src="/lagoon/paper/ning.webp" alt=""></button><a href="/">${brand}</a></div><div class="center"><nav class="glass">${navbar}</nav><button class="glass pageName" title="回到顶部"></button></div><div class="glass tools">${btn('lucky','dices','随机文章')}${btn('search','search','搜索文章 (/)')}${btn('console','layout-dashboard','中控台')}<button id="toTop" aria-label="回到顶部"></button></div></div></header>`
// The reading shortcuts stay on one line. All categories are available at any width.
const shortcuts=[['精选','/'],['全部文章','/archives/'],['上下文记录','/contexts/'],['小宁岛','/island/'],['重读','/must/'],['收藏','/saved/']]
function strip(active='精选',category=''){
 const link=([n,url],i)=>`<a class="jump${i}${active===n?' selected':''}" href="${url}"${active===n?' aria-current="page"':''}>${n}</a>`
 const names=[...cats].sort((a,b)=>cols.indexOf(a.name)-cols.indexOf(b.name))
 const items=names.map(c=>`<a href="/categories/${esc(c.slug)}/"${category===c.slug?' aria-current="page"':''}>${esc(c.name)}<small>${c.ps.length}</small></a>`).join('')
 return `<section class="strip" aria-label="文章导航"><div class="rail">${shortcuts.map(link).join('')}</div>
 <details id="browseMenu"><summary>${ico('layers')}<span>${category?'切换分类':'全部分类'}</span><small>${cats.length}</small>${ico('chevron-right')}</summary>
 <div class="browsePanel"><div class="shortcuts">${shortcuts.map(link).join('')}</div><div class="line"><strong>分类</strong><a href="/categories/">分类目录 ${ico('arrow-right')}</a></div><div class="categoriesGrid">${items}</div></div></details></section>`
}
const recent=ps=>ps.map(p=>`<a class="mini" href="${addr(p)}"><span>${esc(p.title)}</span><small>${p.day.slice(5).replace('-','/')}</small></a>`).join('')
const heading=(i,text,url)=>`<div class="line"><h3>${ico(i)}${text}</h3>${url?`<a href="${url}">更多 ↗</a>`:''}</div>`
const profile=`<div class="profile reactive"><a class="motto" href="/about/">虽千万人吾往矣</a><button id="portrait" aria-pressed="false" aria-label="小宁的自我介绍"><span><img src="/lagoon/paper/read.webp" alt="小宁"><i>${ico('headphones')}</i></span><b>喜欢 GTA 6、摄影和美剧。<br><br>平时爱跟 AI 聊天，也和它一起工作。</b></button><div class="line"><a href="/about/"><strong>胡小宁</strong><small>写代码，也写脑子里的事</small></a><a class="round" aria-label="关于我" href="/about/">${ico('user')}</a><a class="round" aria-label="GitHub" href="https://github.com/1905060202">${ico('code')}</a></div></div>`
const cloud=tags.slice(0,12).map(t=>`<a href="/tags/${esc(t.slug)}/"># ${esc(t.name)} <small>${t.ps.length}</small></a>`).join('')
const rss=`<a class="subscribe" href="/feed.xml">${ico('rss')}订阅博客<span class="round">${ico('arrow-right')}</span></a>`
const side=(toc='',post=false)=>`<aside>${post?'':profile}<div class="sticky">${toc}${post?profile:''}${rss}
<section class="box medals">${heading('award','徽章墙','/badges/')}${wall}</section>
<section class="box ranking">${heading('flame','值得重读','/must/')}${recent(must.slice(0,5))}</section>
${post?'':chart}
<section class="box">${heading('tags','标签','/tags/')}<div class="cloud">${cloud}</div></section>
<section class="box">${heading('chart-column','网站统计','/stats/')}<p>文章总数 <b>${posts.length}</b></p><p>归档日期 <b>${new Set(posts.map(p=>p.day)).size} 天</b></p><p>正文字符 <b>${count(total)}</b></p></section></div></aside>`
const footer=`<footer><div class="wrap"><div class="social"><a href="/feed.xml" aria-label="RSS">${ico('rss')}</a><a href="/comments/" aria-label="留言">${ico('message-circle')}</a><a href="/" aria-label="首页"><img src="/lagoon/paper/ning.webp" alt=""></a><a href="/stats/" aria-label="统计">${ico('chart-column')}</a><a href="https://github.com/1905060202" aria-label="GitHub">${ico('code')}</a></div><div class="columns">${menus.map(([n,items])=>`<div><b>${n}</b>${links(items)}</div>`).join('')}<div><b>旧时光</b>${years.map(y=>`<a href="/archives/${y}/">${y} 年</a>`).join('')}</div><div><b>朋友们</b>${friends.map(f=>`<a href="${esc(f.url)}">${esc(f.title)}</a>`).join('')}</div></div></div>
<div class="bottom"><div class="line wrap"><b>© 2021 – ${years[0]} 胡小宁</b><a href="/comments/">留言</a><a href="/feed.xml">订阅</a><button data-theme-switch>切换主题</button><a href="${gh}">源码 ↗</a></div></div></footer>`
const urls=new Set()
function page(url,title,html,type='inner',tone='#16635c',desc='虽千万人吾往矣',canonical=url){
 const missing=url==='404.html'
 if(!missing)urls.add(url)
 write(missing?url:url+'index.html',`<!doctype html><html lang="zh-CN" style="--tone:${tone}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
${missing?'<meta name="robots" content="noindex">':''}<title>${title?esc(title)+' · ':''}${site}</title><meta name="description" content="${esc(desc)}"><meta name="theme-color" content="${tone}"><link rel="canonical" href="${base}/${esc(canonical)}">
<meta property="og:title" content="${esc(title||site)}"><meta property="og:image" content="${base}${url==='island/'?sceneImage('isle'):scenes[url.split('/')[1]]?sceneImage(url.split('/')[1]):'/lagoon/paper/ning.webp'}"><link rel="icon" href="/lagoon/paper/icon.png"><link rel="alternate" type="application/rss+xml" href="/feed.xml">
<script>try{const r=document.documentElement;r.dataset.theme=localStorage.theme||'day';for(const k of ['single','roomy','paused'])if(localStorage[k]==='true')r.classList.add(k==='paused'?'motionOff':k);const sz=['','20px','22px','15px'][Number(localStorage.size)];if(sz)r.style.setProperty('--size',sz)}catch{}</script>
${type.includes("reading")?'<link rel="stylesheet" href="/lagoon/records/math.css">':''}<link rel="stylesheet" href="/lagoon/style.css?v=31"><link rel="stylesheet" href="/lagoon/paper.css?v=31"><script defer src="/lagoon/main.js?v=31"></script></head>
<body class="${type}" data-title="${esc(title||site)}">${navigation}${html}${footer}${url==='island/'?'<script defer src="/lagoon/island.js?v=31"></script>':''}
<div class="dock">${type.includes('reading')?btn('outline','list','文章目录')+btn('listen','mic','朗读正文')+btn('preferences','settings','阅读设置'):''}<button id="theme" class="round" aria-label="切换明暗" title="切换明暗">${ico('moon')}${ico('sun')}</button><button id="radio" class="glass" title="播放或暂停小宁电台">${ico('music-2')}<span>小宁电台</span></button></div>
<button id="helper" title="小宁的工具箱" aria-label="小宁的工具箱"><img src="/lagoon/paper/ning.webp" alt=""></button>
<dialog id="panel" aria-labelledby="panelTitle">${btn('close','x','关闭')}<section></section></dialog><output id="toast" role="status"></output></body></html>`)
}
function card(p,i){
 const type=p.context?'上下文记录 · '+p.context+' 轮':esc(p.kind)
 const sample=p.slug?`<p>${esc(p.intro||scenes[p.slug]?.[2])}</p>`:''
 return `<a class="card reactive" href="${addr(p)}" data-path="${esc(p.path)}">${miniCover(p)}
 <div class="caption"><small>${type}<span class="unread">未读</span></small><h2>${esc(p.title)}</h2>${sample}
 <div class="line"><span>${p.tags.slice(0,2).map(t=>'# '+esc(t.name)).join('　')}</span><time datetime="${p.day}">${p.day.replaceAll('-','/')}</time></div></div></a>`
}
const pager=`<div class="pager"></div>`
const feature=`<section id="feature" data-scene="0" aria-label="精选文章" aria-roledescription="轮播">
 <picture class="sky"><source media="(max-width:680px)" srcset="/lagoon/paper/coast-mini.webp"><img alt="" fetchpriority="high" src="/lagoon/paper/coast.webp"></picture>
 ${picks.slice(1).map((p,i)=>`<img alt="" class="backdrop" fetchpriority="low" data-stage="${i+1}" src="${sceneImage(p.slug,true)}" srcset="${sceneImage(p.slug,true)} 940w, ${sceneImage(p.slug)} 2172w" sizes="(max-width:680px) 88vw, (max-width:1370px) 92vw, 1260px">`).join('')}
 <canvas aria-hidden="true"></canvas>
 <div class="copy">${picks.map((p,i)=>`<a class="slide" data-tone="${i?scenes[p.slug][0]:'#16635c'}" href="${addr(p)}" ${i?'hidden':''}><div>
 <small>${ico(p.context?'message-circle':'book-open')}${p.context?'上下文记录 · '+p.context+' 轮':esc(p.kind)}</small>
 <h1>${esc(p.title)}</h1><p>${esc(scenes[p.slug]?.[2]||p.intro)}</p>
 <span class="readNow">${p.context?'进入对话':'阅读全文'} ${ico('arrow-right')}</span></div></a>`).join('')}</div>
 <div id="island"><div class="ripples"><i></i><i></i></div><button id="seal" aria-label="逗逗小宁"><img draggable="false" src="/lagoon/paper/swim.webp" alt="" fetchpriority="high"></button></div>
 <a class="landfall" href="/island/">${ico('compass')}小宁岛</a>
 <div class="featurebar">${btn('prev','chevron-left','上一张')}<div class="scenes">${picks.map((p,i)=>`<button aria-label="${esc(p.title)}" title="${esc(p.title)}" aria-pressed="${i===0}"><i></i></button>`).join('')}</div>${btn('next','chevron-right','下一张')}
 <button id="motion" class="round" aria-label="暂停动画">${ico('pause')}${ico('play')}</button></div>
</section>`

page('','',`<main class="wrap home">${feature}<div class="layout"><div>${strip()}<div id="feed" class="cards">${posts.map(card).join('')}</div>${pager}</div>${side()}</div></main>`,'landing','#16635c')


const comments=`<section id="comments"><div class="line conversationHead"><h2>${ico('message-circle')} 评论 <span id="commentCount"></span></h2><button type="button" id="refresh" aria-label="刷新讨论">刷新</button></div>
<form id="discuss"><div class="compose"><textarea maxlength="480" placeholder="写下你的想法…" aria-label="评论" aria-describedby="saveNote" required></textarea>
<div class="line writeTools"><button type="button" id="quote">引用选文</button><button class="makeBold" type="button" aria-label="粗体" title="粗体"><b>B</b></button><button class="makeCode" type="button" aria-label="行内代码" title="行内代码">${ico('code')}</button><button type="button" id="preview">预览</button><small id="limit">0 / 480</small></div></div>
<div class="line sendBar"><div><button type="button" id="draft">保存草稿</button><small role="status" id="saveNote">输入时自动保存在本机</small></div><button class="action">前往 GitHub 确认发布 ↗</button></div>
</form><div id="threads" aria-live="polite"></div></section>`
const breadcrumb=(p)=>`<div class="pills"><a href="${p.categories.length?'/categories/'+esc(p.categories[0].slug)+'/':'/archives/'}">${esc(p.kind)}</a>${p.tags.slice(0,3).map(t=>`<a href="/tags/${esc(t.slug)}/"># ${esc(t.name)}</a>`).join('')}</div>`
function synopsis(p,$){
 if(p.slug)return p.intro
 const heads=$('h1,h2,h3').toArray().map(h=>$(h).text().trim()).filter(t=>t.length>1&&t.length<32&&!/前言|目录|写在前面/.test(t))
 const ps=$('p').toArray().map(h=>$(h).text().trim()).filter(t=>t.length>12&&!/https?:|@Author/.test(t))
 return heads.length>2?'本篇内容包含'+heads.slice(0,6).join('、')+'。':ps[0]?.slice(0,115)||p.intro||($('img').length?'这篇笔记以图片为主，点击图片可放大查看。':'旧站只留下了这篇文章的标题。')
}
for(const p of [...posts,...essays.values()]){
 const i=posts.findIndex(x=>p.essay?x.slug===p.slug:p===x)
 if(p.essay)p.art=posts[i].art
 const html=byPath.get(p.path),$=load(html,null,false)
 const sections=$('h1[id],h2[id],h3[id]').toArray().filter(h=>$(h).text().trim())
 const turns=$('.turn').toArray()
 const access=p.context?`<section class="bridge"><div class="line"><strong>上下文记录 · ${p.context} 轮</strong>${p.hasEssay?`<a href="/essays/${p.slug}/">读随笔 ↗</a>`:''}</div><p>提问和回答按原顺序保留。${p.slug==='genes'||p.slug==='clean'?'配图根据原检索词重绘，书封为示意图。':''}${p.slug==='genes'?'17 处引用按原文补上了相关研究链接。':''}</p><div class="jumpList">${turns.map(t=>`<a href="#${t.attribs.id}">${esc($(t).text())}</a>`).join('')}</div></section>`:p.essay?`<a class="bridge line" href="/notes/${p.slug}/">上下文记录 · 阅读完整对话 ↗</a>`:p.slug==='beehive'&&posts.some(x=>x.slug==='genes'&&x.context>=7)?`<a class="bridge line" href="/notes/genes/#turn-7">上下文记录 · 从第七轮“硅基生命”读起 ↗</a>`:''
 const toc=`<section class="box toc">${heading('list','文章目录')}<div><a href="#article-container">正文</a>${(p.context?turns:sections).map(h=>`<a href="#${enc(h.attribs.id)}">${esc($(h).text())}</a>`).join('')}<a href="#further">延伸阅读</a><a href="#comments">评论</a></div></section>`
 const next=posts[i+1]||posts[0],prev=posts[i-1]||posts.at(-1)
 const related=posts.filter(x=>x!==p&&x!==prev&&x!==next).sort((a,b)=>score(b)-score(a)).slice(0,6)
 function score(x){return (p.kind===x.kind?2:0)+x.tags.filter(t=>p.tags.some(u=>u.slug===t.slug)).length*3}
 const summary=synopsis(p,$)
 const scene=scenes[p.slug]
 const picture=scene?`<img class="panorama" fetchpriority="high" src="${sceneImage(p.slug)}" alt="${scene[1]}">`:''
 const jacket=scene?`<button id="jacket" title="查看完整插画" aria-label="查看完整插画">${ico('expand')}</button>`:`<button id="jacket" title="放大封面" aria-label="放大封面">${cover(p)}</button>`
 page(p.path,p.title,`<div class="mast${scene?' scenic':''}" data-art="${p.art[0]}" data-scene-id="${scene?p.slug:''}">${picture}<canvas class="atmosphere" aria-hidden="true"></canvas><div class="wrap mastin"><div class="mastTitle"><div class="pills"><a href="/about/">胡小宁</a>${breadcrumb(p)}</div><h1>${esc(p.title)}</h1><div class="pills meta"><div class="byline"><a href="/archives/${p.day.slice(0,4)}/">${ico('calendar-days')}<time datetime="${p.day}">${p.day}</time></a><span>${ico('clock')}${html.trim()?minutes(p)+' 分钟':'仅标题'}</span></div><div class="readTools"><button data-read>${ico('audio-lines')}朗读</button><button id="bookmark">${ico('bookmark')}收藏</button><a href="#comments">${ico('message-circle')}评论</a></div></div></div>${jacket}</div></div>
<main class="sheet"><div class="wrap layout"><div class="paper box">
<div class="preface"><section class="digest"><div class="line"><button id="fold" aria-expanded="true" aria-controls="digestText locate matches">${ico('book-open')} ${p.slug?'文章导读':'内容摘录'} ${ico('chevron-right')}</button><small>${p.context?'<a href="/contexts/">上下文记录 ↗</a>':'小宁伴读'}</small></div><div class="digestText" id="digestText"><p>${esc(summary)}</p></div><form id="locate"><input type="search" aria-label="在本文查找" placeholder="在本文查找" required><button>查找 ↵</button></form><div id="matches"></div></section>
<section class="player" aria-label="朗读控制"><i></i>${ico('mic')}<span id="voice">浏览器朗读</span><button id="speed" aria-label="切换朗读速度">1×</button><button data-read class="action">${ico('play')}播放</button><button id="stop" hidden>停止</button></section></div>
${access}${p.note?`<p class="note">${esc(p.note)}</p>`:''}<article id="article-container">${html}</article>
<div class="signature"><a href="/about/">${brand}</a><strong>${esc(p.title)}</strong><small>${p.day} 发布于胡小宁的博客</small>${breadcrumb(p)}<div class="actions">${btn('size','book-open','阅读设置')}${btn('copy','copy','复制链接')}${btn('share','share-2','分享文章')}${btn('focus','expand','切换专注阅读')}<button id="savePicture">存明信片</button><a class="toIsland" href="/island/#${islandStop(p)}">${ico('compass')}小宁岛</a></div></div>
<div id="further">${[prev,next].map((q,n)=>`<a href="${addr(q)}">${miniCover(q)}<div><small>${n?'下一篇 →':'← 上一篇'}</small><b>${esc(q.title)}</b></div></a>`).join('')}</div><h2>${ico('book-marked')} 延伸阅读</h2><div class="thumbs">${related.map(q=>`<a href="${addr(q)}">${miniCover(q)}<b>${esc(q.title)}</b></a>`).join('')}</div>${comments}</div>${side(toc,true)}</div></main>`,p.context?'reading transcript':'reading',scene?.[0]||ink(p),summary)
}
mapPage({page,ico,btn,posts,esc})
const chapterBanner=(name,scene,place)=>`<section class="topicSign reactive"><img src="${sceneImage(scene)}" alt="" fetchpriority="high"><div><a href="/island/#${place}">${ico('compass')} 小宁岛 ↗</a><h1>${esc(name)}</h1></div></section>`
const titleBlock=name=>`<h1 class="big">${esc(name)}</h1>`
function archive(url,name,ps,extra='',canonical=url){
 const [group,key]=url.split('/')
 const legacy=url.includes('page/')
 const global=group==='archives'&&!legacy
 const currentYear=global?(name.match(/^\d{4}/)?.[0]||''):''
 const hero=({'topics/campus/':['campus','clock'],'topics/mind/':['intelligence','sky'],'topics/life/':['story','cafe']})[url]
 const scope=legacy?'旧站本页':({categories:'分类',tags:'标签',topics:'专栏',must:'选集',archives:'全站'})[group]
 const head=global?(currentYear?name.replace('-',' 年 ') + (name.includes('-')?' 月归档':' 年归档'):'文章归档'):name
 const title=hero?chapterBanner(head,...hero):`<h1 class="big shelfTitle"><span>${scope}</span>${esc(head)}</h1>`
 const byYear=global?posts:ps
 const options=['',...years].map(y=>{
  const num=byYear.filter(p=>p.day.startsWith(y)).length
  const text=y||'全部年份',active=y===currentYear
  const inner=`${text}<span>${num}</span>`
  const label=esc(`${global?'全站':name} · ${text} · ${num} 篇`)
  return global?`<a href="/archives/${y?y+'/':''}" aria-label="${label}"${active?` class="active" aria-current="${name.includes('-')?'date':'page'}"`:''}>${inner}</a>`:
   `<button type="button" data-year="${y}" aria-controls="archive" aria-label="${label}" aria-pressed="${active}">${inner}</button>`
 }).join('')
 const whole=global?'':`<a id="globalArchive" href="/archives/">全站归档 ${ico('arrow-right')}</a>`
 const range=global?'全站':name
 const controls=`<div class="yearRow"><div class="years" role="group" aria-label="${esc(range)} · 按年份浏览">${options}</div>${hero?whole:''}</div>
  <div class="shelfTools"><label class="shelfInput">${ico('search')}<input id="shelfQuery" type="search" maxlength="80" placeholder="标题、分类或标签" aria-label="在${esc(head)}中筛选文章" enterkeyhint="search"></label><select id="shelfOrder" aria-label="文章顺序"><option value="desc">最新在前</option><option value="asc">最早在前</option></select><small id="shelfCount" role="status">${ps.length} 篇</small></div>
  <div id="noTitles" class="noIndexHits" hidden><img src="/lagoon/paper/ink-6.webp" width="68" height="68" alt=""><p></p><button id="clearWords">清除关键词</button><button id="clearYear" hidden>查看全部年份</button></div>`
 const entry=p=>{
  const search=[p.title,p.kind,p.day,...p.tags.map(t=>t.name)].join(' ').toLowerCase()
  return `<a class="entry" data-search="${esc(search)}" data-year="${p.day.slice(0,4)}" href="${addr(p)}">${miniCover(p)}<div><strong>${esc(p.title)}</strong><small>${esc(p.kind)}　/　<time datetime="${p.day}">${p.day}</time></small></div>${ico('chevron-right')}</a>`
 }
 const active=global?'全部文章':group==='must'?'重读':''
 page(url,name,`<main class="wrap shelf">${hero?title:`<div class="shelfHead">${title}${whole}</div>`}<div class="layout"><div>${strip(active,group==='categories'?key:'')}<section class="box library" aria-label="${esc(head)}">${controls}<div id="archive" data-scope="${esc(range)}" data-order="desc">${ps.map(entry).join('')}</div></section>${pager}</div>${side()}</div></main>`,'inner','#17635d',undefined,canonical)
}
archive('archives/','文章归档',posts)
archive('must/','重读',must)
const journals=posts.filter(p=>p.context)
page('contexts/','上下文记录',`<main class="wrap journals">${titleBlock('上下文记录')}
<div class="layout"><div>${strip('上下文记录')}${journals.map(p=>`<section class="journal box"><a href="${addr(p)}" class="vignette reactive">${scenes[p.slug]?`<img src="${sceneImage(p.slug,true)}" alt="">`:cover(p)}<div><small>${p.day}　·　${p.context} 轮</small><h2>${esc(p.title)}</h2></div></a><div class="journalBody"><p>${esc(p.intro)}</p><div class="jumpList">${p.turns.map((t,i)=>`<a href="${addr(p)}#turn-${i+1}"><span>${String(i+1).padStart(2,'0')}</span>　${esc(t)}</a>`).join('')}</div><div class="line">${p.hasEssay?`<a href="/essays/${p.slug}/">读随笔 ↗</a>`:''}<a class="contextStart" href="${addr(p)}">进入对话 ${ico('chevron-right')}</a></div></div></section>`).join('')}</div>${side()}</div></main>`,'inner','#295e64')
archive('topics/mind/','意识与智能',posts.filter(p=>/意识|感知|智能|生命|神经网络|学习方法/.test(p.title)))
archive('topics/life/','生活随笔',posts.filter(p=>['闲言碎语','生活','思考'].includes(p.kind)))
archive('topics/campus/','大学笔记',posts.filter(p=>!p.slug))
for(const [part,groups,name] of [['tags',tags,'标签'],['categories',cats,'分类']]){
 const isTag=part==='tags'
 const content=groups.map(t=>{
  if(/[/\\?#]|^\.+$/.test(t.slug)||!t.slug)throw Error(t.slug)
  const url=part+'/'+t.slug+'/'
  archive(url,t.name,t.ps)
  const matching=t.ps.map((p,j)=>recent([p]).replace('class="mini"',(j>=(isTag?3:10)?'hidden ':'')+'class="mini"')).join('')
  return `<section class="box cluster reactive" data-date="${t.ps[0].day}"><a href="/${esc(url)}">${ico(isTag?'tags':'layers')}<b>${esc(t.name)}</b>${t.ps.length}</a><div>${matching}</div></section>`
 }).join('')
 page(part+'/',name,`<main class="wrap">${titleBlock(isTag?'标签索引':'分类目录')}<div class="actions sub"><a href="/categories/"${isTag?'':' aria-current="page"'}>${ico('layers')} 分类 ${cats.length}</a><a href="/tags/"${isTag?' aria-current="page"':''}>${ico('tags')} 标签 ${tags.length}</a><a href="/archives/">${ico('files')} 文章 ${posts.length}</a></div><div class="fieldTools"><input type="search" id="fieldQuery" maxlength="80" placeholder="搜索${name}或文章标题" aria-label="搜索${name}或文章标题" enterkeyhint="search"><select id="fieldOrder" aria-label="${name}顺序"><option value="count">按篇数</option><option value="new">最近更新</option><option value="name">按名称</option></select><small id="fieldCount" role="status"></small></div><div class="noIndexHits" id="noFields" hidden>没有找到相符的${name}。<button>清除筛选</button></div><div class="clusters ${part}">${content}</div></main>`)
}
const interests=[
 ['最喜欢的游戏','GTA 6','story','story',72],
 ['最喜欢做的事','跟 AI 聊天，一起工作','genes','intelligence',77],
 ['带上相机','摄影','words','words',87],
 ['窝在沙发里','看美剧','drama','drama',81]
]
const skills=[['Web','web',7],['SQL','MySQL',9],['Linux','Linux',12],['Java','Java',10],['算法','算法',6],['数据','数据分析',3],['AI','人工智能',0]]
function skill([label,name,i]){
 const t=tags.find(t=>t.name===name)
 return `<a href="${t?'/tags/'+esc(t.slug)+'/':'/topics/campus/'}">${art(i)}${label}</a>`
}
page('about/','关于我',`<main class="wrap bioPage"><div class="bento">
<section class="intro">
 <button id="album" title="打开小宁的相册" aria-label="打开小宁的相册"><img src="/lagoon/paper/camera.webp" alt=""><span>${ico('camera')} 看相册</span></button>
 <div><p>你好，很高兴你来了</p><h1>我是胡小宁</h1><p>大学时写代码笔记，最近也在这里存我跟 AI 的对话。</p></div>
</section>
<section class="question">
 <div class="line"><small>最近在想</small><button id="nextThought" aria-label="换一个问题" title="换一个问题">换一个 ${ico('arrow-right')}</button></div>
 <h2 aria-live="polite">如果机器有感受<br>它能<em id="rotate">尝到酸味吗？</em></h2>
 <a href="${posts.some(x=>x.slug==='genes')?'/notes/genes/':'/contexts/'}">读完整对话 ↗</a>
</section>
<div class="pastimes">${interests.map(([small,title,slug,image,x])=>`<a class="moment reactive" href="${addr(find(slug))}" aria-label="${title} · 读相关文章" style="--pos:${x}%"><div class="frame"><img src="${sceneImage(image,true)}" data-full="${sceneImage(image)}" alt="${esc(scenes[image][1])}"></div><div class="line"><small>${small}</small>${ico('arrow-right')}</div><h2>${title}</h2></a>`).join('')}</div>
<details class="taste"><summary>更私人的偏好<span>展开</span></summary><div><img src="/lagoon/paper/pool.webp" width="1050" height="700" alt="泳池旁，穿珊瑚色衬衫和青绿色短裤的丰满成年女性" loading="lazy"><div><small>我的性偏好</small><h2>肉腿和 BBW</h2><p>我喜欢身材丰满的女性，尤其喜欢看肉肉的大腿。</p></div></div></details>
<section class="skills"><small>大学时期</small><div class="line"><h2>折腾过的技术</h2><a href="/topics/campus/">大学笔记 ↗</a></div><div class="tape">${skills.map(skill).join('')}</div></section>
<section class="life"><small>时间线</small><h2>博客里的几年</h2>${[...years].reverse().map(y=>`<a href="/archives/${y}/"><b>${y}</b><span>${y==='2021'?'Notepad++ 里敲下第一篇博客':y==='2022'?'实习、面试和大学的最后一门考试':'重拾写作'}</span><small>${posts.filter(p=>p.day.startsWith(y)).length} 篇</small>${ico('chevron-right')}</a>`).join('')}</section>
<a class="hobby" href="${addr(find('story'))}"><small>相机、手柄和沙发</small><h2>我喜欢的其实是叙事本身</h2>${art(4)}</a>
<a class="hobby space" href="${addr(find('beehive'))}"><small>思考</small><h2>硅基生命会有什么感觉？</h2><img src="/lagoon/paper/read.webp" alt=""></a>
<a class="hobby" href="/stats/"><small>网站统计</small><h2>${posts.length} 篇文章 ↗</h2>${count(total)} 个正文字符${art(8)}</a>
<a class="hobby" href="/badges/"><small>我的收藏柜</small><h2>徽章墙 ↗</h2><div class="tiny">${pin(0)}${pin(1)}${pin(2)}</div></a></div></main>`,'inner','#236760')
page('link/','友链',`<main class="wrap">${titleBlock('友链')}<div class="actions sub"><a href="${gh}/issues/new?title=友链申请">申请友链 ↗</a><button id="visit">${ico('dices')}随机访问</button><input type="search" placeholder="搜索友链" aria-label="搜索友链" id="friend"></div><h2>大学时收藏的博客</h2><div class="friends">${friends.map((f,i)=>`<a href="${esc(f.url)}" class="box reactive" target="_blank" rel="noopener">${cover({art:[[15,11,8,7][i],'',palettes[[15,11,8,7][i]]]})}<div><b>${esc(f.title)}</b><small>${esc(f.desc)}</small></div></a>`).join('')}</div><p id="noFriend" hidden>没有匹配的友链</p></main>`)
page('saved/','我的收藏',`<main class="wrap">${titleBlock('我的收藏')}<p>只保存在这台设备的浏览器里。</p><div id="savedList" class="thumbs"></div></main>`)
page('comments/','留言板',`<main class="wrap">${chapterBanner('给胡小宁留言','lighthouse','light')}<div class="layout"><div class="box paper">${comments}</div>${side()}</div></main>`)
page('404.html','没找到这个页面',`<main class="wrap stranded">
 <section class="beacon">
  <img id="beaconScene" src="/lagoon/paper/lighthouse.webp" fetchpriority="high" alt="灯塔旁的小宁抱着一只漂流瓶">
  <div class="beam" aria-hidden="true"><i></i></div>
  <div class="lostText"><a href="/island/#light">${ico('compass')} 小宁岛　/　灯塔</a><h1>没找到这个页面</h1><p>404　·　可以搜一下标题，或从岛上重新出发。</p>
  <div><button id="lookUp">${ico('search')} 找文章</button><a href="/">回首页 ${ico('arrow-right')}</a></div></div>
 </section>
 <div id="suggestions"><h2>从这里接着读</h2><div class="thumbs">${picks.slice(0,3).map(p=>`<a href="${addr(p)}">${miniCover(p)}<b>${esc(p.title)}</b></a>`).join('')}</div></div>
 </main>`,'inner','#18516b')
const recap=`<section class="recap box"><h2>如果每天读一篇</h2><p id="finish"></p><a id="pick" href="/archives/">抽一篇开始 →</a></section>`
page('badges/','徽章墙',`<main class="wrap">${titleBlock('徽章墙')}<div class="layout"><div><div class="awards box">${wall}</div>${recap}</div><aside>${profile}${chart}</aside></div></main>`,'inner','#904825')
page('stats/','数据统计',`<main class="wrap">${titleBlock('写作记录')}<div class="numbers">${[['files','文章总数',posts.length],['pencil','正文字符',count(total)],['layers','分类',cats.length],['tags','标签',tags.length],['calendar-days','归档日期',new Set(posts.map(p=>p.day)).size+' 天'],['book-open','最长一篇',count(Math.max(...posts.map(p=>p.text.length)))+' 字符']].map(([i,t,v])=>`<div class="box reactive"><small>${ico(i)}${t}</small><strong>${v}</strong></div>`).join('')}</div><section class="box months"><div class="line">${heading('chart-column','每月收录')}<div class="years" role="group" aria-label="按年份查看每月收录">${years.map(y=>`<button>${y}</button>`).join('')}</div></div><div id="plot" aria-live="polite"></div></section><div class="statrow">${chart}<div class="box dist"><h2>分类分布</h2>${cats.map(c=>`<a href="/categories/${esc(c.slug)}/"><span>${esc(c.name)}</span><i style="width:${c.ps.length/cats[0].ps.length*100}%"></i><span>${c.ps.length}</span></a>`).join('')}</div></div>${recap}</main>`)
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
for(const p of data.filter(p=>p.hasEssay&&!essays.has(p.slug))){
 if(/^[a-z0-9-]+$/.test(p.slug))fs.rmSync('essays/'+p.slug+'/index.html',{force:true})
}
write('content.json',JSON.stringify(posts))
write('lagoon/index.json',JSON.stringify(posts.map(({path,day,date,title,kind,slug,art,hasEssay,scene,tags})=>({path,day,date,title,kind,slug,art,hasEssay,scene,tags:tags.map(t=>t.name)}))))
write('sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${[...urls].map(u=>`<url><loc>${base}/${esc(encodeURI(u))}</loc></url>`).join('')}</urlset>`)
write('search.xml',`<?xml version="1.0" encoding="utf-8"?><search>${posts.map(p=>`<entry><title>${esc(p.title)}</title><url>/${esc(p.path)}</url><content>${esc(p.text)}</content></entry>`).join('')}</search>`)
// Discard only generated diagrams that were part of a previous article and have no remaining references.
for(const html of byPath.values())for(const link of diagramLinks(html))retired.delete(link)
for(const file of retired)fs.rmSync(file,{force:true})
console.log(posts.length+' articles, '+urls.size+' pages')

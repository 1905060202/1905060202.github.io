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
const icons={
  search:'<circle cx="10" cy="10" r="7"/><path d="m15.5 15.5 5.5 5.5"/>',
  moon:'<path d="M20.8 14.2A9 9 0 0 1 9.8 3.1 9 9 0 1 0 20.8 14.2Z"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/>',
  arrow:'<path d="M4 12h16m-7-7 7 7-7 7"/>',
  next:'<path d="m9 5 7 7-7 7"/>',
  time:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  book:'<path d="M12 6c-3-2-6-2-10-2v15c4 0 7 0 10 2 3-2 6-2 10-2V4c-4 0-7 0-10 2v15"/>',
  home:'<path d="m3 10 9-8 9 8v9q0 2-2 2H5q-2 0-2-2zM10 16h4"/>',
  award:'<circle cx="12" cy="9" r="7"/><path d="m7 14-2 8 7-3 7 3-2-8M12 7v4m-2-2h4"/>',
  user:'<circle cx="12" cy="8" r="5"/><path d="M3 21q1-6 9-6t9 6"/>',
  pause:'<path d="M8 6v12M16 6v12" stroke-width="3"/>',play:'<path d="M7 4v16l12-8z" fill="currentColor"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>',
  sparkle:'<path d="M10 4Q9 12 2 13q7 1 8 9 1-8 8-9-7-1-8-9Zm9-3v7m-3-3h6"/>',
  shuffle:'<path d="M2 6h3c6 0 8 12 14 12h3m-3-3 3 3-3 3M2 18h3q2 0 4-3m5-6q2-3 5-3h3m-3-3 3 3-3 3"/>',
  chart:'<path d="M5 19v-6m7 6V4m7 15V9" stroke-width="4"/>',
  mark:'<path d="M5 4q0-2 2-2h10q2 0 2 2v18l-7-5-7 5z"/>'
}
const ico=n=>`<svg class="ico ${n}" aria-hidden="true" viewBox="0 0 24 24">${icons[n]}</svg>`
const btn=(id,n,t)=>`<button type="button" class="round" id="${id}" aria-label="${t}" title="${t}">${ico(n)}</button>`
const nav=[['','首页','home'],['archives/','文章','book'],['badges/','徽章墙','award'],['about/','关于我','user']]
const urls=new Set()
function page(url,title,html,active=1,desc='虽千万人吾往矣',canonical=url){
  urls.add(url)
  const links=nav.map(([path,label,icon],i)=>`<a href="/${path}" ${active===i?'aria-current="page"':''}>${ico(icon)}${label}</a>`).join('')
  write(url+'index.html',`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${title?esc(title)+' · ':''}${site}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${base}/${esc(canonical)}">
<meta property="og:title" content="${esc(title||site)}"><meta property="og:image" content="${base}/lagoon/swim.webp"><link rel="icon" href="/lagoon/logo.svg">
<script>try{document.documentElement.dataset.theme=localStorage.theme||'day'}catch{}</script>
<link rel="stylesheet" href="/lagoon/style.css"><script defer src="/lagoon/main.js"></script></head>
<body class="${url?'inner':'homePage'}"><header><div class="wrap bar"><a class="brand" href="/"><img src="/lagoon/logo.svg" width="44" height="44" alt="">${site}</a><nav>${links}</nav><div class="tools">${btn('search','search','搜索文章 (/)')}<button class="round" id="theme" aria-label="切换夜间模式">${ico('moon')}${ico('sun')}</button></div></div></header>
${html}
<footer class="wrap"><span>© 2021 – ${posts[0].day.slice(0,4)} 胡小宁</span><a href="/link/">友链</a><a href="https://github.com/1905060202">GitHub ↗</a><a href="#top" aria-label="返回顶部">↑</a></footer>
<dialog id="panel" aria-labelledby="panelTitle">${btn('close','close','关闭')}<section></section></dialog></body></html>`)
}
const featured=['genes','beehive','story'].map(s=>posts.find(p=>p.slug===s))
featured.forEach((p,i)=>{if(!p)featured[i]=posts.filter(x=>!featured.includes(x))[0]})
const tile=p=>({genes:0,beehive:1,clean:2,intelligence:3,story:4,relationships:5,dice:6,feedback:7,words:8,lottery:1,faith:2,freedom:6})[p.slug]??(p.slug?8:7)
const row=p=>`<a class="row" data-kind="${p.slug?(['思考','生活'].includes(p.kind)?p.kind:'技术'):p.kind==='闲言碎语'?'生活':'技术'}" href="/${esc(p.path)}"><i class="tile" style="background-position:${tile(p)%3*50}% ${Math.floor(tile(p)/3)*50}%"></i><div><small>${esc(p.kind)}<time>${p.day.replaceAll('-','.')}</time>${ico('time')} ${minutes(p)} 分钟</small><h3>${esc(p.title)}</h3><p>${esc(p.intro)}</p></div></a>`
const list=ps=>ps.map(row).join('')
const pin=i=>`<i class="pin p${i}" style="background-position:${i%3*50}% ${Math.floor(i/3)*50}%" aria-hidden="true"></i>`
const chart=`<section class="chart"><div class="line"><h2>写作节奏</h2><select id="year" aria-label="选择年份"><option value="">历年</option>${[...new Set(posts.map(p=>p.day.slice(0,4)))].map(y=>`<option>${y}</option>`).join('')}</select></div><div id="numbers"></div><div id="bars"></div><button id="calendar">查看写作日历 ${ico('next')}</button></section>`
const wall=`<div class="pins">${Array.from({length:9},(_,i)=>`<button data-pin="${i}">${pin(i)}<span></span></button>`).join('')}</div>`
page('','',`<main><section id="feature" data-scene="0"><div class="sky"></div><div class="water"></div><canvas aria-hidden="true"></canvas>
<div class="wrap stage"><div class="copy" aria-live="polite">${featured.map((p,i)=>`<div class="slide" ${i?'hidden':''}><div class="kicker">${ico('sparkle')} 精选文章 <time>${p.day.replaceAll('-','.')}</time></div><h1 class="s${i}">${esc(p.title)}</h1><p>${esc(p.intro)}</p><a href="/${esc(p.path)}" class="primary">开始阅读 ${ico('arrow')}</a></div>`).join('')}</div>
<div id="island"><div class="ripples"><i></i><i></i></div><button id="seal" aria-label="逗逗小宁" title="点我一下">${['swim','moon','read'].map((name,i)=>`<img draggable="false" ${i?'hidden':'fetchpriority="high"'} src="/lagoon/${name}.webp" alt="">`).join('')}</button></div>
<div class="scenes">${featured.map((p,i)=>`<button aria-label="${esc(p.title)}" aria-pressed="${i===0}"></button>`).join('')}</div>
<button class="round" id="motion" aria-label="暂停动画">${ico('pause')}${ico('play')}</button></div></section>
<div class="wrap layout"><section><div class="line"><h2>最新文章</h2><div class="tabs">${['全部','思考','生活','技术'].map((v,i)=>`<button aria-pressed="${!i}">${v}</button>`).join('')}</div></div><div id="feed">${list([...new Set([...posts.filter(p=>p.slug),...posts.filter(p=>!p.slug).slice(0,6)])])}</div><a id="all" class="more" href="/archives/">全部 ${posts.length} 篇文章 ${ico('arrow')}</a></section>
<aside>${chart}<section><div class="line"><h2>徽章墙</h2><a href="/badges/">全部 ${ico('next')}</a></div>${wall}</section><button id="lucky" class="more">${ico('shuffle')} 随便读一篇</button></aside></div></main>`,0)
page('badges/','徽章墙',`<main class="narrow awards"><h1>徽章墙</h1><p>每一枚都有一篇文章作证。</p>${wall}${chart}<section class="recap"><h2>如果每天读一篇</h2><p id="finish"></p><a id="pick" href="/archives/">抽一篇开始 →</a></section><button class="more" id="lucky">${ico('shuffle')} 随便读一篇</button></main>`,2)
page('about/','关于我',`<main class="narrow about"><img src="/lagoon/read.webp" width="240" alt="捧着书的小宁"><h1>你好，我是胡小宁。</h1><blockquote>虽千万人吾往矣</blockquote><p>2021 年 1 月 3 日，我用 Notepad++ 敲下了<a href="/${posts.find(p=>p.title.includes('第一篇博客')).path}">第一篇博客</a>。那时还在上大学，这里挤满了课程设计、期末复习和给自己留的折腾记录。</p><p>写完<a href="/${posts.find(p=>p.title.includes('最后一门考试')).path}">大学的最后一门考试</a>，博客安静了好几年。现在又想写点东西，聊聊游戏、意识，还有那些过了好久才想明白的选择。</p><a href="/archives/" class="more">翻翻旧文 ${ico('arrow')}</a><a href="/link/">我的友链</a></main>`,3)
page('link/','友链',`<main class="narrow"><h1>天涯若比邻</h1>${json('_studio/links.json').map(l=>`<a class="more" href="${esc(l.url)}">${esc(l.title)} ↗ <small>${esc(l.desc)}</small></a>`).join('')}</main>`,3)


const labelURL=(kind,t)=>kind+'/'+t.slug+'/'
const compact=ps=>ps.map(p=>`<a class="entry" href="/${esc(p.path)}"><time>${p.day}</time><strong>${esc(p.title)}</strong><small>${esc(p.kind)}</small></a>`).join('')
for(const [i,p] of posts.entries()){
 const html=byPath.get(p.path),$=load(html,null,false)
 const toc=$('h1[id],h2[id],h3[id]').toArray()
 const next=posts[(i+1)%posts.length]
 page(p.path,p.title,`<div id="progress"></div><main class="narrow post"><div class="line"><a href="/archives/">← 文章归档</a><div class="tools"><button id="size" aria-label="切换字号">Aa</button>${btn('bookmark','mark','收藏文章')}</div></div>
 <h1>${esc(p.title)}</h1><small>${p.day}　 ·　 ${html.trim()?minutes(p)+' 分钟':'仅标题'}　 ·　 ${esc(p.kind)}</small>${p.note?`<p class="note">${esc(p.note)}</p>`:''}
${toc.length>1?`<details class="toc"><summary>文章目录</summary>${toc.map(h=>`<a href="#${encodeURIComponent(h.attribs.id)}">${esc($(h).text())}</a>`).join('')}</details>`:''}
 ${!html.trim()?'<p class="note">这篇旧文在原站只留了标题。</p>':''}<article id="article-container">${html}</article>
 <div class="labels">${p.tags.map(t=>`<a href="/${esc(labelURL('tags',t))}"># ${esc(t.name)}</a>`).join('')}</div>
 <a class="more" href="/${esc(next.path)}">下一篇　${esc(next.title)} ${ico('arrow')}</a></main>`,1,p.intro)
}
function archive(url,name,ps,extra='',canonical=url){
 page(url,name,`<main class="wrap archive"><div class="line"><h1>${esc(name)} <small>${ps.length} 篇</small></h1><button id="lucky">${ico('shuffle')} 随便读一篇</button></div><div class="labels"><a href="/archives/">全部</a><a href="/categories/">分类</a><a href="/tags/">标签</a><button id="saved">我的收藏</button>${[...new Set(posts.map(p=>p.day.slice(0,4)))].map(y=>`<a href="/archives/${y}/">${y}</a>`).join('')}</div>${extra}<div id="archive">${compact(ps)}</div></main>`,1,undefined,canonical)
}
archive('archives/','文章归档',posts)
for(const part of ['categories','tags']){
 const labels=[...new Map(posts.flatMap(p=>p[part]).map(t=>[t.slug,t])).values()]
 const links=labels.map(t=>{
  if(/[/\\?#]|^\.+$/.test(t.slug)||!t.slug)throw Error(t.slug)
  const subset=posts.filter(p=>p[part].some(x=>x.slug===t.slug))
  archive(labelURL(part,t),t.name,subset)
  return `<a href="/${esc(labelURL(part,t))}">${esc(t.name)} · ${subset.length}</a>`
 })
 archive(part+'/',part==='tags'?'标签':'分类',posts,`<div class="labels">${links.join('')}</div>`)
}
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
write('lagoon/index.json',JSON.stringify(posts.map(({path,day,date,title,kind,slug,tags})=>({path,day,date,title,kind,slug,tags:tags.map(t=>t.name)}))))
write('sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${[...urls].map(u=>`<url><loc>${base}/${esc(encodeURI(u))}</loc></url>`).join('')}</urlset>`)
write('search.xml',`<?xml version="1.0" encoding="utf-8"?><search>${posts.map(p=>`<entry><title>${esc(p.title)}</title><url>/${esc(p.path)}</url><content>${esc(p.text)}</content></entry>`).join('')}</search>`)
console.log(posts.length+' articles, '+urls.size+' pages')

import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {marked} from 'marked'
import sanitize from 'sanitize-html'
import {load} from 'cheerio'
import katex from 'katex'
import {renderMermaidSVG} from 'beautiful-mermaid'
import hljs from 'highlight.js'

const path='lagoon/records/'
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const hash=s=>createHash('sha256').update(s).digest('hex').slice(0,12)
export const titles={
 genes:['进化心理学讲了啥','性选择与择偶偏好','基因里存着表征吗','意识、神经网络与感受','换个角度看主观体验','从基因到意识','硅基生命能感受到什么','从感知到超级智能'],
 clean:['干净与不完美','画出这个人','把思绪说出来','从出生到衰老的时间线','能用代码表达吗','用代码模拟生命变化','皮肤和毛发的质感','给下一次创作的提示词']
}
const sources=[
 ['表征学习','https://arxiv.org/abs/1206.5538'],
 ['物理系统的隐变量','https://www.nature.com/articles/s43588-022-00281-6'],
 ['DreamerV3','https://www.nature.com/articles/s41586-025-08744-2'],
 ['AlphaZero','https://arxiv.org/abs/1712.01815'],
 ['AlphaTensor','https://www.nature.com/articles/s41586-022-05172-4'],
 ['AI Feynman','https://arxiv.org/abs/1905.11481']
]
const related=[
 ['基因组瓶颈','https://pubmed.ncbi.nlm.nih.gov/39264740/'],
 ['果蝇的求偶行为','https://pubmed.ncbi.nlm.nih.gov/21731661/'],
 ['动机与渴求','https://pmc.ncbi.nlm.nih.gov/articles/PMC3580026/'],
 ['情绪概念','https://www.anthropic.com/research/emotion-concepts-function'],
 ['模型内省','https://www.anthropic.com/research/introspection'],
 ['触觉预测','https://pubmed.ncbi.nlm.nih.gov/10511643/'],
 ['疼痛与不适感','https://pubmed.ncbi.nlm.nih.gov/9252330/'],
 ['性唤起的测量','https://pubmed.ncbi.nlm.nih.gov/20049519/'],
 ['触觉反馈','https://pubmed.ncbi.nlm.nih.gov/34016775/'],
 ['心脏活动与情绪','https://www.nature.com/articles/s41586-023-05748-8'],
 ['意识理论检验','https://www.nature.com/articles/s41586-025-08888-1']
]
const books={
 0:['进化心理学','David Buss','#385c57'],1:['道德动物','Robert Wright','#bd633c'],2:['自私的基因','Richard Dawkins','#213e6f'],3:['行为','Robert Sapolsky','#7a4034'],
 30:['Being You','Anil Seth','#1d6673'],31:['有意识的心灵','David Chalmers','#28284d'],32:['意识的解释','Daniel Dennett','#82475c']
}
const labels=[
'进化心理学','道德动物','自私的基因','行为','从基因到意识','早期宇宙','原始海洋中的生命','神经元与突触','人脑','人工神经网络与芯片',
'基因表达与神经发育','生物神经元','人工神经元的连接','从视觉信号到概念','橘猫','大脑如何构建感知','情绪与神经活动','镜子里的自我','意识与涌现','生物神经网络',
'芯片上的人工神经网络','替换神经元的思想实验','高维空间的投影','语义空间','地球磁场','观察自身的神经网络','意识上传的思想实验','自私的基因','进化心理学','行为',
'Being You','有意识的心灵','意识的解释','意识与宇宙',['可见光谱','蜜蜂眼中的花','磁场与铁屑'],'波函数与概率分布','高维流形','能量与蛋白质折叠','混沌吸引子','语义网络',
['蜜蜂的复眼','人工蜂巢','未来城市'],'蛋白质结构','围棋中的一手','晶格结构','从矩阵到张量','人类所知的孤岛','超级智能时代的城市','生命的演化','延伸感官的仪器','模型自我迭代',
'宇宙中的人类',['图灵','早期人工智能会议','国际象棋与深蓝'],['早期感知机','生物神经元','卷积网络的视觉表示'],['边缘与方向','局部纹理','整体图像'],['混沌双摆','摆角','隐藏的物理变量'],'从噪声到图像',['国际象棋','围棋对弈','蒙特卡洛树搜索'],['注意力分布','遮挡与重建','联合嵌入预测架构'],'卷积与像素网格','图神经网络与分子结构',
'三角网格表面','旋转与等变性','稀疏自编码器','符号回归','蛋白质结构预测','张量分解','晶体结构'
]
function illustration(slug,n,info){
 const book=slug==='genes'&&books[({27:2,28:0,29:3})[n]??n]
 if(book)return `<div class="bookArt" role="img" aria-label="${book[0]}书目插画" style="--spine:${book[2]}"><div><strong>${book[0]}</strong><i></i><span>${book[1]}</span></div></div>`
 const label=slug==='genes'?labels[n]:slug==='clean'?['眼角的细纹','发际与鬓角','新生儿的面孔','老年人的面孔'][n]:''
 const images=info.query.map((q,j)=>`<img alt="${esc(Array.isArray(label)?label[j]:label||q)}" src="/${path}${slug}-${n}-${j}.webp" loading="lazy" decoding="async">`).join('')
 const ratio=info.aspect_ratio
 return `<figure class="plates ${info.layout==='bento'?'mosaic':''} ${ratio==='1:1'?'square':ratio==='3:4'||ratio==='4:5'?'tall':''}" style="--ratio:${ratio.replace(':','/')}">${images}</figure>`
}
function diagram(kind,code){
 const raw=code.trim(),file=(kind==='svg'?'svg-':'flow-')+hash(raw)+'.svg'
 if(kind==='svg'){
  const dom=load(raw,{xml:true})
  if(dom.root().children().length!==1||dom('svg').length!==1||dom('*').toArray().some(el=>!['svg','rect','text','ellipse','circle','path','line','polygon','polyline','g','tspan'].includes(el.name)||Object.entries(el.attribs).some(([a,v])=>/^on|href|style/i.test(a)||/url\(|javascript:/i.test(v))))throw Error('该 SVG 包含不支持的节点或属性')
  fs.writeFileSync(path+file,raw)
 }
 if(kind==='mermaid'&&!fs.existsSync(path+file)){
  const vector=renderMermaidSVG(raw,{font:'sans-serif',bg:'#ffffff',fg:'#263755',accent:'#42638c'}).replace(/@import [^;]+;/g,'')
  if(/<script|<foreignObject|\bon\w+\s*=|javascript:/i.test(vector))throw Error('图表内容无法安全显示')
  fs.writeFileSync(path+file,vector)
 }
 const svg=fs.readFileSync(path+file,'utf8')
 const bounds=svg.match(/viewBox="([^"]+)"/)?.[1].trim().split(/[ ,]+/).map(Number)
 const tiny=raw.includes('width="78px"')
 const w=kind==='svg'?(tiny?78:540):Math.round(bounds?.[2]||460)
 const height=bounds?Math.round(w*bounds[3]/bounds[2]):0
 const title=load(svg,{xml:true})('text').toArray().map(n=>load(n).text()).join(' · ').slice(0,120)
 return `<figure class="diagram"><img src="/${path}${file}" loading="lazy" width="${w}" ${height?`height="${height}" style="aspect-ratio:${w}/${height}"`:''} alt="${title?esc(title):kind==='svg'?'原文示意图':'原文流程图'}"></figure>`
}
// Only the reviewed Canvas example in the original sixth answer can be executed.
// Imported HTML and every other code block stay inert.
function example(code){
 const digest=createHash('sha256').update(code).digest('hex')
 if(digest!=='5da5d5cd3b729e01debc7e722caa351c60a029c98b120e0a5506fe42cdfe5719')return ''
 const original=code.match(/<script>([\s\S]*?)<\/script>/)[1]
 const signature=createHash('sha256').update(original).digest('base64')
 const frame=`<!doctype html><html lang="zh-CN"><meta charset="utf-8">
 <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'sha256-${signature}'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
 <meta name="viewport" content="width=device-width,initial-scale=1">
 <title>生命时间实验</title>
 <style>body{margin:0;background:#eae7e0}canvas{display:block}button,select,input{cursor:pointer}button:hover{filter:brightness(1.18)}input{margin:8px auto}p{margin:12px 0 0}select{max-width:100%}</style>
 <body>${code}</body></html>`
 return `<div class="experiment"><iframe loading="lazy" sandbox="allow-scripts" title="生命时间实验，拖动滑块调整年龄" srcdoc="${esc(frame)}"></iframe></div>`
}
function codeBlock(lang,code){
 let html=hljs.getLanguage(lang)?hljs.highlight(code,{language:lang}).value:esc(code)
 return `<section class="snippet"><div class="line"><b>${esc(lang)}</b><button type="button" data-copy-code>复制代码</button></div><pre><code>${html}</code></pre></section>`
}
export function rich(md,slug='',state={group:0,source:0}){
 const bits=[],prefix='RICH'+hash(md)+'PART'
 function slot(s,block=false){
  const id=prefix+bits.push(s)+'END'
  return block?'\n\n'+id+'\n\n':id
 }
 const src=md.replace(/^\x60{3}([\w+-]*)[ \t]*\n([\s\S]*?)^\x60{3}[ \t]*$|\\\[([\s\S]*?)\\\]|\\\((.+?)\\\)|(\w+)(.*?)/gm,(all,lang,code,display,inline,name,data)=>{
  if(lang!=null){
   const body=code.replace(/\n$/,'')
   if(lang==='html'&&slug==='clean'){
    const frame=example(body)
    if(frame)return slot(frame+`<details class="source"><summary>查看 HTML 源码</summary>${codeBlock(lang,body)}</details>`,true)
   }
   if(lang==='svg'||lang==='mermaid'){
    const image=diagram(lang,body)
    if(image)return slot(image+`<details class="source"><summary>图表源码</summary>${codeBlock(lang,body)}</details>`,true)
   }
   return slot(codeBlock(lang,body),true)
  }
  if(display!=null||inline!=null)return slot(katex.renderToString(display??inline,{throwOnError:true,displayMode:display!=null,trust:false,strict:'ignore'}),display!=null)
  if(name==='image_group')return slot(illustration(slug,state.group++,JSON.parse(data)),true)
  if(name==='entity')return esc(JSON.parse(data)[1])
  if(name==='url'){
   const [label,url]=data.split('')
   if(!/^https:\/\//.test(url))throw Error('引用链接无效')
   return slot(`<a class="ref" target="_blank" rel="noopener noreferrer" href="${esc(url)}">${esc(label)}</a>`)
  }
  if(name==='cite'){
   const [label,url]=sources[state.source++]
   return slot(`<a class="paperRef" target="_blank" rel="noopener noreferrer" href="${url}" title="按原文补录的论文链接">${label} ↗</a>`)
  }
  throw Error('未知的内容类型 '+name)
 })
 // Some CJK emphasis ends with a full-width parenthesis before a Han character.
 const markdown=slug==='genes'?src.replace(/\\\*\\\*([^*\n]+）)\\\*\\\*/g,'**$1**'):src
 const normalized=markdown.replace(/:chatgpt-content-reference\{index="(\d+)"\}/g,(_,k)=>{
  const source=slug==='genes'&&related[k]
  if(!source)return ''
  return slot(`<a class="paperRef" href="${source[1]}" target="_blank" rel="noopener noreferrer" title="根据原文补录的相关研究">${source[0]} ↗</a>`)
 }).replace(/\*\*([^*\n]+）)\*\*(?=[\p{L}])/gu,(_,t)=>`<strong>${esc(t)}</strong>`)
 const html=sanitize(marked.parse(normalized),{allowedTags:[...sanitize.defaults.allowedTags,'img'],allowedAttributes:{a:['href','title'],img:['src','alt','title']}})
 return html.replace(new RegExp('<p>('+prefix+'\\d+END)</p>','g'),'$1').replace(new RegExp(prefix+'(\\d+)END','g'),(all,n)=>bits[Number(n)-1])
}
export function record(slug){
 const data=JSON.parse(fs.readFileSync('lagoon/records/'+slug+'.json','utf8'))
 if(!Array.isArray(data)||!data.length||data.some(row=>!Array.isArray(row)||row.length!==2||!row.every(text=>typeof text==='string'&&text.trim())))throw Error('需要按轮次填写问题和回答')
 const state={group:0,source:0},headings=[]
 const html=data.map(([q,a],i)=>{
  const heading=(Object.hasOwn(titles,slug)&&titles[slug][i])||Array.from(q.trim().replace(/\s+/g,' ')).slice(0,30).join('')
  headings.push(heading)
  return `<h2 class="turn" id="turn-${i+1}"><a href="#turn-${i+1}">${String(i+1).padStart(2,'0')}　${esc(heading)}</a></h2>
<div class="ask"><strong>胡小宁</strong><p>${esc(q)}</p></div><div class="respond"><b>ChatGPT</b><button data-turn="${i}">复制回答</button></div>
${rich(a,slug,state)}`
 }).join('\n')
 const $=load(html,null,false)
 $('h1,h2,h3,h4').not('.turn').each((i,el)=>$(el).attr('id','part-'+i))
 const result=$.html()
 $('details,.bookArt,.respond,.snippet .line,.katex-html').remove()
 // Search locations are offsets in the same plain text as the document index.
 const sections=[]
 let text='',turn=0
 for(const node of $.root().contents().toArray()){
  const id=node.attribs?.id
  if(id?.startsWith('turn-')){
   sections.push([text.length,id,++turn])
   continue
  }
  if(id?.startsWith('part-'))sections.push([text.length,id,turn])
  text+=$(node).text()
 }
 const margin=text.length-text.trimStart().length
 for(const section of sections)section[0]=Math.max(0,section[0]-margin)
 if(result.includes('')||/RICH[\da-f]+PART\d+END/.test(result))throw Error('未完成渲染')
 return {html:result,text:text.trim(),sections,count:data.length,headings,...state}
}

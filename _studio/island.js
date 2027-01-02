const stops=[
 ['lake','回声湖',48.5,48,'genes','从一颗想象中的柠檬开始，聊聊意识是怎么回事。','基因与意识','/notes/genes/',[
  ['翻阅上下文记录','/contexts/'],['极致洁净下的不完美','/notes/clean/'],['唯一的自由：欲望小于能力','/notes/freedom/']]],
 ['hive','蜂巢城',72.5,22,'beehive','蜜蜂住进了人造的蜂箱。它能理解那个替它造房子的人吗？','硅基生命会有什么感觉？','/notes/beehive/',[
  ['从第七轮对话读起','/notes/genes/#turn-7'],['从感知到超级智能','/notes/genes/#turn-8'],['意识与智能专栏','/topics/mind/']]],
 ['light','灯塔',86.3,62,'lighthouse','给小宁捎一句话，或者顺着大学时留下的友链，去别人的博客看看。','去留言板','/comments/',[
  ['去朋友家逛逛','/link/'],['关于胡小宁','/about/'],['徽章墙','/badges/']]],
 ['cafe','海岸咖啡馆',51,77,'story','聊聊我爱看的美剧，开过的虚拟跑车，还有被我拍进镜头的那瓶可乐。','我喜欢的其实是叙事本身','/notes/story/',[
  ['语言的边界即认知的边界','/notes/words/'],['龙与地下城','/notes/dice/'],['更多生活随笔','/topics/life/']]],
 ['clock','大学钟楼',20,64,'campus','大学时写下的课程笔记、做过的项目，还有那场最后的考试。','翻开大学笔记','/topics/campus/',[
  ['项目实战','/categories/项目实战/'],['2021 年的文章','/archives/2021/'],['2022 年的文章','/archives/2022/']]],
 ['sky','观测站',21.7,27,'intelligence','有时跟 AI 一起工作，有时我们就坐在这里，猜一猜未来。','当智能不再稀缺','/notes/intelligence/',[
  ['创业与正反馈','/notes/feedback/'],['中了宇宙彩票的一代人','/notes/lottery/'],['写作统计','/stats/']]]
]
export function islandStop(p){
 if(!p.slug)return 'clock'
 if(['genes','clean','freedom','choices'].includes(p.slug))return 'lake'
 if(p.slug==='beehive')return 'hive'
 if(['intelligence','lottery','feedback'].includes(p.slug))return 'sky'
 return 'cafe'
}
export function mapPage({page,ico,btn,posts,esc}){
 function exists(url){
  const path=url.split('#')[0].slice(1)
  return !path.startsWith('notes/')||posts.some(p=>p.path===path)
 }
 const flags=stops.map(([id,name,x,y],i)=>`<button class="flag" data-place="${id}" style="--longitude:${x}%;--latitude:${y}%" aria-pressed="${i===0}" aria-controls="story-${id}"><span>${name}</span><i></i></button>`).join('')
 const cards=stops.map(([id,name,x,y,pic,line,headline,path,paths],i)=>{
  const href=exists(path)?path:'/archives/'
  return `<section id="story-${id}" class="spotStory" ${i?'hidden':''}><a class="spotHero" href="${href}" aria-label="${esc(name)} · ${esc(headline)}"><img src="/lagoon/paper/${pic}-mini.webp" alt=""><span>${ico('arrow-right')}</span></a>
   <div class="spotText"><h2>${name}</h2><p>${esc(line)}</p>
   <a class="goThere" href="${href}">${esc(exists(path)?headline:'查看文章归档')} ${ico('arrow-right')}</a>
   <div class="readAlso">${paths.filter(([,url])=>exists(url)).map(([text,url])=>`<a href="${url}">${esc(text)}${ico('chevron-right')}</a>`).join('')}</div></div>
  </section>`
 }).join('')
 page('island/','小宁岛',`<main class="wrap mapPage">
  <div class="line mapTools"><h1>小宁岛</h1><span id="footprints"></span><button id="flipLight">${ico('moon')}<span>看夜景</span></button><button id="zoomMap" aria-pressed="false">${ico('expand')}<span>放大地图</span></button></div>
  <div class="atlas">
   <div id="coast"><div class="isleTerrain"><img class="dayIsland" alt="海岛中央有一座湖，山上的观测站和蜂巢城隔湖相望，沿着海岸能走到校园、咖啡馆和灯塔。" src="/lagoon/paper/isle.webp" srcset="/lagoon/paper/isle-mini.webp 900w, /lagoon/paper/isle.webp 1585w" sizes="(max-width:900px) 100vw, 965px" fetchpriority="high" width="1586" height="992" draggable="false"><img class="nightIsland" src="/lagoon/paper/isle-night.webp" srcset="/lagoon/paper/isle-night-mini.webp 900w, /lagoon/paper/isle-night.webp 1585w" sizes="(max-width:900px) 100vw, 965px" alt="" width="1585" height="992" draggable="false"><canvas aria-hidden="true"></canvas><svg viewBox="0 0 1000 625" aria-hidden="true" preserveAspectRatio="none"><path class="way" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-dasharray="3,10"></path></svg><img class="walker" src="/lagoon/paper/ning.webp" alt="">${flags}</div></div>
   <aside class="box logbook"><div id="spot" aria-live="polite">${cards}</div>
    <div class="line stepper">${btn('prevStop','chevron-left','上一个地点')}<div class="stopDots">${stops.map(([,name],i)=>`<button aria-label="${name}" aria-pressed="${i===0}"></button>`).join('')}</div>${btn('nextStop','chevron-right','下一个地点')}</div>
   </aside>
  </div>
  <div class="line mapFoot"><span>${ico('compass')} 点地名看文章，左右键换个地方。</span><button id="copyStop">${ico('copy')} 复制这个地点的链接</button></div>
  <noscript><p><a href="/archives/">打开全部文章</a>　<a href="/comments/">去留言</a></p></noscript>
 </main>`,'inner expedition','#126660','小宁岛上有六个地方。去回声湖读我和 AI 的对话，走到钟楼翻旧笔记，在灯塔旁留言。')
}

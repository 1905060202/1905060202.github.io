import http from 'node:http'
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import {isDeepStrictEqual} from 'node:util'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const address='127.0.0.1:49232'
const files=()=>fs.readdirSync('posts').filter(f=>f.endsWith('.md')).sort().reverse()
const directory='../lagoon/records/'
const logPath=file=>directory+file.slice(11,-3)+'.json'
const read=file=>fs.existsSync(file)?fs.readFileSync(file,'utf8'):null
const original=file=>['genes','clean'].includes(file.slice(11,-3))
function post(file){
 const raw=read('posts/'+file),log=read(logPath(file))
 const [meta,...rest]=raw.split('\n')
 const version=createHash('sha256').update(raw+'\0'+(log||'')).digest('hex')
 return {file,...JSON.parse(meta),md:rest.join('\n').trim(),version,turns:log?JSON.parse(log):null,original:original(file)&&!!log}
}
function check(data,prior){
 const {turns,md,title,category,tags,intro,note}=data
 if(![title,category].every(s=>typeof s==='string'&&s.trim())||![md,intro,note].every(s=>typeof s==='string'))throw Error('请补全标题和分类。')
 if(!Array.isArray(tags)||![...tags,category].every(t=>typeof t==='string'&&/^[\p{L}\p{N}_-]{1,36}$/u.test(t)))throw Error('分类与标签可用文字、数字、横线或下划线，每个最多 36 个字。')
 if(!turns&&!md.trim())throw Error('请先写下正文。')
 if(prior&&!!prior.turns!==!!turns)throw Error('当前文章的类型发生了变化，请刷新页面。')
 if(!turns)return
 if(!Array.isArray(turns)||!turns.length||turns.some(r=>!Array.isArray(r)||r.length!==2||!r.every(s=>typeof s==='string'&&s.trim())))throw Error('每轮需要一个问题和一个回答。')
 if(prior?.original){
  if(!isDeepStrictEqual(prior.turns,turns))throw Error('这份记录保留了原始对话，可在下方另写随笔。')
 }else if(turns.some(row=>row.some(s=>/[\ue200-\ue20f]|:chatgpt-content-reference\{/.test(s))))throw Error('这份记录中有未展开的图片或引用，请用 Markdown 链接补齐后再保存。')
}
const build=()=>execFileSync(process.execPath,['build.js'],{stdio:'pipe',timeout:90000})
function restore(file,body){
 if(body==null)fs.rmSync(file,{force:true})
 else fs.writeFileSync(file,body)
}
function update(data){
 const {file,version,remove,md,title,category,tags,intro,note,turns}=data
 if(typeof file!=='string'||!/^\d{4}-\d\d-\d\d-[a-z0-9-]{1,96}\.md$/.test(file)||isNaN(Date.parse(file.slice(0,10)))||new Date(file.slice(0,10)).toISOString().slice(0,10)!==file.slice(0,10))throw Error('请检查日期和网址。')
 const f='posts/'+file,log=logPath(file),old=read(f),oldLog=read(log),prior=old?post(file):null
 if(prior?prior.version!==version:version||remove)throw Error('这份内容已经改过，请先保留你的修改，再刷新页面。')
 if(!prior&&(oldLog!==null||files().some(x=>x.slice(11)===file.slice(11))))throw Error('网址已存在，请换一个。')
 if(!remove)check(data,prior)
 const diagrams=new Set(fs.readdirSync(directory))
 try{
  if(remove){
   fs.unlinkSync(f)
   if(oldLog!=null)fs.unlinkSync(log)
  }else{
   fs.writeFileSync(f,JSON.stringify({title,category,tags:[...new Set(tags)],intro,note})+'\n\n'+md.trim()+'\n')
   if(turns&&!isDeepStrictEqual(prior?.turns,turns))fs.writeFileSync(log,JSON.stringify(turns)+'\n')
  }
  build()
 }catch(error){
  restore(f,old);restore(log,oldLog)
  for(const file of fs.readdirSync(directory))if(!diagrams.has(file)&&/^(flow|svg)-[a-f0-9]{12}\.svg$/.test(file))fs.unlinkSync(directory+file)
  build()
  const cause=error.stderr?.toString().match(/^(?:Error|ParseError|SyntaxError): (.+)$/m)?.[1]
  throw Error('生成失败，已还原上次保存的文件。'+(cause?cause.slice(0,180):'请检查公式、图表和 Markdown。'))
 }
}
http.createServer(async(req,res)=>{
 res.setHeader('X-Frame-Options','DENY')
 res.setHeader('Cache-Control','no-store')
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Cross-Origin-Resource-Policy','same-origin')
 res.setHeader('Content-Type','application/json;charset=utf-8')
 if(req.headers.host!==address){res.writeHead(403);return res.end()}
 try{
  if(req.method==='GET'&&req.url==='/'){
   res.setHeader('Content-Type','text/html;charset=utf-8')
   return res.end(fs.readFileSync('editor.html'))
  }
  if(req.method==='GET'&&req.url==='/lagoon/ning.webp'){
   res.setHeader('Content-Type','image/webp')
   return res.end(fs.readFileSync('..'+req.url))
  }
  if(req.method==='GET'&&req.url==='/posts')return res.end(JSON.stringify(files().map(post)))
  if(req.url!=='/posts'||req.method!=='POST'||req.headers.origin!=='http://'+address||req.headers['content-type']!=='application/json'){
   res.writeHead(403);return res.end()
  }
  let raw=''
  req.setEncoding('utf8')
  for await(const chunk of req){raw+=chunk;if(raw.length>4000000)throw Error('单篇内容过长，请分篇保存。')}
  update(JSON.parse(raw))
  res.end(JSON.stringify({ok:true}))
 }catch(e){res.writeHead(400);res.end(JSON.stringify({error:e.message}))}
}).listen(49232,'127.0.0.1',()=>console.log('本地写作台 http://'+address))

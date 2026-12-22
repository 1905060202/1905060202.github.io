import http from 'node:http'
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const address='127.0.0.1:49232'
const files=()=>fs.readdirSync('posts').filter(f=>f.endsWith('.md')).sort().reverse()
function post(file){
 const raw=fs.readFileSync('posts/'+file,'utf8')
 const [meta,...rest]=raw.split('\n')
 return {file,...JSON.parse(meta),md:rest.join('\n').trim(),version:createHash('sha256').update(raw).digest('hex')}
}
http.createServer(async(req,res)=>{
 res.setHeader('X-Frame-Options','DENY')
 res.setHeader('Cache-Control','no-store')
 res.setHeader('Content-Type','application/json;charset=utf-8')
 if(req.headers.host!==address){res.writeHead(403);return res.end()}
 try{
  if(req.method==='GET'&&req.url==='/'){
   res.setHeader('Content-Type','text/html;charset=utf-8')
   return res.end(fs.readFileSync('editor.html'))
  }
  if(req.method==='GET'&&req.url==='/posts')return res.end(JSON.stringify(files().map(post)))
  if(req.url!=='/posts'||req.method!=='POST'||req.headers.origin!=='http://'+address||req.headers['content-type']!=='application/json'){
   res.writeHead(403);return res.end()
  }
  let raw=''
  req.setEncoding('utf8')
  for await(const chunk of req){raw+=chunk;if(raw.length>500000)throw Error('文章过长')}
  const {file,version,remove,md,title,category,tags,intro,note}=JSON.parse(raw)
  if(!/^\d{4}-\d\d-\d\d-[a-z0-9-]+\.md$/.test(file)||isNaN(Date.parse(file.slice(0,10)))||new Date(file.slice(0,10)).toISOString().slice(0,10)!==file.slice(0,10))throw Error('请检查日期和网址')
  const f='posts/'+file,old=files().includes(file)?fs.readFileSync(f):null
  if(old?post(file).version!==version:version||remove)throw Error('文章已被修改，请刷新后重试')
  if(!old&&files().some(x=>x.slice(11)===file.slice(11)))throw Error('网址已存在')
  if(remove){
   fs.unlinkSync(f)
  }else{
   if(![md,title,category].every(s=>typeof s==='string'&&s.trim())||![...tags,category].every(t=>/^[\p{L}\p{N}_-]{1,36}$/u.test(t)))throw Error('请填写标题和正文，分类与标签可用文字、数字、横线或下划线')
   fs.writeFileSync(f,JSON.stringify({title,category,tags,intro,note})+'\n\n'+md.trim()+'\n')
  }
  try{execFileSync(process.execPath,['build.js'],{stdio:'pipe'})}
  catch(err){
   if(old)fs.writeFileSync(f,old);else fs.unlinkSync(f)
   execFileSync(process.execPath,['build.js'])
   throw Error('未能生成页面，已还原文章')
  }
  res.end(JSON.stringify({ok:true}))
 }catch(e){res.writeHead(400);res.end(JSON.stringify({error:e.message}))}
}).listen(49232,'127.0.0.1',()=>console.log('本地写作台 http://'+address))

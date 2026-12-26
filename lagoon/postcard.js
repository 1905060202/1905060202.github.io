import qrcode from './qr.js'

// Wrap at grapheme boundaries, moving closing punctuation to the preceding line.
function lines(ctx,content,max,n){
 const words=content.replace(/\s+/gu,' ').trim()
 const parts=typeof Intl.Segmenter==='function'?Array.from(new Intl.Segmenter('zh',{granularity:'grapheme'}).segment(words),r=>r.segment):Array.from(words)
 const rows=[]
 let line=''
 for(const part of parts){
  if(ctx.measureText(line+part).width>max&&line&&!/^[，。？、；：！）》】」”’!?,.]/.test(part)){
   rows.push(line.trim())
   if(rows.length===n){rows[n-1]=Array.from(rows[n-1]).slice(0,-1).join('')+'…';return rows}
   line=''
  }
  line+=part
 }
 if(line.trim())rows.push(line.trim())
 return rows
}
function matrix(ctx,url,ink,x,y){
 const code=qrcode(0,'M')
 code.addData(url);code.make()
 const n=code.getModuleCount(),size=Math.floor(160/n)
 ctx.fillStyle='#fff'
 ctx.fillRect(x-92,y-92,184,184)
 ctx.fillStyle=ink
 for(let row=0;row<n;row++)for(let col=0;col<n;col++){
  if(code.isDark(row,col))ctx.fillRect(Math.round(x-size*n*.5)+size*col,Math.round(y-size*n*.5)+size*row,size,size)
 }
}
function stamp(ctx,date,x,y,color){
 ctx.save()
 ctx.translate(x,y);ctx.rotate(-.19)
 ctx.strokeStyle=ctx.fillStyle=color;ctx.lineWidth=2
 for(const r of [92,83]){ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.stroke()}
 ctx.beginPath();ctx.moveTo(-95,-23);ctx.lineTo(95,-23);ctx.moveTo(-95,23);ctx.lineTo(95,23);ctx.stroke()
 ctx.font='700 22px sans-serif';ctx.textAlign='center';ctx.fillText('小 宁 岛',0,-39)
 ctx.font='bold 21px ui-monospace,monospace';ctx.fillText(date,0,8)
 ctx.beginPath()
 for(let i=-46;i<=46;i++)ctx.lineTo(i,49+5*Math.sin(i/9))
 ctx.stroke()
 ctx.restore()
}
export async function drawCard({image,quote,title,date,url,night,source,accent}){
 const cv=document.createElement('canvas')
 cv.width=1200;cv.height=1440
 const ctx=cv.getContext('2d'),font='-apple-system,"PingFang SC","Microsoft YaHei",sans-serif'
 const ink=night?'#fcf7ef':'#23313b',muted=night?'#cedddd':'#586870'
 ctx.fillStyle=night?'#14242e':'#fffcf4';ctx.fillRect(0,0,cv.width,cv.height)
 // The source stays in this browser. Its right half carries the subject.
 await image.decode()
 const w=1104,h=622,iw=image.naturalWidth,ih=image.naturalHeight
 const scale=Math.max(w/iw,h/ih)
 ctx.drawImage(image,(iw-w/scale)*.87,(ih-h/scale)*.48,w/scale,h/scale,48,48,w,h)
 ctx.fillStyle=ink
 let fontSize=56,rows
 do{
  ctx.font='650 '+fontSize+'px '+font
  rows=lines(ctx,title,1000,2);fontSize-=3
 }while(rows.length>1&&fontSize>=41)
 rows.forEach((line,i)=>ctx.fillText(line,76,771+i*62,1054))
 const offset=rows.length===2?57:0
 ctx.fillStyle=night?'#d6e2e6':'#394951'
 let size=42
 do{
  ctx.font='400 '+size+'px '+font
  rows=lines(ctx,quote,1008,6)
  size-=2
 }while(rows.length>4&&size>=34)
 const limit=offset?4:5
 rows=lines(ctx,quote,1008,limit)
 rows.forEach((line,i)=>ctx.fillText(line,78,862+offset+i*60,1042))
 ctx.font='500 26px '+font;ctx.fillStyle=muted
 ctx.fillText(source,78,1176,1036)
 ctx.strokeStyle=night?'#46565f':'#d6d6ca';ctx.lineWidth=2
 ctx.setLineDash([8,9]);ctx.beginPath();ctx.moveTo(74,1210);ctx.lineTo(1125,1210);ctx.stroke();ctx.setLineDash([])
 ctx.font='650 32px '+font;ctx.fillStyle=ink;ctx.fillText('胡小宁的博客',78,1306)
 ctx.fillStyle=muted;ctx.font='400 27px '+font;ctx.fillText('1905060202.github.io',78,1356)
 stamp(ctx,date.replaceAll('-','.'),788,1320,night?'#ffaf84':accent)
 matrix(ctx,url,'#14222d',1030,1322)
 return new Promise((resolve,reject)=>cv.toBlob(file=>file?resolve(file):reject(Error('PNG')),'image/png'))
}

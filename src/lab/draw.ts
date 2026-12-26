export type Color=[number,number,number]
type Context=CanvasRenderingContext2D
export const clamp=(n:number)=>Math.max(0,Math.min(1,n))
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
const blend=(a:Color,b:Color,t:number):Color=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)]
const rgb=(c:Color,opacity=1)=>'rgba('+c.map(Math.round).join(',')+','+clamp(opacity)+')'
const fract=(n:number)=>n-Math.floor(n)
const hash=(x:number)=>fract(Math.sin(x*83.4243+2.722)*4856.7326)
const noise=(x:number)=>{
  const f=fract(x)
  return mix(hash(Math.floor(x)),hash(Math.ceil(x)),f*f*(3-2*f))
}
function phase(day:Color,sunset:Color,night:Color,t:number){
  return t<.53?blend(day,sunset,t/.53):blend(sunset,night,(t-.53)/.47)
}

export function drawSunset(ctx:Context,w:number,h:number,t:number,time:number){
  const top=phase([48,143,207],[93,70,145],[6,11,30],t)
  const middle=phase([147,202,237],[254,138,104],[43,53,95],t)
  const horizon=phase([235,242,235],[255,216,143],[93,96,149],t)
  const base=phase([35,110,157],[111,61,98],[5,11,28],t)
  const land=phase([42,92,119],[75,44,78],[12,20,42],t)
  const sy=h*(.13+t*.67),sx=w*(.41+t*.18),size=Math.min(h,w)*(.077+.065*t)
  const waterline=h*.661
  const sky=ctx.createLinearGradient(0,0,0,waterline)
  sky.addColorStop(0,rgb(top));sky.addColorStop(.74,rgb(middle));sky.addColorStop(1,rgb(horizon))
  ctx.fillStyle=sky;ctx.fillRect(0,0,w,h)
  for(let i=0;i<115;i++){
    ctx.fillStyle=rgb([255,250,225],clamp((t-.58)*2.7)*(.63+.32*Math.cos(i+time)))
    const r=hash(i*3.23)*1.8
    ctx.fillRect(hash(i+1)*w,hash(2*i)*h*.54,r,r)
  }
  const moonAmount=clamp((t-.72)*4)
  if(moonAmount>0){
    ctx.fillStyle=rgb([245,236,210],moonAmount)
    ctx.beginPath();ctx.arc(w*.72,h*(.47-.29*moonAmount),size*.26,0,Math.PI*2);ctx.fill()
  }

  ctx.save()
  ctx.beginPath();ctx.rect(0,0,w,waterline);ctx.clip()
  const glow=ctx.createRadialGradient(sx,sy,0,sx,sy,size*3.7)
  const sun=clamp((.96-t)*4.7)
  glow.addColorStop(0,rgb([255,253,205],sun))
  glow.addColorStop(.24,rgb([255,234,149],sun*.72))
  glow.addColorStop(.55,rgb([255,156,91],sun*.2))
  glow.addColorStop(1,rgb(horizon,0))
  ctx.fillStyle=glow;ctx.fillRect(0,0,w,waterline)
  ctx.fillStyle=rgb([255,250,210],sun)
  ctx.beginPath();ctx.arc(sx,sy,size,0,Math.PI*2);ctx.fill()
  for(let i=0;i<36;i++){
    const x=(hash(14*i+.2)*w+time*w*.003)%w, y=h*(.25+.35*hash(i+21))
    ctx.beginPath()
    ctx.ellipse(x,y,hash(i+14)*.162*w,.0017*h*(.5+2*hash(i+11)),-.04,0,Math.PI*2)
    ctx.fillStyle=rgb(middle,.12*sun)
    ctx.fill()
  }
  for(let row=0;row<5;row++){
    ctx.fillStyle=rgb(blend(horizon,land,.35+row*.16))
    ctx.beginPath();ctx.moveTo(0,waterline)
    for(let i=0;i<=620;i++){
      const x=i/620,offset=row*13
      const valley=Math.pow(Math.abs(2*x-1),1.3)
      const hills=noise(x*8+offset)+.48*noise(x*26+offset)+.19*noise(x*74+offset)+.07*noise(x*165+offset)+.035*noise(x*310+offset)
      const ridge=(.049+valley*(.189-row*.021))*(.52+hills*.65)-.038*row-.04
      ctx.lineTo(x*w,waterline-h*Math.max(0,ridge))
    }
    ctx.lineTo(w,waterline);ctx.closePath();ctx.fill()
  }
  ctx.restore()
  const sea=ctx.createLinearGradient(0,waterline,0,h)
  sea.addColorStop(0,rgb(blend(horizon,base,.3)));sea.addColorStop(1,rgb(base))
  ctx.fillStyle=sea;ctx.fillRect(0,waterline,w,h-waterline+1)
  for(let i=0;i<1050;i++){
    const y=hash(i*4.03),depth=y*y,motion=time*(1.3+hash(i)*.8)
    const x=hash(i*4.34)*w+w*.014*Math.sin(motion+i)
    const b=1+depth*6,len=(hash(i*.42)+.18)*w*.011*b
    const crest=hash(i+.4)>.48
    ctx.fillStyle=rgb(crest?horizon:land,(.026+.27*hash(i*9.12))*(.81+.17*Math.cos(motion)))
    ctx.fillRect(x,waterline+depth*h*.34,len,h*.00046*b+.4)
  }
  for(let i=0;i<240;i++){
    const d=hash(i*15.84)
    const x=sx+(hash(i*7+.31)-.5)*size*(1.62+d*.91)+Math.sin(time*2+i)*size*.2
    const len=(.06+hash(i +4.6)*.61)*size
    ctx.fillStyle=rgb([255,236,162],sun*(1.1-d)*(.67+.28*Math.cos(i+2*time)))
    ctx.fillRect(x-len/2,waterline+d*(h-waterline),len,h*(.0009+.0024*d))
  }
}

export function drawPour(ctx:Context,w:number,h:number,level:number,time:number,impulse:number,gauge=false){
  const top=h*(1-level)
  const foam=Math.sin(Math.PI*level)**.4
  const size=Math.min(w,h)
  const color=gauge?'#ff5322':'#453ceb'
  const paper=gauge?'#17191e':'#ede8d9'
  const caption=Math.round(level*100)+'%'
  function text(color:string){
    if(gauge)return
    ctx.fillStyle=color
    ctx.font='600 '+Math.min(w*.34,h*.45)+'px Inter, sans-serif'
    ctx.textAlign='center'
    ctx.textBaseline='middle'
    ctx.letterSpacing='-'+(size*.021)+'px'
    ctx.fillText(caption,w*.49,h*.52)
    ctx.letterSpacing='0px'
  }
  ctx.fillStyle=paper;ctx.fillRect(0,0,w,h);text(color)
  const wave=(x:number)=>{
    const horizontal=x/w,dx=horizontal-.69
    return top+foam*h*((.019+.035*Math.abs(impulse))*Math.sin(horizontal*9+time*2)
      +.012*Math.cos(horizontal*5.5-time*3.1)+.009*Math.sin(horizontal*19+time*1.42)
      +Math.sin(horizontal*32+time*3.8)*impulse*.014
      +.059*impulse*Math.exp(-(dx*dx)*210)-impulse*.079* Math.exp(-Math.abs(dx)*18))
  }
  ctx.beginPath()
  ctx.moveTo(0,h+1)
  for(let i=0;i<=180;i++)ctx.lineTo(i*w/180,wave(i*w/180))
  ctx.lineTo(w,h+1)
  ctx.closePath()
  const active=clamp(impulse*2.6)
  if(active>.005){
    const cx=w*.69
    const r=(.013+.019*active)*w*active
    const y=wave(cx)
    ctx.moveTo(cx-r,-2)
    ctx.bezierCurveTo(cx-r,y*.66,cx-r*.5,y-r,cx-3*r,y+r*.8)
    ctx.lineTo(cx-3*r,y+r*4)
    ctx.lineTo(cx+3*r,y+r*4)
    ctx.lineTo(cx+3*r,y+r*.8)
    ctx.bezierCurveTo(cx+r*.5,y-r,cx+r,y*.65,cx+r,-2)
    ctx.closePath()
    for(let i=0;i<11;i++){
      const f=fract(time*1.7+hash(i+.1))
      const dx=(hash(i+2)-.5)*w*.37*f
      const dy=-Math.sin(Math.PI*f)*h*.157*active*(.15+hash(i))
      const radius=active*size*(.005+.008*hash(i*.37))
      ctx.moveTo(cx+dx+radius,y+dy)
      ctx.arc(cx+dx,y+dy,radius,0,2*Math.PI)
    }
  }
  ctx.save()
  ctx.clip()
  const paint=ctx.createLinearGradient(0,top-h*.03,0,h)
  paint.addColorStop(0,gauge?'#ff9353':'#574cff');paint.addColorStop(.17,color);paint.addColorStop(1,gauge?'#cd2905':'#2316b2')
  ctx.fillStyle=paint;ctx.fillRect(0,0,w,h)
  text(paper)
  for(let j=0;j<38;j++){
    const a=hash(j*12.94),b=fract(time*.073+hash(j))
    const rad=(.12+hash(j+1))*size*.006
    ctx.beginPath();ctx.arc(a*w,h*(1-b)+top*b-rad,rad,0,Math.PI*2)
    ctx.fillStyle='rgba(255,255,255,.2)';ctx.fill()
  }
  ctx.restore()
}

import {fracture} from '../lab/fracture.ts'

export const LOADING_MS=2000
export const REVEAL_MS=1500
const tau=Math.PI*2
const unit=(n:number)=>Math.min(1,Math.max(0,n))

// Use one clock for both phases, even if a frame arrives late or an asset is slow.
export function openingTime(ms:number){
  const load=unit(ms/LOADING_MS)
  const shatter=unit((ms-LOADING_MS)/REVEAL_MS)
  return {load,shatter,done:shatter===1}
}

type Clock=Pick<Window,'performance'|'requestAnimationFrame'|'cancelAnimationFrame'|'setTimeout'|'clearTimeout'>

// A throttled display may not repaint at either boundary. Timers still release the
// homepage and its controls on schedule. Neither timer starts a second animation.
export function playOpening(paint:(phase:ReturnType<typeof openingTime>,elapsed:number)=>void,done:()=>void,clock:Clock=window){
  const start=clock.performance.now()
  let frame=0,stopped=false,hit=false
  const impact=clock.setTimeout(()=>{
    if(hit||stopped)return
    clock.cancelAnimationFrame(frame)
    tick(LOADING_MS)
  },LOADING_MS)
  const deadline=clock.setTimeout(finish,LOADING_MS+REVEAL_MS)
  function stop(){
    stopped=true
    clock.cancelAnimationFrame(frame)
    clock.clearTimeout(impact)
    clock.clearTimeout(deadline)
  }
  function finish(){
    if(stopped)return
    stop()
    done()
  }
  function tick(minimum=0){
    if(stopped)return
    const elapsed=Math.max(minimum,clock.performance.now()-start)
    const phase=openingTime(elapsed)
    if(phase.done){finish();return}
    hit=phase.load===1
    paint(phase,elapsed)
    frame=clock.requestAnimationFrame(()=>tick())
  }
  tick()
  return stop
}

// Project a twisted bundle of orbiting filaments into the opening screen.
function lines(ctx:CanvasRenderingContext2D, progress:number, radius:number, seconds:number){
  const t=seconds*2.45
  const loops=48, count=136
  const end=unit(1-(progress-.84)*5)
  const spin=-.42+.4*Math.sin(t*.64)
  const burst=1-.31*progress**6
  const sc=radius*(.74+.26*unit(progress*3.5))*burst
  const dx=Math.cos(spin),dy=Math.sin(spin)
  const stretch=Math.cos(t*1.32)*.16+.78
  ctx.save()
  ctx.globalCompositeOperation='lighter'
  const glow=ctx.createRadialGradient(0,0,0,0,0,sc*1.65)
  glow.addColorStop(0,'#fe3a0010')
  glow.addColorStop(.57,'#ff420025')
  glow.addColorStop(1,'#ff2d0000')
  ctx.fillStyle=glow
  ctx.fillRect(-sc*2,-sc*2,sc*4,sc*4)
  for(let i=0;i<loops;i++){
    const a=i/(loops-1), shift=a*3.1-t*.54
    ctx.beginPath()
    for(let j=0;j<=count;j++){
      const angle=tau*j/count+t*.14
      const torsion=angle*3+shift+t*1.22
      const r=.92+Math.cos(torsion)*.185+Math.sin(angle*2-shift)*.085+a*.12
      const z=Math.sin(torsion)*.34+Math.cos(angle*2+shift)*.13
      const k=sc/(1-z*.32)
      const x=r*Math.cos(angle)
      const y=r*Math.sin(angle)*stretch+z*.42
      ctx.lineTo(k*(x*dx-y*dy),k*(x*dy+y*dx))
    }
    ctx.closePath()
    const bright=i%13===0
    ctx.lineWidth=(bright?1.35:.7)*Math.max(.8,radius/250)
    ctx.strokeStyle=a>.7?'#ffdfbc':a>.44?'#ff571a':'#ff2800'
    ctx.globalAlpha=(bright?.84:(a>.7?.24:.41))*(.56+.44*end)
    ctx.stroke()
  }
  for(let i=0;i<100;i++){
    const a=i*13.457+t*(i%2===0?.42:-.24)
    const r=sc*(1.06+.55*((i*31)%45)/45)
    ctx.beginPath()
    ctx.arc(r*Math.cos(a),r*Math.sin(a)*.93,i%10===0?1.65:.91,0,tau)
    ctx.fillStyle=i%5===0?'#ffac8b':'#ff4e22'
    ctx.globalAlpha=.24+.62*Math.sin(2*t+i)**2
    ctx.fill()
  }
  ctx.restore()
}

/** Copy the final frame once and split it using the same radial mesh as Glass shatter. */
function breakScreen(canvas:HTMLCanvasElement,ctx:CanvasRenderingContext2D){
  const w=canvas.width,h=canvas.height
  const copy=document.createElement('canvas')
  copy.width=w;copy.height=h
  copy.getContext('2d')!.drawImage(canvas,0,0)
  const ink=ctx.createPattern(copy,'no-repeat')!
  const pieces=fracture(.5,.5,w/h).map(({vertices,center:[x,y],random:[a,b,c]})=>{
    const shape=new Path2D()
    for(const [u,v] of vertices)shape.lineTo(u*w,v*h)
    shape.closePath()
    const dx=(x-.5)*w,dy=(y-.5)*h
    const distance=Math.hypot(dx,dy)/Math.hypot(w,h)
    return {shape,x:x*w,y:y*h,a,b,c,delay:.35*distance+.078*a,angle:Math.atan2(dy,dx)+(b-.5)*.28}
  })
  ctx.setTransform(1,0,0,1,0,0)
  return (time:number)=>{
    ctx.clearRect(0,0,w,h)
    for(const {shape,x,y,a,b,c,angle,delay} of pieces){
      const p=unit((time-delay)/(1-delay))
      // The impact propagates outwards. Heavy shards tumble and fall behind the faster pieces.
      const speed=.26+.74*c
      const travel=(.30*p+.70*p*p)*speed
      const dist=Math.hypot(w,h)*travel*.69
      const flip=(.56+b*4.6)*p
      const glint=Math.pow(Math.abs(Math.sin(flip)),10)
      const opacity=1-unit((p-.60-speed*.08)/(.40-speed*.08))
      ctx.save()
      ctx.translate(x+dist*Math.cos(angle),y+dist*Math.sin(angle)+h*(p*p*.46-p*.09))
      ctx.rotate((a-.5)*p*4.4)
      ctx.scale(Math.cos(flip)*(1+.32*p),1+.51*p)
      ctx.translate(-x,-y)
      ctx.globalAlpha=opacity
      ctx.fillStyle=ink
      ctx.fill(shape)
      if(p>0){
        ctx.globalAlpha=opacity*(.24*glint+.052*Math.sin(p*Math.PI))
        ctx.fillStyle=c>.7?'#ff854e':'#d3e4fa'
        ctx.fill(shape)
        ctx.globalAlpha=opacity*(.53+.43*glint)
      }
      ctx.strokeStyle=p===0?'#090a0c':b>.65?'#ff905f':'#e8f3ff'
      ctx.lineWidth=p===0?1.25:.65+glint*1.5
      ctx.stroke(shape)
      ctx.restore()
    }
  }
}

export function opening(canvas:HTMLCanvasElement, digits:HTMLElement, progress:HTMLElement, reveal:()=>void, done:()=>void){
  const ctx=canvas.getContext('2d')
  if(!ctx){done();return ()=>{}}
  const logo=new Path2D('M9 1h13c11 0 16 7 13 17C32 28 24 33 14 33H0L6 12h9l-4 13h5c5 0 9-3 10-8 2-5-1-8-6-8H7z M32 1h20c9 0 13 5 11 12-1 5-5 9-11 10l6 10H47l-8-16h10c3 0 5-2 5-5 0-2-1-3-4-3H38c-1-3-3-6-6-8ZM29 33c4-2 8-8 9-13l6 13z')
  const w=canvas.clientWidth,h=canvas.clientHeight
  const ratio=Math.min(devicePixelRatio,1.6,1800/Math.max(w,h))
  canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)
  const radius=Math.min(w*.31,h*.269,340)
  const nums=Array.from(digits.children) as HTMLElement[]
  let drawPieces:ReturnType<typeof breakScreen>|undefined
  return playOpening(({load:p,shatter},elapsed)=>{
    if(!drawPieces){
      const amount=100*(1-(1-p)**1.36)
      progress.style.scale=String(amount*.01)+' 1'
      nums.forEach((d,i)=>{
        const unit=10**(2-i),whole=Math.floor(amount/unit)
        const fraction=Math.max(0,amount-(whole+1)*unit+1)
        d.style.transform='translateY(-'+(whole%10+fraction)+'em)'
      })
      const c=ctx!
      c.setTransform(ratio,0,0,ratio,0,0)
      c.fillStyle='#090a0c'
      c.fillRect(0,0,w,h)
      c.translate(w/2,h/2)
      lines(c,p,radius,elapsed*.001)
      const sc=radius*(.56+.24*unit(p*4)+.42*p**9)/64
      c.scale(sc,sc)
      c.translate(-32,-17)
      c.fillStyle='#faf7f1'
      c.fill(logo)
      if(p>=1){
        drawPieces=breakScreen(canvas,c)
        reveal()
      }
    }
    if(drawPieces)drawPieces(shatter)
  },done)
}

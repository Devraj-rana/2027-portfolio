import type {FlightFrame} from './flight'
import {seeds} from './points'

// Smooth, deterministic value noise for the distant dust. This is computed
// only once at a small resolution and moved as a separate parallax layer.
export function paintDust(canvas:HTMLCanvasElement){
  const ctx=canvas.getContext('2d')
  if(!ctx)return
  const w=canvas.width=800,h=canvas.height=480
  const data=ctx.createImageData(w,h)
  const lattice=new Float32Array(65536)
  let state=472303
  for(let i=0;i<lattice.length;i++){
    state=Math.imul(1664525,state)+1013904223|0
    lattice[i]=(state>>>0)/4294967296
  }
  const noise=(x:number,y:number)=>{
    const a=Math.floor(x),b=Math.floor(y)
    let tx=x-a,ty=y-b
    tx=tx*tx*(3-2*tx)
    ty=ty*ty*(3-2*ty)
    const k=(a+(b<<8))&65535
    return ((1-tx)*lattice[k]+tx*lattice[(k+1)&65535])*(1-ty)+
      ((1-tx)*lattice[(k+256)&65535]+tx*lattice[(k+257)&65535])*ty
  }
  for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++){
    const x=i/w,y=j/h
    const arc=y+.48*x-.48+.13*noise(x*3,y*4)
    let px=x*5,py=arc*6,v=0
    for(let f=0,amp=.55;f<7;f++,amp*=.57){
      v+=amp*noise(px+9.12,py+3.78)
      const u=px
      px=1.74*u+1.22*py
      py=1.74*py-1.22*u
    }
    const mist=Math.max(0,v-.30)**2
    const power=mist*(Math.exp(-13*arc*arc)*.82+.20)*Math.min(1,(.96-y)*2.)
    const glint=power*noise(x*5,y*5)*Math.exp(-26*(x-.79)**2)
    data.data[k++]=power*91+glint*172
    data.data[k++]=power*151+glint*70
    data.data[k++]=power*250+glint*32
    data.data[k++]=255
  }
  ctx.putImageData(data,0,0)
}

// Use the same camera when WebGL2 is missing or the graphics context is lost.
// Keep the name, links and DR vector in the DOM in this mode.
export function basicSky(canvas:HTMLCanvasElement){
  const ctx=canvas.getContext('2d')
  if(!ctx)return
  const stars=seeds(1250)
  let w=1,h=1
  return {
    resize(width:number,height:number){
      w=width;h=height
      const scale=Math.min(devicePixelRatio,1.4,Math.sqrt(1600000/(w*h)))
      canvas.width=Math.round(w*scale)
      canvas.height=Math.round(h*scale)
      ctx.setTransform(scale,0,0,scale,0,0)
    },
    draw(f:FlightFrame,t:number,mx:number,my:number,day:boolean){
      const p=f.place
      ctx.clearRect(0,0,w,h)
      ctx.fillStyle=day?'#14385a':'#deefff'
      ctx.strokeStyle=day?'#397bae':'#aad9ff'
      const cx=w*(.5+.028*mx),cy=h*(.5-.039*my)
      for(let i=0;i<stars.length;i+=4){
        const z=(stars[i]+t*.021+p*.4)%1
        const radius=z*z+.04,angle=stars[i+1]*6.283185
        const dx=Math.cos(angle)*radius*w,dy=Math.sin(angle)*radius*h
        ctx.globalAlpha=(.2+.68*stars[i+2])*Math.sin(Math.PI*z)
        const size=1+z*stars[i+3]*2
        ctx.fillRect(cx+dx,cy+dy,size,size)
        if(f.speed>.1&&i%12===0){
          const trail=1-f.speed*.27
          ctx.beginPath()
          ctx.moveTo(cx+dx,cy+dy)
          ctx.lineTo(cx+trail*dx,cy+trail*dy)
          ctx.stroke()
        }
      }
      ctx.fillStyle=day?'#1769a0':'#8fd4ff'
      for(let row=0;row<48;row++){
        const depth=((row/48+t*.025+p*.69)%1)**2
        const size=.9+depth*1.32
        ctx.globalAlpha=.56-.26*depth
        for(let i=0;i<164;i++){
          const x=(i/163-.5)*(1.18+depth*.75)
          const crest=.04*Math.sin(x*8+t+depth*7)+.02*Math.cos(13*x-t*.4-depth*5)
          const y=h*(.64+.41*depth+crest-my*.017)
          ctx.fillRect(cx+x*w,y,size,size)
        }
      }
      ctx.globalAlpha=.55
      for(let i=0;i<stars.length;i+=4){
        const u=(stars[i]+t*.021)%1
        const y=.218+.067*Math.sin(u*7+t*.5+p)+.046*(stars[i+1]-.5)*Math.cos(9*u-t)
        ctx.fillRect(u*w,(y-my*.029)*h,1.5,1.5)
      }
      ctx.globalAlpha=1
    }
  }
}

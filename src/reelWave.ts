// A ribbon of light. Each contour is projected from a tilted loop in 3D.
// Sample from the reel clock so a seek reproduces exactly the same shape.
export function lightRibbon(canvas:HTMLCanvasElement){
  const ctx=canvas.getContext('2d')
  if(!ctx)return ()=>{}
  let w=0,h=0
  function resize(){
    const scale=Math.min(devicePixelRatio,1.5,1900/Math.max(canvas.clientWidth,canvas.clientHeight,1))
    w=canvas.width=Math.round(canvas.clientWidth*scale)
    h=canvas.height=Math.round(canvas.clientHeight*scale)
  }
  resize()
  const tau=Math.PI*2
  const steps=144
  const points=Array.from({length:steps+1},(_,i)=>{
    const a=tau*i/steps
    return {x:Math.cos(a),y:Math.sin(a),c:Math.cos(a*3),s:Math.sin(a*3)}
  })
  return (seconds:number,tint:string,title:boolean,redraw=false)=>{
    if(redraw)resize()
    if(!w||!h)return
    ctx.clearRect(0,0,w,h)
    const portrait=w<h
    const radius=title?Math.max(w*.57,h*.49):portrait?w*.57:Math.min(w*.41,h*.72)
    const centerX=w*(title||portrait ? .5 : .727)
    const centerY=h*(title ? .51 : portrait ? .57 : .49)
    const time=seconds*.92
    const spin=.32*Math.sin(time*.73)-.33
    const rotation=Math.cos(spin),slope=Math.sin(spin)
    const incline=title ? .58 : 1.04
    const lines=w<820?30:44
    ctx.lineWidth=Math.max(.75,w/1550)
    ctx.globalCompositeOperation='lighter'
    for(let line=0;line<lines;line++){
      const f=line/(lines-1)
      const phase=time+f*2.7
      const sin=Math.sin(phase),cos=Math.cos(phase)
      const tilt=incline+.33*Math.sin(time*.39+f*2)
      const cy=Math.cos(tilt),sy=Math.sin(tilt)
      const wave=.19+f*.085
      ctx.strokeStyle=line%11===0?'#fff3e5':tint
      ctx.globalAlpha=(title ? .9 : .55)*(line%11===0 ? .42 : .12+.36*Math.sin(Math.PI*f)**2)
      ctx.beginPath()
      for(const p of points){
        const bend=p.s*cos+p.c*sin
        const r=.82+f*.27+wave*(p.c*cos-p.s*sin)
        const z=wave*bend+(f-.5)*.37
        const depth=3.2/(3.2-p.y*r*cy-z*sy)
        const x=p.x*r*depth,y=(p.y*r*sy-z*cy)*depth
        ctx.lineTo(centerX+radius*(x*rotation-y*slope),centerY+radius*(x*slope+y*rotation))
      }
      ctx.closePath()
      ctx.stroke()
    }
  }
}

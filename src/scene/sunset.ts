// Render a seeded sky once per resize. The orbit, glints and tidal reflection
// share this texture, so the scene needs neither a video nor a second WebGL context.
type Paint=CanvasRenderingContext2D
const tau=Math.PI*2
function gradient(c:Paint,x:number,y:number,r:number,stops:[number,string][]){
  const fill=c.createRadialGradient(x,y,0,x,y,r)
  for(const [at,color] of stops)fill.addColorStop(at,color)
  c.fillStyle=fill
  c.fillRect(x-r,y-r,r*2,r*2)
}

function skyTexture(radius:number){
  const image=document.createElement('canvas')
  image.width=Math.ceil(radius*6.5)
  image.height=Math.ceil(radius*4.6)
  const c=image.getContext('2d')!
  c.translate(image.width/2,image.height/2)
  let seed=2027
  const random=()=>{seed=(seed*16807)%2147483647;return seed/2147483647}
  const r=radius
  gradient(c,0,0,r*2.6,[[0,'#fff6c7'],[.36,'#ff671a'],[.45,'#ee3c08aa'],[.62,'#9f210650'],[1,'#a82c0000']])
  gradient(c,-.5*r,-.73*r,r*1.52,[[0,'#ffba74'],[.37,'#ff5f187d'],[1,'#ff441400']])
  for(let i=0;i<2100;i++){
    const x=(random()-.5)*image.width,y=(random()-.5)*image.height
    const s=.3+1.9*random()**7
    c.fillStyle='rgba(255,205,155,'+(.12+random()*.5)+')'
    c.fillRect(x,y,s,s)
  }

  // Each orbit is split at the limb. The far half passes behind the planet.
  function belt(front:boolean){
    c.save()
    c.rotate(-.35);c.scale(1,.234)
    c.globalCompositeOperation='lighter'
    const start=front?0:Math.PI
    for(let j=0;j<280;j++){
      const u=random()
      const rad=r*(1.26+u*1.02+(u>.69?.12:0))
      c.beginPath()
      c.arc(0,0,rad,start,start+Math.PI)
      c.strokeStyle=j%6===0?'#ffd7b026':'#ffa05b0e'
      c.lineWidth=r*.006
      c.stroke()
    }
    for(let i=0;i<13600;i++){
      const a=start+random()*Math.PI
      const d=random(),rad=r*(1.26+1.015*d+(d>.69?.12:0)+.02*random())
      const size=(.25+random()**3*1.48)*r/140
      c.fillStyle=i%5===0?'#ffcc96ae':i%2?'#ff7b2e80':'#ffbb773b'
      c.fillRect(rad*Math.cos(a),rad*Math.sin(a)+(random()-.5)*r*.095,size,size*3)
    }
    for(const rad of [1.174,1.35,1.935,2.459,2.79]){
      c.beginPath();c.arc(0,0,rad*r,start,start+Math.PI)
      c.lineWidth=rad<2?1.32:.8
      c.strokeStyle=rad<2?'#ffa765a0':'#ffc29960';c.stroke()
    }
    c.restore()
  }
  belt(false)
  c.save()
  c.beginPath();c.arc(0,0,r,0,tau)
  c.shadowColor='#ff5c0e';c.shadowBlur=r*.16
  c.strokeStyle='#ffc075';c.lineWidth=r*.036;c.stroke()
  c.clip()
  const sphere=c.createRadialGradient(.29*r,.31*r,r*.04,.04*r,.055*r,r*1.07)
  sphere.addColorStop(0,'#060509');sphere.addColorStop(.64,'#0d0a10')
  sphere.addColorStop(.8,'#270d10');sphere.addColorStop(.903,'#601909')
  sphere.addColorStop(.955,'#ce3909');sphere.addColorStop(.984,'#ffb65f');sphere.addColorStop(1,'#fff9db')
  c.shadowBlur=0;c.fillStyle=sphere;c.fillRect(-r,-r,2*r,2*r)
  c.rotate(-.33)
  for(let i=0;i<12500;i++){
    const x=(random()*2-1)*r,y=(random()*2-1)*r
    c.fillStyle=i%3?'#0000001e':'#ff946a0a'
    c.fillRect(x,y,random()*r*.06,.3+random()*.8)
  }
  c.restore()
  belt(true)
  return image
}

export function sunsetOrbit(c:Paint,w:number,h:number){
  const r=Math.min(w*.176,h*.262)
  const texture=skyTexture(r)
  const sky=document.createElement('canvas')
  sky.width=w;sky.height=h
  const g=sky.getContext('2d')!
  const sea=Math.floor(h*.744)
  return (arrival:number,t:number,px:number,py:number)=>{
    const x=w*(.55+px*.034),y=h*(.30+.135*arrival+py*.02)
    g.clearRect(0,0,w,h)
    g.save()
    g.translate(x,y)
    g.rotate(.04*Math.sin(t*.35)+px*.09+.15*(1-arrival))
    g.drawImage(texture,-texture.width/2,-texture.height/2)
    g.globalCompositeOperation='lighter'
    for(let i=0;i<8;i++){
      const a=i*2.14+t*(i%2?.15:-.24)
      const dx=r*(i%2?2.459:1.935)*Math.cos(a),dy=r*(i%2?2.459:1.935)*.234*Math.sin(a)
      if(dy<0&&dx*dx+dy*dy<r*r)continue
      g.save();g.rotate(-.35)
      const glow=r*(.045+.022*Math.sin(t*2+i))
      gradient(g,dx,dy,glow,[[0,'#fff'],[.17,'#ffdaa8'],[.38,'#ff8522a0'],[1,'#ff470000']])
      g.restore()
    }
    const a=-2.26+Math.sin(.4*t)*.17,fx=Math.cos(a)*r,fy=Math.sin(a)*r
    gradient(g,fx,fy,r*.5,[[0,'#fff'],[.13,'#ffb866'],[.38,'#ff681377'],[1,'#ff6a1300']])
    g.translate(fx,fy);g.scale(1,.052)
    gradient(g,0,0,r*1.19,[[0,'#ffefbf'],[.23,'#ff87217a'],[1,'#ff6d1700']])
    g.restore()

    c.clearRect(0,0,w,h)
    c.drawImage(sky,0,0,w,sea,0,0,w,sea)
    c.save()
    c.translate(x,sea);c.scale(1,.14)
    gradient(c,0,0,r*2.6,[[0,'#ff9b58cc'],[.4,'#ff501655'],[1,'#fe461300']])
    c.restore()
    for(let i=0;i<h-sea;i+=2){
      const depth=i/(h-sea)
      const wave=Math.sin(i*4.1+t*1.38)+Math.cos(i*.35-t*1.59)+Math.sin(i*1.1+t)
      const offset=wave*r*(.022+.16*depth)
      const row=Math.max(0,Math.round(sea-i*1.9+wave*4))
      c.globalAlpha=(.63-.46*depth)*(.76+.24*Math.sin(i*4.1+.73*t))
      c.drawImage(sky,0,row,w,1,offset,sea+i,w,2)
    }
    c.globalAlpha=1
  }
}

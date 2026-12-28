import test from 'node:test'
import assert from 'node:assert/strict'
import {chapter,itinerary,sample,settleAt,startFlight,wheelTravel} from '../src/scene/flight.ts'

test('Every project is reachable on both the paired and single-card routes',()=>{
  for(const compact of [false,true]){
    const {pages,perPage,last,anchors}=itinerary(7,compact)
    assert.equal(pages,compact?7:4)
    assert.deepEqual(anchors,[0,1,4,compact?11:8])
    assert.deepEqual(anchors.map(i=>chapter(i,last)),[0,1,2,3])
    for(let i=0;i<7;i++){
      const step=4+Math.floor(i/perPage)
      assert.equal(chapter(step,last),2)
      assert.equal(sample(step,step,1,last).to,4)
    }
    assert.equal(sample(last,last,1,last).to,5)
  }
})

test('Reverse travel retraces the camera and warp for the same scroll position',()=>{
  const forward=sample(0,1,.25,8),reverse=sample(1,0,.75,8)
  assert.equal(forward.place,reverse.place)
  assert.equal(forward.index,reverse.index)
  assert.ok(Math.abs(forward.speed-reverse.speed)<1e-9)
  assert.equal(sample(3,4,.5,8).speed,1)
  assert.equal(sample(4,4,.8,8).speed,0)
  assert.equal(sample(0,8,.75,8).index,8)
})

test('Wheel travel respects trackpad increments, bounds and changes of direction',()=>{
  for(const pitch of [175,450,920]){
    const d=wheelTravel(76,pitch)
    assert.ok(d>.1&&d<.35)
    assert.equal(settleAt(0,d,8),1)
    assert.equal(settleAt(.16,.16+d,8),1)
    assert.equal(settleAt(.33,.33-d,8),0)
    assert.equal(settleAt(0,d+wheelTravel(-76,pitch),8),0)
    assert.equal(settleAt(8,8+d,8),8)
    assert.equal(settleAt(0,-d,8),0)
    assert.ok(wheelTravel(5000,pitch)<.6)
  }
})

function rig(t,reduced=false){
  let now=1000,id=0,blocked=false
  const frames=[],queue=new Map()
  const stage=Object.assign(new EventTarget(),{
    offsetHeight:800,clientHeight:800,clientWidth:1200,dataset:{},
    closest:()=>null,setPointerCapture(){}
  })
  const track={firstElementChild:stage,offsetHeight:4800}
  const win=Object.assign(new EventTarget(),{scrollY:0,scrollTo(_,y){this.scrollY=y}})
  const mocks={
    window:win,document:{querySelector:()=>blocked},
    requestAnimationFrame:fn=>{queue.set(++id,fn);return id},
    cancelAnimationFrame:id=>queue.delete(id)
  }
  t.mock.method(performance,'now',()=>now)
  const saved=new Map(Object.keys(mocks).map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)]))
  Object.assign(globalThis,mocks)
  const driver=startFlight(track,itinerary(7,false),0,reduced,f=>frames.push(f))
  t.after(()=>{
    driver.dispose()
    for(const [key,descriptor] of saved){
      if(descriptor)Object.defineProperty(globalThis,key,descriptor)
      else delete globalThis[key]
    }
  })
  const fire=(type,props={},target=stage)=>{
    const e=Object.assign(new Event(type,{cancelable:true}),props)
    target.dispatchEvent(e)
    return e.defaultPrevented
  }
  win.closest=()=>null
  return {
    frames,win,driver,fire,block:value=>{blocked=value},
    tick:(count=90)=>{
      for(let i=0;i<count;i++){
        now+=16
        const callbacks=[...queue.values()]
        queue.clear()
        for(const fn of callbacks)fn(now)
      }
    }
  }
}

test('Wheel and drag drive fractional frames. Teardown stops input and queued draws',t=>{
  const {frames,win,driver,tick,fire,block}=rig(t)
  const wheel=(y,ctrlKey=false)=>fire('wheel',{deltaY:y,deltaX:0,deltaMode:0,ctrlKey})
  block(true)
  assert.equal(wheel(90),false)
  block(false)
  assert.equal(wheel(90,true),false)
  assert.equal(wheel(90),true)
  tick(5)
  assert.ok(frames.at(-1).place>0&&frames.at(-1).place<.3)
  wheel(-90)
  tick()
  assert.equal(frames.at(-1).place,0)
  wheel(90)
  tick()
  assert.equal(win.scrollY,500)
  assert.equal(frames.at(-1).index,1)
  const start={pointerId:3,clientX:500,clientY:510,button:0,isPrimary:true}
  fire('pointerdown',start)
  fire('pointermove',{...start,clientY:330})
  assert.equal(frames.at(-1).place,1.5)
  fire('pointerup',start)
  tick()
  assert.equal(frames.at(-1).place,2)
  fire('keydown',{key:'End'},win)
  tick(100)
  assert.equal(win.scrollY,4000)
  fire('keydown',{key:'Home'},win)
  tick(5)
  driver.dispose()
  const saved=frames.length
  assert.equal(wheel(120),false)
  tick()
  assert.equal(frames.length,saved)
})

test('Reduced motion moves instantly with no intermediate frames',t=>{
  const {driver,frames,fire,win,tick}=rig(t,true)
  driver.go(4)
  assert.equal(frames.at(-1).place,4)
  fire('keydown',{key:'ArrowLeft'},win)
  tick()
  assert.deepEqual(frames.map(f=>f.place),[0,4,3])
  assert.ok(frames.every(f=>f.speed===0))
})

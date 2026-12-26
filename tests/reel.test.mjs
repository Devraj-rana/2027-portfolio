import {reelPlayer} from '../src/reelPlayer.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import {projects} from '../src/content.ts'
import {chapterCount,chapterSeconds,reelFrame,reelSeconds,timeLabel} from '../src/reelTimeline.ts'

test('The two credits and seven shots meet the cuts in the 36 second score',()=>{
  assert.equal(chapterCount,projects.length+2)
  assert.equal(chapterSeconds,4)
  assert.equal(reelSeconds,36)
  assert.equal(timeLabel(reelSeconds),'00:36')
  assert.deepEqual(reelFrame(-5),{t:0,index:0,local:0,ended:false})
  for(let i=1;i<chapterCount;i++){
    const t=i*chapterSeconds
    assert.equal(reelFrame(t-.001).index,i-1)
    assert.deepEqual(reelFrame(t),{t,index:i,local:0,ended:false})
    assert.equal(reelFrame(t+.5).local,.5)
  }
  assert.deepEqual(reelFrame(50),{t:36,index:chapterCount-1,local:4,ended:true})
})

test('Media leads the picture through mute, seeks, visibility, replay and audio failure',async t=>{
  let id=0,time=-1,playing=false,sound='on'
  const frames=new Map()
  const doc=Object.assign(new EventTarget(),{hidden:false})
  const win=new EventTarget()
  const mocks={
    window:win,document:doc,
    requestAnimationFrame:callback=>{frames.set(++id,callback);return id},
    cancelAnimationFrame:key=>frames.delete(key),
  }
  for(const [key,value] of Object.entries(mocks)){
    const original=Object.getOwnPropertyDescriptor(globalThis,key)
    Object.defineProperty(globalThis,key,{value,configurable:true})
    t.after(()=>{if(original)Object.defineProperty(globalThis,key,original);else delete globalThis[key]})
  }
  const tick=(now=performance.now())=>{
    const queue=[...frames.values()]
    frames.clear()
    queue.forEach(fn=>fn(now))
  }
  const media=Object.assign(new EventTarget(),{
    paused:true,muted:false,ended:false,currentTime:0,
    async play(){this.paused=false},pause(){this.paused=true},
  })
  const callbacks={frame:n=>time=n,playback:state=>playing=state,sound:value=>sound=value}
  const player=reelPlayer(media,callbacks)
  assert.equal(playing,true)
  media.currentTime=5.75
  tick()
  assert.equal(time,5.75)
  player.toggleSound()
  assert.equal(media.muted,true)
  assert.equal(sound,'muted')
  player.toggle()
  assert.ok(media.paused)
  player.jump(1)
  assert.equal(time,9.8)
  player.jump(-1)
  assert.equal(time,5.8)
  player.seek(29)
  assert.equal(media.currentTime,29)
  player.toggle()
  doc.hidden=true
  doc.dispatchEvent(new Event('visibilitychange'))
  assert.ok(media.paused)
  assert.equal(frames.size,0)
  doc.hidden=false
  doc.dispatchEvent(new Event('visibilitychange'))
  assert.ok(!media.paused)
  media.ended=true
  tick()
  assert.equal(time,reelSeconds)
  assert.ok(media.paused&&!playing)
  media.ended=false
  player.toggle()
  assert.equal(media.currentTime,0)
  assert.ok(!media.paused)
  media.dispatchEvent(new Event('error'))
  tick(performance.now()+900)
  assert.equal(sound,'unavailable')
  assert.ok(time>=.9)
  player.stop()
  assert.ok(media.paused)
  assert.equal(frames.size,0)

  media.muted=false
  media.play=async()=>{throw new DOMException('Needs a user gesture','NotAllowedError')}
  const rejected=reelPlayer(media,callbacks)
  await Promise.resolve()
  assert.equal(sound,'blocked')
  tick(performance.now()+1500)
  assert.ok(time>=1.5)
  media.play=async()=>{media.paused=false}
  rejected.toggleSound()
  assert.equal(sound,'on')
  assert.equal(media.currentTime,time)
  rejected.stop()
  assert.equal(frames.size,0)
})

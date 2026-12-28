import test from 'node:test'
import assert from 'node:assert/strict'
import {soundtrack} from '../src/soundtrack.ts'

function setup(t,{choice,blocked=false,loading=false}={}){
  const states=[],events=new Map()
  const audio={
    paused:true,plays:0,volume:1,
    play(){
      this.plays++
      if(blocked)return Promise.reject(Object.assign(new Error(),{name:'NotAllowedError'}))
      this.paused=false
      return Promise.resolve()
    },
    pause(){this.paused=true},
  }
  const stored=new Map()
  if(choice)stored.set('dr-background-sound',choice)
  const doc=Object.assign(new EventTarget(),{
    hidden:false,documentElement:{dataset:{intro:loading?'load':undefined}}
  })
  let onOpen
  const mocks={
    document:doc,
    window:{addEventListener(type,handler,options){
      events.set(type,handler)
      options.signal.addEventListener('abort',()=>events.delete(type))
    }},
    Element:class{},KeyboardEvent:class{},
    MutationObserver:class{
      constructor(cb){onOpen=cb}
      observe(){}
      disconnect(){onOpen=undefined}
    },
    localStorage:{getItem:k=>stored.get(k),setItem:(k,v)=>stored.set(k,v)},
  }
  const original=new Map(Object.keys(mocks).map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)]))
  for(const [k,value] of Object.entries(mocks))Object.defineProperty(globalThis,k,{configurable:true,value})
  const player=soundtrack(audio,state=>states.push(state))
  t.after(()=>{
    player.dispose()
    for(const [name,desc] of original){
      if(desc)Object.defineProperty(globalThis,name,desc)
      else delete globalThis[name]
    }
  })
  return {
    audio,player,stored,events,states,
    unlock(){blocked=false;events.get('pointerup')({isTrusted:true})},
    visible(show){doc.hidden=!show;doc.dispatchEvent(new Event('visibilitychange'))},
    reveal(){doc.documentElement.dataset.intro='open';onOpen?.()},
  }
}

test('The score starts quietly as the opening reveals and yields to the reel and hidden tabs',async t=>{
  const {audio,player,states,visible,reveal}=setup(t,{loading:true})
  assert.equal(audio.plays,0)
  reveal()
  await Promise.resolve()
  assert.equal(states.at(-1),'on')
  assert.ok(audio.volume>0&&audio.volume<=.25)
  player.suspend(true)
  assert.equal(audio.paused,true)
  visible(false)
  player.suspend(false)
  assert.equal(audio.paused,true)
  visible(true)
  await Promise.resolve()
  assert.equal(states.at(-1),'on')
  assert.equal(audio.plays,2)
})

test('Blocked autoplay waits for a genuine gesture and never persists a false mute choice',async t=>{
  const {audio,player,states,stored,events,unlock}=setup(t,{blocked:true})
  await Promise.resolve()
  assert.equal(states.at(-1),'blocked')
  assert.equal(stored.size,0)
  events.get('click')({isTrusted:false})
  assert.equal(audio.plays,1)
  unlock()
  await Promise.resolve()
  assert.equal(states.at(-1),'on')
  player.toggle()
  assert.equal(stored.get('dr-background-sound'),'off')
  unlock()
  assert.equal(audio.paused,true)
  assert.equal(states.at(-1),'off')
  player.dispose()
  assert.equal(events.size,0)
})

test('An explicit mute survives visits and a late play result cannot reverse it',async t=>{
  const {audio,player,states,stored,visible}=setup(t,{choice:'off'})
  assert.equal(audio.plays,0)
  visible(false)
  visible(true)
  assert.equal(audio.plays,0)
  player.toggle()
  assert.equal(stored.get('dr-background-sound'),'on')
  player.toggle()
  await Promise.resolve()
  assert.equal(states.at(-1),'off')
  assert.equal(audio.paused,true)
})

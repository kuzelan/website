import assert from 'node:assert/strict';
import test from 'node:test';
import {createModelInput} from '../src/modelInput.js';

function pointer(type, clientX=12) {
  return {type, pointerId:1, clientX, clientY:50, button:0,
    currentTarget:{setPointerCapture:id=>assert.equal(id,1)}};
}

test('a quick first tap survives loading and hover alone leaves the model asleep',()=>{
  const calls=[];
  const input=createModelInput(()=>calls.push('load'));
  input.pointer(pointer('pointermove'));
  input.pointer(pointer('pointerleave'));
  assert.deepEqual(calls,[]);
  input.pointer(pointer('pointerdown'));
  input.pointer(pointer('pointerup'));
  assert.deepEqual(calls,['load']);
  input.ready({
    pointerdown:e=>calls.push(e.type),
    pointerup:e=>calls.push(e.type),
    rotate:value=>calls.push(value),
  });
  input.send('rotate',.55);
  assert.deepEqual(calls,['load','pointerdown','pointerup',.55]);
});

test('first drag retains the latest position and cancellation while loading',()=>{
  const calls=[];
  const input=createModelInput(()=>calls.push('load'));
  input.pointer(pointer('pointerdown'));
  for(let x=13;x<=90;x++) input.pointer(pointer('pointermove',x));
  input.pointer(pointer('pointercancel'));
  input.ready({
    pointerdown:e=>calls.push(e.clientX),
    pointermove:e=>calls.push(e.clientX),
    pointercancel:e=>calls.push(e.type),
  });
  assert.deepEqual(calls,['load',12,90,'pointercancel']);
});

test('early keyboard and button commands run once in order',()=>{
  const calls=[];
  const input=createModelInput(()=>calls.push('load'));
  input.send('rotate',-.32);
  input.send('replay');
  input.ready({rotate:value=>calls.push(value),replay:()=>calls.push('replay')});
  assert.deepEqual(calls,['load',-.32,'replay']);
});

test('scrolling over the poster does not start WebGL, but touch taps and drags do',()=>{
  const calls=[];
  const input=createModelInput(()=>calls.push('load'));
  const touch=(type,x,y)=>input.pointer({...pointer(type,x),clientY:y,pointerType:'touch',isPrimary:true});
  touch('pointerdown',12,40);
  touch('pointermove',13,42);
  touch('pointermove',15,58);
  touch('pointercancel',16,73);
  assert.deepEqual(calls,[]);
  touch('pointerdown',12,40);
  touch('pointerup',12,40);
  const model={pointerdown:e=>calls.push(e.type),pointermove:e=>calls.push(e.type),pointerup:e=>calls.push(e.type)};
  input.ready(model);
  assert.deepEqual(calls,['load','pointerdown','pointerup']);
  input.reset();
  calls.length=0;
  touch('pointerdown',12,40);
  touch('pointermove',26,41);
  input.ready(model);
  touch('pointerup',42,41);
  assert.deepEqual(calls,['load','pointerdown','pointermove','pointerup']);
});

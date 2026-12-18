import test from 'node:test';
import assert from 'node:assert/strict';
import {newFlight,step,flap,FLOOR,PIPE_WIDTH,BIRD_X} from '../engine.js';

test('flap rises; gravity and floor end flight', () => {
  const f=newFlight(), y=f.y;
  flap(f);
  for(let i=0;i<15;i++) step(f,1/120,()=>.5);
  assert.ok(f.y<y);
  for(let i=0;i<250&&!f.over;i++) step(f,1/120,()=>.5);
  assert.equal(f.over,true);
  assert.ok(f.y<FLOOR);
});
test('cleared pipe only scores once', () => {
  const f=newFlight();
  f.pipes.push({x:BIRD_X-PIPE_WIDTH-9,center:f.y,gap:138,passed:false});
  step(f,1/120); step(f,1/120);
  assert.equal(f.score,1);
  assert.equal(f.over,false);
});
test('pipe collision ends before score', () => {
  const f=newFlight();
  f.pipes.push({x:BIRD_X,center:f.y+100,gap:125,passed:false});
  step(f,1/120);
  assert.equal(f.over,true);
  assert.equal(f.score,0);
});

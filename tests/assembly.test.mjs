import test from 'node:test';
import assert from 'node:assert/strict';
import {layout, pose, advance} from '../src/assembly.js';
import {apps, notebookLink} from '../src/recipes.js';

test('the notebook link needs both services and the right application',()=>{
  for(const app of Object.values(apps)) {
    for(const names of [[],['storage'],['identity'],['identity','storage'],['storage','reply','identity','network']]) {
      assert.equal(notebookLink(app,names),app===apps.notes && names.includes('identity') && names.includes('storage'));
    }
  }
});

test('assembly closes the app circuit only once the chip has landed',()=>{
  assert.deepEqual(pose(0),{chip:0,links:[0,0,0]});
  assert.deepEqual(pose(1),{chip:1,links:[1,1,1]});
  for(let i=1;i<=100;i++) {
    const a=pose(i/100), b=pose((i-1)/100);
    assert.ok(a.chip>=b.chip);
    if(a.links[0]>0) assert.equal(a.chip,1);
    a.links.forEach((value,j)=>assert.ok(value>=b.links[j] && value<=1));
  }
});

test('direction can reverse mid-transition and reduced motion finishes immediately',()=>{
  const start=advance(0,1,350,940);
  assert.ok(start>0 && start<1);
  assert.ok(advance(start,0,10,740)<start);
  assert.equal(advance(start,0,Infinity,740),0);
  assert.equal(advance(start,1,Infinity,940),1);
});

test('removal preserves adjacent slots and keeps the fourth chip clear of the pair',()=>{
  const ids=['storage','reply','identity','network'];
  const full=layout(ids);
  assert.equal(new Set(full.values()).size,4);
  const three=layout(['storage','reply','network'],full);
  for(const [name,position] of three) assert.deepEqual(position,full.get(name));
  const pair=layout(['storage','network'],three);
  assert.equal(pair.get('storage'),full.get('storage'));
  assert.equal(pair.get('network'),full.get('reply'));
  assert.deepEqual(layout(['network'],pair).get('network'),[0,0]);
  assert.equal(layout([]).size,0);
});

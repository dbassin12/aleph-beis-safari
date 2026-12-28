import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fresh, record, ORDER, found, LOOKALIKES } from './brain.js';
import { albumKey, safariStep, missionStep, difference, tip } from './safari.js';
import { sticker } from './wildlife.js';
const load = name => readFileSync(new URL(name, import.meta.url),'utf8');
const voice = JSON.parse(load('voice/index.json'));

test('the original player keeps both save keys while other players use separate storage', () => {
  assert.equal(albumKey('first'),'aleph-beis-safari');
  assert.equal(albumKey('first')+'-old','aleph-beis-safari-old');
  assert.notEqual(albumKey('first'),albumKey('owl'));
  assert.notEqual(albumKey('owl'),albumKey('tiger'));
});

test('a missed first letter is reviewed on turn two', () => {
  const turn = safariStep(fresh());
  assert.equal(turn.id,'aleph');
  assert.equal(turn.teach,true);
  assert.equal(turn.options.length,2);
  const state = record(fresh(),{...turn,wrong:['beis']});
  const retry = safariStep(state);
  assert.equal(retry.id,'aleph');
  assert.equal(retry.kind,'check');
  assert.equal(safariStep(record(state,retry)).id,'beis');
});

test('classic mode still starts with three cards and no guided introduction', () => {
  const t = safariStep(fresh(), {guided:false});
  assert.equal(t.options.length,3);
  assert.ok(!t.teach);
});

test('all 32 animals remain reachable in order, then return for more photos', () => {
  let state = fresh(), trips=[];
  for(let i=0; i<180 && trips.length<35; i++){
    const turn = safariStep(state);
    if(turn.kind==='trip'){
      if(trips.length<32) {
        assert.ok(turn.teach);
        assert.equal(turn.options.length,2);
      } else assert.ok(!turn.teach);
      trips.push(turn.id);
    }
    state = record(state,turn);
  }
  assert.deepEqual(trips.slice(0,32),ORDER);
  assert.equal(trips.length,35);
  assert.equal(found(state).length,32);
});

test('practice accepts collected letters, honors every pick and keeps the album',()=>{
  let s=fresh();
  const focus = ['pei','nun','chafs','beis','shin'];
  for (const id of focus) s=record(s,{kind:'trip',id});
  for (let i=0;i<6;i++){
    const t=safariStep(s,{focus,index:i});
    assert.equal(t.kind,'trip');assert.equal(t.id,focus[i%5]);assert.ok(!t.teach);
    s=record(s,t);
  }
  assert.equal(found(s).length,5);
  assert.equal(s.got.pei.s,3);
});

test('mission survives a reload, awards once, preserves the previous badge',()=>{
  let saved={missions:[]};
  for(const [i,id] of ORDER.slice(0,7).entries()){
    saved = {...saved,...missionStep(saved,id,123+i)};
    if(saved.prize) {
      assert.equal(i%3,2);
      assert.deepEqual(saved.prize.ids,ORDER.slice(i-2,i+1));
      saved.prize=null;
    }
    saved=JSON.parse(JSON.stringify(saved));
  }
  assert.equal(saved.missions.length,2);assert.deepEqual(saved.trail,['vav']);
});

test('the guide has a recording and a visual cue for every listed mix-up',()=>{
  assert.equal(difference('beis','veis'),'middle');
  assert.equal(difference('veis','beis'),'empty');
  assert.equal(difference('sin','shin'),'leftdot');
  assert.equal(difference('shin','sin'),'rightdot');
  assert.equal(difference('aleph','mem'),null);
  for (const id of ORDER) for(const other of LOOKALIKES[id]){
    const hint=difference(id,other);
    assert.ok(tip[hint]);
    assert.equal(voice.cuts[hint][0],'guide');
  }
  for(const key of ['intro','mission','win']) assert.equal(voice.cuts[key][0],'guide');
});
test('the first Nun voice matches Nun sofis and the previous recording remains selectable',()=>{
  assert.equal(voice.versions['name-nun'][0],'22');
  assert.ok(voice.versions['name-nun'].includes('11'));
});
test('each animal has its own animated portrait',()=>{
  const artworks=ORDER.map(sticker);
  assert.equal(new Set(artworks).size,32);
  for (const s of artworks) { assert.match(s,/wild-hop/); assert.doesNotMatch(s,/undefined/); }
});

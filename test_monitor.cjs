const test=require('node:test');
const assert=require('node:assert/strict');
const {Detector,Tracker,highway,stats,csv}=require('./docs/engine.js');
test('two simulated lanes from moving pixels, not supplied track IDs',()=>{
  const detect=new Detector(), counter=new Tracker(), events=[];
  for(let i=0;i<150;i++){
    const frame=new Uint8ClampedArray(320*180*4);
    for(const [x,y] of [[105,2*(i-24)],[215,180-2*(i-32)]]){
      for(let r=Math.max(0,y-16);r<Math.min(180,y+16);r++)
        frame.fill(200,(r*320+x-8)*4,(r*320+x+8)*4);
    }
    events.push(...counter.update(detect.scan(frame),i/20));
  }
  assert.deepEqual(events.map(e=>e.dir),['Down','Up']);
  assert.equal(csv(events).split('\r\n').length,3);
});
test('dead band and one count per ID even when reversing',()=>{
  const tracker=new Tracker();
  const logs=[80,89,92,91,86,90,95,85].flatMap((y,i)=>tracker.update([{x:16,y}],i*.08));
  assert.deepEqual(logs.map(e=>e.dir),['Down']);
});
test('moving the line does not cause a crossing',()=>{
  const t=new Tracker();
  t.update([{x:21,y:80}],0);t.setLine(30);
  assert.deepEqual(t.update([{x:21,y:80}],.1),[]);
});
test('sideways crossing and retirement of a missing track',()=>{
  const t=new Tracker(50,'x');
  t.update([{x:150,y:90}],0);
  assert.equal(t.update([{x:166,y:90}],.1)[0].dir,'Right');
  t.update([],1);
  assert.equal(t.tracks.length,0);
});
test('noise and scene changes are ignored',()=>{
  const d=new Detector(), frame=new Uint8Array(320*180*4);
  d.scan(frame);frame.fill(255,0,80);
  assert.equal(d.scan(frame).length,0);
  frame.fill(255);assert.equal(d.scan(frame).length,0);
  assert.equal(d.scan(frame).length,0);
});
test('time bins cover the most recent 60 seconds only',()=>{
  const s=stats([0,1,59,60].map(time=>({time,dir:'Up'})),60);
  assert.equal(s.up,4);assert.equal(s.recent,3);
  assert.equal(s.bins[19],2);assert.equal(s.bins[0],1);
});
test('demo preview counts the same traffic at different frame rates',()=>{
  function run(fps){
    const t=new Tracker();const list=[];
    for(let i=0;i<=60*fps;i++) list.push(...t.update(highway(i/fps),i/fps));
    assert.equal(new Set(list.map(e=>e.id)).size,list.length);
    return list.map(e=>e.dir).sort();
  }
  assert.deepEqual(run(15),run(30));
});

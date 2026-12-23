'use strict';
const $ = id => document.getElementById(id);
const pct = n => (n*100).toFixed(1)+'%';
const meter = fraction => '<div class="meter"><i style="width:'+pct(Math.max(0,Math.min(1,fraction)))+'"></i></div>';
const pills = items => '<div class="chips">'+items.map(x=>'<span class="pill">'+x+'</span>').join('')+'</div>';
function presets(items, field, run) {
  items.forEach(([name,value]) => {
    const button = document.createElement('button');
    button.textContent = name;
    button.onclick = () => { $(field).value = value; run(); };
    $('presets').append(button);
  });
}

const ctx=$('view').getContext('2d');
ctx.scale(2,2);
let timer;
function draw(){
  const f=Number($('frame').value),ratio=Number($('line').value);
  $('time').textContent=f+' / 40';
  $('position').textContent=ratio+'%';
  ctx.fillStyle='#0c1523';ctx.fillRect(0,0,320,200);
  ctx.fillStyle='#29364b';ctx.fillRect(32,0,256,200);
  ctx.fillStyle='#708199';
  for(let y=4;y<200;y+=18)ctx.fillRect(159,y,2,10);
  ctx.fillStyle='#f8e195';ctx.fillRect(0,2*ratio-1,320,2);
  function car(x,y,color,dir){
    ctx.fillStyle=color;ctx.fillRect(x-12,y-8,25,17);
    ctx.fillStyle='#172437';ctx.fillRect(x-9,y+dir*2-1,19,3);
    ctx.fillStyle=color;ctx.font='bold 14px system-ui';
    ctx.fillText(dir===1?'↓ 1':'↑ 2',x+17,y+4);
  }
  if(f){
    car(90,20+4*(f-1),'#74d9ff',1);
    car(220,175-4*(f-1),'#c5adff',-1);
  }
  const events=data[ratio].filter(e=>e.frame<=f);
  $('total').textContent=events.length+(events.length===1?' crossing':' crossings');
  $('events').innerHTML=events.map(e=>'<p>Frame '+e.frame+' · Track '+e.track+' moved '+e.direction+'</p>').join('')||'<p>No crossings yet.</p>';
}
function pause(){clearInterval(timer);timer=null;$('play').textContent='Play'}
function seek(f){pause();$('frame').value=f;draw()}
$('play').onclick=()=>{
  if(timer){pause();return}
  if(+$('frame').value===40)seek(0);
  $('play').textContent='Pause';
  timer=setInterval(()=>{
    $('frame').value=+$('frame').value+1;
    draw();
    if(+$('frame').value>=40)pause();
  },100);
};
$('frame').oninput=()=>seek($('frame').value);
$('line').oninput=draw;
$('end').onclick=()=>seek(40);
$('reset').onclick=()=>{$('line').value=50;seek(0)};
draw();

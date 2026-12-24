'use strict';
const $=id=>document.getElementById(id);
const paths={
  monitor:'M3 4h18v13H3zM8 21h8M12 17v4', chart:'M4 3v17h17M8 15V9m5 6V5m5 10v-4',
  history:'M3 4v6h6M3 10a9 9 0 1 1 2 8M12 7v5l3 2',
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 3q-1 .4-1 2m0 3h.01',
  settings:'M4 7h7m4 0h5M4 17h3m4 0h9M15 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M11 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  github:'M9 22v-3q-3 1-4-1l-2-2m12 6v-3q0-2-1-2.5Q21 16 21 9q0-2-2-4l-.2-3-4 1.5a14 14 0 0 0-6 0L5 2l-.2 3Q3 7 3 9q0 7 7 7.5Q9 17 9 19',
  video:'M3 5h12v14H3zM15 10l6-4v12l-6-4',
  save:'M5 3h14v18l-7-5-7 5z',download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  pause:'M8 5v14m8-14v14',play:'M6 4v16l13-8z',reset:'M4 4v6h6M4 10a8.5 8.5 0 1 1 1 7',
  camera:'M2 7h5l2-3h6l2 3h5v13H2zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  expand:'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5',stop:'M5 5h14v14H5z',
  line:'M2 12h4m4 0h4m4 0h4M12 3v5m-3-3 3 3 3-3m-3 16v-5m-3 3 3-3 3 3',
  activity:'M2 12h5l3-9 4 18 3-9h5',right:'M4 12h16m-6-6 6 6-6 6',
  shield:'M12 2 4 5v6q0 7 8 11 8-4 8-11V5zM8 12l3 3 5-6',
  close:'M6 6l12 12M6 18 18 6',upload:'M12 16V3M6 9l6-6 6 6M4 15v5h16v-5',
  up:'M12 21V3M5 10l7-7 7 7',down:'M12 3v18m-7-7 7 7 7-7',left:'M20 12H4m6-6-6 6 6 6',
  remove:'M4 6h16M9 3h6M6 6l1 15h10l1-15M10 10v7m4-7v7'
};
function icon(name,n=18){
  return '<svg aria-hidden="true" width="'+n+'" height="'+n+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(name==='pause'?4:1.8)+'" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[name]+'"/></svg>';
}
document.querySelectorAll('[data-i]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.i)));
const feed=$('feed'),ctx=feed.getContext('2d',{alpha:false}),vid=$('video'),dialog=$('popup');
const buffer=document.createElement('canvas');
buffer.width=320;buffer.height=180;
const small=buffer.getContext('2d',{willReadFrequently:true});
const road=new Image();road.src='./road.jpg';
const mint='#4de4bc',purple='#ae98ff';
const colors=['#f7fafb','#566478','#dae5ea','#bd3c2f','#185d9c','#eceae2','#141e2b','#eaa132','#f8fafc'];
const sprites=colors.map((paint,k)=>{
  const c=document.createElement('canvas');c.width=96;c.height=176;
  const p=c.getContext('2d');
  function box(x,y,w,h,r,color){
    p.fillStyle=color;p.beginPath();p.roundRect(x,y,w,h,r);p.fill();
  }
  p.translate(48,88); if(k===8)p.scale(1,1.2);
  box(-31,-56,62,120,11,'#090e15');box(-35,-31,70,8,4,paint);
  box(-29,-63,58,125,12,paint);
  const sheen=p.createLinearGradient(-28,0,28,0);
  ['#0005','#fff3','#fff0','#10172822','#0006'].forEach((s,i)=>sheen.addColorStop(i/4,s));
  box(-29,-63,58,125,12,sheen);
  box(-26,-37,52,84,12,'#111d29');
  box(-23,-34,46,20,7,'#2e4555');
  box(-21,33,42,11,4,'#293b49');
  box(-21,-12,42,44,5,paint);box(-21,-12,42,44,5,sheen);
  if(k%3===0)box(-18,-8,36,25,4,'#1a2d3a');
  for(const x of [-25,12]){
    box(x,-59,13,6,3,'#fefdec');box(x,52,13,6,2,'#ef4937');
  }
  box(-9,57,18,4,2,'#fff');box(-13,-62,26,4,2,'#0a1318');
  return c;
});
let source='demo', running=true, ended=false, time=0, last=0, previousTick=-1, dirty=true;
let options={axis:'y',threshold:34,area:80},tracker,detector,events=[],page=0,mode='monitor',stream,url,token=0;
const isFile=()=>source==='file'||source==='test';
const title=()=>({test:'Test clip',demo:'Highway demo',file:'Local video',camera:'Live camera'})[source];
const names=()=>options.axis==='y'?['Up','Down']:['Left','Right'];
const clock=s=>[Math.floor(s/3600),Math.floor(s/60)%60,Math.floor(s)%60].map(n=>String(n).padStart(2,'0')).join(':');
const dirLabel=d=>icon(d.toLowerCase(),16)+d+(d==='Left'||d==='Right'?'':'ward');
const isFirst=d=>d==='Up'||d==='Left';
const at=id=>document.querySelectorAll(id);
function track(points){
  const batch=tracker.update(points,time);
  if(batch.length){events.push(...batch);dirty=true}
}
function reset(preview=false){
  tracker=new Traffic.Tracker(+$('line').value,options.axis);
  detector=new Traffic.Detector(options.threshold,options.area);
  events=[];time=0;last=0;ended=false;dirty=true;page=0;
  if(source==='demo'&&preview){
    for(let i=0;i<=900;i++){time=i/15;track(Traffic.highway(time))}
  }
  $('camera').textContent=title();
  $('stamp').textContent=source==='demo'?'SIMULATION':isFile()?(source==='test'?'TEST CLIP':'LOCAL FILE'):'LIVE CAMERA';
  $('stop').hidden=source!=='camera';
  $('filter').innerHTML='<option value="">All directions</option>'+names().map(v=>'<option>'+v+'</option>').join('');
  names().forEach((d,i)=>$(i?'second':'first').innerHTML=dirLabel(d));
  refresh();
}
function paint(){
  ctx.fillStyle='#070a10';ctx.fillRect(0,0,1280,720);
  if(source==='demo') {
    if(road.naturalWidth)ctx.drawImage(road,0,0,1280,720);
    ctx.fillStyle='#0b182926';ctx.fillRect(0,0,1280,720);
    for(const p of Traffic.highway(time)){
      ctx.save();ctx.translate(4*p.x,4*p.y);
      if(!p.up)ctx.rotate(Math.PI);
      ctx.shadowColor='#04070cb0';ctx.shadowBlur=9;ctx.shadowOffsetX=9;ctx.shadowOffsetY=6;
      ctx.drawImage(sprites[p.color],-48,-88);ctx.restore();
    }
  } else if(vid.readyState>=2) {
    const ratio=Math.min(1280/vid.videoWidth,720/vid.videoHeight);
    const w=vid.videoWidth*ratio,h=vid.videoHeight*ratio;
    ctx.drawImage(vid,(1280-w)/2,(720-h)/2,w,h);
  }
  if(source!=='demo'&&running&&vid.readyState>=2&&time-previousTick>=.048){
    small.drawImage(feed,0,0,320,180);
    track(detector.scan(small.getImageData(0,0,320,180).data));previousTick=time;
  }
  const a=tracker.line/100;
  ctx.save();ctx.strokeStyle='#ffda67';ctx.shadowColor='#332400';ctx.shadowBlur=5;
  ctx.lineWidth=3;ctx.setLineDash([17,10]);ctx.beginPath();
  if(options.axis==='y'){ctx.moveTo(0,720*a);ctx.lineTo(1280,720*a)}
  else{ctx.moveTo(1280*a,0);ctx.lineTo(1280*a,720)}
  ctx.stroke();ctx.restore();
  if(!$('boxes').checked)return;
  for(const t of tracker.tracks){
    if(!t.seen)continue;
    const color=(options.axis==='y'?t.vy:t.vx)<=0?mint:purple;
    const x=Math.round(4*t.x-2*t.w)-7,y=Math.round(4*t.y-2*t.h)-7,w=t.w*4+14,h=t.h*4+14;
    ctx.strokeStyle=color;ctx.lineWidth=3;
    ctx.strokeRect(x,y,w,h);
    ctx.font='bold 17px monospace';
    const label='#'+t.id, len=ctx.measureText(label).width+14;
    ctx.fillStyle=color;ctx.fillRect(x-1.5,y-25,len,25);
    ctx.fillStyle='#09111b';ctx.fillText(label,x+5,y-7);
  }
}
function animate(now){
  if(running&&!document.hidden){
    if(source==='demo'){
      time+=last?Math.min((now-last)/1000,.12):0;
      track(Traffic.highway(time));
    }else if(source==='camera')time+=last?(now-last)/1000:0;
    else time=vid.currentTime;
    last=now;
    if(mode==='monitor'||source!=='demo')paint();
    if(dirty||Math.floor(time)!==previousSecond)refresh();
  }else last=0;
  requestAnimationFrame(animate);
}
let previousSecond=-1;
function plot(bins){
  const max=Math.max(4,Math.ceil(Math.max(...bins)/2)*2);
  const pts=bins.map((n,i)=>[i*500/(bins.length-1),100-100*n/max]);
  let d='M'+pts[0].join(',');
  for(let i=1;i<pts.length;i++){
    const [x,y]=pts[i], [a,b]=pts[i-1],mid=(x+a)/2;
    d+=' C'+mid+' '+b+' '+mid+' '+y+' '+x+' '+y;
  }
  return '<div class="plot"><svg aria-hidden="true" viewBox="0 0 500 100" preserveAspectRatio="none">'+
    '<defs><linearGradient id="wash" x2="0" y2="1"><stop stop-color="#38e1b1" stop-opacity=".35"/><stop offset="1" stop-color="#38e1b1" stop-opacity=".02"/></linearGradient></defs>'+
    '<path d="M0 0H500M0 50H500M0 100H500" stroke="#363e4a" stroke-dasharray="4 4" vector-effect="non-scaling-stroke"/>'+
    '<path d="'+d+' L500 100H0Z" fill="url(#wash)"/><path d="'+d+'" fill="none" stroke="'+mint+'" stroke-width="2.4" vector-effect="non-scaling-stroke"/></svg>'+
    [max,max/2,0].map((v,i)=>'<span style="right:calc(100% + 9px);top:calc('+50*i+'% - 8px)">'+v+'</span>').join('')+
    ['−60s','−45s','−30s','−15s','Now'].map((v,i)=>'<span style="top:calc(100% + 6px);left:'+25*i+'%;transform:translateX(-'+25*i+'%)">'+v+'</span>').join('')+'</div>';
}
function renderRows(){
  const filter=mode==='analytics'?$('filter').value:'';
  const data=filter?events.filter(e=>e.dir===filter):events;
  const size=mode==='analytics'?12:5,pages=Math.max(1,Math.ceil(data.length/size));
  page=Math.max(0,Math.min(page,pages-1));
  const end=data.length-page*size;
  $('rows').innerHTML=data.slice(Math.max(0,end-size),end).reverse().map(e=>
    '<tr><td>'+clock(e.time)+'</td><td>#'+e.id+'</td><td><span class="'+(isFirst(e.dir)?'up':'down')+'">'+dirLabel(e.dir)+'</span></td><td>'+e.line+'%</td><td>'+title()+'</td></tr>'
  ).join('')||'<tr><td colspan="5" class="blank" style="display:table-cell">No crossings recorded for this view.</td></tr>';
  $('pager').hidden=mode!=='analytics'||pages<=1;
  $('page').textContent=(page+1)+' / '+pages;
  $('prev').disabled=!page;$('next').disabled=page>=pages-1;
}
function refresh(){
  previousSecond=Math.floor(time);
  $('timer').textContent=clock(time)+(isFile()&&Number.isFinite(vid.duration)?' / '+clock(vid.duration):'');
  $('export').disabled=!events.length;$('save').disabled=!events.length;
  if(mode==='sessions')return;
  const s=Traffic.stats(events,time);
  if(mode==='analytics'){
    $('chart').replaceChildren();
    const data=[['Total crossings',events.length],[names()[0],s.up],[names()[1],s.down],['Last 60 seconds',s.recent]];
    $('analytics').innerHTML='<div class="statline">'+data.map(([label,n])=>'<div class="muted">'+label+'<b>'+n+'</b></div>').join('')+'</div>'+
      plot(s.bins)+'<small>Crossings per 3 seconds · '+title()+' · '+clock(time)+' elapsed</small>';
  }else{
    $('total').textContent=events.length.toLocaleString();
    $('up').textContent=s.up;$('down').textContent=s.down;
    $('ratio').style.width=(events.length?100*s.up/events.length:0)+'%';
    $('ratio').parentNode.style.background=events.length?purple:'#303743';
    $('rate').textContent=s.recent;
    $('chart').innerHTML=plot(s.bins);
    $('chart').setAttribute('aria-label','Crossings in three-second intervals, oldest first: '+s.bins.join(', '));
    $('chart').title='Crossings per three seconds';
  }
  if(dirty)renderRows();
  dirty=false;
}
function navigate(){
  mode=['analytics','sessions'].includes(location.hash.slice(1))?location.hash.slice(1):'monitor';
  at('nav a').forEach(a=>{
    const active=a.hash==='#'+mode;
    a.classList.toggle('current',active);
    if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
  });
  for(const id of ['monitor','analytics','sessions'])$(id).hidden=id!==mode;
  $('heading').textContent={monitor:'Traffic monitor',analytics:'Session analytics',sessions:'Saved sessions'}[mode];
  $('source').hidden=mode!=='monitor';
  if(mode!=='monitor'&&source==='camera'&&stream)$('stop').click();
  $('log').hidden=$('export').hidden=mode==='sessions';
  $('logheading').innerHTML=icon('activity')+(mode==='monitor'?'Recent crossings':'Crossing log');
  $('all').hidden=mode!=='monitor';$('filter').hidden=mode!=='analytics';
  page=0;dirty=true;
  if(mode==='sessions')historyView();
  else $('analytics').replaceChildren();
  if(mode==='monitor')paint();
  refresh();window.scrollTo(0,0);
}
$('prev').onclick=()=>{page--;renderRows()};
$('next').onclick=()=>{page++;renderRows()};
$('filter').onchange=()=>{page=0;renderRows()};
window.addEventListener('hashchange',navigate);

let timeout;
function message(text){
  const n=$('notice');n.textContent=text;n.hidden=false;clearTimeout(timeout);
  timeout=setTimeout(()=>n.hidden=true,4400);
}
function popup(label,contents){
  dialog.innerHTML='<div class="row"><h2 id="title">'+label+'</h2><button class="ico" aria-label="Close" id="close">'+icon('close')+'</button></div>'+contents;
  $('close').onclick=()=>dialog.close();
  if(!dialog.open)dialog.showModal();
}
function download(blob,name){
  if(!blob)return message('Download unavailable. Try again.');
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);
  a.download='FlowLens-'+Date.now()+'.'+name;
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
const exportCSV=list=>download(new Blob([Traffic.csv(list)],{type:'text/csv'}),'csv');
$('export').onclick=()=>exportCSV(events);
$('capture').onclick=()=>feed.toBlob(blob=>download(blob,'png'));
const storeKey='flowlens.session.v1';
function sessions(){
  try{return JSON.parse(localStorage.getItem(storeKey)||'[]')}catch{return []}
}
function write(list){
  try{localStorage.setItem(storeKey,JSON.stringify(list));return true}
  catch{message('Browser storage is full or disabled. Export CSV instead.');return false}
}
$('save').title='Save session';$('save').setAttribute('aria-label','Save session');
$('save').onclick=()=>{
  const list=sessions();
  if(list.length>=20)return message('20 sessions saved. Delete a saved session first.');
  list.unshift({id:Date.now(),source,title:title(),seconds:time,events});
  if(write(list)){message('Session saved in this browser. Only crossing data was stored.');if(mode==='sessions')historyView()}
};
function historyView(){
  const list=sessions(),host=$('sessions');
  host.innerHTML='<h2>On this device</h2><p class="muted">Save up to 20 snapshots of your crossing log. Video and images stay out of the session history.</p>';
  if(!list.length)host.insertAdjacentHTML('beforeend','<p class="blank">No sessions saved yet. Use Save session while monitoring traffic.</p>');
  for(const item of list){
    const row=document.createElement('div'),s=Traffic.stats(item.events,item.seconds);
    row.className='saved';row.innerHTML='<div><b></b><small></small></div><button>Export CSV</button><button class="ico" aria-label="Delete saved session">'+icon('remove')+'</button>';
    row.querySelector('b').textContent=item.title+' · '+item.events.length+' crossings';
    row.querySelector('small').textContent=new Date(item.id).toLocaleString()+' · '+clock(item.seconds)+' · '+(item.events.some(e=>e.dir==='Left'||e.dir==='Right')?'← '+s.up+'   → ':'↑ '+s.up+'   ↓ ')+s.down;
    row.querySelector('button').onclick=()=>exportCSV(item.events);
    row.lastElementChild.onclick=()=>{
      popup('Delete saved session?','<p>Only this saved log will be removed from the browser.</p><button id="remove">Delete session</button>');
      $('remove').onclick=()=>{if(write(sessions().filter(x=>x.id!==item.id)))historyView();dialog.close()};
    };
    host.append(row);
  }
}
function setRunning(next){
  running=next;last=0;
  const state=ended?'Ended':next?'Running':'Paused';
  $('play').innerHTML=icon(next?'pause':'play');
  $('play').title=next?'Pause':'Play';
  $('play').setAttribute('aria-label',$('play').title);
  $('status').textContent=state;
  $('status').classList.toggle('off',!next);$('dot').classList.toggle('off',!next);
  if(source!=='demo'){
    if(next)vid.play().catch(err=>{
      if(err.name!=='AbortError'&&source!=='demo'){
        setRunning(false);message('Playback blocked. Press Play or choose another source.');
      }
    });
    else vid.pause();
  }
}
function release(){
  token++;
  vid.onended=vid.onerror=vid.onloadeddata=null;
  if(stream)stream.getTracks().forEach(t=>t.stop());
  stream=null;vid.pause();vid.srcObject=null;vid.removeAttribute('src');vid.load();
  if(url)URL.revokeObjectURL(url);url=null;
}
function startDemo(preview=false){
  release();source='demo';options.axis='y';
  reset(preview);setRunning(!matchMedia('(prefers-reduced-motion: reduce)').matches);
  paint();
}
function restart(){
  if(isFile())vid.currentTime=0;
  previousTick=-1;reset();setRunning(true);paint();
}
function finish(){
  if(isFile()&&isFinite(vid.currentTime))time=vid.currentTime;
  ended=true;setRunning(false);dirty=true;refresh();
}
function begin(kind,input){
  release();source=kind;previousTick=-1;
  reset();setRunning(false);paint();
  vid.onloadeddata=()=>{setRunning(true);paint()};
  vid.onerror=()=>{
    if(kind==='camera')release();
    message('Cannot decode this source. Try MP4 (H.264) or WebM.');
    finish();
  };
  vid.onended=finish;
  if(kind==='camera'){
    stream=input;vid.srcObject=input;
    stream.getVideoTracks()[0].onended=()=>{release();finish();paint()};
  }else if(kind==='test'){
    vid.src='./calibration.webm';
  }else{
    url=URL.createObjectURL(input);vid.src=url;
  }
}
$('source').onclick=()=>{
  const option=(id,i,label,hint)=>'<button id="'+id+'" class="option">'+icon(i,23)+'<span>'+label+'<small>'+hint+'</small></span></button>';
  popup('Change source','<p>Changing source starts a new count. Save or export your current session first if you want to keep it.</p>'+
    option('demo','activity','Highway demo','Six simulated lanes with a one-minute preview')+
    option('file','upload','Open video','Choose a local MP4 or WebM file')+
    option('cameraBtn','video','Use camera','Request video only, without audio')+
    option('test','monitor','Run test clip','Check video detection with two opposite crossings')+
    '<input type="file" id="pick" accept="video/*" hidden><p id="error" role="status">Use a fixed view with a clear first frame. Processing happens on this device.</p>');
  $('demo').onclick=()=>{dialog.close();startDemo(true)};
  $('test').onclick=()=>{
    dialog.close();options={axis:'y',threshold:34,area:80};
    $('line').value=50;$('percent').textContent='50%';begin('test');
  };
  $('file').onclick=()=>$('pick').click();
  $('pick').onchange=e=>{const f=e.target.files[0];if(f){dialog.close();begin('file',f)}};
  $('cameraBtn').onclick=async()=>{
    const job=++token;
    $('cameraBtn').disabled=true;
    $('error').textContent='Waiting for camera permission…';
    try{
      const input=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280}},audio:false});
      if(job!==token||!dialog.open||!$('cameraBtn')||document.hidden){input.getTracks().forEach(t=>t.stop());return}
      dialog.close();begin('camera',input);
    }catch{
      if(job===token&&$('cameraBtn')){
        $('error').textContent='Camera unavailable. Allow camera access on HTTPS or localhost, or choose a video.';
        $('cameraBtn').disabled=false;
      }
    }
  };
};
dialog.addEventListener('close',()=>token++);
$('play').onclick=()=>{if(ended){if(source==='camera'&&!stream)$('source').click();else restart()}else setRunning(!running)};
$('stop').onclick=()=>{
  release();finish();paint();$('stop').hidden=true;
  message('Camera stopped. Your counts are still available.');
};
$('restart').onclick=()=>{
  if(source==='camera'&&!stream)return $('source').click();
  popup('Restart session?','<p>Clear the current count and timer? Saved sessions will stay available.</p><button id="confirm" class="primary">Restart</button>');
  $('confirm').onclick=()=>{dialog.close();restart()};
};
$('settings').onclick=()=>{
  const select=(key,label,choices)=>'<label>'+label+'<select id="'+key+'">'+choices.map(([v,l])=>'<option value="'+v+'" '+(options[key]===v?'selected':'')+'>'+l+'</option>').join('')+'</select></label>';
  popup('Detection settings','<p>Video and camera tracking uses changes in brightness. Raise sensitivity to detect subtler motion or increase object size to ignore noise.</p>'+
    select('axis','Counting line',[['y','Horizontal'],['x','Vertical']])+
    select('threshold','Sensitivity',[[52,'Low'],[34,'Medium'],[20,'High']])+
    select('area','Minimum area',[[32,'Small · 32 px'],[80,'Medium · 80 px'],[200,'Large · 200 px'],[480,'Extra large · 480 px']])+
    '<p>Area is measured at 320 × 180. Applying settings restarts the count. The highway demo uses simulated positions and a horizontal line.</p><button class="primary" id="apply">Apply and restart</button>');
  $('axis').disabled=source==='demo';
  $('apply').onclick=()=>{
    options={axis:$('axis').value,threshold:+$('threshold').value,area:+$('area').value};dialog.close();
    if(source==='camera'&&!stream)startDemo();else restart();
    location.hash='monitor';
    if(source==='demo')message('Sensitivity and area settings will apply to your next camera or video.');
  };
};
$('guide').onclick=()=>popup('Using FlowLens',
  '<p><b>Highway demo</b><br>Generated traffic starts with 60 seconds of simulated history. Select Restart for a zero count. Both modes use the same crossing logic.</p>'+
  '<p><b>Video or camera</b><br>Choose a stationary view with traffic moving across the line. Start with an empty road when possible. Set a vertical line in detection settings for side-to-side traffic.</p>'+
  '<p><b>Counting</b><br>Move the slider or click the video to place the yellow line. A track counts once after clearing a small band on both sides. The chart groups crossings in three-second intervals.</p>'+
  '<p><b>Limitations</b><br>Motion estimates can include shadows or people. Crowding can merge tracks. Do not use these counts for enforcement or safety decisions.</p>'+
  '<p><b>Privacy</b><br>Pause freezes analysis. Stop camera releases the device. Only saved logs persist. A snapshot downloads a single frame to this device.</p>'+
  '<a href="./replay.html">Original OpenCV replay →</a>');
$('line').oninput=()=>{
  tracker.setLine(+$('line').value);
  $('percent').textContent=tracker.line+'%';paint();
};
feed.onclick=e=>{
  const r=feed.getBoundingClientRect(),scale=Math.min(r.width/1280,r.height/720);
  const f=options.axis==='y'?(e.clientY-r.top-r.height/2)/(720*scale):(e.clientX-r.left-r.width/2)/(1280*scale);
  $('line').value=Math.round(50+100*f);$('line').oninput();
};
$('boxes').onchange=paint;
$('full').onclick=async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await $('viewer').requestFullscreen()}
  catch{message('Full screen is unavailable in this browser.')}
};
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){
    last=0;
    if(isFile()&&running)setRunning(false);
    if(source==='camera'&&stream)$('stop').click();
  }
});
window.addEventListener('pagehide',release);
window.addEventListener('pageshow',e=>{if(e.persisted)startDemo(true)});
road.onload=paint;
startDemo(true);navigate();requestAnimationFrame(animate);

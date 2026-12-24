'use strict';
// Coordinates and distances in the tracker use a 320 x 180 analysis grid.
const Traffic = (() => {
  class Tracker {
    constructor(line=50, axis='y') {
      this.axis=axis;
      this.line=line;
      this.tracks=[];
      this.next=1;
    }
    side(point) {
      const delta=point[this.axis]-this.line*(this.axis==='y'?1.8:3.2);
      return Math.abs(delta)<=3?0:Math.sign(delta);
    }
    setLine(pct) {
      this.line=pct;
      for (const t of this.tracks) t.side=this.side(t);
    }
    update(points, time) {
      const events=[], pairs=[], used=new Set();
      for (const t of this.tracks) {
        t.seen=false;
        const dt=Math.min(.25,time-t.time);
        for (const p of points) {
          const d=Math.hypot(t.x+t.vx*dt-p.x,t.y+t.vy*dt-p.y);
          if(d<Math.min(40,12+dt*130)) pairs.push({t,p,d});
        }
      }
      pairs.sort((a,b)=>a.d-b.d);
      for(const {t,p} of pairs) {
        if(t.seen||used.has(p)) continue;
        used.add(p);
        const side=this.side(p), dt=Math.max(.015,time-t.time);
        if(!t.counted && t.side && side && side!==t.side) {
          const dir=this.axis==='y'?(side>0?'Down':'Up'):(side>0?'Right':'Left');
          events.push({time,id:t.id,dir,line:this.line});
          t.counted=true;
        }
        if(side) t.side=side;
        t.vx=.55*t.vx+.45*(p.x-t.x)/dt;
        t.vy=.55*t.vy+.45*(p.y-t.y)/dt;
        Object.assign(t,p,{time,seen:true});
      }
      this.tracks=this.tracks.filter(t=>time-t.time<.42);
      for(const p of points) if(!used.has(p)) {
        this.tracks.push({...p,time,seen:true,id:this.next++,vx:0,vy:0,side:this.side(p),counted:false});
      }
      return events;
    }
  }

  class Detector {
    constructor(threshold=34,minArea=80) {
      this.threshold=threshold;
      this.minArea=minArea;
      this.bg=new Float32Array(320*180);
      this.mask=new Uint8Array(this.bg.length);
      this.stack=new Int32Array(this.bg.length);
      this.ready=false;
    }
    scan(rgba) {
      const {bg,mask,stack}=this;
      let changed=0;
      for(let i=0,k=0;i<bg.length;i++,k+=4) {
        const luma=(rgba[k]*3+rgba[k+1]*6+rgba[k+2])/10;
        if(!this.ready) bg[i]=luma;
        const diff=luma-bg[i];
        mask[i]=Math.abs(diff)>this.threshold?1:0;
        changed+=mask[i];
        bg[i]+=diff*(mask[i]?.006:.047);
      }
      this.ready=true;
      // Ignore large scene cuts, then initialise on the next frame.
      if(changed>bg.length*.58) {this.ready=false;return []}
      const points=[];
      for(let i=0;i<mask.length;i++) {
        if(!mask[i]) continue;
        let count=0,x0=320,y0=180,x1=0,y1=0,sx=0,sy=0,n=1;
        stack[0]=i;mask[i]=0;
        while(n) {
          const pos=stack[--n], x=pos%320, y=(pos/320)|0;
          sx+=x;sy+=y;count++;
          x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
          for(let row=Math.max(0,y-1);row<=Math.min(179,y+1);row++) {
            for(let col=Math.max(0,x-1);col<=Math.min(x+1,319);col++) {
              const j=row*320+col;
              if(mask[j]) {mask[j]=0;stack[n++]=j}
            }
          }
        }
        if(count>=this.minArea && count<11520 && x1-x0>3 && y1-y0>3)
          points.push({x:sx/count,y:sy/count,w:x1-x0+1,h:y1-y0+1,count});
      }
      return points.sort((a,b)=>b.count-a.count).slice(0,64);
    }
  }
  // Repeatable traffic with variable gaps and six independent lane speeds.
  function highway(t) {
    const objects=[];
    const gap=[121,172,93,153,212,117,260,137,111,209,101,172];
    const loop=gap.reduce((s,x)=>s+x,0);
    [81,112,141,179,209,239].forEach((x,lane)=>{
      const speed=[34,49,43,40,37,52][lane];
      let dist=t*speed+[47,245,443,860,750,377][lane];
      for(let i=0;i<gap.length;i++) {
        const y=(dist%loop+loop)%loop-38;
        const color=(i*5+lane*3)%9;
        if(y>-26&&y<206) objects.push({x,y:lane<3?180-y:y,w:15,h:color===8?39:32,color,up:lane<3});
        dist+=gap[(i+lane*3)%gap.length];
      }
    });
    return objects;
  }
  function stats(events,seconds) {
    const bins=Array(20).fill(0);
    let up=0;
    for(const e of events) {
      if(e.dir==='Up'||e.dir==='Left') up++;
      const i=19-Math.floor((seconds-e.time)/3);
      if(i>=0&&i<20) bins[i]++;
    }
    return {up,down:events.length-up,bins,recent:bins.reduce((a,b)=>a+b,0)};
  }
  function csv(events) {
    return 'elapsed_seconds,track_id,direction,line_percent\r\n'+events.map(e=>
      [e.time.toFixed(3),e.id,e.dir,e.line].join(',')).join('\r\n');
  }
  return {Tracker,Detector,highway,stats,csv};
})();
if(typeof module!=='undefined') module.exports=Traffic;

/* locomotion.js — إعدادات المشي لكل الشخصيات (مكان واحد لكل الفصول)
   --------------------------------------------------------------------------
   Everything about how people walk lives here, so future chapters don't fix the same things again.
   Units are per SECOND (movement is the same at 30, 60 or 144 fps).
     cafe.*  : the big portraits in the café. Pixels of the 1376×768 café picture.
               speed (px/s), accel / decel (px/s²), stepLen (px walked per step), bob (px of up-down per step),
               settle (ms to drop a dialogue gesture before walking).
     mem.*   : the small sprites in the playable memories. Room units (1 unit = 4 screen px; a person ≈ 46 units).
               speed, accel, decel, cycle (units walked for one full 8-frame cycle = two steps),
               frames (frames in the walk cycle), contact (frames where a foot lands → footstep sound).
               The animation speed comes from the distance walked, so feet never slide: frames/s = speed / cycle × frames.
   LOCO.move(o, dt, cfg)  moves o.x toward o.target (and o.y toward o.targetY if given) with a soft start and a
   stop that lands exactly on the spot (no overshoot, no correcting step). Returns true on the frame it arrives.
   o keeps: x, v (signed speed), dist (distance walked, drives the animation). */
(()=>{'use strict';
const LOCO={
 cafe:{
  abd:{speed:170,accel:360,decel:300,stepLen:92,bob:1.4,settle:420},
  g2: {speed:160,accel:340,decel:300,stepLen:84,bob:1.2,settle:460},
  default:{speed:165,accel:350,decel:300,stepLen:88,bob:1.3,settle:420}},
 mem:{
  abd: {speed:30,accel:110,decel:95,cycle:34,frames:8,contact:[0,4]},
  girl:{speed:27,accel:100,decel:90,cycle:30,frames:8,contact:[0,4]},
  mgr: {speed:17,accel:60,decel:55,cycle:32,frames:8,contact:[0,4]}},
 // longest frame step we accept (a hitch or a background tab won't teleport anyone)
 maxDt:.05,
 move(o,dt,c){dt=Math.min(dt,LOCO.maxDt);
  const d=o.target-o.x,ad=Math.abs(d);
  if(ad<.35&&Math.abs(o.v||0)<c.speed*.25){o.x=o.target;o.v=0;return true}
  // the fastest speed from which we can still stop exactly on the target
  const brake=Math.sqrt(2*c.decel*ad),want=Math.sign(d)*Math.min(c.speed,brake);
  const v=o.v||0,dv=want-v,lim=(Math.abs(want)>Math.abs(v)&&Math.sign(want)===Math.sign(v||want)?c.accel:c.decel)*dt;
  o.v=v+Math.max(-lim,Math.min(lim,dv));
  let step=o.v*dt;if(Math.sign(step)===Math.sign(d)&&Math.abs(step)>ad)step=d; // never pass the target
  o.x+=step;o.dist=(o.dist||0)+Math.abs(step);
  if(Math.abs(o.target-o.x)<.35&&Math.abs(o.v)<c.speed*.35){o.x=o.target;o.v=0;return true}
  return false},
 // which frame of the walk cycle goes with the distance walked
 frame(o,c){return Math.floor((o.dist||0)/(c.cycle/c.frames))%c.frames},
 // true when the frame just changed into a foot-contact frame (play a footstep)
 stepNow(prevFrame,frame,c){return frame!==prevFrame&&c.contact.includes(frame)}};
window.LOCO=LOCO;
})();

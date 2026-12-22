import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { finish } from './materials';
import { layout, pose, advance, phase } from './assembly.js';
import { createServiceLink } from './serviceLink.js';

const diagonal = Math.PI / 4;
const pitch = .365;
const levels = [2.99, .91, -1.06, -2.75];
const heights = [.5, .44, .47, .57];
const half = 4.1;
const keys = ['app', 'services', 'kernel', 'hardware'];

function mesh(parent, geometry, material, x=0,y=0,z=0) {
  const item = new THREE.Mesh(geometry, material);
  item.position.set(x,y,z);
  parent.add(item);
  return item;
}

function plate(parent, kind, side, height, radius) {
  const board = mesh(parent, new RoundedBoxGeometry(side,height,side,5,radius), finish(kind,side,height));
  board.rotation.y = diagonal;
  return board;
}

function hardware(parent) {
  const base = plate(parent, 'ALLOY', 4.06, heights[3], .09);
  const vents = [];
  const black = new THREE.MeshBasicMaterial({color:0x030304});
  for (let face=0; face<4; face++) {
    for (let i=-13;i<=13;i++) {
      vents.push(new THREE.BoxGeometry(.056,.337,.029)
        .translate(i*.118,-.052,2.028).rotateY(face*Math.PI/2));
    }
  }
  mesh(base,mergeGeometries(vents),black);
  const silver = new THREE.MeshStandardMaterial({color:0xcacace, metalness:.65, roughness:.28});
  for(const x of [-1.72,1.72]) for(const z of [-1.72,1.72]) {
    mesh(base,new THREE.CylinderGeometry(.119,.119,.01,36),black,x,.288,z);
    mesh(base,new THREE.TorusGeometry(.12,.012,8,40),silver,x,.294,z).rotation.x=-Math.PI/2;
    mesh(base,new THREE.CylinderGeometry(.066,.065,.018,6),silver,x,.295,z);
    mesh(base,new THREE.BoxGeometry(.083,.006,.018),black,x,.306,z);
  }
}

function stamp(parent, texture, width, height, y, yaw=0) {
  const decal = mesh(parent, new THREE.PlaneGeometry(width,height),
    new THREE.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false}),0,y);
  decal.rotation.order='YXZ';
  decal.rotation.x=-Math.PI/2;
  decal.rotation.y=yaw;
  return decal;
}

function lettering() {
  const label = document.createElement('canvas');
  label.width=512;
  label.height=256;
  const ink=label.getContext('2d');
  ink.font='900 212px Helvetica, Arial, sans-serif';
  ink.textAlign='center';
  ink.letterSpacing='-18px';
  ink.fillText('WA',245,209);
  return new THREE.CanvasTexture(label);
}

function moduleGeometry() {
  const pins = [];
  for (let side=0;side<4;side++) {
    for(let i=0;i<15;i++) {
      pins.push(new THREE.BoxGeometry(.048,.092,.062)
        .translate((i-7)*.107,-.236,.876).rotateY(side*Math.PI/2));
    }
  }
  return {
    contacts:mergeGeometries(pins),
    chip:new RoundedBoxGeometry(1.83,heights[1],1.83,5,.056),
    core:new THREE.CylinderGeometry(.015,.015,1,10),
    halo:new THREE.CylinderGeometry(.044,.044,1,10),
    pin:new THREE.CylinderGeometry(.037,.037,.021,14),
  };
}

function serviceModule(root, texture, name, geometry) {
  const part = new THREE.Group();
  root.add(part);
  const body = new THREE.Group();
  part.add(body);
  const chip = mesh(body,geometry.chip,finish('SILICON',1.83,heights[1]));
  chip.rotation.y=diagonal;
  chip.userData.layer = name;
  mesh(chip,geometry.contacts,new THREE.MeshStandardMaterial({
    color:0xffc644,metalness:.52,roughness:.3,emissive:0x654500,
  }));
  // The icon sits on the front half, leaving a centred connector pad.
  stamp(body,texture,.60,.75,.225).position.z=.55;
  mesh(body,new THREE.CylinderGeometry(.245,.245,.014,40),
    new THREE.MeshBasicMaterial({color:0x101212}),0,.225);
  mesh(body,new THREE.TorusGeometry(.239,.012,8,40),
    new THREE.MeshStandardMaterial({color:0xc8c8b9,roughness:.3,metalness:.55}),0,.235).rotation.x=-Math.PI/2;
  const beams = [];
  const core = new THREE.MeshBasicMaterial({color:0xecff40});
  const halo = new THREE.MeshBasicMaterial({color:0xc5fb17, transparent:true,
    opacity:.1, blending:THREE.AdditiveBlending,depthWrite:false});
  const pins = new THREE.MeshStandardMaterial({color:0xddba42,emissive:0x847311,metalness:.3});
  for(let level=0;level<3;level++) {
    const beam = new THREE.Group();
    part.add(beam);
    beams.push(beam);
    for(let i=0;i<4;i++) {
      const x=(i-1.5)*.092, z=(i%2-.5)*.06;
      mesh(beam,geometry.core,core,x,0,z);
      mesh(beam,geometry.halo,halo,x,0,z);
      mesh(beam,geometry.pin,pins,x,-.49,z);
    }
  }
  return {part,body,chip,beams,name,progress:0,delay:0};
}

export function createStack(canvas, onPick, onTurn, onLabel, onFirstPaint) {
  const renderer = new THREE.WebGLRenderer({canvas,antialias:true,alpha:true});
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-3,3,half,-half,.1,60);
  const root = new THREE.Group();
  scene.add(root);
  scene.add(new THREE.HemisphereLight(0xffffff,0xc5b48a,1.6));
  const light = new THREE.DirectionalLight(0xffffff,3.5);
  light.position.set(-5,6,3);
  scene.add(light);
  const tiers = keys.map((layer)=>{
    const group = new THREE.Group();
    group.userData.layer=layer;
    root.add(group);
    return group;
  });
  const application = plate(tiers[0],'ACRYLIC',3.8,heights[0],.075);
  const wa = lettering();
  stamp(tiers[0],wa,1.32,1.03,.255,-diagonal*.78);
  const kernel = plate(tiers[2],'SMOKE',4.01,heights[2],.066);
  hardware(tiers[3]);
  const loader = new THREE.TextureLoader();
  const textures = [wa];
  const geometry=moduleGeometry();
  const modules = ['storage','reply','identity','network'].map(name=>{
    const image=loader.load('/assets/modules/'+name+'.svg',invalidate);
    textures.push(image);
    return serviceModule(tiers[1],image,name,geometry);
  });
  const drawLink=createServiceLink(tiers[1]);
  const service=Object.fromEntries(modules.map(entry=>[entry.name,entry]));
  const objects = [application,kernel,tiers[3].children[0],...modules.map(item=>item.chip)];
  const pointer = new THREE.Vector2();
  const ray = new THREE.Raycaster();
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  let selected, hot, active, frame, drag, disposed=false, compact=false;
  let slots=new Map(), linked=false, cable=0, lastTime=0;
  const current={yaw:0,pitch,spread:1};
  const target={...current};
  const centre = new THREE.Vector3();

  function invalidate() {
    if (!frame && !disposed) frame=requestAnimationFrame(render);
  }
  function render(now) {
    frame=0;
    const dt=reduced.matches ? Infinity : lastTime ? Math.min(60,now-lastTime) : 0;
    lastTime=now;
    for (const key of Object.keys(current)) {
      const difference = target[key]-current[key];
      if (reduced.matches || Math.abs(difference)<.0005) current[key]=target[key];
      else { current[key]+=difference*(drag?.moved ? .55 : .18); invalidate(); }
    }
    const {yaw,spread}=current;
    root.rotation.y=yaw;
    camera.position.set(0,20*Math.sin(current.pitch),20*Math.cos(current.pitch));
    camera.lookAt(0,0,0);
    camera.updateMatrixWorld();
    const y=levels.map(value=>value*spread);
    tiers.forEach((tier,i)=>{
      tier.position.y=y[i];
      onLabel(i, (1-centre.set(0,y[i],0).project(camera).y)*50);
    });
    const clearance=y[0]-y[1]-(heights[0]+heights[1])/2;
    // Disconnect the lateral cable first, then release the module.
    if(!linked) cable=advance(cable,0,dt,280);
    const removing=modules.some(m=>!slots.has(m.name) && m.progress>0);
    let moving=false;
    for(const entry of modules) {
      const {name,part}=entry;
      if(!slots.has(name)) {
        if(!cable || (name!=='identity' && name!=='storage')) {
          entry.progress=advance(entry.progress,0,dt,740);
        }
        continue;
      }
      const [x,z]=slots.get(name);
      if(!entry.progress) part.position.set(x,0,z);
      if(removing && !reduced.matches) continue;
      part.position.x=advance(part.position.x,x,dt,245);
      part.position.z=advance(part.position.z,z,dt,245);
      if(part.position.x===x && part.position.z===z) entry.socket=slots.get(name);
      else moving=true;
    }
    const waiting=(moving || removing) && !reduced.matches;
    if(waiting) invalidate();
    for(const entry of modules) {
      const {name,part,body,beams}=entry;
      const present=slots.has(name);
      if(present && !waiting) {
        entry.delay=Math.max(0,entry.delay-dt);
        if(!entry.delay) entry.progress=advance(entry.progress,1,dt,940);
      }
      if(entry.progress!==Number(present)) invalidate();
      const {chip,links}=pose(entry.progress);
      body.visible=chip>0;
      body.scale.setScalar(chip);
      body.position.y=(1-chip)*Math.min(.92,clearance);
      part.visible=entry.progress>0;
      beams.forEach((beam,i)=>{
        const high=y[i]-heights[i]/2;
        const low=y[i+1]+heights[i+1]/2;
        // Both ends share the centre of the service, even while it moves.
        const length=(high-low)*links[i];
        beam.visible=length>0;
        beam.position.y=low+length/2-y[1];
        beam.scale.y=length;
      });
    }
    const {identity,storage}=service;
    if(linked && !waiting && identity.progress===1 && storage.progress===1) {
      cable=advance(cable,1,dt,540);
    }
    if(cable!==Number(linked)) invalidate();
    drawLink(identity.part.position,storage.part.position,cable,clearance);
    const focus=hot || active;
    for(const board of objects){
      const name=board.userData.layer || board.parent.userData.layer;
      const docking=service[name]?.progress;
      const flash=docking ? phase(docking,.46,.64)*(1-phase(docking,.64,1)) : 0;
      const highlighted=focus===name || (focus==='services' && !!board.userData.layer);
      board.material.uniforms.highlight.value=highlighted ? 1 : flash;
    }
    renderer.render(scene,camera);
    if (selected && onFirstPaint) {
      onFirstPaint();
      onFirstPaint=null;
    }
    if(!frame) lastTime=0;
  }
  function resize() {
    const {clientWidth:w,clientHeight:h}=canvas;
    if(!w || !h) return;
    renderer.setPixelRatio(Math.max(1.5, Math.min(2,window.devicePixelRatio)));
    renderer.setSize(w,h,false);
    camera.top = Math.max(half,2.93*h/w);
    camera.bottom=-camera.top;
    camera.right=camera.top*w/h;
    camera.left=-camera.right;
    camera.updateProjectionMatrix();
    invalidate();
  }
  function pick(event) {
    const rect=canvas.getBoundingClientRect();
    pointer.set(2*(event.clientX-rect.left)/rect.width-1,1-2*(event.clientY-rect.top)/rect.height);
    ray.setFromCamera(pointer,camera);
    const hit=ray.intersectObjects(objects.filter(obj=>!obj.userData.layer || service[obj.userData.layer].progress===1),false)[0]?.object;
    return hit && (hit.userData.layer || hit.parent.userData.layer);
  }
  function down(event) {
    if(event.button!==0 || drag) return;
    drag={x:event.clientX,y:event.clientY,id:event.pointerId,...target};
  }
  function move(event) {
    if(!drag) {
      const next=pick(event);
      if (next===hot) return;
      hot=next;
      canvas.style.cursor=hot?'pointer':'grab';
      invalidate();
      return;
    }
    if(drag.id!==event.pointerId) return;
    const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
    if(!drag.moved && Math.hypot(dx,dy)<5) return;
    drag.moved=true;
    hot=null;
    canvas.style.cursor='grabbing';
    target.yaw=drag.yaw+dx*5/canvas.clientWidth;
    target.pitch=THREE.MathUtils.clamp(drag.pitch+dy*.003,.17,.525);
    onTurn(true);
    invalidate();
  }
  function up(event) {
    if(drag?.id!==event.pointerId) return;
    if(!drag.moved && event.type==='pointerup') {
      const name=pick(event);
      if(name) onPick(name);
    }
    drag=null;
    canvas.style.cursor='grab';
    invalidate();
  }
  function leave(){hot=null;invalidate();}
  const observer=new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  return {
    pointerdown:down, pointermove:move, pointerup:up, pointercancel:up,
    lostpointercapture:up, pointerleave:leave,
    replay() {
      if(reduced.matches) return;
      cable=0;
      selected.forEach((id,index)=>{
        service[id].progress=0;
        service[id].delay=index*350;
      });
      invalidate();
    },
    update(services,collapsed,focus,connect) {
      if(services!==selected) {
        // Keep a chip in its original socket if removal is reversed before
        // the surrounding modules start moving into the vacated space.
        const occupied=new Map();
        for(const m of modules) {
          if(m.progress>0 && m.socket) occupied.set(m.name,m.socket);
        }
        slots=layout(services,occupied);
        modules.forEach(entry=>{
          if(!entry.progress) entry.socket=slots.get(entry.name);
          entry.delay=0;
          if(!selected && slots.has(entry.name)) {
            entry.progress=1;
            const [x,z]=slots.get(entry.name);
            entry.part.position.set(x,0,z);
          }
        });
        selected=services;
      }
      linked=connect;
      active=focus;
      compact=collapsed;
      target.spread=compact ? .39 : 1;
      if(compact) target.pitch=.22;
      else if(current.spread!==1) target.pitch=pitch;
      invalidate();
    },
    rotate(delta) {
      if(delta===0) { target.yaw=0; target.pitch=compact ? .22 : pitch; }
      else target.yaw+=delta;
      onTurn(delta!==0);
      invalidate();
    },
    dispose() {
      disposed=true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      const resources=new Set();
      scene.traverse(item=>{
        if(item.geometry) resources.add(item.geometry);
        if(item.material) resources.add(item.material);
      });
      resources.forEach(resource=>resource.dispose());
      textures.forEach(texture=>texture.dispose());
      renderer.dispose();
    }
  };
}

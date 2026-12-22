import * as THREE from 'three';
import {phase} from './assembly.js';

// A raised cable between two service sockets. Keep one mesh and reveal it
// from the provider end using the tube's indexed rings.
export function createServiceLink(parent) {
  const group = new THREE.Group();
  parent.add(group);
  const path = new THREE.CubicBezierCurve3(
    new THREE.Vector3(0,0,0), new THREE.Vector3(.06,1,0),
    new THREE.Vector3(.94,1,0), new THREE.Vector3(1,0,0)
  );
  const rings = 64;
  const wire = new THREE.MeshBasicMaterial({color:0xdbff42});
  const halo = new THREE.MeshBasicMaterial({
    color:0xccff18,transparent:true,opacity:.19,
    blending:THREE.AdditiveBlending,depthWrite:false,
  });
  const cable = new THREE.Group();
  group.add(cable);
  for(const [r,material] of [[.025,wire],[.058,halo]]) {
    cable.add(new THREE.Mesh(new THREE.TubeGeometry(path,rings,r,8,false),material));
  }
  const tip = new THREE.Mesh(new THREE.SphereGeometry(.057,12,12),new THREE.MeshBasicMaterial({color:0xffffff}));
  group.add(tip);
  const socket = new THREE.Mesh(new THREE.CylinderGeometry(.077,.077,.035,18),wire);
  const end=socket.clone();
  group.add(socket,end);
  return (source, destination, progress, clearance) => {
    group.visible=progress>0;
    if(!group.visible) return;
    const dx=destination.x-source.x, dz=destination.z-source.z;
    const distance=Math.hypot(dx,dz);
    const offset=.6;
    const length=distance-2*offset;
    group.position.set(source.x+offset*dx/distance,.24,source.z+offset*dz/distance);
    group.rotation.y=-Math.atan2(dz,dx);
    cable.scale.set(length,Math.min(.72,clearance*.78),1);
    const fraction=phase(progress);
    for(const strand of cable.children) {
      strand.geometry.setDrawRange(0,Math.round(rings*fraction)*8*6);
    }
    path.getPointAt(fraction,tip.position).multiply(cable.scale);
    tip.visible=fraction<1;
    socket.scale.setScalar(phase(progress,0,.18));
    end.position.x=length;
    end.scale.setScalar(phase(progress,.82,1));
  };
}

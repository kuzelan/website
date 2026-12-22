// Service slots are in the same horizontal plane. Keep occupied slots stable
// while another module docks, then close gaps after a removal finishes.
const sockets = [[-1.34,0], [1.34,0], [0,1.34], [0,-1.34]];
export function layout(names, previous = new Map()) {
  if (names.length === 1) return new Map([[names[0],[0,0]]]);
  // If the front chip leaves a full stack, keep the rear chip in place.
  // Sliding it straight through the middle would intersect both side chips.
  const free = new Set(sockets.slice(0,names.length));
  if(names.length===3 && names.some(id=>previous.get(id)===sockets[3])
      && !names.some(id=>previous.get(id)===sockets[2])) {
    free.delete(sockets[2]);
    free.add(sockets[3]);
  }
  const result = new Map();
  for (const id of names) {
    const slot=previous.get(id);
    if (free.delete(slot)) result.set(id,slot);
  }
  for (const id of names) {
    if (result.has(id)) continue;
    const slot=free.values().next().value;
    result.set(id,slot);
    free.delete(slot);
  }
  return result;
}

export function phase(t, start=0, end=1) {
  const u=Math.min(1,Math.max(0,(t-start)/(end-start)));
  return u*u*(3-2*u);
}

// Run the same stages backwards to disconnect before lifting a chip.
// A change of direction always continues from the last rendered position.
export function pose(progress) {
  return {
    chip: phase(progress,.09,.6),
    links: [phase(progress,.61,1),phase(progress,.42,.69),phase(progress,0,.32)],
  };
}

export function advance(value, destination, dt, duration) {
  const step=dt/duration;
  return value + Math.sign(destination-value)*Math.min(step,Math.abs(destination-value));
}

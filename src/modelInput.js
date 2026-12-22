// Keep the first gesture while the model loads. Picking needs the camera and
// object transforms from the first rendered frame, even on a quick tap.
export function createModelInput(request) {
  const pending=[];
  let model, touch;
  function send(action,value) {
    if(model) return model[action](value);
    if(!pending.length) request();
    if(action==='pointermove' && pending.at(-1)?.action===action) pending.pop();
    pending.push({action,value});
  }
  return {
    send,
    pointer(event) {
      const {type,button,pointerId,clientX,clientY}=event;
      const point={type,button,pointerId,clientX,clientY};
      if(type==='pointerdown') {
        if(button!==0) return;
        event.currentTarget.setPointerCapture(pointerId);
        // A finger landing on the poster may just be starting a page scroll.
        if(!model && event.pointerType==='touch') {
          touch=event.isPrimary ? point : null;
          return;
        }
      } else if(touch?.pointerId===pointerId) {
        const dx=Math.abs(clientX-touch.clientX);
        const dy=Math.abs(clientY-touch.clientY);
        if(type==='pointermove' && Math.max(dx,dy)<5) return;
        if((type!=='pointermove' && type!=='pointerup') || (dy>=5 && dy>dx)) {
          touch=null;
          return;
        }
        send('pointerdown',touch);
        touch=null;
      } else if(!model && !pending.length) {
        return;
      }
      send(type,point);
    },
    ready(stack) {
      model=stack;
      for(const {action,value} of pending) model[action](value);
      pending.length=0;
    },
    reset() {
      model=null;
      touch=null;
      pending.length=0;
    },
  };
}

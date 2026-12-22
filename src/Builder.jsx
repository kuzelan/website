import React, {useEffect, useRef, useState} from 'react';
import { ArrowDownIcon } from '@phosphor-icons/react/ArrowDown';
import { ArrowRightIcon } from '@phosphor-icons/react/ArrowRight';
import { ArrowCounterClockwiseIcon } from '@phosphor-icons/react/ArrowCounterClockwise';
import { ArrowsClockwiseIcon } from '@phosphor-icons/react/ArrowsClockwise';
import { ArrowsInLineVerticalIcon } from '@phosphor-icons/react/ArrowsInLineVertical';
import { ArrowsOutLineVerticalIcon } from '@phosphor-icons/react/ArrowsOutLineVertical';
import { CheckIcon } from '@phosphor-icons/react/Check';
import { PlusIcon } from '@phosphor-icons/react/Plus';
import { XIcon } from '@phosphor-icons/react/X';
import { PlayIcon } from '@phosphor-icons/react/Play';
import {apps,services,layers,check,notebookLink} from './recipes.js';
import {createModelInput} from './modelInput.js';


export function Builder({header}) {
  const canvas=useRef(null);
  const [model,setModel]=useState(null);
  const [painted,setPainted]=useState(false);
  const [requested,setRequested]=useState(false);
  const [input]=useState(()=>createModelInput(()=>setRequested(true)));
  const labels=useRef([]);
  const [unavailable,setUnavailable]=useState(false);
  const [turned,setTurned]=useState(false);
  const [compact,setCompact]=useState(false);
  const [focus,setFocus]=useState(null);
  const [mode,setMode]=useState('home');
  const [app,setApp]=useState('photo');
  const [chosen,setChosen]=useState(['storage','reply']);
  const recipe=apps[app];
  const report=check(recipe,chosen);
  const linked=notebookLink(recipe,chosen);
  const info=layers[focus] || services[focus];

  // On touch devices the existing poster is the initial view. Avoid creating
  // a GPU context when someone just reads the page or scrolls to Project.
  useEffect(()=>{
    if(!window.matchMedia('(max-width: 760px), (pointer: coarse)').matches) setRequested(true);
  },[]);
  useEffect(()=>{
    if(!requested) return;
    const node=canvas.current;
    let cancelled=false;
    let stack;
    import('./stack.js').then(({createStack})=>{
      if(cancelled) return;
      if(!node.getContext('webgl2',{alpha:true,antialias:true})) {
        setUnavailable(true);
        return;
      }
      stack=createStack(node,setFocus,setTurned,(i,percent)=>{
        labels.current[i].style.top=percent+'%';
      },()=>{
        input.ready(stack);
        setPainted(true);
      });
      setModel(stack);
    }).catch(error=>{
      if(cancelled) return;
      console.error('Could not start the interactive model',error);
      setUnavailable(true);
    });
    return ()=>{cancelled=true;input.reset();stack?.dispose();};
  },[requested,input]);
  useEffect(()=>{
    model?.update(chosen,compact,focus,linked);
  },[chosen,compact,focus,linked,model]);

  function go(next){
    setFocus(null);
    setMode(next);
    setCompact(false);
    if(next==='home'){
      setApp('photo');
      setChosen(['storage','reply']);
      input.send('rotate',0);
    }
  }
  function toggle(id){
    setCompact(false);
    setChosen(items=>items.includes(id)?items.filter(item=>item!==id):[...items,id]);
  }
  function rotate(event){
    if(event.key==='ArrowLeft' || event.key==='ArrowRight'){
      event.preventDefault();
      input.send('rotate',event.key==='ArrowLeft'?-.32:.32);
    }
    if(event.key==='Home') input.send('rotate',0);
  }

  return <section id="builder" className="builder" tabIndex={-1} aria-label="Interactive system builder" onKeyDown={event=>{
    if(event.key==='Escape') focus?setFocus(null):go(mode==='report'?'build':'home');
  }}>
    {header}
    <div className="workspace" onClickCapture={event=>{
      if(event.target.closest('button')) setRequested(true);
    }}>
      <section className="story" aria-live="polite">
        {info ? <div className="inspect">
          <button className="exit" onClick={()=>setFocus(null)}><XIcon/> Close</button>
          <h2>{info.title}</h2>
          <p>{info.detail}</p>
          {focus==='services' && <div className="chips">
            {chosen.length===0?'No services connected':chosen.map(id=>
              <button key={id} onClick={()=>setFocus(id)}>{services[id].title} <ArrowRightIcon/></button>)}
          </div>}
          <button className="primary" onClick={()=>go('build')}>{mode==='home'?'Assemble a system':'Edit system'} <ArrowRightIcon weight="bold"/></button>
        </div> : mode==='home' ? <div className="cover">
          <h1>Build systems<br/><strong>from proven<br/>components.</strong></h1>
          <p>Kuzelan is an open-source research project exploring how to build an operating system from reusable services.</p>
          <button className="primary" onClick={()=>go('build')}>Assemble a system <ArrowRightIcon weight="bold"/></button>
        </div> : mode==='build' ? <div className="configure">
          <button className="exit" onClick={()=>go('home')}><XIcon/> Exit builder</button>
          <label htmlFor="application">WebAssembly app</label>
          <select id="application" value={app} onChange={event=>setApp(event.target.value)}>
            {Object.entries(apps).map(([key,option])=><option key={key} value={key}>{option.title}</option>)}
          </select>
          <p>{recipe.goal}</p>
          {Object.entries(services).map(([id,service])=>
            <button className="service" key={id} aria-pressed={chosen.includes(id)} onClick={()=>toggle(id)}>
              <img src={'/assets/modules/'+id+'.svg'} alt=""/>
              <span>{service.title}<small>{app==='notes' && id==='identity' ? 'Tell Storage whose notes to open' : service.summary}</small></span>
              {chosen.includes(id)?<CheckIcon weight="bold"/>:<PlusIcon/>}
            </button>)}
          <button className="primary" onClick={()=>go('report')}>Check connections <ArrowRightIcon weight="bold"/></button>
        </div> : <div className="inspect">
          <button className="exit" onClick={()=>go('home')}><XIcon/> Exit builder</button>
          <div className="eyebrow">{recipe.title} / Model check</div>
          <h2>{report.issue?'Check the services.':'The pieces fit.'}</h2>
          <p>{report.description}</p>
          <small>This simulation checks the connections against the example’s rules. A formal proof would also need evidence about the implementation.</small>
          {report.issue && <button className="primary" onClick={()=>toggle(report.issue)}>{report.action} <ArrowRightIcon weight="bold"/></button>}
          <button className={report.issue?'edit':'primary'} onClick={()=>go('build')}>Edit system <ArrowRightIcon/></button>
        </div>}
      </section>
      <div className="model">
        {!painted && !unavailable && <img className="poster" src="/assets/stack.jpg" width="586" height="820"
          alt="WebAssembly app connected to Storage and Reply broker above the seL4 kernel and hardware" fetchPriority="high" />}
        {unavailable ? <div className="fallback">3D needs WebGL 2. Select a layer to explore it.</div> :
          <canvas ref={canvas} tabIndex={0} role="group" aria-label="3D system. Drag or use the left and right arrows to rotate. Home resets the view." onKeyDown={rotate}
            onPointerDown={input.pointer} onPointerMove={input.pointer} onPointerUp={input.pointer}
            onPointerCancel={input.pointer} onLostPointerCapture={input.pointer} onPointerLeave={input.pointer}/>}
        {linked && <span className="dependency" role="status" aria-label="Identity supplies the caller to Storage">Identity <ArrowRightIcon aria-hidden="true"/> Storage</span>}
        <div className="labels">
          {Object.entries(layers).map(([id,layer],i)=>
            <button key={id} ref={node=>{labels.current[i]=node;}} aria-pressed={id===focus || (id==='services' && !!services[focus])}
              onClick={()=>setFocus(focus===id?null:id)}>{layer.title}</button>)}
        </div>
      </div>
    </div>
    <footer>
      <a className="page-link" href="#project">About Kuzelan <ArrowDownIcon aria-hidden="true"/></a>
      {!unavailable && <div className="tools">
        {mode!=='home' && chosen.length>0 && <button onClick={()=>{setCompact(false);input.send('replay');}} aria-label="Replay assembly"><PlayIcon/><span>Replay assembly</span></button>}
        {turned && <button onClick={()=>input.send('rotate',0)} aria-label="Reset view"><ArrowCounterClockwiseIcon/><span>Reset view</span></button>}
        <button onClick={()=>{setRequested(true);setCompact(!compact);}} aria-label={compact?'Separate layers':'Bring layers together'}>
          {compact?<ArrowsOutLineVerticalIcon/>:<ArrowsInLineVerticalIcon/>}
          <span>{compact?'Separate':'Collapse'}</span>
        </button>
        <button onClick={()=>input.send('rotate',.55)} aria-label="Rotate model"><ArrowsClockwiseIcon/><span>Drag to rotate</span></button>
      </div>}
    </footer>
  </section>;
}

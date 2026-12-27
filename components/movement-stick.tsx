'use client';
import {useCallback,useEffect,useRef,useState,type PointerEvent} from 'react';
export function MovementStick({onMove,onStart,driving,autoRun=true,racing=false,flight=false}:{onMove:(x:number,y:number)=>void;onStart:()=>void;driving:boolean;autoRun?:boolean;racing?:boolean;flight?:boolean}){
 const pointer=useRef<number|null>(null),[thumb,setThumb]=useState({x:0,y:0}),[power,setPower]=useState(0);
 const notify=useRef(onMove);
 useEffect(()=>{notify.current=onMove;},[onMove]);
 const center=useCallback(()=>{
  if(pointer.current===null)return;
  pointer.current=null;setThumb({x:0,y:0});setPower(0);notify.current(0,0);
 },[]);
 useEffect(()=>{
  // Some mobile browsers pause a drag without sending pointercancel on blur.
  const hidden=()=>{if(document.hidden)center();};
  window.addEventListener('blur',center);
  document.addEventListener('visibilitychange',hidden);
  return ()=>{
   window.removeEventListener('blur',center);
   document.removeEventListener('visibilitychange',hidden);
   if(pointer.current!==null){pointer.current=null;notify.current(0,0);}
  };
 },[center]);
 const move=(e:PointerEvent<HTMLDivElement>)=>{
  if(pointer.current!==e.pointerId)return;
  const rect=e.currentTarget.getBoundingClientRect(),range=rect.width*.32;
  if(!(range>0)){center();return;}
  const dx=e.clientX-rect.left-rect.width/2,dy=e.clientY-rect.top-rect.height/2;
  const len=Math.hypot(dx,dy),scale=Math.min(1,range/Math.max(1,len));
  setThumb({x:dx*scale,y:dy*scale});
  const strength=Math.max(0,(Math.min(1,len/range)-.13)/.87);
  setPower(strength);onMove(len?dx/len*strength:0,len?-dy/len*strength:0);
 };
 const release=(e:PointerEvent<HTMLDivElement>)=>{if(pointer.current===e.pointerId)center();};
 const sprint=autoRun&&!driving&&power>.90;
 return <div className={'movement-stick'+(sprint?' sprinting':'')} role="group" aria-label={racing?'Steering: left and right to steer, down to brake. The cart accelerates automatically.':driving?'Golf cart: up accelerates, down reverses, left and right steer':flight?'Flight joystick':autoRun?'Move joystick. Push fully outward to run.':'Move joystick'} onPointerDown={e=>{if(pointer.current!==null||e.button!==0)return;
  e.preventDefault();
  try{e.currentTarget.setPointerCapture(e.pointerId);}catch{return;}
  pointer.current=e.pointerId;onStart();move(e);}} onPointerMove={move} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}><span className="stick-axis vertical"/><span className="stick-axis horizontal"/><span className="stick-thumb" style={{transform:`translate(${thumb.x}px,${thumb.y}px)`}}/><small>{racing?'STEER':driving?'DRIVE':flight?'FLY':sprint?'RUN':autoRun?'MOVE / RUN':'MOVE'}</small></div>;
}

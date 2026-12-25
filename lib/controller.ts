export type ControllerStatus={state:'unavailable'|'none'|'unmapped'|'release'|'ready';name:string;axes:number[];buttons:number[]};
export type ControllerCommand='menu'|'map'|'back'|'accept'|'next'|'previous'|'increase'|'decrease';
type Pad=Pick<Gamepad,'id'|'index'|'connected'|'mapping'|'axes'|'buttons'>;
export type ControllerFrame={x:number;y:number;lookX:number;lookY:number;gas:number;reverse:number;held:boolean[];pressed:boolean[];navigate:number;adjust:number};
export const emptyControllerFrame=():ControllerFrame=>({x:0,y:0,lookX:0,lookY:0,gas:0,reverse:0,held:[],pressed:[],navigate:0,adjust:0});
const clamp=(n:number)=>Number.isFinite(n)?Math.max(-1,Math.min(1,n)):0;
export function stickDeadzone(x:number,y:number,dead=.18){x=clamp(x);y=clamp(y);const length=Math.hypot(x,y);if(length<=dead)return [0,0];const strength=Math.min(1,(length-dead)/(1-dead));return [x/length*strength,y/length*strength];}

/** One active standard-mapped pad. Never retain stale browser Gamepad objects. */
export class ControllerInput{
 status:ControllerStatus={state:'none',name:'',axes:[],buttons:[]};
 private index=-1;private identity='';private previous:boolean[]=[];private needsNeutral=true;private menu=false;private direction=0;private repeat=0;
 reset(){this.needsNeutral=true;this.previous=[];this.direction=0;this.repeat=0;}
 poll(dt:number,menu:boolean,enabled=true,pads?:readonly (Pad|null)[]):ControllerFrame{
  const empty=emptyControllerFrame();
  if(!enabled){this.reset();return empty;}
  if(pads===undefined){try{if(typeof navigator==='undefined'||typeof navigator.getGamepads!=='function'){this.status={state:'unavailable',name:'',axes:[],buttons:[]};this.reset();return empty;}pads=Array.from(navigator.getGamepads());}catch{this.status={state:'unavailable',name:'',axes:[],buttons:[]};this.reset();return empty;}}
  const connected=pads.filter((p):p is Pad=>!!p&&p.connected);
  const pad=connected.find(p=>p.index===this.index&&p.id===this.identity&&p.mapping==='standard')??connected.find(p=>p.mapping==='standard')??connected[0];
  if(!pad){this.index=-1;this.identity='';this.status={state:'none',name:'',axes:[],buttons:[]};this.reset();return empty;}
  if(this.index!==pad.index||this.identity!==pad.id||menu!==this.menu){this.reset();this.index=pad.index;this.identity=pad.id;this.menu=menu;}
  const held=Array.from(pad.buttons,b=>b.pressed||b.value>.5),axes=Array.from(pad.axes,clamp);
  this.status={state:'ready',name:pad.id,axes:axes.slice(0,4),buttons:held.flatMap((v,i)=>v?[i]:[])};
  if(pad.mapping!=='standard'){this.status.state='unmapped';this.reset();return empty;}
  const [x,y]=stickDeadzone(axes[0]??0,axes[1]??0),[lookX,lookY]=stickDeadzone(axes[2]??0,axes[3]??0);
  const trigger=(i:number)=>Math.max(0,(Math.max(0,clamp(pad.buttons[i]?.value??0))-.06)/.94),gas=trigger(7),reverse=trigger(6);
  if(this.needsNeutral){this.previous=held;if(held.some(Boolean)||Math.hypot(x,y,lookX,lookY)>.01||gas>.01||reverse>.01){this.status.state='release';return empty;}this.needsNeutral=false;}
  const pressed=held.map((v,i)=>v&&!this.previous[i]);this.previous=held;
  let navigate=0;const vertical=held[13]?1:held[12]?-1:Math.abs(y)>.55?Math.sign(y):0,horizontal=held[15]?1:held[14]?-1:Math.abs(x)>.55?Math.sign(x):0;
  // Distinguish adjustment from focus movement, including a change of axis.
  const direction=vertical||horizontal*2;
  if(menu&&direction){this.repeat-=Math.max(0,dt);if(direction!==this.direction){navigate=Math.sign(direction);this.repeat=.36;}else if(this.repeat<=0){navigate=Math.sign(direction);this.repeat=.14;}}else this.repeat=0;this.direction=direction;
  return {x,y:-y,lookX,lookY,gas,reverse,held,pressed,navigate,adjust:Math.abs(direction)===2?navigate:0};
 }
}

/** Set native values through the prototype so React sees the ensuing event. */
function menuValue(control:HTMLInputElement|HTMLSelectElement,value:string){
 const view=control.ownerDocument.defaultView!;
 const prototype=control.tagName==='SELECT'?view.HTMLSelectElement.prototype:view.HTMLInputElement.prototype;
 Object.getOwnPropertyDescriptor(prototype,'value')!.set!.call(control,value);
 control.dispatchEvent(new view.Event('input',{bubbles:true}));
 control.dispatchEvent(new view.Event('change',{bubbles:true}));
}
function adjustMenuControl(control:HTMLElement,direction:number){
 if(control.tagName==='SELECT'){
  const select=control as unknown as HTMLSelectElement,options=Array.from(select.options).filter(option=>!option.disabled&&!(option.parentElement?.tagName==='OPTGROUP'&&(option.parentElement as HTMLOptGroupElement).disabled));
  if(options.length){const index=options.findIndex(option=>option.index===select.selectedIndex),next=index<0?(direction>0?0:options.length-1):Math.max(0,Math.min(options.length-1,index+direction));if(options[next].index!==select.selectedIndex)menuValue(select,options[next].value);}
  return true;
 }
 if(control instanceof control.ownerDocument.defaultView!.HTMLInputElement){
  const input=control as HTMLInputElement;
  if(input.type==='range'){
   // Browser stepUp/stepDown handles decimals, min/max and step alignment.
   // Restore first, then use the native setter to preserve React change tracking.
   const before=input.value;
   if(input.step==='any'){
    const min=input.min===''?0:Number(input.min),max=input.max===''?100:Number(input.max);
    menuValue(input,String(Math.max(min,Math.min(max,input.valueAsNumber+direction*(max-min)/100))));
   }else{
    direction>0?input.stepUp():input.stepDown();const after=input.value;
    Object.getOwnPropertyDescriptor(input.ownerDocument.defaultView!.HTMLInputElement.prototype,'value')!.set!.call(input,before);
    if(after!==before)menuValue(input,after);
   }
   return true;
  }
  if(input.type==='checkbox'){if(input.checked!==(direction>0))input.click();return true;}
 }
 return false;
}
function visibleMenuItem(el:HTMLElement){
 if(!el.getClientRects().length||el.closest?.('[inert],[hidden],[aria-hidden="true"],[aria-disabled="true"],[data-disabled]'))return false;
 const visibility=el.ownerDocument?.defaultView?.getComputedStyle(el).visibility;
 return visibility!=='hidden'&&visibility!=='collapse';
}

/** Up/down moves focus; left/right adjusts native controls or navigates buttons. */
export function controllerMenu(command:ControllerCommand){
 if(!['accept','next','previous','increase','decrease'].includes(command))return;
 const dialogs=Array.from(document.querySelectorAll<HTMLElement>('[role="dialog"],[data-controller-menu]')).filter(visibleMenuItem);
 const dialog=dialogs.at(-1);if(!dialog)return;
 const controls=Array.from(dialog.querySelectorAll<HTMLElement>('button,a[href],[role="tab"],[role="button"][tabindex],select,input[type="range"],input[type="checkbox"],input[type="search"]')).filter(el=>!el.matches(':disabled')&&visibleMenuItem(el));
 if(!controls.length)return;const index=controls.indexOf(document.activeElement as HTMLElement);
 if(index>=0){
  const control=controls[index];
  if(command==='increase'||command==='decrease'){if(adjustMenuControl(control,command==='increase'?1:-1))return;}
  if(command==='accept'){
   if(control.tagName==='SELECT')adjustMenuControl(control,1);
   else if(!control.matches('input[type="range"]')){
    // SVG travel markers have a keyboard handler and role, but no HTML click method.
    if(typeof control.click==='function')control.click();
    else control.dispatchEvent(new control.ownerDocument.defaultView!.MouseEvent('click',{bubbles:true,cancelable:true}));
   }
   return;
  }
 }
 const backwards=command==='previous'||command==='decrease';
 const next=backwards?(index<0?controls.length-1:(index-1+controls.length)%controls.length):index<0?0:(index+1)%controls.length;
 controls[next].focus({preventScroll:true});controls[next].scrollIntoView({block:'nearest'});
}

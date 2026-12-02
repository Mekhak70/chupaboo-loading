"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useLayeredText } from "@/components/use-layered-text";
import { cakeDecorationFeatures,emptyDecoration,type CakeDecoration,type LayerSelection,type CakeLayerPart } from "@/lib/layered-cake";

// Normalize transparent padding before mapping a photo onto a circular surface.
function useCakeTextures(layers:CakeLayerPart[],topping?:CakeLayerPart){
  const [textures,setTextures]=useState<Record<string,{top:string;side:string}>>({});
  const sources=JSON.stringify([...new Set([...layers.map(p=>p.image),...(topping?[topping.image]:[])])]);
  useEffect(()=>{
    let cancelled=false;
    for(const src of JSON.parse(sources) as string[]){
      const img=new Image();img.crossOrigin="anonymous";
      img.onload=()=>{
        try{
          const scan=document.createElement("canvas");const ratio=Math.min(1,600/Math.max(img.width,img.height));
          scan.width=Math.max(1,Math.round(img.width*ratio));scan.height=Math.max(1,Math.round(img.height*ratio));
          const ctx=scan.getContext("2d");if(!ctx)return;ctx.drawImage(img,0,0,scan.width,scan.height);
          const data=ctx.getImageData(0,0,scan.width,scan.height).data;
          let left=scan.width,right=0,top=scan.height,bottom=0;
          for(let y=0;y<scan.height;y++)for(let x=0;x<scan.width;x++){if(data[(y*scan.width+x)*4+3]>100){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}}
          if(right<=left||bottom<=top)return;
          const w=right-left+1,h=bottom-top+1;
          const cap=document.createElement("canvas");cap.width=cap.height=512;const c=cap.getContext("2d");if(!c)return;
          c.fillStyle="#fff5df";c.fillRect(0,0,512,512);c.drawImage(scan,left,top,w,h,0,0,512,512);
          const strip=document.createElement("canvas");strip.width=512;strip.height=64;const b=strip.getContext("2d");if(!b)return;
          // Take an opaque central side band, rather than repeating the whole cake silhouette.
          b.fillStyle="#d98a36";b.fillRect(0,0,512,64);
          b.drawImage(scan,left+w*.3,top+h*.72,w*.4,h*.1,0,0,512,64);
          const result={top:cap.toDataURL(),side:strip.toDataURL()};
          if(!cancelled)setTextures(old=>({...old,[src]:result}));
        }catch{/* Cross-origin images still render using the original URL. */}
      };img.src=src;
    }
    return()=>{cancelled=true;};
  },[sources]);
  return textures;
}

// Geometry stays cylindrical at every angle; surfaces are vector illustrations, not photo strips.
function Paw(){return <svg viewBox="0 0 40 40" aria-hidden="true" width="100%" height="100%"><g fill="#986749"><ellipse cx="20" cy="27" rx="10" ry="8"/><ellipse cx="7" cy="18" rx="4" ry="5" transform="rotate(-25 7 18)"/><ellipse cx="15" cy="10" rx="4" ry="5"/><ellipse cx="25" cy="10" rx="4" ry="5"/><ellipse cx="33" cy="18" rx="4" ry="5" transform="rotate(25 33 18)"/></g></svg>}
function Bone(){return <svg viewBox="0 0 48 28" width="100%" height="100%" aria-hidden="true"><path d="M12 7C10-1 0 1 2 9C-3 16 4 23 11 18L36 18C43 25 52 16 46 10C49 2 39-2 36 7Z" fill="#986749"/></svg>}
function CreamRuffles({cream}:{cream:string}){
  return <svg data-cake-decoration="ruffles" viewBox="0 0 210 210" width="100%" height="100%" aria-hidden="true" style={{position:"absolute",inset:0,pointerEvents:"none"}}>
    {Array.from({length:36},(_,i)=>{const a=i*Math.PI*2/36;return <g key={i} transform={`translate(${105+96*Math.cos(a)} ${105+96*Math.sin(a)}) rotate(${i*10+90})`}><path d="M-7 3Q-9-4-4-7Q0-11 4-7Q9-4 7 3Q2 8-7 3" fill={cream} stroke="#dacbb8" strokeWidth=".45"/><path d="M-3 3Q-5-2 0-7Q5-2 3 3" fill="#ffffff55"/><path d="M0 5L0-5" stroke="#e0d0bc88" strokeWidth=".6"/></g>;})}
  </svg>;
}
function DogPortrait(){return <svg viewBox="0 0 240 240" width="100%" height="100%" aria-hidden="true"><defs><radialGradient id="dog-fur"><stop stopColor="#e7c08b"/><stop offset="1" stopColor="#bb804d"/></radialGradient></defs><g stroke="#98633e" strokeWidth="2" strokeLinejoin="round"><path d="M77 65Q22 40 37 141Q45 164 77 133M163 65Q218 40 203 141Q195 164 163 133" fill="#9e683f"/><path d="M69 81Q72 38 120 43Q168 38 171 81L178 137Q164 193 120 198Q76 193 62 137Z" fill="url(#dog-fur)"/><path d="M93 132Q120 113 147 132Q161 167 120 178Q79 167 93 132" fill="#f5e3bc"/><path d="M108 139Q120 130 132 139L120 150Z" fill="#49372b"/><path d="M120 150V160M104 160Q120 175 136 160" fill="none"/><ellipse cx="91" cy="110" rx="7" ry="9" fill="#382a24"/><ellipse cx="149" cy="110" rx="7" ry="9" fill="#382a24"/><circle cx="89" cy="107" r="2" fill="white" stroke="none"/><circle cx="147" cy="107" r="2" fill="white" stroke="none"/></g></svg>}
function recipeColor(recipe?:LayerSelection){
  if(!recipe)return "#e4c49f";
  if(recipe.selectedVegetables.some(k=>["SPINACH","BROCCOLI"].includes(k)))return "#c7d2a7";
  if(recipe.cakeType==="FRUIT")return "#e9d2b0";
  if(recipe.cakeType==="MEAT")return ({BEEF:"#bc997c",LAMB:"#c9ad91",SALMON:"#e4b3a0",TURKEY:"#ddc4a6",CHICKEN:"#e4c49f"} as Record<string,string>)[recipe.selectedAnimal]??"#e4c49f";
  return recipe.selectedVegetables.includes("PUMPKIN")?"#e7c099":"#e4d0ad";
}
export function LayeredCakePreview({layers,topping,decoration=emptyDecoration(),recipes=[]}:{layers:CakeLayerPart[];topping?:CakeLayerPart;decoration?:CakeDecoration;recipes?:LayerSelection[]}) {
  const lt=useLayeredText();
  const textures=useCakeTextures([],topping);
  const features=cakeDecorationFeatures(decoration);
  const [angle,setAngle]=useState({x:-24,y:0});
  const drag=useRef<{id:number;x:number;y:number}|null>(null);
  const diameter=210, thickness=27, segments=64;
  const height=layers.length*thickness;
  const scale=Math.min(.88,195/Math.max(210,height+60));
  const capStyle:CSSProperties={position:"absolute",width:diameter,height:diameter,top:0,left:0,borderRadius:"50%",backfaceVisibility:"hidden",transformOrigin:"50% 0",transform:"rotateX(90deg) translateY(-50%)",overflow:"hidden"};
  return <div className="layered-preview rounded-[2rem] border border-[#eee6f5] bg-[#f8f4fc] p-4" style={{touchAction:"none",overscrollBehavior:"contain"}}>
    <style>{`@media(max-width:767px){.layered-preview-art{--cake-view-scale:.62}.layered-preview-note{display:none}}`}</style>
    <div className="flex items-center justify-between gap-3 text-sm text-[#69429a]"><strong>{lt("layers")}</strong><span aria-live="polite">{layers.length}</span></div>
    <div className="layered-preview-art relative mx-auto flex h-[290px] w-full items-center justify-center overflow-hidden rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
      style={{perspective:1000,touchAction:"none",overscrollBehavior:"contain",userSelect:"none",cursor:"grab"}}
      tabIndex={0} role="group" aria-label={lt("rotate")}
      onKeyDown={e=>{if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Home"].includes(e.key))return;e.preventDefault();setAngle(a=>e.key==="Home"?{x:-24,y:0}:{x:Math.max(-80,Math.min(-5,a.x+(e.key==="ArrowUp"?-5:e.key==="ArrowDown"?5:0))),y:a.y+(e.key==="ArrowLeft"?-15:e.key==="ArrowRight"?15:0)});}}
      onPointerDown={e=>{if(e.pointerType==="mouse"&&e.button!==0)return;drag.current={id:e.pointerId,x:e.clientX,y:e.clientY};e.currentTarget.setPointerCapture(e.pointerId);}}
      onPointerMove={e=>{const d=drag.current;if(!d||d.id!==e.pointerId)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;d.x=e.clientX;d.y=e.clientY;setAngle(a=>({x:Math.max(-80,Math.min(-5,a.x-dy*.25)),y:a.y+dx*.65}));}}
      onPointerUp={()=>{drag.current=null;}} onPointerCancel={()=>{drag.current=null;}} onLostPointerCapture={()=>{drag.current=null;}}>
      {!layers.length?<p className="text-[#a48db5]">{lt("first")}</p>:<div style={{width:diameter,height:height,position:"relative",transformStyle:"preserve-3d",transform:`scale(calc(${scale} * var(--cake-view-scale, 1))) rotateX(${angle.x}deg) rotateY(${angle.y}deg)`}}>
        {layers.map((part,index)=>{
          const isTop=index===layers.length-1,full=decoration.coating==="FULL";
          const creamTop=isTop&&(decoration.coating!=="NONE"||!!recipes[index]?.creamType);
          const creamBelow=index>0&&!!recipes[index-1]?.creamType;
          const cream=decoration.creamType==="PLANTBASED"?"#f1eadb":decoration.creamType==="PLANTBASEDMILK"?"#f5ebdd":"#fff4e5";
          const color=full?cream:recipeColor(recipes[index]);
          return <div data-cake-layer={index+1} data-coating={decoration.coating} data-filling={creamBelow?"yes":"no"} key={`${part.id}-${index}`} style={{position:"absolute",left:0,top:height-(index+1)*thickness,width:diameter,height:thickness,transformStyle:"preserve-3d"}}>
          {Array.from({length:segments},(_,i)=><div key={i} style={{position:"absolute",left:diameter/2-(Math.PI*diameter/segments+.7)/2,top:0,width:Math.PI*diameter/segments+.7,height:thickness+.2,backgroundColor:color,backgroundImage:"linear-gradient(180deg,#ffffff12,transparent)",borderTop:isTop&&creamTop?"3px solid #fff5e5":full?undefined:"1px solid #885b3838",borderBottom:full?undefined:creamBelow?`4px solid ${cream}`:"1px solid #885b3855",boxSizing:"border-box",filter:`brightness(${.93+.07*Math.cos(i/segments*Math.PI*2)})`,backfaceVisibility:"hidden",transform:`rotateY(${i*360/segments}deg) translateZ(${diameter/2}px)`}}/>)}
          <div style={{...capStyle,background:creamTop||full?cream:recipeColor(recipes[index]),boxShadow:isTop&&creamTop?"inset 0 0 0 4px #ffffff50":"inset 0 0 0 1px #ffffff30"}}>
            {isTop&&topping&&<img src={textures[topping.image]?.top||topping.image} alt="" draggable={false} style={{position:"absolute",inset:0,width:"100%",height:"100%",objectFit:"cover"}}/>}
            {isTop&&decoration.dogPortrait&&<div style={{position:"absolute",inset:25,bottom:decoration.nameText?52:25,borderRadius:"50%",background:full||creamTop?cream:"transparent"}}><DogPortrait/></div>}
            {isTop&&features.topBones&&<div data-cake-decoration="top-bones" style={{position:"absolute",inset:0,pointerEvents:"none"}}>{[[-1,-1],[1,-1],[-1,1],[1,1]].map(([x,y],i)=><div key={i} style={{position:"absolute",width:23,height:13,left:diameter/2+x*67-11.5,top:diameter/2+y*48-6.5,transform:`rotate(${i%2?25:-25}deg)`}}><Bone/></div>)}</div>}
            {isTop&&features.topRuffles&&<CreamRuffles cream={cream}/>}
            {isTop&&decoration.nameText&&<div style={{position:"absolute",left:14,right:14,top:decoration.dogPortrait?"auto":"50%",transform:decoration.dogPortrait?undefined:"translateY(-50%)",bottom:decoration.dogPortrait?20:"auto",textAlign:"center",fontSize:decoration.dogPortrait?20:Math.min(36,Math.max(14,160/((decoration.petName||"Bruno").length*.62))),fontWeight:800,fontFamily:"inherit",color:"#88634b",lineHeight:1.2,overflowWrap:"anywhere"}}>{decoration.petName||"Bruno"}</div>}
          </div>
        </div>;})}
        {decoration.paws&&Array.from({length:6},(_,i)=><div data-cake-decoration="paw" key={`paw-${i}`} style={{position:"absolute",width:22,height:22,left:diameter/2-11,top:height/2-11,backfaceVisibility:"hidden",transform:`rotateY(${i*60+(features.sideBones?30:0)}deg) translateZ(${diameter/2+1}px)`}}><Paw/></div>)}
        {features.sideBones&&Array.from({length:6},(_,i)=><div data-cake-decoration="bone" key={`bone-${i}`} style={{position:"absolute",width:28,height:18,left:diameter/2-14,top:height/2-9,backfaceVisibility:"hidden",transform:`rotateY(${i*60}deg) translateZ(${diameter/2+1}px)`}}><Bone/></div>)}
        <div style={{...capStyle,width:diameter+28,height:diameter+28,left:-14,top:height,background:"#fff",border:"2px solid #d5dfb5",boxShadow:"0 0 20px #69429a20"}}/>
      </div>}
    </div>
    <div className="flex items-center justify-center gap-3 text-xs text-[#69429a]">
      <button type="button" aria-label={lt("rotateLeft")} className="rounded-full border border-purple-200 px-3 py-1" onClick={()=>setAngle(a=>({...a,y:a.y-30}))}>↶</button>
      <span aria-label={lt("rotate")}>360°</span>
      <button type="button" aria-label={lt("rotateRight")} className="rounded-full border border-purple-200 px-3 py-1" onClick={()=>setAngle(a=>({...a,y:a.y+30}))}>↷</button>
      <button type="button" aria-label={lt("resetView")} className="rounded-full border border-purple-200 px-2 py-1" onClick={()=>setAngle({x:-24,y:0})}>↺</button>
    </div>
  </div>;
}

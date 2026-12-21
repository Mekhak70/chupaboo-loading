"use client";
import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { useLayeredText } from "@/components/use-layered-text";
import { cakeLayerDiameter,DAIRY_COLORS,PATTERN_COLORS,layerRecipeColors,cakeDecorationFeatures,emptyDecoration,type CakePattern,type CakeDecoration,type LayerSelection,type CakeLayerPart } from "@/lib/layered-cake";

import { CakePatternMotif } from "@/components/cake-pattern-motif";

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
// A shared icing bevel: light catches the raised edge, with a close contact shadow.
function IcingReliefDefs({id,strength=1}:{id:string;strength?:number}){return <defs><filter id={id} x="-20%" y="-20%" width="140%" height="150%" colorInterpolationFilters="sRGB">
  <feGaussianBlur in="SourceAlpha" stdDeviation=".55" result="rounded"/>
  <feSpecularLighting in="rounded" surfaceScale={3*strength} specularConstant=".48" specularExponent="16" lightingColor="#fffaf0" result="shine"><feDistantLight azimuth="225" elevation="48"/></feSpecularLighting>
  <feComposite in="shine" in2="SourceAlpha" operator="in" result="clippedShine"/>
  <feComposite in="SourceGraphic" in2="clippedShine" operator="arithmetic" k1="0" k2="1" k3=".7" k4="0" result="raised"/>
  <feDropShadow in="raised" dx={.6*strength} dy={1.3*strength} stdDeviation={.65*strength} floodColor="#69472e" floodOpacity=".3"/>
</filter></defs>}
function Paw({color="#956126"}:{color?:string}){const relief=useId();return <svg viewBox="0 0 40 40" aria-hidden="true" width="100%" height="100%" style={{overflow:"visible"}}><IcingReliefDefs id={relief}/><g filter={`url(#${relief})`} fill={color} stroke={color==="#fffdf5"?"#cbb493":"none"} strokeWidth=".7"><ellipse cx="20" cy="27" rx="10" ry="8"/><ellipse cx="7" cy="18" rx="4" ry="5" transform="rotate(-25 7 18)"/><ellipse cx="15" cy="10" rx="4" ry="5"/><ellipse cx="25" cy="10" rx="4" ry="5"/><ellipse cx="33" cy="18" rx="4" ry="5" transform="rotate(25 33 18)"/></g></svg>}
function SeasonalMotif({trees,hearts=false,white=false}:{trees:boolean;hearts?:boolean;white?:boolean}){const relief=useId();return <svg viewBox="0 0 40 40" width="100%" height="100%" aria-hidden="true" style={{overflow:"visible"}}><IcingReliefDefs id={relief} strength={1.2}/><g filter={`url(#${relief})`}>{hearts?<path d="M20 34C15 29 4 22 4 13C4 3 16 2 20 10C24 2 36 3 36 13C36 22 25 29 20 34Z" fill="#dc899f" stroke="#b9627c" strokeWidth=".8"/>:trees?<g strokeLinejoin="round"><path d="M18 30H22V37H18Z" fill="#b78c62"/><path d="M20 3L31 16H27L35 26H29L37 33H3L11 26H5L13 16H9Z" fill="#79b98c" stroke="#569569" strokeWidth=".8"/><path d="M20 7L13 16M20 16L10 26M20 25L9 32" stroke="#d1ead2" strokeWidth="1.5"/><circle cx="23" cy="19" r="1.6" fill="#ffffff"/><circle cx="16" cy="29" r="1.6" fill="#ffffff"/><g data-tree-decoration="paw-topper" fill="#ffffff" stroke="#d5e4d8" strokeWidth=".25"><ellipse cx="20" cy="5" rx="2.4" ry="1.9"/><ellipse cx="16.9" cy="2.8" rx=".9" ry="1.2" transform="rotate(-25 16.9 2.8)"/><ellipse cx="19" cy="1.3" rx=".9" ry="1.2"/><ellipse cx="21.2" cy="1.3" rx=".9" ry="1.2"/><ellipse cx="23.1" cy="2.8" rx=".9" ry="1.2" transform="rotate(25 23.1 2.8)"/></g></g>:<g stroke={white?"#fffdf5":"#78a4d0"} strokeWidth="2.6" strokeLinecap="round">{Array.from({length:6},(_,i)=><g key={i} transform={`rotate(${i*60} 20 20)`}><path d="M20 20V4M20 10L15 6M20 10L25 6M20 15L15 11M20 15L25 11" fill="none"/></g>)}<circle cx="20" cy="20" r="2" fill={white?"#ffffff":"#b9d8ef"}/></g>}</g></svg>}
function Bone({white=false}:{white?:boolean}){const relief=useId();return <svg viewBox="0 0 48 28" width="100%" height="100%" aria-hidden="true" style={{overflow:"visible",filter:`url(#${relief})`}}><IcingReliefDefs id={relief}/><path d="M13 9C12 3 7 2 4 5C1 8 2 12 5 14C2 16 1 20 4 23C7 26 12 25 13 19H35C36 25 41 26 44 23C47 20 46 16 43 14C46 12 47 8 44 5C41 2 36 3 35 9Z" fill={white?"#fffdf5":"#a7754f"} stroke={white?"#cbb493":"#8c5d3c"} strokeWidth="1.2" strokeLinejoin="round"/><path d="M15 12H33" stroke={white?"#ffffff":"#c39468"} strokeWidth="2" strokeLinecap="round"/></svg>}

function CreamRuffles({cream,compact=false,decoration}:{cream:string;compact?:boolean;decoration?:CakeDecoration}){
 const selected=decoration?.pattern;
 if(!selected||selected==="NONE")return null;
 const pattern:CakePattern=selected!=="SWAG"?selected:"SHELLS";
 const color=PATTERN_COLORS.find(c=>c.id===decoration?.patternColor)?.value||cream;
 const count=26,radius=100;
 const tint=(level:number)=>{const raw=color.replace("#","");const hex=raw.length===3?raw.split("").map(c=>c+c).join(""):raw;return "#"+[0,2,4].map(offset=>Math.round(parseInt(hex.slice(offset,offset+2),16)*(.78+level*.018)).toString(16).padStart(2,"0")).join("");};
 const shellCommands:[string,number[]][]=[["M",[-16,5]],["C",[-18,-1,-13,-10,-5,-11]],["C",[3,-13,11,-7,14,-1]],["Q",[16,4,20,7]],["C",[11,6,7,12,-2,12]],["C",[-9,12,-14,10,-16,5]],["Z",[]]];
 const ringPath=(profile:number)=>Array.from({length:count},(_,i)=>{
   const a=i*Math.PI*2/count,r=a+Math.PI/2;
   return shellCommands.map(([command,points])=>command+Array.from({length:points.length/2},(_,j)=>{
     const x=points[j*2]*.95*profile,y=points[j*2+1]*.88*profile;
     return `${(105+radius*Math.cos(a)+x*Math.cos(r)-y*Math.sin(r)).toFixed(2)},${(105+radius*Math.sin(a)+x*Math.sin(r)+y*Math.cos(r)).toFixed(2)}`;
   }).join(" ")).join(" ");
 }).join(" ");
 // Raised cross-sections taper toward the crest, so the piping has a rounded silhouette at every angle.
 return <div data-cake-decoration="ruffles" data-pattern-color={color} style={{position:"absolute",inset:0,transformStyle:"preserve-3d",pointerEvents:"none"}}>{Array.from({length:13},(_,level)=>{
  const profile=Math.sqrt(1-Math.pow(level/13,2));
  return <svg key={level} viewBox="0 0 210 210" width="100%" height="100%" aria-hidden="true" style={{position:"absolute",inset:0,overflow:"visible",transform:`translateZ(${level*.85+.5}px)`}}>
   {level<12?<path d={ringPath(profile)} fill={tint(level)}/>:Array.from({length:count},(_,i)=>{const a=i*Math.PI*2/count;return <g key={i} transform={`translate(${105+radius*Math.cos(a)} ${105+radius*Math.sin(a)}) rotate(${i*360/count+90}) scale(${.95*profile} ${.88*profile})`}><CakePatternMotif pattern={pattern} color={tint(level)}/></g>;})}
  </svg>;
 })}</div>;
}
// Cream-piped birthday dachshund, matching the supplied left-facing reference.
function ChristmasTreeRelief({coated=false}:{coated?:boolean}) {
 const id=useId();
 const outline="M100 32Q105 23 111 32L126 51Q130 57 125 62Q119 68 128 76L144 90Q149 96 144 103Q137 111 150 120L166 132Q174 139 167 147Q158 156 172 166L182 175Q190 183 177 189Q170 193 157 193H124Q118 193 118 199V206Q118 214 105 214Q92 214 92 206V199Q92 193 86 193H56Q37 193 30 185Q25 179 35 171L49 160Q59 152 51 146Q40 138 50 130L67 118Q78 110 71 102Q64 94 73 87L87 76Q98 68 89 60Q82 53 91 45Z";
 const garland="M89 53Q106 66 127 58C119 76 101 86 72 95Q66 98 76 105Q117 130 169 137C153 166 103 184 31 180";
 const bone="M-5-1.6C-5.4-3.8-7.3-4.5-8.7-3.2C-10-2-9.5-.2-8.2.5C-9.4 1.7-8.8 3.6-7.2 3.8C-5.8 4-5 2.9-5 1.6H5C5 2.9 5.8 4 7.2 3.8C8.8 3.6 9.4 1.7 8.2.5C9.5-.2 10-2 8.7-3.2C7.3-4.5 5.4-3.8 5-1.6Z";
 const colors={ivory:["#fffef5","#e8dfc6"],gold:["#fff078","#e3b519"]};
 const snowDots=[[-49,-62],[-24,-78],[12,-80],[44,-68],[62,-48],[-68,-45],[-58,-25],[-78,-17],[76,-23],[63,-5],[-81,9],[-70,29],[80,11],[72,34],[-79,48],[79,54],[-61,71],[-40,82],[-13,89],[18,84],[44,78],[62,71]];

 const layout="translate(105 105) scale(.72) translate(-105 -120)";
 return <div data-cake-decoration="christmas-tree" aria-hidden="true" style={{position:"absolute",inset:0,pointerEvents:"none",transformStyle:"preserve-3d"}}>
  {Array.from({length:18},(_,depth)=><svg key={depth} viewBox="0 0 210 210" style={{position:"absolute",inset:0,width:"100%",height:"100%",transform:`translateZ(${depth*.7}px)`}}><path d={outline} transform={layout} fill="#236e36" stroke="#236e36" strokeWidth={1.2+4*Math.sin(depth/17*Math.PI)} strokeLinejoin="round"/></svg>)}
  <svg viewBox="0 0 210 210" style={{position:"absolute",inset:0,width:"100%",height:"100%",transform:"translateZ(12px)"}}>
   <defs>
    <clipPath id={id+"-clip"}><path d={outline}/></clipPath>
    <linearGradient id={id+"-fold"} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#56a75e"/><stop offset=".35" stopColor="#389249"/><stop offset=".75" stopColor="#277c3a"/><stop offset="1" stopColor="#1f6732"/></linearGradient>
    <filter id={id+"-dome"} x="-15%" y="-15%" width="130%" height="130%"><feGaussianBlur in="SourceAlpha" stdDeviation="3" result="rounded"/><feSpecularLighting in="rounded" surfaceScale="3.2" specularConstant=".18" specularExponent="8" lightingColor="#9dce9d" result="light"><feDistantLight azimuth="225" elevation="48"/></feSpecularLighting><feComposite in="light" in2="SourceAlpha" operator="in" result="highlight"/><feComposite in="SourceGraphic" in2="highlight" operator="arithmetic" k1="0" k2="1" k3=".3" k4="0"/></filter>
    <linearGradient id={id+"-green"} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#58ad64"/><stop offset=".25" stopColor="#36934c"/><stop offset=".6" stopColor="#237d3b"/><stop offset="1" stopColor="#196431"/></linearGradient>
    {Object.entries(colors).map(([name,[light,dark]])=><radialGradient key={name} id={id+"-"+name} cx="32%" cy="25%" r="75%"><stop stopColor={light}/><stop offset="1" stopColor={dark}/></radialGradient>)}
    <filter id={id+"-shadow"} x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx=".4" dy="1.2" stdDeviation=".8" floodColor="#16472b" floodOpacity={coated?.26:.2}/></filter>
   </defs>
   <g data-tree-decoration="snow-dots" fill={`url(#${id}-ivory)`} filter={`url(#${id}-shadow)`}>{snowDots.map(([x,y],i)=>i%3===1?<g key={i} data-tree-decoration="snow-paw" transform={`translate(${105+x} ${105+y}) rotate(${i%2?15:-15}) scale(.49)`}><path d="M-6 3C-7 0-3-2-2-4C-1-6 1-6 2-4C3-2 7 0 6 3C5 6 2 4 0 4C-2 4-5 6-6 3Z"/><ellipse cx="-7" cy="-4" rx="2" ry="2.6" transform="rotate(-25 -7 -4)"/><ellipse cx="-2.5" cy="-7" rx="2" ry="2.6"/><ellipse cx="2.5" cy="-7" rx="2" ry="2.6"/><ellipse cx="7" cy="-4" rx="2" ry="2.6" transform="rotate(25 7 -4)"/></g>:<circle key={i} cx={105+x} cy={105+y} r={i%3===0?2.3:2.1}/>)}</g>
   <g transform={layout}>
    <path d={outline} filter={`url(#${id}-dome)`} fill={`url(#${id}-green)`} stroke="#388a49" strokeWidth=".35" strokeLinejoin="round"/>
    <g clipPath={`url(#${id}-clip)`} fill="none" strokeLinecap="round" strokeLinejoin="round">
     {["M88 75Q103 57 126 62","M70 108Q97 82 145 87","M49 145Q95 112 166 120","M28 183Q88 148 185 155"].map((d,i)=><g key={i}><path d={d} stroke="#205f30" strokeWidth="11" opacity=".11" transform="translate(0 3)"/><path d={d} stroke={`url(#${id}-fold)`} strokeWidth="10"/><path d={d} stroke="#8ac58a" strokeWidth="2" opacity=".15" transform="translate(0 -2.5)"/></g>)}
    </g>
    <path d={garland} fill="none" stroke="#205b2e" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round"/>
    <path d={garland} fill="none" stroke="#5aa265" strokeWidth=".45" transform="translate(0 -.5)" strokeLinecap="round"/>

    <g filter={`url(#${id}-shadow)`} fill={`url(#${id}-ivory)`} strokeLinejoin="round">
     {[[107,66,-16],[127,99,17],[82,120,-14],[113,146,14],[61,162,-17],[150,170,18]].map(([x,y,r],i)=><path key={i} data-tree-decoration="bone-ornament" d={bone} transform={`translate(${x} ${y}) rotate(${r}) scale(.98 1.18)`} fill={`url(#${id}-${(["gold","ivory","gold","ivory","ivory","gold"] as const)[i]})`} stroke="#ffffff55" strokeWidth=".35"/>)}
     {[[107,66,-16],[127,99,17],[82,120,-14],[113,146,14],[61,162,-17],[150,170,18]].map(([x,y,r],i)=><path key={`shine-${i}`} d="M-2.8-1H2" transform={`translate(${x} ${y}) rotate(${r}) scale(1.18)`} fill="none" stroke="#ffffff" opacity=".65" strokeWidth=".7" strokeLinecap="round"/>)}
     {[[85,87],[141,133],[105,180]].map(([x,y],i)=><g key={i} data-tree-decoration="snowflake" transform={`translate(${x} ${y}) scale(1.18)`} fill="none" stroke="#fffdf5" strokeWidth="1.45" strokeLinecap="round">{Array.from({length:6},(_,j)=><path key={j} d="M0 0V-6" transform={`rotate(${j*60})`}/>)}</g>)}
    </g>
   </g>
  </svg>
 </div>;
}

function DogPortrait({white=false}:{white?:boolean}){const relief=useId();return <svg filter={`url(#${relief})`} data-cake-decoration="dog-portrait" viewBox="0 0 240 240" width="100%" height="100%" aria-hidden="true">
  <IcingReliefDefs id={relief}/>
  <g strokeLinecap="round" strokeLinejoin="round">
    <path d="M197 65C198 86 220 109 208 132" fill="none" stroke={white?"#a18a6d":"#65483d"} strokeWidth="1.7"/>
    <ellipse cx="197" cy="43" rx="20" ry="23" fill={white?"#f6ead6":"#bd3046"} stroke={white?"#c8b18f":"#9f2337"} strokeWidth="2"/>
    <path d="M194 65L191 71L200 71L198 65" fill={white?"#f6ead6":"#bd3046"}/>
    <path d="M186 30Q180 36 183 43M183 49L187 55" fill="none" stroke={white?"#fffef9":"#ffe6dc"} strokeWidth="2.7"/>
    <g fill={white?"#fff8ec":"#ac8270"} stroke={white?"#bda583":"#8f6959"} strokeWidth="1.7">
      <path d="M87 146L66 145Q59 144 62 140L83 135Z"/>
      <path d="M106 161L100 178Q97 184 106 182Q117 179 120 164Z"/>
      <path d="M163 163L157 178Q155 184 164 181Q175 176 177 160Z"/>
      <path d="M78 105C63 111 37 104 25 84Q20 76 20 70Q50 82 77 73C91 76 98 89 100 109Q111 127 139 129L191 127Q207 127 210 142L209 157L220 168Q225 175 219 182Q215 185 212 177L202 174L192 161Q172 167 136 168Q101 169 85 151Q76 140 75 121Z"/>
    </g>
    <path d="M194 128Q213 119 208 102" fill="none" stroke={white?"#fff8ec":"#ac8270"} strokeWidth="5"/>
    <path d="M80 76Q96 83 98 103Q96 119 86 121Q74 121 73 109Z" fill={white?"#e9d7ba":"#775749"} stroke={white?"#b39a78":"#624b41"} strokeWidth="1.8"/>
    <path d="M83 86Q91 98 86 111" fill="none" stroke={white?"#f6e8d1":"#997260"} strokeWidth="3"/>
    <path d="M32 89Q48 106 68 101M94 153Q119 165 148 161" fill="none" stroke={white?"#dfc8a6":"#c49b85"} strokeWidth="1.8"/>
    <circle cx="20" cy="71" r="3" fill={white?"#84694d":"#3f3430"}/>
    <path d="M61 87Q65 91 69 87" fill="none" stroke={white?"#84694d":"#45362e"} strokeWidth="2"/>
    <g data-cake-decoration="dog-hat">
      <path d="M72 74L85 41L94 77Z" fill={white?"#eee1c9":"#a8c4c9"} stroke={white?"#bda583":"#819fa5"} strokeWidth="1.3"/>
      <path d="M75 65L91 70M78 57L88 61M81 49L87 52" stroke={white?"#fffdf5":"#f5f2e7"} strokeWidth="1.8"/>
      <path d="M72 75L94 78" stroke={white?"#fffdf5":"#fff4e8"} strokeWidth="3"/>
      <path d="M85 35V44M81 38L89 41M81 42L89 37" stroke={white?"#fffdf5":"#d8e4df"} strokeWidth="1.5"/>
    </g>
    <g data-cake-decoration="birthday-cake" fill={white?"#f2e5cf":"#deb1bf"} stroke={white?"#c6ad89":"#bd91a0"} strokeWidth="1.2">
      <rect x="130" y="107" width="53" height="24" rx="4"/>
      <rect x="136" y="87" width="41" height="21" rx="3"/>
      <rect x="143" y="69" width="27" height="19" rx="3"/>
    </g>
    <g fill="none" stroke={white?"#fffdf5":"#fff3e4"} strokeWidth="2.8">
      <path d="M132 110Q134 106 136 111V116Q138 120 140 115V111Q143 106 146 112V117Q149 121 151 116V112Q154 107 157 112V117Q160 121 162 116V112Q165 107 168 112V116Q171 121 173 116V112Q176 107 180 111"/>
      <path d="M138 90Q141 85 143 91V95Q146 99 148 94V90Q151 86 154 91V96Q157 99 159 94V91Q162 86 165 91V95Q168 98 170 93V90Q173 87 175 91"/>
      <path d="M145 72Q148 68 150 73V77Q153 80 155 75V72Q158 68 161 74V77Q164 80 166 73"/>
      <path d="M156 58V69" stroke={white?"#eee1c9":"#a8c4c9"} strokeWidth="2.4"/>
    </g>
    <path d="M156 51Q150 57 156 60Q162 57 156 51" fill={white?"#edd5a9":"#edc67b"}/>
  </g>
</svg>}

function PaperDog(){
 const clipId=useId().replace(/:/g,"");
 return <svg viewBox="270 60 345 385" width="100%" height="100%" aria-hidden="true">
   <defs><filter id={`${clipId}-remove-blue`} colorInterpolationFilters="sRGB"><feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  4 0 -4 0 1"/></filter><clipPath id={clipId}><path d="M453 72Q482 57 502 85L511 117L545 173Q592 194 601 243L609 297Q605 344 579 367L576 411Q561 432 514 432L326 441Q292 437 296 410L303 369Q277 346 277 306L284 261Q291 231 315 216Q301 190 326 164Q353 142 383 146L426 127Z"/></clipPath></defs>
   <image href="/layered-examples/paper-dog-reference.jpg" x="0" y="0" width="960" height="1280" filter={`url(#${clipId}-remove-blue)`} clipPath={`url(#${clipId})`}/>
 </svg>;
}
function creamColor(type?:string,color?:string){if(type==="DAIRY")return DAIRY_COLORS.find(c=>c.id===color)?.value||"#ffffff";return type==="PLANTBASED"?"#efb36d":type==="PLANTBASEDMILK"?"#f4eadb":"#ffffff";}

function StandingTopper({decoration,recipe,surfaceDiameter=210}:{decoration:CakeDecoration;recipe?:LayerSelection;surfaceDiameter?:number}){
 const miniNameId=useId().replace(/:/g,"");
 const cream=creamColor(decoration.creamType,decoration.creamColor),palette=layerRecipeColors(recipe);
 const side=decoration.coating==="FULL"?cream:palette.side;
 const top=decoration.coating==="NONE"||(decoration.coating==="FULL"&&decoration.creamType==="PLANTBASED")?"#ffffff":cream;
 const miniDiameter=surfaceDiameter*.46,miniHeight=22,panels=48;
 const paperWidth=miniDiameter*1.05,paperHeight=paperWidth*385/345;
 const paperGap=10,paperTop=-miniHeight-paperGap-paperHeight;
 const stakeExtension=miniHeight+paperGap+5;
 return <div data-cake-decoration="paper-topper" style={{position:"absolute",left:0,top:0,width:210,height:0,transformStyle:"preserve-3d"}}>
   <div style={{position:"absolute",left:(210-paperWidth)/2,top:paperTop,width:paperWidth,height:paperHeight,transformStyle:"preserve-3d",transform:`translateZ(${-miniDiameter*.55}px)`}}>
     <div style={{position:"absolute",width:4,height:stakeExtension+5,left:paperWidth/2-2,bottom:-stakeExtension,background:"#d7bf98"}}/>
     <div style={{position:"absolute",inset:0,backfaceVisibility:"hidden",transform:"translateZ(1px)",filter:"drop-shadow(1px 2px 1.5px #62473340)"}}><PaperDog/></div>
     <div style={{position:"absolute",inset:0,backfaceVisibility:"hidden",transform:"rotateY(180deg) translateZ(1px)",background:"#fffdf8",border:"1px solid #e1d5c8",borderRadius:"45% 45% 24% 24%",clipPath:"polygon(8% 45%,15% 27%,39% 17%,54% 0%,67% 17%,90% 37%,98% 67%,87% 91%,10% 99%)"}}/>
   </div>
   <div data-cake-decoration="mini-top-cake" data-coating={decoration.coating} style={{position:"absolute",left:(210-miniDiameter)/2,top:-miniHeight,width:miniDiameter,height:miniHeight,transformStyle:"preserve-3d",transform:"translateZ(0px)"}}>
     {Array.from({length:panels},(_,i)=><div key={i} style={{position:"absolute",left:miniDiameter/2-(Math.PI*miniDiameter/panels+.7)/2,width:Math.PI*miniDiameter/panels+.7,height:miniHeight,top:0,background:side,filter:`brightness(${.9+.1*Math.cos(i/panels*Math.PI*2)})`,borderBottom:"2px solid #bda583",borderTop:decoration.pattern&&decoration.pattern!=="NONE"?undefined:`3px solid ${top}`,boxSizing:"border-box",backfaceVisibility:"hidden",transform:`rotateY(${i*360/panels}deg) translateZ(${miniDiameter/2}px)`}}/>)}
     <div style={{position:"absolute",left:0,top:0,width:miniDiameter,height:miniDiameter,borderRadius:"50%",background:top,transformStyle:"preserve-3d",border:"1px solid #cfbfa7",boxShadow:"inset 0 0 0 2px #ffffff88",boxSizing:"border-box",transformOrigin:"50% 0",transform:"rotateX(90deg) translateY(-50%)",backfaceVisibility:"hidden"}}>{decoration.coating!=="NONE"&&<CreamRuffles cream={cream} decoration={decoration}/>} {decoration.nameText&&<svg data-cake-decoration="mini-cake-name" viewBox="0 0 100 100" style={{position:"absolute",inset:0,width:"100%",height:"100%",overflow:"visible",transform:"translateZ(1px)"}}><IcingReliefDefs id={miniNameId}/><text x="50" y="50" dominantBaseline="central" textAnchor="middle" filter={`url(#${miniNameId})`} fill="#956126" stroke="#956126" strokeWidth=".5" strokeLinejoin="round" paintOrder="stroke fill" style={{fontFamily:"var(--font-nunito), Arial, sans-serif",fontWeight:900,fontSize:Math.min(21,72/((decoration.petName||"Chup").length*.7))}}>{decoration.petName||"Chup"}</text></svg>}</div>
     <div data-cake-decoration="mini-cake-base" style={{position:"absolute",left:-3,top:miniHeight-.5,width:miniDiameter+6,height:miniDiameter+6,borderRadius:"50%",background:"#f8f0e3",border:"1px solid #cbb89c",boxShadow:"0 3px 9px 3px #74533830",boxSizing:"border-box",transformOrigin:"50% 0",transform:"rotateX(90deg) translateY(-50%)",backfaceVisibility:"hidden"}}/>
   </div>
 </div>;
}

function TopBones({white=false,nameGap=false}:{white?:boolean;nameGap?:boolean}){
 const angles=nameGap?[0,35,145,180,225,270,315]:[0,45,90,135,180,225,270,315];
 return <div data-cake-decoration="top-bones" style={{position:"absolute",inset:0,pointerEvents:"none"}}>{angles.map(degrees=>{const a=degrees*Math.PI/180;return <div data-cake-decoration="top-bone" key={degrees} style={{position:"absolute",width:25.2,height:14.4,left:105+76*Math.cos(a)-12.6,top:105+76*Math.sin(a)-7.2,transform:`rotate(${degrees+90}deg)`}}><Bone white={white}/></div>;})}</div>;
}

export function LayeredCakePreview({layers,topping,decoration=emptyDecoration(),recipes=[],noteHidden=false}:{noteHidden?:boolean;layers:CakeLayerPart[];topping?:CakeLayerPart;decoration?:CakeDecoration;recipes?:LayerSelection[]}) {
  const lt=useLayeredText();
  const [expanded, setExpanded] = useState(false);
  const [collapsed,setCollapsed]=useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const openButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!expanded) return;
    const modal = dialog.current;
    if (!modal) return;
    modal.showModal();
    const mobile = window.matchMedia("(max-width: 767px)");
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const closeOnDesktop = () => { if (!mobile.matches) setExpanded(false); };
    mobile.addEventListener("change", closeOnDesktop);
    return () => {
      document.body.style.overflow = previousOverflow;
      mobile.removeEventListener("change", closeOnDesktop);
      modal.close();
      openButton.current?.focus();
    };
  }, [expanded]);
  const nameArcId=useId();
  const nameReliefId=useId();
  const textures=useCakeTextures([],topping);
  const features=cakeDecorationFeatures(decoration);
  const whiteTopDetails=decoration.coating==="NONE"||decoration.creamType==="PLANTBASED";
  const whiteAccents=decoration.coating==="NONE"||(decoration.coating==="FULL"&&decoration.creamType==="PLANTBASED");
  const previewBox = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = previewBox.current?.querySelector<HTMLDivElement>(".layered-preview-art");
    if (!box) return;
    const mobile = window.matchMedia("(max-width: 767px)");
    const preventPreviewScroll = (event: TouchEvent) => {
      if (mobile.matches && event.touches.length === 1 && event.cancelable) {
        event.preventDefault();
      }
    };
    box.addEventListener("touchmove", preventPreviewScroll, { passive: false });
    return () => box.removeEventListener("touchmove", preventPreviewScroll);
  }, [expanded]);
  const art = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!expanded) return;
    const stage = art.current;
    if (!stage) return;
    const fitCake = () => {
      const { clientWidth, clientHeight } = stage;
      const modelHeight = 130 + layers.length * 30 + (decoration.dogTopper ? 125 : 0);
      const zoom = Math.max(0, Math.min(.94, (clientWidth - 32) / 270, (clientHeight - 44) / (modelHeight / 1.15)));
      stage.style.setProperty("--cake-view-scale", String(zoom));
    };
    fitCake();
    const observer = new ResizeObserver(fitCake);
    observer.observe(stage);
    return () => observer.disconnect();
  }, [expanded, layers.length, decoration.dogTopper]);
  const scene=useRef<HTMLDivElement>(null);
  const webgl=useRef<import("@/lib/cake-webgl-preview").CakeWebGL|null>(null);
  useEffect(()=>{
    const stage=art.current,source=scene.current;if(!stage||!source||collapsed&&!expanded)return;
    let cancelled=false,dispose:(()=>void)|undefined;
    void import("@/lib/cake-webgl-preview").then(async({createCakeWebGL})=>{
      const renderer=await createCakeWebGL(stage,source,{count:layers.length,decoration,recipes,x:angle.current.x,y:angle.current.y});
      if(cancelled){renderer.dispose();return;}
      webgl.current=renderer;dispose=renderer.dispose;
    }).catch(()=>{});
    return()=>{cancelled=true;webgl.current=null;dispose?.();};
  },[expanded,collapsed,JSON.stringify([layers,decoration,recipes,topping])]);
  const angle=useRef({x:-24,y:0});
  const frame=useRef<number|null>(null);
  const inertiaFrame=useRef<number|null>(null);
  function stopInertia(){
    if(inertiaFrame.current!==null)cancelAnimationFrame(inertiaFrame.current);
    inertiaFrame.current=null;
    if(art.current)delete art.current.dataset.dragging;
  }
  useEffect(()=>{stopInertia();return()=>{stopInertia();if(frame.current!==null)cancelAnimationFrame(frame.current);};},[collapsed,expanded]);
  function coast(speed:number){
    if(Math.abs(speed)<.02||window.matchMedia("(prefers-reduced-motion: reduce)").matches){stopInertia();return;}
    let previous=performance.now();
    const tick=(now:number)=>{
      const dt=Math.min(32,Math.max(0,now-previous));previous=now;
      angle.current={...angle.current,y:(angle.current.y+speed*dt)%360};
      paintAngle();
      speed*=Math.pow(.94,dt/(1000/60));
      if(Math.abs(speed)<.005){stopInertia();return;}
      inertiaFrame.current=requestAnimationFrame(tick);
    };
    inertiaFrame.current=requestAnimationFrame(tick);
  }
  function rotate(update:(current:{x:number;y:number})=>{x:number;y:number}) {
    if(inertiaFrame.current!==null)stopInertia();
    angle.current=update(angle.current);
    if(frame.current!==null) return;
    frame.current=requestAnimationFrame(()=>{
      frame.current=null;
      paintAngle();
    });
  }
  const drag=useRef<{id:number;x:number;y:number;time:number;velocity:number}|null>(null);
  const diameter=210, thickness=30, segments=40;
  // Alternate by visible tier, not recipe-layer index: a two-layer base
  // must still stagger against the next tier, which starts at index 2.
  const sideTierIndex=(index:number)=>layers.slice(0,index+1).reduce((tier,_,i)=>
    tier+(i>0&&cakeLayerDiameter(i,diameter,layers.length)!==cakeLayerDiameter(i-1,diameter,layers.length)?1:0),0);
  const height=layers.length*thickness;
  const scale=Math.min(1.24,300/Math.max(230,height+(decoration.dogTopper?105:50)))*(decoration.size==="MIDI"?.8:1);
  function paintAngle(){
    if(webgl.current){webgl.current.rotate(angle.current.x,angle.current.y);return;}
    if(scene.current)scene.current.style.transform=`translateY(var(--cake-view-offset, 32px)) scale(${scale}) scale(var(--cake-view-scale, 1)) rotateX(${angle.current.x}deg) rotateY(${angle.current.y}deg)`;
  }
  const capStyle:CSSProperties={position:"absolute",width:diameter,height:diameter,top:0,left:0,borderRadius:"50%",backfaceVisibility:"hidden",transformOrigin:"50% 0",transform:"rotateX(90deg) translateY(-50%)",overflow:"visible",transformStyle:"preserve-3d"};
  const content = <div ref={previewBox} data-expanded={expanded} data-collapsed={collapsed&&!expanded} data-topper={!!decoration.dogTopper} className="layered-preview rounded-[2rem] border border-[#eee6f5] bg-[#f8f4fc] p-4">
    <style>{`@media(max-width:767px){.layered-preview[data-collapsed="true"] .layered-preview-art,.layered-preview[data-collapsed="true"] .layered-preview-controls,.layered-preview[data-collapsed="true"] .layered-preview-note{display:none}.layered-preview[data-collapsed="true"] .layered-preview-heading{margin-bottom:0}.layered-preview-art[data-dragging="true"] svg g,.layered-preview-art[data-dragging="true"] svg text{filter:none!important}.cake-preview-dialog{position:fixed;inset:0;margin:auto;width:calc(100% - 16px);height:calc(90dvh - env(safe-area-inset-top) - env(safe-area-inset-bottom));max-width:none;max-height:calc(100dvh - env(safe-area-inset-top) - env(safe-area-inset-bottom) - 24px);padding:0;border:0;border-radius:24px;background:#f8f4fc;box-shadow:0 20px 60px #27153855}.cake-preview-dialog::backdrop{background:#271538b8}.cake-preview-dialog .layered-preview{display:grid;grid-template-rows:auto minmax(0,1fr) auto;height:100%;box-sizing:border-box;gap:10px;padding:12px;border-radius:inherit}.cake-preview-dialog .layered-preview .layered-preview-art{height:100%;max-height:none;min-height:0;--cake-view-scale:.48}.layered-preview-heading{min-height:44px}.layered-preview[data-expanded="false"] .layered-preview-heading{margin-bottom:10px}.layered-preview-controls{padding-top:4px}.cake-preview-dialog .layered-preview-controls button{min-height:44px}.cake-preview-dialog .layered-preview-note{display:none}.layered-preview[data-topper="true"] .layered-preview-art{--cake-view-offset:18px}.layered-preview .bare-cake-top-details{--cake-detail-depth:1.5px}.layered-preview .bare-cake-top-details [data-cake-decoration="centered-name"] text,.layered-preview .bare-cake-top-details [data-cake-decoration="curved-name"] text{fill:#593971;stroke:#593971}.layered-preview [data-scroll-hidden="true"]{display:none}.layered-preview-art{touch-action:none;--cake-view-scale:.49;--cake-view-offset:0px;--cake-view-background:radial-gradient(ellipse at 48% 34%, #e1d2ee 0%, #d6c2e7 65%, #ccb6df 100%)}}`}</style>
    <div className="layered-preview-heading flex items-center justify-between gap-3 text-sm text-[#69429a]"><div className="flex items-center gap-2"><strong>{lt("layers")}</strong><button type="button" aria-label={lt(collapsed?"showPreview":"hidePreview")} title={lt(collapsed?"showPreview":"hidePreview")} aria-expanded={!collapsed} onClick={()=>setCollapsed(value=>!value)} className="flex min-h-11 items-center justify-center gap-1 rounded-xl border border-purple-200 bg-white px-3 text-xs font-semibold md:hidden"><span className="sr-only">{collapsed?lt("showPreview"):lt("hidePreview")}</span>{collapsed?<ChevronDown size={18} aria-hidden="true"/>:<ChevronUp size={18} aria-hidden="true"/>}</button></div><div className="flex items-center gap-2"><span aria-live="polite">{layers.length}</span><button ref={expanded?undefined:openButton} autoFocus={expanded} type="button" aria-expanded={expanded} aria-label={lt(expanded?"shrinkPreview":"expandPreview")} title={lt(expanded?"shrinkPreview":"expandPreview")} onClick={()=>{setCollapsed(false);setExpanded(!expanded);}} className="grid h-11 w-11 place-items-center rounded-xl border border-purple-200 bg-white text-base md:hidden">{expanded?"×":"⛶"}</button></div></div>
    <div ref={art} className="layered-preview-art relative mx-auto flex h-[460px] w-full items-center justify-center overflow-hidden rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
      style={{perspective:1100,background:"var(--cake-view-background, radial-gradient(ellipse at 35% 28%, #ffffffc9 0%, #ffffff00 60%), radial-gradient(ellipse at 50% 90%, #e6dced55 0%, #f8f4fc00 55%))",userSelect:"none",cursor:"grab"}}
      tabIndex={0} role="group" aria-label={lt("rotate")}
      onKeyDown={e=>{if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Home"].includes(e.key))return;e.preventDefault();rotate(a=>e.key==="Home"?{x:-24,y:0}:{x:Math.max(-80,Math.min(-5,a.x+(e.key==="ArrowUp"?-5:e.key==="ArrowDown"?5:0))),y:a.y+(e.key==="ArrowLeft"?-15:e.key==="ArrowRight"?15:0)});}}
      onPointerDown={e=>{if(!e.isPrimary||(e.pointerType==="mouse"&&e.button!==0))return;stopInertia();drag.current={id:e.pointerId,x:e.clientX,y:e.clientY,time:performance.now(),velocity:0};e.currentTarget.setPointerCapture(e.pointerId);e.currentTarget.dataset.dragging="true";}}
      onPointerMove={e=>{const d=drag.current;if(!d||d.id!==e.pointerId)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;const now=performance.now(),dt=Math.max(1,now-d.time);d.velocity=d.velocity*.3+Math.max(-.8,Math.min(.8,dx*.65/dt))*.7;d.time=now;d.x=e.clientX;d.y=e.clientY;rotate(a=>({x:Math.max(-80,Math.min(-5,a.x-dy*.25)),y:(a.y+dx*.65)%360}));}}
      onPointerUp={e=>{const d=drag.current;if(!d||d.id!==e.pointerId)return;drag.current=null;coast(performance.now()-d.time<100?d.velocity:0);}} onPointerCancel={()=>{drag.current=null;stopInertia();}} onLostPointerCapture={()=>{if(drag.current){drag.current=null;stopInertia();}}}>
      {!layers.length?<p className="text-[#a48db5]">{lt("first")}</p>:<div ref={scene} style={{width:diameter,height,position:"relative",willChange:"transform",transformStyle:"preserve-3d",transform:`translateY(var(--cake-view-offset, 32px)) scale(${scale}) scale(var(--cake-view-scale, 1)) rotateX(${angle.current.x}deg) rotateY(${angle.current.y}deg)`} as CSSProperties}>
        {layers.map((part,index)=>{
          const layerDiameter=cakeLayerDiameter(index,diameter,layers.length);
          const exposedShoulder=index<layers.length-1&&cakeLayerDiameter(index+1,diameter,layers.length)<layerDiameter;
          const isTop=index===layers.length-1,full=decoration.coating==="FULL";
          const creamTop=isTop&&(decoration.coating!=="NONE"||!!recipes[index]?.creamType);
          const creamBelow=index>0&&!!recipes[index-1]?.creamType;
          const cream=creamColor(decoration.creamType,decoration.creamColor);
          const palette=layerRecipeColors(recipes[index]);
          const color=full?cream:palette.side;
          return <div data-cake-layer={index+1} data-layer-diameter={layerDiameter} data-coating={decoration.coating} data-filling={creamBelow?"yes":"no"} key={`${part.id}-${index}`} style={{position:"absolute",left:(diameter-layerDiameter)/2,top:height-(index+1)*thickness,width:layerDiameter,height:thickness,transformStyle:"preserve-3d"}}>
          {Array.from({length:segments},(_,i)=><div key={i} style={{position:"absolute",left:layerDiameter/2-(Math.PI*layerDiameter/segments+.7)/2,top:0,width:Math.PI*layerDiameter/segments+.7,height:thickness+.2,backgroundColor:color,borderTop:decoration.pattern&&decoration.pattern!=="NONE"?undefined:isTop&&creamTop?"3px solid #fff5e5":full?undefined:`1px solid ${palette.top}`,borderBottom:full?undefined:creamBelow?`4px solid ${cream}`:`3px solid ${palette.top}`,boxSizing:"border-box",boxShadow:`inset 0 0 0 40px rgba(0,0,0,${.1-.09*Math.cos(i/segments*Math.PI*2+.7)})`,backfaceVisibility:"hidden",transform:`rotateY(${i*360/segments}deg) translateZ(${layerDiameter/2}px)`}}/>)}
          <div style={{...capStyle,width:layerDiameter,height:layerDiameter,backgroundColor:creamTop||full?cream:palette.top,backgroundImage:"radial-gradient(ellipse at 30% 25%, #ffffff30, #ffffff00 65%, #6748310a)",boxShadow:"inset 0 0 0 1px #ffffff60"}}>
            <div className={isTop && decoration.coating==="NONE" ? "bare-cake-top-details" : undefined} style={{position:"absolute",left:0,top:0,width:210,height:210,transformOrigin:"0 0",transformStyle:"preserve-3d",transform:`translateZ(var(--cake-detail-depth, 0px)) scale(${layerDiameter/210})`}}>
            {isTop&&topping&&<img src={textures[topping.image]?.top||topping.image} alt="" draggable={false} style={{position:"absolute",inset:0,width:"100%",height:"100%",objectFit:"cover"}}/>}
            {isTop&&decoration.christmasTree&&<ChristmasTreeRelief coated={decoration.coating!=="NONE"} />}
            {isTop&&decoration.dogPortrait&&<div style={{position:"absolute",inset:40,bottom:decoration.nameText?54:40,borderRadius:"50%",background:full||creamTop?cream:"transparent"}}>{decoration.coating==="NONE" ? <><div className="hidden h-full md:block"><DogPortrait white/></div><div className="h-full md:hidden"><DogPortrait/></div></> : <DogPortrait/>}</div>}
            {isTop&&features.topBones&&<TopBones white={whiteTopDetails} nameGap={decoration.nameText&&decoration.dogPortrait}/>}
            {isTop&&features.topRuffles&&<CreamRuffles cream={cream} decoration={decoration}/>}
            {exposedShoulder&&decoration.coating!=="NONE"&&decoration.pattern&&decoration.pattern!=="NONE"&&<div data-cake-decoration="shoulder-ruffles" style={{position:"absolute",inset:0,transformStyle:"preserve-3d"}}><CreamRuffles cream={cream} decoration={decoration} compact/></div>}
            {isTop&&decoration.nameText&&!decoration.dogTopper&&<svg data-cake-decoration={decoration.dogPortrait||decoration.dogTopper?"curved-name":"centered-name"} viewBox="0 0 210 210" style={{position:"absolute",inset:0,width:"100%",height:"100%",overflow:"visible",pointerEvents:"none"}}>
              <IcingReliefDefs id={nameReliefId}/>
              {(decoration.dogPortrait||decoration.dogTopper)&&<defs><path id={nameArcId} d="M43 147 A73 73 0 0 0 167 147"/></defs>}
              <text filter={`url(#${nameReliefId})`} x={decoration.dogPortrait||decoration.dogTopper?undefined:105} y={decoration.dogPortrait||decoration.dogTopper?undefined:105} dominantBaseline={decoration.dogPortrait||decoration.dogTopper?undefined:"central"} textAnchor="middle" stroke={whiteTopDetails?"#fffdf5":"#956126"} strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round" paintOrder="stroke fill" fill={whiteTopDetails?"#fffdf5":"#956126"} style={{fontSize:(decoration.dogPortrait||decoration.dogTopper)?1.3*Math.min(23,Math.max(10,160/((decoration.petName||"Chup").length*.62))):Math.min(36,168/((decoration.petName||"Chup").length*.8)),fontWeight:900,fontStyle:"normal",fontFamily:"var(--font-nunito), Arial, sans-serif",letterSpacing:".3px"}}>{decoration.dogPortrait||decoration.dogTopper?<textPath href={`#${nameArcId}`} startOffset="50%">{decoration.petName||"Chup"}</textPath>:(decoration.petName||"Chup")}</text>
            </svg>}

            </div>
          </div>
          <div style={{...capStyle,top:thickness,width:layerDiameter,height:layerDiameter,backgroundColor:creamBelow?cream:palette.side,transform:"rotateX(-90deg) translateY(-50%)"}} />
          {(index===0||layerDiameter<cakeLayerDiameter(index-1,diameter,layers.length))&&decoration.coating!=="NONE"&&decoration.pattern&&decoration.pattern!=="NONE"&&<div data-cake-decoration="bottom-border" style={{...capStyle,top:thickness-1,width:layerDiameter,height:layerDiameter}}><CreamRuffles cream={cream} decoration={decoration}/></div>}
          {index>0&&layerDiameter<cakeLayerDiameter(index-1,diameter,layers.length)&&<div data-cake-decoration="tier-contact" style={{...capStyle,top:thickness-.4,width:layerDiameter+2,height:layerDiameter+2,left:-1,background:"transparent",boxShadow:"0 2px 6px 2px #69472e24",border:"1px solid #ffffff66"}}/>}
        </div>;})}
        {decoration.pattern==="SWAG"&&decoration.coating!=="NONE"&&layers.flatMap((_,start)=>{
          const width=cakeLayerDiameter(start,diameter,layers.length);
          if(start>0&&width===cakeLayerDiameter(start-1,diameter,layers.length))return [];
          let end=start+1;while(end<layers.length&&cakeLayerDiameter(end,diameter,layers.length)===width)end++;
          if(end-start<2)return [];
          const tierHeight=(end-start)*thickness;
          const color=PATTERN_COLORS.find(c=>c.id===decoration.patternColor)?.value||creamColor(decoration.creamType,decoration.creamColor);
          const count=96,step=Math.PI*width/count;
          return [0,3].flatMap(row=>Array.from({length:count},(_,i)=>{
            const phase=i/count*Math.PI*12, next=(i+1)/count*Math.PI*12;
            const y=Math.sin((phase%(Math.PI*2))/2)*tierHeight*.23;
            const nextY=Math.sin((next%(Math.PI*2))/2)*tierHeight*.23;
            return <div key={`swag-${start}-${row}-${i}`} data-cake-decoration="swag-piping" style={{position:"absolute",width:Math.hypot(step,nextY-y)+1.5,height:2.4,borderRadius:3,left:diameter/2-(step+1.2)/2,top:height-end*thickness+tierHeight*.33+y+row,background:color,boxShadow:"0 1px 1px #39263c38,inset 0 1px #ffffff66",backfaceVisibility:"hidden",transform:`rotateY(${i*360/count}deg) translateZ(${width/2+1.7}px) rotateZ(${Math.atan2(nextY-y,step)*180/Math.PI}deg)`}}/>;
          }));
        })}
        {decoration.dogTopper&&<StandingTopper decoration={decoration} recipe={recipes[recipes.length-1]} surfaceDiameter={cakeLayerDiameter(layers.length-1,diameter,layers.length)}/>}
        {decoration.seasonal&&decoration.seasonal!=="NONE"&&layers.flatMap((_,index)=>{
          const width=cakeLayerDiameter(index,diameter,layers.length);
          if(index>0&&width===cakeLayerDiameter(index-1,diameter,layers.length))return [];
          let end=index+1;while(end<layers.length&&cakeLayerDiameter(end,diameter,layers.length)===width)end++;
          const center=height-(index+end)*thickness/2;
          return Array.from({length:decoration.seasonal==="HEARTS"?6:12},(_,i)=>{
          const bone=decoration.seasonal!=="HEARTS"&&i%2===1,size=bone?13:16;
          return <div key={`festive-${index}-${i}`} data-cake-decoration={bone?"seasonal-bone":"seasonal"} style={{position:"absolute",width:size,height:bone?8:size,left:diameter/2-size/2,top:center-(bone?8:size)/2,backfaceVisibility:"hidden",transform:`rotateY(${i*(decoration.seasonal==="HEARTS"?60:30)+(sideTierIndex(index)%2)*(decoration.seasonal==="HEARTS"?30:15)}deg) translateZ(${cakeLayerDiameter(index,diameter,layers.length)/2+2}px)`}}>{bone?<Bone white={whiteAccents}/>:<SeasonalMotif trees={decoration.seasonal==="TREES"} hearts={decoration.seasonal==="HEARTS"} white={decoration.coating!=="FULL"}/>}</div>;
        });})}
        {decoration.paws&&(!decoration.seasonal||decoration.seasonal==="NONE")&&layers.flatMap((part,index)=>{
          const width=cakeLayerDiameter(index,diameter,layers.length);
          if(index>0&&width===cakeLayerDiameter(index-1,diameter,layers.length))return [];
          let end=index+1;while(end<layers.length&&cakeLayerDiameter(end,diameter,layers.length)===width)end++;
          const pawSize=16,pawTop=height-(index+end)*thickness/2-pawSize/2;
          return Array.from({length:6},(_,i)=><div data-cake-decoration="paw" data-paw-band="center" key={`paw-${index}-${i}`} style={{position:"absolute",width:pawSize,height:pawSize,left:diameter/2-pawSize/2,top:pawTop,backfaceVisibility:"hidden",transform:`rotateY(${i*60+(sideTierIndex(index)%2)*30}deg) translateZ(${cakeLayerDiameter(index,diameter,layers.length)/2+2.5}px)`}}><Paw color={whiteAccents?"#fffdf5":(index+i)%2===0?"#956126":decoration.coating==="FULL"?"#b98542":"#fffdf5"}/></div>);
        })}

        <div style={{...capStyle,width:diameter+28,height:diameter+28,left:-14,top:height,background:"linear-gradient(135deg, #f7f5ef, #deddd5)",border:"1px solid #d6cddd",boxShadow:"0 12px 22px 6px #705a8530"}}/>
      </div>}
    </div>
    <div className="layered-preview-controls flex items-center justify-center gap-3 text-xs text-[#69429a]">
      <button type="button" aria-label={lt("rotateLeft")} className="rounded-full border border-purple-200 min-h-9 min-w-11 px-3 py-1" onClick={()=>rotate(a=>({...a,y:a.y-30}))}>↶</button>
      <span aria-label={lt("rotate")}>360°</span>
      <button type="button" aria-label={lt("rotateRight")} className="rounded-full border border-purple-200 min-h-9 min-w-11 px-3 py-1" onClick={()=>rotate(a=>({...a,y:a.y+30}))}>↷</button>
      <button type="button" aria-label={lt("resetView")} className="rounded-full border border-purple-200 min-h-9 min-w-11 px-2 py-1" onClick={()=>rotate(()=>({x:-24,y:0}))}>↺</button>
    </div>
    <p data-scroll-hidden={noteHidden} className="layered-preview-note mx-auto mt-1 w-full max-w-[420px] rounded-lg border border-[#ded0ed] bg-[#eee5f7] px-2 py-1 text-center text-[11px] font-semibold leading-tight md:mt-4 md:w-[92%] md:rounded-2xl md:px-4 md:py-3 md:text-[13px] md:leading-[1.7] text-[#69429a]" style={{textWrap:"pretty"}}>{lt("previewNote")}</p>
  </div>;

  return expanded ? (
    <dialog ref={dialog} className="cake-preview-dialog" aria-label={lt("expandPreview")} onCancel={event => {
      event.preventDefault();
      setExpanded(false);
    }}>
      {content}
    </dialog>
  ) : content;
}

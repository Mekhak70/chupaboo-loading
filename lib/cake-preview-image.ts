"use client";

// Paint the CSS 3D scene into a portable image. Each panel and SVG decoration
// keeps its projected position; drawing by depth avoids flattening the cake.
export async function captureCakePreview(root: HTMLElement): Promise<string> {
  const webgl=root.querySelector<HTMLCanvasElement>("canvas[data-cake-webgl]");
  if(webgl&&webgl.width&&webgl.height){
    const image=document.createElement("canvas");image.width=webgl.width;image.height=webgl.height;
    const context=image.getContext("2d");if(!context)throw Error("Canvas unavailable");
    context.fillStyle="#faf7fd";context.fillRect(0,0,image.width,image.height);context.drawImage(webgl,0,0);
    return image.toDataURL("image/jpeg",.88);
  }
  await document.fonts.ready;
  const width=root.clientWidth,height=root.clientHeight;
  if(!width||!height)throw new Error("Cake preview is hidden");
  const canvas=document.createElement("canvas");
  const ratio=Math.min(2,900/width);
  canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
  const ctx=canvas.getContext("2d");if(!ctx)throw new Error("Canvas unavailable");
  ctx.scale(ratio,ratio);ctx.fillStyle="#faf7fd";ctx.fillRect(0,0,width,height);
  type Surface={matrix:DOMMatrix;w:number;h:number;style:CSSStyleDeclaration;image?:HTMLImageElement;z:number};
  const surfaces:Surface[]=[];
  const point=(m:DOMMatrix,x:number,y:number)=>{
    const p=new DOMPoint(x,y,0,1).matrixTransform(m);
    const k=1100/(1100-p.z);
    return {x:width/2+(p.x-width/2)*k,y:height/2+(p.y-height/2)*k,z:p.z};
  };
  const load=(src:string)=>new Promise<HTMLImageElement>((resolve,reject)=>{const image=new Image();const timer=setTimeout(()=>reject(new Error("Preview asset timed out")),10000);image.onload=()=>{clearTimeout(timer);resolve(image);};image.onerror=()=>{clearTimeout(timer);reject(new Error("Preview asset failed"));};image.src=src;});
  const pending:Promise<void>[]=[];
  function visit(el:Element,parent:DOMMatrix){
    const style=getComputedStyle(el);if(style.display==="none"||style.visibility==="hidden")return;
    const node=el as HTMLElement;
    const w=node.offsetWidth||parseFloat(style.width)||0,h=node.offsetHeight||parseFloat(style.height)||0;
    const origin=style.transformOrigin.split(" ").map(parseFloat);
    const matrix=parent.translate(node.offsetLeft||0,node.offsetTop||0)
      .translate(origin[0]||0,origin[1]||0,origin[2]||0)
      .multiply(style.transform==="none"?new DOMMatrix():new DOMMatrix(style.transform))
      .translate(-(origin[0]||0),-(origin[1]||0),-(origin[2]||0));
    const normal=new DOMPoint(0,0,1,0).matrixTransform(matrix);
    if(style.backfaceVisibility==="hidden"&&normal.z<0)return;
    const surface:Surface={matrix,w,h,style,z:point(matrix,w/2,h/2).z};
    if(el instanceof SVGSVGElement){
      const clone=el.cloneNode(true) as SVGSVGElement;
      clone.setAttribute("xmlns","http://www.w3.org/2000/svg");
      clone.setAttribute("width",String(w));clone.setAttribute("height",String(h));
      clone.style.cssText="overflow:visible";
      const original=[el,...Array.from(el.querySelectorAll("*"))];
      const copied=[clone,...Array.from(clone.querySelectorAll("*"))];
      original.forEach((part,i)=>{const target=copied[i] as SVGElement;const css=getComputedStyle(part);for(const prop of ["fill","stroke","stroke-width","font-size","font-weight","font-style","font-family","letter-spacing","paint-order","text-anchor","dominant-baseline","opacity","filter"]){target.style.setProperty(prop,prop==="font-family"?"Arial, sans-serif":css.getPropertyValue(prop).replace(/url\(["\']?[^)#]*#([^)["\']+)["\']?\)/g,"url(#$1)"));}});
      pending.push(load("data:image/svg+xml;charset=utf-8,"+encodeURIComponent(new XMLSerializer().serializeToString(clone))).then(image=>{surface.image=image;surfaces.push(surface);}));
      return;
    }
    if(el instanceof HTMLImageElement){pending.push(load(el.src).then(image=>{surface.image=image;surfaces.push(surface);}));return;}
    if(w&&h&&(style.backgroundColor!=="rgba(0, 0, 0, 0)"||style.backgroundImage!=="none"||parseFloat(style.borderTopWidth)>0))surfaces.push(surface);
    Array.from(el.children).forEach(child=>visit(child,matrix));
  }
  Array.from(root.children).forEach(child=>visit(child,new DOMMatrix()));
  await Promise.all(pending);
  const patches:{matrix:DOMMatrix;image:HTMLImageElement|HTMLCanvasElement;x:number;y:number;w:number;h:number;z:number}[]=[];
  for(const s of surfaces){
    const texture=document.createElement("canvas");texture.width=Math.ceil(s.w*2);texture.height=Math.ceil(s.h*2);
    const paint=texture.getContext("2d");if(!paint||!s.w||!s.h)continue;paint.scale(2,2);
    if(s.image)paint.drawImage(s.image,0,0,s.w,s.h);
    else{
      paint.filter=s.style.filter;paint.fillStyle=s.style.backgroundColor;
      if(s.style.backgroundImage!=="none"&&s.style.backgroundColor==="rgba(0, 0, 0, 0)"){
        const gradient=paint.createLinearGradient(0,0,s.w,s.h);gradient.addColorStop(0,"#f7f5ef");gradient.addColorStop(1,"#deddd5");paint.fillStyle=gradient;
      }
      paint.beginPath();if(s.style.borderRadius.includes("50%"))paint.ellipse(s.w/2,s.h/2,s.w/2,s.h/2,0,0,Math.PI*2);else paint.rect(0,0,s.w,s.h);paint.fill();
      paint.save();paint.clip();
      for(const [edge,y] of [["Top",0],["Bottom",s.h-parseFloat(s.style.borderBottomWidth)]] as const){const size=parseFloat(s.style.getPropertyValue(`border-${edge.toLowerCase()}-width`));if(size){paint.fillStyle=s.style.getPropertyValue(`border-${edge.toLowerCase()}-color`);paint.fillRect(0,y,s.w,size);}}
      paint.restore();
    }
    for(let y=0;y<s.h;y+=10)for(let x=0;x<s.w;x+=10){const w=Math.min(10,s.w-x),h=Math.min(10,s.h-y);patches.push({matrix:s.matrix,image:texture,x,y,w,h,z:point(s.matrix,x+w/2,y+h/2).z});}
  }
  patches.sort((a,b)=>a.z-b.z);
  for(const s of patches){
    const a=point(s.matrix,s.x,s.y),b=point(s.matrix,s.x+s.w,s.y),c=point(s.matrix,s.x,s.y+s.h);
    ctx.save();ctx.transform((b.x-a.x)/s.w,(b.y-a.y)/s.w,(c.x-a.x)/s.h,(c.y-a.y)/s.h,a.x,a.y);
    ctx.drawImage(s.image,s.x*2,s.y*2,s.w*2,s.h*2,0,0,s.w+.25,s.h+.25);ctx.restore();
  }
  return canvas.toDataURL("image/jpeg",.88);
}

// Keep image-bearing orders below the existing server/database payload limit.
export async function prepareAdminCakePreviews<T extends {options?:any}>(cart:T[]):Promise<T[]>{
 const count=cart.filter(item=>typeof item.options?.previewImage==="string").length;
 const budget=Math.min(60000,Math.floor(120000/Math.max(1,count)));
 return Promise.all(cart.map(async item=>{
  const source=item.options?.previewImage;if(typeof source!=="string")return item;
  let data=source;
  if(data.length>budget){
   const image=await new Promise<HTMLImageElement>((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(new Error("Preview image unavailable"));img.src=source;});
   let width=Math.min(650,image.naturalWidth);
   for(let attempt=0;attempt<12;attempt++){
    const canvas=document.createElement("canvas");canvas.width=Math.max(32,Math.round(width));canvas.height=Math.max(32,Math.round(width*image.naturalHeight/image.naturalWidth));
    const ctx=canvas.getContext("2d");if(!ctx)throw new Error("Canvas unavailable");ctx.drawImage(image,0,0,canvas.width,canvas.height);
    data=canvas.toDataURL("image/jpeg",.75);if(data.length<=budget)break;width*=.75;
   }
   if(data.length>budget)throw new Error("Cake image is too large");
  }
  return {...item,options:{...item.options,previewImage:data}};
 }));
}

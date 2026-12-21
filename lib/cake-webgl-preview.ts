"use client";
import * as THREE from "three";
import { cakeLayerDiameter,layerRecipeColors,PATTERN_COLORS,type CakeDecoration,type LayerSelection } from "@/lib/layered-cake";

export interface CakeWebGL {rotate:(x:number,y:number)=>void;dispose:()=>void}
const creamColor=(d:CakeDecoration)=>d.creamType==="PLANTBASED"?"#efb36d":d.creamType==="PLANTBASEDMILK"?"#f4eadb":({WHITE:"#ffffff",LILAC:"#eee6f7",GOLD:"#fff5d6",BERRY:"#f8e2e4",ROSE:"#fbe8f0",BLUE:"#e4f0fb",SAGE:"#e5f2e5"}[d.creamColor??"WHITE"]);
// One ribbed, tapered sweep is shared by every piped shell (one instanced draw).
export function createPipedShellGeometry(){
 const positions:number[]=[],indices:number[]=[];const along=28,around=32;
 for(let i=0;i<=along;i++){
  const t=i/along,bulge=Math.pow(Math.sin(Math.PI*(.08+t*.92)),.65);
  const radius=.3+4.7*bulge;
  for(let j=0;j<=around;j++){
   const a=j/around*Math.PI*2,r=radius*(1+.2*Math.cos(a*8));
   positions.push((t-.5)*25,4+4.5*bulge+Math.cos(a)*r*1.35,Math.sin(a)*r*.78);
  }
 }
 for(let i=0;i<along;i++)for(let j=0;j<around;j++){const a=i*(around+1)+j,b=a+around+1;indices.push(a,a+1,b,b,a+1,b+1);}
 const geometry=new THREE.BufferGeometry();geometry.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));geometry.setIndex(indices);geometry.computeVertexNormals();return geometry;
}
export async function createCakeWebGL(stage:HTMLElement,source:HTMLElement,options:{count:number;decoration:CakeDecoration;recipes:LayerSelection[];x:number;y:number}):Promise<CakeWebGL>{
 const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:"high-performance"});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 const owner=THREE.MathUtils.generateUUID();
 const canvas=renderer.domElement;canvas.dataset.cakeWebgl="true";Object.assign(canvas.style,{position:"absolute",inset:"0",width:"100%",height:"100%",pointerEvents:"none"});
 const scene=new THREE.Scene(),model=new THREE.Group();scene.add(model);
 const camera=new THREE.OrthographicCamera(-180,180,180,-180,.1,3000);camera.position.z=1100;
 scene.add(new THREE.HemisphereLight(0xffffff,0xb5a1bd,1.8));const light=new THREE.DirectionalLight(0xfffaf1,2.4);light.position.set(-260,420,440);light.castShadow=true;light.shadow.mapSize.set(1024,1024);Object.assign(light.shadow.camera,{left:-240,right:240,top:320,bottom:-240,near:1,far:1200});light.shadow.bias=-.0003;scene.add(light);
 const {count,decoration:d,recipes}=options,H=count*30,cream=creamColor(d),patternColor=PATTERN_COLORS.find(c=>c.id===d.patternColor)?.value||cream;
 const mat=(color:string)=>new THREE.MeshStandardMaterial({color,roughness:.8,metalness:0});
 const makeCylinder=(radius:number,height:number,y:number,side:string,top:string)=>{const mesh=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,height,80,1),[mat(side),mat(top),mat(side)]);mesh.position.y=y;mesh.castShadow=true;mesh.receiveShadow=true;model.add(mesh);return mesh;};
 for(let i=0;i<count;i++){
  const r=cakeLayerDiameter(i,210,count)/2,palette=layerRecipeColors(recipes[i]),side=d.coating==="FULL"?cream:palette.side;
  makeCylinder(r,30,i*30+15-H/2,side,d.coating==="FULL"||(i===count-1&&d.coating!=="NONE")?cream:palette.top);
  if(d.coating!=="FULL"&&i>0)makeCylinder(r+.1,1.3,i*30-H/2,palette.top,palette.top);
 }
 makeCylinder(119,3,-H/2-2,"#e3e0d9","#f8f6f0");
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(700,700),new THREE.ShadowMaterial({opacity:.13}));ground.rotation.x=-Math.PI/2;ground.position.y=-H/2-4;ground.receiveShadow=true;model.add(ground);
 if(d.dogTopper){const r=cakeLayerDiameter(count-1,210,count)*.46/2;makeCylinder(r,22,H/2+11,d.coating==="FULL"?cream:layerRecipeColors(recipes[count-1]).side,d.coating==="NONE"||(d.coating==="FULL"&&d.creamType==="PLANTBASED")?"#ffffff":cream);}
 const rings:{r:number;y:number}[]=[];
 if(d.pattern&&d.pattern!=="NONE"&&d.coating!=="NONE"){
  for(let start=0;start<count;){const r=cakeLayerDiameter(start,210,count)/2;let end=start+1;while(end<count&&cakeLayerDiameter(end,210,count)/2===r)end++;rings.push({r:r-1,y:start*30-H/2+1},{r:r-1,y:end*30-H/2});
   if(d.pattern==="SWAG"&&end-start>=2)for(let row=0;row<3;row++){
    const points=Array.from({length:193},(_,i)=>{const a=i/192*Math.PI*2;return new THREE.Vector3((r+1.1)*Math.cos(a),end*30-H/2-(end-start)*30*.34-(1-Math.cos(a*6))*(end-start)*30*.12-row*1.4,(r+1.1)*Math.sin(a));});
    const mesh=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),192,.65,6,false),mat(patternColor));mesh.castShadow=true;model.add(mesh);
   }
   start=end;
  }
  if(d.dogTopper)rings.push({r:cakeLayerDiameter(count-1,210,count)*.46/2-1,y:H/2+22});
  const total=rings.reduce((n,ring)=>n+Math.round(2*Math.PI*ring.r/23),0),shells=new THREE.InstancedMesh(createPipedShellGeometry(),mat(patternColor),total);let index=0;
  for(const ring of rings){const n=Math.round(2*Math.PI*ring.r/23);for(let i=0;i<n;i++){
   const a=i/n*Math.PI*2,matrix=new THREE.Matrix4().makeBasis(new THREE.Vector3(Math.sin(a),0,-Math.cos(a)),new THREE.Vector3(0,1,0),new THREE.Vector3(Math.cos(a),0,Math.sin(a)));
   matrix.scale(new THREE.Vector3((2*Math.PI*ring.r/n)/25,ring.r<45?.65:1,ring.r<45?.7:1));matrix.setPosition(ring.r*Math.cos(a),ring.y,ring.r*Math.sin(a));shells.setMatrixAt(index++,matrix);
  }}shells.castShadow=true;shells.receiveShadow=true;model.add(shells);
 }
 let disposed=false;
 const textures:THREE.Texture[]=[];
 const load=(url:string)=>new Promise<HTMLImageElement>((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>reject(Error("Cake decoration failed to load"));image.src=url;});
 // Reuse the existing names, dog, tree and side artwork; real solid geometry
 // provides depth occlusion, so the back decorations cannot show through cake.
 const jobs:Promise<void>[]=[];
 function visit(node:HTMLElement|SVGSVGElement,parent:DOMMatrix){
  const style=getComputedStyle(node);if(style.display==="none")return;
  if(node.matches('[data-cake-decoration="ruffles"],[data-cake-decoration="swag-piping"]'))return;
  const w=node instanceof SVGSVGElement?parseFloat(style.width):(node as HTMLElement).offsetWidth,h=node instanceof SVGSVGElement?parseFloat(style.height):(node as HTMLElement).offsetHeight;
  const origin=style.transformOrigin.split(" ").map(parseFloat);
  const matrix=parent.translate((node as HTMLElement).offsetLeft||0,(node as HTMLElement).offsetTop||0).translate(origin[0]||0,origin[1]||0,origin[2]||0).multiply(style.transform==="none"?new DOMMatrix():new DOMMatrix(style.transform)).translate(-(origin[0]||0),-(origin[1]||0),-(origin[2]||0));
  if(node instanceof SVGSVGElement){
   if(!w||!h)return;
   const clone=node.cloneNode(true) as SVGSVGElement;clone.setAttribute("xmlns","http://www.w3.org/2000/svg");clone.setAttribute("width",String(Math.ceil(w*2)));clone.setAttribute("height",String(Math.ceil(h*2)));clone.style.cssText="overflow:visible";
   const originals=[node,...Array.from(node.querySelectorAll("*"))],copies=[clone,...Array.from(clone.querySelectorAll("*"))];
   originals.forEach((original,i)=>{const target=copies[i] as SVGElement,css=getComputedStyle(original);for(const key of ["fill","stroke","stroke-width","font-family","font-size","font-weight","paint-order","text-anchor","dominant-baseline","letter-spacing","filter"]){target.style.setProperty(key,css.getPropertyValue(key).replace(/url\(["']?[^)#]*#([^)["']+)["']?\)/g,"url(#$1)"));}});
   jobs.push((async()=>{
    for(const image of Array.from(clone.querySelectorAll("image"))){const href=image.getAttribute("href");if(href&&!href.startsWith("data:")){const blob=await(await fetch(href)).blob();const data=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=reject;reader.readAsDataURL(blob);});image.setAttribute("href",data);}}
    const image=await load("data:image/svg+xml;charset=utf-8,"+encodeURIComponent(new XMLSerializer().serializeToString(clone)));if(disposed)return;
    const texture=new THREE.Texture(image);texture.colorSpace=THREE.SRGBColorSpace;texture.needsUpdate=true;textures.push(texture);
    const points=[[0,0],[w,0],[w,h],[0,h]].map(([x,y])=>new DOMPoint(x,y,0).matrixTransform(matrix));
    const geometry=new THREE.BufferGeometry();geometry.setAttribute("position",new THREE.Float32BufferAttribute(points.flatMap(p=>[p.x-105,H/2-p.y,p.z]),3));geometry.setAttribute("uv",new THREE.Float32BufferAttribute([0,1,1,1,1,0,0,0],2));geometry.setIndex([0,1,2,0,2,3]);geometry.computeVertexNormals();
    const paperDog=!!node.closest('[data-cake-decoration="paper-topper"]');
    if(paperDog){
     // CSS's front faces +Z; the Y conversion reverses the SVG winding.
     geometry.setIndex([0,2,1,0,3,2]);geometry.computeVertexNormals();
     const backing=document.createElement("canvas");backing.width=image.width;backing.height=image.height;
     const context=backing.getContext("2d")!;context.drawImage(image,0,0);context.globalCompositeOperation="source-in";context.fillStyle="#ffffff";context.fillRect(0,0,backing.width,backing.height);
     const backTexture=new THREE.CanvasTexture(backing);backTexture.colorSpace=THREE.SRGBColorSpace;textures.push(backTexture);
     model.add(new THREE.Mesh(geometry.clone(),new THREE.MeshBasicMaterial({map:backTexture,alphaTest:.15,side:THREE.BackSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})));
    }
    const mesh=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({map:texture,alphaTest:.15,side:paperDog?THREE.FrontSide:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));model.add(mesh);
   })());return;
  }
  for(const child of Array.from(node.children))if(child instanceof HTMLElement||child instanceof SVGSVGElement)visit(child,matrix);
 }
 for(const child of Array.from(source.children))if(child instanceof HTMLElement)visit(child,new DOMMatrix());
 // Keep the cake scale consistent when switching top decorations.
 const boundsRadius=Math.sqrt(119**2+(H/2+16)**2);
 const draw=()=>{if(!disposed)renderer.render(scene,camera);};
 const resize=()=>{const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);const zoom=Math.min(w*.86/(2*boundsRadius),h*.85/(2*boundsRadius));camera.left=-w/(2*zoom);camera.right=w/(2*zoom);camera.top=h/(2*zoom);camera.bottom=-h/(2*zoom);camera.updateProjectionMatrix();draw();};
 const rotate=(x:number,y:number)=>{model.rotation.set(-x*Math.PI/180,y*Math.PI/180,0,"XYZ");model.position.y=d.dogTopper?-30:0;draw();};
 const observer=new ResizeObserver(resize);observer.observe(stage);rotate(options.x,options.y);resize();
 await Promise.all(jobs).catch(()=>{});
 if(!disposed){stage.append(canvas);source.dataset.cakeWebglOwner=owner;source.style.visibility="hidden";draw();}
 return {rotate,dispose:()=>{disposed=true;observer.disconnect();canvas.remove();if(source.dataset.cakeWebglOwner===owner){source.style.visibility="";delete source.dataset.cakeWebglOwner;}model.traverse(object=>{if(object instanceof THREE.Mesh){object.geometry.dispose();for(const material of Array.isArray(object.material)?object.material:[object.material])material.dispose();}});textures.forEach(texture=>texture.dispose());renderer.dispose();renderer.forceContextLoss();}};
}

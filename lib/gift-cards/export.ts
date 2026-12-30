import {giftCardLogo} from "./logo";
import QRCode from "qrcode";
import JSZip from "jszip";
import {jsPDF} from "jspdf";
import type {GiftCard} from "./types";
export interface PrintSettings{width:number;height:number;bleed:number;safe:number;cut:boolean}
export const defaultPrint:PrintSettings={width:90,height:50,bleed:3,safe:4,cut:true};
const esc=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]!));
export function cardUrl(token:string){return `${(process.env.NEXT_PUBLIC_SITE_URL||"https://chupaboo.com").replace(/\/$/,"")}/gift-card/${token}`;}
export async function qrSvg(card:GiftCard){return QRCode.toString(cardUrl(card.public_token),{type:"svg",errorCorrectionLevel:"M",margin:4});}
export async function qrPng(card:GiftCard){return QRCode.toDataURL(cardUrl(card.public_token),{width:900,errorCorrectionLevel:"M",margin:4});}
export function download(data:Blob|string,name:string){const url=typeof data==="string"?data:URL.createObjectURL(data);const a=document.createElement("a");a.href=url;a.download=name;a.click();if(typeof data!=="string")setTimeout(()=>URL.revokeObjectURL(url),1000);}
export function csv(cards:GiftCard[],pins=false){const cell=(v:unknown)=>'"'+String(v??"").replace(/^[=+@-]/,"'$&").replace(/"/g,'""')+'"';return '\uFEFF'+[['card_number','qr_url','status','balance',...(pins?['PIN']:[])],...cards.map(c=>[c.card_number,cardUrl(c.public_token),c.status,c.balance,...(pins?[c.pin||'']:[])])].map(row=>row.map(cell).join(',')).join('\r\n');}
export async function zipCards(cards:GiftCard[]){const zip=new JSZip();for(const c of cards){zip.file(`${c.card_number}.svg`,await qrSvg(c));zip.file(`${c.card_number}.png`,(await qrPng(c)).split(',')[1],{base64:true});}return zip.generateAsync({type:'blob'});}
const bone="M12 25C3 11 12 1 23 4L34 10Q50 4 66 10L77 4C88 1 97 11 88 25C97 39 88 49 77 46L66 40Q50 46 34 40L23 46C12 49 3 39 12 25Z";
export async function printSvg(card:GiftCard,back:boolean,s:PrintSettings,frontArtwork?:string){
 if(![s.width,s.height,s.bleed,s.safe].every(Number.isFinite)||s.width<60||s.width>150||s.height<35||s.height>100||s.bleed<0||s.bleed>10||s.safe<2||s.safe>8)throw Error('Invalid print dimensions');
 const qr=back?await qrPng(card):'';
 const artwork=back?'':frontArtwork||await loadFrontArtwork();const b=s.bleed,w=s.width,h=s.height;
 const paw=(x:number,y:number,color:string,scale=1)=>`<g transform="translate(${x} ${y}) scale(${scale}) rotate(-15)" fill="${color}"><path d="M-2 1Q0-2 2 1L4 4Q5 7 1 7H-1Q-5 7-4 4Z"/><ellipse cx="-4" cy="0" rx="1.25" ry="1.7"/><ellipse cx="-1.5" cy="-2" rx="1.25" ry="1.7"/><ellipse cx="1.5" cy="-2" rx="1.25" ry="1.7"/><ellipse cx="4" cy="0" rx="1.25" ry="1.7"/></g>`;
 const logo=`<image href="${giftCardLogo}" x="45" y="9" width="32" height="10"/>`;
 const frontLogo=`<g clip-path="url(#card-outline)">
  <linearGradient id="logo-background" x2="0" y2="1"><stop stop-color="#6d038b"/><stop offset="1" stop-color="#680384"/></linearGradient>
  <path d="M29 7H71V16L64 19L50 18L36 19L29 16Z" fill="url(#logo-background)"/>
  <image href="${giftCardLogo}" x="32" y="8.2" width="36" height="11"/>
 </g>`;
 // Keep the reference's header, cream code bar and white paw accents;
 // the unique QR and PIN remain printable, rather than being baked into artwork.
 const face=back?`
  ${logo}
  <g transform="translate(22 10) scale(.23 .18)"><path d="${bone}" fill="#ffe342"/></g>
  <text x="33.5" y="15.7" font-size="3.1" fill="#70158c" font-weight="900">Gift Card</text>
  <rect x="23" y="20" width="20" height="20" rx="1.5" fill="white"/>
  <image href="${qr}" x="23" y="20" width="20" height="20"/>
  <text x="48" y="22" text-anchor="start" font-size="2.1" fill="#fff6e6" font-weight="bold">CARD CODE</text>
  <rect x="47" y="23.5" width="28" height="5.7" rx="2.85" fill="#fff6e6"/>
  <text x="61" y="27.3" font-size="2.8" font-weight="bold" fill="#70158c">${esc(card.card_number)}</text>
  <text x="61" y="32.8" font-size="2" fill="#fff6e6">Use for any Chupaboo products</text>
  <text x="61" y="35.5" font-size="2" fill="#fff6e6">on our website.</text>
  <text x="61" y="39.2" font-size="2.4" fill="#fff6e6">PIN: ${esc(card.pin||'________')}</text>
  ${paw(17,29,'#fff6e6',.55)}${paw(82,23,'#fff6e6',.55)}
 `:'';
 return `<svg xmlns="http://www.w3.org/2000/svg" width="${w+2*b}mm" height="${h+2*b}mm" viewBox="${-b} ${-b} ${w+2*b} ${h+2*b}"><defs><clipPath id="card-outline"><path d="${bone}"/></clipPath><linearGradient id="purple" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#8c24a5"/><stop offset=".55" stop-color="#74158e"/><stop offset="1" stop-color="#571079"/></linearGradient></defs><rect x="${-b}" y="${-b}" width="${w+2*b}" height="${h+2*b}" fill="#fff"/><g transform="scale(${w/100} ${h/50})"><path d="${bone}" fill="#74158e" stroke="#74158e" stroke-width="${2*b*100/w}"/><path d="${bone}" fill="url(#purple)"/><g font-family="Arial,sans-serif" text-anchor="middle" transform="translate(50 25) scale(${Math.min(1,(w-2*s.safe)/w)/.92} ${Math.min(1,(h-2*s.safe)/h)/.84}) translate(-50 -25)">${back?face:""}</g>${!back?`<image href="${artwork}" x="0" y="4" width="100" height="42" preserveAspectRatio="none" clip-path="url(#card-outline)"/>${frontArtwork?"":frontLogo}`:""}${s.cut?`<path d="${bone}" fill="none" stroke="#ff00ff" stroke-width=".15"/>`:''}</g></svg>`;
}
let frontArtworkPromise:Promise<string>|undefined;
function loadFrontArtwork(){
 return frontArtworkPromise??=(async()=>{
  const response=await fetch('/gift-cards/purple-puppy-print.png');
  if(!response.ok)throw Error('Unable to load gift card artwork');
  const bytes=new Uint8Array(await response.arrayBuffer());
  let binary='';for(const byte of bytes)binary+=String.fromCharCode(byte);
  return 'data:image/png;base64,'+btoa(binary);
 })().catch(error=>{frontArtworkPromise=undefined;throw error;});
}
export async function svgPng(svg:string){const image=new Image();const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));try{await new Promise<void>((resolve,reject)=>{image.onload=()=>resolve();image.onerror=reject;image.src=url;});const canvas=document.createElement('canvas');canvas.width=1400;canvas.height=Math.round(1400*image.height/image.width);canvas.getContext('2d')!.drawImage(image,0,0,canvas.width,canvas.height);return canvas.toDataURL('image/png');}finally{URL.revokeObjectURL(url);}}
// One front/back pair per page, at physical size, avoids duplex alignment assumptions.
export async function printPdf(cards:GiftCard[],settings:PrintSettings,render=svgPng){const doc=new jsPDF({unit:'mm',format:'a4'});for(let i=0;i<cards.length;i++){if(i)doc.addPage();const w=settings.width+2*settings.bleed,h=settings.height+2*settings.bleed,x=(210-w)/2;doc.setFontSize(10);doc.text(cards[i].card_number,x,16);for(const [side,y] of [[false,24],[true,24+h+14]] as const){doc.addImage(await render(await printSvg(cards[i],side,{...settings,cut:false})),'PNG',x,y,w,h);if(settings.cut)cutContour(doc,x+settings.bleed,y+settings.bleed,settings.width,settings.height);}doc.setFontSize(8);doc.text(`Trim ${settings.width} x ${settings.height} mm | bleed ${settings.bleed} mm | safe ${settings.safe} mm`,x,24+h*2+22);}return doc.output('blob');}

// The magenta cutting contour remains a vector path in the PDF (not pixels).
function cutContour(doc:jsPDF,x:number,y:number,w:number,h:number){
 const tokens=bone.match(/[A-Z]|-?\d+(?:\.\d+)?/g)!;let i=0,cx=0,cy=0;const ops:{op:string;c:number[]}[]=[];
 const point=(a:number,b:number)=>[x+a*w/100,y+b*h/50];
 while(i<tokens.length){const cmd=tokens[i++];if(cmd==='Z'){ops.push({op:'h',c:[]});continue;}
  const n=cmd==='C'?6:cmd==='Q'?4:2,values=tokens.slice(i,i+n).map(Number);i+=n;
  if(cmd==='Q'){const [qx,qy,ex,ey]=values;ops.push({op:'c',c:[...point(cx+2*(qx-cx)/3,cy+2*(qy-cy)/3),...point(ex+2*(qx-ex)/3,ey+2*(qy-ey)/3),...point(ex,ey)]});cx=ex;cy=ey;}
  else{ops.push({op:cmd==='M'?'m':cmd==='L'?'l':'c',c:values.flatMap((_,index)=>index%2?[]:point(values[index],values[index+1]))});cx=values[n-2];cy=values[n-1];}
 }
 doc.setDrawColor(255,0,255);doc.setLineWidth(.05);doc.path(ops).stroke();
}

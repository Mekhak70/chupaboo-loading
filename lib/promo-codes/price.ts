export type Promo = {code:string;percent:number;scope:'all'|'party'};
export function applyPromo(items:{id:unknown;price:number;quantity:number;[key:string]:unknown}[], rows:Record<string,unknown>[],promo:Promo){
 let discount=0;
 const result=items.map(item=>{
  const eligible=rows.some(row=>row.id===item.id&&(promo.scope==='all'||row.section==='party'));
  const price=eligible?Math.round(item.price*(100-promo.percent))/100:item.price;
  discount+=Math.round((item.price-price)*100)*item.quantity;
  return {...item,price};
 });
 return {items:result,total:Math.round(result.reduce((n,item)=>n+item.price*item.quantity,0)*100)/100,discount:discount/100};
}

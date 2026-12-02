import { calculateOrderCakeCost,type CakeCostSettings,type CostSize } from "@/lib/cake-cost";
import { cakePreparationCost,money,type SaleItem } from "@/lib/finance";
export function AdminSaleCakeCost({item,settings,size}:{item:SaleItem;settings:CakeCostSettings|null;size:CostSize|null}) {
  if(item.section==="party")return null;
  const preparation=cakePreparationCost(item,size);
  const prep=item.preparation;
  const options=prep?{...item.options,cakeSize:prep.size||item.options?.cakeSize,designType:prep.photo?"CUSTOM_PHOTO":"STANDARD",productKind:prep.size==="DONUT"?"DONUT_BOX":item.options?.productKind==="DONUT_BOX"&&prep.size?"CAKE":item.options?.productKind,...(prep.size==="DONUT"?{donuts:undefined,boxSize:prep.donutCount}:{})}:item.options;
  const cost=settings&&item.options?.productKind!=="LAYERED_CAKE"?calculateOrderCakeCost(settings,options,size,item.quantity):null;
  return <div className="mt-3 space-y-2 text-xs leading-5">
    <p className="font-semibold text-[#69429a]">Պատրաստման ծախս՝ {preparation===null?"Չափը կամ դոնաթի քանակը նշված չէ":money(preparation)}</p>
    {cost&&<div className={`rounded-xl p-3 ${cost.complete?"bg-purple-50 text-[#69429a]":"bg-amber-50 text-amber-800"}`}>
      <p className="font-semibold">{cost.complete?"Հաշվարկային ինքնարժեք":"Հայտնի ծախսեր"}՝ {money(cost.unitCost)} / հատ{item.quantity>1?` · ${item.quantity} հատ՝ ${money(cost.total)}`:""}</p>
      <p className="mt-1 opacity-70">Ինքնարժեքը ներառում է պատրաստումը՝ ըստ գործող կարգավորումների։</p>
      {!cost.complete&&<details className="mt-1"><summary className="cursor-pointer">Հաշվարկը լրացնելու համար</summary><ul className="mt-1 list-inside list-disc">{cost.missing.map(name=><li key={name}>{name}</li>)}</ul></details>}
    </div>}
  </div>;
}

const fs=require('fs'),ts=require('typescript'),assert=require('node:assert/strict');
const React=require('react');const {renderToStaticMarkup}=require('react-dom/server');
function compile(path,deps={}){const m={exports:{}};const js=ts.transpileModule(fs.readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;new Function('require','module','exports',js)(id=>deps[id]??require(id),m,m.exports);return m.exports;}
const finance=compile('lib/finance.ts');
const archived={product_id:'same-id',section:'party',name:'Archived unique product',quantity:2,unit_price:3000,unit_cost:1000,image:'party.png',ingredient:null,options:{color:'purple'},deleted_at:'2026-12-02T10:00:00Z'};
const active={product_id:'same-id',section:'cake',name:'Active unique cake',quantity:1,unit_price:12000,unit_cost:null,image:'cake.png',ingredient:null,options:{petName:'Luna',cakeSize:'MINI'}};
const order={id:'00000000-0000-0000-0000-000000000001',status:'sold',created_at:'2026-12-02T00:00:00Z',sold_at:'2026-12-02T00:00:00Z',updated_at:'2026-12-02T10:00:00Z',phone:'test',business_date:'2026-12-02',delivery_info:{deliveryDate:'2026-12-02'},items:[archived,active],delivery_fee:1000,product_total:12000,cake_total:12000,party_total:0,available_total:0};
const summary=finance.summarize([order],[]);
assert.equal(summary.revenue,12000);assert.equal(summary.partyCost,0);assert.equal(summary.missingCost,0);assert.equal(summary.delivery,1000);assert.equal(summary.preparation,500);assert.equal(summary.result,11500);
const restored={...archived};delete restored.deleted_at;
const restoredSummary=finance.summarize([{...order,items:[restored,active]}],[]);
assert.equal(restoredSummary.revenue,18000);assert.equal(restoredSummary.partyCost,2000);
for(const [size,price] of [['MINI',500],['MIDI',1000],['STANDARD',2000]]){
 assert.equal(finance.cakePreparationCost({...active,options:{cakeSize:size},quantity:2}),price*2);
 assert.equal(finance.cakePreparationCost({...active,options:{cakeSize:size,designType:'CUSTOM_PHOTO'}}),5000);
}
assert.equal(finance.cakePreparationCost({...active,options:{productKind:'DONUT_BOX',boxSize:6},quantity:2}),6000);
assert.equal(finance.cakePreparationCost({...active,options:{productKind:'DONUT_BOX',donuts:[{},{}]}}),1000);
assert.equal(finance.cakePreparationCost({...active,options:{productKind:'DONUT_BOX'}}),null);
assert.equal(finance.cakePreparationCost({...active,options:{designType:'CUSTOM_PHOTO'},preparation:{size:'MINI',photo:false,donutCount:null}}),500);
assert.equal(finance.summarize([{...order,delivery_fee:0,delivery_trash:{amount:1000}}],[]).delivery,0);
assert.equal(finance.summarize([{...order,items:[{...active,deleted_at:'2026-12-02'}]}],[]).preparation,0);
const noop=()=>null;
function salesHtml(view,saleOrder=order){let arrays=0;const hooks={...React,useEffect(){},useCallback:fn=>fn,useRef:value=>({current:value}),useState(initial){let value=typeof initial==='function'?initial():initial;if(value==='sales')value=view;else if(value===true)value=false;else if(Array.isArray(value)){arrays++;value=arrays===1?[{order,item:archived,index:0}]:arrays===2?[{...order,delivery_fee:0,delivery_trash:{amount:1000,deleted_at:'2026-12-02T10:00:00Z',deleted_by:'test'}}]:arrays===3?[saleOrder]:[];}return [value,()=>{}];}};
const module=compile('components/admin-sales.tsx',{react:hooks,'@/lib/supabase':{supabase:{}},'@/lib/finance':finance,'@/lib/cake-cost':{},'@/components/admin-sale-cake-cost':{AdminSaleCakeCost:noop},'@/components/admin-sale-image':{AdminSaleImage:noop},'@/components/admin-order-edit':{AdminOrderEdit:noop},'@/components/admin-manual-sale':{AdminManualSale:noop},'@/components/finance-period':{FinancePeriod:noop}});
return renderToStaticMarkup(module.AdminSales());}
const sales=salesHtml('sales');assert(sales.includes(active.name));assert(!sales.includes(archived.name));assert(sales.includes('Տեղափոխել աղբաման'));assert(sales.includes('Խմբագրել'));
const availableHtml=salesHtml('sales',{...order,items:[{...active,name:'Available editable product',section:'available'}]});
const availableStart=availableHtml.indexOf('Վաճառված առկա տեսականի');
const availableSection=availableHtml.slice(availableStart,availableHtml.indexOf('</details>',availableStart));
assert(availableSection.includes('Available editable product'));assert(availableSection.includes('Խմբագրել'));assert(availableSection.includes('Տեղափոխել աղբաման'));
assert.equal((sales.match(/<details open=/g)||[]).length,0);
const trash=salesHtml('trash');assert(trash.includes(archived.name));assert(!trash.includes(active.name));assert(trash.includes('Վերականգնել'));assert(!trash.includes('Տեղափոխել աղբաման'));assert(!trash.includes('Խմբագրել'));
async function checkEditor(){let cursor=0,written,saved=false;const slots=[];const hooks={...React,useEffect(){},useRef:initial=>({current:initial}),useState(initial){const i=cursor++;if(!(i in slots))slots[i]=typeof initial==='function'?initial():initial;return [slots[i],value=>{slots[i]=typeof value==='function'?value(slots[i]):value;}];}};
const mod=compile('components/admin-order-edit.tsx',{react:hooks,'@/lib/supabase':{supabase:{rpc:async(name,args)=>{assert.equal(name,'edit_finance_order');written=args;return {};}}},'@/lib/finance':finance});
const render=()=>{cursor=0;return mod.AdminOrderEdit({order,onSaved:()=>{saved=true;},onCancel:noop,onBusyChange:noop,initialItemIndex:1});};
const all=node=>Array.isArray(node)?node.flatMap(all):node&&node.props?[node,...all(node.props.children)]:[];
let tree=render();const fields=all(tree).filter(node=>node.type==='input');assert(!fields.some(node=>node.props.value===archived.name));
fields.find(node=>node.props.value===active.name).props.onChange({target:{value:'Edited active cake'}});tree=render();await tree.props.onSubmit({preventDefault(){}});
assert(saved);assert.equal(written.p_expected_updated_at,order.updated_at);assert.equal(written.p_payload.items.length,2);assert.equal(written.p_payload.items[0].name,archived.name);assert.equal(written.p_payload.items[1].name,'Edited active cake');
console.log('Finance trash tests passed: active totals, restore totals, separate trash view, row controls and editor preserves archived line positions.');}
checkEditor().catch(error=>{console.error(error);process.exitCode=1;});

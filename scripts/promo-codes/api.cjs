/* eslint-disable @typescript-eslint/no-require-imports -- Standalone API test runner. */
const fs=require('node:fs'),path=require('node:path'),ts=require('typescript'),assert=require('node:assert/strict');
const cache={};function load(file){file=path.resolve(file);if(cache[file])return cache[file];const m={exports:{}};new Function('require','module','exports',ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true}}).outputText)(id=>id==='server-only'?{}:id.startsWith('@/')?load(id.slice(2)+'.ts'):id.startsWith('.')?load(path.resolve(path.dirname(file),id)+'.ts'):require(id),m,m.exports);return cache[file]=m.exports;}
process.env.NEXT_PUBLIC_SUPABASE_URL='https://database.test';process.env.SUPABASE_SERVICE_ROLE_KEY='test-key';
const {NextRequest}=require('next/server');
let promo={code:'TEST10',percent:10,scope:'party',active:true,used_at:null,order_id:null},actor='5d86c4c6-a328-47ae-8f8e-4fa97339de14',rpcArgs;
const product='11111111-1111-4111-8111-111111111111',order='22222222-2222-4222-8222-222222222222';
global.fetch=async(url,init={})=>{url=String(url);let value=[];if(url.includes('/auth/v1/user'))value={id:actor};else if(url.includes('/rpc/promo_submit_order')){rpcArgs=JSON.parse(init.body);value={id:rpcArgs.p_id};}else if(url.includes('/promo_codes?'))value=[promo];else if(url.includes('/catalog_products?'))value=[{id:product,section:'party',is_active:true,name:'Hat',price:5000}];return new Response(JSON.stringify(value));};
const req=(data,auth=false,origin='http://localhost:3000')=>new NextRequest('http://localhost:3000/api/promo-codes/checkout',{method:'POST',headers:{origin,'Content-Type':'application/json',...(auth?{Authorization:'Bearer test'}:{})},body:JSON.stringify(data)});
(async()=>{
 const checkout=load('app/api/promo-codes/checkout/route.ts'),admin=load('app/api/promo-codes/admin/route.ts');
 const data={code:'test10',items:[{id:product,price:1,name:'fake',quantity:2}],percent:100};
 assert.equal((await admin.POST(req(data))).status,401);
 actor='someone-else';assert.equal((await admin.POST(req(data,true))).status,403);
 assert.equal((await checkout.POST(req(data,false,'https://other.test'))).status,403);
 const quote=await (await checkout.POST(req(data))).json();assert.equal(quote.total,9000);assert.equal(quote.discount,1000);assert.equal(quote.percent,10);
 const {websiteOrderPayload}=load('lib/website-order.ts');
 const actual=websiteOrderPayload(data.items,{phoneNumber:'12345678',deliveryOption:'pickup',deliveryAddress:'',deliveryDate:'2026-12-26',deliveryTime:'12:00',paymentMethod:'cash',deliveryFee:500},0);
 const payload={...data,...actual,id:order,expectedTotal:9000};
 assert.equal((await checkout.POST(req({...payload,expectedTotal:1}))).status,400);
 const saved=await (await checkout.POST(req(payload))).json();assert.equal(saved.id,order);assert.equal(rpcArgs.p_payload.items[0].price,4500);assert.equal(rpcArgs.p_payload.deliveryFee,0);assert.equal(rpcArgs.p_payload.delivery.promo_code.discount,1000);
 const delivered={...payload,delivery:{...payload.delivery,deliveryOption:'delivery'},deliveryFee:500};assert.equal((await checkout.POST(req(delivered))).status,200);assert.equal(rpcArgs.p_payload.deliveryFee,500);
 promo={...promo,used_at:'2026-12-25',order_id:order};assert.equal((await checkout.POST(req(data))).status,400);assert.equal((await checkout.POST(req(payload))).status,200);
 promo={...promo,reusable:true,expires_at:new Date(Date.now()+86400000).toISOString()};assert.equal((await checkout.POST(req({...data,code:'ՄՈԾԻ'}))).status,200);
 promo={...promo,expires_at:'2020-01-01'};assert.equal((await checkout.POST(req(data))).status,400);
 promo={...promo,reusable:false,expires_at:null,used_at:null,order_id:null};
 const mixed=await(await checkout.POST(req({...data,items:[...data.items,{id:'gift-card-5000',price:1,quantity:1,options:{productKind:'GIFT_CARD',amount:5000,recipient:'',giftMessage:''}}]}))).json();assert.equal(mixed.total,14000);assert.equal(mixed.discount,1000);
 const box={id:'holiday-box-BEEF',price:1,quantity:2,options:{holidayBox:true,selectedAnimal:'BEEF'}};
 assert.equal((await checkout.POST(req({...data,items:[box]}))).status,400);
 promo={...promo,scope:'all'};
 const boxes={code:'ՄՈԾԻ',items:[box]};
 const preview=await (await checkout.POST(req(boxes))).json();
 assert.equal(preview.total,14400);assert.equal(preview.discount,1600);
 for(const deliveryDate of ['2026-12-30','2026-12-31']){
   const res=await checkout.POST(req({...payload,...boxes,expectedTotal:14400,delivery:{...payload.delivery,deliveryDate}}));
   assert.equal(res.status,200);
 }
 assert.equal(rpcArgs.p_payload.items[0].price,7200);
 assert.equal((await checkout.POST(req({...boxes,items:[{...box,id:'holiday-box-LAMB'}]}))).status,400);
 const combined=await (await checkout.POST(req({...boxes,items:[box,...data.items,box]}))).json();
 assert.deepEqual(combined.items.map(item=>item.price),[7200,4500,7200]);
 assert.equal(combined.total,37800);
 const large={...box,id:'holiday-box-large-CHICKEN',quantity:1,options:{holidayBox:true,holidaySize:'large',selectedAnimal:'CHICKEN'}};
 const sizes=await (await checkout.POST(req({...boxes,items:[box,large]}))).json();
 assert.deepEqual(sizes.items.map(item=>item.price),[7200,11700]);
 assert.equal((await checkout.POST(req({...boxes,items:[{...large,id:'holiday-box-CHICKEN'}]}))).status,400);
 const cookies={...box,id:'holiday-box-cookies-BEEF',options:{...box.options,holidayVariant:'cookies',holidaySize:'small'}};
 const variants=await (await checkout.POST(req({...boxes,items:[box,cookies,large]}))).json();
 assert.deepEqual(variants.items.map(item=>item.price),[7200,7200,11700]);
 assert.equal(variants.items[1].options.holidayVariant,'cookies');
 assert.equal((await checkout.POST(req({...boxes,items:[{...cookies,id:box.id}]}))).status,400);
 console.log('PASS holiday box quote and submission');
 console.log('PASS API auth, origin, server repricing, forged percent/price rejection, stale total, pickup fee, used code, idempotent retry, gift-card exclusion');
})().catch(e=>{console.error(e);process.exitCode=1;});

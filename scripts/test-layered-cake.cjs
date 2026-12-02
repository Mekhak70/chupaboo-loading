const fs=require('node:fs');
const assert=require('node:assert/strict');
const ts=require('typescript');
function load(file,requireDependency=require){
  const module={exports:{}};
  const compiled=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
  new Function('require','module','exports',compiled)(requireDependency,module,module.exports);
  return module.exports;
}
const ingredients=load('lib/ingredient-pricing.ts');
const layer=load('lib/layered-cake.ts',id=>id==='@/lib/ingredient-pricing'?ingredients:require(id));
const records={...layer.emptyLayeredCake(),layers:[{id:'plain',name:'Plain',price:0,image_path:'catalog/plain.png'},{id:'premium',name:'Premium',price:300,image_path:'catalog/premium.png'}],toppings:[{id:'standard',name:'Standard',price:0,image_path:'catalog/standard.png'},{id:'photo',name:'Photo',price:5000,image_path:'catalog/photo.png'}]};
layer.validateLayeredRecords(records);
const config=layer.normalizeLayeredCake(records,path=>'https://example.test/'+path);
for(const [count,price] of [[1,6500],[2,11000],[3,15000],[4,19000],[5,23000],[20,83000]]){
  assert.equal(layer.layeredCakePrice(config,Array.from({length:count},()=>layer.defaultLayerSelection('plain')),'standard'),price);
}
assert.equal(layer.layeredStartingPrice(config),6500);
assert.equal(layer.layeredCakePrice(config,[layer.defaultLayerSelection('plain')],'photo'),11500);
const customized={...config,ingredientExtras:{BEEF:1500,APPLE:200}};
const selections=[layer.defaultLayerSelection('plain'),{...layer.defaultLayerSelection('premium'),selectedAnimal:'BEEF'},{...layer.defaultLayerSelection('plain'),cakeType:'FRUIT',selectedVegetables:['APPLE'],creamType:''}];
assert.equal(layer.layeredCakePrice(customized,selections,'standard'),17000);
const snapshot=layer.layeredSnapshot(customized,selections,'photo');
assert.equal(snapshot.price,22000);assert.equal(snapshot.options.layers[1].selectedAnimal,'BEEF');assert.equal(snapshot.options.layers[2].cakeType,'FRUIT');assert.equal(snapshot.options.topping.id,'photo');
selections[0].selectedVegetables.push('BROCCOLI');assert(!snapshot.options.layers[0].selectedVegetables.includes('BROCCOLI'));
assert.throws(()=>layer.layeredCakePrice(config,[],'standard'));
assert.throws(()=>layer.layeredCakePrice(config,[layer.defaultLayerSelection('deleted')],'standard'));
assert.throws(()=>layer.layeredCakePrice(config,[layer.defaultLayerSelection('plain')],'deleted'));
assert.throws(()=>layer.layeredCakePrice(config,[{...layer.defaultLayerSelection('plain'),cakeType:'FRUIT',selectedVegetables:['POTATO']}],'standard'));
assert.throws(()=>layer.layeredCakePrice(config,[{...layer.defaultLayerSelection('plain'),selectedVegetables:['POTATO','POTATO']}],'standard'));
assert.throws(()=>layer.layeredCakePrice({...config,maxLayers:1},[layer.defaultLayerSelection('plain'),layer.defaultLayerSelection('plain')],'standard'));
for(const invalid of [{...records,minLayers:0},{...records,pricing:{...records.pricing,one:-1}},{...records,ingredientExtras:{UNKNOWN:10}},{...records,layers:[{...records.layers[0],price:null}]},{...records,toppings:[]}])assert.throws(()=>layer.validateLayeredRecords(invalid));
const cake=load('lib/cake-config.ts',id=>id==='@/lib/layered-cake'?layer:id==='@/lib/ingredient-pricing'?ingredients:require(id));
const normalized=cake.normalizeCake({id:'test',name:'Layered',price:0,product_kind:'LAYERED_CAKE',layer_config:records,design_types:['STANDARD'],cake_size:'STANDARD'},p=>p);
assert.equal(normalized.productKind,'LAYERED_CAKE');assert.equal(cake.calculateCatalogCakeStartingPrice(normalized),6500);
assert.throws(()=>cake.calculateCatalogCakePrice(normalized,{}));
const mobileCake=load('lib/mobile-cake-config.ts',id=>(id==='@/lib/ingredient-pricing'||id==='./ingredient-pricing')?ingredients:require(id));
const mobile=load('lib/mobile-commerce.ts',id=>id==='@/lib/layered-cake'?layer:id==='./mobile-cake-config'?mobileCake:require(id));
const mobileSnapshot=mobile.validateOptions({product_kind:'LAYERED_CAKE',layer_config:records},layer.layeredSnapshot(config,[layer.defaultLayerSelection('plain')],'photo').options);
assert.equal(mobileSnapshot.price,11500);assert.equal(mobileSnapshot.options.layers[0].selectedAnimal,'CHICKEN');
assert.throws(()=>mobile.validateOptions({product_kind:'LAYERED_CAKE',layer_config:records},{layers:[],toppingId:'standard'}));
const standard=cake.normalizeCake({id:'standard',name:'Cake',price:12000,cake_size:'STANDARD',has_cream:true,design_types:['STANDARD']},p=>p);
assert.equal(cake.calculateCatalogCakePrice(standard,{...layer.defaultLayerSelection('plain'),designType:'STANDARD'}),12000);
const donut=cake.normalizeCake({id:'donuts',name:'Donuts',price:3500,product_kind:'DONUT_BOX',design_types:['STANDARD']},p=>p);
assert.equal(cake.calculateCatalogDonutBoxPrice(donut,Array.from({length:2},()=>({...layer.defaultLayerSelection('plain'),designType:''})),''),7000);
console.log('Layered cake tests passed: count tiers, unlimited count, appearance/recipe/design extras, independent recipes, immutable snapshots, validation and catalog pricing.');

// Full ingredient pricing replaces both count tiers and legacy extras, per layer.
const fullPrices=Object.fromEntries(ingredients.INGREDIENT_KEYS.map(key=>[key,100]));fullPrices.CHICKEN=2000;fullPrices.BEEF=3000;
const byIngredients=layer.normalizeLayeredCake(records,p=>p,fullPrices);
const chicken=layer.defaultLayerSelection('plain'),beef={...chicken,selectedAnimal:'BEEF'};
assert.equal(layer.layerExtras(byIngredients,chicken),2300);
assert.equal(layer.layerExtras(byIngredients,beef),3300);
assert.equal(layer.layeredCakePrice(byIngredients,[chicken,beef],'standard'),5600);
assert.equal(layer.layeredCakePrice(byIngredients,[chicken,beef],'photo'),10600);
assert.equal(layer.layeredSnapshot(byIngredients,[beef],'standard').options.layerBasePrice,0);
assert.equal(mobile.validateOptions({product_kind:'LAYERED_CAKE',layer_config:records,ingredient_prices:fullPrices},layer.layeredSnapshot(byIngredients,[chicken,beef],'photo').options).price,10600);
console.log('Per-layer full ingredient pricing and server parity passed.');

// Independent design choices and cream filling are priced once in the shared model.
const designed={...byIngredients,designPrices:{topCream:700,fullCream:500,paws:300,bones:250,dogPortrait:1500,nameText:500}};
const bare={coating:'NONE',paws:false,dogPortrait:false};
assert.equal(layer.layeredCakePrice(designed,[chicken,beef],'',bare),5600);
assert.equal(layer.layeredCakePrice(designed,[chicken,beef],'',{...bare,coating:'TOP'}),6300);
assert.equal(layer.layeredCakePrice(designed,[chicken,beef],'',{...bare,coating:'FULL',paws:true,dogPortrait:true}),8400);
assert.equal(layer.layeredCakePrice(designed,[{...chicken,creamType:''},beef],'',bare),5500);
const decorated=layer.layeredSnapshot(designed,[chicken,beef],'',{...bare,coating:'FULL',paws:true,customRequest:'My own design'});
assert.equal(decorated.options.decorationPrice,1300);assert(decorated.options.customDesignNeedsQuote);
assert.throws(()=>layer.layeredCakePrice(designed,[chicken],'',{...bare,coating:'INVALID'}));
assert.throws(()=>layer.layeredCakePrice(designed,[chicken],'',{...bare,customRequest:'x'.repeat(2001)}));
assert.equal(mobile.validateOptions({product_kind:'LAYERED_CAKE',layer_config:{...records,designPrices:designed.designPrices},ingredient_prices:fullPrices},decorated.options).price,6900);
console.log('Constructor pricing passed: top/full coating, decoration combinations, filling, custom quote and server recalculation.');

assert.deepEqual(layer.toggleLayerIngredient(['POTATO','CARROT'],'BROCCOLI'),['CARROT','BROCCOLI']);
assert.deepEqual(layer.toggleLayerIngredient(['CARROT','BROCCOLI'],'BROCCOLI'),['CARROT']);
assert.deepEqual(layer.toggleLayerIngredient(['CARROT'],'CARROT'),['CARROT']);
assert.equal(layer.layeredCakePrice(designed,[chicken,beef],'',{...bare,nameText:true,petName:'Luna'}),6100);
assert.equal(layer.layeredCakePrice(designed,[chicken,beef],'',{...bare,nameText:true,dogPortrait:true,petName:'Luna'}),7100);
const shared=layer.layeredSnapshot(designed,[chicken,beef,chicken],'',{...bare,creamType:'PLANTBASED',fillBetween:true});
assert.deepEqual(shared.options.layers.map(part=>part.creamType),['PLANTBASED','PLANTBASED','']);
console.log('Shared cream, vegetable replacement, name-only and portrait/name pricing passed.');

assert.throws(()=>layer.layeredCakePrice(designed,[chicken],'',{...bare,nameText:true,petName:' '}));
assert.equal(layer.commonCreamSelections([chicken],{...bare,creamType:'DAIRY',fillBetween:true})[0].creamType,'');
const creamPremium={...designed,ingredientPrices:{...fullPrices,PLANTBASED:250}};
const sharedDairy=layer.layeredCakePrice(creamPremium,[chicken,beef,chicken],'',{...bare,creamType:'DAIRY',fillBetween:true});
const sharedPlant=layer.layeredCakePrice(creamPremium,[chicken,beef,chicken],'',{...bare,creamType:'PLANTBASED',fillBetween:true});
assert.equal(sharedPlant-sharedDairy,300);

assert.equal(layer.layeredCakePrice(designed,[chicken],'',{...bare,bones:true}),2550);
assert.equal(layer.layeredSnapshot(designed,[chicken],'',{...bare,nameText:true,petName:'Luna'}).options.decoration.sideBones,false);
assert.equal(layer.layeredSnapshot(designed,[chicken],'',{...bare,nameText:true,petName:'Luna'}).options.decoration.topBones,true);

// Exercise the builder's real event handlers without a browser session.
async function checkBuilder(){
  const slots=[];let cursor=0;const cart=[];
  const React=require('react');
  const hooks={...React,useEffect(){},useState(initial){const i=cursor++;if(!(i in slots))slots[i]=typeof initial==='function'?initial():initial;return [slots[i],value=>{slots[i]=typeof value==='function'?value(slots[i]):value;}];},useRef(initial){const i=cursor++;if(!(i in slots))slots[i]={current:initial};return slots[i];}};
  let fixture={...normalized,layeredCake:{...customized,ingredientPrices:fullPrices,designPrices:{topCream:700,fullCream:500,paws:300,bones:250,dogPortrait:1500,nameText:500}}};
  const noop=()=>null;
  const dependencies={react:hooks,'@/components/language-provider':{useLanguage:()=>({t:key=>key})},'@/components/cart-context':{useCart:()=>({addToCart:item=>cart.push(item),orderInfo:{}})},'@/components/use-layered-text':{useLayeredText:()=>((key,values={})=>key+(values.n===undefined?'':' '+values.n))},'@/components/CartDrawer':{CartDrawer:noop},'@/components/layered-cake-preview':{LayeredCakePreview:noop},'@/components/cake-builder-spotlight':{CakeBuilderSpotlight:noop},'@/lib/catalog-cakes':{getCatalogCake:async()=>fixture},'@/lib/ingredient-pricing':ingredients,'@/lib/layered-cake':layer};
  const m={exports:{}};
  const compiled=ts.transpileModule(fs.readFileSync('components/layered-cake-builder.tsx','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;
  new Function('require','module','exports',compiled)(id=>dependencies[id]??require(id),m,m.exports);
  let tree;const render=()=>{cursor=0;tree=m.exports.LayeredCakeBuilder({product:fixture,locale:'hy'});return tree;};
  const all=node=>Array.isArray(node)?node.flatMap(all):node&&typeof node==='object'&&node.props?[node,...all(node.props.children)]:[];
  const text=node=>Array.isArray(node)?node.map(text).join(''):node&&typeof node==='object'&&node.props?text(node.props.children):typeof node==='string'||typeof node==='number'?String(node):'';
  const button=predicate=>{const result=all(tree).find(node=>node.type==='button'&&predicate(node));assert(result,'Missing button');return result;};
  const selectPicture=name=>button(node=>all(node).some(child=>child.type==='img'&&child.props.alt===name)).props.onClick();
  render();assert.equal(slots[0].length,1);assert.equal(button(node=>text(node)==='addCart').props.disabled,false);
  assert(all(tree).some(node=>node.props.role==='status'&&text(node).includes('guideAdd')));
  all(tree).find(node=>node.props.onAdvance).props.onAdvance();render();
  assert(all(tree).some(node=>node.props.role==='status'&&text(node).includes('guideRecipe')));
  all(tree).find(node=>node.props.onAdvance).props.onAdvance();render();
  assert(all(tree).some(node=>node.props.role==='status'&&text(node).includes('guideCream')));
  all(tree).find(node=>node.props.onAdvance).props.onAdvance();render();
  assert(all(tree).some(node=>node.props.role==='status'&&text(node).includes('guideDesign')));
  all(tree).find(node=>node.props.onAdvance).props.onAdvance();render();
  assert(all(tree).some(node=>node.props.role==='status'&&text(node).includes('guideCart')));
  all(tree).find(node=>node.props.onAdvance).props.onAdvance();render();
  assert(!all(tree).some(node=>node.props.role==='status'));
  button(node=>node.props['aria-label']==='guideHelp').props.onClick();render();
  assert(all(tree).some(node=>node.props.role==='status'&&text(node).includes('guideRecipe')));
  button(node=>text(node)==='FRUIT').props.onClick();render();
  button(node=>text(node)==='add').props.onClick();render();
  button(node=>text(node).startsWith('beef')).props.onClick();render();
  assert.equal(slots[0][1].selectedAnimal,'BEEF');
  assert.equal(button(node=>text(node).startsWith('beef')).props['aria-pressed'],true);
  assert(all(tree).some(node=>node.type==='span'&&text(node).includes('beef ·')));
  const beefPrice=layer.layeredSnapshot(fixture.layeredCake,slots[0],'standard').price;
  button(node=>text(node).startsWith('chicken')).props.onClick();render();
  assert.notEqual(layer.layeredSnapshot(fixture.layeredCake,slots[0],'standard').price,beefPrice);
  button(node=>text(node).startsWith('beef')).props.onClick();render();
  button(node=>text(node)==='MEAT').props.onClick();render();
  assert.equal(slots[0][1].selectedAnimal,'BEEF');
  button(node=>text(node)==='add').props.onClick();render();
  button(node=>text(node)==='broccoli').props.onClick();render();
  assert.deepEqual(slots[0][2].selectedVegetables,['CARROT','BROCCOLI']);
  button(node=>text(node)==='potato').props.onClick();render();
  button(node=>text(node)==='carrot').props.onClick();render();
  assert.deepEqual(slots[0][2].selectedVegetables,['POTATO','CARROT']);
  assert.equal(slots[0][0].cakeType,'FRUIT');assert.equal(slots[0][1].selectedAnimal,'BEEF');assert.equal(slots[0][2].selectedAnimal,'CHICKEN');
  button(node=>node.props['aria-label']==='up').props.onClick();render();
  assert.equal(slots[0][0].selectedAnimal,'BEEF');assert.equal(slots[0][1].cakeType,'FRUIT');
  button(node=>text(node).includes('photoName')).props.onClick();render();
  all(tree).find(node=>node.type==='input'&&node.props['aria-label']==='petName').props.onChange({target:{value:'Luna'}});render();
  const quantity=all(tree).find(node=>node.type==='input'&&node.props.type==='number');quantity.props.onChange({target:{valueAsNumber:2}});render();
  const addButton=button(node=>text(node)==='addCart');assert(!addButton.props.disabled);await addButton.props.onClick();
  // The click handler starts add() asynchronously; getCatalogCake resolves in the next microtask.
  await Promise.resolve();await Promise.resolve();
  assert.equal(cart.length,1);assert.equal(cart[0].price,7100);assert.equal(cart[0].quantity,2);
  assert.equal(cart[0].options.layers[0].selectedAnimal,'BEEF');assert.equal(cart[0].options.layers[1].cakeType,'FRUIT');assert.equal(cart[0].options.decoration.petName,'Luna');assert(cart[0].options.decoration.dogPortrait);
  // Each design control updates the actual cart snapshot, and may be combined.
  button(node=>text(node)==='topCream').props.onClick();render();
  assert.equal(button(node=>text(node)==='topCream').props['aria-pressed'],true);
  button(node=>text(node)==='addCart').props.onClick();await Promise.resolve();await Promise.resolve();render();
  assert.equal(cart[1].options.decoration.coating,'TOP');assert.equal(cart[1].price,7800);
  assert(cart[1].options.decoration.topRuffles);
  button(node=>text(node)==='coated').props.onClick();render();
  button(node=>text(node).includes('paws')).props.onClick();render();
  button(node=>text(node)==='PLANTBASED').props.onClick();render();
  all(tree).find(node=>node.type==='input'&&node.props.type==='checkbox').props.onChange({target:{checked:true}});render();
  button(node=>text(node)==='addCart').props.onClick();await Promise.resolve();await Promise.resolve();render();
  assert.equal(cart[2].options.decoration.coating,'FULL');assert(cart[2].options.decoration.paws);assert(cart[2].options.decoration.dogPortrait);assert.equal(cart[2].price,9100);assert.deepEqual(cart[2].options.layers.map(part=>part.creamType),['PLANTBASED','PLANTBASED','']);
  button(node=>text(node).includes('sideBones')).props.onClick();render();
  assert.equal(button(node=>text(node).includes('paws')).props['aria-pressed'],false);
  assert.equal(button(node=>text(node).includes('sideBones')).props['aria-pressed'],true);
  button(node=>text(node)==='addCart').props.onClick();await Promise.resolve();await Promise.resolve();render();
  assert.equal(cart[3].price,9050);assert.equal(cart[3].options.decoration.paws,false);assert(cart[3].options.decoration.sideBones);assert(cart[3].options.decoration.topBones);
  fixture={...fixture,layeredCake:{...config,layers:[config.layers[0]]}};slots.length=0;render();
  for(let count=2;count<=4;count++){button(node=>text(node)==='add').props.onClick();render();assert.equal(slots[0].length,count);}
  assert(slots[0].every(item=>item.layerId==='plain'));
  assert.notEqual(slots[0][0].selectedVegetables,slots[0][1].selectedVegetables);
  button(node=>node.props['aria-label']==='guideSkip').props.onClick();render();
  assert(!all(tree).some(node=>node.props.role==='status'));
  slots.length=0;render();
  assert(all(tree).some(node=>node.props.role==='status'&&text(node).includes('guideAdd')));
  console.log('Guide restarts after refresh; top-only coating updates price and order details: passed.');
  console.log('Single uploaded layer repeated four times with independent recipes: passed.');
  console.log('Builder interaction tests passed: adding layers, independent recipes, reordering, top design, quantity and cart snapshot.');
}
checkBuilder().catch(error=>{console.error(error);process.exitCode=1;});

// Regression: ProductPage must dispatch layered cakes before evaluating ordinary-cake pricing.
{
  let index=0;let ordinaryPriceCalls=0;const marker=()=>null;
  const product={...normalized,layeredCake:config};
  const react={...require('react'),use:()=>({id:product.id}),useEffect:()=>{},useRef:value=>({current:value}),useState(initial){const i=index++;return [i===0?product:i===1?product.id:i===2?false:typeof initial==='function'?initial():initial,()=>{}];}};
  const deps={react,'next/navigation':{useParams:()=>({locale:'hy'}),notFound:()=>{throw Error('Unexpected notFound');}},'@/components/language-provider':{useLanguage:()=>({t:key=>key,language:'hy'})},'@/components/use-donut-text':{useDonutText:()=>key=>key},'@/components/cart-context':{useCart:()=>({addToCart:()=>{},getItemCount:()=>0})},'@/components/layered-cake-builder':{LayeredCakeBuilder:marker},'@/components/cake-image-slider':{CakeImageSlider:()=>null},'@/components/donut-order-guide':{DonutOrderGuide:()=>null},'@/components/donut-box-preview':{DonutBoxPreview:()=>null},'@/components/CartDrawer':{CartDrawer:()=>null},'@/lib/catalog-cakes':{getCatalogCake:()=>Promise.resolve(product)},'@/lib/ingredient-pricing':ingredients,'@/lib/cake-config':{...cake,calculateCatalogCakePrice:()=>{ordinaryPriceCalls++;throw Error('Layered cake reached ordinary pricing');}}};
  const compiled=ts.transpileModule(fs.readFileSync('app/[locale]/product/[id]/page.tsx','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;
  const m={exports:{}};new Function('require','module','exports',compiled)(id=>deps[id]??require(id),m,m.exports);
  const node=m.exports.default({params:Promise.resolve({id:product.id})});assert.equal(node.type,marker);assert.equal(ordinaryPriceCalls,0);
  console.log('ProductPage runtime regression: layered cakes skip ordinary-cake pricing, passed.');
}

// Render the actual 3D component to validate layer count and placement semantics.
{
 const React=require('react');const {renderToStaticMarkup}=require('react-dom/server');
 const preview={exports:{}};
 const js=ts.transpileModule(fs.readFileSync('components/layered-cake-preview.tsx','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;
 new Function('require','module','exports',js)(id=>id==='@/components/use-layered-text'?{useLayeredText:()=>key=>key}:id==='@/lib/layered-cake'?layer:require(id),preview,preview.exports);
 const draw=decoration=>renderToStaticMarkup(React.createElement(preview.exports.LayeredCakePreview,{layers:[config.layers[0],config.layers[0]],recipes:[chicken,beef],decoration}));
 const plain=draw(bare),full=draw({...bare,coating:'FULL',paws:true,dogPortrait:true});
 assert.equal((plain.match(/data-cake-layer=/g)||[]).length,2);
 assert(plain.includes('data-filling="yes"'));assert(!plain.includes('<img'));
 assert(full.includes('data-coating="FULL"'));assert(full.includes('dog-fur'));
 const named=draw({...bare,nameText:true,petName:'Luna'});
 assert.equal((named.match(/data-cake-decoration="bone"/g)||[]).length,0);
 assert.equal((named.match(/data-cake-decoration="top-bones"/g)||[]).length,1);
 const sideBones=draw({...bare,bones:true});assert.equal((sideBones.match(/data-cake-decoration="bone"/g)||[]).length,6);assert(!sideBones.includes('data-cake-decoration="top-bones"'));
 assert(!named.includes('data-cake-decoration="ruffles"'));
 assert(named.includes('font-size:36px'));assert(named.includes('Luna'));
 assert(!full.includes('data-cake-decoration="bone"'));
 const pawRows=[...full.matchAll(/data-cake-decoration="paw"[^>]*style="([^"]*)"/g)].map(match=>match[1].match(/top:([^;]+)/)?.[1]);
 assert.equal(pawRows.length,6);assert.equal(new Set(pawRows).size,1);
 assert(!layer.cakeDecorationFeatures({...bare,nameText:true}).sideBones);
 assert(layer.cakeDecorationFeatures({...bare,nameText:true}).topBones);
 assert(layer.cakeDecorationFeatures({...bare,dogPortrait:true}).topBones);
 assert(layer.cakeDecorationFeatures({...bare,bones:true}).sideBones);
 assert(layer.cakeDecorationFeatures({...bare,coating:'FULL'}).topRuffles);
 assert(!layer.cakeDecorationFeatures({...bare,nameText:true,dogPortrait:true}).sideBones);
 assert.equal((full.match(/data-cake-decoration="paw"/g)||[]).length,6);
 assert.equal((full.match(/data-cake-decoration="ruffles"/g)||[]).length,1);
 console.log('3D render checks passed: vector layers, cream filling, full coating, side paws and top portrait.');
}

// Exercise the actual dimming portal and its automatic step timer with deterministic DOM geometry.
{
 const saved={window:global.window,document:global.document,requestAnimationFrame:global.requestAnimationFrame,cancelAnimationFrame:global.cancelAnimationFrame};
 let rect={left:80,top:150,right:480,bottom:500},timer,advanced=0,closed=0,cleared=false,cursor=0,setup;
 const state=[],listeners=new Map(),body={};
 global.window={innerWidth:1000,innerHeight:800,addEventListener:(name,fn)=>listeners.set(name,fn),removeEventListener:name=>listeners.delete(name),setTimeout:(fn,ms)=>{assert.equal(ms,3500);timer=fn;return 1;},clearTimeout:()=>{cleared=true;}};
 global.document={body,querySelector:selector=>{assert(selector.includes('data-cake-guide-step="0"'));return {getBoundingClientRect:()=>rect};}};
 global.requestAnimationFrame=fn=>{fn();return 1;};global.cancelAnimationFrame=()=>{};
 const react={...require('react'),useState(initial){const i=cursor++;if(!(i in state))state[i]=initial;return [state[i],next=>{state[i]=next;}];},useRef(initial){const i=cursor++;if(!(i in state))state[i]={current:initial};return state[i];},useEffect(fn){setup=fn;}};
 const m={exports:{}},js=ts.transpileModule(fs.readFileSync('components/cake-builder-spotlight.tsx','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;
 new Function('require','module','exports',js)(id=>id==='react'?react:id==='react-dom'?{createPortal:(node,target)=>{assert.equal(target,body);return node;}}:require(id),m,m.exports);
 const render=step=>{cursor=0;return m.exports.CakeBuilderSpotlight({step,onAdvance:()=>advanced++,onClose:()=>closed++,closeLabel:'Close tips'});};
 try{
  assert.equal(render(0),null);const cleanup=setup();let node=render(0);
  assert.equal(node.props.style.zIndex,10000);assert.equal(node.props.style.pointerEvents,'none');assert(node.props.style.boxShadow.includes('9999px'));
  assert.equal(node.props.style.top,144);assert.equal(node.props.style.left,74);
  rect={...rect,top:190};listeners.get('scroll')();node=render(0);assert.equal(node.props.style.top,184);
  node.props.children.props.onClick();assert.equal(closed,1);assert.equal(node.props.children.props.style.pointerEvents,'auto');
  timer();assert.equal(advanced,1);cleanup();assert(cleared);assert.equal(listeners.size,0);assert.equal(render(null),null);
  console.log('Spotlight checks passed: real screen dimmer, clear target, scrolling, timed advance and cleanup.');
 }finally{for(const [key,value] of Object.entries(saved)){if(value===undefined)delete global[key];else global[key]=value;}}
}

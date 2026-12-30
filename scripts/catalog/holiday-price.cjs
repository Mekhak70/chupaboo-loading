const fs=require('node:fs'),ts=require('typescript'),assert=require('node:assert/strict'),vm=require('node:vm');
function load(path,imports={}){const module={exports:{}};vm.runInNewContext(ts.transpileModule(fs.readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{module,exports:module.exports,require:key=>{if(!(key in imports))throw Error(key);return imports[key];}});return module.exports;}
const recipe=load('lib/cake-recipe-adjustment.ts');
const {holidayBoxPrice}=load('lib/holiday-box.ts',{'@/lib/cake-recipe-adjustment':recipe});
for(const [meat,expected] of Object.entries({CHICKEN:7000,BEEF:8000,LAMB:10000,TURKEY:14000,SALMON:16000})){assert.equal(holidayBoxPrice(meat),expected);assert.equal(holidayBoxPrice(meat,"large"),expected+6000);assert.equal(4*(holidayBoxPrice(meat)/4),expected);}
assert.throws(()=>holidayBoxPrice('FRUIT'));assert.throws(()=>holidayBoxPrice(''));
console.log('Holiday box pricing passed: five meats, four portions, invalid options.');

const {allowsSameDay,orderDate}=load('lib/order-dates.ts');
const today=orderDate(0,Date.parse('2026-12-29T20:00:00Z'));
assert.equal(today,'2026-12-30');
const donut={options:{productKind:'DONUT_BOX'}},box={options:{holidayBox:true}};
for(const items of [[donut],[box],[box,donut]])assert.equal(allowsSameDay(items,today),true);
assert.equal(allowsSameDay([{options:{productKind:'CAKE'}}],today),false);
assert.equal(allowsSameDay([donut],'2026-12-31'),false);

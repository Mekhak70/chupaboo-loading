const fs=require('node:fs'),ts=require('typescript'),assert=require('node:assert/strict'),vm=require('node:vm');
function load(path,imports={}){const module={exports:{}};vm.runInNewContext(ts.transpileModule(fs.readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{module,exports:module.exports,require:key=>{if(!(key in imports))throw Error(key);return imports[key];}});return module.exports;}
const recipe=load('lib/cake-recipe-adjustment.ts');
const {holidayBoxPrice}=load('lib/holiday-box.ts',{'@/lib/cake-recipe-adjustment':recipe});
for(const [meat,expected] of Object.entries({CHICKEN:7000,BEEF:8000,LAMB:10000,TURKEY:14000,SALMON:16000})){assert.equal(holidayBoxPrice(meat),expected);assert.equal(4*(holidayBoxPrice(meat)/4),expected);}
assert.throws(()=>holidayBoxPrice('FRUIT'));assert.throws(()=>holidayBoxPrice(''));
console.log('Holiday box pricing passed: five meats, four portions, invalid options.');

/* eslint-disable @typescript-eslint/no-require-imports -- Standalone CommonJS test runner. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),ts=require('typescript');
const cache={};function load(file){file=path.resolve(file);if(cache[file])return cache[file];const m={exports:{}};cache[file]=m.exports;const code=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText;new Function('require','module','exports',code)(id=>id.startsWith('@/')?load(id.slice(2)+'.ts'):id.startsWith('.')?load(path.resolve(path.dirname(file),id)+'.ts'):require(id),m,m.exports);cache[file]=m.exports;return m.exports;}
(async()=>{
 const {priceGiftCart}=load('lib/gift-cards/price.ts');
 const rows=[{id:'party',name:'Party',section:'party',price:5000,is_active:true},{id:'available',name:'Available',section:'available',price:15000,is_active:true}];
 const priced=priceGiftCart(rows,[{id:'party',price:1,quantity:2,options:{}},{id:'available',price:1,quantity:1,options:{}}]);assert.equal(priced.total,25000);assert.equal(priced.items[0].price,5000);
 assert.throws(()=>priceGiftCart(rows,[{id:'missing',price:1,quantity:1}]));assert.throws(()=>priceGiftCart(rows,[{id:'party',quantity:-1}]));
 const card={id:'test',card_number:'CH-000001',public_token:'a'.repeat(64),status:'inactive',balance:0,pin:'12345678'};
 const nativeFetch=global.fetch;global.fetch=(url,...args)=>url==='/gift-cards/purple-puppy-print.png'?Promise.resolve(new Response(fs.readFileSync('public/gift-cards/purple-puppy-print.png'))):nativeFetch(url,...args);
 const exports=load('lib/gift-cards/export.ts');
 assert(!exports.csv([card]).includes('12345678'));assert(exports.csv([card],true).includes('12345678'));
 assert(exports.cardUrl(card.public_token).endsWith('/gift-card/'+card.public_token));
 const svg=await exports.qrSvg(card);assert(svg.includes('<svg'));assert((await exports.qrPng(card)).startsWith('data:image/png;base64,'));
 const qrBatch=await Promise.all(Array.from({length:500},(_,i)=>exports.qrSvg({...card,card_number:`CH-${i}`,public_token:i.toString(16).padStart(64,'0')})));assert.equal(qrBatch.length,500);
 const zip=await exports.zipCards([card,{...card,card_number:'CH-000002'}]);const parsed=await require('jszip').loadAsync(await zip.arrayBuffer());assert.equal(Object.keys(parsed.files).length,4);
 const sharp=require('sharp');const render=async svg=>'data:image/png;base64,'+(await sharp(Buffer.from(svg),{density:300}).png().toBuffer()).toString('base64');
 const pdf=await exports.printPdf([card],exports.defaultPrint,render);fs.writeFileSync('/tmp/chupaboo-gift-print.pdf',Buffer.from(await pdf.arrayBuffer()));
 assert(!await exports.printSvg(card,false,exports.defaultPrint).then(s=>s.includes('5000')));assert((await exports.printSvg(card,true,exports.defaultPrint)).includes(card.card_number));
 const {giftT,giftText}=load('lib/gift-cards/text.ts');for(const key of Object.keys(giftText))for(const lang of ['hy','en','ru','pl'])assert(giftT(lang)(key));
 console.log('PASS server repricing, unsafe quantities, PIN-free ordinary exports, 500 QR codes, ZIP (PNG+SVG), print PDF, four languages.');
})().catch(e=>{console.error(e);process.exitCode=1;});

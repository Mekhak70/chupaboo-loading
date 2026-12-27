/* eslint-disable @typescript-eslint/no-require-imports */
const fs=require('node:fs'),ts=require('typescript'),assert=require('node:assert/strict');
const {NextRequest}=require('next/server');
let sends=0,lookupId,product={name:'Cake',section:'cake'};
const query={select(){return this},eq(key,value){if(key==='id')lookupId=value;return this},async maybeSingle(){return {data:product,error:null}}};
const moduleMock={exports:{}};
new Function('require','module','exports',ts.transpileModule(fs.readFileSync('app/api/catalog-cake-view/route.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText)(id=>id==='@/lib/supabase'?{supabase:{from:()=>query}}:require(id),moduleMock,moduleMock.exports);
const req=(productId,origin='https://chupaboo.com')=>new NextRequest('https://chupaboo.com/api/catalog-cake-view',{method:'POST',headers:{origin},body:JSON.stringify({productId})});
(async()=>{
 process.env.TELEGRAM_BOT_TOKEN='test';process.env.TELEGRAM_CHAT_ID='test';
 global.fetch=async(url,init)=>{sends++;const message=JSON.parse(init.body);assert(message.text.includes(product.name));assert(!message.text.includes('localhost'));return new Response('{}')};
 const {POST}=moduleMock.exports;
 assert.equal((await POST(req('bad'))).status,400);
 assert.equal((await POST(req('11111111-1111-4111-8111-111111111111','https://other.test'))).status,403);
 const id='11111111-1111-4111-8111-111111111111';assert.equal((await POST(req(id))).status,200);assert.equal(lookupId,id);assert.equal(sends,1);
 assert.equal((await POST(req(id))).status,200);assert.equal(sends,1);
 product={name:'Hat',section:'party'};assert.equal((await POST(req('22222222-2222-4222-8222-222222222222'))).status,200);assert.equal(sends,2);
 delete process.env.TELEGRAM_BOT_TOKEN;assert.equal((await POST(req(id))).status,503);
 console.log('PASS cake and party notifications, catalog lookup, duplicate suppression, origin checks, missing config');
})().catch(error=>{console.error(error);process.exitCode=1});

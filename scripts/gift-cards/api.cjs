/* eslint-disable @typescript-eslint/no-require-imports -- Standalone CommonJS test runner. */
const fs=require('fs'),path=require('path'),ts=require('typescript'),assert=require('node:assert/strict');const cache={};
function load(file){file=path.resolve(file);if(cache[file])return cache[file];const m={exports:{}};new Function('require','module','exports',ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true}}).outputText)(id=>id==='server-only'?{}:id.startsWith('@/')?load(id.slice(2)+'.ts'):id.startsWith('.')?load(path.resolve(path.dirname(file),id)+'.ts'):require(id),m,m.exports);cache[file]=m.exports;return m.exports;}
process.env.NEXT_PUBLIC_SUPABASE_URL='https://database.test';process.env.SUPABASE_SERVICE_ROLE_KEY='test-server-key';process.env.GIFT_CARD_RATE_LIMIT_SECRET='test-rate-secret-32-characters-long';
const {NextRequest}=require('next/server');let adminId='5d86c4c6-a328-47ae-8f8e-4fa97339de14',verification={error:'INVALID_PIN'},seen=[];
global.fetch=async(url,init={})=>{seen.push({url:String(url),init});let value={};if(String(url).endsWith('/auth/v1/user'))value={id:adminId};else if(String(url).endsWith('/rpc/gift_verify'))value=verification;else if(String(url).endsWith('/rpc/gift_rate_limit'))value=true;else if(String(url).endsWith('/rpc/gift_create_batch')){const args=JSON.parse(init.body);value=args.p_cards.map((c,i)=>({...c,card_number:`CH-${i}`,public_token:c.token}));}else if(String(url).includes('gift_cards?'))value=[{card_number:'CH-000001',status:'inactive',expires_at:null}];return new Response(JSON.stringify(value),{headers:{'content-type':'application/json'}});};
const req=(route,body,auth=true,origin='http://localhost:3000')=>new NextRequest(`http://localhost:3000/api/gift-cards/${route}`,{method:'POST',headers:{origin,'content-type':'application/json',...(auth?{authorization:'Bearer test-user-jwt'}:{})},body:JSON.stringify(body)});
(async()=>{const admin=load('app/api/gift-cards/admin/route.ts'),verify=load('app/api/gift-cards/verify/route.ts'),metadata=load('app/api/gift-cards/card/route.ts');
 assert.equal((await admin.POST(req('admin',{},false))).status,401);
 adminId='different-user';assert.equal((await admin.POST(req('admin',{}))).status,403);adminId='5d86c4c6-a328-47ae-8f8e-4fa97339de14';
 assert.equal((await admin.POST(req('admin',{} ,true,'https://other.test'))).status,403);
 assert.equal((await verify.POST(req('verify',null,false))).status,400);
 assert.equal((await verify.POST(req('verify',{identifier:'CH-1',pin:'12345678'},false))).status,400);
 verification={error:'RATE_LIMIT'};assert.equal((await verify.POST(req('verify',{identifier:'CH-1',pin:'12345678'},false))).status,429);
 const created=await admin.POST(req('admin',{action:'create',count:21,key:'11111111-1111-4111-8111-111111111111'}));assert.equal(created.status,200);const result=await created.json();assert.equal(result.cards.length,21);for(const c of result.cards){assert(/^\d{8}$/.test(c.pin));assert(/^[0-9a-f]{64}$/.test(c.public_token));}
 const meta=await metadata.GET(new NextRequest('http://localhost:3000/api/gift-cards/card?token='+'a'.repeat(64)));const card=await meta.json();assert.equal(card.balance,undefined);assert.equal(card.pin_hash,undefined);assert.equal(card.card_number,'CH-000001');
 const selects=seen.filter(r=>r.url.includes('gift_cards?'));assert(selects.every(r=>!r.url.includes('balance')&&!r.url.includes('pin_hash')));
 console.log('PASS API admin authentication, cross-origin denial, malformed body, PIN/rate responses, batched CSPRNG credentials, public metadata excludes balance/hash.');
})().catch(e=>{console.error(e);process.exitCode=1;});

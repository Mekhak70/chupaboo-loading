/* eslint-disable @typescript-eslint/no-require-imports -- Isolated local test runner. */
const fs=require('node:fs'),ts=require('typescript'),assert=require('node:assert/strict'),{execFileSync,spawn}=require('node:child_process');
const moduleBox={exports:{}};
new Function('module','exports',ts.transpileModule(fs.readFileSync('lib/promo-codes/price.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText)(moduleBox,moduleBox.exports);
const {applyPromo}=moduleBox.exports;
const rows=[{id:'cake',section:'cake'},{id:'party',section:'party'},{id:'stock',section:'available'}];
const items=[{id:'cake',price:10000,quantity:1},{id:'party',price:2550,quantity:2},{id:'stock',price:4000,quantity:1},{id:'gift-card-5000',price:5000,quantity:1}];
assert.equal(applyPromo(items,rows,{percent:10,scope:'party'}).discount,510);
assert.equal(applyPromo(items,rows,{percent:10,scope:'all'}).discount,1910);
assert.equal(applyPromo(items,rows,{percent:100,scope:'all'}).total,5000);
assert.equal(applyPromo([{id:'party',price:99.99,quantity:3}],rows,{percent:15,scope:'party'}).total,254.97);
if(!process.argv.includes('--database')){console.log('PASS scope, quantity, rounding, gift-card exclusion, 100% discount');process.exit();}
const args=['-h','/tmp','-p','55439','-d','chupaboo_promo_test','-X','-qAt','-v','ON_ERROR_STOP=1'];
const claim="select set_config('request.jwt.claim.role','service_role',false);";
const sql=s=>execFileSync('psql',[...args,'-c',s],{encoding:'utf8'}).trim().split('\n').at(-1);
const payload=JSON.stringify({phone:'12345678',delivery:{option:'pickup'},items:[{id:'party',price:900,quantity:1}]});
const id1='11111111-1111-4111-8111-111111111111',id2='22222222-2222-4222-8222-222222222222';
const submit=id=>`select public.promo_submit_order('TEST10',10,'all','${id}','${payload}');`;
(async()=>{
 sql("insert into public.promo_codes(code,percent,scope,created_by)values('TEST10',10,'all','5d86c4c6-a328-47ae-8f8e-4fa97339de14');");
 const run=id=>new Promise((resolve,reject)=>{const p=spawn('psql',[...args,'-c',claim+submit(id)]);let out='';p.stdout.on('data',d=>out+=d);p.on('error',reject);p.on('close',code=>code?reject(Error('SQL failed')):resolve(JSON.parse(out.trim().split('\n').at(-1))));});
 const result=await Promise.all([run(id1),run(id2)]);
 assert.equal(result.filter(r=>r.id).length,1);assert.equal(result.filter(r=>r.error==='PROMO_UNAVAILABLE').length,1);
 const winner=result.find(r=>r.id).id;
 assert.equal(JSON.parse(sql(claim+submit(winner))).id,winner);
 assert.equal(sql('select count(*) from public.finance_orders'),'1');
 assert.equal(sql('select count(*) from public.promo_codes where used_at is not null'),'1');
 sql("insert into public.promo_codes(code,percent,scope,active,created_by)values('OFF10',10,'party',false,'5d86c4c6-a328-47ae-8f8e-4fa97339de14'),('CHANGE10',10,'party',true,'5d86c4c6-a328-47ae-8f8e-4fa97339de14');");
 assert.equal(JSON.parse(sql(claim+`select public.promo_submit_order('OFF10',10,'party','${id2}','${payload}');`)).error,'PROMO_UNAVAILABLE');
 assert.equal(JSON.parse(sql(claim+`select public.promo_submit_order('CHANGE10',15,'party','${id2}','${payload}');`)).error,'PROMO_CHANGED');
 assert.equal(sql("select has_function_privilege('anon','public.promo_submit_order(text,integer,text,uuid,jsonb,jsonb)','EXECUTE')"),'f');
 sql("insert into public.promo_codes(code,percent,scope,created_by)values('FAIL10',10,'all','5d86c4c6-a328-47ae-8f8e-4fa97339de14');create function public.test_reject_order()returns trigger language plpgsql as $$begin raise exception 'test rollback';end;$$;create trigger test_reject before insert on public.finance_orders for each row execute function public.test_reject_order();");
 assert.throws(()=>sql(claim+`select public.promo_submit_order('FAIL10',10,'all','33333333-3333-4333-8333-333333333333','${payload}');`));
 assert.equal(sql("select count(*) from public.promo_codes where code='FAIL10' and used_at is null"),'1');
 sql('drop trigger test_reject on public.finance_orders;drop function public.test_reject_order();');
 console.log('PASS pricing, atomic concurrent consumption, retry idempotency, disabled and changed codes');
})().catch(e=>{console.error(e);process.exitCode=1;});

/* eslint-disable @typescript-eslint/no-require-imports -- Standalone CommonJS test runner. */
// Run only against the isolated local PostgreSQL fixture created in docs/gift-cards.md.
const {execFileSync,spawn}=require('node:child_process');const assert=require('node:assert/strict');
const args=['-h','/tmp','-p','55439','-d','chupaboo_gift_latest','-X','-qAt','-v','ON_ERROR_STOP=1'];
const claims="select set_config('request.jwt.claim.role','service_role',false);select set_config('request.jwt.claim.sub','5d86c4c6-a328-47ae-8f8e-4fa97339de14',false);";
const sql=s=>execFileSync('psql',[...args,'-c',s],{encoding:'utf8'}).trim().split('\n').at(-1);
(async()=>{
 const c=sql(`${claims}select public.gift_create_batch('[{"token":"${'b'.repeat(64)}","pin":"87654321"}]','5d86c4c6-a328-47ae-8f8e-4fa97339de14',gen_random_uuid())->0->>'id';`);
 sql(`${claims}select public.gift_admin_update('${c}','activation',20000,null,gen_random_uuid(),'5d86c4c6-a328-47ae-8f8e-4fa97339de14');`);
 const ids=['11111111-1111-4111-8111-111111111111','22222222-2222-4222-8222-222222222222'];
 for(const id of ids)sql(`${claims}select public.gift_submit_order('${id}','{"items":[{"price":15000,"quantity":1}]}','${'b'.repeat(64)}','87654321','concurrent',15000);`);
 const run=id=>new Promise(resolve=>{const child=spawn('psql',[...args,'-c',`${claims}begin;update public.finance_orders set status='sold' where id='${id}';select pg_sleep(.2);commit;`]);let output='';child.stderr.on('data',d=>output+=d);child.on('close',code=>resolve({code,output}));});
 const results=await Promise.all(ids.map(run));assert.equal(results.filter(r=>r.code===0).length,1);assert(results.some(r=>r.output.includes('balance insufficient')));assert.equal(sql(`select balance from public.gift_cards where id='${c}'`),'5000');assert.equal(sql(`select count(*) from public.gift_card_transactions where gift_card_id='${c}' and type='purchase'`),'1');
 console.log('PASS concurrent 15,000 AMD orders against 20,000 AMD: exactly one captures, balance 5,000, no overdraft.');
})().catch(e=>{console.error(e);process.exitCode=1;});

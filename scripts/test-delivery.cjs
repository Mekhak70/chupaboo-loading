/* eslint-disable @typescript-eslint/no-require-imports */
const assert = require("node:assert/strict");
const ts = require("typescript");
const source = require("node:fs").readFileSync("lib/delivery.ts", "utf8");
const delivery = {};
new Function("exports", ts.transpile(source, {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020}))(delivery);
const {deliveryFee, drivingDistance} = delivery;
assert.deepEqual([1,5,5.001,10,10.001,15,15.001,20,20.001].map(d => deliveryFee(19999,d)), [1000,1000,1500,1500,2000,2000,2500,2500,3000]);
assert.deepEqual([10,10.001,15,15.001].map(d => deliveryFee(20000,d)), [0,500,500,1000]);
assert.throws(() => deliveryFee(10000,NaN));
(async () => {
  const street = "Երևան, Աբովյան 12";
  global.fetch = async url => {
    if (url instanceof URL) {
      assert.equal(url.searchParams.get("q"),street);
      assert.equal(url.searchParams.get("countrycodes"),"am");
      return Response.json([{lat:"40.2",lon:"44.5",type:"house",address:{city:"Երևան",road:"Աբովյան"}}]);
    }
    assert.match(url,/44\.488427,40\.195059;44\.5,40\.2/);
    return Response.json({code:"Ok",routes:[{distance:14100}]});
  };
  assert.equal(await drivingDistance(street+", բն. 5"),14.1);
  global.fetch = async url => {
    if (url instanceof URL) {
      assert.equal(url.searchParams.get("q"), "Արզնի, 5-րդ փողոց 13");
      return Response.json(["Արզնի 5-րդ փողոց 3-րդ նրբ․", "Արզնի 5-րդ փողոց"].map((road,i) =>
        ({lat:"40.29",lon:i?"44.59":"44.60",address:{village:"Արզնի",road}})));
    }
    assert.match(url,/;44\.59,40\.29/);
    return Response.json({code:"Ok",routes:[{distance:18000}]});
  };
  for (const input of ["Արզնի 5րդ փողոց տուն 13", "Արզնի, 5-րդ փողոց, տուն 13", "Արզնի 5 փողոց 13"])
    assert.equal(await drivingDistance(input),18);
  for (const [input, query, city] of [
    ["halabyan 8", "halabyan 8, Yerevan", "Yerevan"],
    ["Հալաբյան 8", "Հալաբյան 8, Yerevan", "Երևան"],
    ["Gyumri Abovyan 12", "Gyumri, Abovyan 12", "Gyumri"],
    ["գ. Գառնի, Աբովյան 12", "Գառնի, Աբովյան 12", "Գառնի"],
  ]) {
    global.fetch = async url => {
      if (url instanceof URL) {
        assert.equal(url.searchParams.get("q"),query);
        return Response.json([
          {lat:"40.8",lon:"44",address:{city:"Wrong",road:"Other"}},
          {lat:"40.2",lon:"44.5",address:{city,road:"Street"}},
        ]);
      }
      assert.match(url,/;44\.5,40\.2/);
      return Response.json({code:"Ok",routes:[{distance:4206.8}]});
    };
    assert.equal(deliveryFee(4500,await drivingDistance(input)),1000);
  }
  global.fetch = async () => Response.json([{lat:"40.8",lon:"44",address:{city:"Gyumri",road:"Halabyan"}}]);
  await assert.rejects(drivingDistance("halabyan 8"));
  await assert.rejects(drivingDistance("Գառնի, Հալաբյան 8"));
  for (const result of [[], [{lat:"40",lon:"44",type:"city"}], [{lat:"40",lon:"44",type:"house"}]]) {
    global.fetch = async () => Response.json(result);
    await assert.rejects(drivingDistance(street));
  }
  console.log("PASS delivery tiers, Armenian address, road distance and lookup failures");
})().catch(error => { console.error(error); process.exitCode=1; });

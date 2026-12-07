const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
for (const name of ['scripts/patch-gramjs.cjs','vite.config.ts']) {
  const source=fs.readFileSync(path.join(__dirname,'..',name),'utf8');
  const start=source.indexOf('data = data.buffer');
  const end=source.indexOf(';',start);
  assert.ok(start>=0 && end>start);
  const snippet=source.slice(start,end+1);
  const serialize=vm.runInNewContext('(data)=>{'+snippet+'return data;}',{Buffer});
  test(name+' respects empty DataView and nonzero byte offsets',()=>{
    const bytes=Uint8Array.from([1,2,3,4]);
    assert.equal(serialize(new DataView(bytes.buffer,1,0)).length,0);
    assert.deepEqual([...serialize(new DataView(bytes.buffer,1,2))],[2,3]);
    assert.equal(serialize(new Uint8Array(bytes.buffer,2,0)).length,0);
  });
}

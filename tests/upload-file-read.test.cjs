const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname,'../scripts/patch-gramjs.cjs'),'utf8');
// Exercise the actual generated upload-patch block, not a duplicate implementation.
const start=source.lastIndexOf('            try {\n                let offset = 0;');
const end=source.indexOf('\n        }\n        return Buffer.alloc(0);',start);
assert.ok(start>=0 && end>start);
const body=source.slice(start,end);
const run=vm.runInNewContext('(async (fHandle,buff,buffSize,begin)=>{'+body+'})',{Buffer,Error});
test('short reads are accumulated and file is closed',async()=>{
 let closed=0;const bytes=Buffer.from('abc');const handle={async read(buff,offset,length,position){const count=Math.min(1,length,bytes.length-position);if(count>0)bytes.copy(buff,offset,position,position+count);return {bytesRead:count};},async close(){closed++;}};
 assert.equal((await run(handle,Buffer.alloc(3),3,0)).toString(),'abc');assert.equal(closed,1);
});
test('premature EOF and read failures close the file and reject',async()=>{
 for(const read of [async()=>({bytesRead:0}),async()=>{throw new Error('read failed');}]){
 let closed=0;await assert.rejects(run({read,async close(){closed++;}},Buffer.alloc(3),3,0));assert.equal(closed,1);
 }
});

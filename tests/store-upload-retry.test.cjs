const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const html=fs.readFileSync(path.join(__dirname,'..','store-digital.html'),'utf8');
test('store script parses and initial upload is reused on publish retry',()=>{
 const script=html.slice(html.indexOf('<script>')+8,html.lastIndexOf('</script>'));
 new vm.Script(script);
 assert.match(script,/pendingUpload\.id===a\.id&&pendingUpload\.file===file&&pendingUpload\.version===version/);
 assert.match(script,/await uploadInitial\(a,file\)/);
 assert.match(script,/pendingProject=null;pendingUpload=null/);
});

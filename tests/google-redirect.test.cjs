const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
test('Google login uses current origin and redirects to provider URL',async()=>{
 const origin='https://preview.example'; let options, destination;
 const location={origin,assign:url=>{destination=url}};
 const window={location,addEventListener(){},supabase:{createClient(){return {auth:{signInWithOAuth:async o=>{options=o;return {data:{url:'https://accounts.google.com/o/oauth2/v2/auth'}}}}}}}};
 const localStorage={getItem(){return null},setItem(){},removeItem(){}};
 vm.runInNewContext(fs.readFileSync('supabase/client.js','utf8'),{window,location,localStorage,console,URLSearchParams});
 await window.JokerSupabase.execute('googleAuth',{redirectTo:'https://other.example'});
 assert.equal(options.provider,'google');
 assert.equal(options.options.redirectTo,origin+'/chat.html?auth=google');
 assert.equal(new URL(destination).hostname,'accounts.google.com');
});

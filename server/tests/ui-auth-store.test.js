import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
const here=dirname(fileURLToPath(import.meta.url));
const read=path=>readFileSync(resolve(here,path),"utf8");
const index=read("../../index.html"),chat=read("../../chat.html"),store=read("../../store.html");
test("main settings hide Supabase credentials while preserving Google OAuth",()=>{
 for(const id of ["supabaseUrl","supabaseAnon","supabaseSave","supabaseTest"])assert.doesNotMatch(index,new RegExp('id="'+id+'"'));
 assert.match(index,/id="jokerGoogleAuth"/);
 assert.match(index,/api\.execute\("googleAuth"\)/);
});
test("main interface has a working dark/light toggle",()=>{
 assert.match(index,/id="themeToggle"/);
 assert.match(index,/state\.settings\.theme==="dark"\?"light":"dark"/);
 assert.match(index,/data-theme="light"/);
});
test("chat keeps Markdown, RTL, and both themes",()=>{
 assert.match(chat,/<html lang="ar" dir="rtl"/);
 assert.match(chat,/id="joker-chat-rtl-theme-fix"/);
 assert.match(chat,/html\[data-theme="light"\]/);
 assert.match(chat,/function renderInlineMarkdown\(/);
 assert.match(chat,/function renderSafeMarkdown\(/);
 assert.match(chat,/bubble\.innerHTML=renderSafeMarkdown/);
 assert.match(chat,/id="jokerGoogleAuth"/);
});
test("store requires a permanent account for every account-owned operation",()=>{
 assert.match(store,/function requireStoreAccount\(\)/);
 assert.match(store,/!st\.signedIn\|\|st\.isAnonymous!==false/);
 assert.match(store,/function friendlyStoreError\(/);
 assert.doesNotMatch(store,/id="jokerGuestSignIn"/);
 for(const action of ["digitalPurchaseProduct","rateProduct","deleteProduct","saveProduct","updateProduct","listOrders","listSellerOrders","digitalListUserLibrary","createOrder"]){
  const escaped=action.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
  assert.match(store,new RegExp('await requireStoreAccount\\(\\);[\\s\\S]{0,1800}api\\(\\)\\.execute\\("'+escaped+'"'),"unguarded store action "+action);
 }
});

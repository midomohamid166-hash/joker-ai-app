/* Game art bridge: uses the existing Joker brain, no paid provider added. */
window.JokerGameArt=(()=>{
 const roles=[["character","شخصية بشرية واضحة"],["house","بيت بواجهته وتفاصيله"],["city","مدينة متلجة واسعة بخلفية وطرق"],["wolf","ذئب واقعي الملامح"]];
 function svgFrom(reply){
  const s=String(reply).replace(/^\s*```(?:svg|xml)?\s*/i,"").replace(/\s*```\s*$/,"").trim();
  if(!/^<svg[\s>]/i.test(s)||s.length>300000)throw Error("لم يرجع الفنان SVG صالحًا");
  const doc=new DOMParser().parseFromString(s,"image/svg+xml"),root=doc.documentElement;
  if(root.localName!=="svg"||doc.querySelector("parsererror,script,foreignObject,iframe,image,style,animate,set"))throw Error("رسم غير صالح");
  for(const el of [root,...root.querySelectorAll("*")]){
   if(!["svg","g","path","rect","circle","ellipse","polygon","polyline","line","defs","linearGradient","radialGradient","stop","clipPath","pattern","use"].includes(el.localName))throw Error("عنصر غير مدعوم");
   for(const a of [...el.attributes])if(/^on/i.test(a.name)||/href/i.test(a.name)||/url\(\s*[^#]/i.test(a.value))throw Error("مرجع خارجي غير مسموح");
  }
  return new XMLSerializer().serializeToString(root);
 }
 async function generate(brain,idea,onProgress){
  const assets={};
  for(const [role,label] of roles){
   onProgress("جاري رسم "+label);
   const r=await brain.generate({persona:"creative",task:"chat",messages:[{role:"user",content:"أنت فنان أصول ألعاب. ارسم "+label+" بأسلوب تفصيلي متناسق وخامات وتدرجات وإضاءة، وليس مربعات أو أيقونات. أصل مستقل بخلفية شفافة عدا المدينة. SVG فقط، viewBox واضح، دون نص أو روابط أو سكربت. فكرة اللعبة: "+idea}]});
   const d=r.result;if(!d?.reply||/Joker Local|Local Builder/i.test(d.provider||""))throw Error("فنان "+label+" غير متاح");
   assets[role]=svgFrom(d.reply);
  }
  return assets;
 }
 function attach(files,assets){
  const js=files["game.js"];
  if(!Object.keys(assets).every(k=>js.includes("JokerGameAssets")&&js.includes(k)))throw Error("الكود لم يربط كل أصول المعمل");
  return {...files,"game.js":"window.JokerGameAssets="+JSON.stringify(Object.fromEntries(Object.entries(assets).map(([k,v])=>[k,"data:image/svg+xml;charset=utf-8,"+encodeURIComponent(v)])))+";\n"+js};
 }
 return {generate,attach};
})();
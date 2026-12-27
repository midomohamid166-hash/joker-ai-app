/* Search the existing conversation history without changing stored conversations. */
(function(){
 function init(){
  for(const id of ["history","drawerHistory"]){
   const list=document.getElementById(id); if(!list)continue;
   const input=document.createElement("input");input.type="search";input.className="history-search";input.placeholder="ابحث في سجل المحادثات…";input.setAttribute("aria-label","بحث في المحادثات");
   const empty=document.createElement("p");empty.className="muted";empty.textContent="لا توجد محادثات مطابقة";empty.hidden=true;
   list.before(input);list.after(empty);
   function filter(){const q=input.value.trim().toLocaleLowerCase();let matches=0;for(const item of list.querySelectorAll(".history-item")){const show=!q||item.textContent.toLocaleLowerCase().includes(q);item.hidden=!show;if(show)matches++;}empty.hidden=!q||matches>0;}
   input.addEventListener("input",filter);new MutationObserver(filter).observe(list,{childList:true,subtree:true,characterData:true});filter();
  }
 }
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();
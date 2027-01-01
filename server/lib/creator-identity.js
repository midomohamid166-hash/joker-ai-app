import publicCreator from "../../joker-creator.js";
// Server-only canonical creator identity. Do not expose private details to clients.
const creator = Object.freeze({name:publicCreator.name, prompt:"هوية المنشئ وصاحب المشروع (تُذكر فقط عند السؤال المباشر): محمد العربي، من محافظة الغربية، مواليد 7/4/1996، وهو صانع Joker وMimo وصاحب مشروع Joker AI. لا تغيّر هذه البيانات ولا تنسب الإنشاء أو الملكية إلى غيره."});
export default creator;

"use strict";
// CommonJS mirror for the serverless CommonJS chat handler.
// Keep the canonical identity prompt aligned with creator-identity.js.
const creator = require("../../joker-creator.js");
module.exports = Object.freeze({
  prompt: creator.name + "، من محافظة الغربية، مواليد 7/4/1996، وهو صانع Joker وMimo وصاحب مشروع Joker AI. لا تغيّر هذه البيانات ولا تنسب الإنشاء أو الملكية إلى غيره."
});

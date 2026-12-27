# ملخص الكتاب 189 — Real-Time Voice, Chat & Social Systems

**المسار:** docs/books/189-real-time-voice-chat-social-systems.md  
**الملخص:** docs/books/summaries/189-real-time-voice-chat-social-systems.summary.md

## الفكرة الأساسية
أنظمة التواصل تتكون من هوية وعلاقات وpresence ورسائل وsignaling ونقل وسائط وإشراف. يجب أن تكون العضوية والصلاحيات خادمية، وأن تكون الخصوصية وحالة الاتصال واضحة للمستخدم.

## أهم النقاط
1. افصل Identity وSocial Graph وPresence وChat وSignaling وMedia relay وNotifications وModeration.
2. كل رسالة لها messageId وconversationId وهوية مشتقة من الجلسة وtimestamp خادمي.
3. استخدم cursor pagination، واجعل إعادة إرسال الرسالة idempotent.
4. sent وdelivered وread حالات مختلفة ولا يجوز خلطها.
5. P2P مناسب لأعداد صغيرة، SFU يعيد توجيه التدفقات، وMCU يخلطها بتكلفة معالجة أعلى.
6. Signaling يبادل offer/answer وICE candidates ولا ينقل الصوت نفسه.
7. TURN credentials قصيرة العمر.
8. Presence يجب أن يحسب تعدد الجلسات وheartbeat/TTL.
9. الحظر يتقدم على الدعوات والرسائل والانضمام، وتوجد أدوات moderation/reporting.
10. TLS لا يعني E2EE؛ لكل منهما ضمانات مختلفة.
11. اطلب إذن الميكروفون بوضوح وأوقف capture عند مغادرة الغرفة.
12. راقب جودة الصوت وإعداد المكالمة والتسليم والانقطاع والبلاغات.

## قواعد عملية
- لا تكشف أسرار TURN أو رموز الجلسة.
- لا تجعل اتصال الصوت دليلًا على عضوية الغرفة.
- لا تعرض delivered لجهاز غير متصل.
- لا تسجل الصوت افتراضيًا دون سياسة وموافقة.
- اختبر الحظر وإعادة الإرسال وتعدد الأجهزة.

## سؤال اختبار من محتوى الكتاب
**السؤال:** ما الفرق بين signaling وmedia plane في مكالمة WebRTC؟

**الإجابة المرجعية:** signaling يتبادل معلومات التفاوض مثل offer/answer وICE candidates لتأسيس الاتصال، أما media plane فينقل تدفقات الصوت/الفيديو عبر P2P أو relay/SFU. نجاح signaling لا يثبت أن الوسائط تعمل.

**المصدر:** الكتاب 189، القسمان 4 و5.
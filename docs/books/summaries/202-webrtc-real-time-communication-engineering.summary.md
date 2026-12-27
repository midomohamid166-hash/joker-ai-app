# ملخص الكتاب 202 — WebRTC & Real-Time Communication Engineering

**المسار:** docs/books/202-webrtc-real-time-communication-engineering.md  
**الملخص:** docs/books/summaries/202-webrtc-real-time-communication-engineering.summary.md

## الفكرة الأساسية
WebRTC يوفر APIs للوسائط والاتصال، لكنه يحتاج signaling وidentity وroom management وauthorization. ICE يختار مسارًا، وSTUN يساعد في اكتشاف NAT، وTURN يمرر الوسائط عندما يفشل الاتصال المباشر.

## أهم النقاط
1. WebRTC يشمل media tracks وpeer connections وdata channels، ولا يوفر backend المنتج كاملًا.
2. signaling يتبادل SDP وICE candidates ويتحقق من الهوية والعضوية.
3. SDP يصف الوسائط والقدرات ويجب التحقق منه.
4. ICE يجمع candidates ويختبر المسارات؛ trickle ICE يرسلها تدريجيًا.
5. STUN يساعد في اكتشاف عنوان الانعكاس ولا يعمل كـrelay.
6. TURN يمرر الوسائط عند الحاجة ويرفع bandwidth والتكلفة؛ credentials قصيرة العمر.
7. DTLS-SRTP يحمي الوسائط أثناء النقل، لكن بنية SFU قد تحتاج فهمًا إضافيًا لـE2EE.
8. tracks/transceivers تدير الاتجاهات وتبديل الأجهزة.
9. DataChannel يرسل بيانات ولا يضمن التخزين بعد انقطاع الطرف.
10. renegotiation/reconnect يحتاجان state machine وجيل جلسة.
11. SFU يدير تدفقات متعددة المشاركين، وMCU يخلطها مركزيًا.
12. getStats يقيس RTT وjitter وpacket loss وbitrate وframes dropped.
13. اختبر permissions وNAT وTURN وICE candidates القديمة.

## قواعد عملية
- لا تضع TURN secret طويل العمر في التطبيق.
- لا تمرر signaling لمستخدم غير عضو.
- لا تسجل SDP أو credentials في logs عامة.
- نظف tracks وpeer connections عند انتهاء المكالمة.
- لا تفترض أن STUN يحل كل حالات NAT.

## سؤال اختبار من محتوى الكتاب
**السؤال:** ما الفرق بين STUN وTURN، ومتى تحتاج إلى TURN؟

**الإجابة المرجعية:** STUN يساعد الجهاز على معرفة عنوانه العام/انعكاس NAT لتكوين server-reflexive candidate، لكنه لا ينقل الوسائط. TURN يعمل كـrelay ينقل تدفقات الوسائط عندما لا ينجح الاتصال المباشر بسبب NAT أو firewall.

**المصدر:** الكتاب 202، القسمان 5 و6.
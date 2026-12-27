# ملخص الكتاب 200 — Real-Time Audio & Video Communication

**المسار:** docs/books/200-real-time-audio-video-communication.md  
**الملخص:** docs/books/summaries/200-real-time-audio-video-communication.summary.md

## الفكرة الأساسية
جودة الاتصال الفوري تعتمد على كل مراحل capture وencode وtransport وjitter buffer وdecode وrender. تقليل التأخير يجب أن يوازن بين الاستجابة واستقرار الصوت والصورة.

## أهم النقاط
1. افصل media plane عن signaling/control.
2. Audio capture يحتاج اختيار sample rate والجهاز والتعامل مع Bluetooth وتبديل الإدخال.
3. Opus شائع للصوت التفاعلي؛ قارن الجودة والـbitrate والـlatency.
4. Video capture يوازن resolution وframe rate والطاقة والحرارة.
5. H.264 وVP8/VP9 وAV1 خيارات حسب التوافق والتسريع.
6. latency budget يشمل الالتقاط والترميز والنقل والتخزين المؤقت وفك الترميز والرسم.
7. jitter buffer يعوض اختلاف الوصول لكنه يضيف تأخيرًا.
8. FEC وpacket loss concealment وretransmission لها trade-offs.
9. echo cancellation وnoise suppression وAGC تحسن الصوت وقد تشوهه إذا زادت.
10. timestamps وclock drift مهمان لمزامنة الصوت والفيديو.
11. adaptive bitrate يخفض الجودة تدريجيًا عند الازدحام.
12. P2P وSFU وMCU تختلف في التوسع والتكلفة.
13. راعِ audio focus وinterruptions وpermissions في كل OS.
14. QoE تقاس بـjitter وpacket loss وframe drops وfreeze وtime-to-first-frame.

## قواعد عملية
- لا تسجل الصوت دون موافقة واضحة.
- لا تجعل jitter buffer بلا حدود.
- لا تعِد إرسال حزمة انتهت فائدتها التفاعلية.
- لا تجمع محتوى الوسائط لمجرد قياس الجودة.
- اختبر تبديل الشبكة والأجهزة على أجهزة حقيقية.

## سؤال اختبار من محتوى الكتاب
**السؤال:** لماذا لا يمكن تقليل jitter buffer إلى صفر في مكالمة صوت وفيديو؟

**الإجابة المرجعية:** لأن الحزم تصل بأزمنة مختلفة بسبب jitter وإعادة الترتيب. يحتاج المستقبل إلى buffer صغير لترتيب التشغيل وتخفيف التقطع؛ تصفيره يقلل التأخير النظري لكنه يزيد تقطع الصوت والصورة.

**المصدر:** الكتاب 200، القسم 7 (Jitter Buffer وPacket Loss)، والقسم 6 (Latency Budget).
# ملخص الكتاب 199 — Live Streaming Systems Architecture

**المسار:** docs/books/199-live-streaming-systems-architecture.md  
**الملخص:** docs/books/summaries/199-live-streaming-systems-architecture.summary.md

## الفكرة الأساسية
منصة البث تتكون من broadcaster وencoder وingest وmedia pipeline وpackager وorigin وCDN وplayer، مع control plane لإدارة القنوات والصلاحيات.

## أهم النقاط
1. افصل control plane عن media plane.
2. حدد نوع البث والـlatency والجمهور والأجهزة وسياسة التسجيل.
3. ingest يستقبل التدفق عبر بروتوكول مناسب مثل RTMP أو SRT أو WHIP.
4. media pipeline يتحقق ويحول ويجهز renditions وcaptions.
5. HLS/DASH للتوزيع واسع التوافق، وlow-latency variants تقلل التأخير، وWebRTC للتفاعلات الآنية.
6. origin مصدر segments، وCDN يوزعها؛ manifests تحتاج cache policy دقيقة.
7. player يختار الجودة ويعالج buffer وreconnect وcaptions.
8. latency budget يشمل capture وencode وingest وtranscode وpackaging وdelivery وbuffer.
9. إدارة القنوات تتطلب owner وحالات وصلاحيات ومنع بدء بث متعارض.
10. التكلفة تشمل transcoding وrenditions وCDN egress والتخزين.
11. signed URLs وstream keys تحمي المحتوى الخاص.
12. QoE تشمل startup وrebuffer وbitrate وdropped frames وlive latency.

## قواعد عملية
- لا تعرض stream key في الواجهة أو logs.
- لا تعد بزمن تأخير دون قياس end-to-end.
- لا تخزن manifest حيًا في cache طويل.
- لا تعتبر نجاح ingest دليلًا على نجاح playback.
- راقب جودة المشاهدة حسب الجهاز والمنطقة.

## سؤال اختبار من محتوى الكتاب
**السؤال:** ما الفرق بين ingest وorigin وCDN في منصة بث مباشر؟

**الإجابة المرجعية:** ingest يستقبل تدفق المذيع، وorigin يحتفظ بمخرجات الوسائط مثل manifests وsegments، وCDN يوزع نسخًا مخبأة قرب المشاهدين لتقليل latency والضغط على origin.

**المصدر:** الكتاب 199، الأقسام 1 و3 و6.
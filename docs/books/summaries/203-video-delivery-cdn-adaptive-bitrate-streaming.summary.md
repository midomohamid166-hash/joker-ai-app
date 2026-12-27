# ملخص الكتاب 203 — Video Delivery, CDN & Adaptive Bitrate Streaming

**المسار:** docs/books/203-video-delivery-cdn-adaptive-bitrate-streaming.md  
**الملخص:** docs/books/summaries/203-video-delivery-cdn-adaptive-bitrate-streaming.summary.md

## الفكرة الأساسية
CDN يوزع manifests وsegments قرب المشاهدين، وABR يختار rendition مناسبة للشبكة والجهاز. نجاح delivery يقاس بتجربة المشاهد لا بنسبة cache hit وحدها.

## أهم النقاط
1. delivery path: packager → origin → CDN edge → player.
2. cache hit يخدم المحتوى من edge، وcache miss يرجع إلى origin.
3. cache keys وCache-Control وETag وTTL يجب أن تناسب نوع المحتوى.
4. segments غالبًا immutable ويمكن cache لها طويلًا؛ live manifests تتغير وتحتاج TTL قصيرًا.
5. HLS/DASH manifests تربط renditions وsegments والتوقيت.
6. ABR يختار الجودة حسب bandwidth وbuffer health مع smoothing وhysteresis.
7. startup delay وrebuffering يحتاجان قياس كل مرحلة.
8. regional routing يعتمد على جودة المسار والصحة وليس الجغرافيا فقط.
9. Multi-CDN يحتاج steering وhealth scoring وcache consistency.
10. signed URLs قصيرة العمر تحمي المحتوى الخاص.
11. origin يحتاج shielding وrate limits.
12. QoE تشمل time-to-first-frame وrebuffer ratio وaverage bitrate وquality switches.
13. راقب egress وrequests وstorage وtranscoding والتكلفة.

## قواعد عملية
- لا تجعل cache hit ratio المقياس الوحيد.
- لا cache manifest live لمدة طويلة.
- لا تسمح بتسريب محتوى خاص عبر cache key خاطئ.
- لا تبدل CDN عند كل خطأ عابر.
- لا تخفض buffer دون قياس rebuffering.

## سؤال اختبار من محتوى الكتاب
**السؤال:** لماذا تكون TTL للـlive manifest أقصر عادة من TTL لsegment ثابت؟

**الإجابة المرجعية:** لأن manifest يتغير باستمرار ويشير إلى أحدث segments، أما segment بعد نشره فعادة لا يتغير. TTL طويل للmanifest قد يجعل المشاهد يطلب محتوى قديمًا أو يفقد أحدث أجزاء البث.

**المصدر:** الكتاب 203، القسمان 3 و4.
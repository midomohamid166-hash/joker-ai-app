# Book 203 — Video Delivery, CDN & Adaptive Bitrate Streaming

**المجال:** توصيل الفيديو للمشاهدين عبر CDN والتشغيل التكيفي وجودة البث.  
**الهدف:** تصميم delivery path يقلل زمن بدء التشغيل والتقطيع والتكلفة، مع اختيار جودة تناسب شبكة كل مشاهد.

## مخرجات التعلم
- فهم origin وCDN وcache hierarchy.
- تصميم HLS/DASH manifests وsegments.
- بناء Adaptive Bitrate Streaming ladder.
- إدارة cache keys وTTL وsigned URLs.
- تشخيص rebuffering وstartup delay.
- فهم multi-CDN وregional routing.
- قياس QoE والتكلفة.

## 1. Delivery Path
المسار المعتاد: encoder/packager ينتج segments وmanifest، origin يحتفظ بها، CDN يوزع نسخًا cache إلى edge locations، وplayer يطلب manifest ثم segments. افصل metadata/control API عن media delivery حتى لا يحمل طلب تشغيل كل segment خدمات الحسابات.

## 2. CDN Fundamentals
CDN يوزع المحتوى قرب المشاهدين. عند cache hit يخدم edge المحتوى مباشرة، وعند miss يطلبه من origin. راقب hit ratio وorigin shield وegress. لا تجعل cache hit ratio الهدف الوحيد؛ قد تكون نسبة عالية مع manifest قديم أو segments غير متاحة.

## 3. Cache Keys وHeaders
حدد cache key من المسار والquery parameters والheaders الضرورية فقط. لا تدخل tokens فريدة في cache key إذا كان ذلك يسبب cache fragmentation، ولا تحذف هوية/صلاحية من key عندما تكون الاستجابة خاصة. استخدم Cache-Control وETag وTTL وفق نوع المحتوى.

الـsegments immutable غالبًا بعد نشرها، ويمكن cache لها مدة أطول؛ manifests live تتغير وتحتاج TTL قصيرًا أو revalidation.

## 4. HLS وDASH
الـmanifest يصف renditions والـsegments والتوقيت. تحقق من segment sequence وdiscontinuity وtimestamps وaudio/subtitle groups. يجب أن تتوافق segments بين مستويات الجودة لتبديل سلس.

اختبر player مع manifest يتغير أثناء البث، ومع segments متأخرة أو مفقودة.

## 5. Adaptive Bitrate Streaming
ABR يختار rendition بناءً على bandwidth المقدر وbuffer health وقدرة الجهاز. ladder الجيدة تقلل الفجوة بين مستويات الجودة وتجنب تبديلًا متكررًا. استخدم hysteresis وsmoothing لتقليل oscillation.

لا تفرض أعلى جودة على كل مشاهد؛ الهدف تشغيل مستقر بجودة مناسبة.

## 6. Startup وRebuffering
وقت بدء التشغيل يتأثر بDNS وTLS وmanifest وsegment الأول وbuffer target. rebuffering ينتج من bandwidth أقل من bitrate أو تأخر origin أو مشاكل player. قس كل مرحلة، ولا تخفض buffer عشوائيًا دون قياس أثر التقطيع.

## 7. Regional Routing
وجه المشاهد إلى edge/region مناسبة حسب DNS أو anycast أو مزود CDN. اختبر حالات فشل منطقة وتغير مسار. لا تعتمد على الموقع الجغرافي وحده؛ جودة الشبكة والمسار الفعلي قد تختلف.

## 8. Multi-CDN
قد يستخدم النظام أكثر من CDN لتحسين التوفر أو التفاوض على التكلفة. يحتاج ذلك إلى steering وhealth scoring وcache consistency وقياس QoE لكل مزود. لا تبدل CDN لمجرد خطأ عابر دون hysteresis حتى لا يحدث routing flapping.

## 9. Signed URLs وAccess Control
للمحتوى الخاص، استخدم signed URLs أو tokens قصيرة العمر ومحددة النطاق والوقت. لا تضع secrets في manifest. تحقق من أن تغيير URL أو query لا يسمح بتجاوز الصلاحية. لا تجعل cache يعيد محتوى خاصًا لمستخدم آخر.

## 10. Origin Protection
استخدم origin shielding وrate limits وaccess controls، ولا تسمح بطلبات عامة غير محدودة إلى origin. احمِ manifests والsegments من scraping أو hotlinking حسب سياسة المنتج. عند فشل edge، يجب أن يكون origin قادرًا على التعامل مع fallback دون انهيار.

## 11. QoE وMetrics
راقب time-to-first-frame وstartup success وrebuffer ratio وaverage bitrate وquality switches وfatal playback errors وHTTP status distribution. قس حسب region وdevice وnetwork type مع تقليل البيانات الشخصية.

## 12. Cost Optimization
التكلفة تشمل CDN egress وorigin egress وrequests وstorage وtranscoding. استخدم cache policies مناسبة، واحذف الأصول المؤقتة، وقلل renditions غير المستخدمة. ضع budget alerts ولا تخفض الجودة بما يضر تجربة المستخدم دون مراجعة.

## تطبيق عملي: اختبار ABR
أنشئ manifest بثلاث renditions. شغّل player على bandwidth عالي ثم اخفضه تدريجيًا. راقب اختيار الجودة وbuffer وrebuffering. افحص cache headers وتأكد أن manifest live لا يبقى قديمًا وأن segments immutable يمكن cache لها.

## معايير القبول
- manifest والsegments متوافقة زمنيًا.
- ABR لا يتذبذب بصورة مفرطة.
- cache keys لا تخلط محتوى خاصًا.
- TTL مناسب للـmanifest والsegments.
- signed URLs محدودة الصلاحية.
- QoE مقاس end-to-end.
- failover لا يسبب routing flapping.
- التكلفة لها حدود وتنبيهات.

## أسئلة تحقق ذاتي
1. ما الفرق بين cache hit وQoE الجيد؟
2. لماذا تختلف TTL للmanifest عن segments؟
3. كيف يمنع ABR oscillation؟
4. متى يفيد Multi-CDN؟
5. كيف تحمي المحتوى الخاص من cache leakage؟

**تنبيه نطاق:** هذا الكتاب لا يثبت أن Joker AI لديه CDN أو multi-CDN أو قياسات QoE حية.

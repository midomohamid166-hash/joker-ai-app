# Book 204 — Live Broadcasting, Recording & Video Playback

**المجال:** إدارة البث المباشر والتسجيل والأرشفة وتشغيل الفيديو بعد البث.  
**الهدف:** بناء دورة حياة متكاملة للقناة من الجدولة وبدء البث إلى التسجيل والأرشفة وإعادة المشاهدة.

## مخرجات التعلم
- نمذجة دورة حياة broadcast.
- إدارة القنوات والمذيعين والصلاحيات.
- تشغيل التسجيل وDVR والـreplay.
- ربط التسجيل بـtranscoding وVOD processing.
- تصميم player وseek وresume.
- إدارة التخزين والاحتفاظ والخصوصية.
- اختبار فشل التسجيل والبث.

## 1. دورة حياة البث
حالات مقترحة:
- DRAFT: إعداد القناة.
- SCHEDULED: موعد محدد.
- READY: ingest جاهز.
- LIVE: بث نشط.
- INTERRUPTED: انقطاع مؤقت.
- ENDING: إغلاق البث.
- PROCESSING: معالجة التسجيل.
- PUBLISHED: إعادة المشاهدة جاهزة.
- ARCHIVED: محفوظ أو منتهي النشر.

حدد انتقالات قانونية ومهلات، ولا تسمح بنشر تسجيل غير مكتمل أو غير مفحوص.

## 2. القنوات والمذيعون
القناة لها owner وإعدادات visibility وجدولة وstream key وموديراتور. تحقق من أن المذيع يملك صلاحية البث للقناة، وأن المفتاح مرتبط بقناة واحدة وقابل للتدوير. لا تجعل معرف القناة وحده سرًا أو دليل صلاحية.

## 3. Scheduling وBroadcast Control
اسمح بجدولة البث وتذكير المتابعين وتغيير الموعد. عند بدء البث، تحقق من جاهزية ingest والموارد. امنع بدء جلستين متعارضتين للقناة نفسها، أو عرف سياسة multi-source بوضوح.

اجعل أوامر start/stop idempotent حتى لا تؤدي إعادة المحاولة إلى إنشاء جلسات متعددة.

## 4. Live Recording
يمكن التسجيل عند ingest أو من media pipeline بعد المعالجة. التسجيل من المصدر يحافظ على جودة أعلى للمعالجة اللاحقة، بينما التسجيل من rendition قد يوفر موارد لكنه يحد من إعادة الترميز. اختر وفق سياسة الجودة والتكلفة.

سجل metadata مثل start/end time وcodec وduration وsource streamId. تحقق من اكتمال الملف ووجود timestamps صحيحة قبل إتاحته.

## 5. DVR وTime-Shift
DVR يسمح للمشاهد بالرجوع إلى جزء سابق من بث مستمر. يحتاج retention window وmanifest مناسبًا وتزامنًا بين segments. وضح للمستخدم أنه يشاهد live أو متأخرًا، واسمح بالعودة إلى نقطة البث الحية.

لا تحتفظ بكل segment إلى الأبد؛ حدد نافذة زمنية وتكلفة التخزين.

## 6. Post-Live Processing
بعد انتهاء البث، أنشئ job لمعالجة التسجيل: التحقق من الملف، إصلاح container عند الحاجة، إنتاج renditions، thumbnails، captions، وmetadata. استخدم queue وidempotency وretry. افصل حالة البث عن حالة معالجة التسجيل حتى لا يظهر البث منتهيًا والتسجيل جاهزًا قبل اكتماله.

## 7. VOD Playback
مشغل VOD يدعم seek وpause وresume وplayback speed وaudio/subtitle tracks حسب المنتج. استخدم manifest مناسبًا، وراقب buffer وtime-to-first-frame. احفظ progress للمستخدم بشكل اختياري وبموافقة المنتج.

## 8. Chapters وHighlights
يمكن إنشاء chapters أو highlights مرتبطة بtimestamps. تحقق من أن timestamp يقع داخل مدة الفيديو، وأن صلاحية من ينشئ highlight صحيحة. لا تسمح بتجاوز حقوق المحتوى أو خصوصية المشاركين.

## 9. Storage وLifecycle
قسّم التخزين إلى temporary ingest وprocessing artifacts وpublished assets وarchive. حدد retention وlifecycle policies، واحذف المؤقت بعد نجاح النشر. احتفظ بمصدر التسجيل وفق سياسة النسخ الاحتياطي.

لا تحذف النسخة الأصلية قبل التأكد من أن renditions المنشورة سليمة.

## 10. Access Control وPrivacy
المحتوى قد يكون public أو unlisted أو private أو members-only. signed playback URLs قصيرة العمر، مع التحقق من الحساب والاشتراك/الصلاحية. راعِ طلبات الحذف وحقوق المشاركين وسياسة التسجيل وإشعار المستخدمين.

## 11. Reliability
تعامل مع انقطاع المذيع، وفشل التسجيل، وامتلاء التخزين، وفشل transcoding، وانقطاع CDN. وفر حالة واضحة للمشاهد، وإمكانية استئناف أو إعادة معالجة التسجيل. لا تعلن التسجيل جاهزًا قبل فحصه.

## 12. Monitoring
راقب start success، ingest uptime، recording completeness، processing duration، VOD publish success، playback startup، rebuffering، storage growth، وfailed jobs. اربط الأحداث بمعرف broadcast داخلي.

## تطبيق عملي: بث مسجل
أنشئ بث اختبار مجدولًا، وابدأ ingest، وفعّل recording، ثم أوقف البث. تحقق من اكتمال التسجيل، وشغّل post-live job لإنتاج rendition، وانشر VOD خاصًا برابط مؤقت. اختبر فشل job ثم إعادة المحاولة دون إنشاء نسخ مكررة.

## معايير القبول
- broadcast lifecycle واضح.
- start/stop idempotent.
- التسجيل لا ينشر قبل فحص الاكتمال.
- post-live jobs قابلة لإعادة المحاولة.
- DVR له retention window.
- VOD playback يحمي المحتوى الخاص.
- حذف المؤقت لا يحذف المصدر قبل نجاح النشر.
- حالة فشل التسجيل تظهر للمشغل بوضوح.

## أسئلة تحقق ذاتي
1. ما الفرق بين recording عند ingest والتسجيل من rendition؟
2. كيف يختلف DVR عن VOD؟
3. لماذا نفصل حالة broadcast عن حالة recording processing؟
4. كيف تمنع نشر ملف تسجيل ناقص؟
5. ما الذي يجب أن يتضمنه retention policy؟

**تنبيه نطاق:** هذا الكتاب لا يثبت أن التطبيق يدعم تسجيل بث حي أو DVR أو VOD فعليًا.

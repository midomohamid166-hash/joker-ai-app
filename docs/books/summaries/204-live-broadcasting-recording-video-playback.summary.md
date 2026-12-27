# ملخص الكتاب 204 — Live Broadcasting, Recording & Video Playback

**المسار:** docs/books/204-live-broadcasting-recording-video-playback.md  
**الملخص:** docs/books/summaries/204-live-broadcasting-recording-video-playback.summary.md

## الفكرة الأساسية
البث المسجل يمر بدورة حياة من الجدولة والجاهزية والبث إلى التسجيل والمعالجة والنشر وإعادة المشاهدة. يجب فصل حالة البث عن حالة التسجيل والمعالجة.

## أهم النقاط
1. broadcast lifecycle يشمل DRAFT وSCHEDULED وREADY وLIVE وINTERRUPTED وENDING وPROCESSING وPUBLISHED وARCHIVED.
2. القناة لها owner وvisibility وجدولة ومفتاح بث وصلاحيات.
3. start/stop يجب أن يكونا idempotent.
4. التسجيل عند ingest يحفظ المصدر بجودة أعلى، والتسجيل من rendition قد يقلل الموارد لكنه يحد من إعادة الترميز.
5. DVR يسمح بالرجوع ضمن retention window أثناء البث.
6. post-live processing ينتج renditions وthumbnails وcaptions وmetadata.
7. VOD playback يدعم seek وresume وtracks حسب المنتج.
8. chapters/highlights تحتاج timestamps وصلاحيات.
9. storage lifecycle يفصل temporary وprocessing وpublished وarchive.
10. private playback يستخدم signed URLs قصيرة العمر.
11. اختبر انقطاع البث وفشل التسجيل وtranscoding وامتلاء التخزين.
12. راقب recording completeness وprocessing duration وVOD publish success وQoE.

## قواعد عملية
- لا تنشر تسجيلًا قبل فحص اكتماله.
- لا تحذف المصدر قبل التأكد من سلامة النسخ المنشورة.
- لا تحتفظ بـDVR بلا retention limit.
- لا تخلط نهاية البث مع اكتمال التسجيل.
- لا تترك job retry ينشئ نسخًا مكررة.

## سؤال اختبار من محتوى الكتاب
**السؤال:** لماذا يجب فصل حالة البث عن حالة معالجة التسجيل بعد انتهاء البث؟

**الإجابة المرجعية:** لأن البث قد انتهى بينما التسجيل لا يزال يُفحص أو يُحوّل أو ينتظر thumbnails/captions. فصل الحالتين يمنع عرض التسجيل كجاهز قبل اكتماله، ويسمح بإعادة معالجة التسجيل دون إعادة فتح البث.

**المصدر:** الكتاب 204، القسمان 1 و6.
# ملخص الكتاب 201 — Video Encoding, Transcoding & Media Processing

**المسار:** docs/books/201-video-encoding-transcoding-media-processing.md  
**الملخص:** docs/books/summaries/201-video-encoding-transcoding-media-processing.summary.md

## الفكرة الأساسية
تحويل الفيديو يوازن بين جودة الصورة وحجم الملف وزمن المعالجة والتوافق. codec يضغط الوسائط، وcontainer يجمع المسارات، وpackaging يقسم المحتوى ويصفه للتوزيع.

## أهم النقاط
1. H.264/H.265/VP9/AV1 codecs، وMP4/MKV containers، وHLS/DASH packaging.
2. resolution وframe rate يرفعان الحجم والمعالجة عند زيادتهما.
3. CBR ثابت نسبيًا، وVBR يغير المعدل حسب تعقيد المشهد.
4. GOP وkeyframes تؤثر على seek وحجم الملف وتبديل ABR.
5. profiles وlevels وpixel formats تحدد التوافق.
6. Hardware encoding أسرع غالبًا، وsoftware يمنح تحكمًا أكبر؛ اختبر الجودة لكل bitrate.
7. Transcoding ladder تنتج renditions مناسبة بدل كل دقة ممكنة.
8. Live pipeline تحتاج queue محدودة وزمن معالجة متحكمًا فيه.
9. VOD jobs تحتاج status وretries وidempotency.
10. HLS/DASH manifests يجب ألا تشير إلى segments ناقصة؛ استخدم atomic publish.
11. captions والصوت يحتاجان timestamps وmetadata سليمة.
12. VMAF/PSNR/SSIM أدوات مقارنة وليست بديلًا عن تجربة المشاهد.
13. عالج الملفات في sandbox وحدود CPU/RAM/timeouts.

## قواعد عملية
- لا تفترض توافق codec دون فحص profile/level.
- لا تجعل keyframes غير متزامنة بين renditions.
- لا تنشر manifest قبل اكتمال segments.
- لا تعِد job فتنتج أصولًا مكررة.
- لا تعتمد على metric واحدة للحكم على الجودة.

## سؤال اختبار من محتوى الكتاب
**السؤال:** لماذا يجب محاذاة keyframes بين مستويات الجودة في Adaptive Bitrate Streaming؟

**الإجابة المرجعية:** حتى يستطيع المشغل الانتقال بين renditions عند حدود متوافقة زمنيًا دون قفز أو فقد إطارات أو اضطراب في التشغيل؛ keyframes غير المتزامنة تجعل تبديل الجودة أقل سلاسة.

**المصدر:** الكتاب 201، القسم 4 (GOP وKeyframes)، والقسم 10 (Packaging وSegments).
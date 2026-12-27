# Book 201 — Video Encoding, Transcoding & Media Processing

**المجال:** ترميز الفيديو والصوت وتحويل الوسائط وتجهيزها للتشغيل والتوزيع.  
**الهدف:** اختيار codecs وإعدادات encoding وبناء pipeline معالجة تحافظ على الجودة وتوازن الحجم وزمن المعالجة والتكلفة.

## مخرجات التعلم
- التمييز بين codec وcontainer وpackaging.
- فهم bitrate وresolution وframe rate وGOP وkeyframes.
- اختيار CBR أو VBR وhardware أو software encoding.
- بناء transcoding ladder.
- تجهيز HLS/DASH segments وmanifests.
- معالجة captions وthumbnails والصوت.
- قياس الجودة والأداء وسلامة الملفات.

## 1. Codec مقابل Container
Codec يحدد طريقة ضغط وفك ضغط الوسائط مثل H.264 وH.265 وVP9 وAV1. Container مثل MP4 وMKV يجمع الفيديو والصوت والترجمات والبيانات الوصفية. Packaging مثل HLS/DASH يقسم التدفق ويصفه بmanifest للتوزيع التكيفي.

اختيار codec لا يحدد وحده توافق الملف؛ يجب أن تتوافق profile وlevel وpixel format وcontainer والجهاز.

## 2. Resolution وFrame Rate
Resolution تحدد أبعاد الصورة، وframe rate عدد الإطارات في الثانية. زيادة أي منهما قد ترفع bitrate والمعالجة والتخزين. لا تنتج 4K لكل مستخدم إذا كان الجهاز أو الشبكة لا يحتاجان ذلك.

حدد renditions وفق أجهزة الجمهور ونوع المحتوى، واحتفظ بمصدر master بجودة مناسبة لإعادة المعالجة.

## 3. Bitrate وCBR/VBR
CBR يحافظ على معدل بيانات أكثر ثباتًا نسبيًا، وVBR يغير bitrate حسب تعقيد المشهد. constrained VBR يجمع مرونة الجودة مع حدود للمعدل. اختر الإعداد حسب بث مباشر أو VOD ومتطلبات الشبكة والـpackager.

راقب الجودة المرئية لا bitrate فقط؛ مشهد بسيط قد يحتاج بيانات أقل من حركة سريعة.

## 4. GOP وKeyframes
GOP يحدد المسافة بين keyframes وترابط الإطارات. keyframes المتقاربة تسهل seek وsegment alignment لكنها تزيد الحجم. في ABR، يجب أن تتوافق keyframes بين renditions لتبديل سلس.

اضبط GOP بما يتوافق مع segment duration ومتطلبات المنصة.

## 5. Profiles وLevels وPixel Formats
قد يدعم الجهاز codec لكنه لا يدعم profile أو level معينًا. افحص bit depth وchroma subsampling وHDR metadata. لا تفترض أن ملفًا يعمل على جهاز حديث سيعمل على هاتف قديم.

## 6. Hardware vs Software Encoding
Hardware encoding أسرع وأقل استهلاكًا للـCPU غالبًا، لكنه قد يختلف في الجودة والإعدادات بين الأجهزة. Software encoding يمنح تحكمًا أكبر لكنه يستهلك CPU ووقتًا. اختبر quality per bitrate وlatency والموثوقية على العتاد المستهدف.

## 7. Transcoding Ladder
أنشئ مجموعة renditions مثل 1080p و720p و480p وفق المحتوى والجمهور. لا تنتج كل دقة ومعدل لكل فيديو دون حاجة. استخدم adaptive bitrate ladder مبنيًا على جودة مرئية متقاربة وكلفة مقبولة.

يمكن استخدام per-title encoding لتحليل تعقيد كل فيديو واختيار إعدادات مناسبة بدل ladder ثابتة.

## 8. Live Transcoding Pipeline
خط بث مباشر يحتاج معالجة مستمرة بزمن محدود. راقب ingest rate وtranscoder queue وsegment production. لا تسمح بتراكم queue دون حدود؛ إذا تجاوز التأخير الهدف، أوقف rendition غير أساسية أو انتقل إلى worker آخر وفق سياسة.

## 9. VOD Processing
لمحتوى الفيديو عند الطلب، يمكن معالجة الملف مسبقًا وإنتاج نسخ متعددة وthumbnails وcaptions. استخدم job states وretries وidempotency، واحفظ checksum وsource metadata. لا تجعل إعادة محاولة job تنشئ assets مكررة.

## 10. Packaging وSegments
HLS/DASH يحتاجان manifests وsegments متوافقة زمنيًا. اضبط segment duration وkeyframe alignment وaudio tracks وsubtitles. تحقق من أن manifest لا يشير إلى segments مفقودة أو غير مكتملة.

استخدم atomic publish: اكتب segment كاملًا ثم انشر مرجعه، ولا تجعل المشاهد يقرأ ملفًا أثناء كتابته.

## 11. Captions وAudio Processing
تعامل مع captions كمسار بيانات له timestamps وترميز لغة. راجع التزامن والدقة وإمكانية الوصول. افصل الصوت عن الفيديو عند الحاجة لإنتاج لغات أو bitrates مختلفة. لا تفقد metadata الخاصة باللغة والقناة.

## 12. Quality Measurement
استخدم VMAF أو PSNR أو SSIM كأدوات مقارنة، مع مراجعة بشرية عند المحتوى المهم. قس bitrate مقابل الجودة وfreeze وdropped frames. لا تجعل metric واحدة بديلًا عن تجربة المشاهد.

## 13. Pipeline Reliability
قسّم pipeline إلى jobs قابلة لإعادة المحاولة، مع status وprogress وworker heartbeat وdead-letter. استخدم temporary storage وحدودًا للملفات والوقت والذاكرة. نظف الملفات المؤقتة بعد النجاح أو الفشل وفق سياسة.

## 14. Security وFile Validation
تحقق من نوع الملف الحقيقي ومدة الفيديو وحجمه والـcontainer والـcodec. عالج الملفات في sandbox أو worker محدود الصلاحيات. لا تنفذ metadata أو scripts مضمنة. افحص dependencies والأدوات، وحدد timeouts لمنع ملفات تؤدي إلى استهلاك غير محدود.

## تطبيق عملي: Transcoding Ladder
خذ فيديو اختبار اصطناعيًا. أنتج 1080p و720p و480p بإعدادات bitrate وGOP موثقة. تحقق من توافق keyframes والـsegments والmanifest، وقارن الجودة والوقت وحجم الناتج. أعد job مرة ثانية وتأكد من عدم تكرار الأصول.

## معايير القبول
- codec وcontainer وpackaging محددة بوضوح.
- profiles/levels متوافقة مع الأجهزة المستهدفة.
- GOP وkeyframes متوافقة مع segment boundaries.
- transcoding ladder مبنية على قياس.
- manifests لا تشير إلى segments ناقصة.
- jobs idempotent وقابلة للاستئناف.
- جودة ووقت المعالجة والتكلفة مسجلة.
- الملفات تعالج ضمن حدود أمان وموارد.

## أسئلة تحقق ذاتي
1. ما الفرق بين codec وcontainer وpackaging؟
2. لماذا يجب محاذاة keyframes بين renditions؟
3. متى تفضل hardware encoding؟
4. كيف تمنع manifest من الإشارة إلى segment غير مكتمل؟
5. ما الفرق بين VMAF وPSNR وSSIM؟

**تنبيه نطاق:** هذا الكتاب لا يثبت وجود transcoding pipeline أو codecs محددة في خدمة Joker AI.

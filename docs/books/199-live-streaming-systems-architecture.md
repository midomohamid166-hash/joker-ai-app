# Book 199 — Live Streaming Systems Architecture

**المجال:** معمارية منصات البث المباشر من التقاط الفيديو حتى المشاهدة والتوزيع.  
**الهدف:** فهم مكونات منصة live streaming، واختيار مسار ingest والمعالجة والتغليف والتوزيع وفق latency والجودة والتكلفة.

## مخرجات التعلم
- تصميم ingest وmedia processing وorigin وCDN وplayer.
- التمييز بين live وnear-live وultra-low-latency.
- اختيار بروتوكولات ingest وdelivery.
- فهم transcoding وpackaging على مستوى المعمارية.
- إدارة البث والجلسات والصلاحيات.
- التعامل مع التأخير والانقطاع والتوسع.
- مراقبة جودة تجربة المشاهد.

## 1. خريطة المعمارية
مسار نموذجي:
1. Broadcaster يلتقط الصوت والصورة.
2. Encoder يضغط الوسائط.
3. Ingest endpoint يستقبل التدفق.
4. Media pipeline يتحقق ويحول ويقسم المحتوى.
5. Packager ينشئ HLS أو DASH أو صيغة مناسبة.
6. Origin يخزن segments وmanifests.
7. CDN يوزع المحتوى قرب المشاهدين.
8. Player يختار الجودة ويعيد التخزين المؤقت.
9. Control plane يدير القنوات والمستخدمين والمفاتيح والجدولة.

افصل control plane عن media plane. فشل واجهة الإدارة لا يجب أن يوقف بثًا جاريًا إذا أمكن.

## 2. متطلبات المنتج
حدد هل البث عام أم خاص، وهل يحتاج دردشة أو تسجيلًا أو إعادة مشاهدة، وعدد المشاهدين المتوقع، ومناطقهم، وأجهزة المشاهدة، وزمن التأخير المقبول، وجودة الصورة، وسياسة الاحتفاظ.

البث الرياضي التفاعلي قد يحتاج latency منخفضًا جدًا، بينما محاضرة أو حدث مسجل جزئيًا قد يقبل تأخيرًا أعلى مقابل توزيع أرخص وأكثر استقرارًا.

## 3. Ingest
يستقبل ingest التدفق من المذيع. من الخيارات الشائعة RTMP في بعض خطوط البث، وSRT للروابط غير المستقرة، وواجهات WHIP/WebRTC لبعض workflows الحديثة. القرار يعتمد على encoder ومزود الخدمة والـlatency والتشفير.

استخدم stream key قصير العمر أو قابلًا للتدوير، واربطه بقناة وصلاحية. لا تعرض stream key في الواجهة العامة أو السجلات.

## 4. Media Pipeline
قد تشمل pipeline التحقق من التدفق، واكتشاف codec، وتحويل الصوت، وإنتاج renditions، وإضافة captions، وإنشاء thumbnails. اجعل كل مرحلة قابلة للمراقبة والفشل الجزئي. لا تفترض أن كل ingest صالح أو أن كل codec مدعوم.

## 5. Live Protocols
HLS وMPEG-DASH يعتمدان على manifests وsegments، ويدعمان adaptive bitrate على نطاق واسع. Low-Latency HLS وLow-Latency DASH يقللان زمن الوصول باستخدام أجزاء أصغر وسلوك player مناسب. WebRTC يناسب تفاعلات آنية أكثر، لكنه يختلف في التوسع والتوزيع.

لا يوجد بروتوكول واحد يناسب كل منصة. قارن latency والجودة والتوافق مع الأجهزة وكلفة التشغيل.

## 6. Origin وCDN
Origin هو مصدر segments/manifests، وCDN يخزن ويوزع نسخًا قريبة من المشاهدين. يجب ضبط cache headers وTTL وcache key والتعامل مع live manifests التي تتغير باستمرار. لا تجعل CDN يخدم manifest قديمًا لمدة طويلة.

خطط لحالات cache miss وorigin failure وregional outage. استخدم حماية access token أو signed URL للمحتوى الخاص.

## 7. Player Architecture
Player يقرأ manifest، ويختار rendition حسب bandwidth وbuffer health، ويعالج reconnect وseek وaudio tracks وcaptions. اعرض حالة البث بوضوح: live، تأخر، reconnecting، انتهى، أو غير متاح.

لا تعرض شارة Live إذا كان المشاهد يشاهد محتوى متأخرًا عدة دقائق؛ اعرض تأخيرًا تقريبيًا عندما يكون ذلك مهمًا.

## 8. Latency Budget
زمن البث الكلي يتكون من capture وencode وingest وtranscode وpackaging وorigin/CDN وplayer buffer. قس كل مرحلة. تقليل buffer وحده قد يزيد rebuffering، فلا تحسن latency على حساب الاستقرار دون قياس.

حدد هدفًا لكل فئة: standard live، low latency، interactive. لا تعد المستخدم بزمن معين قبل قياسه من ingest إلى playback.

## 9. إدارة القنوات والجلسات
كل قناة لها owner وحالة وجدول ومفتاح بث وسياسة مشاهدة. حالات مثل scheduled وstarting وlive وending وarchived. تحقق من صلاحية broadcaster والمشاهد. امنع بدء بث مزدوج للقناة نفسها إلا إذا كان المنتج يدعم multi-source.

## 10. التوسع والتكلفة
تكلفة البث تتأثر بالـtranscoding وعدد renditions ومدة البث ومشاهدات CDN والـegress والتخزين. لا تنشئ renditions كثيرة بلا داعٍ. استخدم autoscaling للمعالجة وفق queue depth وingest count، مع حدود تكلفة.

## 11. Security وContent Protection
استخدم TLS، ومفاتيح ingest قابلة للتدوير، وsigned URLs أو tokens للمحتوى الخاص، ومعدلًا محدودًا لإنشاء القنوات. افصل صلاحيات broadcaster وmoderator وviewer. احمِ manifests والـorigin من الوصول المباشر عند الحاجة.

## 12. Reliability وFailover
راقب ingest health وtranscoder queue وsegment production وmanifest freshness وCDN errors وplayer rebuffering. عند فشل transcoder، قرر هل يعاد تشغيل المهمة أو ينتقل إلى worker آخر. لا تكرر نشر segment أو تسجيل broadcast event دون idempotency.

## 13. Monitoring وQoE
راقب startup time وrebuffer ratio وaverage bitrate وdropped frames وlive latency وplayback failures حسب الجهاز والمنطقة ومزود الشبكة. اجمع بيانات مجمعة تقلل الخصوصية. اربط metrics مع streamId داخلي لا مع بيانات شخصية مباشرة.

## تطبيق عملي: قناة بث تجريبية
صمم قناة اختبار بstream key مؤقت. مرر تدفقًا تجريبيًا إلى ingest، وأنشئ manifest وsegments، وشاهدها عبر player. افصل قياس ingest عن playback، واختبر توقف ingest ثم عودته. لا تستخدم بثًا عامًا أو مفتاحًا دائمًا في هذا التمرين.

## معايير القبول
- مخطط يوضح control plane وmedia plane.
- ingest key محدود وقابل للتدوير.
- manifests وsegments لها cache policy مناسبة.
- private stream محمي بتفويض.
- player يعرض حالات الانقطاع والتأخير.
- latency تقاس end-to-end.
- QoE metrics متاحة دون بيانات شخصية غير لازمة.
- التكلفة والسعة لهما حدود واضحة.

## أسئلة تحقق ذاتي
1. ما الفرق بين ingest وorigin وCDN؟
2. لماذا نفصل control plane عن media plane؟
3. ما مكونات latency budget؟
4. متى يناسب WebRTC ومتى يناسب HLS؟
5. كيف تمنع manifest قديمًا من البقاء في cache؟

**تنبيه نطاق:** هذا الكتاب يشرح معمارية البث ولا يثبت أن Joker AI يمتلك ingest أو CDN أو بثًا حيًا متصلًا.

# Book 200 — Real-Time Audio & Video Communication

**المجال:** هندسة اتصالات الصوت والفيديو الفورية داخل التطبيقات.  
**الهدف:** فهم مسار التقاط وترميز ونقل وتشغيل الوسائط التفاعلية، وتحسين الجودة والتأخير عبر شبكات متغيرة.

## مخرجات التعلم
- تصميم audio/video pipeline من الالتقاط إلى التشغيل.
- فهم codecs وsampling وframe rates وbitrate.
- إدارة jitter buffers وpacket loss وcongestion.
- مزامنة الصوت والصورة.
- فهم echo cancellation وnoise suppression.
- التعامل مع الشبكات والأجهزة والأذونات.
- قياس QoE وحماية الخصوصية.

## 1. بنية الاتصال الفوري
يتكون المسار من capture device، وmedia processing، وencoder، وtransport، وreceiver، وjitter buffer، وdecoder، وrender/output. أي تأخير في مرحلة يضاف إلى التجربة النهائية. افصل signaling/control عن media transport.

حدد هل المنتج مكالمة فردية أو غرفة جماعية أو بثًا تفاعليًا؛ لكل نموذج متطلبات مختلفة.

## 2. Audio Capture
اختَر sample rate وchannel count وsample format وفق الجهاز والجودة المطلوبة. تعامل مع اختيار microphone وBluetooth headset وتبديل جهاز الإدخال أثناء المكالمة. لا تبدأ التسجيل قبل إذن المستخدم، وأوقف capture عند انتهاء الجلسة.

## 3. Audio Codecs
Opus شائع في الاتصالات التفاعلية لمرونته عبر معدلات مختلفة. PCM غير مضغوط ويحتاج bandwidth أكبر، بينما codecs أخرى قد تناسب بيئات محددة. قارن bitrate وlatency وجودة الصوت والتوافق مع الأجهزة.

لا تثبت codec واحدًا دون اختبار على الشبكات الضعيفة والأجهزة المستهدفة.

## 4. Video Capture وFrame Rate
اضبط resolution وframe rate حسب bandwidth والقدرة والمنتج. الفيديو المتحرك يحتاج معدل إطارات أعلى من عرض شرائح ثابتة. راعِ حرارة الجهاز واستهلاك البطارية، وتبديل الكاميرا والاتجاه والإضاءة.

## 5. Video Codecs
H.264 واسع التوافق، وVP8/VP9 وAV1 خيارات أخرى حسب الأجهزة والمكتبات. الترميز قد يكون hardware accelerated أو software. قِس encode/decode time وbitrate وquality مقابل استهلاك الطاقة.

## 6. Latency Budget
زمن الاتصال يشمل capture، وencode، وnetwork transit، وjitter buffer، وdecode، وrender. خفض كل buffer قد يقلل التأخير لكنه يزيد تقطع الصوت والصورة. حدد ميزانية لكل مرحلة، وراقب p95/p99 لا المتوسط فقط.

## 7. Jitter Buffer وPacket Loss
jitter buffer يعيد ترتيب وصول الحزم ويعوض اختلاف التوقيت، لكنه يضيف تأخيرًا. عند فقد الحزم، قد تستخدم تقنيات packet loss concealment أو FEC أو retransmission وفق البروتوكول والوقت المتاح. لا تعِد إرسال حزمة قديمة إذا وصلت بعد أن انتهت فائدتها التفاعلية.

## 8. Echo وNoise
Echo cancellation يقلل رجوع صوت السماعة إلى الميكروفون، وnoise suppression يقلل الضجيج، وautomatic gain control يوازن مستوى الصوت. اختبرها مع سماعات وأجهزة مختلفة؛ المعالجة الزائدة قد تشوه الصوت.

## 9. Audio/Video Synchronization
اربط timestamps بمصدر ساعة متسق، وراعِ clock drift بين الأجهزة. عند تأخر الفيديو عن الصوت، لا تعالج ذلك بقفزات غير متوقعة. استخدم buffering وتعديل timing ضمن حدود معروفة.

## 10. Congestion Control وAdaptive Bitrate
راقب bandwidth المتاح وفقد الحزم وRTT. خفّض bitrate أو resolution أو frame rate تدريجيًا عند ازدحام الشبكة، ثم ارفعها عند استقرار الاتصال. لا تتفاعل مع spike واحدة بتغييرات متكررة؛ استخدم smoothing وhysteresis.

## 11. Multi-Party Communication
في P2P يزيد عدد التدفقات مع المشاركين. SFU يوجه تدفقات المشاركين، وقد يختار العميل الطبقة المناسبة. MCU يمزج الصوت والفيديو مركزيًا. اختر وفق العدد والتكلفة والقدرة على التسجيل والإشراف.

## 12. Device وOS Behavior
تتعامل المنصات مع audio focus وinterruptions والمكالمات الهاتفية والبلوتوث والميكروفون في الخلفية بطرق مختلفة. اختبر foreground/background وscreen lock وpermission changes. لا تفترض أن WebView يستطيع الحفاظ على media capture عند إغلاق الشاشة.

## 13. Security وPrivacy
استخدم تشفير النقل والتحقق من هوية المشاركين وصلاحيات الغرفة. لا تكشف مفاتيح media طويلة العمر. لا تسجل المكالمات دون موافقة وسياسة احتفاظ. وضح للمستخدم متى يكون الميكروفون أو الكاميرا نشطًا.

## 14. QoE Monitoring
راقب audio packet loss وjitter وRTT وconcealment وvideo bitrate وframe drops وfreeze duration وtime-to-first-frame. قس النجاح حسب نوع الجهاز والمنطقة والشبكة. لا تجمع محتوى الصوت أو الفيديو لأغراض القياس؛ استخدم metrics مجمعة.

## تطبيق عملي: مكالمة اختبار
أنشئ اتصالًا بين جهازين اختباريين. قس زمن بدء الصوت والفيديو، وأدخل jitter وفقدًا اصطناعيًا، وبدّل شبكة أحد الجهازين، وبدّل جهاز الصوت. تحقق من استمرار المكالمة أو إعادة الاتصال مع حالة UI واضحة.

## معايير القبول
- المستخدم يمنح إذن capture بوضوح.
- audio/video timestamps متناسقة.
- jitter buffer لا يسبب تأخيرًا غير محدود.
- adaptive bitrate يستجيب للشبكة دون تذبذب حاد.
- تبديل الأجهزة والانقطاعات لها معالجة واضحة.
- QoE metrics لا تحتوي محتوى وسائط.
- التسجيل والاحتفاظ يتطلبان سياسة وموافقة.

## أسئلة تحقق ذاتي
1. ما المراحل التي تدخل في end-to-end latency؟
2. لماذا لا يمكن خفض jitter buffer إلى صفر؟
3. ما الفرق بين FEC وretransmission؟
4. كيف توازن adaptive bitrate بين الجودة والاستقرار؟
5. لماذا يجب أن يتوقف capture عند مغادرة الجلسة؟

**تنبيه نطاق:** هذا الكتاب مرجع وسائط فورية ولا يثبت أن التطبيق يدعم مكالمات حقيقية أو جودة محددة.

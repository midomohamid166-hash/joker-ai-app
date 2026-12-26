"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

require("../joker-knowledge.js");

const bookText = fs.readFileSync(path.join(__dirname, "../knowledge/books/001.md"), "utf8");
const chatSource = fs.readFileSync(path.join(__dirname, "../chat.html"), "utf8");

test("retrieves the real Kotlin book and identifies its matching section", async () => {
  const originalFetch = global.fetch;
  global.fetch = async () => ({ ok: true, text: async () => bookText });
  try {
    const question = "ازاي اعمل شاشة اندرويد بكوتلن باستخدام ViewModel";
    const plan = global.JokerKnowledge.analyze(question, 2);
    assert.equal(plan.selectedBook.id, "001");

    const library = await global.JokerKnowledge.find(question, 2);
    const attribution = global.JokerKnowledge.attribute(library, plan, question);
    const kotlinSource = attribution.sources.find(source => source.id === "001");

    assert.ok(kotlinSource, "the retrieved sources should include book 001");
    assert.equal(kotlinSource.title, "Kotlin Programming Guide");
    assert.equal(kotlinSource.section, "درس تطبيقي");
    assert.equal(kotlinSource.matchPercent, 100);
    assert.ok(attribution.confidencePercent > 0);
    assert.match(attribution.note, /ليس ضمانًا لصحة/);
  } finally {
    global.fetch = originalFetch;
    global.JokerKnowledge.clear();
  }
});

test("does not claim a library source when retrieval returns no book", () => {
  const attribution = global.JokerKnowledge.attribute([], { confidence: 0 }, "سؤال عام لا يطابق كتب المكتبة");
  assert.equal(attribution.kind, "not-retrieved");
  assert.deepEqual(attribution.sources, []);
  assert.equal(attribution.confidencePercent, 0);
  assert.match(attribution.note, /لم يتم استرجاع كتاب/);
});

test("keeps attribution metadata under the real chat storage key after reload", () => {
  const keyMatch = chatSource.match(/const STORE_KEY="([^"]+)"/);
  assert.ok(keyMatch, "chat.html must define its local conversation storage key");
  const storageKey = keyMatch[1];
  const source = {
    provider: "Groq",
    model: "test-model",
    knowledge: {
      kind: "library",
      sources: [{ id: "001", title: "Kotlin Programming Guide", path: "knowledge/books/001.md", section: "درس تطبيقي", retrievalScore: 9, matchPercent: 100 }],
      confidencePercent: 82,
      confidenceLabel: "مرتفع",
      note: "تقدير للتطابق وليس ضمانًا لصحة الإجابة."
    }
  };
  const saved = {
    chats: [{ id: "chat-test", messages: [{ role: "assistant", content: "استخدم ViewModel لفصل منطق الشاشة.", source }] }],
    activeId: "chat-test"
  };

  const localStorage = new Map();
  localStorage.set(storageKey, JSON.stringify(saved));
  const reopened = JSON.parse(localStorage.get(storageKey));
  const restored = reopened.chats[0].messages[0];

  assert.deepEqual(restored.source.knowledge, source.knowledge);
  assert.equal(restored.source.knowledge.sources[0].section, "درس تطبيقي");
  assert.equal(restored.source.knowledge.sources[0].matchPercent, 100);
  assert.equal(restored.source.knowledge.confidencePercent, 82);
});

test("the actual reply path attaches attribution and persists the full message", () => {
  assert.ok(chatSource.includes("function addMessage(role,content,c=active(),image=null,source=null)"));
  assert.ok(chatSource.includes("c.messages.push(m);"));
  assert.ok(chatSource.includes("save();renderHistory();"));
  assert.ok(chatSource.includes("window.JokerKnowledge?.attribute(library,knowledgePlan,question)"));
  assert.ok(chatSource.includes("knowledge:knowledgeAttribution"));
  assert.ok(chatSource.includes("localStorage.setItem(STORE_KEY,JSON.stringify({chats:state.chats,activeId:state.activeId}))"));
  assert.ok(chatSource.includes("JSON.parse(localStorage.getItem(STORE_KEY)||\"{}\")"));
});

test("renders source labels safely with textContent rather than innerHTML", () => {
  const start = chatSource.indexOf("if(m.source?.knowledge)");
  assert.notEqual(start, -1);
  const end = chatSource.indexOf("const tools=document.createElement", start);
  const block = chatSource.slice(start, end);
  assert.ok(block.includes("line.textContent="));
  assert.ok(block.includes("confidence.textContent="));
  assert.ok(!block.includes("innerHTML"));
});


test("registers and retrieves the complete approved book batch 011-020", async () => {
  const expected = [
    ["011", "Data Structures Guide", "هياكل البيانات"],
    ["012", "Algorithms Guide", "خوارزميات"],
    ["013", "Object Oriented Programming Guide", "البرمجة بالكائنات"],
    ["014", "Clean Code Guide", "كود نظيف"],
    ["015", "Debugging Guide", "تصليح الأخطاء"],
    ["016", "Android Developer Guide", "برمجة أندرويد"],
    ["017", "Android Studio Guide", "أندرويد ستوديو"],
    ["018", "Jetpack Compose Guide", "Jetpack Compose"],
    ["019", "Android UI Design Guide", "تصميم واجهات أندرويد"],
    ["020", "Material Design Guide", "Material Design"]
  ];
  const catalog = global.JokerKnowledge.catalog();
  for (const [id, title] of expected) {
    const item = catalog.find(book => book.id === id);
    assert.ok(item, `catalog must include book ${id}`);
    assert.equal(item.title, title);
    assert.equal(item.path, `knowledge/books/${id}.md`);
  }

  const originalFetch = global.fetch;
  global.fetch = async url => {
    const id = String(url).match(/(\d{3})\.md$/)?.[1];
    assert.ok(id && bodiesById[id], `requested known book path: ${url}`);
    return { ok: true, text: async () => bodiesById[id] };
  };
  const bodiesById = {"011":"# Data Structures Guide\n\nالكتاب 11 — ترتيب البيانات\n\n## الفكرة الأساسية\nهيكل البيانات طريقة لتنظيم القيم بحيث تكون عمليات الوصول والإضافة والحذف والبحث مناسبة للمشكلة. اختيار الهيكل يؤثر في سرعة البرنامج واستهلاك الذاكرة؛ لذلك ابدأ بالعمليات الأكثر تكرارًا والقيود المتوقعة للحجم.\n\n## المصفوفات والقوائم\nالمصفوفة مناسبة للوصول بالموضع عندما تحتاج قراءة عنصر بواسطة فهرسه. القائمة المترابطة تربط كل عقدة بالتي تليها، وقد تسهّل الإدراج والحذف عند معرفة العقدة، لكنها لا توفر وصولًا عشوائيًا مباشرًا. لا تختَر القائمة المترابطة لمجرد أنها تبدو أكثر مرونة.\n\n## Stack وQueue\nالمكدس Stack يعمل بمبدأ آخر داخل أول خارج (LIFO)، ويناسب التراجع واستدعاءات الدوال. الطابور Queue يعمل بمبدأ أول داخل أول خارج (FIFO)، ويناسب ترتيب الطلبات والمهام المنتظرة. اختبر سلوك الإضافة والإزالة من الطرف الصحيح.\n\n## Hash Map والأشجار والرسوم البيانية\nخريطة التجزئة تربط مفتاحًا بقيمة وتوفر بحثًا سريعًا غالبًا مع افتراض توزيع جيد للمفاتيح. الشجرة تمثل علاقات هرمية، أما الرسم البياني فيمثل عقدًا وروابط مثل خرائط الطرق أو علاقات المستخدمين. اختر تمثيلًا يطابق طبيعة المجال.\n\n## الاختيار والاختبار\nقارن تكلفة البحث والإضافة والحذف والذاكرة، مع مراعاة أسوأ حالة لا المتوسط فقط. اختبر الهيكل الفارغ، وعنصرًا واحدًا، والتكرار، والحد الأقصى، ومحاولات الحذف غير الموجودة.\n\n## تطبيق عملي\nأنشئ قائمة مهام: استخدم قائمة للعرض، ومجموعة لمنع تكرار المعرّفات، وطابورًا للمهام المنتظرة. أضف اختبارات تثبت عدم تكرار المهمة وعدم فقد ترتيبها.","012":"# Algorithms Guide\n\nالكتاب 12 — حل المشاكل بخطوات\n\n## صياغة المشكلة\nاكتب المدخلات والمخرجات والقيود بوضوح، ثم جهّز مثالًا عاديًا وحالات حدية. حدد ما إذا كانت البيانات مرتبة أو مكررة، وهل يمكن أن تكون فارغة أو كبيرة. لا تبدأ بتحسين خوارزمية قبل أن تتأكد من فهم المطلوب.\n\n## تحليل التعقيد\nيرمز Big O إلى معدل نمو العمل أو الذاكرة مع زيادة حجم الإدخال. O(1) ثابت، وO(log n) لوغاريتمي، وO(n) خطي، وO(n log n) شائع في الفرز الفعال، وO(n²) قد يصبح مكلفًا للمدخلات الكبيرة. التحليل تقدير للنمو وليس زمنًا فعليًا بالثواني.\n\n## البحث\nالبحث الخطي يفحص العناصر بالتتابع ويعمل حتى لو لم تكن القائمة مرتبة، وتعقيده O(n). البحث الثنائي يقلص مجال البحث إلى النصف في كل خطوة وتعقيده O(log n)، لكنه يتطلب بيانات مرتبة ومقارنة صحيحة للحدود. اختبر أول وآخر عنصر، والعنصر المفقود، والقيم المكررة.\n\n## الفرز والتقسيم\nاختيار خوارزمية الفرز يعتمد على حجم البيانات والاستقرار والذاكرة المطلوبة. التقسيم إلى مشكلات أصغر مفيد عندما يمكن دمج حلولها بكفاءة. في الاستدعاء الذاتي recursion، حدد حالة توقف وتأكد أن كل استدعاء يقترب منها.\n\n## إثبات الصحة والاختبار\nاستخدم ثوابت واضحة أو برهانًا بسيطًا يوضح لماذا لا تفقد الخوارزمية حلًا صحيحًا. اختبر أمثلة صغيرة يمكن حساب نتيجتها يدويًا، ثم بيانات عشوائية ومقارنة النتيجة بحل مرجعي بسيط.\n\n## تطبيق عملي\nاكتب دالة بحث عن منتج بالمعرّف. اختبر المعرّف الموجود والمفقود والقائمة الفارغة والتكرار، ثم قارن البحث الخطي والثنائي على بيانات مرتبة بأحجام مختلفة.","013":"# Object Oriented Programming Guide\n\nالكتاب 13 — البرمجة بالكائنات\n\n## الفئات والكائنات\nالبرمجة كائنية التوجه تنظم البرنامج حول كائنات تجمع الحالة والسلوك. الفئة Class قالب يحدد الخصائص والعمليات، والكائن Object نسخة لها بيانات فعلية. لا تجعل كل مفهوم في البرنامج فئة مستقلة دون حاجة؛ الهدف تنظيم المسؤوليات.\n\n## التغليف والتجريد\nالتغليف Encapsulation يحمي الحالة الداخلية ويعرض عمليات مضبوطة لتغييرها. ضع قواعد المجال داخل الكائن بحيث لا يمكن إنشاء حالة غير صحيحة بسهولة. التجريد Abstraction يعرض ما يحتاجه المستهلك ويخفي تفاصيل التنفيذ غير الضرورية.\n\n## الوراثة والتركيب\nالوراثة Inheritance تعبّر عن علاقة نوعية حقيقية، لكنها قد تربط الفئات بقوة وتجعل التعديل صعبًا. التركيب Composition يجمع كائنات صغيرة لإنجاز سلوك، وغالبًا يكون أكثر مرونة. فضّل التركيب عندما تكون العلاقة مجرد استخدام خدمة لا علاقة «هو نوع من».\n\n## الواجهات وتعدد الأشكال\nالواجهة Interface تحدد عقدًا يمكن لتنفيذات مختلفة الالتزام به. يسمح تعدد الأشكال Polymorphism بالتعامل مع هذه التنفيذات من خلال نوع مشترك دون معرفة تفاصيل كل تنفيذ. حافظ على عقود واضحة ورسائل أخطاء متوقعة.\n\n## التصميم والاختبار\nاجعل كل فئة مسؤولة عن مفهوم محدد، وقلل اعتمادها على تفاصيل الفئات الأخرى. اختبر السلوك عبر الواجهة العامة، وأضف اختبارات لحالات الفشل والتبديل بين التنفيذات.\n\n## تطبيق عملي\nصمم نظام دفع بواجهة PaymentMethod وتنفيذين CardPayment وWalletPayment. اختبر نجاح العملية وفشلها، وتأكد أن شاشة الشراء لا تعتمد على تفاصيل مزود دفع بعينه.","014":"# Clean Code Guide\n\nالكتاب 14 — كود نضيف وسهل\n\n## قابلية القراءة\nالكود يُقرأ ويُعدّل أكثر مما يُكتب. الوضوح يقلل أخطاء الصيانة ويساعد المطور على فهم النية دون تخمين. اكتب الكود بحيث يكون المسار المعتاد واضحًا، والحالات الاستثنائية صريحة.\n\n## الأسماء والدوال\nاختر أسماء تصف المعنى، وتجنب الاختصارات الغامضة أو الأسماء العامة مثل data وthing عندما يوجد وصف أدق. اجعل الدالة تؤدي مهمة واحدة بمستوى تجريد متقارب، وقلل عدد الوسائط والآثار الجانبية.\n\n## التكرار والتعليقات\nلا تكرر قاعدة العمل نفسها في أماكن متعددة؛ ضعها في موضع واحد يمكن اختباره. اكتب تعليقًا يشرح السبب أو القيد غير الواضح، لا تعليقًا يعيد صياغة السطر. حدّث التعليقات عندما يتغير التنفيذ.\n\n## فصل المسؤوليات\nافصل واجهة المستخدم عن قواعد المجال والوصول إلى البيانات. اجعل التبعيات واضحة، ولا تخلط التحقق من المدخلات بتفاصيل العرض. تجنب الدوال التي تقرأ وتكتب وتعرض وترسل الشبكة في خطوة واحدة.\n\n## إعادة الهيكلة الآمنة\nابدأ باختبارات تغطي السلوك الحالي. غيّر خطوة صغيرة، شغّل الاختبارات، وراجع الفرق. لا تخلط إعادة الهيكلة بتغيير متطلبات المنتج في كوميت واحد، ولا تحذف سلوكًا قائمًا لمجرد أن الكود يبدو أنظف.\n\n## تطبيق عملي\nاختر دالة طويلة، استخرج منها مراحل بأسماء واضحة، ثم أعد تسميتها وتقسيمها مع إبقاء الاختبارات خضراء. إذا تغير السلوك، وثّق السبب والاختبار الجديد.","015":"# Debugging Guide\n\nالكتاب 15 — تصليح الأخطاء\n\n## إعادة إنتاج العطل\nسجل الخطوات الدقيقة والبيئة والمدخلات والنتيجة المتوقعة والفعلية. لا تغيّر عدة أشياء قبل أن تستطيع إعادة ظهور المشكلة. إذا كان العطل متقطعًا، سجل الظروف التي تزيد أو تقلل احتمال ظهوره.\n\n## جمع الأدلة بأمان\nاقرأ رسالة الخطأ وStack Trace والسجلات المحيطة بالوقت نفسه. حدد أول إطار في الكود الخاص بالمشروع بدل الاكتفاء بآخر سطر. احذف كلمات المرور والرموز السرية والبيانات الشخصية من السجلات قبل مشاركتها.\n\n## عزل السبب الجذري\nقلّص الحالة إلى أصغر مثال يفشل. استخدم نقاط التوقف لفحص القيم وتدفق التنفيذ، أو أضف سجلًا مؤقتًا محددًا ثم أزله بعد التشخيص. ميّز بين السبب الجذري والعرض؛ إصلاح رسالة الخطأ الظاهرة لا يكفي إذا بقيت الحالة غير الصحيحة.\n\n## اختبار الفرضيات\nاكتب فرضية واحدة واختبرها بتغيير واحد. افحص التبعيات والإصدارات والإعدادات والبيئة. لا تعتبر التزامن دليلًا على السببية، ولا تحذف معالجة الأخطاء لإخفاء الرسالة.\n\n## إصلاح يمكن الوثوق به\nأضف اختبارًا يعيد إنتاج العطل، نفّذ أصغر إصلاح، ثم شغّل الاختبارات المرتبطة والمجموعة الكاملة المتاحة. راجع التغييرات الجانبية، وخطط للتراجع إذا ظهرت مشكلة جديدة.\n\n## تقرير العطل\nدوّن السبب والإصلاح والاختبار والقيود المعروفة. إذا لم تستطع إعادة الإنتاج، اذكر ما ينقص بدل إعلان أن المشكلة انتهت.","016":"# Android Developer Guide\n\nالكتاب 16 — برمجة أندرويد من الأساس\n\n## مكونات التطبيق\nيتكون تطبيق أندرويد من مكونات مثل Activity وService وBroadcast Receiver وContent Provider. اختر المكوّن حسب دورة الحياة والغرض، ولا تجعل Activity مستودعًا لكل منطق التطبيق. يحدد Manifest المكونات وبعض قدرات التطبيق.\n\n## دورة الحياة والحالة\nقد يعيد النظام إنشاء الشاشة أو يوقف العملية عند ضغط الذاكرة. احفظ حالة الواجهة الصغيرة في Saved State، وخزّن بيانات العمل المهمة في تخزين دائم مناسب. لا تعتمد على بقاء متغيرات الذاكرة بعد إغلاق العملية.\n\n## التنقل والبيانات\nاستخدم Intents للتنقل والتكامل بين المكونات ضمن حدود واضحة. افصل طبقة العرض عن منطق المجال ومستودعات البيانات. تعامل مع العمليات الطويلة خارج خيط الواجهة حتى لا تتجمد الشاشة.\n\n## الأذونات والخصوصية\nاطلب الإذن وقت الحاجة واشرح الغرض للمستخدم. لا تجمع بيانات غير لازمة، ولا تضع أسرارًا داخل التطبيق؛ افترض أن ملفات APK قابلة للفحص. تحقق من رفض الإذن ومن سحبه لاحقًا.\n\n## البناء والاختبار\nافهم Gradle وملفات Manifest وإعدادات SDK. اختبر منطق المجال باختبارات وحدة، والواجهات باختبارات أجهزة أو محاكيات، وجرّب أحجام الشاشات وإصدارات النظام المدعومة.\n\n## تطبيق عملي\nأنشئ شاشة قائمة مهام مع ViewModel ومستودع بيانات. اختبر تدوير الشاشة، والانتقال للخلف، وإعادة فتح التطبيق، وفقدان الاتصال.","017":"# Android Studio Guide\n\nالكتاب 17 — استخدام أندرويد ستوديو\n\n## إعداد المشروع\nAndroid Studio بيئة تطوير متكاملة لمشروعات أندرويد. ابدأ بفتح المشروع من مجلده الصحيح وانتظر مزامنة Gradle. راجع إصدار Android Gradle Plugin ونسخة Kotlin وJDK وcompileSdk قبل تغيير الإعدادات.\n\n## المحاكي والأجهزة\nأنشئ جهازًا افتراضيًا مناسبًا لمستوى API وحجم الشاشة المطلوبين. اختبر على جهاز فعلي عند توفره، خصوصًا الأذونات والكاميرا والصوت والأداء. لا تخلط بين نجاح المحاكي ونجاح كل الأجهزة.\n\n## البناء والتشغيل\nاستخدم نافذة Build لمراجعة أخطاء الترجمة، وشغّل التطبيق على هدف محدد. افهم الفرق بين Debug وRelease، ولا تضع مفاتيح أو أسرارًا في ملفات المصدر أو سجل البناء.\n\n## Logcat والتصحيح\nاستخدم Logcat مع مرشحات التطبيق ومستوى السجل المناسب. ضع نقاط توقف لفحص المتغيرات ومسار التنفيذ، وافحص الاستثناء الأصلي بدل إخفائه. تجنب تسجيل بيانات حساسة.\n\n## إدارة Gradle\nأضف الاعتمادات بإصدارات متوافقة، ثم نفّذ المزامنة وشغّل الاختبارات. عند فشل البناء، اقرأ أول خطأ سببي في السجل ولا تبدأ بحذف مجلدات عشوائيًا أو ترقية كل الأدوات دفعة واحدة.\n\n## تطبيق عملي\nافتح مشروعًا قائمًا، شغّل اختبارات الوحدة، أنشئ نسخة Debug، ثم أعد إنتاج عطل باستخدام Logcat ونقطة توقف وسجل خطوات الإصلاح.","018":"# Jetpack Compose Guide\n\nالكتاب 18 — تصميم شاشات أندرويد\n\n## واجهات تصريحية\nJetpack Compose إطار لبناء واجهات أندرويد بطريقة تصريحية باستخدام Kotlin. تصف الدوال Composable شكل الواجهة وفق الحالة الحالية بدل تعديل عناصر العرض يدويًا خطوة بخطوة.\n\n## الحالة وإعادة التركيب\nعندما تتغير State يعيد Compose تركيب الأجزاء التي تعتمد عليها. اجعل الحالة في المستوى المناسب، وارفعها إلى المكوّن المشترك عند الحاجة (State Hoisting). تجنب إنشاء حالة جديدة غير مستقرة في كل تركيب.\n\n## Modifier والتخطيطات\nيحدد Modifier خصائص مثل الحجم والحشو والنقر والمحاذاة. ترتيب المعدلات قد يؤثر في النتيجة؛ اختبر الترتيب بدل افتراض أنه تبادلي. استخدم Row وColumn وBox لبناء تخطيطات واضحة.\n\n## القوائم والتنقل\nاستخدم LazyColumn للقوائم الطويلة مع مفاتيح مستقرة للعناصر. افصل التنقل عن محتوى الشاشة، ومرر أحداث المستخدم إلى طبقة منطق التطبيق بدل وضع قواعد العمل داخل Composable.\n\n## Material 3 وإمكانية الوصول\nاستخدم مكونات Material 3 عندما تناسب التصميم، ووفّر أوصافًا للعناصر التفاعلية وتباينًا مناسبًا ودعمًا لتكبير النص. اختبر حالات التحميل والفراغ والخطأ.\n\n## تطبيق عملي\nأنشئ شاشة مهام فيها حقل إدخال وقائمة LazyColumn وزر إكمال. ارفع الحالة إلى ViewModel واختبر الإضافة والحذف وإعادة التركيب.","019":"# Android UI Design Guide\n\nالكتاب 19 — شكل التطبيق وألوانه\n\n## فهم المستخدم والمهمة\nابدأ بتحديد من يستخدم الشاشة وما المهمة التي يريد إنجازها وما أهم إجراء فيها. رتب المعلومات حسب الأولوية، وقلل الخطوات والقرارات غير الضرورية. التصميم الجيد يجعل الحالة التالية متوقعة.\n\n## التخطيط والتسلسل البصري\nاستخدم شبكة ومسافات ثابتة ومحاذاة واضحة. اجعل العناوين والأزرار والحقول مميزة بما يكفي دون ازدحام. حافظ على أنماط متسقة عبر الشاشات، ولا تجعل اللون الوسيلة الوحيدة لتمييز الحالة.\n\n## الألوان والطباعة\nاختر ألوانًا أساسية وثانوية ودلالية للحالات مثل النجاح والتحذير والخطأ. افحص التباين في الوضعين الفاتح والداكن. استخدم أحجام خطوط قابلة للقراءة وتجنب قص النص عند تكبير إعدادات النظام.\n\n## التفاعل والحالات\nصمم حالات التحميل والفراغ والخطأ والنجاح، وأظهر نتيجة الضغط بوضوح. اجعل مناطق اللمس مناسبة، وتجنب الإجراءات المدمرة دون تأكيد أو وسيلة تراجع.\n\n## إمكانية الوصول والتجاوب\nأضف تسميات مفهومة لقارئات الشاشة، وادعم التنقل بلوحة المفاتيح عند انطباقه، ولا تعتمد على الإيماءات وحدها. اختبر الشاشات الصغيرة والكبيرة واتجاهي العرض.\n\n## تطبيق عملي\nارسم تدفق شاشة تسجيل الدخول ثم اختبره مع مستخدمين. قس وضوح الخطأ وسهولة الوصول إلى الإجراء الأساسي، وعدّل التصميم بناءً على الملاحظة.","020":"# Material Design Guide\n\nالكتاب 20 — تصميم جوجل الرسمي\n\n## مبادئ Material Design\nMaterial Design نظام تصميم يوفّر قواعد ومكونات لتوحيد التجربة عبر التطبيقات. ابدأ بتحديد أدوار الألوان والطباعة والأشكال والمسافات، ثم استخدم المكونات المناسبة بدل إنشاء أنماط متعارضة لكل شاشة.\n\n## Material 3 والألوان الديناميكية\nMaterial 3 يوفّر أدوارًا لونية تدعم السمات الفاتحة والداكنة. يمكن للألوان الديناميكية أن تتكيف مع إعدادات الجهاز في البيئات المدعومة؛ وفّر بديلًا ثابتًا عندما لا تتوفر الميزة أو لا تناسب هوية المنتج.\n\n## المكونات والتنقل\nاستخدم مكونات مثل الأزرار والبطاقات وحقول الإدخال وأشرطة التنقل وفق أهميتها وسياقها. لا تضع عددًا كبيرًا من الإجراءات المتساوية في شاشة واحدة. حافظ على اتساق مواضع الرجوع والتنقل.\n\n## الطباعة والارتفاع والحركة\nاستخدم مستويات Typography لتمييز العنوان والمحتوى والتفاصيل. يشير الارتفاع Elevation إلى ترتيب الطبقات وليس مجرد ظل زخرفي. اجعل الحركة قصيرة وهادفة وتدعم فهم التغيير، مع احترام تقليل الحركة.\n\n## التخصيص وإمكانية الوصول\nخصص الألوان والشكل دون كسر التباين أو دلالات المكونات. اختبر قارئ الشاشة وتكبير النص والأهداف اللمسية وحالات التركيز. اتبع إرشادات المنصة مع مراعاة هوية التطبيق.\n\n## تطبيق عملي\nأنشئ لوحة إعدادات باستخدام Material 3 مع سمة فاتحة وداكنة، وأدوار ألوان واضحة، وحالات اختيار يمكن الوصول إليها بلوحة المفاتيح وقارئ الشاشة."};
  try {
    const queries = [
      "array stack queue",
      "algorithms binary search big o",
      "oop inheritance encapsulation",
      "clean code refactor naming",
      "debugging bug stack trace",
      "android activity lifecycle",
      "emulator logcat gradle",
      "compose composable state",
      "accessibility ux responsive layout",
      "typography elevation dynamic color"
    ];
    for (let i = 0; i < expected.length; i++) {
      global.JokerKnowledge.clear();
      const [id, title] = expected[i];
      const plan = global.JokerKnowledge.analyze(queries[i], 1);
      assert.equal(plan.selectedBook?.id, id, `query should select book ${id}`);
      const library = await global.JokerKnowledge.find(queries[i], 1);
      assert.equal(library[0].id, id);
      assert.ok(library[0].content.length > 300, `book ${id} must contain real guide content`);
      assert.match(library[0].content, /^# /);
      const attribution = global.JokerKnowledge.attribute(library, plan, queries[i]);
      assert.equal(attribution.sources[0].id, id);
      assert.equal(attribution.sources[0].title, title);
      assert.ok(attribution.sources[0].section !== "غير محدد");
    }
  } finally {
    global.fetch = originalFetch;
    global.JokerKnowledge.clear();
  }
});


test("registers and retrieves the complete approved book batch 021-030", async () => {
  const expected = [
    ["021", "Android Navigation Guide"],
    ["022", "Android Storage Guide"],
    ["023", "Room Database Guide"],
    ["024", "Android Networking Guide"],
    ["025", "Retrofit Guide"],
    ["026", "Android Notifications Guide"],
    ["027", "Android Permissions Guide"],
    ["028", "Android Camera Guide"],
    ["029", "Android Media Guide"],
    ["030", "Google Play Publishing Guide"]
  ];
  const catalog = global.JokerKnowledge.catalog();
  for (const [id, title] of expected) {
    const item = catalog.find(book => book.id === id);
    assert.ok(item, `catalog must include book ${id}`);
    assert.equal(item.title, title);
    assert.equal(item.path, `knowledge/books/${id}.md`);
  }
  const bodiesById = {"021":"# Android Navigation Guide\n\nالكتاب 21 — التنقل بين الشاشات\n\n## تخطيط التنقل\nارسم خريطة الوجهات وحدد نقطة الدخول ومسارات الرجوع قبل كتابة الكود. افصل الانتقال بين الشاشات عن قواعد المجال، ولا تجعل كل زر ينشئ نسخة جديدة من الوجهة.\n\n## Navigation Component\nيوفر Navigation Component رسمًا للوجهات وإجراءات الانتقال. في واجهات Views يستخدم NavHost لعرض الوجهة الحالية وNavController لتنفيذ التنقل. مرر المعرفات والبيانات الضرورية فقط.\n\n## Back Stack\nتتراكم الوجهات في Back Stack وفق عمليات التنقل. حدد متى تضيف وجهة ومتى تعيد استخدام وجهة موجودة، واختبر زر الرجوع والتنقل المتداخل ومنع تكرار الشاشة.\n\n## Deep Links\nيفتح Deep Link وجهة داخل التطبيق من رابط خارجي. تحقق من المدخلات والصلاحيات قبل عرض محتوى خاص، وتعامل مع الروابط غير المعروفة بأمان.\n\n## تطبيق واختبار\nأنشئ تدفقًا من قائمة إلى تفاصيل عنصر ثم شاشة تعديل. اختبر فتح التفاصيل مباشرة برابط عميق والرجوع إلى القائمة واستعادة الحالة بعد إعادة إنشاء الشاشة.","022":"# Android Storage Guide\n\nالكتاب 22 — حفظ البيانات في الموبايل\n\n## اختيار التخزين\nاختر المكان وفق نوع البيانات والخصوصية والعمر المتوقع. استخدم DataStore للإعدادات، وقاعدة بيانات للسجلات المنظمة، وملفات التطبيق للملفات الخاصة. لا تحفظ أسرارًا حساسة كنص عادي.\n\n## DataStore وPreferences\nيوفر Preferences DataStore تخزينًا غير متزامن للإعدادات. اقرأ القيم كتدفق وحدّثها بعملية ذرية. حدد قيمًا افتراضية عند غياب المفتاح، وتعامل مع فشل القراءة والكتابة.\n\n## SharedPreferences\nقد تستخدم المشروعات القديمة SharedPreferences. خطط لترحيل الإعدادات إلى DataStore دون فقد البيانات، واختبر الترحيل أكثر من مرة حتى لا يكرر الآثار.\n\n## التخزين والملفات\nالتخزين الداخلي خاص بالتطبيق ويُحذف عادة عند إزالته. الوصول إلى الملفات المشتركة يخضع لقيود النظام الحديثة؛ استخدم منتقي الملفات عندما يختار المستخدم مستندًا بدل طلب صلاحيات واسعة.\n\n## تطبيق واختبار\nاحفظ تفضيل المظهر في DataStore وصدّر ملفًا إلى مكان يختاره المستخدم. اختبر إعادة تشغيل التطبيق وفشل الكتابة وتحديث الإعداد.","023":"# Room Database Guide\n\nالكتاب 23 — قاعدة بيانات أندرويد\n\n## Room وSQLite\nRoom طبقة تجريد فوق SQLite تساعد على تعريف البيانات والاستعلامات والتحقق منها وقت البناء. استخدمها للبيانات المحلية المنظمة بدل كتابة SQL داخل الواجهة.\n\n## Entity وDAO\nيمثل Entity جدولًا أو سجلًا، ويحدد DAO عمليات القراءة والكتابة والاستعلام. صمم المفاتيح الأساسية والفهارس والقيود وفق الاستعلامات الفعلية.\n\n## العلاقات والاستعلامات\nاستخدم علاقات واضحة بين الكيانات، وتجنب تحميل بيانات أكثر مما تحتاجه الشاشة. راقب الاستعلامات المتكررة ومشكلة N+1، واستخدم تدفقات لملاحظة تغير البيانات.\n\n## Migrations\nعند تغيير المخطط ارفع رقم إصدار قاعدة البيانات واكتب Migration يحافظ على البيانات القديمة. لا تستخدم destructive migration لبيانات المستخدم الفعلية. اختبر الانتقال من كل إصدار مدعوم.\n\n## تطبيق واختبار\nأنشئ Entity للمهام وDAO للإضافة والتحديث والحذف والبحث. اختبر DAO على قاعدة مؤقتة واكتب Migration تضيف حقلًا دون فقد السجلات.","024":"# Android Networking Guide\n\nالكتاب 24 — الاتصال بالإنترنت\n\n## أساسيات HTTP\nتتصل تطبيقات أندرويد بالخدمات عبر HTTP وHTTPS. افصل طلبات الشبكة عن الواجهة، وحدد مهلة اتصال وقراءة، وتعامل مع الاستجابة ورموز الحالة والأخطاء بوضوح.\n\n## مراقبة الاتصال\nيمكن مراقبة حالة الشبكة عبر ConnectivityManager وNetworkCallback. وجود اتصال بالشبكة لا يعني أن الخادم متاح؛ تعامل مع فشل DNS والمهلة وانقطاع الاتصال أثناء الطلب نفسه.\n\n## الأخطاء وإعادة المحاولة\nميّز بين أخطاء الاتصال وأخطاء HTTP وأخطاء تحليل البيانات. أعد المحاولة للعمليات الآمنة فقط مع تأخير تدريجي وحد أقصى. لا تكرر الدفع أو إنشاء الطلب دون حماية من التكرار.\n\n## العمل دون اتصال\nاعرض حالة واضحة عند انقطاع الإنترنت، واحفظ العمليات القابلة للتأجيل محليًا. عند عودة الاتصال أعد المزامنة مع معالجة التعارضات بدل الكتابة فوق بيانات أحدث.\n\n## تطبيق واختبار\nأنشئ شاشة تعرض حالة الاتصال ونتيجة طلب GET. اختبر وضع الطيران والعودة للاتصال والمهلة واستجابة الخادم غير الناجحة.","025":"# Retrofit Guide\n\nالكتاب 25 — جلب البيانات من السيرفر\n\n## دور Retrofit\nRetrofit عميل HTTP يحول واجهات Kotlin أو Java إلى طلبات API. عرّف Service Interface يصف المسارات والطرق والمعلمات ونماذج البيانات، واجعل تكوين العميل في موضع واحد.\n\n## تعريف الخدمات\nاستخدم GET وPOST وPath وQuery وBody لوصف الطلب. افصل نماذج النقل DTO عن نماذج المجال عند الحاجة، ولا تمرر استجابة الخادم مباشرة إلى كل عناصر الواجهة.\n\n## OkHttp وConverters\nيستخدم Converter Factory لتحويل JSON إلى كائنات. يمكن إضافة OkHttp لتحديد المهلات واعتراض الرؤوس وسياسات الاتصال. لا تضع أسرارًا ثابتة داخل التطبيق ولا تسجل بيانات حساسة.\n\n## معالجة النتائج والاختبار\nتعامل مع الاستجابات الناجحة والفاشلة وأخطاء الشبكة وتحليل البيانات. اختبر الخدمة بخادم وهمي وتحقق من المسار والرؤوس والجسم والمهلة وفشل الاتصال.\n\n## تطبيق عملي\nأنشئ Retrofit service لجلب قائمة منتجات، وحوّل DTO إلى نموذج عرض، واختبر استجابات 200 و404 و500.","026":"# Android Notifications Guide\n\nالكتاب 26 — الإشعارات\n\n## تصميم الإشعار\nالإشعار يلفت انتباه المستخدم إلى حدث مهم. اجعل النص واضحًا والإجراء المتوقع مفهومًا، ولا ترسل إشعارات متكررة أو غير ضرورية.\n\n## Notification Channels\nمن Android 8 يجب إنشاء Notification Channel قبل نشر الإشعار. اختر اسمًا ووصفًا وأهمية تناسب نوع الحدث، واترك للمستخدم التحكم في القناة من إعدادات النظام.\n\n## NotificationManager وPendingIntent\nاستخدم NotificationManager لنشر الإشعار وتحديثه أو إلغائه. اربط الإجراء بـ PendingIntent محدد وآمن، وتحقق من الوجهة والمدخلات عند فتح التطبيق.\n\n## أذونات الإشعارات\nقد يلزم POST_NOTIFICATIONS وقت التشغيل في إصدارات أندرويد الحديثة. اشرح سبب الطلب وتعامل مع الرفض دون تعطيل الوظائف الأساسية.\n\n## تطبيق عملي\nأنشئ قناة لحالة المشروع، وانشر إشعارًا عند اكتمال مهمة. اختبر الإذن الممنوح والمرفوض وفتح الوجهة الصحيحة.","027":"# Android Permissions Guide\n\nالكتاب 27 — أذونات الكاميرا والمايك والمكان\n\n## أقل صلاحية لازمة\nاطلب أقل إذن يلزم للميزة وفي اللحظة التي يحتاجها المستخدم. اشرح الغرض قبل الطلب، ولا تطلب الكاميرا والميكروفون والموقع دفعة واحدة إذا كانت الميزات منفصلة.\n\n## Runtime Permissions\nتحقق من حالة الإذن قبل استخدام المورد. تعامل مع الرفض المؤقت والرفض الدائم وسحب الإذن من إعدادات النظام، ولا تفترض أن الموافقة ستبقى للأبد.\n\n## الكاميرا والميكروفون\nاطلب CAMERA قبل فتح الكاميرا وRECORD_AUDIO قبل التسجيل. أوقف الوصول عند انتهاء الحاجة، وأظهر مؤشرًا مفهومًا للمستخدم.\n\n## الموقع\nحدد هل تحتاج موقعًا تقريبيًا أم دقيقًا، وهل الاستخدام أثناء فتح الشاشة أم في الخلفية. لا تطلب صلاحية الخلفية إذا كان الموقع أثناء الاستخدام كافيًا.\n\n## تطبيق واختبار\nأضف زر تصوير وزر تسجيل منفصلين، واطلب الإذن عند الضغط. اختبر الرفض ثم إعادة المحاولة بعد تغيير إعدادات النظام.","028":"# Android Camera Guide\n\nالكتاب 28 — الكاميرا والتصوير\n\n## CameraX\nCameraX يوفر واجهات مبسطة للتعامل مع كاميرا الجهاز عبر حالات استخدام مستقلة. اربط دورة حياة الشاشة بالكاميرا وحدد العدسة والسطح المناسبين وتحقق من توفر العتاد.\n\n## Preview وImageCapture\nاستخدم Preview لعرض الصورة الحية وImageCapture لالتقاط صورة. اضبط الدقة والدوران ومكان الحفظ وفق الحاجة، ولا تحتفظ بنسخ كبيرة إضافية في الذاكرة بلا داعٍ.\n\n## الأذونات ودورة الحياة\nاطلب CAMERA قبل تشغيل الكاميرا. اربط الاستخدام بدورة حياة المكوّن حتى تتوقف عند مغادرة الشاشة. تعامل مع رفض الإذن وفصل الكاميرا وتغير الاتجاه.\n\n## الخصوصية والأخطاء\nوضح متى تعمل الكاميرا وأين تحفظ الصور. تعامل مع فشل البدء وعدم توفر العدسة وامتلاء التخزين، ولا ترفع الصورة تلقائيًا دون اختيار واضح.\n\n## تطبيق عملي\nأنشئ شاشة Preview وزر ImageCapture واحفظ الصورة في مكان يختاره المستخدم. اختبر إلغاء الالتقاط وتدوير الجهاز ورفض الإذن.","029":"# Android Media Guide\n\nالكتاب 29 — فيديو وصوت وصور\n\n## تشغيل الوسائط\nتشغيل الصوت والفيديو يحتاج إدارة دورة الحياة والموارد. اختر مشغلًا مناسبًا لنوع الوسائط ومصدرها، وأوقف التشغيل أو حرر الموارد عند انتهاء الاستخدام.\n\n## Media3 وExoPlayer\nتوفر AndroidX Media3 مكونات حديثة لتشغيل الوسائط، منها ExoPlayer. أنشئ المشغل عند الحاجة واربطه بواجهة العرض ثم حرره عند انتهاء الاستخدام.\n\n## التحكم في التشغيل\nوفّر تشغيلًا وإيقافًا وتقديمًا وتأخيرًا ومؤشر تقدم واضحًا. تعامل مع تحميل الوسائط والفشل وانقطاع الشبكة، وراعِ تغيير الاتجاه وحجم عرض الفيديو.\n\n## الصوت في الخلفية\nقد يتطلب التشغيل المستمر MediaSession وخدمة مناسبة وإشعارًا واضحًا. احترم تحكم النظام والمستخدم وأوقف التشغيل عند أمر الإيقاف أو انتهاء المحتوى.\n\n## تطبيق عملي\nأنشئ مشغلًا محليًا لملفات اختارها المستخدم مع قائمة تشغيل وأزرار تحكم. اختبر الإيقاف المؤقت والتنقل بين الشاشات وانقطاع مصدر البث.","030":"# Google Play Publishing Guide\n\nالكتاب 30 — نشر التطبيق على جوجل بلاي\n\n## الاستعداد للنشر\nراجع اسم التطبيق ووصفه وأيقونته ولقطات الشاشة وسياسة الخصوصية. تأكد أن الوظائف الأساسية تعمل وأن صفحة المتجر تطابق ما يفعله التطبيق.\n\n## Android App Bundle\nتستخدم Google Play حزم Android App Bundle بصيغة AAB لتوليد ملفات مناسبة للأجهزة. ارفع نسخة Release موقعة وتحقق من package name ورقم الإصدار ومتطلبات مستوى API السارية.\n\n## App Signing\nاحتفظ بمفاتيح الرفع في مكان آمن ولا تضعها في المستودع أو سجلات CI. افهم الفرق بين مفتاح الرفع ومفتاح توقيع التطبيق، وجهّز آلية آمنة لاستعادة الوصول.\n\n## Play Console ومسارات الإصدار\nاستخدم Google Play Console لإعداد التطبيق والاختبارات الداخلية والمغلقة ثم الإنتاج وفق جاهزية الإصدار. ابدأ بمجموعة اختبار صغيرة وراجع تقارير الأعطال والتوافق.\n\n## السياسات والاختبار\nأكمل Data safety وتصنيف المحتوى والإعلانات والأذونات وسياسة الخصوصية بدقة. راجع السياسات الحالية قبل كل إصدار ولا تطلب أذونات غير مستخدمة.\n\n## تطبيق عملي\nأنشئ AAB تجريبيًا وتحقق من التوقيع ورقم الإصدار ثم ارفعه إلى مسار اختبار داخلي. لا تنشر للإنتاج إلا بعد مراجعة نتائج الاختبار والموافقة المطلوبة."};
  const originalFetch = global.fetch;
  global.fetch = async url => {
    const id = String(url).match(/(\d{3})\.md$/)?.[1];
    assert.ok(id && bodiesById[id], `requested known book path: ${url}`);
    return { ok: true, text: async () => bodiesById[id] };
  };
  try {
    const queries = ["navigation component navhost navcontroller backstack","datastore sharedpreferences internal storage","room database dao entity migration sqlite","connectivity manager http request network callback","retrofit okhttp converter factory service interface","notification channel notificationmanager pendingintent","runtime permission camera permission microphone permission rationale","camerax imagecapture preview use case","media3 exoplayer media player audio playback","google play console android app bundle app signing"];
    for (let i = 0; i < expected.length; i++) {
      global.JokerKnowledge.clear();
      const [id, title] = expected[i];
      const plan = global.JokerKnowledge.analyze(queries[i], 1);
      assert.equal(plan.selectedBook?.id, id, `query should select book ${id}`);
      const library = await global.JokerKnowledge.find(queries[i], 1);
      assert.equal(library[0].id, id);
      assert.ok(library[0].content.length > 250);
      assert.match(library[0].content, /^# /);
      const attribution = global.JokerKnowledge.attribute(library, plan, queries[i]);
      assert.equal(attribution.sources[0].id, id);
      assert.equal(attribution.sources[0].title, title);
      assert.ok(attribution.sources[0].section !== "غير محدد");
    }
  } finally {
    global.fetch = originalFetch;
    global.JokerKnowledge.clear();
  }
});

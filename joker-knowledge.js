(function(root){
"use strict";
// Lightweight on-device semantic-ish retrieval: normalized Arabic/English terms,
// domain synonyms, weighted token overlap, and a tiny LRU cache. Book bodies load on demand.
const books=[
{id:"041",path:"knowledge/books/041.md",title:"Game AI Guide",terms:["game ai","enemy ai","behavior tree","finite state machine","pathfinding","ذكاء الأعداء والشخصيات"]},
{id:"042",path:"knowledge/books/042.md",title:"Game Monetization Guide",terms:["game monetization","in app purchase","rewarded ads","ad mediation","virtual currency","فلوس وإعلانات الألعاب"]},
{id:"043",path:"knowledge/books/043.md",title:"Game Testing Guide",terms:["game testing","playtest","bug report","game balance testing","تصليح اللعبة","تجربة اللعبة وتصليحها"]},
{id:"044",path:"knowledge/books/044.md",title:"Pixel Art Guide",terms:["pixel art","pixel grid","limited palette","pixel shading","رسم بيكسل"]},
{id:"045",path:"knowledge/books/045.md",title:"Sprite Animation Guide",terms:["sprite animation","spritesheet","animation frames","keyframe sprite","تحريك الشخصيات"]},
{id:"046",path:"knowledge/books/046.md",title:"Drawing and Art Guide",terms:["drawing fundamentals","color theory","light and shadow","composition","رسم وألوان وظل ونور"]},
{id:"047",path:"knowledge/books/047.md",title:"Digital Painting Guide",terms:["digital painting","brush settings","layers painting","blend modes","رسم رقمي"]},
{id:"048",path:"knowledge/books/048.md",title:"Blender 3D Guide",terms:["blender 3d","blender modeling","edit mode","uv unwrap","3d mesh","مجسمات ثلاثية الأبعاد"]},
{id:"049",path:"knowledge/books/049.md",title:"Animation Guide",terms:["animation principles","squash and stretch","anticipation","timing spacing","animation curve","أنيميشن وتحريك"]},
{id:"050",path:"knowledge/books/050.md",title:"Story Writing Guide",terms:["story writing","story structure","character arc","plot conflict","dialogue writing","كتابة قصص وحكايات"]},
{id:"031",path:"knowledge/books/031.md",title:"Unity Game Development Guide",terms:["unity engine","monobehaviour","gameobject","prefab","unity scene","صناعة ألعاب بيونيتي"]},
{id:"032",path:"knowledge/books/032.md",title:"Godot Game Development Guide",terms:["godot","gdscript","godot node","godot scene","signals","صناعة ألعاب بجودوت"]},
{id:"033",path:"knowledge/books/033.md",title:"Game Design Guide",terms:["game design","game loop","core loop","game mechanics","game rules","تصميم اللعبة وقوانينها"]},
{id:"034",path:"knowledge/books/034.md",title:"Level Design Guide",terms:["level design","greybox","blockout","level pacing","level flow","تصميم المراحل"]},
{id:"035",path:"knowledge/books/035.md",title:"Character Design Guide",terms:["character design","silhouette","character archetype","character rig","character personality","تصميم الشخصيات"]},
{id:"036",path:"knowledge/books/036.md",title:"Game Physics Guide",terms:["game physics","rigidbody","collider","gravity","velocity","impulse","فيزياء وحركة الألعاب"]},
{id:"037",path:"knowledge/books/037.md",title:"2D Game Guide",terms:["2d game","sprite","tilemap","orthographic camera","2d platformer","ألعاب ثنائية الأبعاد"]},
{id:"038",path:"knowledge/books/038.md",title:"3D Game Guide",terms:["3d game","mesh","material","lighting","3d camera","transform","ألعاب ثلاثية الأبعاد"]},
{id:"039",path:"knowledge/books/039.md",title:"Mobile Game Guide",terms:["mobile game","touch controls","battery optimization","mobile performance","offline mobile game","ألعاب موبايل خفيفة وسريعة"]},
{id:"040",path:"knowledge/books/040.md",title:"Multiplayer Game Guide",terms:["multiplayer networking","authoritative server","matchmaking","lobby","network latency","state synchronization","لعب جماعي أونلاين"]},
{id:"021",path:"knowledge/books/021.md",title:"Android Navigation Guide",terms:["navigation component","navhost","navcontroller","backstack","deeplink","التنقل بين الشاشات"]},
{id:"022",path:"knowledge/books/022.md",title:"Android Storage Guide",terms:["datastore","sharedpreferences","internal storage","external storage","preferences datastore","حفظ البيانات في الموبايل"]},
{id:"023",path:"knowledge/books/023.md",title:"Room Database Guide",terms:["room database","dao","entity","migration","sqlite","قاعدة بيانات أندرويد"]},
{id:"024",path:"knowledge/books/024.md",title:"Android Networking Guide",terms:["connectivity manager","http request","internet connection","network callback","اتصال الإنترنت"]},
{id:"025",path:"knowledge/books/025.md",title:"Retrofit Guide",terms:["retrofit","okhttp","converter factory","service interface","api client","جلب البيانات من السيرفر"]},
{id:"026",path:"knowledge/books/026.md",title:"Android Notifications Guide",terms:["notification channel","notificationmanager","pendingintent","post notifications","الإشعارات"]},
{id:"027",path:"knowledge/books/027.md",title:"Android Permissions Guide",terms:["runtime permission","permission rationale","camera permission","microphone permission","location permission","أذونات الكاميرا والمايك والمكان"]},
{id:"028",path:"knowledge/books/028.md",title:"Android Camera Guide",terms:["camerax","imagecapture","preview use case","camera selector","الكاميرا والتصوير"]},
{id:"029",path:"knowledge/books/029.md",title:"Android Media Guide",terms:["media3","exoplayer","media player","audio playback","video playback","فيديو وصوت وصور"]},
{id:"030",path:"knowledge/books/030.md",title:"Google Play Publishing Guide",terms:["google play console","android app bundle","app signing","release track","نشر التطبيق على جوجل بلاي"]},
{id:"011",path:"knowledge/books/011.md",title:"Data Structures Guide",terms:["data structures","هياكل البيانات","ترتيب البيانات","array","مصفوفة","linked list","قائمة مترابطة","stack","مكدس","queue","طابور","hash map","شجرة","tree","graph","رسم بياني"]},
{id:"012",path:"knowledge/books/012.md",title:"Algorithms Guide",terms:["algorithms","خوارزميات","حل المشاكل","تعقيد زمني","big o","sorting","ترتيب","search","بحث","binary search","فرز","recursion","استدعاء ذاتي"]},
{id:"013",path:"knowledge/books/013.md",title:"Object Oriented Programming Guide",terms:["object oriented programming","oop","البرمجة بالكائنات","كائنات","classes","فئات","objects","وراثة","inheritance","encapsulation","تغليف","polymorphism","تعدد الأشكال","interface","واجهات"]},
{id:"014",path:"knowledge/books/014.md",title:"Clean Code Guide",terms:["clean code","كود نظيف","كود نضيف","قابلية القراءة","readability","naming","تسمية","refactor","إعادة هيكلة","functions","دوال","تعليقات","single responsibility"]},
{id:"015",path:"knowledge/books/015.md",title:"Debugging Guide",terms:["debugging","تصليح الأخطاء","تصليح","debug","خطأ","bug","logs","سجلات","stack trace","تتبع","reproduce","إعادة إنتاج","breakpoint","نقطة توقف"]},
{id:"016",path:"knowledge/books/016.md",title:"Android Developer Guide",terms:["android developer","برمجة أندرويد","اندرويد","android","activity","lifecycle","دورة الحياة","intent","واجهة","permissions","gradle","kotlin"]},
{id:"017",path:"knowledge/books/017.md",title:"Android Studio Guide",terms:["android studio","أندرويد ستوديو","اندرويد ستوديو","محاكي","emulator","logcat","gradle","build","debugger","تصحيح","sdk","بيئة تطوير"]},
{id:"018",path:"knowledge/books/018.md",title:"Jetpack Compose Guide",terms:["jetpack compose","compose","جيتباك كومبوز","كومبوز","composable","state","recomposition","modifier","lazycolumn","material3","واجهة declarative","واجهة تصريحية"]},
{id:"019",path:"knowledge/books/019.md",title:"Android UI Design Guide",terms:["android ui","تصميم واجهات أندرويد","واجهة المستخدم","ui design","تجربة المستخدم","ux","ألوان","تخطيط","layout","accessibility","إمكانية الوصول","responsive"]},
{id:"020",path:"knowledge/books/020.md",title:"Material Design Guide",terms:["material design","material 3","material you","تصميم ماتيريال","تصميم جوجل الرسمي","dynamic color","ألوان ديناميكية","components","مكونات","typography","elevation","navigation bar"]},
{id:"001",path:"knowledge/books/001.md",title:"Kotlin Programming Guide",terms:["kotlin","كوتلن","اندرويد","android","تطبيقات اندرويد","برمجة اندرويد","viewmodel","متغيرات"]},
{id:"002",path:"knowledge/books/002.md",title:"Java Programming Guide",terms:["java","جافا","jvm","arraylist","كائنات","برمجة جافا"]},
{id:"003",path:"knowledge/books/003.md",title:"Python Programming Guide",terms:["python","بايثون","csv","تحليل البيانات","اتمتة","automation","ملفات","قوائم","قواميس"]},
{id:"004",path:"knowledge/books/004.md",title:"JavaScript Guide",terms:["javascript","جافاسكريبت","جافا سكريبت","dom","متصفح","browser","async","وعود","احداث"]},
{id:"005",path:"knowledge/books/005.md",title:"TypeScript Guide",terms:["typescript","تايب سكريبت","انواع","types","واجهات","interfaces","generics","جافاسكريبت"]},
{id:"006",path:"knowledge/books/006.md",title:"HTML and CSS Guide",terms:["html","css","تصميم","مواقع","صفحات ويب","flexbox","grid","متجاوب","واجهات","نماذج"]},
{id:"007",path:"knowledge/books/007.md",title:"Dart and Flutter Guide",terms:["dart","flutter","فلاتر","دارت","موبايل","تطبيق جوال","widgets","واجهات الهاتف"]},
{id:"008",path:"knowledge/books/008.md",title:"C Sharp Programming Guide",terms:["c#","c sharp","سي شارب","dotnet",".net","العاب","برمجة الالعاب","لاعب","نقاط","جولة"]},
{id:"009",path:"knowledge/books/009.md",title:"SQL Guide",terms:["sql","قواعد البيانات","قاعدة بيانات","استعلام","جداول","join","select","علاقات","معاملات"]},
{id:"010",path:"knowledge/books/010.md",title:"Git and GitHub Guide",terms:["git","github","جيت","جيت هب","كوميت","commit","فرع","branch","نسخ","مراجعة كود","pull request"]},
{id:"051",path:"knowledge/books/051.md",title:"Screenwriting Guide",terms:["screenwriting","screenplay","screenplay format","scene heading","dialogue","beat sheet","كتابة سيناريو أفلام"]},
{id:"052",path:"knowledge/books/052.md",title:"Film Making Guide",terms:["film making","filmmaking","shot list","storyboard","camera blocking","production planning","صناعة أفلام"]},
{id:"053",path:"knowledge/books/053.md",title:"Video Editing Guide",terms:["video editing","timeline editing","cuts","transitions","color correction","audio sync","مونتاج فيديو"]},
{id:"054",path:"knowledge/books/054.md",title:"Sound Design Guide",terms:["sound design","foley","ambience","sound effects","audio layers","mixing","مؤثرات صوتية"]},
{id:"055",path:"knowledge/books/055.md",title:"Music Production Guide",terms:["music production","digital audio workstation","daw","midi","arrangement","mixing","mastering","صناعة موسيقى"]},
{id:"056",path:"knowledge/books/056.md",title:"Voice Acting Guide",terms:["voice acting","voice over","dubbing","voice performance","mic technique","dialogue recording","تمثيل صوتي ودبلجة"]},
{id:"057",path:"knowledge/books/057.md",title:"Logo and Branding Guide",terms:["logo branding","brand identity","logo design","brand guidelines","visual identity","typography","لوجو وهوية بصرية"]},
{id:"058",path:"knowledge/books/058.md",title:"Photoshop and Image Editing Guide",terms:["photoshop","image editing","layers","masking","retouching","selection tools","تعديل صور"]},
{id:"059",path:"knowledge/books/059.md",title:"UI UX Design Guide",terms:["ui ux","user experience","usability","wireframe","prototype","user flow","accessibility","تجربة المستخدم وسهولة الاستخدام"]},
{id:"060",path:"knowledge/books/060.md",title:"Color Theory Guide",terms:["color theory","color wheel","hue saturation value","complementary colors","color harmony","contrast","نظرية الألوان"]},
{id:"061",path:"knowledge/books/061.md",title:"TikTok Content Guide",terms:["tiktok content","tiktok video","content hook","short form content","creator analytics","محتوى تيك توك وانتشار"]},
{id:"062",path:"knowledge/books/062.md",title:"Short Video Guide",terms:["short video","vertical video","short form video","video hook","video retention","فيديوهات قصيرة"]},
{id:"063",path:"knowledge/books/063.md",title:"Live Streaming Guide",terms:["live streaming","livestream","broadcast","stream bitrate","live chat moderation","بث مباشر ولايفات"]},
{id:"064",path:"knowledge/books/064.md",title:"Live Gifts Guide",terms:["live gifts","virtual gifts","live coins","creator payout","gift balance","هدايا اللايف والعملات"]},
{id:"065",path:"knowledge/books/065.md",title:"Social Media Marketing Guide",terms:["social media marketing","content calendar","campaign analytics","audience targeting","engagement rate","تسويق سوشيال ميديا"]},
{id:"066",path:"knowledge/books/066.md",title:"YouTube Guide",terms:["youtube channel","youtube studio","thumbnail","video retention","channel analytics","يوتيوب وقنوات وفيديوهات"]},
{id:"067",path:"knowledge/books/067.md",title:"Video Streaming Guide",terms:["video streaming","hls","mpeg dash","adaptive bitrate","video buffering","تشغيل فيديو أونلاين"]},
{id:"068",path:"knowledge/books/068.md",title:"Chat and Messaging Guide",terms:["chat messaging","websocket","message delivery","conversation history","message sync","شات ورسائل"]},
{id:"069",path:"knowledge/books/069.md",title:"Comments and Community Guide",terms:["comments community","community moderation","follow system","report content","block user","تعليقات ومجتمع ومتابعين"]},
{id:"070",path:"knowledge/books/070.md",title:"Recommendation System Guide",terms:["recommendation system","recommender","content ranking","cold start","collaborative filtering","اقتراح فيديوهات لكل واحد"]},
{id:"071",path:"knowledge/books/071.md",title:"Content Moderation Guide",terms:["content moderation","moderation queue","report content","community rules","human review","مراجعة المحتوى"]},
{id:"072",path:"knowledge/books/072.md",title:"User Profile Guide",terms:["user profile","profile privacy","profile fields","avatar upload","account profile","صفحات المستخدمين"]},
{id:"073",path:"knowledge/books/073.md",title:"Follow and Friends Guide",terms:["follow system","friend request","followers","following","mutual friends","المتابعة والأصدقاء"]},
{id:"074",path:"knowledge/books/074.md",title:"Search Guide",terms:["search guide","app search","search query","search index","search ranking","البحث داخل التطبيق"]},
{id:"075",path:"knowledge/books/075.md",title:"Trending Guide",terms:["trending","trend score","viral content","content popularity","recency ranking","الترند والمحتوى المنتشر"]},
{id:"076",path:"knowledge/books/076.md",title:"Backend Development Guide",terms:["backend development","server architecture","backend api","server authorization","backend validation","برمجة السيرفر"]},
{id:"077",path:"knowledge/books/077.md",title:"Node.js Guide",terms:["node.js","nodejs","event loop","npm package","node server","سيرفرات جافا سكريبت"]},
{id:"078",path:"knowledge/books/078.md",title:"Firebase Guide",terms:["firebase","firestore","firebase authentication","firebase storage","security rules","فايربيز وقواعد البيانات"]},
{id:"079",path:"knowledge/books/079.md",title:"REST API Guide",terms:["rest api","http methods","api endpoint","http status code","idempotency key","ربط التطبيق بالسيرفر"]},
{id:"080",path:"knowledge/books/080.md",title:"Database Design Guide",terms:["database design","database normalization","foreign key","database index","database transaction","تصميم قواعد البيانات"]},
{id:"081",path:"knowledge/books/081.md",title:"Cloud Computing Guide",terms:["cloud computing","cloud server","iaas paas saas","auto scaling","cloud infrastructure","سيرفرات سحابية"]},
{id:"082",path:"knowledge/books/082.md",title:"Server Management Guide",terms:["server management","server monitoring","ssh administration","system updates","server hardening","إدارة سيرفرات"]},
{id:"083",path:"knowledge/books/083.md",title:"Docker Guide",terms:["docker","dockerfile","container image","docker compose","container volumes","تشغيل الشغل في حاويات"]},
{id:"084",path:"knowledge/books/084.md",title:"Linux Guide",terms:["linux server","systemd","linux permissions","linux firewall","linux commands","نظام لينكس للسيرفرات"]},
{id:"085",path:"knowledge/books/085.md",title:"WebSocket Guide",terms:["websocket","wss","real time chat","live messaging","websocket heartbeat","شات ولايف لحظيًا"]},
{id:"086",path:"knowledge/books/086.md",title:"Authentication Guide",terms:["authentication","login","password hashing","session token","account security","تسجيل دخول وحسابات"]},
{id:"087",path:"knowledge/books/087.md",title:"File Upload Guide",terms:["file upload","multipart upload","file validation","mime type","upload security","رفع صور وملفات"]},
{id:"088",path:"knowledge/books/088.md",title:"Caching Guide",terms:["caching","cache key","cache ttl","cache invalidation","cache aside","التخزين المؤقت"]},
{id:"089",path:"knowledge/books/089.md",title:"Performance Optimization Guide",terms:["performance optimization","profiling","response time","database performance","load testing","تحسين الأداء"]},
{id:"090",path:"knowledge/books/090.md",title:"Backup and Recovery Guide",terms:["backup and recovery","database backup","restore testing","recovery point objective","recovery time objective","النسخ الاحتياطي واستعادة البيانات"]},
{id:"091",path:"knowledge/books/091.md",title:"Artificial Intelligence Guide",terms:["artificial intelligence","ai systems","ai model","ai reasoning","ai evaluation","الذكاء الاصطناعي"]},
{id:"092",path:"knowledge/books/092.md",title:"Machine Learning Guide",terms:["machine learning","supervised learning","unsupervised learning","overfitting","classification model","تعلم الآلة"]},
{id:"093",path:"knowledge/books/093.md",title:"Chatbot Guide",terms:["chatbot","conversational ai","dialogue system","retrieval augmented generation","chatbot evaluation","روبوتات المحادثة"]},
{id:"094",path:"knowledge/books/094.md",title:"Prompt Engineering Guide",terms:["prompt engineering","prompt design","system prompt","structured output","prompt injection","كتابة الأوامر للذكاء"]},
{id:"095",path:"knowledge/books/095.md",title:"Computer Vision Guide",terms:["computer vision","object detection","image classification","image segmentation","video tracking","فهم الصور والفيديو"]},
{id:"096",path:"knowledge/books/096.md",title:"Natural Language Guide",terms:["natural language processing","nlp","speech recognition","text to speech","arabic nlp","فهم اللغة والكلام"]},
{id:"097",path:"knowledge/books/097.md",title:"TensorFlow Guide",terms:["tensorflow","keras","tensorflow lite","model.fit","tensorflow model","تدريب الذكاء الاصطناعي"]},
{id:"098",path:"knowledge/books/098.md",title:"PyTorch Guide",terms:["pytorch","torch tensor","torch.nn","state_dict","pytorch training","تدريب النماذج ببايثون"]},
{id:"099",path:"knowledge/books/099.md",title:"Data Analysis Guide",terms:["data analysis","data cleaning","exploratory data analysis","data visualization","data quality","تحليل البيانات"]},
{id:"100",path:"knowledge/books/100.md",title:"Statistics Guide",terms:["statistics","probability","confidence interval","hypothesis testing","standard deviation","الإحصاء والاحتمالات"]},
{id:"101",path:"knowledge/books/101.md",title:"Cybersecurity Guide",terms:["cybersecurity","security risk","security controls","incident response","security audit","حماية وأمان عام"]},
{id:"102",path:"knowledge/books/102.md",title:"Android Security Guide",terms:["android keystore","android app sandbox","android exported component","android network security config","android webview bridge","حماية تطبيق أندرويد"]},
{id:"103",path:"knowledge/books/103.md",title:"Encryption Guide",terms:["encryption","symmetric encryption","asymmetric encryption","key management","argon2id","تشفير وحماية بيانات"]},
{id:"104",path:"knowledge/books/104.md",title:"Ethical Hacking Guide",terms:["ethical hacking","authorized security testing","penetration testing scope","rules of engagement","security assessment","اختبار اختراق قانوني"]},
{id:"105",path:"knowledge/books/105.md",title:"Privacy Guide",terms:["privacy","data minimization","data retention","user consent","privacy controls","خصوصية المستخدمين"]},
{id:"106",path:"knowledge/books/106.md",title:"Anti Cheat Guide",terms:["anti cheat","game integrity","server authoritative","game exploit prevention","anti cheat signals","منع الغش في الألعاب"]},
{id:"107",path:"knowledge/books/107.md",title:"Fraud Prevention Guide",terms:["fraud prevention","account takeover","fraud signals","transaction risk","fraud review","منع النصب والاحتيال"]},
{id:"108",path:"knowledge/books/108.md",title:"Account Security Guide",terms:["account security","session management","multi factor authentication","account recovery","active sessions","حماية الحسابات"]},
{id:"109",path:"knowledge/books/109.md",title:"Network Security Guide",terms:["network security","firewall rules","network segmentation","tls security","wireless security","حماية الشبكات"]},
{id:"110",path:"knowledge/books/110.md",title:"Secure Coding Guide",terms:["secure coding","sql injection prevention","xss prevention","csrf protection","input validation","كود آمن من الثغرات"]},
{id:"111",path:"knowledge/books/111.md",title:"Marketing Guide",terms:["marketing strategy","market research","value proposition","customer acquisition","marketing analytics","تسويق عام"]},
{id:"112",path:"knowledge/books/112.md",title:"Advertising Guide",terms:["advertising campaign","ad creative","campaign objective","ad budget","advertising compliance","إعلانات"]},
{id:"113",path:"knowledge/books/113.md",title:"Google Ads Guide",terms:["google ads","search campaign","keyword match type","negative keywords","conversion tracking","إعلانات جوجل"]},
{id:"114",path:"knowledge/books/114.md",title:"AdMob Guide",terms:["admob","google mobile ads sdk","rewarded ad","interstitial ad","banner ad","إعلانات جوه التطبيق"]},
{id:"115",path:"knowledge/books/115.md",title:"Business Guide",terms:["business management","business model","cash flow","business operations","customer retention","إدارة بيزنس"]},
{id:"116",path:"knowledge/books/116.md",title:"Startup Guide",terms:["startup","minimum viable product","mvp","startup validation","product market fit","تأسيس مشروع"]},
{id:"117",path:"knowledge/books/117.md",title:"Money and Finance Guide",terms:["money and finance","cash flow management","break even point","financial statements","expense tracking","فلوس وحسابات"]},
{id:"118",path:"knowledge/books/118.md",title:"Pricing Guide",terms:["pricing strategy","value based pricing","pricing tiers","contribution margin","price elasticity","تسعير وبيع"]},
{id:"119",path:"knowledge/books/119.md",title:"Project Management Guide",terms:["project management","project scope","milestone planning","critical path","project risk register","إدارة مشاريع ووقت"]},
{id:"120",path:"knowledge/books/120.md",title:"Teamwork Guide",terms:["teamwork","task ownership","responsibility matrix","peer review","team collaboration","شغل جماعي وتقسيم مهام"]},
{id:"121",path:"knowledge/books/121.md",title:"Mathematics Guide",terms:["mathematics","algebra","geometry","linear function","mathematical problem solving","رياضيات عامة"]},
{id:"122",path:"knowledge/books/122.md",title:"Physics Guide",terms:["physics","motion","newton laws","force diagram","energy conservation","فيزياء وحركة"]},
{id:"123",path:"knowledge/books/123.md",title:"English Language Guide",terms:["english language","english grammar","english vocabulary","english listening","english pronunciation","لغة إنجليزية"]},
{id:"124",path:"knowledge/books/124.md",title:"Arabic Writing Guide",terms:["arabic writing","arabic spelling","arabic grammar","arabic punctuation","تحرير النص العربي","كتابة عربي صح"]},
{id:"125",path:"knowledge/books/125.md",title:"Storytelling for Games Guide",terms:["game storytelling","game narrative","quest design","branching narrative","environmental storytelling","قصص جوه الألعاب"]},
{id:"126",path:"knowledge/books/126.md",title:"World Building Guide",terms:["world building","fictional world","world history","fantasy geography","world lore","بناء عوالم خيالية"]},
{id:"127",path:"knowledge/books/127.md",title:"Comedy Writing Guide",terms:["comedy writing","comic timing","setup punchline","situational comedy","humor writing","كتابة كوميديا وضحك"]},
{id:"128",path:"knowledge/books/128.md",title:"Kids Content Guide",terms:["kids content","child safe content","age appropriate","child privacy","educational play","محتوى أطفال آمن"]},
{id:"129",path:"knowledge/books/129.md",title:"Education Guide",terms:["education","learning objective","lesson design","formative assessment","educational feedback","تعليم وشرح بسيط"]},
{id:"130",path:"knowledge/books/130.md",title:"Accessibility Guide",terms:["accessibility","screen reader","accessible design","color contrast","keyboard navigation","استخدام سهل لكل الناس"]},
{id:"131",path:"knowledge/books/131.md",title:"Testing and QA Guide",terms:["testing and qa","test strategy","regression testing","acceptance criteria","quality assurance","اختبار وجودة"]},
{id:"132",path:"knowledge/books/132.md",title:"Documentation Guide",terms:["documentation","readme guide","api documentation","technical writing","project documentation","توثيق وكتابة شرح الشغل"]},
{id:"133",path:"knowledge/books/133.md",title:"Version Control Guide",terms:["version control history","release tagging","protected branch rules","repository history","commit graph","نسخ الشغل وتاريخه"]},
{id:"134",path:"knowledge/books/134.md",title:"Open Source Guide",terms:["open source","open source license","dependency audit","software license compliance","open source contribution","مكتبات مجانية مفتوحة"]},
{id:"135",path:"knowledge/books/135.md",title:"Joker Project Guide",terms:["joker project","joker ai architecture","joker development rules","joker knowledge library","joker project workflow","مشروع جوكر نفسه وقواعده وشخصياته"]},
{id:"136",path:"knowledge/books/136.md",title:"Google Pay Android Guide",terms:["google pay android","android payment integration","payment webhook","payment verification","wallet top up","الدفع الإلكتروني والمحافظ وشحن العملات بأمان"]},
{id:"137",path:"knowledge/books/137.md",title:"Maps SDK for Android",terms:["maps sdk android","android map view","location permission","places api","maps directions","الخرائط والمواقع والمواصلات والأماكن القريبة"]},
{id:"138",path:"knowledge/books/138.md",title:"Health Connect Guide",terms:["health connect","health connect permissions","step count records","health data access","fitness data android","الصحة والرياضة والخطوات والقلب والتمارين"]},
{id:"139",path:"knowledge/books/139.md",title:"ML Kit Translation Guide",terms:["ml kit translation","on device translation","translation model download","language translation sdk","mlkit translate","الترجمة الفورية داخل التطبيق"]},
{id:"140",path:"knowledge/books/140.md",title:"Android Speech Guide",terms:["speech recognizer intent","android tts engine","text to speech engine","speech recognition listener","spoken text output","تحويل الكلام إلى نص وتحويل النص إلى كلام"]},
{id:"141",path:"knowledge/books/141.md",title:"ML Kit Face Detection Guide",terms:["ml kit face detection","face landmarks","face contour","face tracking","face filter","اكتشاف الوجوه وفلاتر الوجه"]},
{id:"142",path:"knowledge/books/142.md",title:"Android XR / VR Guide",terms:["android xr","virtual reality android","vr headset","mixed reality","xr spatial interaction","الواقع الافتراضي والنظارات وعوالم 3d"]},
{id:"143",path:"knowledge/books/143.md",title:"Matter Smart Home Guide",terms:["matter smart home","matter protocol","thread smart home","matter device pairing","smart home controller","البيت الذكي والتحكم في الأجهزة من الهاتف"]},
{id:"144",path:"knowledge/books/144.md",title:"Robotics with Android Guide",terms:["robotics with android","android robot control","robot telemetry","robot motor control","robot sensor android","الروبوتات والتحكم فيها من الهاتف"]},
{id:"145",path:"knowledge/books/145.md",title:"Learning C++ by Building Games",terms:["learning c++ games","c++ game development","c++ game loop","raii game programming","cmake game project","لغة c++ وتطوير الألعاب الثقيلة"]},
{id:"146",path:"knowledge/books/146.md",title:"The Rust Programming Language",terms:["rust programming language","rust ownership","rust borrowing","cargo crates","rust result option","لغة rust والسرعة وأمان الذاكرة"]},
{id:"147",path:"knowledge/books/147.md",title:"Unreal Engine Documentation",terms:["unreal engine documentation","unreal engine android","unreal blueprints","unreal c++","unreal profiling","محرك unreal وألعاب 3d كبيرة على android"]},
{id:"148",path:"knowledge/books/148.md",title:"Generative AI Guide",terms:["generative ai","ai image generation","ai video generation","ai audio generation","multimodal generation","توليد الصور والفيديو والصوت بالذكاء الاصطناعي"]},
{id:"149",path:"knowledge/books/149.md",title:"Customer Support Guide",terms:["customer support","support ticket","customer service workflow","support escalation","customer issue triage","خدمة العملاء والرد على المستخدمين وحل المشكلات"]},
{id:"150",path:"knowledge/books/150.md",title:"Software Quality Guide",terms:["software quality","quality gate","defect prevention","software reliability","quality metrics","جودة البرمجيات وتقليل الأخطاء والاختبار"]},
{id:"151",path:"knowledge/books/151.md",title:"World History OpenStax",terms:["world history","ancient civilizations","ancient egypt","historical sources","world wars history","تاريخ العالم والحضارات والفراعنة والحروب"]},
{id:"152",path:"knowledge/books/152.md",title:"Introduction to Human Geography",terms:["human geography","population geography","urban geography","human migration","geographic maps","الجغرافيا والبلدان والخرائط"]},
{id:"153",path:"knowledge/books/153.md",title:"Astronomy OpenStax",terms:["astronomy","solar system","stellar spectra","planetary science","galaxies","الفضاء والكواكب والنجوم"]},
{id:"154",path:"knowledge/books/154.md",title:"Concepts of Biology OpenStax",terms:["concepts of biology","cell biology","genetics","ecosystem","natural selection","الأحياء والحيوانات والنباتات والطبيعة"]},
{id:"155",path:"knowledge/books/155.md",title:"Chemistry OpenStax",terms:["chemistry","atomic structure","chemical bonding","chemical equations","solution concentration","الكيمياء والمفاهيم والتجارب العلمية الآمنة"]},
{id:"156",path:"knowledge/books/156.md",title:"Football Coaching Guide",terms:["football coaching","soccer training","football tactics","offside rule","football fitness drills","كرة القدم والقواعد والخطط والتدريب"]},
{id:"157",path:"knowledge/books/157.md",title:"Vehicle Design Guide",terms:["vehicle design","aerodynamics vehicle","vehicle dynamics","vehicle materials","vehicle center of gravity","تصميم السيارات والطائرات والسفن وأشكالها وحركتها"]},
{id:"158",path:"knowledge/books/158.md",title:"Wikibooks Cookbook",terms:["wikibooks cookbook","cooking recipes","food preparation","food safety","cooking techniques","الطبخ والوصفات والمطاعم"]},
{id:"159",path:"knowledge/books/159.md",title:"Psychology OpenStax",terms:["psychology openstax","psychology motivation","learning psychology","attention memory","player engagement psychology","علم النفس ودوافع اللاعبين والملل والتفاعل"]},
{id:"160",path:"knowledge/books/160.md",title:"Chess Wikibook",terms:["chess wikibook","chess tactics","chess opening principles","chess endgame","chess analysis","الشطرنج وألعاب التفكير والاستراتيجيات"]},
{id:"161",path:"knowledge/books/161.md",title:"Card Games Wikibook",terms:["card games wikibook","playing card rules","card game strategy","card game design","card game probabilities","ألعاب الورق والألغاز وقواعدها"]},
{id:"162",path:"knowledge/books/162.md",title:"Business Law Guide",terms:["business law","company law","business contracts","employment rights","commercial obligations","القانون والشركات والعقود وحقوق العمل"]},
{id:"163",path:"knowledge/books/163.md",title:"Dive into Deep Learning",terms:["dive into deep learning","deep learning training","backpropagation","neural network optimization","deep learning architectures","تدريب نماذج الذكاء الاصطناعي والتعلم العميق"]},
{id:"164",path:"knowledge/books/164.md",title:"Mathematics for Machine Learning",terms:["mathematics for machine learning","linear algebra ml","gradient descent mathematics","probability for machine learning","pca mathematics","الرياضيات المستخدمة في تعلم الآلة والذكاء الاصطناعي"]},
{id:"165",path:"knowledge/books/165.md",title:"Advanced Cybersecurity Guide",terms:["advanced cybersecurity","security threat modeling","zero trust architecture","cloud security hardening","vulnerability management","الأمن السيبراني المتقدم وحماية السيرفرات والشبكات"]}
,{id:"166",path:"knowledge/books/166.md",title:"Mimo Character Guide",terms:["mimo","mimo character","mimo robot","mimo mascot","mimo appearance","mimo animation","mimo states","mimo chat bridge","ميمو","شخصية ميمو","روبوت ميمو","شكل ميمو","حركة ميمو","حركات ميمو","تعبيرات ميمو","حالات ميمو","تاج ميمو","عباءة ميمو","عيون ميمو","دور ميمو","كلام ميمو","صوت ميمو"]}
];
const stop=new Set(["من","في","على","عن","الى","الي","ما","ماذا","كيف","ازاي","عايز","عاوز","محتاج","اعمل","اعمللي","اشرح","لي","هو","هي","ده","دي","هذا","هذه","مع","و","the","a","an","and","or","to","for","of","is","how","what","make","build","please"]);
const synonyms={
"اندرويد":["android","كوتلن","موبايل"],"android":["اندرويد","kotlin","موبايل"],
"تطبيق":["برنامج","موبايل","واجهات"],"برنامج":["تطبيق","برمجة"],"موبايل":["android","flutter","dart"],
"موقع":["html","css","javascript","صفحات ويب"],"ويب":["html","css","javascript","متصفح"],
"بيانات":["sql","python","csv","قواعد البيانات"],"قاعدة":["sql","جداول","استعلام"],
"لعبة":["العاب","c#","سي شارب","نقاط"],"العاب":["لعبة","c#","سي شارب"],
"مستودع":["git","github","نسخ"],"تغييرات":["git","commit","كوميت"],
"نوع":["typescript","انواع"],"تصميم":["html","css","واجهات"],
"جوكر":["joker","joker project"],"ميمو":["mimo"]
};
function normalize(value){
 return String(value||"").toLowerCase().normalize("NFKC")
 .replace(/[\u064B-\u065F\u0670\u0640]/g,"")
 .replace(/[أإآٱ]/g,"ا").replace(/ى/g,"ي").replace(/ة/g,"ه")
 .replace(/ئ/g,"ي").replace(/[^\p{L}\p{N}#+.]+/gu," ").trim();
}
function tokens(value){
 const raw=normalize(value).split(/\s+/).filter(t=>t.length>1&&!stop.has(t));
 const expanded=new Set(raw);
 for(const t of raw){
  const key=synonyms[t]?t:(t.startsWith("و")&&synonyms[t.slice(1)]?t.slice(1):t);
  if(key!==t)expanded.add(key);
  (synonyms[key]||[]).forEach(x=>expanded.add(normalize(x)));
 }
 return [...expanded];
}
function scoreBook(book,queryTokens,normalizedQuery){
 const terms=book.terms.map(normalize);
 let score=0;
 for(const token of queryTokens){
  if(terms.includes(token))score+=3;
  else if(terms.some(term=>term.includes(token)||token.includes(term)))score+=1;
 }
 const title=normalize(book.title);
 for(const token of queryTokens)if(title.includes(token))score+=2;
 if(normalizedQuery.length>3&&normalize(book.title).includes(normalizedQuery))score+=5;
 return score;
}
function classifyIntent(query){
 const q=normalize(query);
 const patterns=[
  ["debug",/(\\bdebug\\b|\\bfix\\b|\\berror\\b|\\bbug\\b|صلح|اصلح|خطا|مشكله|عطل|مش شغال|لا يعمل)/],
  ["compare",/(\\bcompare\\b|\\bdifference\\b|قارن|الفرق|مقارنه|مقارنة)/],
  ["summarize",/(\\bsummarize\\b|\\bsummary\\b|لخص|تلخيص|ملخص)/],
  ["howto",/(\\bhow\\b|\\bsteps?\\b|ازاي|كيف|طريقه|طريقة|خطوات)/],
  ["create",/(\\bcreate\\b|\\bbuild\\b|\\bmake\\b|\\bdevelop\\b|اعمل|اصنع|انشئ|أنشئ|ابني|برمج|صمم|صمّم|طور|طوّر)/],
  ["explain",/(\\bexplain\\b|\\bwhat\\b|\\bwhy\\b|اشرح|شرح|يعني|ماهو|ماهي|ايه هو|ايه هي)/]
 ];
 for(const [intent,pattern] of patterns)if(pattern.test(q))return intent;
 return "question";
}
function analyze(query,limit=3){
 const intent=classifyIntent(query);
 const matches=select(query,limit);
 const best=matches[0]||null,second=matches[1]||null;
 const confidence=!best?0:Math.min(1,best.score/(best.score+(second?.score||0)+1));
 return {intent,books:matches,selectedBook:best,confidence:Number(confidence.toFixed(2)),needsClarification:!best||confidence<0.18};
}
function select(query,limit=3){
 const normalizedQuery=normalize(query),queryTokens=tokens(query);
 if(!queryTokens.length)return [];
 const max=Math.max(1,Math.min(5,Number(limit)||3));
 return books.map(book=>({book,score:scoreBook(book,queryTokens,normalizedQuery)}))
  .filter(x=>x.score>=3)
  .sort((a,b)=>b.score-a.score||a.book.id.localeCompare(b.book.id))
  .slice(0,max).map(x=>({...x.book,score:x.score}));
}
function sectionFor(content,query){
 const lines=String(content||"").split(/\r?\n/),sections=[];
 let current={title:"مقدمة",body:""};
 for(const line of lines){
  const heading=line.match(/^#{2,3}\s+(.+)$/);
  if(heading){if(current.body.trim())sections.push(current);current={title:heading[1].trim(),body:""};}
  else current.body+=" "+line;
 }
 if(current.body.trim())sections.push(current);
 if(!sections.length)return "غير محدد";
 const queryTokens=tokens(query);
 const ranked=sections.map(section=>{
  const titleTokens=tokens(section.title),bodyTokens=new Set(tokens(section.body));
  const titleHits=queryTokens.filter(t=>titleTokens.some(x=>x===t||x.includes(t)||t.includes(x))).length;
  const bodyHits=queryTokens.filter(t=>bodyTokens.has(t)).length;
  return {title:section.title,score:titleHits*4+bodyHits};
 }).sort((a,b)=>b.score-a.score);
 return ranked[0]?.score>0?ranked[0].title:sections[0].title;
}
function attribute(library,plan,query){
 const sources=(Array.isArray(library)?library:[]).map(book=>({
  id:String(book.id||"").padStart(3,"0"),title:String(book.title||"كتاب بدون عنوان"),
  path:String(book.path||""),section:sectionFor(book.content,query),
  retrievalScore:Number(book.score)||0
 }));
 const maxRetrievalScore=Math.max(1,...sources.map(source=>source.retrievalScore));
 sources.forEach(source=>{source.matchPercent=source.retrievalScore>0?Math.round(source.retrievalScore/maxRetrievalScore*100):0;});
 const confidence=sources.length?Math.max(0,Math.min(1,Number(plan?.confidence)||0)):0;
 return {
  kind:sources.length?"library":"not-retrieved",sources,
  confidencePercent:Math.round(confidence*100),
  confidenceLabel:!sources.length?"غير متاح":confidence>=0.7?"مرتفع":confidence>=0.4?"متوسط":"محدود",
  note:sources.length?"تقدير لقوة تطابق السؤال مع المصادر المسترجعة، وليس ضمانًا لصحة كل تفاصيل الإجابة.":"لم يتم استرجاع كتاب مناسب؛ لا يمكن نسبة الإجابة إلى مكتبة Joker."
 };
}
const cache=new Map();
async function readBookContent(book){
 if(typeof module!=="undefined"&&module.exports&&typeof require==="function"){
  const fs=require("node:fs/promises");
  const path=require("node:path");
  return fs.readFile(path.join(__dirname,book.path),"utf8");
 }
 const response=await fetch(book.path,{cache:"force-cache"});
 if(!response.ok)throw Error("تعذر تحميل المصدر "+book.path);
 return response.text();
}
async function find(query,limit=3){
 const selected=select(query,limit);
 return Promise.all(selected.map(async book=>{
  if(cache.has(book.id)){const hit=cache.get(book.id);cache.delete(book.id);cache.set(book.id,hit);return hit;}
  const item={id:book.id,path:book.path,title:book.title,score:book.score,content:await readBookContent(book)};
  cache.set(book.id,item);
  while(cache.size>2)cache.delete(cache.keys().next().value);
  return item;
 }));
}
const api=Object.freeze({find,select,classifyIntent,analyze,attribute,clear:()=>cache.clear(),catalog:()=>books.map(({id,path,title})=>({id,path,title}))});
root.JokerKnowledge=api;
if(typeof module!=="undefined"&&module.exports)module.exports=api;
})(globalThis);

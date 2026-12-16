// بيانات «وضع السائح»: مكتبة معالم مصرية حقيقية (بصور حقيقية وتواريخ)،
// ومطاعم وفنادق مقيّمة بآراء المواطنين، وسفارات، وأوقات طيران تقديرية.
// المحتوى مكتوب بثلاث لغات (عربي/إنجليزي/فرنسي) والبنية جاهزة لأي لغة تانية.

// مكتبة المعالم — الصور من ويكيبيديا (مصادر حرة) ومحفوظة في public/landmarks
export const LANDMARKS = [
  {
    id: 'giza',
    photo: '/landmarks/giza.jpg',
    lat: 29.9792, lng: 31.1342, city: { ar: 'الجيزة', en: 'Giza', fr: 'Gizeh' },
    name: { ar: 'أهرامات الجيزة', en: 'Pyramids of Giza', fr: 'Pyramides de Gizeh' },
    period: { ar: 'حوالي ٢٥٦٠ قبل الميلاد', en: 'Around 2560 BC', fr: 'Vers 2560 av. J.-C.' },
    builder: { ar: 'الملك خوفو وخفرع ومنقرع', en: 'Kings Khufu, Khafre and Menkaure', fr: 'Les rois Khéops, Khéphren et Mykérinos' },
    why: {
      ar: 'مقابر ملكية ضخمة للملوك الثلاثة، وبُنيت عشان تضمن حياة الملك بعد الموت وتعلن قوة الدولة القديمة.',
      en: 'Huge royal tombs for the three kings, built to secure the king’s afterlife and show the power of the Old Kingdom.',
      fr: 'D’immenses tombeaux royaux pour les trois rois, destinés à assurer leur vie après la mort et à affirmer la puissance de l’Ancien Empire.',
    },
    before: {
      ar: 'قبل آلاف السنين كانت المنطقة كلها جبانة ملكية فيها معابد وممرات ومقابر صغيرة، وكان سطح الهرم الأكبر مغطى بطبقة حجر جيري أملس لامع.',
      en: 'Thousands of years ago the whole plateau was a royal necropolis with temples, causeways and smaller tombs, and the Great Pyramid was covered in smooth, shining limestone.',
      fr: 'Il y a des milliers d’années, tout le plateau était une nécropole royale avec temples, chaussées et tombes, et la Grande Pyramide était recouverte d’un calcaire lisse et brillant.',
    },
    history: {
      ar: 'الهرم الأكبر كان أطول مبنى في العالم لأكثر من ٣٨٠٠ سنة، وفضل جزء من عجائب الدنيا السبع القديمة الوحيد اللي لسه موجود. أبوالهول قاعد جنبه بيحرس الجبانة.',
      en: 'The Great Pyramid was the tallest building on earth for over 3,800 years and is the only surviving wonder of the ancient world. The Sphinx still guards the necropolis beside it.',
      fr: 'La Grande Pyramide est restée le plus haut bâtiment du monde pendant plus de 3 800 ans et reste la seule merveille antique encore debout. Le Sphinx garde toujours la nécropole.',
    },
  },
  {
    id: 'karnak',
    photo: '/landmarks/karnak.jpg',
    lat: 25.7188, lng: 32.6573, city: { ar: 'الأقصر', en: 'Luxor', fr: 'Louxor' },
    name: { ar: 'معابد الكرنك', en: 'Karnak Temples', fr: 'Temples de Karnak' },
    period: { ar: 'من ٢٠٠٠ قبل الميلاد لحوالي ١٠٠ قبل الميلاد', en: 'From 2000 BC to about 100 BC', fr: 'De 2000 à environ 100 av. J.-C.' },
    builder: { ar: 'أمنحتب الثالث ورمسيس الثاني وتحتمس الثالث', en: 'Amenhotep III, Ramses II and Thutmose III', fr: 'Aménophis III, Ramsès II et Thoutmosis III' },
    why: {
      ar: 'كان المركز الديني الأهم لعبادة آمون رع، وكل ملك كان بيضيف قاعة أو مسلة عشان يسجّل انتصاراته.',
      en: 'It was the main religious centre for the god Amun-Ra, and each king added a hall or an obelisk to record his victories.',
      fr: 'C’était le principal centre religieux du dieu Amon-Rê ; chaque roi y ajoutait une salle ou un obélisque pour célébrer ses victoires.',
    },
    before: {
      ar: 'قبل البناء كانت منطقة رملية على ضفة النيل، واتحوّلت على مدى ٢٠٠٠ سنة لمجموعة معابد متوصلة ببعضها بطريق الكباش.',
      en: 'Before construction it was sandy ground by the Nile, and over 2,000 years it grew into connected temples linked by the avenue of ram-headed sphinxes.',
      fr: 'Avant les travaux, ce n’était que du sable au bord du Nil ; en 2 000 ans, l’ensemble est devenu un grand complexe relié par l’allée des sphinx à tête de bélier.',
    },
    history: {
      ar: 'قاعة الأعمدة الكبرى فيها ١٣٤ عمود، بعضهم بارتفاع ٢١ متر. المعبد لسه بيتم اكتشاف أجزاء منه لحد النهارده.',
      en: 'The Great Hypostyle Hall has 134 columns, some 21 metres tall. Parts of the site are still being uncovered today.',
      fr: 'La grande salle hypostyle compte 134 colonnes, dont certaines de 21 mètres. Des parties du site sont encore fouillées aujourd’hui.',
    },
  },
  {
    id: 'abusimbel',
    photo: '/landmarks/abusimbel.jpg',
    lat: 22.3372, lng: 31.6258, city: { ar: 'أسوان', en: 'Aswan', fr: 'Assouan' },
    name: { ar: 'معبد أبو سمبل', en: 'Abu Simbel Temples', fr: 'Temples d’Abou Simbel' },
    period: { ar: 'حوالي ١٢٦٤ قبل الميلاد', en: 'Around 1264 BC', fr: 'Vers 1264 av. J.-C.' },
    builder: { ar: 'الملك رمسيس الثاني', en: 'King Ramses II', fr: 'Le roi Ramsès II' },
    why: {
      ar: 'اتبنى لتخليد انتصار رمسيس الثاني في معركة قادش، وكمان عشان يثبّت نفوذ مصر على حدود النوبة.',
      en: 'Built to celebrate Ramses II’s victory at the Battle of Kadesh and to assert Egyptian power on the Nubian border.',
      fr: 'Édifié pour célébrer la victoire de Ramsès II à Qadesh et affirmer la puissance égyptienne à la frontière nubienne.',
    },
    before: {
      ar: 'قبل النقل كان المعبد محفور في الجبل على ضفة النيل، ولما اتغطى بمياه بحيرة ناصر بعد السد العالي اتقصّ لحتت واتعاد تركيبه أعلى بـ ٦٥ متر.',
      en: 'It was carved into the cliff beside the Nile; when Lake Nasser rose after the High Dam, it was cut into blocks and rebuilt 65 metres higher.',
      fr: 'Taillé dans la falaise au bord du Nil, il a été découpé en blocs et remonté 65 mètres plus haut quand le lac Nasser a monté après le haut barrage.',
    },
    history: {
      ar: 'أشهر حاجة فيه إن شعاع الشمس بيدخل في ٢٢ فبراير و٢٢ أكتوبر كل سنة لحد أعمق نقطة في المعبد.',
      en: 'Its most famous feature: sunlight reaches the innermost sanctuary twice a year, on 22 February and 22 October.',
      fr: 'Sa particularité la plus célèbre : le soleil atteint le sanctuaire deux fois par an, les 22 février et 22 octobre.',
    },
  },
  {
    id: 'luxor',
    photo: '/landmarks/luxor.jpg',
    lat: 25.6995, lng: 32.6391, city: { ar: 'الأقصر', en: 'Luxor', fr: 'Louxor' },
    name: { ar: 'معبد الأقصر', en: 'Luxor Temple', fr: 'Temple de Louxor' },
    period: { ar: 'حوالي ١٤٠٠ قبل الميلاد', en: 'Around 1400 BC', fr: 'Vers 1400 av. J.-C.' },
    builder: { ar: 'أمنحتب الثالث ورمسيس الثاني', en: 'Amenhotep III and Ramses II', fr: 'Aménophis III et Ramsès II' },
    why: {
      ar: 'اتبنى لعبادة آمون، وكان نقطة الوصول في عيد الأوبت السنوي اللي كانت فيه المراكب المقدسة بتيجي من الكرنك.',
      en: 'Built for the cult of Amun and used as the arrival point of the annual Opet festival, when sacred barques came from Karnak.',
      fr: 'Consacré au culte d’Amon, il servait d’arrivée à la fête d’Opet, quand les barques sacrées venaient de Karnak.',
    },
    before: {
      ar: 'قبل ما يتبني كان فيه معبد صغير من عصر الدولة الوسطى في نفس المكان، وبعدها اتوسّع المعبد ناحية النيل بمسار أبو الهول.',
      en: 'A smaller Middle Kingdom temple stood here first; the complex was later extended towards the Nile with a sphinx avenue.',
      fr: 'Un petit temple du Moyen Empire occupait d’abord le site ; l’ensemble a ensuite été étendu vers le Nil avec une allée de sphinx.',
    },
    history: {
      ar: 'قدام المعبد مسلة من الجرانيت الوردي، وتوأمها التاني موجود في باريس. المعبد مفتوح بالليل وإضاءته من أجمل حاجات المدينة.',
      en: 'A pink granite obelisk stands at the entrance; its twin is in Paris. The temple is open at night and its lighting is one of the city’s highlights.',
      fr: 'Un obélisque de granit rose se dresse à l’entrée ; son jumeau est à Paris. Le temple est ouvert la nuit et son éclairage est magnifique.',
    },
  },
  {
    id: 'philae',
    photo: '/landmarks/philae.jpg',
    lat: 24.0258, lng: 32.8844, city: { ar: 'أسوان', en: 'Aswan', fr: 'Assouan' },
    name: { ar: 'معبد فيلة', en: 'Philae Temple', fr: 'Temple de Philae' },
    period: { ar: 'حوالي ٣٨٠ قبل الميلاد', en: 'Around 380 BC', fr: 'Vers 380 av. J.-C.' },
    builder: { ar: 'بطليموس الثاني ومن بعده الرومان', en: 'Ptolemy II and later the Romans', fr: 'Ptolémée II puis les Romains' },
    why: {
      ar: 'كان آخر معقل لعبادة الإلهة إيزيس في مصر، وفضل شغال لحد القرن السادس الميلادي.',
      en: 'It was the last stronghold of the cult of the goddess Isis in Egypt and stayed active until the sixth century AD.',
      fr: 'Dernier bastion du culte de la déesse Isis en Égypte, il est resté actif jusqu’au VIe siècle.',
    },
    before: {
      ar: 'المعبد كان في الأصل على جزيرة فيلة اللي غرقت بمياه السد العالي، فاتفكّك حجر حجر واتنقل لجزيرة أجيليكا.',
      en: 'It originally stood on the flooded island of Philae; after the High Dam it was dismantled stone by stone and rebuilt on Agilkia Island.',
      fr: 'Il se trouvait sur l’île de Philae, submergée après le haut barrage : il a été démonté pierre par pierre et remonté sur l’île d’Agilkia.',
    },
    history: {
      ar: 'الوصول ليه بالقارب من أسوان، وده جزء من المتعة. فيه نقوش قبطية ويونانية على جدرانه من عصور مختلفة.',
      en: 'You reach it by boat from Aswan, which is part of the experience. Its walls carry Coptic and Greek inscriptions from several periods.',
      fr: 'On y accède en bateau depuis Assouan, ce qui fait partie du charme. Ses murs portent des inscriptions coptes et grecques.',
    },
  },
  {
    id: 'citadel',
    photo: '/landmarks/citadel.jpg',
    lat: 30.0299, lng: 31.2612, city: { ar: 'القاهرة', en: 'Cairo', fr: 'Le Caire' },
    name: { ar: 'قلعة صلاح الدين', en: 'Citadel of Saladin', fr: 'Citadelle de Saladin' },
    period: { ar: 'من ١١٧٦ ميلادية', en: 'From 1176 AD', fr: 'À partir de 1176' },
    builder: { ar: 'صلاح الدين الأيوبي ومحمد علي باشا', en: 'Salah al-Din al-Ayyubi and Muhammad Ali Pasha', fr: 'Saladin puis Méhémet Ali' },
    why: {
      ar: 'اتبنى الحصن ده عشان يحمي القاهرة من هجمات الصليبيين، وبعدها بقى مقر الحكم لأكثر من ٧٠٠ سنة.',
      en: 'It was built to defend Cairo from the Crusaders and later served as the seat of power for more than 700 years.',
      fr: 'Cette forteresse devait protéger Le Caire des croisés ; elle est ensuite restée le siège du pouvoir pendant plus de 700 ans.',
    },
    before: {
      ar: 'قبل القلعة كان المكان جبل مقطم الخالي، وأول ما اتبنى الحصن كانت الأبراج والبدنيات بس، وبعد كده جواها مساجد وقصور ومدارس.',
      en: 'Before the citadel, the spot was the bare Muqattam hill; the first fortress was towers and walls, and palaces, mosques and schools came later.',
      fr: 'Avant la citadelle, ce n’était que la colline nue du Muqattam ; tours et murs d’abord, puis palais, mosquées et écoles.',
    },
    history: {
      ar: 'جامع محمد علي اللي جواها أشهر حاجة فيها بقبابه ومآذنه، ومن الحصن بتشوف القاهرة كلها من فوق.',
      en: 'The Muhammad Ali Mosque with its domes and minarets is its best-known landmark, and the terrace gives a full view over Cairo.',
      fr: 'La mosquée Méhémet Ali, avec ses dômes et ses minarets, est l’élément le plus célèbre ; la terrasse offre une vue sur tout Le Caire.',
    },
  },
]

// مطاعم وفنادق — التقييم من المواطنين والسعر تقديري بالجنيه
export const PLACES = [
  { id: 'p1', kind: 'restaurant', name: { ar: 'أبو شقرة', en: 'Abou Shakra' }, city: { ar: 'الدقي', en: 'Dokki' }, tag: { ar: 'مشويات', en: 'Grills' }, rating: 4.5, reviews: 1240, price: 380, lat: 30.0389, lng: 31.2007 },
  { id: 'p2', kind: 'restaurant', name: { ar: 'زوبا', en: 'Zooba' }, city: { ar: 'الزمالك', en: 'Zamalek' }, tag: { ar: 'أكل مصري', en: 'Egyptian' }, rating: 4.6, reviews: 2110, price: 120, lat: 30.0605, lng: 31.2194 },
  { id: 'p3', kind: 'restaurant', name: { ar: 'فلفلة', en: 'Felfela' }, city: { ar: 'وسط البلد', en: 'Downtown' }, tag: { ar: 'فول وطعمية', en: 'Foul & falafel' }, rating: 4.3, reviews: 3320, price: 90, lat: 30.0452, lng: 31.2416 },
  { id: 'p4', kind: 'restaurant', name: { ar: 'نجيب محفوظ', en: 'Naguib Mahfouz Café' }, city: { ar: 'الحسين', en: 'Hussein' }, tag: { ar: 'مطبخ شرقي', en: 'Oriental' }, rating: 4.7, reviews: 980, price: 450, lat: 30.0477, lng: 31.2617 },
  { id: 'p5', kind: 'restaurant', name: { ar: 'صبحي كابر', en: 'Sobhy Kaber' }, city: { ar: 'المهندسين', en: 'Mohandessin' }, tag: { ar: 'مشويات', en: 'Grills' }, rating: 4.4, reviews: 1870, price: 250, lat: 30.0595, lng: 31.2010 },
  { id: 'p6', kind: 'hotel', name: { ar: 'ماريوت الزمالك', en: 'Cairo Marriott Zamalek' }, city: { ar: 'الزمالك', en: 'Zamalek' }, tag: { ar: '٥ نجوم · على النيل', en: '5 stars · Nile view' }, rating: 4.6, reviews: 5400, price: 4800, lat: 30.0621, lng: 31.2210 },
  { id: 'p7', kind: 'hotel', name: { ar: 'سوفيتيل الجزيرة', en: 'Sofitel Gezirah' }, city: { ar: 'الزمالك', en: 'Zamalek' }, tag: { ar: '٥ نجوم · هادي', en: '5 stars · quiet' }, rating: 4.7, reviews: 4100, price: 6200, lat: 30.0470, lng: 31.2280 },
  { id: 'p8', kind: 'hotel', name: { ar: 'ستينبرجر التحرير', en: 'Steigenberger Tahrir' }, city: { ar: 'وسط البلد', en: 'Downtown' }, tag: { ar: '٥ نجوم · وسط البلد', en: '5 stars · downtown' }, rating: 4.4, reviews: 3600, price: 3900, lat: 30.0452, lng: 31.2360 },
  { id: 'p9', kind: 'hotel', name: { ar: 'فور سيزونز نايل بلازا', en: 'Four Seasons Nile Plaza' }, city: { ar: 'جاردن سيتي', en: 'Garden City' }, tag: { ar: '٥ نجوم · أفخم', en: '5 stars · luxury' }, rating: 4.8, reviews: 2900, price: 9500, lat: 30.0403, lng: 31.2306 },
  { id: 'p10', kind: 'hotel', name: { ar: 'سوفيتيل وينتر بالاس', en: 'Sofitel Winter Palace' }, city: { ar: 'الأقصر', en: 'Luxor' }, tag: { ar: '٥ نجوم · تاريخي', en: '5 stars · historic' }, rating: 4.9, reviews: 1700, price: 5200, lat: 25.6989, lng: 32.6400 },
]

// سفارات في القاهرة — العنوان والتليفون والإحداثيات
export const EMBASSIES = {
  DE: { country: { ar: 'ألمانيا', en: 'Germany', fr: 'Allemagne' }, name: { ar: 'سفارة ألمانيا', en: 'Embassy of Germany', fr: 'Ambassade d’Allemagne' }, address: { ar: '٨ شارع حسن صبري، الزمالك', en: '8 Hassan Sabry St, Zamalek', fr: '8 rue Hassan Sabry, Zamalek' }, phone: '+20 2 2728 2100', lat: 30.0642, lng: 31.2201, hours: { ar: 'الأحد — الخميس، ٩ ص — ١٢ م', en: 'Sun–Thu, 9 am–12 pm', fr: 'dim.–jeu., 9 h–12 h' } },
  FR: { country: { ar: 'فرنسا', en: 'France', fr: 'France' }, name: { ar: 'سفارة فرنسا', en: 'Embassy of France', fr: 'Ambassade de France' }, address: { ar: '٢٩ شارع شارل ديجول، الجيزة', en: '29 Charles de Gaulle St, Giza', fr: '29 rue Charles de Gaulle, Gizeh' }, phone: '+20 2 3574 8100', lat: 30.0368, lng: 31.2140, hours: { ar: 'الأحد — الخميس، ٨:٣٠ ص — ١٢:٣٠ م', en: 'Sun–Thu, 8:30 am–12:30 pm', fr: 'dim.–jeu., 8 h 30–12 h 30' } },
  ES: { country: { ar: 'إسبانيا', en: 'Spain', fr: 'Espagne' }, name: { ar: 'سفارة إسبانيا', en: 'Embassy of Spain', fr: 'Ambassade d’Espagne' }, address: { ar: '٤١ شارع إسرائيل، الدقي، الجيزة', en: '41 Israel St, Dokki, Giza', fr: '41 rue Israel, Dokki, Gizeh' }, phone: '+20 2 3336 7100', lat: 30.0396, lng: 31.2054, hours: { ar: 'الأحد — الخميس، ٩ ص — ١ م', en: 'Sun–Thu, 9 am–1 pm', fr: 'dim.–jeu., 9 h–13 h' } },
  GB: { country: { ar: 'بريطانيا', en: 'United Kingdom', fr: 'Royaume-Uni' }, name: { ar: 'سفارة بريطانيا', en: 'British Embassy', fr: 'Ambassade britannique' }, address: { ar: '٧ شارع أحمد راغب، جاردن سيتي', en: '7 Ahmed Ragheb St, Garden City', fr: '7 rue Ahmed Ragheb, Garden City' }, phone: '+20 2 2791 6000', lat: 30.0360, lng: 31.2296, hours: { ar: 'الأحد — الخميس، ٨ ص — ٣ م', en: 'Sun–Thu, 8 am–3 pm', fr: 'dim.–jeu., 8 h–15 h' } },
}

// أوقات طيران تقديرية (رحلات مباشرة) + منطقة تناسب ثقافة كل بلد
export const ORIGINS = {
  DE: { country: { ar: 'ألمانيا', en: 'Germany', fr: 'Allemagne' }, city: { ar: 'فرانكفورت', en: 'Frankfurt', fr: 'Francfort' }, hours: '4:20', area: { ar: 'الزمالك والمهندسين', en: 'Zamalek and Mohandessin', fr: 'Zamalek et Mohandessin' }, note: { ar: 'مناطق هادية فيها مطاعم أوروبية وكافيهات، وقريبة من السفارة.', en: 'Quiet districts with European restaurants and cafés, close to the embassy.', fr: 'Quartiers calmes avec restaurants européens et cafés, près de l’ambassade.' } },
  FR: { country: { ar: 'فرنسا', en: 'France', fr: 'France' }, city: { ar: 'باريس', en: 'Paris', fr: 'Paris' }, hours: '4:35', area: { ar: 'وسط البلد وجاردن سيتي', en: 'Downtown and Garden City', fr: 'Centre-ville et Garden City' }, note: { ar: 'عمارات تاريخية ومقاهي فرنسية الطابع ومتحف المدينة قريب.', en: 'Historic buildings, French-style cafés and the city museum nearby.', fr: 'Immeubles historiques, cafés à la française et le musée de la ville à proximité.' } },
  ES: { country: { ar: 'إسبانيا', en: 'Spain', fr: 'Espagne' }, city: { ar: 'مدريد', en: 'Madrid', fr: 'Madrid' }, hours: '4:50', area: { ar: 'الدقي والمهندسين', en: 'Dokki and Mohandessin', fr: 'Dokki et Mohandessin' }, note: { ar: 'أسعار أهدى من وسط البلد، ومطاعم بحرية كتير، وقريبة من السفارة.', en: 'Calmer prices than downtown, plenty of seafood, close to the embassy.', fr: 'Prix plus doux qu’au centre, beaucoup de poissonneries, près de l’ambassade.' } },
  GB: { country: { ar: 'بريطانيا', en: 'United Kingdom', fr: 'Royaume-Uni' }, city: { ar: 'لندن', en: 'London', fr: 'Londres' }, hours: '4:55', area: { ar: 'جاردن سيتي والزمالك', en: 'Garden City and Zamalek', fr: 'Garden City et Zamalek' }, note: { ar: 'أقرب لمنطقة السفارات، وفنادق بتراس على النيل.', en: 'Closest to the embassy district, with hotels overlooking the Nile.', fr: 'Au plus près du quartier des ambassades, avec des hôtels sur le Nil.' } },
}

// اللغات المتاحة — de/es البنية جاهزة بس المحتوى لسه مش مكتوب
export const LANGUAGES = [
  { id: 'ar', label: 'العربية', ready: true },
  { id: 'en', label: 'English', ready: true },
  { id: 'fr', label: 'Français', ready: true },
  { id: 'de', label: 'Deutsch', ready: false },
  { id: 'es', label: 'Español', ready: false },
]

// خطة إقامة مقترحة حسب عدد الليالي
export const STAY_PLANS = [
  { nights: 3, title: { ar: '٣ ليالي — القاهرة بس', en: '3 nights — Cairo only', fr: '3 nuits — Le Caire seulement' }, plan: { ar: 'المتحف المصري الكبير، القلعة، وخان الخليلي، وليلة على النيل.', en: 'Grand Egyptian Museum, the Citadel, Khan el-Khalili and one Nile evening.', fr: 'Grand Musée égyptien, la citadelle, Khan el-Khalili et une soirée sur le Nil.' } },
  { nights: 5, title: { ar: '٥ ليالي — القاهرة والأقصر', en: '5 nights — Cairo and Luxor', fr: '5 nuits — Le Caire et Louxor' }, plan: { ar: '٣ ليالي القاهرة + طيران داخلي ليلة في الأقصر وزيارة الكرنك والأقصر.', en: '3 nights in Cairo plus a domestic flight and 2 nights in Luxor for Karnak and Luxor Temple.', fr: '3 nuits au Caire puis vol intérieur et 2 nuits à Louxor pour Karnak et le temple de Louxor.' } },
  { nights: 7, title: { ar: '٧ ليالي — القاهرة والأقصر وأسوان', en: '7 nights — Cairo, Luxor and Aswan', fr: '7 nuits — Le Caire, Louxor et Assouan' }, plan: { ar: 'القاهرة، طيران للأقصر، مركب للنيل لأسوان، وفي الطريق الكرنك وفيلة وأبو سمبل.', en: 'Cairo, fly to Luxor, Nile boat to Aswan with Karnak, Philae and Abu Simbel on the way.', fr: 'Le Caire, vol vers Louxor, bateau sur le Nil vers Assouan avec Karnak, Philae et Abou Simbel.' } },
]

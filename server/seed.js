// البيانات الوهمية اللي التطبيق بيبدأ بيها.
// فيها مواطنين، موظفين حكوميين، وبلاغات بحالات مختلفة.

import crypto from 'node:crypto'
import { promisify } from 'node:util'
import { DEMO_IDENTITIES, DEMO_MODE, ECONOMY } from './shared.js'

const scryptAsync = promisify(crypto.scrypt)

export function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 32).toString('hex')
  return { salt, hash }
}

// نسخة غير متزامنة للطلبات: مش بتقفل السيرفر وقت حساب الهاش
export async function hashPasswordAsync(password, salt) {
  const buf = await scryptAsync(String(password), String(salt), 32)
  return { salt, hash: buf.toString('hex') }
}

const now = Date.now()
const daysAgo = (d) => new Date(now - d * 24 * 60 * 60 * 1000).toISOString()
const minsAgo = (m) => new Date(now - m * 60 * 1000).toISOString()

export function buildSeed() {
  if (!DEMO_MODE) throw new Error('Demo mode is required')
  const users = [
    // المواطن التجريبي (مستخدم الديمو)
    {
      id: 'u_citizen',
      name: 'مهيب أحمد',
      nationalId: '30008190102345',
      phone: '01012345678',
      email: 'moheeb@lazem.app',
      username: 'moheeb',
      role: 'citizen',
      sector: null,
      points: 0,
      governorate: 'الجيزة',
      ...hashPassword('123456'),
      createdAt: daysAgo(30),
    },
    // موظف التنمية المحلية (بيشوف البلاغات ويحلها)
    {
      id: 'u_staff_local',
      name: 'أ. هدى مصطفى',
      nationalId: '29505011234567',
      phone: '01198765432',
      email: 'huda@lazem.app',
      username: 'huda_local',
      role: 'staff',
      sector: 'local',
      points: 0,
      governorate: 'الجيزة',
      ...hashPassword('123456'),
      createdAt: daysAgo(40),
    },
    // موظفة الصحة
    {
      id: 'u_staff_health',
      name: 'د. كريم فؤاد',
      nationalId: '29811231234561',
      phone: '01234567890',
      email: 'karim@lazem.app',
      username: 'karim_health',
      role: 'staff',
      sector: 'health',
      points: 0,
      governorate: 'القاهرة',
      ...hashPassword('123456'),
      createdAt: daysAgo(40),
    },
    // مواطنة تانية (بلاغاتها في طابور الموظف)
    {
      id: 'u_sara',
      name: 'سارة عبد الله',
      nationalId: '30203021234563',
      phone: '01555667788',
      email: 'sara@lazem.app',
      username: 'sara',
      role: 'citizen',
      sector: null,
      points: 0,
      governorate: 'القاهرة',
      ...hashPassword('123456'),
      createdAt: daysAgo(20),
    },
    // باقي الأدوار — كل دور ليه لوحته
    {
      id: 'u_police', name: 'أمين شرطة محمود سيد', nationalId: '29703151234569',
      phone: '01099887711', email: 'mahmoud@lazem.app', username: 'mahmoud_police',
      role: 'police', sector: 'police', points: 0, governorate: 'الجيزة',
      rank: 'أمين شرطة أول', station: 'قسم الدقي',
      ...hashPassword('123456'), createdAt: daysAgo(60),
    },
    {
      id: 'u_teacher', name: 'أ. منى عبد الرحمن', nationalId: '29309201234571',
      phone: '01233445566', email: 'mona@lazem.app', username: 'mona_teacher',
      role: 'teacher', sector: 'education', points: 0, governorate: 'الجيزة',
      school: 'مدرسة الجيزة الإعدادية المشتركة', subject: 'رياضيات', teacherCode: 'T-GZ-1409',
      ...hashPassword('123456'), createdAt: daysAgo(90),
    },
    {
      id: 'u_student', name: 'يوسف مهيب', nationalId: '30811251234577',
      phone: '01122334455', email: 'youssef@lazem.app', username: 'youssef',
      role: 'student', sector: 'education', points: 0, governorate: 'الجيزة', rank: 3, prevRank: 5,
      school: 'مدرسة الجيزة الإعدادية المشتركة', class: '٢ إعدادي / ب', schoolCode: 'GZ-14-2207',
      studentCode: 'ST-GZ-2207',
      ...hashPassword('123456'), createdAt: daysAgo(45),
    },
    // أدوار التشغيل: مطوّر المنصة، موظف الدعم، ولجنة المراقبة
    {
      id: 'u_dev', name: 'م. طارق سليم', nationalId: '29605151234569',
      phone: '01066554433', email: 'tarek@lazem.app', username: 'tarek_dev',
      role: 'dev', sector: null, points: 0, governorate: 'القاهرة',
      ...hashPassword('123456'), createdAt: daysAgo(120),
    },
    {
      id: 'u_support', name: 'أ. نهى كامل', nationalId: '29508201234566',
      phone: '01188776655', email: 'noha@lazem.app', username: 'noha_support',
      role: 'support', sector: null, points: 0, governorate: 'الجيزة',
      ...hashPassword('123456'), createdAt: daysAgo(100),
    },
    {
      id: 'u_committee', name: 'أ. سامي عبد الحكيم', nationalId: '28811030145677',
      phone: '01277665544', email: 'samy@lazem.app', username: 'samy_committee',
      role: 'committee', sector: null, points: 0, governorate: 'القاهرة',
      ...hashPassword('123456'), createdAt: daysAgo(80),
    },
    {
      id: 'u_tourist', name: 'Lena Fischer', nationalId: '29901011234583',
      phone: '01555667799', email: 'lena@lazem.app', username: 'lena',
      role: 'tourist', sector: null, points: 0, governorate: 'القاهرة',
      country: 'ألمانيا', language: 'ar',
      ...hashPassword('123456'), createdAt: daysAgo(3),
    },
  ]

  const reports = [
    {
      id: 'r_148',
      code: 'LZM-2026-0148',
      userId: 'u_citizen',
      sector: 'local',
      title: 'صندوق قمامة مكسور في شارع التحرير',
      description: 'الصندوق مكسور والقمامة منتشرة على الرصيف من 3 أيام.',
      address: 'شارع التحرير، الدقي، الجيزة',
      lat: 30.0384,
      lng: 31.2115,
      photo: null,
      status: 'resolved',
      points: ECONOMY.report.low,
      createdAt: daysAgo(5),
      updatedAt: daysAgo(4),
      timeline: [
        { status: 'review', at: daysAgo(5), note: 'تم استلام البلاغ' },
        { status: 'processing', at: daysAgo(5), note: 'تم تحويله لحي الدقي' },
        { status: 'resolved', at: daysAgo(4), note: 'تم استبدال الصندوق وتنظيف المكان' },
      ],
    },
    {
      id: 'r_147',
      code: 'LZM-2026-0147',
      userId: 'u_citizen',
      sector: 'transport',
      title: 'مطب صناعي على كوبري الجيزة',
      description: 'مطب كبير بعد نزلة الكوبري بيضر العربية.',
      address: 'كوبري الجيزة، الجيزة',
      lat: 30.0131,
      lng: 31.2089,
      photo: null,
      status: 'processing',
      points: ECONOMY.report.low,
      createdAt: daysAgo(7),
      updatedAt: daysAgo(6),
      timeline: [
        { status: 'review', at: daysAgo(7), note: 'تم استلام البلاغ' },
        { status: 'processing', at: daysAgo(6), note: 'هيئة الطرق استلمت البلاغ' },
      ],
    },
    {
      id: 'r_145',
      code: 'LZM-2026-0145',
      userId: 'u_citizen',
      sector: 'culture',
      title: 'إضاءة مقطوعة في قصر ثقافة الجيزة',
      description: 'الساحة الرئيسية مظلمة بعد المغرب.',
      address: 'قصر ثقافة الجيزة، الجيزة',
      lat: 30.0272,
      lng: 31.2109,
      photo: null,
      status: 'review',
      points: ECONOMY.report.low,
      createdAt: daysAgo(9),
      updatedAt: daysAgo(9),
      timeline: [{ status: 'review', at: daysAgo(9), note: 'تم استلام البلاغ' }],
    },
    // بلاغات من مواطنين تانيين — دي اللي بتظهر لموظف التنمية المحلية
    {
      id: 'r_201',
      code: 'LZM-2026-0201',
      userId: 'u_sara',
      sector: 'local',
      title: 'تجمع مياه راكدة أمام مدرسة',
      description: 'مياه راكدة وبعوض قدام بوابة المدرسة.',
      address: 'شارع مصطفى النحاس، مدينة نصر، القاهرة',
      lat: 30.0596,
      lng: 31.3309,
      photo: null,
      status: 'review',
      points: ECONOMY.report.low,
      createdAt: daysAgo(1),
      updatedAt: daysAgo(1),
      timeline: [{ status: 'review', at: daysAgo(1), note: 'تم استلام البلاغ' }],
    },
    {
      id: 'r_202',
      code: 'LZM-2026-0202',
      userId: 'u_sara',
      sector: 'local',
      title: 'أعمدة إنارة مطفية في شارع كامل',
      description: '6 أعمدة إنارة مش شغالة من أسبوع.',
      address: 'شارع عباس العقاد، مدينة نصر، القاهرة',
      lat: 30.0555,
      lng: 31.3405,
      photo: null,
      status: 'review',
      points: ECONOMY.report.low,
      createdAt: daysAgo(2),
      updatedAt: daysAgo(2),
      timeline: [{ status: 'review', at: daysAgo(2), note: 'تم استلام البلاغ' }],
    },
  ]

  const transactions = [
    { id: 't1', userId: 'u_citizen', title: 'بلاغ تم حله — صندوق قمامة مكسور', points: ECONOMY.report.low, createdAt: daysAgo(4) },
    { id: 't2', userId: 'u_citizen', title: 'مكافأة تفوق دراسي', points: ECONOMY.school, createdAt: daysAgo(14) },
    { id: 't3', userId: 'u_citizen', title: 'استبدال: ٢ رغيف على البطاقة التموينية', points: -ECONOMY.redeem.find((option) => option.id === 'ration').min, createdAt: daysAgo(18) },
    { id: 't4', userId: 'u_citizen', title: 'تنظيف منطقة — قبل وبعد', points: ECONOMY.cleanup, createdAt: daysAgo(22) },
    { id: 't5', userId: 'u_citizen', title: 'رصيد تجريبي سابق', points: 1010, createdAt: daysAgo(30) },
    { id: 't6', userId: 'u_sara', title: 'رصيد تجريبي سابق', points: 310, createdAt: daysAgo(10) },
    { id: 't_t1', userId: 'u_tourist', title: 'رصيد تجريبي سابق', points: 120, createdAt: daysAgo(3) },
    // نقاط الطالب — آخر أسبوع
    { id: 't_s1', userId: 'u_student', title: 'مكافأة مسابقة مدرسية سابقة', points: 100, createdAt: daysAgo(1) },
    { id: 't_s2', userId: 'u_student', title: 'حضور كامل الشهر', points: ECONOMY.attendance, createdAt: daysAgo(3) },
    { id: 't_s3', userId: 'u_student', title: 'المركز الأول في مسابقة الرياضيات', points: ECONOMY.school, createdAt: daysAgo(5) },
    { id: 't_s4', userId: 'u_student', title: 'رصيد تجريبي سابق', points: 130, createdAt: daysAgo(20) },
  ]

  for (const user of users) {
    const fixture = DEMO_IDENTITIES[user.nationalId]
    if (fixture?.id !== user.id) throw new Error('Demo identity fixture mismatch')
    user.demoFixture = true
    user.governorate = fixture.governorate
    user.points = transactions.filter((tx) => tx.userId === user.id).reduce((sum, tx) => sum + tx.points, 0)
  }

  // خمس بلاغات على نفس المكان (نفس القطاع وقريبين من بعض) — دي المجموعة اللي
  // الموظف بيشوفها كـ«مشكلة أكبر من بلاغ واحد». وبلاغات محلولة الشهر ده للمنطقة.
  const CLUSTER_SPOT = { lat: 30.0384, lng: 31.2115, address: 'شارع التحرير، الدقي، الجيزة' }
  const clusterReports = [
    { id: 'rep_cl1', title: 'قمامة متراكمة أمام العقار', status: 'review', age: 1.2, user: 'u_citizen' },
    { id: 'rep_cl2', title: 'أكياس قمامة على الرصيف', status: 'review', age: 2.1, user: 'u_sara' },
    { id: 'rep_cl3', title: 'قمامة متراكمة ومياه راكدة', status: 'processing', age: 3.4, user: 'u_student' },
    { id: 'rep_cl4', title: 'صندوق قمامة مكسور والزبالة حواليه', status: 'review', age: 4.5, user: 'u_sara' },
    { id: 'rep_cl5', title: 'تراكم قمامة يعطل الرصيف', status: 'review', age: 5.2, user: 'u_citizen' },
  ].map((c) => ({
    id: c.id,
    userId: c.user,
    sector: 'local',
    category: 'garbage',
    severity: 'mid',
    title: c.title,
    description: 'الزبالة متجمعة في نفس المكان من أكتر من أسبوع والريحة وحشة والناس بتعدي في الشارع.',
    address: CLUSTER_SPOT.address,
    lat: CLUSTER_SPOT.lat + (Math.random() - 0.5) * 0.0006,
    lng: CLUSTER_SPOT.lng + (Math.random() - 0.5) * 0.0006,
    photo: null,
    status: c.status,
    code: 'LZM-2026-' + c.id.slice(-2) + '01',
    points: ECONOMY.report.mid,
    createdAt: daysAgo(c.age),
    updatedAt: daysAgo(c.age),
    timeline: [{ status: c.status, at: daysAgo(c.age), note: 'البلاغ اتسجل من التطبيق' }],
  }))

  // بلاغات اتحلت الشهر ده في نفس المحافظة (عشان إحصائيات المنطقة تبقى حقيقية)
  const resolvedThisMonth = [
    { id: 'rep_rm1', userId: 'u_sara', title: 'إنارة مطفية في شارع مصدق', sector: 'local', category: 'light', age: 3 },
    { id: 'rep_rm2', userId: 'u_student', title: 'حفر في الطريق قدام المدرسة', sector: 'local', category: 'pothole', age: 6 },
    { id: 'rep_rm3', userId: 'u_sara', title: 'مياه راكدة بعد كسر ماسورة', sector: 'local', category: 'water', age: 9 },
    { id: 'rep_rm4', userId: 'u_citizen', title: 'سيارة متروكة من أسبوعين', sector: 'local', category: 'abandoned', age: 12 },
  ].map((r) => ({
    id: r.id,
    userId: r.userId,
    sector: r.sector,
    category: r.category,
    severity: 'low',
    title: r.title,
    description: 'اتصلحت بعد ما الجهة استلمت البلاغ.',
    address: 'الدقي، الجيزة',
    lat: 30.0381,
    lng: 31.2007,
    photo: null,
    status: 'resolved',
    code: 'LZM-2026-' + r.id.slice(-2) + '77',
    points: ECONOMY.report.low,
    createdAt: daysAgo(r.age + 2),
    updatedAt: daysAgo(r.age),
    timeline: [
      { status: 'review', at: daysAgo(r.age + 2), note: 'البلاغ اتسجل من التطبيق' },
      { status: 'resolved', at: daysAgo(r.age), note: 'تم الحل في الموقع' },
    ],
  }))

  // الإشعارات بنفس شكل اللي السيرفر بيولّده: نص + نوع + قيم المتغيّرات
  const notifications = [
    {
      id: 'n1',
      userId: 'u_citizen',
      title: 'بلاغك اتحل',
      body: '«{0}» اتحل. اتضافتلك {1} نقطة في المحفظة.',
      vars: { 0: 'صندوق القمامة في شارع التحرير', 1: ECONOMY.report.low },
      category: 'reports',
      read: false,
      createdAt: daysAgo(0.2),
    },
    {
      id: 'n2',
      userId: 'u_citizen',
      title: 'رد جديد من الدعم',
      body: 'على تذكرة «{0}».',
      vars: { 0: 'استفسار عن تحويل النقاط' },
      category: 'support',
      read: false,
      createdAt: daysAgo(0.6),
    },
    {
      id: 'n3',
      userId: 'u_citizen',
      title: 'تم الاستبدال',
      body: '{0} — اخصمنا {1} نقطة من رصيدك.',
      vars: { 0: '٢ رغيف على البطاقة التموينية', 1: ECONOMY.redeem.find((option) => option.id === 'ration').min },
      category: 'points',
      read: true,
      createdAt: daysAgo(2),
    },
    {
      id: 'n4',
      userId: 'u_citizen',
      title: 'بلاغك وصل',
      body: 'بلاغ «{0}» وصل لجهة {1}. هتاخد {2} نقطة لما يتحل.',
      vars: { 0: 'مطب كوبري الجيزة', 1: 'النقل', 2: ECONOMY.report.low },
      category: 'reports',
      read: true,
      createdAt: daysAgo(6),
    },
  ]

  // دليل مدارس النسخة التجريبية — كود المدرسة هو اللي بيظهر في حساب الطالب
  const schools = [
    { code: 'GZ-14-2207', name: 'مدرسة الجيزة الإعدادية المشتركة', stage: 'إعدادي', governorate: 'الجيزة', area: 'الدقي' },
  ]

  const announcements = [
    {
      id: 'an_1',
      school: 'مدرسة الجيزة الإعدادية المشتركة',
      title: 'امتحان الرياضيات يوم الأحد',
      body: 'امتحان الشهر في الفصلين الأول والثاني، الأحد ٩ ص، ولازم تكون معاك الآلة الحاسبة.',
      at: daysAgo(0.4),
    },
  ]

  // بيانات لوحات الأدوار
  const securityReports = [
    { id: 'sec_1', title: 'تجمع شباب أمام كشك بيع تذاكر', address: 'شارع التحرير، الدقي', area: 'الدقي', station: 'قسم الدقي', at: daysAgo(0.2), status: 'open', level: 'متوسط' },
    { id: 'sec_2', title: 'سيارة متروكة بدون لوحات من 3 أيام', address: 'شارع مصدق، الدقي', area: 'الدقي', station: 'قسم الدقي', at: daysAgo(1), status: 'open', level: 'منخفض' },
    { id: 'sec_3', title: 'محاولة كسر باب محل مغلق', address: 'شارع الأهرام، الجيزة', area: 'الجيزة', station: 'قسم الجيزة', at: daysAgo(2), status: 'resolved', level: 'عالي' },
  ]
  const assistance = [
    { id: 'as_1', requestId: 'r_201', name: 'سارة عبد الله', type: 'طلب أمن أثناء العودة من العمل', area: 'الدقي', station: 'قسم الدقي', at: daysAgo(0.1), status: 'pending' },
    { id: 'as_2', requestId: 'r_202', name: 'محمد عبد العال', type: 'مساعدة في إسعاف حالة على الطريق', area: 'الجيزة', station: 'قسم الجيزة', at: daysAgo(0.6), status: 'pending' },
  ]
  const classes = [
    {
      id: 'c_1', name: '٢ إعدادي / ب', students: 32, teacherId: 'u_teacher', schoolCode: 'GZ-14-2207',
      roster: [
        { id: 'st_1', name: 'يوسف مهيب', code: 'ST-GZ-2207', points: users.find((u) => u.id === 'u_student').points, pending: 100, reason: 'المركز الأول في مسابقة الرياضيات' },
        { id: 'st_2', name: 'ملك سامي', code: 'ST-GZ-2211', points: 260, pending: ECONOMY.attendance, reason: 'حضور كامل الشهر' },
        { id: 'st_3', name: 'أحمد جمال', code: 'ST-GZ-2214', points: 120, pending: ECONOMY.school, reason: 'تفوق دراسي — فصل أول' },
        { id: 'st_4', name: 'نور الدين حسن', code: 'ST-GZ-2219', points: 60, pending: 0, reason: '' },
      ],
    },
    { id: 'c_2', name: '٣ إعدادي / أ', students: 29, teacherId: 'u_teacher', schoolCode: 'GZ-14-2207', roster: [] },
  ]
  const places = [
    { id: 'pl_1', name: 'المتحف المصري الكبير', type: 'متحف', area: 'الجيزة', distanceKm: 6.2, open: '٩ ص — ٥ م', lat: 29.9935, lng: 31.1176 },
    { id: 'pl_2', name: 'خان الخليلي', type: 'سوق تاريخي', area: 'الحسين', distanceKm: 9.8, open: '١٠ ص — ١٢ م', lat: 30.0477, lng: 31.2622 },
    { id: 'pl_3', name: 'برج القاهرة', type: 'معلم', area: 'الزمالك', distanceKm: 5.1, open: '٩ ص — ١١ م', lat: 30.0459, lng: 31.2243 },
    { id: 'pl_4', name: 'قلعة صلاح الدين', type: 'قلعة', area: 'القلعة', distanceKm: 8.4, open: '٨ ص — ٥ م', lat: 30.0300, lng: 31.2610 },
    { id: 'pl_5', name: 'متحف الفن الإسلامي', type: 'متحف', area: 'باب الخلق', distanceKm: 8.9, open: '٩ ص — ٤ م', lat: 30.0471, lng: 31.2523 },
  ]
  const embassy = { name: 'سفارة ألمانيا بالقاهرة', phone: '+20 2 2728 2100', address: '٨ شارع حسن صبري، الزمالك', hours: 'الأحد — الخميس، ٩ ص — ١٢ م' }

  // ---------- الملف الشخصي ----------
  // كود العيلة: كود قصير كل مستخدم بيديه لعيلته عشان يتربطوا بيه من غير أرقام
  users.forEach((u) => {
    // كود عشوائي غير قابل للتخمين (٨ حروف) — مش أرقام متسلسلة
    u.familyCode = crypto.randomBytes(6).toString('base64url').toUpperCase().slice(0, 8)
    u.avatar = null
    u.bio = ''
  })

  const citizen = users.find((u) => u.id === 'u_citizen')
  citizen.bio = 'أب لطفلين، بشتغل في التصميم، وبحب حيّنا يبقى أنضف.'
  citizen.isGuardian = true
  citizen.avatar = '/avatars/a1.svg'

  // ---------- اقتراحات المواطنين ----------
  const suggestions = [
    {
      id: 'sg_1', userId: 'u_sara', authorName: 'سارة عبد الله',
      title: 'ممشى آمن من الدقي لمحطة المترو', place: 'شارع التحرير — الدقي', area: 'الدقي، الجيزة', sector: 'local',
      description: 'الرصيف ضيق والعربية واقفة على حافته. لو اتوسّع متر واحد واتحط سور خفيف، المشي للمترو يبقى آمن خصوصًا بالليل.',
      photo: null, supports: 148, supporters: ['u_citizen'], status: 'open', createdAt: daysAgo(4),
    },
    {
      id: 'sg_2', userId: 'u_other1', authorName: 'محمد عبد العال',
      title: 'سوق خضار أسبوعي في ساحة المسجد', place: 'ساحة مسجد الرحمة — العجوزة', area: 'العجوزة، الجيزة', sector: 'local',
      description: 'الساحة فاضية يوم الجمعة. لو اتحدد يوم ثابت لسوق خضار من المزارعين، السعر يقل وسكان المنطقة يستفيدوا.',
      photo: null, supports: 92, supporters: [], status: 'approved', createdAt: daysAgo(9),
    },
    {
      id: 'sg_3', userId: 'u_other2', authorName: 'هدى الشريف',
      title: 'مكتبة صغيرة في محطة مترو الدقي', place: 'محطة مترو الدقي — الرصيف', area: 'الدقي، الجيزة', sector: 'culture',
      description: 'ركن استعارة كتب لمدة أسبوع برقم الموبايل، بكتب من تبرعات الأهالي. تجربة بسيطة وبتشجع القراءة في المواصلات.',
      photo: null, supports: 61, supporters: [], status: 'open', createdAt: daysAgo(6),
    },
    {
      id: 'sg_4', userId: 'u_other3', authorName: 'أحمد جمال',
      title: 'إضاءة لممر المشاة في كوبري الجامعة', place: 'كوبري الجامعة — نزلة النيل', area: 'الدقي، الجيزة', sector: 'transport',
      description: 'الممر تحت الكوبري مظلم بعد المغرب. كشافين ليد على الأعمدة هيفرقوا جدًا.',
      photo: null, supports: 210, supporters: [], status: 'review', createdAt: daysAgo(2),
    },
  ]

  // ---------- مبادرات النظافة ----------
  const initiatives = [
    {
      id: 'in_1', userId: 'u_sara', authorName: 'سارة عبد الله',
      title: 'تنظيف ساحة المسجد وزراعة ٦ شجرات', place: 'ساحة مسجد الرحمة — العجوزة', area: 'العجوزة، الجيزة',
      description: 'جمعنا ١٤ متطوع من أهل المنطقة، شلنا المخلفات ودهنّا السور، وزرعنا ٦ شجرات ظل. الشغل خلص يوم الجمعة.',
      beforePhoto: '/initiatives/before_square.jpg', afterPhoto: '/initiatives/after_square.jpg',
      videoName: 'cleanup-square.mp4', videoSize: 8_400_000, demoPhotos: true,
      status: 'approved', points: ECONOMY.cleanup, createdAt: daysAgo(12), reviewedAt: daysAgo(11),
    },
    {
      id: 'in_2', userId: 'u_other2', authorName: 'هدى الشريف',
      title: 'دهان أعمدة شارع التحرير', place: 'شارع التحرير — الدقي', area: 'الدقي، الجيزة',
      description: 'الأعمدة كانت مكتوبة بإعلانات. اشترينا الدهان وجمّعنا ٨ متطوعين، والشغل محتاج مراجعة الجهة قبل اعتماد النقاط.',
      beforePhoto: '/initiatives/before_wall.jpg', afterPhoto: '/initiatives/after_wall.jpg',
      videoName: 'paint-columns.mp4', videoSize: 5_100_000, demoPhotos: true,
      status: 'review', points: ECONOMY.cleanup, createdAt: daysAgo(2), reviewedAt: null,
    },
  ]

  // ---------- البطاقة التموينية ----------
  const ration = {
    userId: 'u_citizen',
    cardNumber: '2894 7712 0036',
    familySize: 4,
    office: 'مكتب تموين الدقي — الجيزة',
    month: 'ديسمبر ٢٠٢٦',
    points: 1450, // رصيد نقاط البطاقة الشهري
    pointsQuota: 2000,
    loavesLeft: 12, // العيش البلدي المتبقي
    loavesQuota: 20,
    updatedAt: daysAgo(0.2),
  }
  const rationPurchases = [
    { id: 'rp_1', userId: 'u_citizen', place: 'سوبر ماركت الأمانة — الدقي', item: 'زيت وسكر وأرز', points: 220, loaves: 4, at: daysAgo(2) },
    { id: 'rp_2', userId: 'u_citizen', place: 'مخبز التحرير — الدقي', item: 'عيش بلدي', points: 0, loaves: 4, at: daysAgo(3) },
    { id: 'rp_3', userId: 'u_citizen', place: 'بقالة النور — الدقي', item: 'مكرونة وشاي', points: 180, loaves: 0, at: daysAgo(6) },
    { id: 'rp_4', userId: 'u_citizen', place: 'سوبر ماركت الأمانة — الدقي', item: 'زيت طعام', points: 150, loaves: 0, at: daysAgo(11) },
  ]

  // ---------- الفواتير ----------
  const future = (d) => new Date(now + d * 24 * 60 * 60 * 1000).toISOString()
  const bills = [
    { id: 'b_elec', userId: 'u_citizen', type: 'electricity', provider: 'شركة شمال القاهرة لتوزيع الكهرباء', account: '1200 4567 8901', amount: 348, period: 'نوفمبر ٢٠٢٦', dueDate: future(6), status: 'due' },
    { id: 'b_gas', userId: 'u_citizen', type: 'gas', provider: 'غاز مصر — فرع الدقي', account: '900 3321 77', amount: 75, period: 'ديسمبر ٢٠٢٦', dueDate: future(11), status: 'due' },
    { id: 'b_water', userId: 'u_citizen', type: 'water', provider: 'شركة مياه الشرب بالجيزة', account: '4410 8890 2', amount: 126.5, period: 'الربع الرابع ٢٠٢٦', dueDate: future(18), status: 'due' },
    { id: 'b_school', userId: 'u_citizen', type: 'school', provider: 'مدرسة الجيزة الإعدادية المشتركة', account: 'GZ-14-2207', amount: 620, period: 'مصاريف الفصل الأول', dueDate: future(3), status: 'due' },
  ]
  const receipts = [
    { id: 'rc_1', userId: 'u_citizen', billId: 'b_old', type: 'electricity', provider: 'شركة شمال القاهرة لتوزيع الكهرباء', amount: 402, receiptNo: 'RCP-2026-0142', at: daysAgo(28), simulated: true },
  ]

  // ---------- الإعدادات والأجهزة ----------
  // إعدادات افتراضية لكل مستخدم: الحركة «auto» يعني نحترم إعداد الجهاز نفسه
  users.forEach((u) => {
    u.settings = {
      animations: 'auto', // auto | on | off
      splash: 'short', // full | short
      notifications: { reports: true, points: true, family: true, emergency: true, support: true },
      language: 'ar', // ar | en | fr
      governorate: u.governorate ?? 'الجيزة',
      privacy: { location: 'family', showNameInReports: false }, // family | none
    }
  })

  const devices = [
    { id: 'dev_1', userId: 'u_citizen', name: 'iPhone 15 · Safari', type: 'phone', city: 'الجيزة', lastActiveAt: minsAgo(1), current: true },
    { id: 'dev_2', userId: 'u_citizen', name: 'لابتوب ويندوز · Chrome', type: 'laptop', city: 'الجيزة', lastActiveAt: minsAgo(95), current: false },
    { id: 'dev_3', userId: 'u_citizen', name: 'iPad · Safari', type: 'tablet', city: 'الإسكندرية', lastActiveAt: daysAgo(2), current: false },
  ]

  // ---------- العيلة ----------
  // كل صف رابط بين صاحب الحساب وعضو من عيلته: مقبول أو في انتظار الموافقة
  const family = [
    {
      id: 'fam_1', ownerId: 'u_citizen', memberUserId: null,
      name: 'أحمد مهيب', relation: 'أب', phone: '01001234567',
      status: 'accepted', requestedBy: 'me', avatar: '/avatars/a4.svg',
      lat: 30.0131, lng: 31.2089, area: 'شارع التحرير، الدقي، الجيزة',
      lastSeenAt: minsAgo(12), createdAt: daysAgo(28),
    },
    {
      id: 'fam_2', ownerId: 'u_citizen', memberUserId: null,
      name: 'نادية سيد', relation: 'أم', phone: '01112345678',
      status: 'accepted', requestedBy: 'me', avatar: '/avatars/a5.svg',
      lat: 30.0596, lng: 31.2010, area: 'شارع جامعة الدول، المهندسين، الجيزة',
      lastSeenAt: minsAgo(48), createdAt: daysAgo(28),
    },
    {
      id: 'fam_3', ownerId: 'u_citizen', memberUserId: null,
      name: 'ملك مهيب', relation: 'أخت', phone: '01223456789',
      status: 'pending', requestedBy: 'them', avatar: '/avatars/a6.svg',
      lat: 30.0459, lng: 31.2243, area: 'شارع البرازيل، الزمالك، القاهرة',
      lastSeenAt: minsAgo(140), createdAt: minsAgo(90),
    },
    {
      id: 'fam_4', ownerId: 'u_citizen', memberUserId: 'u_student',
      name: 'يوسف مهيب', relation: 'ابن', phone: '01122334455',
      status: 'accepted', requestedBy: 'me', avatar: '/avatars/a2.svg',
      lat: 30.0148, lng: 31.2043, area: 'مدرسة الجيزة الإعدادية المشتركة، الجيزة',
      lastSeenAt: minsAgo(5), createdAt: daysAgo(28),
    },
  ]

  // ---------- تذاكر الدعم ----------
  // مواطن بيسأل أو بيشتكي، والدعم بيرد — كله محفوظ في نفس التذكرة
  const tickets = [
    {
      id: 'tk_1', userId: 'u_citizen', subject: 'النقاط مش بتتحول لكاش',
      category: 'نقاط ومكافآت', status: 'open', createdAt: minsAgo(140), updatedAt: minsAgo(140),
      messages: [
        { id: 'tm_1', from: 'user', authorName: 'مهيب أحمد', text: 'جربت أستبدل نقاطي ومطلوب مني أأكد رقم الموبايل، ومفيش رسالة بتوصل. أعمل إيه؟', at: minsAgo(140) },
      ],
    },
    {
      id: 'tk_2', userId: 'u_sara', subject: 'بلاغ اترفض وأنا عندي صور',
      category: 'بلاغات', status: 'answered', createdAt: daysAgo(1), updatedAt: minsAgo(400),
      messages: [
        { id: 'tm_2', from: 'user', authorName: 'سارة عبد الله', text: 'بلاغي عن إنارة الشارع اترفض، وعندي صور للمكان بالليل.', at: daysAgo(1) },
        { id: 'tm_3', from: 'support', authorName: 'أ. نهى كامل', text: 'شكرًا يا فندم. ابعتي الصور في بلاغ جديد واكتبي إن المكان مظلم بعد الساعة ٧، والموظف هيراجعه تاني.', at: minsAgo(400) },
      ],
    },
    {
      id: 'tk_3', userId: 'u_sara', subject: 'شكرًا على مبادرة النظافة',
      category: 'شكر واقتراح', status: 'closed', createdAt: daysAgo(4), updatedAt: daysAgo(3),
      messages: [
        { id: 'tm_4', from: 'user', authorName: 'سارة عبد الله', text: 'المبادرة غيرت الشارع فعلًا، شكرًا للفريق.', at: daysAgo(4) },
        { id: 'tm_5', from: 'support', authorName: 'أ. نهى كامل', text: 'شكرًا لك يا فندم، كلامك بيوصل للفريق.', at: daysAgo(3) },
      ],
    },
  ]

  // ---------- درجات المدرسة ----------
  const grades = [
    { id: 'g_1', studentId: 'u_student', subject: 'رياضيات', score: 46, max: 50, term: 'الفصل الأول', source: 'school', teacher: 'أ. منى عبد الرحمن' },
    { id: 'g_2', studentId: 'u_student', subject: 'لغة عربية', score: 42, max: 50, term: 'الفصل الأول', source: 'school', teacher: 'أ. سعاد فتحي' },
    { id: 'g_3', studentId: 'u_student', subject: 'علوم', score: 47, max: 50, term: 'الفصل الأول', source: 'school', teacher: 'أ. هشام رمضان' },
    { id: 'g_4', studentId: 'u_student', subject: 'دراسات اجتماعية', score: 39, max: 50, term: 'الفصل الأول', source: 'school', teacher: 'أ. لمياء صابر' },
    { id: 'g_5', studentId: 'u_student', subject: 'لغة إنجليزية', score: 44, max: 50, term: 'الفصل الأول', source: 'school', teacher: 'أ. نيفين عادل' },
    { id: 'g_6', studentId: 'u_student', subject: 'تربية دينية', score: 48, max: 50, term: 'الفصل الأول', source: 'ministry', teacher: 'أ. عبد الله فكري' },
  ]

  return {
    users, reports: [...reports, ...clusterReports, ...resolvedThisMonth], transactions, notifications,
    securityReports, assistance, classes, places, embassy, announcements, schools,
    staffApplications: [],
    family, grades, devices,
    ration, rationPurchases, bills, receipts, suggestions, initiatives, tickets,
    sessions: {}, meta: { seededAt: new Date().toISOString(), economyVersion: 2 },
  }
}

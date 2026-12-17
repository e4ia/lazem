import hotlineRecords from './shared/egypt-hotlines.json'
import quickDial from './shared/emergency-shortcuts.json'
import economy from './shared/economy.json'

// ثوابت الواجهة: القطاعات، أرقام الطوارئ، قواعد النقاط، وبنود القائمة.
// الأسماء والأيقونات والألوان هنا؛ والسيرفر عنده نفس الـ ids للتحقق.

export type SectorId = 'local' | 'health' | 'awqaf' | 'culture' | 'police' | 'transport' | 'supply' | 'education'

export type Sector = {
  id: SectorId
  name: string
  desc: string
  icon: string
  color: string
  tint: string
  /** شعار الوزارة الرسمي (اختياري) — لو مفيش، بنرسم الأيقونة */
  emblem?: string
}

// كل قطاع ليه لون واحد ثابت بيستخدم في المربع والأيقونة المليانة،
// والشعار الرسمي (لو متأكدين منه) بياخد مكان الأيقونة في نفس المربع.
export const SECTORS: Sector[] = [
  { id: 'local', name: 'التنمية المحلية', desc: 'قمامة، إنارة، إشغال طريق', icon: 'landmark', color: '#0E8F84', tint: '#E3F3F1', emblem: '/ministries/local.png' },
  { id: 'health', name: 'الصحة', desc: 'مستشفيات وصيدليات وتطعيمات', icon: 'health', color: '#B4485F', tint: '#F8E7EA', emblem: '/ministries/health.png' },
  { id: 'awqaf', name: 'الأوقاف', desc: 'مساجد ودور تحفيظ', icon: 'mosque', color: '#6B7F3A', tint: '#EEF1E4', emblem: '/ministries/awqaf.png' },
  { id: 'culture', name: 'الثقافة', desc: 'قصور ثقافة ومكتبات عامة', icon: 'book', color: '#6B4C7A', tint: '#F0E9F3', emblem: '/ministries/culture.png' },
  { id: 'police', name: 'الداخلية', desc: 'أمن ومرور وإسعاف', icon: 'police', color: '#1B4463', tint: '#E6EDF2', emblem: '/ministries/police.png' },
  { id: 'transport', name: 'النقل', desc: 'مواصلات وطرق وكباري', icon: 'bus', color: '#3A7CA5', tint: '#E7F0F6', emblem: '/ministries/transport.png' },
  { id: 'supply', name: 'التموين', desc: 'بطاقة تموين وخبز وأسعار', icon: 'bread', color: '#D88012', tint: '#FBEFDD', emblem: '/ministries/supply.png' },
  { id: 'education', name: 'التعليم', desc: 'مدارس وحضور وامتحانات', icon: 'school', color: '#C4633F', tint: '#F8E8E2', emblem: '/ministries/education.png' },
]

// تصنيفات فرعية لكل قطاع — أسماء مصرية زي ما الناس بتقولها، وأيقونة لكل واحدة
export type SubCategory = { id: string; name: string; icon: string }

export const SUBCATEGORIES: Record<SectorId, SubCategory[]> = {
  local: [
    { id: 'garbage', name: 'قمامة متراكمة', icon: 'trash' },
    { id: 'roadblock', name: 'إشغال طريق', icon: 'road' },
    { id: 'light', name: 'إنارة مطفية', icon: 'bulb' },
    { id: 'water', name: 'مياه راكدة', icon: 'drop' },
    { id: 'pothole', name: 'حفر في الطريق', icon: 'cone' },
    { id: 'abandoned', name: 'سيارة متروكة', icon: 'car' },
    { id: 'ads', name: 'إعلانات عشوائية', icon: 'image' },
    { id: 'sewage', name: 'صرف صحي', icon: 'drop' },
  ],
  health: [
    { id: 'hospital', name: 'مستشفى حكومي', icon: 'health' },
    { id: 'pharmacy', name: 'صيدلية', icon: 'health' },
    { id: 'vaccine', name: 'مركز تطعيمات', icon: 'ambulance' },
    { id: 'clean', name: 'نظافة منشأة صحية', icon: 'trash' },
    { id: 'doctor', name: 'طبيب غير متوفر', icon: 'user' },
  ],
  awqaf: [
    { id: 'closed', name: 'مسجد مغلق', icon: 'mosque' },
    { id: 'quran', name: 'دور تحفيظ', icon: 'book' },
    { id: 'clean', name: 'نظافة المسجد', icon: 'trash' },
    { id: 'imam', name: 'إمام أو خطيب', icon: 'user' },
  ],
  culture: [
    { id: 'palace', name: 'قصر ثقافة', icon: 'building' },
    { id: 'library', name: 'مكتبة عامة', icon: 'book' },
    { id: 'event', name: 'فعالية', icon: 'star' },
    { id: 'ruins', name: 'أثر مهمل', icon: 'landmark' },
  ],
  police: [
    { id: 'crowd', name: 'تجمع مشبوه', icon: 'alert' },
    { id: 'noise', name: 'إزعاج', icon: 'bell' },
    { id: 'traffic', name: 'مخالفة مرورية', icon: 'road' },
    { id: 'theft', name: 'سرقة', icon: 'lock' },
    { id: 'violence', name: 'عنف أسري', icon: 'shield' },
  ],
  transport: [
    { id: 'stop', name: 'موقف عشوائي', icon: 'bus' },
    { id: 'fare', name: 'تعريفة', icon: 'cash' },
    { id: 'broken', name: 'طريق مكسور', icon: 'road' },
    { id: 'metro', name: 'قطار أو مترو', icon: 'bus' },
    { id: 'signal', name: 'إشارة معطلة', icon: 'alert' },
  ],
  supply: [
    { id: 'bakery', name: 'مخبز', icon: 'bread' },
    { id: 'gas', name: 'أسطوانة غاز', icon: 'fire' },
    { id: 'card', name: 'بطاقة تموين', icon: 'receipt' },
    { id: 'price', name: 'تلاعب في الأسعار', icon: 'cash' },
  ],
  education: [
    { id: 'school', name: 'مدرسة', icon: 'school' },
    { id: 'absence', name: 'غياب مدرس', icon: 'user' },
    { id: 'class', name: 'نظافة الفصل', icon: 'trash' },
    { id: 'fees', name: 'مصاريف', icon: 'cash' },
  ],
}

// درجة الخطر — بتغيّر شكل الكارت وترتيب البلاغ عند الجهة
export const SEVERITIES = [
  { id: 'low', name: 'منخفض', desc: 'محتاج حل، بس مش مستعجل', color: '#1B7F5A' },
  { id: 'mid', name: 'متوسط', desc: 'بيأثر على الناس كل يوم', color: '#D88012' },
  { id: 'high', name: 'عالي', desc: 'خطر على حد أو حاجة كبيرة', color: '#B4485F' },
] as const

// علامات معروفة بنحسب بيها أقرب نقطة دالة لموقع البلاغ (كلها جوه مصر)
export const LANDMARKS = [
  { name: 'ميدان الدقي', lat: 30.0384, lng: 31.2115 },
  { name: 'محطة مترو الدقي', lat: 30.0381, lng: 31.2007 },
  { name: 'جامعة القاهرة', lat: 30.0263, lng: 31.2106 },
  { name: 'ميدان التحرير', lat: 30.0444, lng: 31.2357 },
  { name: 'برج القاهرة', lat: 30.0459, lng: 31.2243 },
  { name: 'كوبري الجامعة', lat: 30.0289, lng: 31.2172 },
  { name: 'ميدان الجيزة', lat: 30.0113, lng: 31.2079 },
  { name: 'محطة مترو الجيزة', lat: 30.0106, lng: 31.2073 },
  { name: 'ميدان لبنان', lat: 30.0705, lng: 31.1997 },
  { name: 'ميدان سفنكس', lat: 30.0626, lng: 31.1995 },
]

// أرقام الطوارئ الرسمية في مصر — الضغط بيفتح الاتصال
export const EMERGENCY = quickDial.flatMap((shortcut) =>
  hotlineRecords.filter((line) => line.service_id === shortcut.serviceId && line.app_status === 'published' && /^\d{3,11}$/.test(line.number))
    .map(({ number }) => ({ ...shortcut, number })))
// أكواد المحافظات في الرقم القومي المصري
export const GOVERNORATES: Record<string, string> = {
  '01': 'القاهرة', '02': 'الإسكندرية', '03': 'بورسعيد', '04': 'السويس',
  '11': 'دمياط', '12': 'الدقهلية', '13': 'الشرقية', '14': 'القليوبية',
  '15': 'كفر الشيخ', '16': 'الغربية', '17': 'المنوفية', '18': 'البحيرة',
  '19': 'الإسماعيلية', '21': 'الجيزة', '22': 'بني سويف', '23': 'الفيوم',
  '24': 'المنيا', '25': 'أسيوط', '26': 'سوهاج', '27': 'قنا', '28': 'أسوان',
  '29': 'الأقصر', '31': 'البحر الأحمر', '32': 'الوادي الجديد', '33': 'مطروح',
  '34': 'شمال سيناء', '35': 'جنوب سيناء',
}

export const EARN_RULES = [
  { title: 'بلاغ عادي اتحل', points: economy.report.low, icon: 'check', note: 'بعد ما الجهة تأكد الحل' },
  { title: 'بلاغ متوسط اتحل', points: economy.report.mid, icon: 'file', note: 'بيأثر على ناس كتير كل يوم' },
  { title: 'بلاغ طارئ اتحل (إنقاذ)', points: economy.report.high, icon: 'alert', note: 'خطر على حياة الناس' },
  { title: 'مبادرة نظافة معتمدة', points: economy.cleanup, icon: 'sparkles', note: 'بصور قبل وبعد' },
  { title: 'اقتراح معتمد', points: economy.suggestion, icon: 'idea', note: 'اتوافق عليه من الجهة' },
  { title: 'تفوق دراسي', points: economy.school, icon: 'star', note: 'من جيد إلى متفوق' },
  { title: 'حضور كامل الشهر', points: economy.attendance, icon: 'school', note: 'بعد اعتماد المدرس' },
]

export const REDEEM_OPTIONS = economy.redeem

export const STATUS_LABEL: Record<string, string> = {
  review: 'قيد المراجعة',
  processing: 'جاري المعالجة',
  resolved: 'تم الحل',
  rejected: 'مرفوض',
}

export const STATUS_STEPS = ['تم الاستلام', 'قيد المراجعة', 'جاري المعالجة', 'تم الحل']

// بنود القائمة. `to` موجود بس للبند اللي شاشته مبنية فعلًا، واللي من غير `to`
// لسه مش مبني وبيودّي على شاشة «قريبًا». كده مفيش بند مبني بيتقال عليه قريبًا.
export type MenuItem = {
  id: string
  title: string
  desc: string
  icon: string
  /** المسار الحقيقي للشاشة — لو مش موجود يبقى البند لسه مش مبني */
  to?: string
}

export const MENU_GROUPS: { title: string; items: MenuItem[] }[] = [
  {
    title: 'حسابي',
    items: [
      { id: 'profile', title: 'الملف الشخصي', desc: 'الاسم، الصورة، اسم المستخدم', icon: 'user', to: '/profile' },
      // الهوية الوطنية بتظهر جوه الملف الشخصي (الرقم القومي وحالة التأكيد)
      { id: 'identity', title: 'الهوية الوطنية', desc: 'الرقم القومي مسجّل في حسابك', icon: 'id', to: '/profile' },
      // كود الطالب/المعلم بيظهر في داشبورد الطالب والمدرس، مفيش شاشة مستقلة للمواطن
      { id: 'school', title: 'كود الطالب / المعلم', desc: 'المدرسة والمستوى الدراسي', icon: 'school' },
      { id: 'staff', title: 'حساب موظف حكومي', desc: 'لو اتعينت في جهة حكومية', icon: 'badge' },
    ],
  },
  {
    title: 'خدمات',
    items: [
      { id: 'ration', title: 'رصيد التموين', desc: 'النقاط، الرغيف، وسجل الشراء', icon: 'bread', to: '/ration' },
      { id: 'bills', title: 'دفع المرافق', desc: 'غاز، مياه، كهرباء', icon: 'receipt', to: '/bills' },
      // مصاريف المدارس بند جوه شاشة الفواتير نفسها
      { id: 'schools', title: 'مصاريف المدارس', desc: 'دفع مصاريف المدارس الحكومية', icon: 'school', to: '/bills' },
      { id: 'tourist', title: 'خريطة مصر للسائح', desc: 'عدسة تفهم المكان والتاريخ', icon: 'map', to: '/tourist' },
    ],
  },
  {
    title: 'مشاركة',
    items: [
      { id: 'ideas', title: 'اقتراحاتي للدولة', desc: 'اقترح تطوير منطقتك', icon: 'idea', to: '/suggestions' },
      { id: 'volunteer', title: 'مبادرات وتطوّع', desc: 'شارك في حملات النظافة', icon: 'hands', to: '/initiatives' },
    ],
  },
]

// الشاشات اللي لسه مش مبنية فعلًا. أي بند مبني بيودّي على شاشته الحقيقية
// من MENU_GROUPS، ومبيوصلش هنا خالص.
export const COMING_SOON: Record<string, { title: string; icon: string; text: string; bullets: string[] }> = {
  school: {
    title: 'كود الطالب / المعلم',
    icon: 'school',
    text: 'كود الطالب والمدرسة والمستوى بيظهروا فعلاً في داشبورد الطالب والمعلم. اللي لسه مش مبني هو شاشة مستقلة للمواطن العادي يدوّر فيها بكود المدرسة.',
    bullets: ['كود الطالب والمدرسة والمستوى', 'نقاط على التفوق الدراسي', 'إشعارات من المدرسة في صفحة لوحدها'],
  },
  staff: {
    title: 'حساب موظف حكومي',
    icon: 'badge',
    text: 'أي موظف بيسجل كمواطن عادي، وبيتحول لحساب موظف من السيرفر. اللي لسه مش مبني هو طلب التعيين من داخل التطبيق نفسه.',
    bullets: ['صفحة مهام لكل جهة (تنمية محلية، صحة، مطافئ...)', 'إشعارات البلاغات الجديدة في منطقته', 'تأكيد الحل من الميدان بالصور'],
  },
}

// بيانات ثابتة بيستخدمها السيرفر والفرونت (قطاعات، طوارئ، طرق الاستبدال)

export const SECTORS = [
  { id: 'local', name: 'التنمية المحلية', desc: 'قمامة، إنارة، إشغال طريق', icon: 'landmark', color: '#0E8F84' },
  { id: 'health', name: 'الصحة', desc: 'مستشفيات وصيدليات وتطعيمات', icon: 'health', color: '#B4485F' },
  { id: 'awqaf', name: 'الأوقاف', desc: 'مساجد ودور تحفيظ', icon: 'mosque', color: '#6B7F3A' },
  { id: 'culture', name: 'الثقافة', desc: 'قصور ثقافة ومكتبات عامة', icon: 'book', color: '#6B4C7A' },
  { id: 'police', name: 'الداخلية', desc: 'أمن ومرور وإسعاف', icon: 'police', color: '#1B4463' },
  { id: 'transport', name: 'النقل', desc: 'مواصلات وطرق وكباري', icon: 'bus', color: '#3A7CA5' },
  { id: 'supply', name: 'التموين', desc: 'بطاقة تموين وخبز وأسعار', icon: 'bread', color: '#D88012' },
  { id: 'education', name: 'التعليم', desc: 'مدارس وحضور وامتحانات', icon: 'school', color: '#C4633F' },
]

export const EMERGENCY = [
  { name: 'الإسعاف', number: '123', icon: 'ambulance' },
  { name: 'النجدة', number: '122', icon: 'police' },
  { name: 'المطافئ', number: '180', icon: 'fire' },
  { name: 'الطرق السريعة', number: '136', icon: 'road' },
]

export const REDEEM_OPTIONS = [
  { id: 'cash', title: 'كاش على المحفظة', desc: 'تحويل فوري على محفظة الموبايل', rate: 30, unit: 'جنيه', icon: 'cash', min: 300 },
  { id: 'ration', title: 'رغيف / تموين', desc: 'يضاف لرصيد البطاقة التموينية', rate: 60, unit: 'رغيف', icon: 'bread', min: 120 },
  { id: 'net', title: 'باقة إنترنت', desc: '5 جيجا للموبايل أو البيت', rate: 1500, unit: 'باقة', icon: 'wifi', min: 1500 },
]

// جدول النقاط الثابت — هو نفسه اللي بيتعرض في التطبيق، ومفيش رقم بيتحسب بعيد عنه
export const POINTS_TABLE = [
  { id: 'report_low', title: 'بلاغ عادي اتحل', points: 50, note: 'خطر منخفض، بيأثر على الشارع' },
  { id: 'report_mid', title: 'بلاغ متوسط اتحل', points: 75, note: 'بيأثر على ناس كتير كل يوم' },
  { id: 'report_high', title: 'بلاغ طارئ اتحل (إنقاذ)', points: 150, note: 'خطر على حياة الناس' },
  { id: 'cleanup', title: 'مبادرة نظافة معتمدة', points: 100, note: 'صور قبل وبعد وفيديو اتقبلوا' },
  { id: 'suggestion', title: 'اقتراح معتمد', points: 30, note: 'اتوافق عليه من الجهة' },
  { id: 'school', title: 'تفوق دراسي', points: 200, note: 'من جيد إلى متفوق' },
]

// نقاط البلاغ حسب شدته (نفس جدول النقاط)
export const REPORT_POINTS = { low: 50, mid: 75, high: 150 }

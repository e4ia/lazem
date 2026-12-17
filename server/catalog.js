import { ECONOMY } from './shared.js'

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

export const REDEEM_OPTIONS = ECONOMY.redeem
export const REPORT_POINTS = ECONOMY.report

export const POINTS_TABLE = [
  { id: 'report_low', title: 'بلاغ عادي اتحل', points: REPORT_POINTS.low, note: 'خطر منخفض، بيأثر على الشارع' },
  { id: 'report_mid', title: 'بلاغ متوسط اتحل', points: REPORT_POINTS.mid, note: 'بيأثر على ناس كتير كل يوم' },
  { id: 'report_high', title: 'بلاغ طارئ اتحل (إنقاذ)', points: REPORT_POINTS.high, note: 'خطر على حياة الناس' },
  { id: 'cleanup', title: 'مبادرة نظافة معتمدة', points: ECONOMY.cleanup, note: 'صور قبل وبعد وفيديو اتقبلوا' },
  { id: 'suggestion', title: 'اقتراح معتمد', points: ECONOMY.suggestion, note: 'اتوافق عليه من الجهة' },
  { id: 'school', title: 'تفوق دراسي', points: ECONOMY.school, note: 'من جيد إلى متفوق' },
  { id: 'attendance', title: 'حضور كامل الشهر', points: ECONOMY.attendance, note: 'بعد اعتماد المدرس' },
]

// الأذكار الافتراضية. pace = متوسط زمن الذكر الواحد بالثواني (قيمة مبدئية حتى يعاير المستخدم).
export const DEFAULT_ADHKAR = [
  { id: 'istighfar', text: 'أستغفر الله', pace: 0.5 },
  { id: 'salawat', text: 'اللهم صلِّ على محمد', pace: 1.2 },
  { id: 'tahlil', text: 'لا إله إلا الله', pace: 2.1 },
  { id: 'tasbih', text: 'سبحان الله', pace: 0.8 },
  { id: 'tahmid', text: 'الحمد لله', pace: 0.7 },
  { id: 'takbir', text: 'الله أكبر', pace: 0.7 },
  { id: 'hawqala', text: 'لا حول ولا قوة إلا بالله', pace: 1.8 },
  { id: 'tasbih-azim', text: 'سبحان الله وبحمده، سبحان الله العظيم', pace: 2.6 },
];

// 0 تعني عدداً مفتوحاً بلا هدف
export const TARGETS = [33, 100, 200, 300, 500, 1000, 0];

export const PACE_MIN = 0.2;
export const PACE_MAX = 15;

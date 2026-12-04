export type Lang = 'vi' | 'en';

export function pickLang<T>(lang: Lang, vi: T, en: T): T {
  return lang === 'en' ? en : vi;
}

const CATEGORY_EN: Record<string, string> = {
  necklaces: 'Necklaces',
  bracelets: 'Bracelets',
  rings: 'Rings',
  earrings: 'Earrings',
  sets: 'Jewelry Sets',
  all: 'All'
};

const BADGE_EN: Record<string, string> = {
  'BÁN CHẠY': 'BESTSELLER',
  'MỚI': 'NEW',
  'MỚI VỀ': 'NEW IN',
  'ƯU ĐÃI': 'OFFER',
  'GIẢM ĐẾN 20%': 'UP TO 20% OFF',
  'VÒNG TAY ĐÁ': 'STONE BRACELET',
  '4 MÀU ĐÁ': '4 STONE COLORS',
  'ĐỘC QUYỀN': 'EXCLUSIVE',
  'THEO BỘ': 'SET'
};

const MATERIAL_EN: Record<string, string> = {
  'Bạc 925': '925 Sterling Silver',
  'Bạc 925 & Đá tự nhiên': '925 Sterling Silver & Natural Stones',
  'Bạc 925 & Ngọc trai': '925 Sterling Silver & Freshwater Pearl',
  'Bạc 925 & Xà cừ': '925 Sterling Silver & Mother of Pearl',
  'Đá tự nhiên': 'Natural Stone'
};

export function localizeCategory(lang: Lang, cat: string, fallbackVi: string): string {
  if (lang === 'vi') return fallbackVi;
  return CATEGORY_EN[cat] || fallbackVi;
}

export function localizeBadge(lang: Lang, badge?: string): string | undefined {
  if (!badge || lang === 'vi') return badge;
  return BADGE_EN[badge.toUpperCase()] || badge;
}

export function localizeMaterial(lang: Lang, material?: string): string {
  if (!material || lang === 'vi') return material || '';
  return MATERIAL_EN[material] || material;
}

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
  'THEO BỘ': 'SET',
  'BẠC 925': '925 SILVER',
  'ĐÁ TỰ NHIÊN': 'NATURAL STONE',
  'XÀ CỪ': 'MOTHER OF PEARL'
};

const MATERIAL_EN: Record<string, string> = {
  'Bạc 925': '925 Sterling Silver',
  'Bạc 925 & Đá tự nhiên': '925 Sterling Silver & Natural Stones',
  'Bạc 925 & Ngọc trai': '925 Sterling Silver & Freshwater Pearl',
  'Bạc 925 & Xà cừ': '925 Sterling Silver & Mother of Pearl',
  'Đá tự nhiên': 'Natural Stone',
  'Đá tự nhiên & Bạc 925': 'Natural Stones & 925 Sterling Silver'
};

const PRODUCT_EN: Record<string, { name: string; shortDesc: string }> = {
  diopside: {
    name: 'Mistflower Necklace',
    shortDesc: 'Delicate 925 sterling silver chain resting lightly along the collarbone, accented with a natural stone pendant.'
  },
  'vong-da-pastel': {
    name: 'Pastel Stone Bracelet',
    shortDesc: 'Soft pastel natural stone beads hand-strung with a 925 sterling silver clasp.'
  },
  'nhan-core': {
    name: 'Core Natural Stone Ring',
    shortDesc: 'Slim rounded 925 sterling silver band with 4 natural stone options: Diopside, Citrine, Garnet, and Aquamarine.'
  },
  'khuyen-tai-mint-ruby': {
    name: 'Mint Ruby Earrings',
    shortDesc: 'Lightweight 925 sterling silver earrings set with mint green and ruby-pink stones for all-day wear.'
  },
  'lac-ethereal': {
    name: 'Ethereal Silver Bracelet',
    shortDesc: 'Sleek 925 sterling silver chain bracelet, effortless on its own or paired with custom charms.'
  },
  'vong-tay-poppy': {
    name: 'Poppy Bracelet',
    shortDesc: 'Hand-twisted 925 sterling silver band paired with Rose Quartz, green natural stones, and silver butterfly & bud charms.'
  },
  'vong-tay-misty': {
    name: 'Misty Bracelet',
    shortDesc: 'Fine twisted 925 sterling silver bangle with Amethyst, smoky green stone, Rose Quartz, and a silver ginkgo leaf charm.'
  },
  'vong-tay-breeze': {
    name: 'Breeze Bracelet',
    shortDesc: 'Lightly twisted 925 sterling silver band accented with Aquamarine, Rose Quartz, and Citrine.'
  },
  'vong-tay-mellow': {
    name: 'Mellow Bracelet',
    shortDesc: '925 sterling silver piece combining Aquamarine, Rose Quartz, Strawberry Quartz, and a small floral charm.'
  },
  'bo-amethyst-halfmoon-misty': {
    name: 'Amethyst Half-Moon & Misty Set',
    shortDesc: 'Matching 925 sterling silver Amethyst pairing featuring the exclusive Half-Moon Ring and Misty Bracelet.'
  },
  'bo-aquamarine-minimal': {
    name: 'Aquamarine Minimal Set',
    shortDesc: '925 sterling silver necklace and ring duo set with oval cabochon Aquamarine in a clear sea-blue tone.'
  },
  'bo-xa-cu-vuong-co-dien': {
    name: 'Classic Square Mother of Pearl Set',
    shortDesc: 'Necklace and stud earrings inlaid with white Mother of Pearl framed in 925 sterling silver.'
  },
  'bo-pastel-core-diopside': {
    name: 'Pastel & Core Diopside Set',
    shortDesc: 'Pre-styled 8mm Pastel Stone Bracelet paired with the 925 silver Core Ring in deep green Diopside.'
  },
  'bo-mistflower-pink-ruby': {
    name: 'Mistflower & Pink Ruby Set',
    shortDesc: 'Pairs our bestselling Mistflower Necklace with 925 silver Pink Ruby earrings in matching soft rose tones.'
  },
  'vong-co-base': {
    name: '925 Silver Chain Base',
    shortDesc: 'Seamless 925 sterling silver necklace chain ready for custom natural stones and silver charms.'
  },
  'vong-tay-bac-base': {
    name: '925 Silver Bracelet Base',
    shortDesc: 'Seamless 925 sterling silver bracelet base designed to hold charms and natural stones along the chain.'
  },
  'vong-tay-da-base': {
    name: 'Natural Stone Bracelet Base',
    shortDesc: '8mm monochrome natural stone bead bracelet with a 925 silver clasp, auto-sized by bead count.'
  }
};

const CHARM_EN: Record<string, { name: string; meaning: string }> = {
  'charm-da-mat-trang': {
    name: 'White Moonstone',
    meaning: 'Soft blue-white iridescence symbolizing calm and quiet intuition.'
  },
  'charm-thach-anh-trang': {
    name: 'Clear Quartz',
    meaning: 'Crystal-clear white tone that pairs effortlessly between any natural stones.'
  },
  'charm-ngoc-trai-nuoc-ngot': {
    name: 'Freshwater Pearl',
    meaning: 'Warm cream luster for a soft, timeless finish.'
  },
  'charm-thach-anh-hong': {
    name: 'Rose Quartz',
    meaning: 'Translucent blush pink symbolizing gentleness and warm connection.'
  },
  'charm-da-dao-hoa': {
    name: 'Rhodochrosite',
    meaning: 'Coral-rose banding that adds a lively accent to the wrist.'
  },
  'charm-da-garnet-do': {
    name: 'Deep Red Garnet',
    meaning: 'Rich burgundy tone representing passion and quiet confidence.'
  },
  'charm-thach-anh-dau-tay': {
    name: 'Strawberry Quartz',
    meaning: 'Rosy red quartz with fine natural mineral flecks shimmering inside.'
  },
  'charm-da-citrine-vang': {
    name: 'Golden Citrine',
    meaning: 'Honey-gold clarity associated with optimism and good fortune.'
  },
  'charm-thach-anh-toc-vang': {
    name: 'Golden Rutilated Quartz',
    meaning: 'Clear crystal veined with fine golden rutile needles for a distinct glow.'
  },
  'charm-da-diopside-xanh': {
    name: 'Chrome Diopside',
    meaning: 'Deep emerald green that brightens the skin and brings a grounded feel.'
  },
  'charm-thach-anh-xanh-aventurine': {
    name: 'Green Aventurine',
    meaning: 'Soft jade-green shimmer linked to balance and steady luck.'
  },
  'charm-da-aquamarine': {
    name: 'Aquamarine',
    meaning: 'Cool sea-blue clarity evoking stillness and ease.'
  },
  'charm-thach-anh-tim': {
    name: 'Amethyst',
    meaning: 'Deep royal violet quartz known for clarity and calm.'
  },
  'charm-da-obsidian-den': {
    name: 'Black Obsidian',
    meaning: 'Mirror-gloss black finish for sharp, minimalist contrast with 925 silver.'
  },
  'charm-trang-xa-cu': {
    name: 'Mother of Pearl Moon Charm',
    meaning: 'Crescent moon inlaid with natural iridescent Mother of Pearl on 925 silver.'
  },
  'charm-sao-bac-925': {
    name: '925 Silver Star Charm',
    meaning: 'Solid 925 sterling silver four-point star, signature emblem of ASTRIX.'
  },
  'charm-birthstone-rose-quartz': {
    name: 'Rose Quartz Birthstone Charm',
    meaning: 'Cabochon Rose Quartz bezel-set in 925 sterling silver.'
  },
  'charm-birthstone-amethyst': {
    name: 'Amethyst Birthstone Charm',
    meaning: 'Faceted Amethyst bezel-set in 925 sterling silver to catch light at every angle.'
  },
  'charm-birthstone-citrine': {
    name: 'Citrine Birthstone Charm',
    meaning: 'Faceted honey Citrine bezel-set in 925 sterling silver.'
  },
  'charm-birthstone-xa-cu': {
    name: 'White Mother of Pearl Birthstone Charm',
    meaning: 'Round white Mother of Pearl cabochon framed in 925 sterling silver.'
  }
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

export function getProductName(
  product: { id: string; name: string; nameEn?: string },
  lang: Lang
): string {
  if (lang === 'vi') return product.name;
  return product.nameEn?.trim() || PRODUCT_EN[product.id]?.name || product.name;
}

export function getProductDesc(
  product: { id: string; shortDesc: string; shortDescEn?: string },
  lang: Lang
): string {
  if (lang === 'vi') return product.shortDesc;
  return product.shortDescEn?.trim() || PRODUCT_EN[product.id]?.shortDesc || product.shortDesc;
}

export function getCharmName(charm: { id: string; name: string }, lang: Lang): string {
  if (lang === 'vi') return charm.name;
  return CHARM_EN[charm.id]?.name || charm.name;
}

export function getCharmMeaning(charm: { id: string; meaning: string }, lang: Lang): string {
  if (lang === 'vi') return charm.meaning;
  return CHARM_EN[charm.id]?.meaning || charm.meaning;
}

export type CategoryId = 'necklaces' | 'bracelets' | 'rings' | 'earrings' | 'sets';

export interface SetIncludedItem {
  name: string;
  role: string;
  exclusive?: boolean;
  sizeLabel?: string;
  sizes?: string[];
}

export type StoneColorGroup =
  | 'all'
  | 'white'
  | 'pink'
  | 'red'
  | 'yellow'
  | 'green'
  | 'blue'
  | 'purple'
  | 'black'
  | 'silver';

export interface RingStoneVariant {
  id: 'diopside' | 'citrine' | 'garnet' | 'aquamarine';
  name: string;
  shortName: string;
  colorHex: string;
  image: string;
}

export interface AstrixProduct {
  id: string;
  sku: string;
  name: string;
  nameEn?: string;
  category: CategoryId;
  categoryLabel: string;
  price: number;
  originalPrice?: number;
  material?: string;
  dualMaterial: boolean;
  image: string;
  hoverImage: string;
  sizes: string[];
  defaultSize: string;
  charmSupported: boolean;
  model3dUrl?: string;
  badge: string;
  shortDesc: string;
  shortDescEn?: string;
  craftNote: string;
  stock?: number;
  active?: boolean;
  rating?: number;
  reviewCount?: number;
  stoneVariants?: RingStoneVariant[];
  giftOccasion?: string;
  setItems?: SetIncludedItem[];
}

export interface AstrixCharm {
  id: string;
  name: string;
  price: number;
  image: string;
  colorHex: string;
  accentHex?: string;
  stoneType: 'stone' | 'pearl' | 'silver';
  colorGroup: Exclude<StoneColorGroup, 'all'>;
  beadDiameterMm: number;
  meaning: string;
  pairingTip?: string;
  isBirthstonePendant?: boolean;
  birthstoneStyle?: 'cabochon' | 'faceted' | 'mother-of-pearl';
}

export const GOLD_PLATING_SURCHARGE = 50000;
export const PASTEL_17CM_SURCHARGE = 30000;
export const EARRING_PAIR_SURCHARGE = 450000;
export const MAX_CHARMS_LIMIT = 28;
export const MAX_ENGRAVE_CHARS = 8;
export const FREESHIP_THRESHOLD = 600000;
export const SHIPPING_FEE = 30000;
export const BEAD_DIAMETER_MM = 8;

export const STONE_COLOR_FILTERS: Array<{
  key: StoneColorGroup;
  label: string;
  swatchHex?: string;
}> = [
  { key: 'all', label: 'Tất cả' },
  { key: 'white', label: 'Trắng / Trong', swatchHex: '#eef2f6' },
  { key: 'pink', label: 'Hồng', swatchHex: '#e88ca6' },
  { key: 'red', label: 'Đỏ', swatchHex: '#b82937' },
  { key: 'yellow', label: 'Vàng', swatchHex: '#eab338' },
  { key: 'green', label: 'Xanh lá', swatchHex: '#2e8b57' },
  { key: 'blue', label: 'Xanh nước biển', swatchHex: '#38a3b8' },
  { key: 'purple', label: 'Tím', swatchHex: '#7e57c2' },
  { key: 'black', label: 'Đen', swatchHex: '#232326' },
  { key: 'silver', label: 'Charm bạc 925', swatchHex: '#cfd5dc' }
];

export const RING_STONE_VARIANTS: RingStoneVariant[] = [
  {
    id: 'diopside',
    name: 'Diopside (Xanh lá)',
    shortName: 'Diopside',
    colorHex: '#1f7a4c',
    image: '/astrix-sample-images/products/ring-diopside.jpg'
  },
  {
    id: 'citrine',
    name: 'Citrine (Vàng)',
    shortName: 'Citrine',
    colorHex: '#e5a922',
    image: '/astrix-sample-images/products/ring-citrine.jpg'
  },
  {
    id: 'garnet',
    name: 'Garnet (Đỏ)',
    shortName: 'Garnet',
    colorHex: '#9e1f2d',
    image: '/astrix-sample-images/products/ring-garnet.jpg'
  },
  {
    id: 'aquamarine',
    name: 'Aquamarine (Xanh nước biển)',
    shortName: 'Aquamarine',
    colorHex: '#43a8bd',
    image: '/astrix-sample-images/products/ring-aquamarine.jpg'
  }
];

export const ASTRIX_CHARMS: AstrixCharm[] = [
  // Trắng / Trong
  {
    id: 'charm-da-mat-trang',
    name: 'Đá Mặt Trăng Trắng',
    price: 35000,
    image: '/astrix-sample-images/charms/da-mat-trang.png',
    colorHex: '#8ab8e6',
    accentHex: '#5a93cc',
    stoneType: 'stone',
    colorGroup: 'white',
    beadDiameterMm: 8,
    meaning: 'Ánh xà cừ trắng xanh dịu mắt, tượng trưng cho sự bình an và trực giác tinh tế.',
    pairingTip: 'Hợp với vòng tay bạc trơn tông trung tính để tạo chiều sâu ánh sáng.'
  },
  {
    id: 'charm-thach-anh-trang',
    name: 'Thạch Anh Trắng Trong',
    price: 30000,
    image: '/astrix-sample-images/charms/thach-anh-trang.jpg',
    colorHex: '#dcebfa',
    accentHex: '#b3d1f0',
    stoneType: 'stone',
    colorGroup: 'white',
    beadDiameterMm: 8,
    meaning: 'Sắc trắng pha lê trong suốt, dễ phối xen kẽ với mọi gam màu đá tự nhiên.',
    pairingTip: 'Phối xen kẽ cùng các viên đá màu đậm để tổng thể sáng thoáng hơn.'
  },
  {
    id: 'charm-ngoc-trai-nuoc-ngot',
    name: 'Ngọc Trai Nước Ngọt',
    price: 40000,
    image: '/astrix-sample-images/charms/ngoc-trai.png',
    colorHex: '#f2dcc0',
    accentHex: '#cfa97c',
    stoneType: 'pearl',
    colorGroup: 'white',
    beadDiameterMm: 8,
    meaning: 'Ánh ngọc kem ấm tự nhiên mềm mại, mang lại vẻ thanh lịch vượt thời gian.',
    pairingTip: 'Phối xen kẽ 3-5 viên ngọc trai cùng đá pastel để tổng thể hài hòa, nhẹ nhàng.'
  },
  // Hồng
  {
    id: 'charm-thach-anh-hong',
    name: 'Thạch Anh Hồng',
    price: 32000,
    image: '/astrix-sample-images/charms/thach-anh-hong.png',
    colorHex: '#eb8aa4',
    accentHex: '#c45e7a',
    stoneType: 'stone',
    colorGroup: 'pink',
    beadDiameterMm: 8,
    meaning: 'Sắc hồng phấn trong dịu, biểu tượng của sự dịu dàng và kết nối yêu thương.',
    pairingTip: 'Dễ phối cùng Ngọc Trai Nước Ngọt tạo cặp đôi dịu ngọt.'
  },
  {
    id: 'charm-da-dao-hoa',
    name: 'Đá Đào Hoa (Rhodochrosite)',
    price: 38000,
    image: '/astrix-sample-images/charms/da-dao-hoa.jpg',
    colorHex: '#c92a54',
    accentHex: '#941839',
    stoneType: 'stone',
    colorGroup: 'pink',
    beadDiameterMm: 8,
    meaning: 'Gam hồng san hô đậm vân sọc tự nhiên, tạo điểm nhấn tươi tắn trên cổ tay.',
    pairingTip: 'Hợp xâu full vòng đơn sắc hoặc xen kẽ Thạch Anh Trắng.'
  },
  // Đỏ
  {
    id: 'charm-da-garnet-do',
    name: 'Đá Garnet Đỏ Rượu',
    price: 38000,
    image: '/astrix-sample-images/charms/da-garnet-do.jpg',
    colorHex: '#6b0714',
    accentHex: '#42020a',
    stoneType: 'stone',
    colorGroup: 'red',
    beadDiameterMm: 8,
    meaning: 'Sắc đỏ burgundy trầm quyến rũ, tượng trưng cho nhiệt huyết và sự tự tin.',
    pairingTip: 'Nổi bật trên nền da sáng khi xâu cả vòng hoặc điểm 1 charm bạc 925.'
  },
  {
    id: 'charm-thach-anh-dau-tay',
    name: 'Thạch Anh Dâu Tây',
    price: 35000,
    image: '/astrix-sample-images/charms/thach-anh-dau-tay.jpg',
    colorHex: '#d9324b',
    accentHex: '#a31c30',
    stoneType: 'stone',
    colorGroup: 'red',
    beadDiameterMm: 8,
    meaning: 'Đỏ hồng tươi lấp lánh đốm tinh thể li ti tự nhiên bên trong.',
    pairingTip: 'Phối cùng Thạch Anh Hồng tạo dải chuyển sắc ngọt ngào.'
  },
  // Vàng
  {
    id: 'charm-da-citrine-vang',
    name: 'Đá Citrine Vàng Nắng',
    price: 36000,
    image: '/astrix-sample-images/charms/da-citrine-vang.jpg',
    colorHex: '#e69500',
    accentHex: '#b37200',
    stoneType: 'stone',
    colorGroup: 'yellow',
    beadDiameterMm: 8,
    meaning: 'Sắc vàng mật ong trong suốt, biểu trưng cho sự lạc quan và may mắn.',
    pairingTip: 'Rất hợp xâu đủ vòng đá vàng hoặc phối cùng bạc 925 sáng.'
  },
  {
    id: 'charm-thach-anh-toc-vang',
    name: 'Thạch Anh Tóc Vàng',
    price: 42000,
    image: '/astrix-sample-images/charms/thach-anh-toc-vang.jpg',
    colorHex: '#d9ad38',
    accentHex: '#a37b14',
    stoneType: 'stone',
    colorGroup: 'yellow',
    beadDiameterMm: 8,
    meaning: 'Tinh thể trong suốt chứa sợi tóc ánh kim vàng óng sang trọng và nổi bật.',
    pairingTip: 'Giữ nguyên sắc đơn sắc để khoe trọn độ trong của sợi tóc vàng.'
  },
  // Xanh lá
  {
    id: 'charm-da-diopside-xanh',
    name: 'Đá Diopside Xanh Lục',
    price: 40000,
    image: '/astrix-sample-images/charms/da-diopside-xanh.jpg',
    colorHex: '#0d5932',
    accentHex: '#07381f',
    stoneType: 'stone',
    colorGroup: 'green',
    beadDiameterMm: 8,
    meaning: 'Sắc xanh lục bảo đậm sâu, giúp tôn da và tạo cảm giác thư thái.',
    pairingTip: 'Tạo chiều sâu sang trọng khi đứng cạnh bạc 925.'
  },
  {
    id: 'charm-thach-anh-xanh-aventurine',
    name: 'Thạch Anh Xanh Aventurine',
    price: 32000,
    image: '/astrix-sample-images/charms/thach-anh-xanh-aventurine.jpg',
    colorHex: '#3fa668',
    accentHex: '#257846',
    stoneType: 'stone',
    colorGroup: 'green',
    beadDiameterMm: 8,
    meaning: 'Gam xanh ngọc dịu nhẹ có ánh nhũ, mang ý nghĩa cân bằng và thuận lợi.',
    pairingTip: 'Dễ phối cùng Ngọc Trai hoặc đá Aquamarine.'
  },
  // Xanh nước biển (Aquamarine)
  {
    id: 'charm-da-aquamarine',
    name: 'Đá Aquamarine Xanh Biển',
    price: 38000,
    image: '/astrix-sample-images/charms/da-aquamarine.png',
    colorHex: '#149cb8',
    accentHex: '#0b6d82',
    stoneType: 'stone',
    colorGroup: 'blue',
    beadDiameterMm: 8,
    meaning: 'Sắc xanh nước biển trong mát, gợi sự tĩnh tại và thanh thoát.',
    pairingTip: 'Cân bằng sắc hồng của Thạch Anh Hồng trên vòng tay bạc 925.'
  },
  // Tím
  {
    id: 'charm-thach-anh-tim',
    name: 'Thạch Anh Tím Amethyst',
    price: 36000,
    image: '/astrix-sample-images/charms/thach-anh-tim.jpg',
    colorHex: '#6628b8',
    accentHex: '#431582',
    stoneType: 'stone',
    colorGroup: 'purple',
    beadDiameterMm: 8,
    meaning: 'Gam tím pha lê hoàng gia trầm lắng, giúp an định tinh thần.',
    pairingTip: 'Hợp phối cùng Đá Mặt Trăng hoặc xâu đủ vòng tím.'
  },
  // Đen
  {
    id: 'charm-da-obsidian-den',
    name: 'Đá Obsidian Đen Huyền',
    price: 32000,
    image: '/astrix-sample-images/charms/da-obsidian-den.jpg',
    colorHex: '#16161a',
    accentHex: '#050507',
    stoneType: 'stone',
    colorGroup: 'black',
    beadDiameterMm: 8,
    meaning: 'Bề mặt đen bóng gương tối giản, cá tính và dễ phối cùng bạc 925.',
    pairingTip: 'Điểm 1 charm Sao Bạc 925 ở giữa làm nổi bật sắc đen tối giản.'
  },
  // Charm bạc 925
  {
    id: 'charm-trang-xa-cu',
    name: 'Charm Mặt Trăng Xà Cừ',
    price: 85000,
    image: '/astrix-sample-images/charms/trang-xa-cu.png',
    colorHex: '#f2e8d9',
    accentHex: '#d9cbb8',
    stoneType: 'pearl',
    colorGroup: 'silver',
    beadDiameterMm: 8,
    meaning: 'Mặt trăng khuyết khảm xà cừ tự nhiên ánh ngũ sắc nhẹ trên nền bạc 925.',
    pairingTip: 'Nổi bật nhất khi làm điểm nhấn trung tâm trên vòng cổ hoặc vòng tay.'
  },
  {
    id: 'charm-sao-bac-925',
    name: 'Charm Ngôi Sao Bạc 925',
    price: 75000,
    image: '/astrix-sample-images/charms/sao-bac-925.png',
    colorHex: '#d8dfe6',
    accentHex: '#7b756e',
    stoneType: 'silver',
    colorGroup: 'silver',
    beadDiameterMm: 8,
    meaning: 'Ngôi sao 4 cánh biểu tượng của ASTRIX đúc nguyên khối từ bạc 925.',
    pairingTip: 'Đặt ở vị trí trung tâm để làm điểm nhấn chính cho cả vòng.'
  },
  {
    id: 'charm-birthstone-rose-quartz',
    name: 'Charm Birthstone Rose Quartz',
    price: 95000,
    image: '/astrix-sample-images/charms/birthstone-rose-quartz.jpg',
    colorHex: '#ebaec0',
    accentHex: '#d48aa0',
    stoneType: 'stone',
    colorGroup: 'silver',
    beadDiameterMm: 9,
    meaning: 'Đá Thạch Anh Hồng cabochon bọc viền bạc 925 dịu dàng, gợi nhắc năng lượng yêu thương.',
    pairingTip: 'Đeo đơn hoặc phối xen kẽ trên vòng tay bạc snake chain 925.',
    isBirthstonePendant: true,
    birthstoneStyle: 'cabochon'
  },
  {
    id: 'charm-birthstone-amethyst',
    name: 'Charm Birthstone Amethyst',
    price: 95000,
    image: '/astrix-sample-images/charms/birthstone-amethyst.jpg',
    colorHex: '#7541b5',
    accentHex: '#512487',
    stoneType: 'stone',
    colorGroup: 'silver',
    beadDiameterMm: 9,
    meaning: 'Đá Thạch Anh Tím cắt giác facet bọc viền bạc 925, bắt sáng sắc nét ở mọi góc nghiêng.',
    pairingTip: 'Tạo điểm nhấn cá tính khi kết hợp cùng Charm Xà Cừ Trắng.',
    isBirthstonePendant: true,
    birthstoneStyle: 'faceted'
  },
  {
    id: 'charm-birthstone-citrine',
    name: 'Charm Birthstone Citrine',
    price: 95000,
    image: '/astrix-sample-images/charms/birthstone-citrine.jpg',
    colorHex: '#e69f1a',
    accentHex: '#b87609',
    stoneType: 'stone',
    colorGroup: 'silver',
    beadDiameterMm: 9,
    meaning: 'Đá Citrine vàng mật ong cắt giác lấp lánh bọc viền bạc 925, tượng trưng cho sự rạng rỡ.',
    pairingTip: 'Nổi bật trên nền vòng bạc 925 sáng hoặc phối cùng Đá Mặt Trăng.',
    isBirthstonePendant: true,
    birthstoneStyle: 'faceted'
  },
  {
    id: 'charm-birthstone-xa-cu',
    name: 'Charm Birthstone Xà Cừ Trắng',
    price: 95000,
    image: '/astrix-sample-images/charms/birthstone-xa-cu.jpg',
    colorHex: '#f5f2eb',
    accentHex: '#d8d0c3',
    stoneType: 'pearl',
    colorGroup: 'silver',
    beadDiameterMm: 9,
    meaning: 'Mặt tròn khảm xà cừ trắng óng ánh bọc viền bạc 925, dễ phối cùng mọi mẫu charm.',
    pairingTip: 'Phù hợp đeo hằng ngày hoặc phối thành bộ charm birthstone đa sắc.',
    isBirthstonePendant: true,
    birthstoneStyle: 'mother-of-pearl'
  }
];

export const ASTRIX_PRODUCTS: AstrixProduct[] = [
  {
    id: 'day-chuyen-mistflower',
    sku: 'AST-NC-001',
    name: 'Dây chuyền Mistflower',
    category: 'necklaces',
    categoryLabel: 'Vòng cổ',
    price: 580000,
    material: 'Bạc 925',
    dualMaterial: false,
    image: '/astrix-sample-images/products/1_main.jpg',
    hoverImage: '/astrix-sample-images/products/1_hover.jpg',
    sizes: ['40cm', '42cm', '45cm'],
    defaultSize: '42cm',
    charmSupported: true,
    badge: 'Bán chạy',
    shortDesc: 'Dây chuyền bạc 925 dáng mảnh ôm nhẹ xương quai xanh, điểm mặt đá tự nhiên tinh giản.',
    craftNote: 'Chế tác thủ công 3-5 ngày từ bạc 925. Có thể gắn thêm đá tự nhiên hoặc charm bạc.',
    stock: 18,
    active: true,
    rating: 4.9,
    reviewCount: 42
  },
  {
    id: 'vong-da-pastel',
    sku: 'AST-BR-002',
    name: 'Vòng tay đá Pastel',
    category: 'bracelets',
    categoryLabel: 'Vòng tay đá',
    price: 420000,
    material: 'Bạc 925',
    dualMaterial: false,
    image: '/astrix-sample-images/products/2_main.jpg',
    hoverImage: '/astrix-sample-images/products/2_hover.jpg',
    sizes: ['14cm', '15cm', '16cm', '17cm'],
    defaultSize: '15cm',
    charmSupported: true,
    badge: 'Vòng tay đá',
    shortDesc: 'Vòng tay đá tự nhiên sắc pastel dịu nhẹ phối khóa bạc 925, xâu thủ công tỉ mỉ.',
    craftNote: 'Size 17cm cộng phụ thu +30.000đ tiền hạt đá tự nhiên. Có thể phối thêm charm.',
    stock: 12,
    active: true,
    rating: 5,
    reviewCount: 36
  },
  {
    id: 'nhan-core',
    sku: 'AST-RG-003',
    name: 'Nhẫn Core Đá Tự Nhiên',
    category: 'rings',
    categoryLabel: 'Nhẫn',
    price: 390000,
    material: 'Bạc 925',
    dualMaterial: false,
    image: '/astrix-sample-images/products/3_main.jpg',
    hoverImage: '/astrix-sample-images/products/3_hover.jpg',
    sizes: ['Size 15mm', 'Size 16mm', 'Size 17mm', 'Size 18mm'],
    defaultSize: 'Size 16mm',
    charmSupported: false,
    badge: '4 màu đá',
    shortDesc: 'Nhẫn bạc 925 bản mảnh bo tròn êm tay, tùy chọn 4 loại đá tự nhiên: Diopside, Citrine, Garnet, Aquamarine.',
    craftNote: 'Chọn 1 trong 4 loại đá tự nhiên. Hỗ trợ khắc tối đa 8 ký tự mặt trong lòng nhẫn miễn phí.',
    stock: 9,
    active: true,
    rating: 4.9,
    reviewCount: 24,
    stoneVariants: RING_STONE_VARIANTS
  },
  {
    id: 'khuyen-tai-mint-ruby',
    sku: 'AST-ER-004',
    name: 'Khuyên tai Mint Ruby',
    category: 'earrings',
    categoryLabel: 'Khuyên tai',
    price: 450000,
    material: 'Bạc 925',
    dualMaterial: false,
    image: '/astrix-sample-images/products/4_main.jpg',
    hoverImage: '/astrix-sample-images/products/4_hover.jpg',
    sizes: ['Bán lẻ 1 chiếc', 'Cặp 2 chiếc'],
    defaultSize: 'Bán lẻ 1 chiếc',
    charmSupported: false,
    badge: 'Mới',
    shortDesc: 'Khuyên tai bạc 925 đính đá ánh xanh bạc hà và hồng ruby dịu mắt, nhẹ tai khi đeo cả ngày.',
    craftNote: 'Chọn bán lẻ 1 chiếc (450.000đ) để phối bất đối xứng hoặc Cặp 2 chiếc (+450.000đ).',
    stock: 15,
    active: true,
    rating: 4.9,
    reviewCount: 29
  },
  {
    id: 'lac-ethereal',
    sku: 'AST-BR-005',
    name: 'Vòng tay bạc Ethereal',
    category: 'bracelets',
    categoryLabel: 'Vòng tay bạc',
    price: 520000,
    material: 'Bạc 925',
    dualMaterial: false,
    image: '/astrix-sample-images/products/5_main.jpg',
    hoverImage: '/astrix-sample-images/products/5_hover.jpg',
    sizes: ['15cm', '16cm', '17cm'],
    defaultSize: '15cm',
    charmSupported: true,
    badge: 'Vòng tay bạc',
    shortDesc: 'Vòng tay bạc 925 thân trơn thanh mảnh, dễ đeo đơn hoặc gắn thêm charm theo sở thích.',
    craftNote: 'Chế tác thủ công từ bạc 925 chuẩn tuổi. Hỗ trợ gắn thêm đá tự nhiên và charm bạc.',
    stock: 7,
    active: true,
    rating: 4.9,
    reviewCount: 18
  },
  {
    id: 'vong-tay-poppy',
    sku: 'AST-BR-POPPY',
    name: 'Vòng Poppy',
    category: 'bracelets',
    categoryLabel: 'Vòng tay bạc',
    price: 616000,
    originalPrice: 770000,
    material: 'Bạc 925',
    dualMaterial: false,
    image: '/astrix-sample-images/products/poppy.jpg',
    hoverImage: '/astrix-sample-images/products/2_hover.jpg',
    sizes: ['14cm', '15cm', '16cm', '17cm'],
    defaultSize: '15cm',
    charmSupported: true,
    badge: '-20%',
    shortDesc: 'Thân bạc 925 xoắn thủ công phối Thạch Anh Hồng, đá xanh tự nhiên cùng charm bướm và nụ hoa bạc.',
    craftNote: 'Chế tác thủ công 3-5 ngày từ bạc 925 và đá tự nhiên. Size 17cm phụ thu +30.000đ.',
    stock: 10,
    active: true,
    rating: 4.9,
    reviewCount: 12
  },
  {
    id: 'vong-tay-misty',
    sku: 'AST-BR-MISTY',
    name: 'Vòng Misty',
    category: 'bracelets',
    categoryLabel: 'Vòng tay bạc',
    price: 632000,
    originalPrice: 790000,
    material: 'Bạc 925',
    dualMaterial: false,
    image: '/astrix-sample-images/products/misty.jpg',
    hoverImage: '/astrix-sample-images/products/misty_hover.jpg',
    sizes: ['14cm', '15cm', '16cm', '17cm'],
    defaultSize: '15cm',
    charmSupported: true,
    badge: '-20%',
    shortDesc: 'Thiết kế bạc 925 dáng xoắn mảnh kết hợp Thạch Anh Tím, đá xanh khói, Thạch Anh Hồng và charm lá rẻ quạt bạc.',
    craftNote: 'Chế tác thủ công 3-5 ngày từ bạc 925 và đá tự nhiên. Size 17cm phụ thu +30.000đ.',
    stock: 10,
    active: true,
    rating: 4.9,
    reviewCount: 12
  },
  {
    id: 'vong-tay-breeze',
    sku: 'AST-BR-BREEZE',
    name: 'Vòng Breeze',
    category: 'bracelets',
    categoryLabel: 'Vòng tay bạc',
    price: 632000,
    originalPrice: 790000,
    material: 'Bạc 925',
    dualMaterial: false,
    image: '/astrix-sample-images/products/breeze.jpg',
    hoverImage: '/astrix-sample-images/products/breeze_hover.jpg',
    sizes: ['14cm', '15cm', '16cm', '17cm'],
    defaultSize: '15cm',
    charmSupported: true,
    badge: 'Hot',
    shortDesc: 'Sợi bạc 925 xoắn nhẹ thanh thoát, điểm đá Aquamarine xanh dịu, Thạch Anh Hồng và Thạch Anh Vàng.',
    craftNote: 'Chế tác thủ công 3-5 ngày từ bạc 925 và đá tự nhiên. Size 17cm phụ thu +30.000đ.',
    stock: 10,
    active: true,
    rating: 4.9,
    reviewCount: 12
  },
  {
    id: 'vong-tay-mellow',
    sku: 'AST-BR-MELLOW',
    name: 'Vòng Mellow',
    category: 'bracelets',
    categoryLabel: 'Vòng tay bạc',
    price: 668000,
    originalPrice: 835000,
    material: 'Bạc 925',
    dualMaterial: false,
    image: '/astrix-sample-images/products/mellow.jpg',
    hoverImage: '/astrix-sample-images/products/mellow_hover.jpg',
    sizes: ['14cm', '15cm', '16cm', '17cm'],
    defaultSize: '15cm',
    charmSupported: true,
    badge: '-20%',
    shortDesc: 'Mẫu bạc 925 phối sắc Aquamarine, Thạch Anh Hồng và Thạch Anh Dâu Tây cùng charm hoa nhỏ tinh tế.',
    craftNote: 'Chế tác thủ công 3-5 ngày từ bạc 925 và đá tự nhiên. Size 17cm phụ thu +30.000đ.',
    stock: 10,
    active: true,
    rating: 4.9,
    reviewCount: 12
  },
  // Trang sức theo bộ (650.000đ - 1.500.000đ)
  {
    id: 'bo-amethyst-halfmoon-misty',
    sku: 'AST-SET-001',
    name: 'Bộ Amethyst Half-Moon & Misty',
    category: 'sets',
    categoryLabel: 'Trang sức theo bộ',
    price: 1090000,
    originalPrice: 1220000,
    material: 'Bạc 925',
    dualMaterial: false,
    image: '/astrix-sample-images/products/set-amethyst-misty.jpg',
    hoverImage: '/astrix-sample-images/products/misty_hover.jpg',
    sizes: ['Nhẫn 15mm - Vòng 15cm', 'Nhẫn 16mm - Vòng 15cm', 'Nhẫn 16mm - Vòng 16cm', 'Nhẫn 17mm - Vòng 16cm'],
    defaultSize: 'Nhẫn 16mm - Vòng 15cm',
    charmSupported: false,
    badge: 'Độc quyền',
    giftOccasion: 'Sinh nhật & Kỷ niệm',
    shortDesc: 'Bộ đôi đồng điệu sắc tím Thạch Anh từ bạc 925, gồm Nhẫn Amethyst Half-Moon thiết kế riêng và Vòng Misty.',
    craftNote: 'Đóng hộp quà ASTRIX cao cấp kèm thiệp viết tay. Không áp dụng tùy biến trên Studio 3D.',
    setItems: [
      { name: 'Nhẫn Amethyst Half-Moon Bạc 925', role: 'Nhẫn đính đá tím viền đá trắng nửa vầng trăng', exclusive: true },
      { name: 'Vòng Misty Bạc 925', role: 'Vòng tay bạc xoắn phối Thạch Anh Tím và đá khói', exclusive: false }
    ],
    stock: 8,
    active: true,
    rating: 5,
    reviewCount: 14
  },
  {
    id: 'bo-aquamarine-minimal',
    sku: 'AST-SET-002',
    name: 'Bộ Aquamarine Minimal',
    category: 'sets',
    categoryLabel: 'Trang sức theo bộ',
    price: 950000,
    material: 'Bạc 925',
    dualMaterial: false,
    image: '/astrix-sample-images/products/set-aquamarine-minimal.jpg',
    hoverImage: '/astrix-sample-images/products/set-aquamarine-minimal.jpg',
    sizes: ['Dây 42cm - Nhẫn 15mm', 'Dây 42cm - Nhẫn 16mm', 'Dây 42cm - Nhẫn 17mm', 'Dây 45cm - Nhẫn 17mm'],
    defaultSize: 'Dây 42cm - Nhẫn 16mm',
    charmSupported: false,
    badge: 'Độc quyền',
    giftOccasion: 'Tặng người thương',
    shortDesc: 'Cặp dây chuyền và nhẫn bạc 925 đính đá Aquamarine dáng oval cabochon thanh mảnh, giữ trọn sắc xanh biển dịu.',
    craftNote: 'Phiên bản giới hạn chỉ mở bán nguyên bộ kèm hộp quà lụa và thiệp viết tay miễn phí.',
    setItems: [
      { name: 'Dây chuyền Aquamarine Oval Bạc 925', role: 'Mặt đá oval bọc viền bạc trơn tinh giản', exclusive: true },
      { name: 'Nhẫn Aquamarine Oval Bạc 925', role: 'Nhẫn bản mảnh đồng bộ mặt đá Aquamarine', exclusive: true }
    ],
    stock: 6,
    active: true,
    rating: 4.9,
    reviewCount: 11
  },
  {
    id: 'bo-xa-cu-vuong-co-dien',
    sku: 'AST-SET-003',
    name: 'Bộ Xà Cừ Vuông Cổ Điển',
    category: 'sets',
    categoryLabel: 'Trang sức theo bộ',
    price: 920000,
    material: 'Bạc 925',
    dualMaterial: false,
    image: '/astrix-sample-images/products/set-mother-of-pearl.jpg',
    hoverImage: '/astrix-sample-images/products/set-mother-of-pearl.jpg',
    sizes: ['Dây 42cm - Bông tai cặp', 'Dây 45cm - Bông tai cặp'],
    defaultSize: 'Dây 42cm - Bông tai cặp',
    charmSupported: false,
    badge: 'Độc quyền',
    giftOccasion: 'Quà thanh lịch & Công sở',
    shortDesc: 'Bộ dây chuyền và bông tai nụ khảm xà cừ trắng bo tròn viền bạc 925, dễ phối cùng trang phục tối giản.',
    craftNote: 'Cặp thiết kế độc quyền chỉ bán theo bộ. Giao kèm hộp quà cứng và túi giấy ASTRIX.',
    setItems: [
      { name: 'Dây chuyền Xà Cừ Vuông Bạc 925', role: 'Mặt xà cừ tự nhiên ánh ngũ sắc nhẹ', exclusive: true },
      { name: 'Bông tai Xà Cừ Vuông Bạc 925', role: 'Cặp khuyên nụ ôm tai đồng bộ mặt xà cừ', exclusive: true }
    ],
    stock: 9,
    active: true,
    rating: 5,
    reviewCount: 16
  },
  {
    id: 'bo-pastel-core-diopside',
    sku: 'AST-SET-004',
    name: 'Bộ Pastel & Core Diopside',
    category: 'sets',
    categoryLabel: 'Trang sức theo bộ',
    price: 780000,
    originalPrice: 810000,
    material: 'Bạc 925',
    dualMaterial: false,
    image: '/astrix-sample-images/products/set-pastel-diopside.jpg',
    hoverImage: '/astrix-sample-images/products/ring-diopside.jpg',
    sizes: ['Vòng 14cm - Nhẫn 15mm', 'Vòng 15cm - Nhẫn 16mm', 'Vòng 16cm - Nhẫn 17mm'],
    defaultSize: 'Vòng 15cm - Nhẫn 16mm',
    charmSupported: false,
    badge: 'Tiết kiệm',
    giftOccasion: 'Quà sinh nhật & Bạn thân',
    shortDesc: 'Phối sẵn Vòng tay đá Pastel 8mm dịu mắt cùng Nhẫn Core bạc 925 đính đá Diopside xanh lá đồng điệu.',
    craftNote: 'Tiết kiệm hơn khi mua theo bộ, kèm sẵn hộp quà và thiệp chúc mừng.',
    setItems: [
      { name: 'Vòng tay đá Pastel', role: 'Vòng đá tự nhiên 8mm phối khóa bạc 925', exclusive: false },
      { name: 'Nhẫn Core Đá Diopside', role: 'Nhẫn bạc 925 đính đá Diopside xanh lá', exclusive: false }
    ],
    stock: 11,
    active: true,
    rating: 4.9,
    reviewCount: 9
  },
  {
    id: 'bo-mistflower-pink-ruby',
    sku: 'AST-SET-005',
    name: 'Bộ Mistflower & Pink Ruby',
    category: 'sets',
    categoryLabel: 'Trang sức theo bộ',
    price: 1390000,
    originalPrice: 1480000,
    material: 'Bạc 925',
    dualMaterial: false,
    image: '/astrix-sample-images/products/set-mistflower-pink.jpg',
    hoverImage: '/astrix-sample-images/products/1_hover.jpg',
    sizes: ['Dây 40cm - Khuyên 2 chiếc', 'Dây 42cm - Khuyên 2 chiếc', 'Dây 45cm - Khuyên 2 chiếc'],
    defaultSize: 'Dây 42cm - Khuyên 2 chiếc',
    charmSupported: false,
    badge: 'Bán chạy',
    giftOccasion: 'Dịp lễ & Tốt nghiệp',
    shortDesc: 'Kết hợp Dây chuyền Mistflower bán chạy cùng cặp Khuyên tai Pink Ruby bạc 925 đồng bộ sắc hồng dịu.',
    craftNote: 'Bộ quà tặng hoàn chỉnh gồm dây chuyền, cặp 2 khuyên tai, hộp quà cứng và thiệp viết tay.',
    setItems: [
      { name: 'Dây chuyền Mistflower', role: 'Dây chuyền bạc 925 mặt giọt nước đá hồng', exclusive: false },
      { name: 'Khuyên tai Pink Ruby (Cặp 2 chiếc)', role: 'Khuyên nụ bạc 925 đính đá hồng 3 nhánh đồng bộ', exclusive: true }
    ],
    stock: 7,
    active: true,
    rating: 5,
    reviewCount: 13
  }
];

export const STUDIO_BASE_OPTIONS: AstrixProduct[] = [
  {
    id: 'vong-co-base',
    sku: 'AST-ST-NC',
    name: 'Vòng cổ bạc 925',
    category: 'necklaces',
    categoryLabel: 'Vòng cổ',
    price: 490000,
    material: 'Bạc 925',
    dualMaterial: false,
    image: '/astrix-sample-images/products/1_main.jpg',
    hoverImage: '/astrix-sample-images/products/1_hover.jpg',
    sizes: ['40cm', '42cm', '45cm'],
    defaultSize: '42cm',
    charmSupported: true,
    badge: 'Studio 3D',
    shortDesc: 'Phôi vòng cổ bạc 925 trơn liền mạch, tự do gắn đá tự nhiên và charm bạc.',
    craftNote: 'Chế tác thủ công từ bạc 925 chuẩn tuổi.'
  },
  {
    id: 'vong-tay-bac-base',
    sku: 'AST-ST-SB',
    name: 'Vòng tay bạc 925',
    category: 'bracelets',
    categoryLabel: 'Vòng tay bạc',
    price: 420000,
    material: 'Bạc 925',
    dualMaterial: false,
    image: '/astrix-sample-images/products/5_main.jpg',
    hoverImage: '/astrix-sample-images/products/5_hover.jpg',
    sizes: ['14cm', '15cm', '16cm', '17cm'],
    defaultSize: '15cm',
    charmSupported: true,
    badge: 'Vòng tay bạc',
    shortDesc: 'Vòng tay bạc 925 trơn liền mạch, treo charm và đá tự nhiên dọc thân vòng.',
    craftNote: 'Chế tác thủ công từ bạc 925 chuẩn tuổi.'
  },
  {
    id: 'vong-tay-da-base',
    sku: 'AST-ST-GB',
    name: 'Vòng tay đá tự nhiên',
    category: 'bracelets',
    categoryLabel: 'Vòng tay đá',
    price: 180000,
    material: 'Bạc 925',
    dualMaterial: false,
    image: '/astrix-sample-images/products/2_main.jpg',
    hoverImage: '/astrix-sample-images/products/2_hover.jpg',
    sizes: ['14cm', '15cm', '16cm', '17cm'],
    defaultSize: '15cm',
    charmSupported: true,
    badge: 'Vòng tay đá',
    shortDesc: 'Vòng xâu hạt đá đơn sắc 8mm toàn vòng kết hợp khóa bạc 925, tự động tính chu vi theo số hạt.',
    craftNote: 'Giá phôi gồm dây lõi đàn hồi cao cấp và khóa bạc 925, cộng theo từng viên đá chọn.'
  }
];

export interface BeadBraceletMetrics {
  beadCount: number;
  beadDiameterMm: number;
  circumferenceCm: number;
  wristMinCm: number;
  wristMaxCm: number;
  wristMinIn: string;
  wristMaxIn: string;
  sizeLabel: string;
  recommendedBeadCount: number;
  autoExpanded: boolean;
}

export function calculateBeadBraceletMetrics(
  beadCount: number,
  selectedSizeLabel: string,
  beadDiameterMm = BEAD_DIAMETER_MM
): BeadBraceletMetrics {
  const parsedWrist = parseFloat(selectedSizeLabel);
  const selectedSizeCm = Number.isFinite(parsedWrist) ? parsedWrist : 15;

  // Size 14cm/15cm/16cm/17cm chính là chu vi lòng vòng tiêu chuẩn
  const baseTargetCircCm = selectedSizeCm;
  const beadWidthCm = beadDiameterMm / 10;
  const recommendedBeadCount = Math.max(16, Math.round(baseTargetCircCm / beadWidthCm));

  const beadsRequiredCircCm = beadCount * beadWidthCm;
  const autoExpanded = beadsRequiredCircCm > baseTargetCircCm;
  const circumferenceCm = Number(Math.max(baseTargetCircCm, beadsRequiredCircCm).toFixed(1));

  const wristMinCm = Number(Math.max(12.0, circumferenceCm - 1.3).toFixed(1));
  const wristMaxCm = Number(Math.max(12.8, circumferenceCm - 0.5).toFixed(1));

  const wristMinIn = (wristMinCm / 2.54).toFixed(2);
  const wristMaxIn = (wristMaxCm / 2.54).toFixed(2);

  let sizeLabel = 'Size M';
  if (wristMaxCm <= 14.5) sizeLabel = 'Size XS';
  else if (wristMaxCm <= 15.5) sizeLabel = 'Size S';
  else if (wristMaxCm <= 16.5) sizeLabel = 'Size M';
  else if (wristMaxCm <= 17.5) sizeLabel = 'Size L';
  else sizeLabel = 'Size XL';

  return {
    beadCount,
    beadDiameterMm,
    circumferenceCm,
    wristMinCm,
    wristMaxCm,
    wristMinIn,
    wristMaxIn,
    sizeLabel,
    recommendedBeadCount,
    autoExpanded
  };
}

export interface RingSizeMetrics {
  diameterMm: number;
  circumferenceMm: number;
  intlSize: string;
  fitLabel: string;
  fingerTip: string;
}

export function calculateRingSizeMetrics(selectedSizeLabel: string): RingSizeMetrics {
  const match = selectedSizeLabel.match(/\d+(?:\.\d+)?/);
  const diameterMm = match ? parseFloat(match[0]) : 16;
  const circumferenceMm = Number((Math.PI * diameterMm).toFixed(1));

  let intlSize = 'Size 6 (M)';
  let fitLabel = 'Ngón áp út / giữa tiêu chuẩn';
  if (diameterMm <= 15) {
    intlSize = 'Size 4.5 - 5 (S)';
    fitLabel = 'Ngón tay thon nhỏ (46-48 mm)';
  } else if (diameterMm <= 16) {
    intlSize = 'Size 5.5 - 6 (M)';
    fitLabel = 'Ngón tay phổ biến nữ (49-52 mm)';
  } else if (diameterMm <= 17) {
    intlSize = 'Size 6.5 - 7 (L)';
    fitLabel = 'Ngón trỏ / ngón giữa vừa (53-55 mm)';
  } else {
    intlSize = 'Size 7.5 - 8 (XL)';
    fitLabel = 'Ngón tay đầy đặn / đeo ngón cái (56-58 mm)';
  }

  return {
    diameterMm,
    circumferenceMm,
    intlSize,
    fitLabel,
    fingerTip: 'Đo đường kính lòng nhẫn đang đeo vừa nhất hoặc quấn thước dây quanh đốt ngón tay.'
  };
}

export function formatVND(amount: number): string {
  const intAmount = Math.round(Number(amount) || 0);
  return `${intAmount.toLocaleString('vi-VN')}đ`;
}

export function normalizeVi(input: string): string {
  return (input || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();
}

export type VoucherScope = 'all' | 'category' | 'product';

export interface DiscountVoucherLike {
  code: string;
  scope?: VoucherScope;
  targetCategory?: CategoryId;
  targetProductIds?: string[];
  type: 'percent' | 'fixed';
  value: number;
  minOrder: number;
}

export function calculateVoucherDiscount(
  voucher: DiscountVoucherLike | null | undefined,
  items: Array<{ id: string; category?: CategoryId; price: number; qty: number }>,
  subtotal: number
): { discount: number; eligibleSubtotal: number; matchedCount: number } {
  if (!voucher || subtotal < voucher.minOrder) {
    return { discount: 0, eligibleSubtotal: 0, matchedCount: 0 };
  }

  const scope = voucher.scope || 'all';
  let eligibleSubtotal = 0;
  let matchedCount = 0;

  if (scope === 'all') {
    eligibleSubtotal = subtotal;
    matchedCount = items.reduce((s, i) => s + Math.max(1, i.qty), 0);
  } else {
    for (const item of items) {
      const prodCat =
        item.category ||
        ASTRIX_PRODUCTS.find((p) => p.id === item.id)?.category ||
        STUDIO_BASE_OPTIONS.find((b) => b.id === item.id)?.category;
      const isMatch =
        scope === 'category'
          ? prodCat === voucher.targetCategory
          : Array.isArray(voucher.targetProductIds) && voucher.targetProductIds.includes(item.id);
      if (isMatch) {
        eligibleSubtotal += item.price * Math.max(1, item.qty);
        matchedCount += Math.max(1, item.qty);
      }
    }
  }

  if (eligibleSubtotal <= 0) {
    return { discount: 0, eligibleSubtotal: 0, matchedCount: 0 };
  }

  const discount =
    voucher.type === 'percent'
      ? Math.round((eligibleSubtotal * Math.min(100, Math.max(1, voucher.value))) / 100)
      : Math.min(eligibleSubtotal, Math.max(0, voucher.value));

  return { discount, eligibleSubtotal, matchedCount };
}

export function calculateConfiguredPrice(params: {
  product: AstrixProduct;
  material?: string;
  size: string;
  charmIds?: string[];
}) {
  const { product, size, charmIds = [] } = params;
  const basePrice = Math.round(product.price);
  const matFee = 0;

  let sizeFee = 0;
  if (product.category === 'bracelets' && product.id !== 'vong-tay-da-base' && size === '17cm') {
    sizeFee = PASTEL_17CM_SURCHARGE;
  } else if (product.category === 'earrings' && size.toLowerCase().includes('cặp')) {
    sizeFee = EARRING_PAIR_SURCHARGE;
  }

  const activeCharms = charmIds
    .slice(0, MAX_CHARMS_LIMIT)
    .map((id) => ASTRIX_CHARMS.find((c) => c.id === id))
    .filter((c): c is AstrixCharm => Boolean(c));

  const charmsFee = activeCharms.reduce((sum, c) => sum + Math.round(c.price), 0);
  const total = Math.round(basePrice + matFee + sizeFee + charmsFee);

  return {
    basePrice,
    matFee,
    sizeFee,
    charmsFee,
    activeCharms,
    total
  };
}

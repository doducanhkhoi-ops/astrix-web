'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ASTRIX_CHARMS, ASTRIX_PRODUCTS, AstrixProduct, formatVND } from '@/data/catalog';
import { useStore } from '@/context/store-context';
import { AstrixLogo } from '@/components/astrix-logo';
import { QuickCustomizeModal } from '@/components/quick-customize-modal';
import { AdminProductEditorModal } from '@/components/admin-storefront-controls';
import { getCharmName, getProductDesc, getProductName, localizeBadge, localizeCategory } from '@/lib/i18n';

const CRAFT_STAGES_EN = [
  {
    num: '01',
    tab: 'Natural Stone Selection',
    title: 'Genuine patterns, never dyed',
    desc: 'Rose Quartz, Moonstone, Aquamarine, and Mother of Pearl are hand-picked bead by bead for clarity and natural veining.',
    image: '/astrix-sample-images/products/poppy.jpg',
    ctaLabel: 'Explore Stones & Charms',
    ctaHref: '/charms'
  },
  {
    num: '02',
    tab: 'Handcrafted',
    title: 'Precision in every 925 silver link',
    desc: 'Each piece is hand-strung, fitted with a sturdy 925 sterling silver clasp, and finished in 3-5 days at our studio.',
    image: '/astrix-sample-images/products/5_main.jpg',
    ctaLabel: 'Choose a Design',
    ctaHref: '/shop'
  },
  {
    num: '03',
    tab: 'Charms & Engraving',
    title: '3D preview and custom engraved tag',
    desc: 'Pick natural stone charms, add free engraving on a silver tag, and rotate 360° before ordering.',
    image: '/astrix-sample-images/products/1_main.jpg',
    ctaLabel: 'Try 3D Studio',
    ctaHref: '/studio'
  },
  {
    num: '04',
    tab: 'Photo Approval via Zalo',
    title: 'See your piece before we pack it',
    desc: 'Our studio sends real photos via Zalo for your final check before boxing and shipping.',
    image: '/astrix-sample-images/products/4_hover.jpg',
    ctaLabel: 'View Warranty Policy',
    ctaHref: '/story#bao-hanh'
  }
];

const CRAFT_STAGES = [
  {
    num: '01',
    tab: 'Tuyển chọn đá tự nhiên',
    title: 'Vân đá thật, không nhuộm màu',
    desc: 'Thạch Anh Hồng, Đá Mặt Trăng, Aquamarine và Xà Cừ được chọn tay từng hạt theo độ trong và sắc vân tự nhiên.',
    image: '/astrix-sample-images/products/poppy.jpg',
    ctaLabel: 'Khám phá Đá & Charm',
    ctaHref: '/charms'
  },
  {
    num: '02',
    tab: 'Chế tác thủ công',
    title: 'Tỉ mỉ trong từng mối nối bạc 925',
    desc: 'Mỗi chiếc vòng được xâu tay cẩn thận, gắn móc khóa bạc 925 chắc chắn và hoàn thiện trong 3-5 ngày tại xưởng.',
    image: '/astrix-sample-images/products/5_main.jpg',
    ctaLabel: 'Chọn thiết kế',
    ctaHref: '/shop'
  },
  {
    num: '03',
    tab: 'Phối Charm & Khắc tên',
    title: 'Xem trước 3D và tag bạc khắc tên',
    desc: 'Chọn các hạt charm đá tự nhiên, khắc tên miễn phí trên tag bạc và xoay xem 360° trước khi đặt làm.',
    image: '/astrix-sample-images/products/1_main.jpg',
    ctaLabel: 'Thử Studio 3D',
    ctaHref: '/studio'
  },
  {
    num: '04',
    tab: 'Gửi ảnh duyệt qua Zalo',
    title: 'Xem thành phẩm trước khi đóng gói',
    desc: 'Studio chụp ảnh thật gửi qua Zalo để bạn kiểm tra và xác nhận trước khi đóng hộp giao hàng.',
    image: '/astrix-sample-images/products/4_hover.jpg',
    ctaLabel: 'Xem chính sách bảo hành',
    ctaHref: '/story#bao-hanh'
  }
];

function getBadgeStyle(badge: string) {
  const lower = badge.toLowerCase();
  if (lower.includes('hot')) return 'badge-hot';
  if (lower.includes('sale') || lower.includes('%')) return 'badge-sale';
  return 'bg-[var(--bg-card)]/95 border border-[var(--border-soft)] text-[var(--text-primary)]';
}

function getStudioSpanClass(productCount: number) {
  const desktopRem = productCount % 4;
  const mobileSpan = productCount % 2 === 0 ? 'col-span-2' : 'col-span-1';

  if (desktopRem === 3) return `${mobileSpan} lg:col-span-1`;
  if (desktopRem === 2) return `${mobileSpan} lg:col-span-2`;
  if (desktopRem === 1) return `${mobileSpan} lg:col-span-3`;
  return `${mobileSpan} lg:col-span-4`;
}

type PublicReview = {
  id: string;
  productId?: string;
  productName?: string;
  customerName: string;
  rating?: number;
  message: string;
  adminReply?: string;
  createdAt: string;
};

type HomeProduct = AstrixProduct & {
  rating?: number;
  reviewCount?: number;
};

export default function HomePage() {
  const { wishlist, toggleWishlist, isAdmin, adminModeActive, showToast, lang } = useStore();
  const en = lang === 'en';
  const craftStages = en ? CRAFT_STAGES_EN : CRAFT_STAGES;
  const [liveProducts, setLiveProducts] = useState<HomeProduct[]>(ASTRIX_PRODUCTS);
  const [reviews, setReviews] = useState<PublicReview[]>([]);
  const [qcProduct, setQcProduct] = useState<AstrixProduct | null>(null);
  const [adminModal, setAdminModal] = useState<{ open: boolean; mode: 'create' | 'edit'; product?: AstrixProduct }>({
    open: false,
    mode: 'create'
  });
  const [activeCraftIdx, setActiveCraftIdx] = useState(0);

  const reloadProducts = () => {
    fetch('/api/products', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => {
        if (d?.ok && Array.isArray(d.products) && d.products.length > 0) {
          setLiveProducts(d.products);
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    reloadProducts();
    fetch('/api/feedback?type=review', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => {
        if (d?.ok && Array.isArray(d.feedbacks)) {
          setReviews(d.feedbacks);
        }
      })
      .catch(() => {});
  }, []);

  const handleReorder = async (id: string, direction: 'top' | 'up' | 'down') => {
    try {
      const res = await fetch('/api/products/reorder', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, direction })
      });
      const data = await res.json();
      if (data.ok && Array.isArray(data.products)) {
        setLiveProducts(data.products.filter((p: AstrixProduct & { active?: boolean }) => p.active !== false));
        showToast('Đã cập nhật thứ tự sản phẩm');
      }
    } catch {
      showToast('Không thể đổi thứ tự lúc này');
    }
  };

  const regularProducts = liveProducts.filter((p) => p.category !== 'sets');
  const giftSetProducts = liveProducts.filter((p) => p.category === 'sets');
  const activeCraft = craftStages[activeCraftIdx];
  const studioSpanClass = getStudioSpanClass(regularProducts.length);
  const isWideStudioCard = regularProducts.length % 4 !== 3;

  return (
    <div>
      {/* 1. UPGRADED EDITORIAL HERO BANNER */}
      <section className="relative min-h-[calc(100vh-100px)] flex flex-col justify-between overflow-hidden bg-[#171311] text-[#f7f3eb]">
        <img
          src="/astrix-sample-images/hero_banner.jpg"
          alt="ASTRIX Trang sức bạc 925 chế tác thủ công"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-65 scale-[1.01]"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(95deg, rgba(23, 19, 17, 0.72) 0%, rgba(23, 19, 17, 0.48) 46%, rgba(23, 19, 17, 0.18) 80%, rgba(23, 19, 17, 0.32) 100%)'
          }}
        />

        <div className="astrix-container w-full relative z-10 flex-1 flex items-center py-14 sm:py-20">
          <div className="max-w-2xl space-y-5 morph-enter">
            {/* Editorial Typographic Color Accent (Red focal words directly in banner copy) */}
            <p className="text-xs sm:text-sm font-semibold uppercase tracking-[0.22em] text-[#e2d1bc]">
              <span className="text-[#d64545] font-extrabold">HOT</span>
              <span className="mx-2 text-[#8f7c6b]">/</span>
              <span className="text-[#d64545] font-extrabold">{en ? 'UP TO 20% OFF' : 'GIẢM ĐẾN 20%'}</span>
              <span className="mx-2 text-[#8f7c6b]">-</span>
              <span>{en ? 'HANDCRAFTED 925 SILVER' : 'BST BẠC 925 THỦ CÔNG'}</span>
            </p>

            <h1 className="font-display text-[46px] sm:text-7xl lg:text-[84px] font-bold leading-[0.98] tracking-[-0.03em] text-[#fffdf9]">
              Wear Your Own
              <span className="block text-[#efe3d2] font-semibold mt-1">
                Constellation
              </span>
            </h1>

            <p className="text-sm sm:text-base font-normal text-[#e8dfd4] leading-relaxed max-w-md">
              {en
                ? 'Handcrafted 925 sterling silver jewelry, paired with selected natural stones and delicate mother-of-pearl charms.'
                : 'Trang sức bạc 925 chế tác thủ công, phối hạt đá tự nhiên chọn lọc cùng charm xà cừ tinh tế.'}
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <a
                href="#bestsellers-section"
                className="inline-flex items-center justify-center whitespace-nowrap px-7 py-3.5 bg-[#f7f3eb] text-[#1f1b18] text-xs font-bold uppercase tracking-[0.12em] hover:bg-[#fffdf9] transition-all duration-300"
              >
                {en ? 'Explore Collection' : 'Khám phá bộ sưu tập'}
              </a>
              <Link
                href="/studio"
                className="inline-flex items-center justify-center whitespace-nowrap px-7 py-3.5 border border-[#f7f3eb]/55 bg-[#1f1b18]/35 text-[#fffdf9] text-xs font-bold uppercase tracking-[0.12em] hover:bg-[#fffdf9]/15 transition-all duration-300"
              >
                {en ? 'Design in 3D' : 'Tự thiết kế 3D'}
              </Link>
            </div>
          </div>
        </div>

        {/* Bottom 3-Column Editorial Spec Strip */}
        <div className="relative z-10 border-t border-[#fffdf9]/15 bg-[#171311]/60 backdrop-blur-[2px]">
          <div className="astrix-container py-4 grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 text-[13px]">
            <div className="flex items-center gap-3">
              <span className="font-display text-lg font-bold text-[#e2d1bc]">925</span>
              <span className="font-normal text-[#e6dfd5]">
                {en ? 'Certified sterling silver, gentle on sensitive skin' : 'Bạc chuẩn tuổi, dịu nhẹ cho da nhạy cảm'}
              </span>
            </div>
            <div className="flex items-center gap-3 sm:border-l sm:border-[#fffdf9]/15 sm:pl-5">
              <span className="font-display text-lg font-bold text-[#e2d1bc]">100%</span>
              <span className="font-normal text-[#e6dfd5]">
                {en ? 'Selected natural stones & mother of pearl' : 'Đá tự nhiên và xà cừ chọn lọc'}
              </span>
            </div>
            <div className="flex items-center gap-3 sm:border-l sm:border-[#fffdf9]/15 sm:pl-5">
              <span className="font-display text-lg font-bold text-[#e2d1bc]">{en ? '3-5 days' : '3-5 ngày'}</span>
              <span className="font-normal text-[#e6dfd5]">
                {en ? 'Hand-finished with care at our studio' : 'Hoàn thiện thủ công tỉ mỉ tại xưởng'}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Mobile Category Quick Strip */}
      <section className="lg:hidden border-b border-[var(--border-soft)] bg-[var(--bg-card)] py-3">
        <div className="astrix-container flex flex-wrap gap-2">
          {[
            { label: en ? 'All' : 'Tất cả', href: '/shop' },
            { label: en ? 'Necklaces' : 'Vòng cổ', href: '/shop?cat=necklaces' },
            { label: en ? 'Bracelets' : 'Vòng tay', href: '/shop?cat=bracelets' },
            { label: en ? 'Rings' : 'Nhẫn', href: '/shop?cat=rings' },
            { label: en ? 'Earrings' : 'Khuyên tai', href: '/shop?cat=earrings' },
            { label: en ? 'Sets' : 'Theo bộ', href: '/shop?cat=sets' },
            { label: en ? 'Stones & Charms' : 'Đá & Charm', href: '/charms' }
          ].map((c) => (
            <Link
              key={c.label}
              href={c.href}
              className="shrink-0 px-3.5 py-1.5 text-xs font-medium border border-[var(--border-soft)] bg-[var(--bg-page)]"
            >
              {c.label}
            </Link>
          ))}
        </div>
      </section>

      {/* 2. BALANCED 4-COLUMN GRID WITH BLUR-MORPH WORN HOVER */}
      <section id="bestsellers-section" className="astrix-container py-14 sm:py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 border-b border-[var(--border-soft)] pb-4">
          <div>
            <div className="flex items-center gap-2.5">
              <p className="eyebrow">{en ? 'Featured Collection' : 'Bộ sưu tập nổi bật'}</p>
              <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] badge-sale">
                {en ? 'Up to 20% off' : 'Giảm đến 20%'}
              </span>
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold mt-1.5 text-[var(--text-primary)]">
              {en ? 'Most Loved Designs' : 'Thiết kế được chọn nhiều nhất'}
            </h2>
          </div>
          <div className="flex items-center gap-3">
            {isAdmin && adminModeActive && (
              <button
                type="button"
                onClick={() => setAdminModal({ open: true, mode: 'create' })}
                className="btn-solid px-3.5 py-2 text-[11px]"
              >
                + {en ? 'Add product' : 'Thêm sản phẩm'}
              </button>
            )}
            <Link href="/shop" className="text-xs font-bold uppercase tracking-widest text-[var(--accent-warm)] hover:underline">
              {en ? 'View all →' : 'Xem tất cả →'}
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
          {regularProducts.map((product) => {
            const isWished = wishlist.includes(product.id);
            const hasHover = Boolean(product.hoverImage?.trim() && product.hoverImage.trim() !== product.image.trim());
            return (
              <article
                key={product.id}
                className="min-w-0 bg-[var(--bg-card)] border border-[var(--border-soft)] flex flex-col justify-between transition-colors hover:border-[var(--accent-muted)]"
              >
                <div>
                  <div className={`media-frame-square border-0 border-b border-[var(--border-soft)]${hasHover ? '' : ' no-hover-swap'}`}>
                    <Link href={`/product?id=${product.id}`} className="block relative w-full h-full">
                      <img src={product.image} alt={product.name} className="img-main" />
                      {hasHover && (
                        <img src={product.hoverImage} alt={`${product.name} khi đeo`} className="img-hover" />
                      )}
                    </Link>
                    <span
                      className={`absolute top-2 left-2 sm:top-2.5 sm:left-2.5 px-2 py-0.5 text-[9px] sm:text-[10px] font-bold uppercase tracking-wider ${getBadgeStyle(product.badge)}`}
                    >
                      {localizeBadge(lang, product.badge)}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleWishlist(product.id)}
                      aria-label={en ? 'Save to wishlist' : 'Lưu yêu thích'}
                      className="absolute top-2 right-2 sm:top-2.5 sm:right-2.5 w-7 h-7 flex items-center justify-center bg-[var(--bg-card)]/95 border border-[var(--border-soft)]"
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill={isWished ? 'var(--accent-warm)' : 'none'} stroke="var(--text-primary)" strokeWidth="1.7">
                        <path d="M12 20.5s-7-4.5-9-8.8C1.4 8.2 3.5 4.8 7 4.8c2 0 3.7 1.1 5 2.7 1.3-1.6 3-2.7 5-2.7 3.5 0 5.6 3.4 4 6.9-2 4.3-9 8.8-9 8.8Z" />
                      </svg>
                    </button>
                  </div>

                  <div className="p-3 sm:p-4 space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[10px]">
                      <span className="font-bold uppercase tracking-wider text-[var(--accent-muted)] truncate">
                        {localizeCategory(lang, product.category, product.categoryLabel)}
                      </span>
                      <span className="shrink-0 font-semibold text-[var(--accent-star)] tabular-nums">
                        ★ {(product.rating ?? 4.9).toFixed(1)} ({product.reviewCount ?? 12})
                      </span>
                    </div>
                    <h3 className="font-display text-base sm:text-lg font-semibold text-[var(--text-primary)] leading-snug line-clamp-2">
                      <Link href={`/product?id=${product.id}`} className="hover:underline">
                        {getProductName(product, lang)}
                      </Link>
                    </h3>
                  </div>
                </div>

                <div className="px-3 pb-3 sm:px-4 sm:pb-4 pt-1 flex flex-col items-stretch sm:flex-row sm:items-end sm:justify-between gap-2">
                  <div className="min-w-0 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    <span className="sr-only">Giá bán: </span>
                    <span className="price-text text-sm sm:text-base text-[var(--text-primary)]">
                      {formatVND(product.price)}
                    </span>
                    {product.originalPrice && product.originalPrice > product.price && (
                      <>
                        <span className="sr-only">Giá gốc: </span>
                        <s className="text-xs font-medium text-[var(--text-secondary)] tabular-nums">
                          {formatVND(product.originalPrice)}
                        </s>
                      </>
                    )}
                  </div>
                  {typeof product.stock === 'number' && product.stock <= 0 ? (
                    <span className="btn-solid w-full sm:w-auto px-3 sm:px-4 py-1.5 text-[11px] shrink-0 opacity-50 cursor-not-allowed">
                      {en ? 'Out of stock' : 'Tạm hết hàng'}
                    </span>
                  ) : (
                    <Link
                      href={`/product?id=${product.id}`}
                      className="btn-solid w-full sm:w-auto px-3 sm:px-4 py-1.5 text-[11px] shrink-0"
                    >
                      {en ? 'Select' : 'Chọn mua'}
                    </Link>
                  )}
                </div>

                {isAdmin && adminModeActive && (
                  <div className="px-3 py-1.5 bg-[#1f1b18] text-[#f7f3eb] flex flex-wrap items-center justify-between gap-1 text-[10px]">
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => handleReorder(product.id, 'top')} className="px-1.5 py-0.5 border border-[#52453b] hover:border-[#f7f3eb]" title="Lên đầu">Đầu</button>
                      <button type="button" onClick={() => handleReorder(product.id, 'up')} className="px-1.5 py-0.5 border border-[#52453b] hover:border-[#f7f3eb]" title="Lên trước">←</button>
                      <button type="button" onClick={() => handleReorder(product.id, 'down')} className="px-1.5 py-0.5 border border-[#52453b] hover:border-[#f7f3eb]" title="Xuống sau">→</button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAdminModal({ open: true, mode: 'edit', product })}
                      className="px-2 py-0.5 bg-[#f7f3eb] text-[#1f1b18] font-bold"
                    >
                      Sửa
                    </button>
                  </div>
                )}
              </article>
            );
          })}

          {/* Auto-Balanced Editorial Studio Card */}
          <article
            className={`${studioSpanClass} min-w-0 bg-[var(--bg-elevated)] border border-[var(--border-soft)] p-4 sm:p-6 flex flex-col ${
              isWideStudioCard ? 'lg:flex-row lg:items-center lg:justify-between gap-6' : 'justify-between gap-5'
            }`}
          >
            <div className="space-y-2.5 max-w-lg min-w-0">
              <p className="eyebrow">{en ? 'Custom Design' : 'Thiết kế cá nhân hóa'}</p>
              <h3 className="font-display text-2xl sm:text-3xl font-bold leading-snug text-[var(--text-primary)]">
                {en ? 'Build your own stone bracelet' : 'Tự phối vòng đá của riêng bạn'}
              </h3>
              <p className="text-[13px] font-normal text-[var(--text-secondary)] leading-relaxed">
                {en
                  ? 'Pick a 925 sterling silver base, add natural stone charms, and preview free engraving on a 360° 3D model.'
                  : 'Chọn mẫu nền bạc 925, thêm charm đá tự nhiên và khắc tên miễn phí trên mô hình 3D xoay 360°.'}
              </p>
            </div>
            <div className={`space-y-3 min-w-0 ${isWideStudioCard ? 'lg:min-w-[230px]' : ''}`}>
              <div className="flex flex-wrap items-center gap-1.5">
                {ASTRIX_CHARMS.map((c) => (
                  <img
                    key={c.id}
                    src={c.image}
                    alt={getCharmName(c, lang)}
                    className="w-7 h-7 rounded-full object-cover border border-[var(--border-soft)]"
                    title={getCharmName(c, lang)}
                  />
                ))}
              </div>
              <Link href="/studio" className="btn-solid w-full px-4 py-2.5 text-[11px]">
                {en ? 'Open 3D Studio →' : 'Mở Studio 3D →'}
              </Link>
            </div>
          </article>
        </div>
      </section>

      {/* 2B. CURATED GIFT SETS SECTION */}
      {giftSetProducts.length > 0 && (
        <section id="gift-sets-section" className="astrix-container pb-14 sm:pb-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 border-b border-[var(--border-soft)] pb-4">
            <div>
              <div className="flex items-center gap-2.5">
                <p className="eyebrow">{en ? 'Curated Sets - 650,000đ - 1,500,000đ' : 'Danh mục mới - 650.000đ - 1.500.000đ'}</p>
                <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] bg-[var(--accent-warm)] text-[var(--on-accent)]">
                  {en ? 'Gift Sets' : 'Quà tặng đồng bộ'}
                </span>
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-bold mt-1.5 text-[var(--text-primary)]">
                {en ? 'Jewelry Sets' : 'Trang sức theo bộ'}
              </h2>
            </div>
            <Link href="/shop?cat=sets" className="text-xs font-bold uppercase tracking-widest text-[var(--accent-warm)] hover:underline">
              {en ? 'View all Gift Sets →' : 'Xem tất cả Bộ Quà →'}
            </Link>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
            {giftSetProducts.map((product) => {
              const hasHover = Boolean(product.hoverImage?.trim() && product.hoverImage.trim() !== product.image.trim());
              return (
              <article
                key={product.id}
                className="min-w-0 bg-[var(--bg-card)] border border-[var(--border-soft)] flex flex-col justify-between transition-colors hover:border-[var(--accent-muted)]"
              >
                <div>
                  <div className={`media-frame-square border-0 border-b border-[var(--border-soft)]${hasHover ? '' : ' no-hover-swap'}`}>
                    <Link href={`/product?id=${product.id}`} className="block relative w-full h-full">
                      <img src={product.image} alt={product.name} className="img-main" />
                      {hasHover && (
                        <img src={product.hoverImage} alt={`${product.name} chi tiết`} className="img-hover" />
                      )}
                    </Link>
                    <span className={`absolute top-2 left-2 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider ${getBadgeStyle(product.badge)}`}>
                      {localizeBadge(lang, product.badge)}
                    </span>
                  </div>
                  <div className="p-3 space-y-1">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--accent-muted)]">
                      {en ? '925 Silver Gift Set' : 'Bộ quà Bạc 925'}
                    </div>
                    <h3 className="font-display text-sm sm:text-base font-bold leading-snug line-clamp-2 text-[var(--text-primary)]">
                      <Link href={`/product?id=${product.id}`} className="hover:underline">
                        {getProductName(product, lang)}
                      </Link>
                    </h3>
                    <p className="text-[11px] text-[var(--text-secondary)] line-clamp-2">
                      {product.setItems
                        ? en
                          ? `${product.setItems.length} matched pieces`
                          : `${product.setItems.length} món đồng bộ`
                        : getProductDesc(product, lang)}
                    </p>
                  </div>
                </div>
                <div className="px-3 pb-3 pt-1 flex flex-col gap-2">
                  <div className="flex items-baseline gap-2">
                    <span className="price-text text-sm text-[var(--text-primary)]">{formatVND(product.price)}</span>
                    {product.originalPrice && product.originalPrice > product.price && (
                      <s className="text-[11px] font-medium text-[var(--text-secondary)] tabular-nums">
                        {formatVND(product.originalPrice)}
                      </s>
                    )}
                  </div>
                  <Link href={`/product?id=${product.id}`} className="btn-solid w-full px-3 py-1.5 text-[11px]">
                    {en ? 'Select' : 'Chọn mua'}
                  </Link>
                </div>
              </article>
              );
            })}
          </div>
        </section>
      )}

      {/* 3. INTERACTIVE EDITORIAL CRAFT SHOWCASE */}
      <section className="border-t border-b border-[var(--border-soft)] bg-[var(--bg-card)] py-16">
        <div className="astrix-container grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5 space-y-6">
            <div>
              <p className="eyebrow">{en ? 'How ASTRIX crafts jewelry' : 'Cách ASTRIX làm trang sức'}</p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[var(--text-primary)] mt-1">
                {en ? 'Handcrafted Process' : 'Quy trình chế tác thủ công'}
              </h2>
            </div>

            <div className="divide-y divide-[var(--border-soft)] border-t border-b border-[var(--border-soft)]">
              {craftStages.map((stage, idx) => {
                const isActive = idx === activeCraftIdx;
                return (
                  <button
                    key={stage.num}
                    type="button"
                    onMouseEnter={() => setActiveCraftIdx(idx)}
                    onClick={() => setActiveCraftIdx(idx)}
                    className={`w-full py-4 text-left flex items-center justify-between transition-all duration-300 ${
                      isActive ? 'pl-2 text-[var(--text-primary)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                    style={{ transitionTimingFunction: 'var(--ease-morph)' }}
                  >
                    <span className={`font-display text-xl sm:text-2xl ${isActive ? 'font-bold' : 'font-normal'}`}>
                      {stage.tab}
                    </span>
                    <span className={`text-xs font-bold tracking-widest ${isActive ? 'opacity-100' : 'opacity-50'}`}>
                      {stage.num}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-7">
            <div
              key={activeCraft.num}
              className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center bg-[var(--bg-page)] border border-[var(--border-soft)] p-5 sm:p-7 morph-enter"
            >
              <div className="sm:col-span-6 media-frame-square">
                <img src={activeCraft.image} alt={activeCraft.tab} className="w-full h-full object-cover" />
              </div>
              <div className="sm:col-span-6 space-y-4">
                <span className="eyebrow">{en ? `Step ${activeCraft.num}` : `Bước ${activeCraft.num}`}</span>
                <h3 className="font-display text-2xl font-bold leading-snug text-[var(--text-primary)]">
                  {activeCraft.title}
                </h3>
                <p className="text-[13px] sm:text-sm font-normal text-[var(--text-secondary)] leading-relaxed">
                  {activeCraft.desc}
                </p>
                <Link href={activeCraft.ctaHref} className="btn-outline">
                  {activeCraft.ctaLabel} →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3.5 VERIFIED CUSTOMER REVIEWS SHOWCASE */}
      {reviews.length > 0 && (
        <section className="astrix-container py-14 sm:py-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 border-b border-[var(--border-soft)] pb-4">
            <div>
              <p className="eyebrow">{en ? 'Verified Feedback' : 'Phản hồi thực tế'}</p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold mt-1 text-[var(--text-primary)]">
                {en ? 'From ASTRIX Customers' : 'Cảm nhận từ khách hàng ASTRIX'}
              </h2>
            </div>
            <Link href="/shop" className="text-xs font-bold uppercase tracking-widest text-[var(--accent-warm)] hover:underline">
              {en ? 'View all products →' : 'Xem tất cả sản phẩm →'}
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
            {reviews.slice(0, 3).map((rev) => {
              const ratingVal = Math.min(5, Math.max(1, Math.round(rev.rating || 5)));
              return (
                <article
                  key={rev.id}
                  className="bg-[var(--bg-card)] border border-[var(--border-soft)] p-5 sm:p-6 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold tracking-wider text-[var(--accent-star)]">
                        {'★'.repeat(ratingVal)}{'☆'.repeat(5 - ratingVal)}
                      </span>
                      <span className="text-[11px] text-[var(--text-secondary)]">{en ? 'Verified buyer' : 'Đã mua hàng'}</span>
                    </div>
                    <p className="text-sm font-normal text-[var(--text-primary)] leading-relaxed">
                      &ldquo;{rev.message}&rdquo;
                    </p>
                    {rev.adminReply && (
                      <div className="border-l-2 border-[var(--accent-warm)] pl-3 text-xs text-[var(--text-secondary)]">
                        <span className="font-semibold text-[var(--text-primary)]">ASTRIX: </span>
                        {rev.adminReply}
                      </div>
                    )}
                  </div>
                  <div className="pt-3 border-t border-[var(--border-soft)] flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[var(--text-primary)] truncate">{rev.customerName}</span>
                    {rev.productId ? (
                      <Link
                        href={`/product?id=${rev.productId}#reviews`}
                        className="text-[11px] font-medium text-[var(--accent-warm)] hover:underline truncate"
                      >
                        {rev.productName || (en ? 'View product' : 'Xem sản phẩm')} →
                      </Link>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* 4. DARK BROWN COMMITMENTS & STUDIO CTA SECTION */}
      <section className="bg-[#1f1b18] text-[#f7f3eb] py-16">
        <div className="astrix-container grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          <div className="lg:col-span-5 space-y-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#d2beaa]">
              {en ? 'ASTRIX Studio Promise' : 'Cam kết từ xưởng ASTRIX'}
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-medium text-[#fffdf9] leading-tight">
              {en
                ? 'Solid 925 sterling silver, with real Zalo photos before delivery'
                : 'Bạc 925 nguyên khối, gửi ảnh thật qua Zalo trước khi giao'}
            </h2>
            <p className="text-[13px] sm:text-sm font-normal text-[#d8cdc1] leading-relaxed">
              {en
                ? 'Our silversmiths inspect every link and clasp, then send real photos via Zalo before boxing your order.'
                : 'Thợ kiểm tra kỹ từng mối nối, khóa cài và gửi ảnh thật qua Zalo trước khi đóng hộp.'}
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/shop"
                className="inline-flex items-center justify-center px-6 py-3 bg-[#f7f3eb] text-[#1f1b18] text-xs font-bold uppercase tracking-[0.1em] rounded-[2px] hover:bg-[#fffdf9] transition-colors"
              >
                {en ? 'Explore Collection' : 'Xem bộ sưu tập'}
              </Link>
              <Link
                href="/story#bao-hanh"
                className="inline-flex items-center justify-center px-6 py-3 border border-[#6e5d51] text-[#f7f3eb] text-xs font-semibold uppercase tracking-[0.1em] rounded-[2px] hover:border-[#f7f3eb] hover:bg-[#2c2520] transition-colors"
              >
                {en ? 'Warranty Policy' : 'Chính sách bảo hành'}
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7 divide-y divide-[#3a312b] border-t border-b border-[#3a312b]">
            {(en
              ? [
                  { num: '01', title: 'Certified 925 Sterling Silver', desc: 'Safe for sensitive skin, with complimentary lifetime polishing and brightening.' },
                  { num: '02', title: 'Genuine Natural Stones', desc: 'Hand-selected stones and mother of pearl, keeping natural veining and color.' },
                  { num: '03', title: '7-Day Free Resizing', desc: 'Free sizing adjustment if your piece does not fit comfortably after delivery.' },
                  { num: '04', title: 'Free Shipping from 600,000đ', desc: 'Packed in a velvet box with a silver polishing cloth and handwritten card.' }
                ]
              : [
                  { num: '01', title: 'Bạc 925 chuẩn tuổi', desc: 'An toàn cho da nhạy cảm, hỗ trợ đánh bóng và làm sáng miễn phí trọn đời.' },
                  { num: '02', title: 'Đá tự nhiên nguyên bản', desc: 'Chọn tay từng hạt đá và xà cừ, giữ nguyên vân và sắc độ tự nhiên.' },
                  { num: '03', title: 'Chỉnh size miễn phí 7 ngày', desc: 'Hỗ trợ nới hoặc thu gọn size nếu vòng chưa vừa tay sau khi nhận.' },
                  { num: '04', title: 'Miễn phí giao hàng từ 600.000đ', desc: 'Đóng hộp nhung kèm khăn lau bạc chuyên dụng và thiệp viết tay.' }
                ]
            ).map((item) => (
              <div key={item.num} className="py-4 sm:py-5 flex items-baseline gap-5">
                <span className="text-xs font-semibold tracking-widest text-[#b8a593] shrink-0">{item.num}</span>
                <div className="space-y-1">
                  <h3 className="font-display text-lg font-medium text-[#fffdf9]">{item.title}</h3>
                  <p className="text-[13px] font-normal text-[#d8cdc1] leading-relaxed">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <QuickCustomizeModal product={qcProduct} onClose={() => setQcProduct(null)} />
      <AdminProductEditorModal
        open={adminModal.open}
        mode={adminModal.mode}
        initialProduct={adminModal.product}
        onClose={() => setAdminModal({ open: false, mode: 'create' })}
        onSaved={() => reloadProducts()}
        onDeleted={(deletedId) => setLiveProducts((prev) => prev.filter((p) => p.id !== deletedId))}
      />
    </div>
  );
}

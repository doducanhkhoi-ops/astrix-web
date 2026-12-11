'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ASTRIX_PRODUCTS,
  AstrixProduct,
  CategoryId,
  formatVND,
  normalizeVi
} from '@/data/catalog';
import { useStore } from '@/context/store-context';
import { QuickCustomizeModal } from '@/components/quick-customize-modal';
import { AdminProductEditorModal } from '@/components/admin-storefront-controls';
import { getProductName, localizeBadge, localizeCategory } from '@/lib/i18n';

const CATEGORY_COPY_EN: Record<'all' | CategoryId, { title: string; subtitle: string; breadcrumb: string }> = {
  all: {
    title: 'All ASTRIX Jewelry',
    subtitle: 'Handcrafted 925 sterling silver jewelry paired with selected natural stones and mother of pearl.',
    breadcrumb: 'Shop'
  },
  necklaces: {
    title: '925 Silver Necklaces',
    subtitle: 'Delicate chains that sit lightly on the collarbone, accented with natural stones.',
    breadcrumb: 'Necklaces'
  },
  bracelets: {
    title: 'Silver & Stone Bracelets',
    subtitle: 'Handcrafted 925 sterling silver and natural stone bracelets, easy to wear solo or with charms.',
    breadcrumb: 'Bracelets'
  },
  rings: {
    title: 'Natural Stone Silver Rings',
    subtitle: 'Smooth rounded everyday bands with 4 natural stone options and complimentary inner engraving.',
    breadcrumb: 'Rings'
  },
  earrings: {
    title: '925 Silver Earrings',
    subtitle: 'Available as a single stud or a complete pair.',
    breadcrumb: 'Earrings'
  },
  sets: {
    title: '925 Silver Jewelry Sets',
    subtitle: 'Matched natural stone and exclusive 925 silver gift sets, priced from 650,000đ to 1,500,000đ.',
    breadcrumb: 'Jewelry Sets'
  }
};

const CATEGORY_COPY: Record<'all' | CategoryId, { title: string; subtitle: string; breadcrumb: string }> = {
  all: {
    title: 'Tất cả sản phẩm ASTRIX',
    subtitle: 'Trang sức bạc 925 chế tác thủ công, kết hợp đá tự nhiên và xà cừ chọn lọc.',
    breadcrumb: 'Sản phẩm'
  },
  necklaces: {
    title: 'Vòng cổ Bạc 925',
    subtitle: 'Dây mảnh ôm nhẹ xương quai xanh, kết hợp mặt đá tự nhiên.',
    breadcrumb: 'Vòng cổ'
  },
  bracelets: {
    title: 'Vòng tay bạc & Vòng tay đá',
    subtitle: 'Vòng tay bạc 925 và vòng tay đá tự nhiên chế tác thủ công, dễ đeo riêng hoặc phối thêm charm.',
    breadcrumb: 'Vòng tay'
  },
  rings: {
    title: 'Nhẫn bạc đính đá tự nhiên',
    subtitle: 'Phom tròn êm tay đeo hằng ngày với 4 lựa chọn màu đá tự nhiên, hỗ trợ khắc ký tự lòng nhẫn.',
    breadcrumb: 'Nhẫn'
  },
  earrings: {
    title: 'Khuyên tai Bạc 925',
    subtitle: 'Lựa chọn bán lẻ 1 chiếc hoặc cặp 2 chiếc hoàn chỉnh.',
    breadcrumb: 'Khuyên tai'
  },
  sets: {
    title: 'Trang sức theo bộ Bạc 925',
    subtitle: 'Bộ trang sức phối sẵn đồng bộ đá tự nhiên và thiết kế độc quyền, giá từ 650.000đ đến 1.500.000đ.',
    breadcrumb: 'Trang sức theo bộ'
  }
};

function getBadgeStyle(badge: string) {
  const lower = badge.toLowerCase();
  if (lower.includes('hot')) return 'badge-hot';
  if (lower.includes('sale') || lower.includes('%')) return 'badge-sale';
  return 'bg-[var(--bg-card)]/95 border border-[var(--border-soft)] text-[var(--text-primary)]';
}

function getShopFillerSpan(count: number) {
  const desktopRem = count % 4;
  const mobileSpan = count % 2 === 0 ? 'col-span-2' : 'col-span-1';

  if (desktopRem === 3) return `${mobileSpan} lg:col-span-1`;
  if (desktopRem === 2) return `${mobileSpan} lg:col-span-2`;
  if (desktopRem === 1) return `${mobileSpan} lg:col-span-3`;
  return '';
}

function ShopContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { wishlist, toggleWishlist, recentlyViewed, isAdmin, adminModeActive, showToast, lang } = useStore();
  const en = lang === 'en';
  const [liveProducts, setLiveProducts] = useState<(AstrixProduct & { rating?: number; reviewCount?: number })[]>(ASTRIX_PRODUCTS);
  const [adminModal, setAdminModal] = useState<{ open: boolean; mode: 'create' | 'edit'; product?: AstrixProduct }>({
    open: false,
    mode: 'create'
  });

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
  }, []);

  const catParam = (searchParams.get('cat') as 'all' | CategoryId) || 'all';
  const validCat: 'all' | CategoryId = ['necklaces', 'bracelets', 'rings', 'earrings', 'sets'].includes(catParam)
    ? catParam
    : 'all';
  const queryParam = searchParams.get('q') || '';

  const handleReorder = async (id: string, direction: 'top' | 'up' | 'down') => {
    try {
      const res = await fetch('/api/products/reorder', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, direction, category: validCat })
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

  const [priceFilter, setPriceFilter] = useState<'all' | 'under450' | '450to550' | 'over550'>('all');
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc'>('featured');
  const [qcProduct, setQcProduct] = useState<AstrixProduct | null>(null);

  const filteredProducts = useMemo(() => {
    let list = [...liveProducts];
    if (validCat !== 'all') list = list.filter((p) => p.category === validCat);
    if (queryParam.trim()) {
      const nq = normalizeVi(queryParam);
      list = list.filter((p) => normalizeVi(`${p.name} ${p.sku} ${p.categoryLabel} ${p.shortDesc}`).includes(nq));
    }
    if (priceFilter === 'under450') list = list.filter((p) => p.price < 450000);
    else if (priceFilter === '450to550') list = list.filter((p) => p.price >= 450000 && p.price <= 550000);
    else if (priceFilter === 'over550') list = list.filter((p) => p.price > 550000);

    if (sortBy === 'price-asc') list.sort((a, b) => a.price - b.price);
    if (sortBy === 'price-desc') list.sort((a, b) => b.price - a.price);
    return list;
  }, [liveProducts, validCat, queryParam, priceFilter, sortBy]);

  const copy = (en ? CATEGORY_COPY_EN : CATEGORY_COPY)[validCat];
  const fillerSpanClass = getShopFillerSpan(filteredProducts.length);
  const isWideFiller = filteredProducts.length % 4 === 1 || filteredProducts.length % 4 === 2;

  const resetAllFilters = () => {
    setPriceFilter('all');
    setSortBy('featured');
    router.push('/shop');
  };

  return (
    <div className="astrix-container py-10 space-y-8">
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
        <Link href="/" className="hover:text-[var(--text-primary)] hover:underline">{en ? 'Home' : 'Trang chủ'}</Link>
        <span>/</span>
        {validCat === 'all' && !queryParam ? (
          <span className="text-[var(--text-primary)] font-semibold">{en ? 'Shop' : 'Sản phẩm'}</span>
        ) : (
          <>
            <button type="button" onClick={resetAllFilters} className="hover:text-[var(--text-primary)] hover:underline">{en ? 'Shop' : 'Sản phẩm'}</button>
            <span>/</span>
            <span className="text-[var(--text-primary)] font-semibold">{queryParam ? `${en ? 'Search' : 'Tìm'}: "${queryParam}"` : copy.breadcrumb}</span>
          </>
        )}
      </nav>

      <div className="border-b border-[var(--border-soft)] pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <div className="flex items-center gap-2.5">
            <p className="eyebrow">{en ? 'Collection' : 'Bộ sưu tập'}</p>
            <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] badge-sale">
              {en ? 'Up to 20% off' : 'Giảm đến 20%'}
            </span>
          </div>
          <h1 className="font-display text-3xl sm:text-5xl font-bold text-[var(--text-primary)]">{copy.title}</h1>
          <p className="text-[13px] sm:text-sm text-[var(--text-secondary)]">{copy.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="text-xs text-[var(--text-secondary)]">
            {en ? 'Crafted in 3-5 days - Free shipping from 600,000đ' : 'Chế tác 3-5 ngày - Miễn phí giao hàng từ 600.000đ'}
          </div>
          {isAdmin && adminModeActive && (
            <button
              type="button"
              onClick={() => setAdminModal({ open: true, mode: 'create' })}
              className="btn-solid px-3.5 py-2 text-[11px]"
            >
              + Thêm vào {validCat === 'all' ? 'Sản phẩm' : copy.breadcrumb}
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {[
          { key: 'all', label: en ? 'All' : 'Tất cả' },
          { key: 'necklaces', label: en ? 'Necklaces' : 'Vòng cổ' },
          { key: 'bracelets', label: en ? 'Bracelets' : 'Vòng tay' },
          { key: 'rings', label: en ? 'Rings' : 'Nhẫn' },
          { key: 'earrings', label: en ? 'Earrings' : 'Khuyên tai' },
          { key: 'sets', label: en ? 'Jewelry Sets' : 'Trang sức theo bộ' },
          { key: 'charms', label: en ? 'Stones & Charms' : 'Đá & Charm' }
        ].map((tab) => {
          const active = validCat === tab.key && !queryParam;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                if (tab.key === 'all') router.push('/shop');
                else if (tab.key === 'charms') router.push('/charms');
                else router.push(`/shop?cat=${tab.key}`);
              }}
              className={`px-3.5 py-2 text-xs font-semibold border transition-colors ${
                active
                  ? 'bg-[var(--accent-warm)] text-[var(--on-accent)] border-[var(--accent-warm)]'
                  : 'bg-[var(--bg-card)] text-[var(--text-primary)] border-[var(--border-soft)] hover:border-[var(--accent-warm)]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 py-3 px-4 bg-[var(--bg-card)] border border-[var(--border-soft)]">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-semibold mr-2 text-[var(--text-primary)]">
            {filteredProducts.length} {en ? 'products' : 'sản phẩm'}
          </span>

          <label htmlFor="shop-price-filter" className="sr-only">{en ? 'Filter by price' : 'Lọc theo mức giá'}</label>
          <select
            id="shop-price-filter"
            value={priceFilter}
            onChange={(e) => setPriceFilter(e.target.value as 'all' | 'under450' | '450to550' | 'over550')}
            className="px-2.5 py-1.5 bg-[var(--bg-page)] border border-[var(--border-soft)] text-xs"
          >
            <option value="all">{en ? 'All prices' : 'Mọi mức giá'}</option>
            <option value="under450">{en ? 'Under 450,000đ' : 'Dưới 450.000đ'}</option>
            <option value="450to550">{en ? '450,000đ - 550,000đ' : '450.000đ - 550.000đ'}</option>
            <option value="over550">{en ? 'Over 550,000đ' : 'Trên 550.000đ'}</option>
          </select>

          {(validCat !== 'all' || priceFilter !== 'all' || queryParam) && (
            <button type="button" onClick={resetAllFilters} className="text-[11px] font-semibold text-[var(--accent-warm)] underline ml-1">
              {en ? 'Clear filters' : 'Xóa bộ lọc'}
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 text-xs">
          <label htmlFor="shop-sort-by" className="text-[var(--text-secondary)]">{en ? 'Sort:' : 'Sắp xếp:'}</label>
          <select
            id="shop-sort-by"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'featured' | 'price-asc' | 'price-desc')}
            className="px-2.5 py-1.5 bg-[var(--bg-page)] border border-[var(--border-soft)] text-xs"
          >
            <option value="featured">{en ? 'Featured' : 'Nổi bật'}</option>
            <option value="price-asc">{en ? 'Price: Low to High' : 'Giá: Thấp đến Cao'}</option>
            <option value="price-desc">{en ? 'Price: High to Low' : 'Giá: Cao đến Thấp'}</option>
          </select>
        </div>
      </div>

      {filteredProducts.length === 0 ? (
        <div className="p-12 border border-[var(--border-soft)] bg-[var(--bg-card)] text-center space-y-4">
          <p className="font-display text-2xl font-semibold">
            {en ? 'No matching products found.' : 'Không tìm thấy sản phẩm phù hợp.'}
          </p>
          <button type="button" onClick={resetAllFilters} className="btn-solid">{en ? 'View all' : 'Xem tất cả'}</button>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 morph-enter">
          {filteredProducts.map((product) => {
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
                      <span className="text-[var(--accent-star)] font-semibold shrink-0 tabular-nums">
                        ★ {(product.rating ?? 4.9).toFixed(1)} ({product.reviewCount ?? 12})
                      </span>
                    </div>
                    <h2 className="font-display text-base sm:text-lg font-semibold text-[var(--text-primary)] leading-snug line-clamp-2">
                      <Link href={`/product?id=${product.id}`} className="hover:underline">
                        {getProductName(product, lang)}
                      </Link>
                    </h2>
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

          {fillerSpanClass && (
            <article
              className={`${fillerSpanClass} bg-[var(--bg-elevated)] border border-[var(--border-soft)] p-5 flex flex-col ${
                isWideFiller ? 'lg:flex-row lg:items-center lg:justify-between gap-6' : 'justify-between gap-4'
              }`}
            >
              <div className="space-y-2 max-w-md">
                <p className="eyebrow">{en ? 'Custom Design' : 'Thiết kế theo ý thích'}</p>
                <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
                  {en ? 'Customize your 925 silver piece' : 'Tự phối trang sức bạc 925'}
                </h2>
                <p className="text-[13px] text-[var(--text-secondary)] leading-relaxed">
                  {en
                    ? 'Preview a 360° 3D model and pair natural stones or silver charms in our Studio.'
                    : 'Xem mô hình 3D xoay 360° và tự phối vòng tay đá tự nhiên hoặc charm bạc tại Studio.'}
                </p>
              </div>
              <div className={`flex flex-col gap-2 ${isWideFiller ? 'lg:min-w-[210px]' : ''}`}>
                <Link href="/studio" className="btn-solid w-full px-3 py-2 text-[11px]">{en ? 'Open 3D Studio →' : 'Mở Studio 3D →'}</Link>
                <Link href="/charms" className="btn-outline w-full px-3 py-2 text-[11px]">{en ? 'Explore Stones & Charms' : 'Khám phá Đá & Charm'}</Link>
              </div>
            </article>
          )}
        </div>
      )}

      {recentlyViewed.length > 0 && (
        <section className="pt-6 border-t border-[var(--border-soft)] space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
              {en ? 'Recently Viewed' : 'Sản phẩm bạn vừa xem'}
            </h2>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {recentlyViewed
              .map((id) => liveProducts.find((p) => p.id === id))
              .filter((p): p is AstrixProduct => Boolean(p))
              .map((item) => (
                <Link
                  key={item.id}
                  href={`/product?id=${item.id}`}
                  className="flex items-center gap-3 p-2.5 bg-[var(--bg-card)] border border-[var(--border-soft)] hover:border-[var(--accent-warm)] min-w-0"
                >
                  <img src={item.image} alt={item.name} className="w-12 h-12 sm:w-14 sm:h-14 object-cover shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold truncate">{item.name}</div>
                    <div className="price-text text-xs text-[var(--text-secondary)]">{formatVND(item.price)}</div>
                  </div>
                </Link>
              ))}
          </div>
        </section>
      )}

      <QuickCustomizeModal product={qcProduct} onClose={() => setQcProduct(null)} />
      <AdminProductEditorModal
        open={adminModal.open}
        mode={adminModal.mode}
        initialProduct={adminModal.product}
        defaultCategory={validCat === 'all' ? 'bracelets' : validCat}
        onClose={() => setAdminModal({ open: false, mode: 'create' })}
        onSaved={() => reloadProducts()}
        onDeleted={(deletedId) => setLiveProducts((prev) => prev.filter((p) => p.id !== deletedId))}
      />
    </div>
  );
}

export default function ShopPage() {
  return (
    <Suspense fallback={<div className="astrix-container py-16 text-xs">Đang tải bộ sưu tập...</div>}>
      <ShopContent />
    </Suspense>
  );
}

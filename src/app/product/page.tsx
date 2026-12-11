'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ASTRIX_PRODUCTS,
  AstrixProduct,
  MAX_ENGRAVE_CHARS,
  RING_STONE_VARIANTS,
  RingStoneVariant,
  calculateConfiguredPrice,
  formatVND
} from '@/data/catalog';
import { useStore } from '@/context/store-context';
import type { FeedbackRecord } from '@/lib/server-db';
import { AdminProductEditorModal } from '@/components/admin-storefront-controls';
import { SizeFitCard } from '@/components/size-fit-card';
import { getProductDesc, getProductName, localizeBadge, localizeCategory, localizeMaterial } from '@/lib/i18n';

type ProductWithMeta = AstrixProduct & { rating?: number; reviewCount?: number };

const MATERIAL_SILVER = 'Bạc 925';

function ProductContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    addToCart,
    wishlist,
    toggleWishlist,
    recentlyViewed,
    trackViewedProduct,
    user,
    showToast,
    isAdmin,
    adminModeActive,
    lang
  } = useStore();
  const en = lang === 'en';

  const [catalogList, setCatalogList] = useState<ProductWithMeta[]>(ASTRIX_PRODUCTS);
  const [catalogLoaded, setCatalogLoaded] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [adminEditOpen, setAdminEditOpen] = useState(false);
  const [reviews, setReviews] = useState<FeedbackRecord[]>([]);
  const [reviewName, setReviewName] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    setMounted(true);
    fetch('/api/products', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => {
        if (d?.ok && Array.isArray(d.products) && d.products.length > 0) {
          setCatalogList(d.products);
        }
      })
      .catch(() => {})
      .finally(() => setCatalogLoaded(true));
  }, []);

  const idParam = searchParams.get('id') || catalogList[0].id;
  const product = useMemo(
    () => catalogList.find((p) => p.id === idParam) || catalogList[0],
    [idParam, catalogList]
  );

  const stoneVariants = useMemo<RingStoneVariant[]>(() => {
    if (product.stoneVariants && product.stoneVariants.length > 0) {
      return product.stoneVariants;
    }
    if (product.category === 'rings') {
      return RING_STONE_VARIANTS;
    }
    return [];
  }, [product]);

  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [size, setSize] = useState(product.defaultSize);
  const [engraving, setEngraving] = useState('');
  const [showSizeGuide, setShowSizeGuide] = useState(false);
  const [openAcc, setOpenAcc] = useState<number | null>(0);
  const [activeImg, setActiveImg] = useState(0);

  useEffect(() => {
    setSize(product.defaultSize);
    setEngraving('');
    setShowSizeGuide(false);
    setActiveImg(0);
    setSelectedVariantId(stoneVariants[0]?.id ?? '');

    if (catalogLoaded) {
      trackViewedProduct(product.id);
    }
    fetch(`/api/feedback?productId=${encodeURIComponent(product.id)}`, { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => {
        if (d?.ok && Array.isArray(d.feedbacks)) setReviews(d.feedbacks);
      })
      .catch(() => {});
  }, [product, stoneVariants, catalogLoaded, trackViewedProduct]);

  const selectedVariant = useMemo(
    () => stoneVariants.find((v) => v.id === selectedVariantId) ?? stoneVariants[0] ?? null,
    [stoneVariants, selectedVariantId]
  );

  const galleryItems = useMemo(() => {
    if (stoneVariants.length > 0) {
      return stoneVariants.map((v) => ({
        src: v.image,
        label: v.name,
        variantId: v.id
      }));
    }
    return [{ src: product.image, label: product.name, variantId: '' }];
  }, [product, stoneVariants]);

  const activeGalleryItem = galleryItems[activeImg] ?? galleryItems[0];

  const handleSelectVariant = (variant: RingStoneVariant, idx: number) => {
    setSelectedVariantId(variant.id);
    setActiveImg(idx);
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewText.trim()) return;
    setSubmittingReview(true);
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'review',
          productId: product.id,
          productName: product.name,
          customerName: reviewName.trim() || user?.name || 'Khách hàng ASTRIX',
          rating: reviewRating,
          message: reviewText.trim()
        })
      });
      const data = await res.json();
      if (data.ok && data.feedback) {
        setReviews((prev) => [data.feedback, ...prev]);
        setReviewText('');
        showToast('Cảm ơn bạn đã gửi đánh giá!');
      }
    } finally {
      setSubmittingReview(false);
    }
  };

  const pricing = calculateConfiguredPrice({
    product,
    material: MATERIAL_SILVER,
    size,
    charmIds: []
  });
  const isEarring = product.category === 'earrings';
  const isRing = product.category === 'rings';
  const isSet = product.category === 'sets';
  const isOutOfStock = typeof product.stock === 'number' && product.stock <= 0;
  const isWished = wishlist.includes(product.id);
  const displayReviewCount = reviews.length;
  const reviewAvg =
    reviews.length > 0
      ? reviews.reduce((sum, r) => sum + (r.rating || 5), 0) / reviews.length
      : (product.rating ?? 4.9);

  const buildCartPayload = () => {
    const variantSuffix = selectedVariant ? ` (${selectedVariant.shortName})` : '';
    return {
      cartKey: [
        product.id,
        MATERIAL_SILVER,
        size,
        selectedVariant?.id || '',
        isEarring ? '' : engraving.trim()
      ].join('|'),
      id: product.id,
      sku: selectedVariant ? `${product.sku}-${selectedVariant.id.toUpperCase()}` : product.sku,
      name: `${product.name}${variantSuffix}`,
      category: product.category,
      price: pricing.total,
      image: selectedVariant ? selectedVariant.image : product.image,
      material: MATERIAL_SILVER,
      size,
      variantId: selectedVariant?.id,
      variantName: selectedVariant?.name,
      charmIds: [],
      charmNames: [],
      engraving: isEarring ? '' : engraving.trim()
    };
  };

  const studioHref = `/studio?base=${product.id}&size=${encodeURIComponent(size)}&engraving=${encodeURIComponent(isEarring ? '' : engraving.trim())}`;
  const relatedProducts = catalogList.filter((p) => p.id !== product.id).slice(0, 4);

  return (
    <div className="astrix-container py-8 sm:py-10 space-y-14">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-soft)] pb-4">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
          <Link href="/" className="hover:text-[var(--text-primary)] hover:underline">{en ? 'Home' : 'Trang chủ'}</Link>
          <span>/</span>
          <Link href="/shop" className="hover:text-[var(--text-primary)] hover:underline">{en ? 'Shop' : 'Sản phẩm'}</Link>
          <span>/</span>
          <Link href={`/shop?cat=${product.category}`} className="hover:text-[var(--text-primary)] hover:underline">
            {localizeCategory(lang, product.category, product.categoryLabel)}
          </Link>
          <span>/</span>
          <span className="text-[var(--text-primary)] font-semibold">{getProductName(product, lang)}</span>
        </nav>

        <div className="flex items-center gap-2 text-xs">
          <label htmlFor="pdp-switcher" className="text-[var(--text-secondary)]">{en ? 'Switch design:' : 'Xem mẫu khác:'}</label>
          <select
            id="pdp-switcher"
            value={product.id}
            onChange={(e) => router.push(`/product?id=${e.target.value}`)}
            className="px-2.5 py-1 bg-[var(--bg-card)] border border-[var(--border-soft)] text-xs"
          >
            {catalogList.map((p) => (
              <option key={p.id} value={p.id}>
                {p.sku} - {getProductName(p, lang)}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        <div className="lg:col-span-6 flex flex-col-reverse sm:flex-row gap-3">
          {galleryItems.length > 1 && (
            <div className="flex sm:flex-col gap-2.5 overflow-x-auto sm:overflow-y-auto sm:max-h-[520px] shrink-0">
              {galleryItems.map((item, idx) => {
                const isSelected = activeImg === idx;
                return (
                  <button
                    key={`${item.label}-${idx}`}
                    type="button"
                    onClick={() => {
                      setActiveImg(idx);
                      if (item.variantId) setSelectedVariantId(item.variantId);
                    }}
                    className={`flex sm:flex-col items-center gap-2 p-1.5 border text-left transition-colors shrink-0 w-36 sm:w-24 ${
                      isSelected
                        ? 'bg-[var(--bg-card)] border-[var(--accent-warm)]'
                        : 'bg-[var(--bg-page)] border-[var(--border-soft)] hover:border-[var(--accent-muted)]'
                    }`}
                  >
                    <img
                      src={item.src}
                      alt={item.label}
                      className="w-12 h-12 sm:w-20 sm:h-20 object-cover shrink-0"
                    />
                    <span className="text-[10px] leading-tight font-medium text-[var(--text-primary)] line-clamp-2 sm:text-center">
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          <div className="relative flex-1 aspect-square bg-[var(--bg-elevated)] border border-[var(--border-soft)] overflow-hidden">
            <img
              src={activeGalleryItem.src}
              alt={activeGalleryItem.label}
              className="w-full h-full object-cover transition-opacity duration-300"
            />
            {selectedVariant && (
              <div className="absolute bottom-3 left-3 z-10 inline-flex items-center gap-2 px-3 py-1 bg-[var(--bg-card)]/95 border border-[var(--border-soft)] text-[11px] font-semibold text-[var(--text-primary)]">
                <span
                  className="w-3 h-3 rounded-full border border-black/20"
                  style={{ backgroundColor: selectedVariant.colorHex }}
                />
                <span>Đá {selectedVariant.name}</span>
              </div>
            )}
            {!isEarring && engraving.trim() && (
              <div className="absolute top-3 left-3 z-10 w-fit max-w-[calc(100%-24px)] px-3 py-1 bg-[var(--bg-card)]/95 border border-[var(--border-soft)] text-[11px] font-semibold">
                {`Khắc: "${engraving.trim()}"`}
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-6 bg-[var(--bg-card)] border border-[var(--border-soft)] p-6 space-y-5">
          <div className="border-b border-[var(--border-soft)] pb-4 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="eyebrow">
                {product.sku} - {localizeCategory(lang, product.category, product.categoryLabel)} - {localizeMaterial(lang, MATERIAL_SILVER)}
              </span>
              <div className="flex items-center gap-2">
                {isAdmin && adminModeActive && (
                  <button
                    type="button"
                    onClick={() => setAdminEditOpen(true)}
                    className="px-2.5 py-0.5 bg-[#1f1b18] text-[#f7f3eb] border border-[var(--border-soft)] text-[10px] font-bold uppercase"
                  >
                    {en ? 'Edit this product' : 'Sửa sản phẩm này'}
                  </button>
                )}
                <span className="px-2.5 py-0.5 bg-[var(--bg-elevated)] border border-[var(--border-soft)] text-[10px] font-semibold uppercase">
                  {localizeBadge(lang, product.badge)}
                </span>
              </div>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--text-primary)]">
              {getProductName(product, lang)}
            </h1>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex items-baseline gap-2.5">
                <span className="price-text text-3xl text-[var(--text-primary)]">
                  {formatVND(pricing.total)}
                </span>
                {product.originalPrice && product.originalPrice > product.price && (
                  <s className="text-sm text-[var(--text-secondary)]/75 tabular-nums">
                    {formatVND(product.originalPrice)}
                  </s>
                )}
              </div>
              <a href="#reviews" className="text-xs font-semibold text-[var(--accent-star)] hover:underline tabular-nums">
                ★ {reviewAvg.toFixed(1)} ({displayReviewCount} {en ? 'reviews' : 'đánh giá'}) ↓
              </a>
            </div>
          </div>

          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{getProductDesc(product, lang)}</p>

          {stoneVariants.length > 0 && selectedVariant && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                  {en ? '1. Choose natural stone' : '1. Chọn màu đá tự nhiên'}
                </span>
                <span className="font-semibold text-[var(--accent-warm)]">
                  {selectedVariant.name}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {stoneVariants.map((v, idx) => {
                  const active = v.id === selectedVariant.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => handleSelectVariant(v, idx)}
                      className={`flex items-center gap-2.5 px-3 py-2 text-xs border text-left transition-colors ${
                        active
                          ? 'bg-[var(--accent-warm)] text-[var(--on-accent)] border-[var(--accent-warm)] font-semibold'
                          : 'bg-[var(--bg-page)] text-[var(--text-primary)] border-[var(--border-soft)] hover:border-[var(--accent-warm)]'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full border border-white/60 shrink-0"
                        style={{ backgroundColor: v.colorHex }}
                      />
                      <span className="truncate">{v.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider">
                {stoneVariants.length > 0
                  ? en ? '2. Ring Size' : '2. Kích cỡ nhẫn'
                  : isEarring
                    ? en ? '1. Option' : '1. Quy cách'
                    : en ? '1. Size' : '1. Kích cỡ'}
              </span>
              {!isEarring && (
                <button
                  type="button"
                  onClick={() => setShowSizeGuide((v) => !v)}
                  className="text-[11px] font-semibold text-[var(--accent-warm)] underline"
                >
                  {en ? 'Size guide' : 'Hướng dẫn chọn size'}
                </button>
              )}
            </div>

            {showSizeGuide && (
              <div className="p-3 bg-[var(--bg-elevated)] border border-[var(--border-soft)] text-[11px] text-[var(--text-primary)] space-y-1">
                {product.category === 'necklaces' && (
                  <p>{en ? <><strong>Necklaces:</strong> 40cm (collarbone), 42cm (classic), 45cm (2-3cm below collarbone).</> : <><strong>Vòng cổ:</strong> 40cm (sát chân cổ), 42cm (ngang xương quai xanh), 45cm (rủ nhẹ dưới xương quai xanh 2-3cm).</>}</p>
                )}
                {product.category === 'bracelets' && (
                  <p>{en ? <><strong>Bracelets:</strong> Wrap a tape snugly around your wrist and add 1cm for comfort (15cm is most common).</> : <><strong>Vòng tay:</strong> Quấn thước dây sát cổ tay và cộng thêm 1cm để đeo thoải mái (nữ phổ biến 15cm).</>}</p>
                )}
                {product.category === 'rings' && (
                  <p>{en ? <><strong>Rings:</strong> Measure the inner diameter of a ring that fits you comfortably (15mm-18mm).</> : <><strong>Nhẫn:</strong> Đo đường kính bên trong chiếc nhẫn vừa tay nhất của bạn (15mm-18mm).</>}</p>
                )}
                {product.category === 'sets' && (
                  <p>{en ? <><strong>Gift Sets:</strong> Bracelet 14-16cm (15cm standard), ring 15-18mm (16mm standard), necklace 42cm.</> : <><strong>Bộ quà:</strong> Vòng tay 14-16cm (nữ phổ biến 15cm), nhẫn 15-18mm (phổ biến 16mm), dây chuyền 42cm ngang xương quai xanh.</>}</p>
                )}
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              {product.sizes.map((s) => {
                const label =
                  product.category === 'bracelets' && s === '17cm'
                    ? '17cm (+30.000đ)'
                    : product.category === 'earrings' && s === 'Cặp 2 chiếc'
                      ? 'Cặp 2 chiếc (+450.000đ)'
                      : s;
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSize(s)}
                    className={`px-3.5 py-2 text-xs border transition-colors ${
                      size === s
                        ? 'bg-[var(--accent-warm)] text-[var(--on-accent)] border-[var(--accent-warm)] font-semibold'
                        : 'bg-[var(--bg-page)] border-[var(--border-soft)]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <SizeFitCard category={product.category} selectedSize={size} />
          </div>

          {isSet && product.setItems && product.setItems.length > 0 && (
            <div className="p-3.5 bg-[var(--bg-elevated)] border border-[var(--border-soft)] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-primary)]">
                  Sản phẩm trong bộ quà ({product.setItems.length} món)
                </span>
              </div>
              <ul className="space-y-2">
                {product.setItems.map((item) => (
                  <li
                    key={item.name}
                    className="flex items-start justify-between gap-2 text-xs bg-[var(--bg-page)] p-2.5 border border-[var(--border-soft)]"
                  >
                    <div>
                      <div className="font-semibold text-[var(--text-primary)]">{item.name}</div>
                      <div className="text-[11px] text-[var(--text-secondary)]">{item.role}</div>
                    </div>
                    {item.exclusive && (
                      <span className="shrink-0 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 bg-[var(--accent-warm)] text-[var(--on-accent)]">
                        Độc quyền theo bộ
                      </span>
                    )}
                  </li>
                ))}
              </ul>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Bộ quà thiết kế đồng bộ sẵn theo cặp, giao kèm hộp quà cứng và thiệp viết tay miễn phí.
              </p>
            </div>
          )}

          {!isEarring && !isSet && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="pdp-engrave" className="font-semibold uppercase tracking-wider">
                  {isRing
                    ? en ? '3. Inner Band Engraving (Free)' : '3. Khắc lòng nhẫn (miễn phí)'
                    : en ? '2. Silver Tag Engraving (Free)' : '2. Khắc tên tag bạc (miễn phí)'}
                </label>
                <span className="text-[11px] text-[var(--text-secondary)]">{engraving.length}/{MAX_ENGRAVE_CHARS}</span>
              </div>
              <input
                id="pdp-engrave"
                type="text"
                maxLength={MAX_ENGRAVE_CHARS}
                value={engraving}
                onChange={(e) => setEngraving(e.target.value)}
                placeholder={en ? 'Enter engraving text (up to 8 chars)...' : 'Nhập nội dung khắc (tối đa 8 ký tự)...'}
                className="w-full px-3 py-2 text-xs bg-[var(--bg-page)] border border-[var(--border-soft)] focus:outline-none focus:border-[var(--accent-warm)]"
              />
            </div>
          )}

          <div className="pt-2 space-y-2.5">
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={isOutOfStock}
                onClick={() => addToCart(buildCartPayload(), true)}
                className="btn-solid w-full"
              >
                {isOutOfStock ? (en ? 'Out of stock' : 'Tạm hết hàng') : en ? 'Add to Cart' : 'Thêm vào giỏ'}
              </button>
              <button
                type="button"
                disabled={isOutOfStock}
                onClick={() => {
                  addToCart(buildCartPayload(), false);
                  router.push('/checkout');
                }}
                className="btn-outline w-full"
              >
                {en ? 'Buy Now' : 'Mua ngay'}
              </button>
            </div>

            <div className={`grid gap-2.5 ${product.charmSupported || product.model3dUrl ? 'grid-cols-2' : 'grid-cols-1'}`}>
              {(product.charmSupported || product.model3dUrl) && (
                <Link href={studioHref} className="btn-outline w-full px-3">
                  {en ? 'Customize in 3D Studio' : 'Phối trên Studio 3D'}
                </Link>
              )}
              <button type="button" onClick={() => toggleWishlist(product.id)} className="btn-outline w-full px-3">
                {mounted && isWished ? (en ? 'Saved' : 'Đã thích') : en ? 'Save' : 'Yêu thích'}
              </button>
            </div>
          </div>

          <div className="pt-3 border-t border-[var(--border-soft)] space-y-2.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-muted)]">
              {en ? 'Included Perks' : 'Quyền lợi & Quà tặng'}
            </div>
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className="p-2.5 bg-[var(--bg-page)] border border-[var(--border-soft)]">
                <strong>{en ? 'Velvet Box & Warranty Card' : 'Hộp nhung & Phiếu bảo hành'}</strong>
                <div className="text-[var(--text-secondary)]">{en ? 'Includes silver polishing cloth' : 'Kèm khăn lau bạc'}</div>
              </div>
              <div className="p-2.5 bg-[var(--bg-page)] border border-[var(--border-soft)]">
                <strong>{en ? 'Complimentary Handwritten Card' : 'Thiệp viết tay miễn phí'}</strong>
                <div className="text-[var(--text-secondary)]">{en ? 'Included with ASTRIX gift box' : 'Gửi kèm hộp quà ASTRIX'}</div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-y-1 text-[11px] text-[var(--text-secondary)] pt-1">
              <span>• {en ? 'Free shipping from 600,000đ' : 'Miễn phí giao hàng từ 600.000đ'}</span>
              <span>• {en ? '7-day free resizing' : 'Chỉnh size miễn phí 7 ngày'}</span>
              <span>• {en ? 'Inspect on delivery' : 'Đồng kiểm khi nhận hàng'}</span>
              <span>• {en ? 'Lifetime silver polishing' : 'Làm sáng bạc trọn đời'}</span>
            </div>
          </div>
        </div>
      </div>

      <section className="border-t border-[var(--border-soft)] pt-10 max-w-4xl">
        <p className="eyebrow mb-2">{en ? 'Craftsmanship & Warranty' : 'Thông tin chế tác & Bảo hành'}</p>
        <div className="divide-y divide-[var(--border-soft)] border-t border-b border-[var(--border-soft)]">
          {(en
            ? [
                {
                  title: '925 Sterling Silver & Natural Stones',
                  body: 'Every ASTRIX piece is handcrafted from certified 925 sterling silver, gentle on sensitive skin, and paired with natural stones.'
                },
                {
                  title: 'Crafting & Zalo Photo Approval',
                  body: 'Each order is handcrafted in 3-5 days. Our studio sends real photos via Zalo for your approval before boxing and shipping.'
                },
                {
                  title: 'Resizing & Warranty Policy',
                  body: 'Complimentary resizing within the first 7 days and lifetime silver polishing.'
                }
              ]
            : [
                {
                  title: 'Chất liệu Bạc 925 & Đá tự nhiên',
                  body: `${product.craftNote} Toàn bộ trang sức ASTRIX chế tác thủ công từ bạc 925 chuẩn tuổi, an toàn cho da nhạy cảm.`
                },
                {
                  title: 'Chế tác & Duyệt ảnh trước khi giao',
                  body: 'Mỗi đơn hàng đều được chế tác thủ công 3-5 ngày. Studio gửi ảnh chụp thật qua Zalo để bạn xác nhận trước khi đóng hộp và giao hàng.'
                },
                {
                  title: 'Chính sách chỉnh size & Bảo hành',
                  body: 'Hỗ trợ chỉnh size miễn phí trong 7 ngày đầu và làm sáng bạc trọn đời.'
                }
              ]
          ).map((acc, idx) => {
            const isOpen = openAcc === idx;
            return (
              <div key={acc.title}>
                <button
                  type="button"
                  onClick={() => setOpenAcc(isOpen ? null : idx)}
                  className="w-full py-4 flex items-center justify-between text-left"
                >
                  <span className="font-display text-xl font-semibold text-[var(--text-primary)]">{acc.title}</span>
                  <span className="text-lg">{isOpen ? '−' : '+'}</span>
                </button>
                <div className="grid transition-all duration-300" style={{ gridTemplateRows: isOpen ? '1fr' : '0fr' }}>
                  <div className="overflow-hidden">
                    <p className="pb-4 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">{acc.body}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="space-y-6">
        <div className="flex items-end justify-between border-b border-[var(--border-soft)] pb-3">
          <div>
            <p className="eyebrow">{en ? 'Pair with' : 'Gợi ý kết hợp'}</p>
            <h2 className="font-display text-3xl font-semibold text-[var(--text-primary)]">{en ? 'Related Products' : 'Sản phẩm liên quan'}</h2>
          </div>
          <Link href="/shop" className="text-xs font-semibold text-[var(--accent-warm)] hover:underline">
            {en ? 'View all →' : 'Xem tất cả →'}
          </Link>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
          {relatedProducts.map((rel) => {
            const hasHover = Boolean(rel.hoverImage?.trim() && rel.hoverImage.trim() !== rel.image.trim());
            return (
            <Link key={rel.id} href={`/product?id=${rel.id}`} className="group min-w-0 bg-[var(--bg-card)] border border-[var(--border-soft)] block">
              <div className={`media-frame-square border-0 border-b border-[var(--border-soft)]${hasHover ? '' : ' no-hover-swap'}`}>
                <img src={rel.image} alt={getProductName(rel, lang)} className="img-main" />
                {hasHover && <img src={rel.hoverImage} alt={getProductName(rel, lang)} className="img-hover" />}
              </div>
              <div className="p-3 sm:p-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-[10px]">
                  <span className="uppercase tracking-wider text-[var(--text-secondary)] truncate">{localizeCategory(lang, rel.category, rel.categoryLabel)}</span>
                  <span className="font-semibold text-[var(--accent-star)] shrink-0 tabular-nums">
                    ★ {(rel.rating ?? 4.9).toFixed(1)} ({rel.reviewCount ?? 12})
                  </span>
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-2">
                  <div className="font-display text-base sm:text-lg font-semibold truncate group-hover:underline">{getProductName(rel, lang)}</div>
                  <span className="price-text text-sm sm:text-base shrink-0">{formatVND(rel.price)}</span>
                </div>
              </div>
            </Link>
            );
          })}
        </div>
      </section>

      <section id="reviews" className="border-t border-[var(--border-soft)] pt-10 space-y-6">
        <div>
          <p className="eyebrow">{en ? 'Verified Feedback' : 'Cảm nhận thực tế'}</p>
          <h2 className="font-display text-3xl font-semibold text-[var(--text-primary)]">
            {en ? `Customer Reviews (${reviews.length})` : `Đánh giá của khách hàng (${reviews.length})`}
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-3">
            {reviews.length === 0 ? (
              <p className="text-xs text-[var(--text-secondary)]">
                {en ? 'No reviews yet for this piece. Be the first to share your thoughts!' : 'Chưa có đánh giá nào cho sản phẩm này. Hãy là người đầu tiên chia sẻ cảm nhận!'}
              </p>
            ) : (
              reviews.map((rev) => (
                <div key={rev.id} className="p-4 bg-[var(--bg-card)] border border-[var(--border-soft)] space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[var(--text-primary)]">{rev.customerName}</span>
                    <span className="text-[var(--accent-warm)]">{'★'.repeat(rev.rating || 5)}</span>
                  </div>
                  <p className="text-[var(--text-secondary)] leading-relaxed">{rev.message}</p>
                  {rev.adminReply && (
                    <div className="p-2.5 bg-[var(--bg-elevated)] border-l-2 border-[var(--accent-warm)] text-[11px]">
                      <strong>{en ? 'ASTRIX Reply:' : 'ASTRIX phản hồi:'}</strong> {rev.adminReply}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleSubmitReview} className="lg:col-span-5 p-5 bg-[var(--bg-card)] border border-[var(--border-soft)] space-y-3 text-xs">
            <h3 className="font-display text-xl font-semibold">{en ? 'Write a Review' : 'Viết đánh giá của bạn'}</h3>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setReviewRating(star)}
                  className={`text-lg ${star <= reviewRating ? 'text-[var(--accent-warm)]' : 'text-[var(--border-soft)]'}`}
                  aria-label={`${star} stars`}
                >
                  ★
                </button>
              ))}
              <span className="text-[11px] text-[var(--text-secondary)] ml-2">{reviewRating}/5 {en ? 'stars' : 'sao'}</span>
            </div>
            <input
              type="text"
              value={reviewName}
              onChange={(e) => setReviewName(e.target.value)}
              placeholder={user?.name || (en ? 'Your name (optional)' : 'Tên của bạn (tùy chọn)')}
              className="w-full px-3 py-2 bg-[var(--bg-page)] border border-[var(--border-soft)]"
            />
            <textarea
              required
              rows={3}
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              placeholder={en ? 'Share your experience with the silver, sizing, or packaging...' : 'Chia sẻ trải nghiệm về chất liệu, kích cỡ hoặc đóng gói...'}
              className="w-full px-3 py-2 bg-[var(--bg-page)] border border-[var(--border-soft)]"
            />
            <button type="submit" disabled={submittingReview} className="btn-solid w-full">
              {submittingReview ? (en ? 'Submitting...' : 'Đang gửi...') : en ? 'Submit Review' : 'Gửi đánh giá'}
            </button>
          </form>
        </div>
      </section>

      {recentlyViewed.filter((id) => id !== product.id).length > 0 && (
        <section className="border-t border-[var(--border-soft)] pt-8 space-y-4">
          <h2 className="font-display text-2xl font-semibold text-[var(--text-primary)]">{en ? 'Recently Viewed' : 'Sản phẩm bạn vừa xem'}</h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {recentlyViewed
              .filter((id) => id !== product.id)
              .map((id) => catalogList.find((p) => p.id === id))
              .filter((p): p is (typeof catalogList)[number] => Boolean(p))
              .map((item) => (
                <Link key={item.id} href={`/product?id=${item.id}`} className="flex items-center gap-3 p-2.5 bg-[var(--bg-card)] border border-[var(--border-soft)] hover:border-[var(--accent-warm)]">
                  <img src={item.image} alt={getProductName(item, lang)} className="w-14 h-14 object-cover shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold truncate">{getProductName(item, lang)}</div>
                    <div className="text-xs text-[var(--text-secondary)] tabular-nums">{formatVND(item.price)}</div>
                  </div>
                </Link>
              ))}
          </div>
        </section>
      )}
      <AdminProductEditorModal
        open={adminEditOpen}
        mode="edit"
        initialProduct={product}
        onClose={() => setAdminEditOpen(false)}
        onSaved={(saved) =>
          setCatalogList((prev) => prev.map((p) => (p.id === saved.id ? saved : p)))
        }
        onDeleted={() => router.push('/shop')}
      />
    </div>
  );
}

export default function ProductPage() {
  return (
    <Suspense fallback={<div className="astrix-container py-16 text-xs">Đang tải thông tin sản phẩm...</div>}>
      <ProductContent />
    </Suspense>
  );
}

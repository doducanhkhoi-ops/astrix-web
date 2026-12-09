'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ASTRIX_CHARMS,
  AstrixProduct,
  MAX_CHARMS_LIMIT,
  MAX_ENGRAVE_CHARS,
  RING_STONE_VARIANTS,
  RingStoneVariant,
  calculateConfiguredPrice,
  formatVND
} from '@/data/catalog';
import { useStore } from '@/context/store-context';
import { SizeFitCard } from '@/components/size-fit-card';

interface QuickCustomizeModalProps {
  product: AstrixProduct | null;
  onClose: () => void;
}

const MATERIAL_SILVER = 'Bạc 925';

export function QuickCustomizeModal({ product, onClose }: QuickCustomizeModalProps) {
  const router = useRouter();
  const { addToCart, showToast } = useStore();

  const [selectedVariantId, setSelectedVariantId] = useState('');
  const [size, setSize] = useState('');
  const [charmIds, setCharmIds] = useState<string[]>([]);
  const [engraving, setEngraving] = useState('');

  const stoneVariants = useMemo<RingStoneVariant[]>(() => {
    if (!product) return [];
    if (product.stoneVariants && product.stoneVariants.length > 0) return product.stoneVariants;
    if (product.category === 'rings') return RING_STONE_VARIANTS;
    return [];
  }, [product]);

  useEffect(() => {
    if (!product) return;
    setSize(product.defaultSize || product.sizes[0] || '15cm');
    setCharmIds([]);
    setEngraving('');
    setSelectedVariantId(stoneVariants[0]?.id ?? '');
  }, [product, stoneVariants]);

  useEffect(() => {
    if (!product) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, onClose]);

  const charmCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const id of charmIds) {
      map[id] = (map[id] ?? 0) + 1;
    }
    return map;
  }, [charmIds]);

  if (!product) return null;

  const selectedVariant =
    stoneVariants.find((v) => v.id === selectedVariantId) ?? stoneVariants[0] ?? null;

  const pricing = calculateConfiguredPrice({
    product,
    material: MATERIAL_SILVER,
    size,
    charmIds: product.charmSupported ? charmIds : []
  });

  const incrementCharm = (cid: string) => {
    setCharmIds((prev) => {
      if (prev.length >= MAX_CHARMS_LIMIT) {
        showToast(`Mỗi thiết kế gắn tối đa ${MAX_CHARMS_LIMIT} đá và charm`);
        return prev;
      }
      return [...prev, cid];
    });
  };

  const decrementCharm = (cid: string) => {
    setCharmIds((prev) => {
      const lastIdx = prev.lastIndexOf(cid);
      if (lastIdx === -1) return prev;
      return [...prev.slice(0, lastIdx), ...prev.slice(lastIdx + 1)];
    });
  };

  const buildCartPayload = () => {
    const variantSuffix = selectedVariant ? ` (${selectedVariant.shortName})` : '';
    return {
      cartKey: `qc|${product.id}|${MATERIAL_SILVER}|${size}|${selectedVariant?.id || ''}|${pricing.activeCharms.map((c) => c.id).join(',')}|${engraving.trim()}`,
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
      charmIds: pricing.activeCharms.map((c) => c.id),
      charmNames: pricing.activeCharms.map((c) => c.name),
      engraving: engraving.trim()
    };
  };

  const studioUrl = `/studio?base=${encodeURIComponent(product.id)}&size=${encodeURIComponent(size)}${
    charmIds.length > 0 ? `&charms=${encodeURIComponent(charmIds.join(','))}` : ''
  }${engraving.trim() ? `&engraving=${encodeURIComponent(engraving.trim())}` : ''}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#171311]/65 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Tùy chọn nhanh ${product.name}`}
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-xl max-h-[92vh] overflow-y-auto bg-[var(--bg-card)] border border-[var(--border-soft)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 px-5 py-3.5 bg-[var(--bg-elevated)] border-b border-[var(--border-soft)] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="eyebrow">{product.categoryLabel} - {MATERIAL_SILVER}</p>
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)] truncate">
              {product.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="w-8 h-8 flex items-center justify-center border border-[var(--border-soft)] bg-[var(--bg-card)] text-base text-[var(--text-primary)] hover:border-[var(--accent-warm)] shrink-0"
          >
            ×
          </button>
        </div>

        <div className="p-5 space-y-5">
          <div className="flex items-center gap-4">
            <img
              src={selectedVariant ? selectedVariant.image : product.image}
              alt={selectedVariant ? `${product.name} - ${selectedVariant.name}` : product.name}
              className="w-20 h-20 object-cover border border-[var(--border-soft)] shrink-0"
            />
            <div className="min-w-0 space-y-1">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                {product.sku}
              </div>
              <div className="price-text text-xl text-[var(--text-primary)]">
                {formatVND(pricing.total)}
              </div>
              <p className="text-xs text-[var(--text-secondary)] line-clamp-2">
                {product.shortDesc}
              </p>
              <Link
                href={`/product?id=${product.id}`}
                onClick={onClose}
                className="inline-block text-[11px] font-bold text-[var(--accent-warm)] underline hover:opacity-80"
              >
                Xem chi tiết sản phẩm →
              </Link>
            </div>
          </div>

          {stoneVariants.length > 0 && selectedVariant && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                  Chọn màu đá tự nhiên
                </span>
                <span className="font-semibold text-[var(--accent-warm)]">
                  {selectedVariant.name}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {stoneVariants.map((v) => {
                  const active = v.id === selectedVariant.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setSelectedVariantId(v.id)}
                      className={`flex items-center gap-2 px-3 py-2 text-xs border text-left transition-colors ${
                        active
                          ? 'bg-[var(--accent-warm)] text-[var(--on-accent)] border-[var(--accent-warm)] font-semibold'
                          : 'bg-[var(--bg-page)] text-[var(--text-primary)] border-[var(--border-soft)] hover:border-[var(--accent-warm)]'
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-white/60 shrink-0"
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
            <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
              {product.category === 'earrings' ? 'Chọn quy cách' : 'Chọn kích cỡ'}
            </div>
            <div className="flex flex-wrap gap-2">
              {product.sizes.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSize(s)}
                  className={`px-3 py-1.5 text-xs border transition-colors ${
                    size === s
                      ? 'bg-[var(--accent-warm)] text-[var(--on-accent)] border-[var(--accent-warm)] font-semibold'
                      : 'bg-[var(--bg-page)] border-[var(--border-soft)] hover:border-[var(--accent-warm)]'
                  }`}
                >
                  {product.category === 'bracelets' && s === '17cm'
                    ? '17cm (+30.000đ)'
                    : product.id === 'khuyen-tai-mint-ruby' && s.toLowerCase().includes('cặp')
                      ? 'Cặp 2 chiếc (+450.000đ)'
                      : s}
                </button>
              ))}
            </div>
            <SizeFitCard category={product.category} selectedSize={size} compact />
          </div>

          {product.charmSupported && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                  Thêm Đá &amp; Charm ({charmIds.length}/{MAX_CHARMS_LIMIT})
                </span>
                {charmIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setCharmIds([])}
                    className="text-[11px] underline text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    Bỏ chọn hết
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-52 overflow-y-auto pr-0.5">
                {ASTRIX_CHARMS.map((c) => {
                  const count = charmCounts[c.id] ?? 0;
                  return (
                    <div
                      key={c.id}
                      className={`flex items-center justify-between gap-2 px-2.5 py-2 border text-xs ${
                        count > 0
                          ? 'bg-[var(--bg-elevated)] border-[var(--accent-warm)]'
                          : 'bg-[var(--bg-page)] border-[var(--border-soft)]'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-4 h-4 rounded-full border border-[#8f857a] shrink-0"
                          style={{ backgroundColor: c.colorHex }}
                        />
                        <div className="min-w-0">
                          <div className="font-medium truncate text-[var(--text-primary)]">
                            {c.name}
                          </div>
                          <div className="text-[10px] text-[var(--text-secondary)]">
                            +{formatVND(c.price)}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        {count > 0 && (
                          <>
                            <button
                              type="button"
                              onClick={() => decrementCharm(c.id)}
                              aria-label={`Giảm ${c.name}`}
                              className="w-6 h-6 flex items-center justify-center border border-[var(--border-soft)] bg-[var(--bg-card)] font-bold"
                            >
                              −
                            </button>
                            <span className="w-5 text-center font-bold tabular-nums">{count}</span>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => incrementCharm(c.id)}
                          aria-label={`Thêm ${c.name}`}
                          className="w-6 h-6 flex items-center justify-center border border-[var(--accent-warm)] bg-[var(--accent-warm)] text-[var(--on-accent)] font-bold"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="pt-1">
                <Link
                  href={studioUrl}
                  onClick={onClose}
                  className="text-xs font-semibold text-[var(--accent-warm)] hover:underline"
                >
                  Tự phối &amp; xem 3D tại Studio →
                </Link>
              </div>
            </div>
          )}

          {product.category !== 'earrings' && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="qc-engrave" className="font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                  Khắc tên miễn phí
                </label>
                <span className="text-[var(--text-secondary)] tabular-nums">
                  {engraving.length}/{MAX_ENGRAVE_CHARS}
                </span>
              </div>
              <input
                id="qc-engrave"
                type="text"
                maxLength={MAX_ENGRAVE_CHARS}
                value={engraving}
                onChange={(e) => setEngraving(e.target.value)}
                placeholder="Tối đa 8 ký tự (không bắt buộc)..."
                className="w-full px-3 py-2 text-xs bg-[var(--bg-page)] border border-[var(--border-soft)] focus:outline-none focus:border-[var(--accent-warm)]"
              />
            </div>
          )}
        </div>

        <div className="sticky bottom-0 px-5 py-4 bg-[var(--bg-elevated)] border-t border-[var(--border-soft)] space-y-3">
          <div className="flex items-baseline justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Tạm tính ({MATERIAL_SILVER})
            </span>
            <span className="price-text text-2xl text-[var(--text-primary)]">
              {formatVND(pricing.total)}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={typeof product.stock === 'number' && product.stock <= 0}
              onClick={() => {
                addToCart(buildCartPayload(), true);
                onClose();
              }}
              className="btn-solid w-full"
            >
              {typeof product.stock === 'number' && product.stock <= 0 ? 'Tạm hết hàng' : 'Thêm vào giỏ'}
            </button>
            <button
              type="button"
              disabled={typeof product.stock === 'number' && product.stock <= 0}
              onClick={() => {
                addToCart(buildCartPayload(), false);
                onClose();
                router.push('/checkout');
              }}
              className="btn-outline w-full"
            >
              Mua ngay
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

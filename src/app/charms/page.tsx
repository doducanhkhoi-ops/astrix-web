'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ASTRIX_CHARMS, AstrixCharm, MAX_CHARMS_LIMIT, formatVND } from '@/data/catalog';
import { useStore } from '@/context/store-context';
import { getCharmMeaning, getCharmName } from '@/lib/i18n';

export default function CharmsPage() {
  const { addToCart, showToast, lang } = useStore();
  const en = lang === 'en';
  const [typeFilter, setTypeFilter] = useState<'all' | AstrixCharm['stoneType']>('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const filtered = useMemo(() => {
    if (typeFilter === 'all') return ASTRIX_CHARMS;
    return ASTRIX_CHARMS.filter((c) => c.stoneType === typeFilter);
  }, [typeFilter]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= MAX_CHARMS_LIMIT) {
        showToast(`Mỗi vòng phối tối đa ${MAX_CHARMS_LIMIT} charm`);
        return prev;
      }
      return [...prev, id];
    });
  };

  const stoneTypeLabel: Record<AstrixCharm['stoneType'], string> = en
    ? {
        stone: 'Semi-precious Stone',
        pearl: 'Pearl & Mother of Pearl',
        silver: '925 Silver'
      }
    : {
        stone: 'Đá bán quý',
        pearl: 'Ngọc trai & Xà cừ',
        silver: 'Bạc 925'
      };

  return (
    <div className="astrix-container py-10 space-y-8">
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
        <Link href="/" className="hover:text-[var(--text-primary)] hover:underline">{en ? 'Home' : 'Trang chủ'}</Link>
        <span>/</span>
        <Link href="/shop" className="hover:text-[var(--text-primary)] hover:underline">{en ? 'Shop' : 'Sản phẩm'}</Link>
        <span>/</span>
        <span className="text-[var(--text-primary)] font-semibold">{en ? 'Stones & Charms' : 'Đá & Charm'}</span>
      </nav>

      <div className="border-b border-[var(--border-soft)] pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <p className="eyebrow">{en ? 'Natural Materials' : 'Chất liệu tự nhiên'}</p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold">
            {en ? 'Natural Stones, Pearls & Charms' : 'Đá Tự Nhiên, Ngọc Trai & Charm'}
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
            {en
              ? `Pick up to ${MAX_CHARMS_LIMIT} pearls, natural stones, and charms to customize your bracelet or necklace in 3D Studio.`
              : `Chọn tối đa ${MAX_CHARMS_LIMIT} viên ngọc trai, đá tự nhiên và charm để phối trên vòng tay hoặc vòng cổ tại Studio 3D.`}
          </p>
        </div>
        <Link href="/studio" className="btn-outline shrink-0">
          {en ? 'Open 3D Studio →' : 'Mở Studio 3D →'}
        </Link>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3 py-3 px-4 bg-[var(--bg-card)] border border-[var(--border-soft)]">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {[
            { key: 'all', label: `${en ? 'All' : 'Tất cả'} (${ASTRIX_CHARMS.length})` },
            { key: 'stone', label: en ? 'Semi-precious Stone' : 'Đá bán quý' },
            { key: 'pearl', label: en ? 'Pearl & Mother of Pearl' : 'Ngọc trai & Xà cừ' },
            { key: 'silver', label: en ? '925 Silver' : 'Bạc 925' }
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setTypeFilter(tab.key as 'all' | AstrixCharm['stoneType'])}
              className={`px-3.5 py-1.5 border text-xs font-semibold transition-colors ${
                typeFilter === tab.key
                  ? 'bg-[var(--accent-warm)] text-[var(--on-accent)] border-[var(--accent-warm)]'
                  : 'bg-[var(--bg-page)] text-[var(--text-primary)] border-[var(--border-soft)] hover:border-[var(--accent-warm)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <span className="text-xs text-[var(--text-secondary)]">
          {en ? `Selected ${selectedIds.length}/${MAX_CHARMS_LIMIT} charms` : `Đã chọn ${selectedIds.length}/${MAX_CHARMS_LIMIT} charm`}
        </span>
      </div>

      {/* 3-Column Gemstone Grid: 1 "Chọn phối" + 1 "Mua lẻ" */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 morph-enter">
        {filtered.map((charm) => {
          const isSelected = selectedIds.includes(charm.id);
          return (
            <article
              key={charm.id}
              id={`charm-${charm.id}`}
              className={`scroll-mt-28 bg-[var(--bg-card)] border transition-all flex flex-col justify-between ${
                isSelected ? 'border-[var(--accent-warm)] ring-1 ring-[var(--accent-warm)]' : 'border-[var(--border-soft)]'
              }`}
            >
              <div>
                <div className="aspect-square border-b border-[var(--border-soft)] relative overflow-hidden bg-[var(--bg-elevated)]">
                  <span className="absolute top-3 left-3 z-10 px-2.5 py-1 bg-[var(--bg-card)]/95 border border-[var(--border-soft)] text-[10px] font-semibold uppercase tracking-wider">
                    {stoneTypeLabel[charm.stoneType]}
                  </span>
                  <img
                    src={charm.image}
                    alt={charm.name}
                    className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                  />
                </div>

                <div className="p-5 space-y-2">
                  <div className="flex items-baseline justify-between gap-2">
                    <h2 className="font-display text-2xl font-semibold text-[var(--text-primary)]">{getCharmName(charm, lang)}</h2>
                    <span className="font-display text-xl font-semibold text-[var(--text-primary)] tabular-nums">
                      {formatVND(charm.price)}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{getCharmMeaning(charm, lang)}</p>
                  {!en && (
                    <p className="text-[11px] text-[var(--accent-muted)] pt-1 border-t border-[var(--border-soft)]">
                      <strong>Gợi ý:</strong> {charm.pairingTip}
                    </p>
                  )}
                </div>
              </div>

              <div className="px-5 pb-5 pt-2 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => toggleSelect(charm.id)}
                  className={`flex-1 ${isSelected ? 'btn-solid' : 'btn-outline'}`}
                >
                  {isSelected ? (en ? 'Selected' : 'Đã chọn phối') : en ? 'Select for Studio' : 'Chọn phối'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    addToCart(
                      {
                        cartKey: `charm-single|${charm.id}`,
                        id: charm.id,
                        sku: charm.id.toUpperCase(),
                        name: getCharmName(charm, lang),
                        price: charm.price,
                        image: charm.image,
                        material: 'Bạc 925',
                        size: 'Mua lẻ',
                        charmIds: [],
                        charmNames: [],
                        engraving: ''
                      },
                      true
                    )
                  }
                  className="btn-solid px-5"
                >
                  {en ? 'Buy' : 'Mua'}
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Sticky Bottom Selection Bar */}
      {selectedIds.length > 0 && (
        <div className="sticky bottom-20 sm:bottom-4 z-30 bg-[var(--accent-warm)] text-[var(--on-accent)] px-5 py-3.5 sm:mr-20 flex flex-wrap items-center justify-between gap-3 shadow-lg morph-enter">
          <div className="text-xs">
            <strong>{en ? `Selected ${selectedIds.length}/${MAX_CHARMS_LIMIT} charms:` : `Đã chọn ${selectedIds.length}/${MAX_CHARMS_LIMIT} charm:`}</strong>{' '}
            {selectedIds
              .map((id) => {
                const found = ASTRIX_CHARMS.find((c) => c.id === id);
                return found ? getCharmName(found, lang) : '';
              })
              .filter(Boolean)
              .join(' - ')}
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="px-3 py-1.5 text-xs border border-[var(--on-accent)]/35 hover:bg-[var(--on-accent)]/10"
            >
              {en ? 'Clear' : 'Bỏ chọn'}
            </button>
            <Link
              href={`/studio?charms=${selectedIds.join(',')}`}
              className="px-4 py-1.5 text-xs font-semibold uppercase tracking-wider bg-[var(--on-accent)] text-[var(--accent-warm)]"
            >
              Phối trong Studio 3D →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

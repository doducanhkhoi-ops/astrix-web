'use client';

import React from 'react';
import {
  BEAD_DIAMETER_MM,
  CategoryId,
  calculateBeadBraceletMetrics,
  calculateRingSizeMetrics
} from '@/data/catalog';

interface SizeFitCardProps {
  category: CategoryId;
  selectedSize: string;
  beadCount?: number;
  isBeadedStone?: boolean;
  compact?: boolean;
}

export function SizeFitCard({
  category,
  selectedSize,
  beadCount = 0,
  isBeadedStone = false,
  compact = false
}: SizeFitCardProps) {
  if (category !== 'bracelets' && category !== 'rings') {
    return null;
  }

  if (category === 'rings') {
    const ring = calculateRingSizeMetrics(selectedSize);
    return (
      <div
        className={`bg-[var(--bg-elevated)] border border-[var(--border-soft)] rounded-[2px] ${
          compact ? 'p-3 space-y-2' : 'p-3.5 space-y-2.5'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--accent-warm)]">
            Thông số &amp; Gợi ý size nhẫn
          </span>
          <span className="px-2.5 py-0.5 bg-[var(--accent-warm)] text-[var(--on-accent)] text-[10px] font-bold tracking-wider uppercase">
            {ring.intlSize}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="bg-[var(--bg-card)] px-3 py-2 border border-[var(--border-soft)]">
            <div className="text-[11px] font-medium text-[var(--text-secondary)]">Đường kính &amp; Chu vi</div>
            <div className="text-sm font-bold text-[var(--text-primary)] tabular-nums">
              {ring.diameterMm} mm - {ring.circumferenceMm} mm
            </div>
          </div>
          <div className="bg-[var(--bg-card)] px-3 py-2 border border-[var(--border-soft)]">
            <div className="text-[11px] font-medium text-[var(--text-secondary)]">Gợi ý ngón đeo</div>
            <div className="text-xs font-bold text-[var(--text-primary)] leading-snug mt-0.5">
              {ring.fitLabel}
            </div>
          </div>
        </div>

        <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
          {ring.fingerTip}
        </p>
      </div>
    );
  }

  const metrics = calculateBeadBraceletMetrics(beadCount, selectedSize, BEAD_DIAMETER_MM);

  return (
    <div
      className={`bg-[var(--bg-elevated)] border border-[var(--border-soft)] rounded-[2px] ${
        compact ? 'p-3 space-y-2' : 'p-3.5 space-y-2.5'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--accent-warm)]">
          {isBeadedStone ? `Thông số vòng đá (${BEAD_DIAMETER_MM}mm)` : 'Thông số & Đề xuất cổ tay'}
        </span>
        <span className="px-2.5 py-0.5 bg-[var(--accent-warm)] text-[var(--on-accent)] text-[10px] font-bold tracking-wider uppercase">
          {metrics.sizeLabel}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="bg-[var(--bg-card)] px-3 py-2 border border-[var(--border-soft)]">
          <div className="text-[11px] font-medium text-[var(--text-secondary)]">
            {isBeadedStone ? 'Số hạt & Chu vi vòng' : 'Chu vi vòng thực tế'}
          </div>
          <div className="text-sm font-bold text-[var(--text-primary)] tabular-nums">
            {isBeadedStone
              ? `${metrics.beadCount} hạt - ${metrics.circumferenceCm} cm`
              : `${metrics.circumferenceCm} cm`}
          </div>
        </div>
        <div className="bg-[var(--bg-card)] px-3 py-2 border border-[var(--border-soft)]">
          <div className="text-[11px] font-medium text-[var(--text-secondary)]">Phù hợp cổ tay</div>
          <div className="text-sm font-bold text-[var(--text-primary)] tabular-nums">
            {metrics.wristMinCm} - {metrics.wristMaxCm} cm
          </div>
          <div className="text-[11px] text-[var(--text-secondary)] tabular-nums">
            ({metrics.wristMinIn} - {metrics.wristMaxIn} in)
          </div>
        </div>
      </div>

      <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
        {isBeadedStone
          ? metrics.autoExpanded
            ? `Vòng tự điều chỉnh kích thước theo ${metrics.beadCount} hạt để các viên đá ôm đều cổ tay.`
            : `Gợi ý xâu khoảng ${metrics.recommendedBeadCount} hạt đá ${BEAD_DIAMETER_MM}mm cho vòng ${selectedSize}.`
          : `Vừa vặn cho cổ tay ${metrics.wristMinCm} - ${metrics.wristMaxCm} cm (đã cộng ~1 cm độ thoải mái).`}
      </p>
    </div>
  );
}

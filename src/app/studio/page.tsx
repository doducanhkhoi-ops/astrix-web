'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ASTRIX_CHARMS,
  AstrixProduct,
  BEAD_DIAMETER_MM,
  MAX_CHARMS_LIMIT,
  MAX_ENGRAVE_CHARS,
  STONE_COLOR_FILTERS,
  STUDIO_BASE_OPTIONS,
  StoneColorGroup,
  calculateBeadBraceletMetrics,
  calculateConfiguredPrice,
  formatVND
} from '@/data/catalog';
import { useStore } from '@/context/store-context';
import { getCharmName, getProductName, localizeCategory, localizeMaterial } from '@/lib/i18n';
import { StudioThreeCanvas } from '@/components/studio-three-canvas';
import { SizeFitCard } from '@/components/size-fit-card';

interface PlacedCharm {
  uid: string;
  charmId: string;
  angleDeg: number;
}

type StageBgTone = 'dark' | 'light';

const STAGE_BG_STYLES: Record<StageBgTone, { label: string; bg: string }> = {
  dark: { label: 'Nền tối', bg: '#141312' },
  light: { label: 'Nền sáng', bg: '#f1ebe0' }
};

const MATERIAL_SILVER = 'Bạc 925';
const MIN_ARC_DEG = -168;
const MAX_ARC_DEG = 168;
const BASE_STONE_CIRC_CM = 16.0;
const BASE_STONE_RADIUS_3D = 1.15;
const BEAD_SPHERE_RADIUS_3D = ((Math.PI * BASE_STONE_RADIUS_3D) / 20) * 0.88;

const PREFERRED_SYMMETRIC_SLOTS = [
  0, -22, 22, -44, 44, -66, 66, -88, 88, -110, 110, -132, 132, -154, 154
];

function createCharmUid(): string {
  return `ch-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function mapProductToStudioBaseId(rawId: string | null, bases: AstrixProduct[]): string | null {
  if (!rawId) return null;
  if (bases.some((b) => b.id === rawId)) return rawId;
  if (rawId.startsWith('day-chuyen-') || rawId.startsWith('vong-co-')) return 'vong-co-base';
  if (rawId === 'vong-da-pastel' || rawId.includes('da')) return 'vong-tay-da-base';
  if (rawId.startsWith('lac-') || rawId.startsWith('vong-')) return 'vong-tay-bac-base';
  return null;
}

function findFreeAngleDeg(existingAngles: number[]): number {
  if (existingAngles.length === 0) return 0;

  for (const slot of PREFERRED_SYMMETRIC_SLOTS) {
    if (existingAngles.every((a) => Math.abs(a - slot) >= 18)) {
      return slot;
    }
  }

  let bestAngle = 0;
  let bestMinDist = -1;
  for (let deg = MIN_ARC_DEG + 4; deg <= MAX_ARC_DEG - 4; deg += 2) {
    const minDist = existingAngles.reduce(
      (acc, a) => Math.min(acc, Math.abs(a - deg)),
      Infinity
    );
    if (minDist > bestMinDist) {
      bestMinDist = minDist;
      bestAngle = deg;
    }
  }
  return bestAngle;
}

function getMinElementGapDeg(
  totalCount: number,
  selectedSize: string,
  isBeadedStone: boolean
): number {
  if (isBeadedStone) {
    const metrics = calculateBeadBraceletMetrics(totalCount, selectedSize, BEAD_DIAMETER_MM);
    const ringRadius = BASE_STONE_RADIUS_3D * (metrics.circumferenceCm / BASE_STONE_CIRC_CM);
    const ratio = Math.min(0.95, BEAD_SPHERE_RADIUS_3D / Math.max(0.5, ringRadius));
    const angularDiameterDeg = (2 * Math.asin(ratio) * 180) / Math.PI;
    return Math.ceil(angularDiameterDeg + 1.2);
  }
  return 20;
}

/**
 * Khi thả viên đá/charm trùng lên phần tử khác, tự động đẩy bung cả hai ra theo 2 hướng ngược nhau
 */
function repelOverlappingAngles(
  angles: number[],
  movedIdx: number,
  minGapDeg: number
): number[] {
  const next = [...angles];
  const n = next.length;
  if (n <= 1) return next;

  const movedDeg = Math.round(Math.max(MIN_ARC_DEG, Math.min(MAX_ARC_DEG, next[movedIdx])));
  next[movedIdx] = movedDeg;

  // Chạy 6 vòng lặp thư giãn lực đẩy để tách sạch mọi cặp bị chạm nhau
  for (let pass = 0; pass < 6; pass++) {
    let changed = false;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const diff = next[j] - next[i];
        const absDiff = Math.abs(diff);
        if (absDiff < minGapDeg) {
          changed = true;
          const push = Math.ceil((minGapDeg - absDiff) / 2) + 1;
          const dir = diff >= 0 ? 1 : -1;
          next[i] = Math.round(Math.max(MIN_ARC_DEG, Math.min(MAX_ARC_DEG, next[i] - dir * push)));
          next[j] = Math.round(Math.max(MIN_ARC_DEG, Math.min(MAX_ARC_DEG, next[j] + dir * push)));
        }
      }
    }
    if (!changed) break;
  }

  return next;
}

function resolveNonOverlappingAngle(
  targetDeg: number,
  otherAngles: number[],
  minGapDeg: number
): number {
  const clamped = Math.round(Math.max(MIN_ARC_DEG, Math.min(MAX_ARC_DEG, targetDeg)));
  const hasConflict = (deg: number) => otherAngles.some((a) => Math.abs(a - deg) < minGapDeg);
  if (!hasConflict(clamped)) return clamped;

  let bestDeg = clamped;
  let bestDist = Infinity;
  for (let delta = 2; delta <= MAX_ARC_DEG - MIN_ARC_DEG; delta += 2) {
    const right = clamped + delta;
    if (right <= MAX_ARC_DEG && !hasConflict(right)) {
      bestDeg = right;
      bestDist = delta;
      break;
    }
    const left = clamped - delta;
    if (left >= MIN_ARC_DEG && !hasConflict(left)) {
      bestDeg = left;
      bestDist = delta;
      break;
    }
  }
  if (bestDist < Infinity) return bestDeg;

  // Nếu không còn khe trống, tìm góc có khoảng cách tối thiểu lớn nhất
  let fallbackDeg = clamped;
  let maxMinGap = -1;
  for (let deg = MIN_ARC_DEG; deg <= MAX_ARC_DEG; deg += 2) {
    const minD = otherAngles.reduce((acc, a) => Math.min(acc, Math.abs(a - deg)), Infinity);
    if (minD > maxMinGap) {
      maxMinGap = minD;
      fallbackDeg = deg;
    }
  }
  return fallbackDeg;
}

function buildEvenAngles(count: number): number[] {
  if (count <= 0) return [];
  if (count === 1) return [0];
  const maxSpan = Math.min(324, Math.max(44, (count - 1) * 24));
  const start = -maxSpan / 2;
  const step = maxSpan / (count - 1);
  return Array.from({ length: count }, (_, i) => Math.round(start + i * step));
}

function StudioContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { addToCart, saveStudioBuild, showToast, lang } = useStore();
  const en = lang === 'en';

  const defaultBase = STUDIO_BASE_OPTIONS[0];
  const [studioBases, setStudioBases] = useState<AstrixProduct[]>(STUDIO_BASE_OPTIONS);
  const [baseId, setBaseId] = useState(defaultBase.id);
  const [size, setSize] = useState(defaultBase.defaultSize);
  const [placedCharms, setPlacedCharms] = useState<PlacedCharm[]>([]);
  const [colorFilter, setColorFilter] = useState<StoneColorGroup>('all');
  const [engraving, setEngraving] = useState('');
  const [tagAngleDeg, setTagAngleDeg] = useState(118);

  const [stageBgTone, setStageBgTone] = useState<StageBgTone>('dark');
  const [camPreset, setCamPreset] = useState<'front' | 'angle45' | 'closeup'>('front');
  const [autoRotate, setAutoRotate] = useState(false);
  const [interactionMode, setInteractionMode] = useState<'rotate' | 'pan'>('rotate');
  const [zoomDeltaSignal, setZoomDeltaSignal] = useState({ step: 0, seq: 0 });
  const [resetSignal, setResetSignal] = useState(0);

  useEffect(() => {
    fetch('/api/products', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => {
        if (!d?.ok || !Array.isArray(d.products)) return;
        const custom3dProducts = (d.products as AstrixProduct[]).filter(
          (p) => Boolean(p.model3dUrl) && !STUDIO_BASE_OPTIONS.some((b) => b.id === p.id)
        );
        setStudioBases([...STUDIO_BASE_OPTIONS, ...custom3dProducts]);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const qBase = searchParams.get('base') || searchParams.get('id');
    const qSize = searchParams.get('size');
    const qCharms = searchParams.get('charms');
    const qEngrave = searchParams.get('engraving');

    const mappedId = mapProductToStudioBaseId(qBase, studioBases);
    const matchedBase = studioBases.find((b) => b.id === mappedId);
    if (matchedBase) {
      setBaseId(matchedBase.id);
      const normalizedQSize = qSize?.match(/^\d+(?:\.\d+)?cm/)?.[0] || qSize;
      setSize(
        normalizedQSize && matchedBase.sizes.includes(normalizedQSize)
          ? normalizedQSize
          : matchedBase.defaultSize
      );
    }

    if (qCharms) {
      const parsed = qCharms
        .split(',')
        .map((s) => s.trim())
        .filter((cid) => ASTRIX_CHARMS.some((c) => c.id === cid))
        .slice(0, MAX_CHARMS_LIMIT);

      const angles = buildEvenAngles(parsed.length);
      setPlacedCharms(
        parsed.map((charmId, idx) => ({
          uid: createCharmUid(),
          charmId,
          angleDeg: angles[idx] ?? 0
        }))
      );
    }

    if (qEngrave) {
      setEngraving(qEngrave.slice(0, MAX_ENGRAVE_CHARS));
    }
  }, [searchParams, studioBases]);

  const currentBase = studioBases.find((b) => b.id === baseId) || defaultBase;
  const isBeadedStoneBracelet = currentBase.id === 'vong-tay-da-base';

  const charmIds = useMemo(() => placedCharms.map((c) => c.charmId), [placedCharms]);
  const charmAnglesDeg = useMemo(() => placedCharms.map((c) => c.angleDeg), [placedCharms]);

  const charmCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const item of placedCharms) {
      map[item.charmId] = (map[item.charmId] ?? 0) + 1;
    }
    return map;
  }, [placedCharms]);

  const filteredCharms = useMemo(() => {
    if (!isBeadedStoneBracelet) {
      // Vòng cổ & Vòng tay bạc gắn Charm bạc, Mặt trăng xà cừ và 4 Charm Birthstone
      return ASTRIX_CHARMS.filter(
        (c) => c.stoneType === 'silver' || c.id === 'charm-trang-xa-cu' || Boolean(c.isBirthstonePendant)
      );
    }
    if (colorFilter === 'all') return ASTRIX_CHARMS;
    return ASTRIX_CHARMS.filter((c) => c.colorGroup === colorFilter);
  }, [colorFilter, isBeadedStoneBracelet]);

  const beadMetrics = useMemo(
    () => calculateBeadBraceletMetrics(placedCharms.length, size, BEAD_DIAMETER_MM),
    [placedCharms.length, size]
  );

  const pricing = useMemo(
    () =>
      calculateConfiguredPrice({
        product: currentBase,
        material: MATERIAL_SILVER,
        size,
        charmIds
      }),
    [currentBase, size, charmIds]
  );

  const selectBase = (newId: string) => {
    const next = studioBases.find((b) => b.id === newId);
    if (!next) return;
    setBaseId(next.id);
    setSize(next.defaultSize);
    if (next.id === 'vong-tay-da-base') {
      if (colorFilter === 'silver') setColorFilter('all');
    } else {
      setPlacedCharms((prev) =>
        prev.filter((item) => {
          const ch = ASTRIX_CHARMS.find((c) => c.id === item.charmId);
          return ch && (ch.stoneType === 'silver' || ch.id === 'charm-trang-xa-cu' || Boolean(ch.isBirthstonePendant));
        })
      );
    }
  };

  const addCharm = (charmId: string) => {
    setPlacedCharms((prev) => {
      if (prev.length >= MAX_CHARMS_LIMIT) {
        showToast(`Mỗi vòng gắn tối đa ${MAX_CHARMS_LIMIT} viên đá và charm`);
        return prev;
      }
      const nextCount = prev.length + 1;
      const minGap = getMinElementGapDeg(nextCount, size, isBeadedStoneBracelet);
      const otherAngles = [
        ...prev.map((c) => c.angleDeg),
        ...(engraving.trim() ? [tagAngleDeg] : [])
      ];

      // Tìm slot trống giữ khoảng cách tối thiểu; nếu không đủ khe trống thì tự giãn đều cả vòng để tuyệt đối không chồng nhau
      let chosenAngle: number | null = null;
      for (const slot of PREFERRED_SYMMETRIC_SLOTS) {
        if (otherAngles.every((a) => Math.abs(a - slot) >= minGap)) {
          chosenAngle = slot;
          break;
        }
      }
      if (chosenAngle === null) {
        let bestMin = -1;
        let bestDeg = 0;
        for (let deg = MIN_ARC_DEG + 2; deg <= MAX_ARC_DEG - 2; deg += 2) {
          const minD = otherAngles.reduce((acc, a) => Math.min(acc, Math.abs(a - deg)), Infinity);
          if (minD > bestMin) {
            bestMin = minD;
            bestDeg = deg;
          }
        }
        if (bestMin >= minGap) {
          chosenAngle = bestDeg;
        }
      }

      if (chosenAngle !== null) {
        return [...prev, { uid: createCharmUid(), charmId, angleDeg: chosenAngle }];
      }

      const evenAngles = buildEvenAngles(nextCount);
      return [
        ...prev.map((item, idx) => ({ ...item, angleDeg: evenAngles[idx] ?? item.angleDeg })),
        { uid: createCharmUid(), charmId, angleDeg: evenAngles[nextCount - 1] ?? 0 }
      ];
    });
  };

  const fillFullBraceletWithStone = (charmId: string) => {
    if (
      placedCharms.length > 0 &&
      !window.confirm('Xâu kín vòng sẽ thay thế các hạt đá và charm đã chọn. Tiếp tục?')
    ) {
      return;
    }
    const targetCount = Math.min(MAX_CHARMS_LIMIT, beadMetrics.recommendedBeadCount);
    const angles = buildEvenAngles(targetCount);
    setPlacedCharms(
      Array.from({ length: targetCount }, (_, idx) => ({
        uid: createCharmUid(),
        charmId,
        angleDeg: angles[idx] ?? 0
      }))
    );
  };

  const removeOneCharmById = (charmId: string) => {
    setPlacedCharms((prev) => {
      const idx = prev.map((c) => c.charmId).lastIndexOf(charmId);
      if (idx === -1) return prev;
      return [...prev.slice(0, idx), ...prev.slice(idx + 1)];
    });
  };

  const removeCharmByUid = (uid: string) => {
    setPlacedCharms((prev) => prev.filter((item) => item.uid !== uid));
  };

  const updateCharmAngleByUid = (uid: string, deg: number) => {
    setPlacedCharms((prev) => {
      const targetIdx = prev.findIndex((item) => item.uid === uid);
      if (targetIdx === -1) return prev;
      const minGap = getMinElementGapDeg(prev.length, size, isBeadedStoneBracelet);
      const rawAngles = prev.map((c, i) =>
        i === targetIdx ? Math.round(Math.max(MIN_ARC_DEG, Math.min(MAX_ARC_DEG, deg))) : c.angleDeg
      );
      const repelled = repelOverlappingAngles(rawAngles, targetIdx, minGap);
      return prev.map((item, i) => ({ ...item, angleDeg: repelled[i] ?? item.angleDeg }));
    });
  };

  const handleCanvasCharmDrag = useCallback((index: number, newDeg: number) => {
    const safeDeg = Math.round(Math.max(MIN_ARC_DEG, Math.min(MAX_ARC_DEG, newDeg)));
    setPlacedCharms((prev) => {
      if (!prev[index] || prev[index].angleDeg === safeDeg) return prev;
      const next = [...prev];
      next[index] = { ...next[index], angleDeg: safeDeg };
      return next;
    });
  }, []);

  const handleCanvasCharmDragEnd = useCallback(
    (index: number, finalDeg: number) => {
      setPlacedCharms((prev) => {
        if (!prev[index]) return prev;
        const minGap = getMinElementGapDeg(prev.length, size, isBeadedStoneBracelet);
        const rawAngles = prev.map((c, i) =>
          i === index ? Math.round(Math.max(MIN_ARC_DEG, Math.min(MAX_ARC_DEG, finalDeg))) : c.angleDeg
        );
        const repelled = repelOverlappingAngles(rawAngles, index, minGap);
        return prev.map((item, i) => ({ ...item, angleDeg: repelled[i] ?? item.angleDeg }));
      });
    },
    [isBeadedStoneBracelet, size]
  );

  const handleCanvasTagDrag = useCallback((newDeg: number) => {
    const safeDeg = Math.round(Math.max(MIN_ARC_DEG, Math.min(MAX_ARC_DEG, newDeg)));
    setTagAngleDeg(safeDeg);
  }, []);

  const handleCanvasTagDragEnd = useCallback(
    (finalDeg: number) => {
      const minGap = getMinElementGapDeg(placedCharms.length, size, isBeadedStoneBracelet);
      const otherAngles = placedCharms.map((c) => c.angleDeg);
      const safeDeg = resolveNonOverlappingAngle(finalDeg, otherAngles, minGap);
      setTagAngleDeg(safeDeg);
    },
    [placedCharms, size, isBeadedStoneBracelet]
  );

  const distributeCharmsEvenly = () => {
    setPlacedCharms((prev) => {
      if (prev.length <= 1) return prev.map((c) => ({ ...c, angleDeg: 0 }));
      const sorted = [...prev].sort((a, b) => a.angleDeg - b.angleDeg);
      const angles = buildEvenAngles(sorted.length);
      return sorted.map((item, idx) => ({ ...item, angleDeg: angles[idx] ?? 0 }));
    });
  };

  const effectiveSizeLabel = isBeadedStoneBracelet
    ? `${beadMetrics.circumferenceCm}cm (Cổ tay ${beadMetrics.wristMinCm}-${beadMetrics.wristMaxCm}cm)`
    : size;

  const buildCartPayload = () => ({
    cartKey: `studio|${currentBase.id}|${MATERIAL_SILVER}|${effectiveSizeLabel}|${charmIds.join(',')}|${engraving.trim()}`,
    id: currentBase.id,
    sku: currentBase.sku,
    name: currentBase.name,
    category: currentBase.category,
    price: pricing.total,
    image: currentBase.image,
    material: MATERIAL_SILVER,
    size: effectiveSizeLabel,
    charmIds: pricing.activeCharms.map((c) => c.id),
    charmNames: pricing.activeCharms.map((c) => c.name),
    engraving: engraving.trim()
  });

  return (
    <div className="astrix-container py-3 sm:py-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-soft)] pb-2.5">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h1 className="font-display text-xl sm:text-2xl font-bold text-[var(--text-primary)]">
            Studio Thiết Kế 3D
          </h1>
          <nav className="flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
            <Link href="/" className="hover:text-[var(--text-primary)] hover:underline">
              Trang chủ
            </Link>
            <span>/</span>
            <Link href="/shop" className="hover:text-[var(--text-primary)] hover:underline">
              Sản phẩm
            </Link>
            <span>/</span>
            <span className="text-[var(--text-primary)] font-semibold">Studio 3D</span>
          </nav>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:h-[calc(100vh-165px)] lg:min-h-[500px] lg:max-h-[720px]">
        <div className="lg:col-span-7 flex flex-col bg-[var(--bg-card)] border border-[var(--border-soft)] overflow-hidden lg:h-full">
          <div className="px-3.5 py-2 bg-[var(--bg-elevated)] border-b border-[var(--border-soft)] flex items-center justify-between gap-2 shrink-0">
            <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)] truncate">
              {currentBase.name} - {effectiveSizeLabel}
            </span>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setStageBgTone('light')}
                aria-label="Nền sáng"
                title="Nền sáng"
                className={`p-1.5 border transition-colors ${
                  stageBgTone === 'light'
                    ? 'bg-[var(--accent-warm)] text-[var(--on-accent)] border-[var(--accent-warm)]'
                    : 'bg-[var(--bg-card)] text-[var(--text-primary)] border-[var(--border-soft)] hover:border-[var(--accent-warm)]'
                }`}
              >
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => setStageBgTone('dark')}
                aria-label="Nền tối"
                title="Nền tối"
                className={`p-1.5 border transition-colors ${
                  stageBgTone === 'dark'
                    ? 'bg-[var(--accent-warm)] text-[var(--on-accent)] border-[var(--accent-warm)]'
                    : 'bg-[var(--bg-card)] text-[var(--text-primary)] border-[var(--border-soft)] hover:border-[var(--accent-warm)]'
                }`}
              >
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
                </svg>
              </button>
            </div>
          </div>

          <div
            className="relative flex-1 min-h-[320px] sm:min-h-[380px] lg:min-h-0 overflow-hidden transition-colors duration-300"
            style={{ backgroundColor: STAGE_BG_STYLES[stageBgTone].bg }}
          >
            <div className="pointer-events-none absolute top-3 left-3 z-10 px-2.5 py-1 bg-[#141312]/75 text-[#f7f3eb] text-[10px] sm:text-[11px] font-medium">
              {isBeadedStoneBracelet
                ? en
                  ? `${BEAD_DIAMETER_MM}mm Stone Bracelet - Circumference ${beadMetrics.circumferenceCm}cm (${beadMetrics.sizeLabel})`
                  : `Vòng tay đá ${BEAD_DIAMETER_MM}mm - Chu vi ${beadMetrics.circumferenceCm}cm (${beadMetrics.sizeLabel})`
                : placedCharms.length > 0 || engraving.trim()
                  ? en ? 'Drag charms or tag to reposition' : 'Kéo charm hoặc tag để đổi vị trí'
                  : en ? 'Pick charms on the right to start' : 'Chọn charm bên phải để bắt đầu'}
            </div>

            <div className="relative z-10 w-full h-full">
              <StudioThreeCanvas
                baseId={currentBase.id}
                model3dUrl={currentBase.model3dUrl}
                size={size}
                material={MATERIAL_SILVER}
                charmIds={charmIds}
                charmAnglesDeg={charmAnglesDeg}
                engraving={engraving}
                tagAngleDeg={tagAngleDeg}
                camPreset={camPreset}
                autoRotate={autoRotate}
                interactionMode={interactionMode}
                zoomDeltaSignal={zoomDeltaSignal}
                resetSignal={resetSignal}
                onCharmAngleChange={handleCanvasCharmDrag}
                onCharmDragEnd={handleCanvasCharmDragEnd}
                onTagAngleChange={handleCanvasTagDrag}
                onTagDragEnd={handleCanvasTagDragEnd}
              />
            </div>
          </div>

          <div className="px-3.5 sm:px-4 py-2.5 bg-[var(--bg-card)] border-t border-[var(--border-soft)] flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { key: 'front', label: en ? 'Front' : 'Chính diện' },
                { key: 'angle45', label: en ? '45° Angle' : 'Góc 45°' },
                { key: 'closeup', label: en ? 'Close-up' : 'Cận cảnh' }
              ].map((preset) => (
                <button
                  key={preset.key}
                  type="button"
                  onClick={() => setCamPreset(preset.key as 'front' | 'angle45' | 'closeup')}
                  className={`whitespace-nowrap px-2.5 py-1 border text-[11px] font-semibold ${
                    camPreset === preset.key
                      ? 'bg-[var(--accent-warm)] text-[var(--on-accent)] border-[var(--accent-warm)]'
                      : 'bg-[var(--bg-page)] border-[var(--border-soft)]'
                  }`}
                >
                  {preset.label}
                </button>
              ))}

              <button
                type="button"
                onClick={() => setZoomDeltaSignal((s) => ({ step: 1, seq: s.seq + 1 }))}
                className="px-2.5 py-1 border border-[var(--border-soft)] bg-[var(--bg-page)] text-xs font-semibold"
                title="Phóng to"
              >
                +
              </button>
              <button
                type="button"
                onClick={() => setZoomDeltaSignal((s) => ({ step: -1, seq: s.seq + 1 }))}
                className="px-2.5 py-1 border border-[var(--border-soft)] bg-[var(--bg-page)] text-xs font-semibold"
                title="Thu nhỏ"
              >
                −
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setInteractionMode((m) => (m === 'rotate' ? 'pan' : 'rotate'))}
                className={`whitespace-nowrap px-2.5 py-1 border text-[11px] font-semibold ${
                  interactionMode === 'pan'
                    ? 'bg-[var(--accent-warm)] text-[var(--on-accent)] border-[var(--accent-warm)]'
                    : 'bg-[var(--bg-page)] border-[var(--border-soft)]'
                }`}
              >
                {interactionMode === 'pan' ? (en ? 'Pan' : 'Di chuyển') : en ? 'Rotate 360°' : 'Xoay 360°'}
              </button>
              <button
                type="button"
                onClick={() => setAutoRotate((v) => !v)}
                className={`whitespace-nowrap px-2.5 py-1 border text-[11px] font-semibold ${
                  autoRotate
                    ? 'bg-[var(--accent-warm)] text-[var(--on-accent)] border-[var(--accent-warm)]'
                    : 'bg-[var(--bg-page)] border-[var(--border-soft)]'
                }`}
              >
                {autoRotate ? (en ? 'Pause' : 'Dừng xoay') : en ? 'Auto Rotate' : 'Xoay tự động'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setAutoRotate(false);
                  setInteractionMode('rotate');
                  setCamPreset('front');
                  setResetSignal((n) => n + 1);
                }}
                className="whitespace-nowrap px-2.5 py-1 border border-[var(--border-soft)] bg-[var(--bg-page)] text-[11px]"
              >
                {en ? 'Reset' : 'Đặt lại'}
              </button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 flex flex-col bg-[var(--bg-card)] border border-[var(--border-soft)] overflow-hidden lg:h-full">
          <div className="flex-1 overflow-y-auto p-3.5 sm:p-4 divide-y divide-[var(--border-soft)]">
            <div className="pb-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-base sm:text-lg font-bold text-[var(--text-primary)]">
                  {en ? '1. Choose Jewelry Base' : '1. Chọn dòng trang sức'}
                </h2>
                <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                  {localizeMaterial(lang, MATERIAL_SILVER)}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {studioBases.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => selectBase(b.id)}
                    className={`px-2.5 py-2 border text-left transition-colors ${
                      baseId === b.id
                        ? 'bg-[var(--accent-warm)] text-[var(--on-accent)] border-[var(--accent-warm)]'
                        : 'bg-[var(--bg-page)] border-[var(--border-soft)] hover:bg-[var(--bg-elevated)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-bold truncate">{getProductName(b, lang)}</span>
                      {b.model3dUrl && (
                        <span className="shrink-0 px-1 py-0.5 text-[9px] font-bold uppercase border border-current/30">
                          3D
                        </span>
                      )}
                    </div>
                    <div className="price-text text-[11px] opacity-90">{formatVND(b.price)}</div>
                  </button>
                ))}
              </div>

              <div className="space-y-1">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  {isBeadedStoneBracelet ? (en ? 'Target wrist size' : 'Size cổ tay mục tiêu') : en ? 'Size' : 'Kích cỡ'}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {currentBase.sizes.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSize(s)}
                      className={`px-2.5 py-1 text-[11px] border ${
                        size === s
                          ? 'bg-[var(--accent-warm)] text-[var(--on-accent)] border-[var(--accent-warm)] font-semibold'
                          : 'bg-[var(--bg-page)] border-[var(--border-soft)]'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              {(isBeadedStoneBracelet || currentBase.category === 'bracelets') && (
                <SizeFitCard
                  category={currentBase.category}
                  selectedSize={size}
                  beadCount={placedCharms.length}
                  isBeadedStone={isBeadedStoneBracelet}
                  compact
                />
              )}
            </div>

            <div className="py-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-base sm:text-lg font-bold text-[var(--text-primary)]">
                  {isBeadedStoneBracelet
                    ? en ? '2. Pick Stones & Charms' : '2. Chọn Đá đơn sắc & Charm'
                    : en ? '2. Pick 925 Silver Charms' : '2. Chọn Charm bạc 925'}
                </h2>
                <span className="text-xs font-semibold text-[var(--text-secondary)] tabular-nums">
                  {placedCharms.length}/{MAX_CHARMS_LIMIT}
                </span>
              </div>

              {isBeadedStoneBracelet && (
                <div className="flex flex-wrap gap-1">
                  {STONE_COLOR_FILTERS.map((f) => {
                    const active = colorFilter === f.key;
                    return (
                      <button
                        key={f.key}
                        type="button"
                        onClick={() => setColorFilter(f.key)}
                        className={`inline-flex items-center gap-1.5 px-2 py-1 text-[10px] font-semibold border transition-colors ${
                          active
                            ? 'bg-[var(--accent-warm)] text-[var(--on-accent)] border-[var(--accent-warm)]'
                            : 'bg-[var(--bg-page)] text-[var(--text-primary)] border-[var(--border-soft)] hover:border-[var(--accent-muted)]'
                        }`}
                      >
                        {f.swatchHex && (
                          <span
                            className="w-2.5 h-2.5 rounded-full border border-black/25 shrink-0"
                            style={{ backgroundColor: f.swatchHex }}
                          />
                        )}
                        <span>{f.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {filteredCharms.map((c) => {
                  const count = charmCounts[c.id] ?? 0;
                  return (
                    <div
                      key={c.id}
                      className={`flex items-center justify-between px-2 py-1.5 border text-xs transition-colors ${
                        count > 0
                          ? 'bg-[var(--bg-elevated)] border-[var(--accent-warm)] font-semibold'
                          : 'bg-[var(--bg-page)] border-[var(--border-soft)] hover:border-[var(--accent-muted)]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => addCharm(c.id)}
                        className="flex items-center gap-1.5 min-w-0 flex-1 text-left"
                      >
                        <span
                          className="w-4 h-4 rounded-full border border-[#7c7267] shrink-0 shadow-inner"
                          style={{ backgroundColor: c.colorHex }}
                        />
                        <span className="truncate text-[11px]">{getCharmName(c, lang)}</span>
                      </button>

                      <div className="flex items-center gap-1 shrink-0 ml-1">
                        {isBeadedStoneBracelet && c.stoneType === 'stone' && !c.isBirthstonePendant && (
                          <button
                            type="button"
                            onClick={() => fillFullBraceletWithStone(c.id)}
                            title={en ? `Fill ${beadMetrics.recommendedBeadCount} ${getCharmName(c, lang)} beads` : `Xâu đủ ${beadMetrics.recommendedBeadCount} hạt ${c.name}`}
                            className="px-1.5 py-0.5 text-[10px] font-bold uppercase border border-[var(--border-soft)] bg-[var(--bg-card)] hover:border-[var(--accent-warm)]"
                          >
                            {en ? 'Fill' : 'Xâu đủ'}
                          </button>
                        )}
                        {count > 0 && (
                          <>
                            <button
                              type="button"
                              onClick={() => removeOneCharmById(c.id)}
                              aria-label={`Giảm ${c.name}`}
                              className="w-5 h-5 flex items-center justify-center border border-[var(--border-soft)] bg-[var(--bg-card)] text-xs font-bold"
                            >
                              −
                            </button>
                            <span className="px-1 py-0.5 text-[11px] font-bold bg-[var(--accent-warm)] text-[var(--on-accent)] rounded-[2px]">
                              ×{count}
                            </span>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => addCharm(c.id)}
                          className="text-[11px] font-semibold text-[var(--text-secondary)] whitespace-nowrap"
                        >
                          +{formatVND(c.price)}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {placedCharms.length > 0 && (
                <div className="pt-2 space-y-2">
                  <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                    <span>{en ? `Selected (${placedCharms.length})` : `Đã chọn (${placedCharms.length})`}</span>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={distributeCharmsEvenly}
                        className="font-semibold text-[var(--accent-warm)] hover:underline"
                      >
                        {en ? 'Space evenly' : 'Chia đều'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setPlacedCharms([])}
                        className="underline hover:text-[var(--text-primary)]"
                      >
                        {en ? 'Clear all' : 'Xóa hết'}
                      </button>
                    </div>
                  </div>

                  {/* Chips đã chọn đặt gọn trong cột cấu hình phải, không cắt chiều cao khung 3D */}
                  <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto p-2 bg-[var(--bg-page)] border border-[var(--border-soft)]">
                    {placedCharms.map((placed, idx) => {
                      const ch = ASTRIX_CHARMS.find((c) => c.id === placed.charmId);
                      if (!ch) return null;
                      return (
                        <span
                          key={placed.uid}
                          className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-[var(--bg-card)] border border-[var(--border-soft)] text-[11px] text-[var(--text-primary)]"
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full border border-[#8f857a] shrink-0"
                            style={{ backgroundColor: ch.colorHex }}
                          />
                          <span>
                            #{idx + 1} {ch.name}
                          </span>
                          <button
                            type="button"
                            aria-label={`Xóa ${ch.name}`}
                            onClick={() => removeCharmByUid(placed.uid)}
                            className="ml-0.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-bold"
                          >
                            ×
                          </button>
                        </span>
                      );
                    })}
                  </div>

                  <div className="space-y-1.5">
                    {placedCharms.map((placed, idx) => {
                      const ch = ASTRIX_CHARMS.find((c) => c.id === placed.charmId);
                      if (!ch) return null;
                      return (
                        <div key={placed.uid} className="flex items-center gap-2 text-xs">
                          <span className="w-28 truncate font-medium text-[var(--text-primary)]">
                            #{idx + 1} {ch.name}
                          </span>
                          <input
                            type="range"
                            min={MIN_ARC_DEG}
                            max={MAX_ARC_DEG}
                            step={2}
                            value={placed.angleDeg}
                            onChange={(e) => updateCharmAngleByUid(placed.uid, Number(e.target.value))}
                            className="flex-1 accent-[var(--accent-warm)]"
                          />
                          <span className="w-9 text-right text-[10px] text-[var(--text-secondary)] tabular-nums">
                            {placed.angleDeg}°
                          </span>
                          <button
                            type="button"
                            aria-label={`Xóa ${ch.name}`}
                            onClick={() => removeCharmByUid(placed.uid)}
                            className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] px-1 font-bold"
                          >
                            ×
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="pt-3.5 space-y-1.5">
              <div className="flex justify-between items-center">
                <label
                  htmlFor="studio-engrave"
                  className="font-display text-base sm:text-lg font-bold text-[var(--text-primary)]"
                >
                  {en ? '3. Silver Tag Engraving (Free)' : '3. Khắc tên tag bạc (miễn phí)'}
                </label>
                <span className="text-xs text-[var(--text-secondary)] tabular-nums">
                  {engraving.length}/{MAX_ENGRAVE_CHARS}
                </span>
              </div>
              <input
                id="studio-engrave"
                type="text"
                maxLength={MAX_ENGRAVE_CHARS}
                value={engraving}
                onChange={(e) => setEngraving(e.target.value)}
                placeholder={en ? 'Enter engraving text (up to 8 chars)...' : 'Nhập nội dung khắc (tối đa 8 ký tự)...'}
                className="w-full px-3 py-1.5 text-xs bg-[var(--bg-page)] border border-[var(--border-soft)] focus:outline-none focus:border-[var(--accent-warm)]"
              />
              {engraving.trim() && (
                <label className="flex items-center gap-3 text-xs text-[var(--text-secondary)] pt-0.5">
                  <span className="shrink-0">{en ? 'Tag angle:' : 'Vị trí tag:'}</span>
                  <input
                    type="range"
                    min={MIN_ARC_DEG}
                    max={MAX_ARC_DEG}
                    step={2}
                    value={tagAngleDeg}
                    onChange={(e) => {
                      const minGap = getMinElementGapDeg(placedCharms.length, size, isBeadedStoneBracelet);
                      const safeDeg = resolveNonOverlappingAngle(
                        Number(e.target.value),
                        placedCharms.map((c) => c.angleDeg),
                        minGap
                      );
                      setTagAngleDeg(safeDeg);
                    }}
                    className="flex-1 accent-[var(--accent-warm)]"
                  />
                  <span className="w-9 text-right text-[11px] tabular-nums">{tagAngleDeg}°</span>
                </label>
              )}
            </div>
          </div>

          <div className="shrink-0 bg-[var(--bg-elevated)] border-t border-[var(--border-soft)] px-4 py-3 space-y-2">
            <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
              <span>
                {getProductName(currentBase, lang)} ({formatVND(pricing.basePrice)}) + {pricing.activeCharms.length} {en ? 'stones/charms' : 'đá/charm'} ({formatVND(pricing.charmsFee)})
              </span>
            </div>

            <div className="flex items-baseline justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                {en ? 'Total' : 'Tổng cộng'}
              </span>
              <span className="price-text text-2xl text-[var(--text-primary)]">
                {formatVND(pricing.total)}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => addToCart(buildCartPayload(), true)}
                className="btn-solid w-full py-2.5"
              >
                {en ? 'Add to Cart' : 'Thêm vào giỏ'}
              </button>
              <button
                type="button"
                onClick={() => {
                  addToCart(buildCartPayload(), false);
                  router.push('/checkout');
                }}
                className="btn-outline w-full py-2.5"
              >
                {en ? 'Buy Now' : 'Mua ngay'}
              </button>
            </div>

            <button
              type="button"
              onClick={() =>
                saveStudioBuild({
                  baseId: currentBase.id,
                  baseName: currentBase.name,
                  material: MATERIAL_SILVER,
                  size: effectiveSizeLabel,
                  charmIds: pricing.activeCharms.map((c) => c.id),
                  engraving: engraving.trim(),
                  totalPrice: pricing.total
                })
              }
              className="w-full text-center text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] underline"
            >
              {en ? 'Save build to Wishlist' : 'Lưu mẫu phối vào Yêu thích'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function StudioPage() {
  return (
    <Suspense fallback={<div className="astrix-container py-16 text-xs">Đang khởi động Studio 3D...</div>}>
      <StudioContent />
    </Suspense>
  );
}

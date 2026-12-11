'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useStore } from '@/context/store-context';
import { AstrixLogo } from '@/components/astrix-logo';

const ANNOUNCEMENTS_VI = [
  {
    tagRed: 'HOT - GIẢM ĐẾN 20%',
    text: 'Miễn phí giao hàng toàn quốc cho đơn từ 600.000đ - Xem bộ sưu tập',
    href: '/shop'
  },
  {
    tagRed: 'STUDIO 3D',
    text: 'Tự phối ngọc trai, đá tự nhiên và tùy chỉnh vị trí trực tiếp trên vòng',
    href: '/studio'
  },
  {
    tagRed: 'CAM KẾT',
    text: 'Trang sức bạc 925 thủ công - Chỉnh size miễn phí 7 ngày - Làm sáng bạc trọn đời',
    href: '/story#bao-hanh'
  }
];

const ANNOUNCEMENTS_EN = [
  {
    tagRed: 'HOT - UP TO 20% OFF',
    text: 'Free nationwide shipping on orders from 600,000đ - Explore the collection',
    href: '/shop'
  },
  {
    tagRed: '3D STUDIO',
    text: 'Pair freshwater pearls and natural stones directly on your bracelet',
    href: '/studio'
  },
  {
    tagRed: 'PROMISE',
    text: 'Handcrafted 925 sterling silver - 7-day free resizing - Lifetime silver polishing',
    href: '/story#bao-hanh'
  }
];

const NAV_ITEMS_VI = [
  { key: 'home', label: 'TRANG CHỦ', href: '/' },
  { key: 'shop', label: 'SẢN PHẨM', href: '/shop' },
  { key: 'necklaces', label: 'VÒNG CỔ', href: '/shop?cat=necklaces' },
  { key: 'bracelets', label: 'VÒNG TAY', href: '/shop?cat=bracelets' },
  { key: 'rings', label: 'NHẪN', href: '/shop?cat=rings' },
  { key: 'earrings', label: 'KHUYÊN TAI', href: '/shop?cat=earrings' },
  { key: 'charms', label: 'ĐÁ & CHARM', href: '/charms' },
  { key: 'sets', label: 'TRANG SỨC THEO BỘ', href: '/shop?cat=sets' },
  { key: 'studio', label: 'STUDIO 3D', href: '/studio' },
  { key: 'story', label: 'CÂU CHUYỆN', href: '/story' },
  { key: 'orders', label: 'ĐƠN HÀNG', href: '/orders' }
];

const NAV_ITEMS_EN = [
  { key: 'home', label: 'HOME', href: '/' },
  { key: 'shop', label: 'SHOP', href: '/shop' },
  { key: 'necklaces', label: 'NECKLACES', href: '/shop?cat=necklaces' },
  { key: 'bracelets', label: 'BRACELETS', href: '/shop?cat=bracelets' },
  { key: 'rings', label: 'RINGS', href: '/shop?cat=rings' },
  { key: 'earrings', label: 'EARRINGS', href: '/shop?cat=earrings' },
  { key: 'charms', label: 'STONES & CHARMS', href: '/charms' },
  { key: 'sets', label: 'JEWELRY SETS', href: '/shop?cat=sets' },
  { key: 'studio', label: '3D STUDIO', href: '/studio' },
  { key: 'story', label: 'OUR STORY', href: '/story' },
  { key: 'orders', label: 'ORDERS', href: '/orders' }
];

export function SiteHeader() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { cartCount, wishlist, savedBuilds, user, isAdmin, openOverlay, lang, setLang, theme, toggleTheme } = useStore();
  const ANNOUNCEMENTS = lang === 'en' ? ANNOUNCEMENTS_EN : ANNOUNCEMENTS_VI;
  const NAV_ITEMS = lang === 'en' ? NAV_ITEMS_EN : NAV_ITEMS_VI;

  const [mounted, setMounted] = useState(false);
  const [promoIndex, setPromoIndex] = useState(0);
  const [promoVisible, setPromoVisible] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [customPromoText, setCustomPromoText] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    fetch('/api/settings')
      .then((r) => r.json())
      .then((d) => {
        if (d?.ok && d.settings?.promoBanner) {
          setCustomPromoText(d.settings.promoBanner);
        }
      })
      .catch(() => {});
  }, []);

  const navListRef = useRef<HTMLDivElement | null>(null);
  const indicatorRef = useRef<HTMLSpanElement | null>(null);

  const activeCat = searchParams.get('cat');
  const activeKey = (() => {
    if (pathname === '/') return 'home';
    if (pathname.startsWith('/charms')) return 'charms';
    if (pathname.startsWith('/studio')) return 'studio';
    if (pathname.startsWith('/orders')) return 'orders';
    if (pathname.startsWith('/story')) return 'story';
    if (pathname.startsWith('/shop')) {
      if (activeCat && ['necklaces', 'bracelets', 'rings', 'earrings', 'sets'].includes(activeCat)) {
        return activeCat;
      }
      return 'shop';
    }
    if (pathname.startsWith('/product')) return 'shop';
    return '';
  })();

  useEffect(() => {
    if (!promoVisible) return;
    const t = setInterval(() => {
      setPromoIndex((prev) => (prev + 1) % ANNOUNCEMENTS.length);
    }, 5200);
    return () => clearInterval(t);
  }, [promoVisible]);

  useEffect(() => {
    const container = navListRef.current;
    const bar = indicatorRef.current;
    if (!container || !bar) return;

    const updateIndicator = () => {
      const activeEl = container.querySelector<HTMLElement>(`[data-nav-key="${activeKey}"]`);
      if (!activeEl) {
        bar.style.opacity = '0';
        return;
      }
      bar.style.opacity = '1';
      bar.style.width = `${activeEl.offsetWidth}px`;
      bar.style.transform = `translateX(${activeEl.offsetLeft}px)`;
    };

    updateIndicator();
    const raf = requestAnimationFrame(updateIndicator);
    const ro = new ResizeObserver(updateIndicator);
    ro.observe(container);
    const activeEl = container.querySelector<HTMLElement>(`[data-nav-key="${activeKey}"]`);
    if (activeEl) ro.observe(activeEl);
    window.addEventListener('resize', updateIndicator);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('resize', updateIndicator);
    };
  }, [activeKey, lang]);

  const currentPromo =
    promoIndex === 0 && customPromoText
      ? { ...ANNOUNCEMENTS[0], text: customPromoText }
      : ANNOUNCEMENTS[promoIndex];
  const wishlistTotal = wishlist.length + savedBuilds.length;

  return (
    <header className="sticky top-0 z-40 bg-[var(--bg-card)]/95 backdrop-blur-sm border-b border-[var(--border-soft)]">
      {promoVisible && (
        <div className="relative bg-[#1f1b18] border-b border-[#38302a] px-10 py-2.5 text-center">
          <Link
            href={currentPromo.href}
            className="inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-xs sm:text-[13px] font-semibold tracking-[0.04em] text-[#f7f3eb] hover:underline"
          >
            <span className="text-[#f27c7c] font-bold uppercase tracking-[0.08em]">
              {currentPromo.tagRed}
            </span>
            <span className="text-[#c9bba9]">·</span>
            <span>{currentPromo.text}</span>
          </Link>
          <button
            type="button"
            aria-label="Đóng thông báo"
            onClick={() => setPromoVisible(false)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#b8a593] hover:text-[#fffdf9] px-1.5"
          >
            ×
          </button>
        </div>
      )}

      {/* Tier 1: Brand & Utility Icons (3-col grid prevents logo overlapping hamburger on narrow mobile) */}
      <div className="astrix-container h-16 grid grid-cols-[1fr_auto_1fr] items-center gap-2 border-b border-[var(--border-soft)]">
        <div className="flex items-center gap-2 min-w-0 justify-self-start">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="lg:hidden p-1.5 text-[var(--text-primary)] border border-[var(--border-soft)] rounded-[2px] shrink-0"
            aria-label="Mở menu điều hướng"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
              <path d="M3 7h18M3 12h18M3 17h18" />
            </svg>
          </button>

          <button
            type="button"
            onClick={() => openOverlay('search')}
            className="hidden sm:inline-flex items-center gap-2 text-xs font-normal text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-soft)] bg-[var(--bg-page)] px-3 py-1.5 rounded-[2px] transition-colors truncate max-w-[230px]"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="shrink-0">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <span className="truncate">
              {lang === 'en' ? 'Search jewelry, stones, charms...' : 'Tìm trang sức, đá, charm...'}
            </span>
          </button>
        </div>

        <Link href="/" className="inline-flex items-center justify-self-center py-1" aria-label="ASTRIX Trang chủ">
          <AstrixLogo variant="dark" className="h-7 sm:h-10 w-auto" />
        </Link>

        <div className="flex items-center gap-1 sm:gap-2 justify-self-end">
          <button
            type="button"
            onClick={() => openOverlay('search')}
            className="sm:hidden p-1.5 text-[var(--text-primary)]"
            aria-label="Tìm kiếm"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
          </button>

          <button
            type="button"
            onClick={() => openOverlay('wishlist')}
            className="relative p-1.5 sm:p-2 text-[var(--text-primary)] hover:text-[var(--accent-muted)] transition-colors"
            aria-label="Yêu thích"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
              <path d="M12 20.5s-7-4.5-9-8.8C1.4 8.2 3.5 4.8 7 4.8c2 0 3.7 1.1 5 2.7 1.3-1.6 3-2.7 5-2.7 3.5 0 5.6 3.4 4 6.9-2 4.3-9 8.8-9 8.8Z" />
            </svg>
            {mounted && wishlistTotal > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[var(--accent-warm)] text-[var(--on-accent)] text-[10px] font-bold flex items-center justify-center">
                {wishlistTotal}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => openOverlay('account')}
            className="inline-flex items-center gap-1.5 px-1.5 sm:px-2.5 py-1.5 text-xs font-normal text-[var(--text-primary)] hover:text-[var(--accent-muted)] transition-colors"
            aria-label="Tài khoản"
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
              <circle cx="12" cy="8" r="4" />
              <path d="M4.5 20a7.5 7.5 0 0 1 15 0" />
            </svg>
            <span className="hidden md:inline w-[76px] text-left truncate">
              {mounted && (isAdmin ? 'Admin' : user ? user.name : lang === 'en' ? 'Sign in' : 'Đăng nhập')}
            </span>
          </button>

          <button
            type="button"
            onClick={() => openOverlay('cart')}
            className="relative inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 border border-[var(--border-soft)] bg-[var(--bg-page)] hover:border-[var(--accent-warm)] rounded-[2px] text-xs font-bold text-[var(--text-primary)] transition-colors"
            aria-label="Giỏ hàng"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
              <path d="M6 8h12l1 12H5L6 8Z" />
              <path d="M9 8V6a3 3 0 0 1 6 0v2" />
            </svg>
            <span className="hidden sm:inline min-w-[54px] text-center">{lang === 'en' ? 'Cart' : 'Giỏ hàng'}</span>
            <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--accent-warm)] text-[var(--on-accent)] text-[10px] font-bold flex items-center justify-center">
              {mounted ? cartCount : 0}
            </span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              mounted && theme === 'dark'
                ? lang === 'en' ? 'Switch to light theme' : 'Chuyển sang giao diện sáng'
                : lang === 'en' ? 'Switch to dark theme' : 'Chuyển sang giao diện tối'
            }
            title={
              mounted && theme === 'dark'
                ? lang === 'en' ? 'Light theme' : 'Giao diện sáng'
                : lang === 'en' ? 'Dark theme' : 'Giao diện tối'
            }
            className="p-1.5 border border-[var(--border-soft)] bg-[var(--bg-page)] text-[var(--text-primary)] hover:border-[var(--accent-warm)] rounded-[2px] transition-colors shrink-0"
          >
            {mounted && theme === 'dark' ? (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
              </svg>
            ) : (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
              </svg>
            )}
          </button>

          <div
            className="inline-flex items-center border border-[var(--border-soft)] bg-[var(--bg-page)] rounded-[2px] p-0.5 text-[10px] font-semibold tracking-wider shrink-0"
            role="group"
            aria-label={lang === 'en' ? 'Language' : 'Ngôn ngữ'}
          >
            <button
              type="button"
              onClick={() => setLang('vi')}
              className={`px-1.5 py-0.5 rounded-[1px] transition-colors ${
                lang === 'vi'
                  ? 'bg-[var(--text-primary)] text-[var(--on-accent)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              VI
            </button>
            <button
              type="button"
              onClick={() => setLang('en')}
              className={`px-1.5 py-0.5 rounded-[1px] transition-colors ${
                lang === 'en'
                  ? 'bg-[var(--text-primary)] text-[var(--on-accent)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              EN
            </button>
          </div>
        </div>
      </div>

      {/* Tier 2: Desktop Navigation */}
      <nav className="hidden lg:block astrix-container" aria-label="Điều hướng chính">
        <div ref={navListRef} className="relative flex items-center justify-center gap-6 h-10">
          {NAV_ITEMS.map((item) => {
            const isActive = activeKey === item.key;
            return (
              <Link
                key={item.key}
                href={item.href}
                data-nav-key={item.key}
                className={`text-[11px] tracking-[0.12em] transition-colors py-2 ${
                  isActive
                    ? 'font-bold text-[var(--text-primary)]'
                    : 'font-normal text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          <span
            ref={indicatorRef}
            className="pointer-events-none absolute bottom-0 left-0 h-[2px] bg-[var(--accent-warm)] transition-all duration-300"
            style={{ transitionTimingFunction: 'var(--ease-morph)', opacity: 0 }}
          />
        </div>
      </nav>

      {/* Mobile Drawer Nav */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-[var(--border-soft)] bg-[var(--bg-card)] px-5 py-4 space-y-2.5">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.key}
              href={item.href}
              onClick={() => setMobileMenuOpen(false)}
              className="block text-xs font-normal tracking-[0.12em] text-[var(--text-primary)] py-1.5"
            >
              {item.label}
            </Link>
          ))}
        </div>
      )}
    </header>
  );
}

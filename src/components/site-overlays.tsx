'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ASTRIX_CHARMS,
  ASTRIX_PRODUCTS,
  AstrixProduct,
  FREESHIP_THRESHOLD,
  formatVND,
  normalizeVi
} from '@/data/catalog';
import { useStore } from '@/context/store-context';
import { isSupabaseConfigured } from '@/lib/supabase';

export function SiteOverlays() {
  const router = useRouter();
  const {
    activeOverlay,
    highlightedCharmId,
    closeOverlays,
    cart,
    cartSubtotal,
    shippingFee,
    cartGrandTotal,
    freeshipRemaining,
    freeshipProgress,
    updateCartQty,
    removeFromCart,
    wishlist,
    savedBuilds,
    toggleWishlist,
    removeSavedBuild,
    user,
    signInWithGoogle,
    signInWithEmail,
    signOut,
    toastMessage,
    lang,
    isAdmin
  } = useStore();
  const en = lang === 'en';

  const [liveProducts, setLiveProducts] = useState<AstrixProduct[]>(ASTRIX_PRODUCTS);
  const [searchQuery, setSearchQuery] = useState('');
  const [googleName, setGoogleName] = useState('');
  const [googleEmail, setGoogleEmail] = useState('');
  const [emailName, setEmailName] = useState('');
  const [emailAddr, setEmailAddr] = useState('');
  const [emailPassword, setEmailPassword] = useState('');
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [showLocalGoogleForm, setShowLocalGoogleForm] = useState(false);

  useEffect(() => {
    if (activeOverlay !== 'search' && activeOverlay !== 'wishlist') return;
    fetch('/api/products', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => {
        if (d?.ok && Array.isArray(d.products) && d.products.length > 0) {
          setLiveProducts(d.products);
        }
      })
      .catch(() => {});
  }, [activeOverlay]);

  useEffect(() => {
    if (!activeOverlay) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeOverlays();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeOverlay, closeOverlays]);

  const searchResults = useMemo(() => {
    const q = normalizeVi(searchQuery);
    if (!q) {
      return { products: liveProducts, charms: ASTRIX_CHARMS };
    }
    return {
      products: liveProducts.filter((p) =>
        normalizeVi(`${p.name} ${p.sku} ${p.categoryLabel} ${p.material}`).includes(q)
      ),
      charms: ASTRIX_CHARMS.filter((c) => normalizeVi(`${c.name} ${c.meaning}`).includes(q))
    };
  }, [searchQuery, liveProducts]);

  const wishlistProducts = useMemo(
    () => liveProducts.filter((p) => wishlist.includes(p.id)),
    [wishlist, liveProducts]
  );

  return (
    <>
      {activeOverlay && (
        <div
          className="fixed inset-0 z-50 bg-[#171311]/55 backdrop-blur-[2px]"
          onClick={closeOverlays}
        />
      )}

      {/* 1. SEARCH DRAWER */}
      {activeOverlay === 'search' && (
        <aside className="fixed top-0 right-0 z-50 h-full w-full max-w-md bg-[var(--bg-page)] border-l border-[var(--border-soft)] flex flex-col morph-enter">
          <div className="px-6 py-4 border-b border-[var(--border-soft)] flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold">Tìm kiếm sản phẩm</h2>
            <button type="button" onClick={closeOverlays} className="text-lg px-2">×</button>
          </div>
          <div className="p-5 border-b border-[var(--border-soft)]">
            <input
              type="text"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && searchQuery.trim()) {
                  closeOverlays();
                  router.push(`/shop?q=${encodeURIComponent(searchQuery.trim())}`);
                }
              }}
              placeholder={en ? 'Search jewelry, stones, or charms...' : 'Tìm sản phẩm, loại đá hoặc charm...'}
              className="w-full px-3.5 py-2.5 text-xs bg-[var(--bg-elevated)] border border-[var(--border-soft)] focus:outline-none focus:border-[var(--accent-warm)]"
            />
          </div>
          <div className="flex-1 overflow-y-auto p-5 space-y-6">
            <div>
              <p className="eyebrow mb-3">{en ? 'Jewelry' : 'Trang sức'} ({searchResults.products.length})</p>
              <div className="space-y-2.5">
                {searchResults.products.map((p) => (
                  <Link
                    key={p.id}
                    href={`/product?id=${p.id}`}
                    onClick={closeOverlays}
                    className="flex items-center gap-3 p-2 border border-[var(--border-soft)] bg-[var(--bg-card)]/60 hover:bg-[var(--bg-card)] transition-colors"
                  >
                    <img src={p.image} alt={p.name} className="w-12 h-14 object-cover border border-[var(--border-soft)]" />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold truncate">{p.name}</div>
                      <div className="text-[11px] text-[var(--text-secondary)]">{p.sku} - {formatVND(p.price)}</div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            <div>
              <p className="eyebrow mb-3">{en ? 'Stones & Charms' : 'Đá & Charm'} ({searchResults.charms.length})</p>
              <div className="space-y-2">
                {searchResults.charms.map((c) => (
                  <Link
                    key={c.id}
                    href={`/charms#charm-${c.id}`}
                    onClick={closeOverlays}
                    className="flex items-center justify-between p-2.5 border border-[var(--border-soft)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-card)]"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="w-3.5 h-3.5 rounded-full border border-[var(--accent-warm)]" style={{ backgroundColor: c.colorHex }} />
                      <span className="text-xs font-semibold">{c.name}</span>
                    </div>
                    <span className="text-xs text-[var(--text-secondary)]">+{formatVND(c.price)}</span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </aside>
      )}

      {/* 2. WISHLIST DRAWER */}
      {activeOverlay === 'wishlist' && (
        <aside className="fixed top-0 right-0 z-50 h-full w-full max-w-md bg-[var(--bg-page)] border-l border-[var(--border-soft)] flex flex-col morph-enter">
          <div className="px-6 py-4 border-b border-[var(--border-soft)] flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold">Danh sách yêu thích</h2>
            <button type="button" onClick={closeOverlays} className="text-lg px-2">×</button>
          </div>
          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            {wishlistProducts.length === 0 && savedBuilds.length === 0 && (
              <p className="text-xs text-[var(--text-secondary)] text-center py-10">
                Chưa có thiết kế nào được lưu. Bấm biểu tượng tim trên sản phẩm bạn thích để lưu lại.
              </p>
            )}

            {wishlistProducts.map((p) => (
              <div key={p.id} className="flex items-center gap-3 p-3 border border-[var(--border-soft)] bg-[var(--bg-card)]/70">
                <img src={p.image} alt={p.name} className="w-14 h-16 object-cover border border-[var(--border-soft)]" />
                <div className="flex-1 min-w-0">
                  <Link href={`/product?id=${p.id}`} onClick={closeOverlays} className="text-xs font-semibold hover:underline block truncate">
                    {p.name}
                  </Link>
                  <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">{formatVND(p.price)}</div>
                </div>
                <button
                  type="button"
                  onClick={() => toggleWishlist(p.id)}
                  className="text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] underline"
                >
                  Xóa
                </button>
              </div>
            ))}

            {savedBuilds.length > 0 && (
              <div className="pt-2 border-t border-[var(--border-soft)] space-y-2.5">
                <p className="eyebrow">{en ? `Saved Studio Builds (${savedBuilds.length})` : `Mẫu phối Studio đã lưu (${savedBuilds.length})`}</p>
                {savedBuilds.map((b) => (
                  <div key={b.id} className="p-3 border border-[var(--border-soft)] bg-[var(--bg-elevated)] space-y-1.5">
                    <div className="flex justify-between text-xs font-semibold">
                      <span>{b.baseName} ({b.size})</span>
                      <span>{formatVND(b.totalPrice)}</span>
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)]">
                      {b.material} - {b.charmIds.length} charm {b.engraving ? `- ${en ? 'Engraving' : 'Khắc'} "${b.engraving}"` : ''}
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <Link
                        href={`/studio?base=${b.baseId}&size=${encodeURIComponent(b.size)}&charms=${b.charmIds.join(',')}${b.engraving ? `&engraving=${encodeURIComponent(b.engraving)}` : ''}`}
                        onClick={closeOverlays}
                        className="text-[11px] font-semibold text-[var(--accent-warm)] underline"
                      >
                        {en ? 'Reopen in Studio →' : 'Mở lại trên Studio →'}
                      </Link>
                      <button type="button" onClick={() => removeSavedBuild(b.id)} className="text-[11px] text-[var(--text-secondary)]">
                        {en ? 'Remove' : 'Xóa'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      )}

      {/* 3. CART DRAWER */}
      {activeOverlay === 'cart' && (
        <aside className="fixed top-0 right-0 z-50 h-full w-full max-w-md bg-[var(--bg-page)] border-l border-[var(--border-soft)] flex flex-col morph-enter">
          <div className="px-6 py-4 border-b border-[var(--border-soft)] flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold">{en ? 'Your Cart' : 'Giỏ hàng của bạn'}</h2>
            <button type="button" onClick={closeOverlays} className="text-lg px-2">×</button>
          </div>

          <div className="px-6 py-3 bg-[var(--bg-card)] border-b border-[var(--border-soft)]">
            <div className="flex justify-between text-[11px] mb-1.5">
              <span>
                {freeshipRemaining === 0
                  ? en ? 'Your order qualifies for free shipping' : 'Đơn hàng đã được miễn phí giao hàng'
                  : en
                    ? `Add ${formatVND(freeshipRemaining)} more for free shipping (from ${formatVND(FREESHIP_THRESHOLD)})`
                    : `Mua thêm ${formatVND(freeshipRemaining)} để được miễn phí giao hàng (từ ${formatVND(FREESHIP_THRESHOLD)})`}
              </span>
              <span className="font-semibold">{freeshipProgress}%</span>
            </div>
            <div className="w-full h-1.5 bg-[var(--bg-page)] border border-[var(--border-soft)] overflow-hidden">
              <div
                className="h-full bg-[var(--accent-warm)] transition-all duration-300"
                style={{ width: `${freeshipProgress}%` }}
              />
            </div>
            {freeshipRemaining > 0 && cart.length > 0 && (
              <Link
                href="/shop"
                onClick={closeOverlays}
                className="inline-block mt-1.5 text-[11px] font-semibold text-[var(--accent-warm)] hover:underline"
              >
                {en ? 'Add more jewelry or charms →' : 'Chọn thêm sản phẩm hoặc charm →'}
              </Link>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-3">
            {cart.length === 0 ? (
              <div className="text-center py-12 space-y-4">
                <p className="text-xs text-[var(--text-secondary)]">{en ? 'Your cart is empty.' : 'Giỏ hàng của bạn đang trống.'}</p>
                <div className="flex flex-col items-center gap-2">
                  <Link href="/shop" onClick={closeOverlays} className="btn-outline">
                    {en ? 'Explore Shop' : 'Xem sản phẩm'}
                  </Link>
                  <Link href="/orders" onClick={closeOverlays} className="text-xs font-semibold text-[var(--accent-warm)] underline">
                    {en ? 'Track your orders →' : 'Tra cứu đơn hàng đã đặt →'}
                  </Link>
                </div>
              </div>
            ) : (
              cart.map((item) => (
                <div key={item.cartKey} className="flex gap-3 p-3 border border-[var(--border-soft)] bg-[var(--bg-elevated)]">
                  <img src={item.image} alt={item.name} className="w-16 h-20 object-cover border border-[var(--border-soft)] shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between gap-2">
                      <span className="text-xs font-semibold truncate">{item.name}</span>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.cartKey)}
                        className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        aria-label="Xóa"
                      >
                        ×
                      </button>
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)] mt-0.5 space-y-0.5">
                      <div>{item.material} - {item.size}</div>
                      {item.charmNames.length > 0 && <div>Charm: {item.charmNames.join(', ')}</div>}
                      {item.engraving && <div>Khắc: &ldquo;{item.engraving}&rdquo;</div>}
                    </div>
                    <div className="mt-2 flex items-center justify-between">
                      <div className="inline-flex items-center border border-[var(--border-soft)] bg-[var(--bg-page)]">
                        <button type="button" onClick={() => updateCartQty(item.cartKey, -1)} className="px-2 py-0.5 text-xs">-</button>
                        <span className="px-2 text-xs font-semibold">{item.qty}</span>
                        <button type="button" onClick={() => updateCartQty(item.cartKey, 1)} className="px-2 py-0.5 text-xs">+</button>
                      </div>
                      <span className="text-xs font-semibold">{formatVND(item.price * item.qty)}</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {cart.length > 0 && (
            <div className="p-5 border-t border-[var(--border-soft)] bg-[var(--bg-card)] space-y-3">
              <div className="space-y-1 text-xs">
                <div className="flex justify-between text-[var(--text-secondary)]">
                  <span>{en ? 'Subtotal' : 'Tạm tính'}</span>
                  <span>{formatVND(cartSubtotal)}</span>
                </div>
                <div className="flex justify-between text-[var(--text-secondary)]">
                  <span>{en ? 'Shipping' : 'Phí giao hàng'}</span>
                  <span>{shippingFee === 0 ? (en ? 'Free' : 'Miễn phí') : formatVND(shippingFee)}</span>
                </div>
                <div className="flex justify-between text-sm font-semibold pt-1.5 border-t border-[var(--border-soft)]">
                  <span>{en ? 'Total' : 'Tổng thanh toán'}</span>
                  <span className="font-display text-lg">{formatVND(cartGrandTotal)}</span>
                </div>
              </div>
              <Link
                href="/checkout"
                onClick={closeOverlays}
                className="btn-solid w-full text-center"
              >
                {en ? 'Proceed to Checkout' : 'Tiến hành đặt hàng'}
              </Link>
              <Link
                href="/orders"
                onClick={closeOverlays}
                className="block text-center text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] underline"
              >
                {en ? 'Track placed orders →' : 'Theo dõi đơn hàng đã đặt →'}
              </Link>
            </div>
          )}
        </aside>
      )}

      {/* 4. ACCOUNT MODAL (GOOGLE OAUTH + EMAIL) */}
      {activeOverlay === 'account' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
          <div className="pointer-events-auto w-full max-w-md bg-[var(--bg-page)] border border-[var(--border-soft)] p-6 space-y-5 morph-enter">
            <div className="flex items-center justify-between border-b border-[var(--border-soft)] pb-3">
              <h2 className="font-display text-2xl font-semibold">
                {isAdmin || user ? (en ? 'ASTRIX Account' : 'Tài khoản ASTRIX') : en ? 'Sign in to ASTRIX' : 'Đăng nhập ASTRIX'}
              </h2>
              <button type="button" onClick={closeOverlays} className="text-lg px-2">×</button>
            </div>

            {isAdmin ? (
              <div className="space-y-4 text-xs">
                <div className="p-4 bg-[var(--bg-card)] border border-[var(--border-soft)] space-y-1">
                  <div className="font-semibold text-sm">Admin</div>
                  <div className="text-[11px] text-[var(--accent-warm)] uppercase tracking-wider pt-1">
                    {en ? 'Signed in as Admin' : 'Đang đăng nhập với quyền Admin'}
                  </div>
                </div>
                <button type="button" onClick={signOut} className="btn-outline w-full">
                  {en ? 'Sign out' : 'Đăng xuất'}
                </button>
              </div>
            ) : user ? (
              <div className="space-y-4 text-xs">
                <div className="p-4 bg-[var(--bg-card)] border border-[var(--border-soft)] space-y-1">
                  <div className="font-semibold text-sm">{user.name}</div>
                  <div className="text-[var(--text-secondary)]">{user.email}</div>
                  <div className="text-[11px] text-[var(--accent-warm)] uppercase tracking-wider pt-1">
                    {user.provider === 'google' ? (en ? 'Signed in with Google' : 'Đăng nhập qua Google') : en ? 'Email Account' : 'Tài khoản Email'}
                  </div>
                </div>
                <button type="button" onClick={signOut} className="btn-outline w-full">
                  {en ? 'Sign out' : 'Đăng xuất'}
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <button
                  type="button"
                  onClick={() => {
                    if (isSupabaseConfigured) {
                      signInWithGoogle();
                    } else {
                      setShowLocalGoogleForm((v) => !v);
                    }
                  }}
                  className="w-full flex items-center justify-center gap-2.5 py-2.5 px-4 border border-[var(--border-soft)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-card)] text-xs font-semibold transition-colors"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.7v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8Z"/>
                    <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24Z"/>
                    <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.3a12 12 0 0 0 0 10.8l4-3.1Z"/>
                    <path fill="#EA4335" d="M12 4.7c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-5 6.7-5Z"/>
                  </svg>
                  <span>{en ? 'Continue with Google' : 'Tiếp tục với Google'}</span>
                </button>

                {showLocalGoogleForm && !isSupabaseConfigured && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!googleEmail.trim()) return;
                      signInWithGoogle({ name: googleName.trim() || googleEmail.split('@')[0], email: googleEmail.trim() });
                    }}
                    className="p-3 bg-[var(--bg-card)] border border-[var(--border-soft)] space-y-2.5 text-xs"
                  >
                    <p className="text-[11px] text-[var(--text-secondary)]">
                      Nhập tên và email để lưu tài khoản cho các lần mua sau.
                    </p>
                    <input
                      type="text"
                      placeholder="Họ tên của bạn"
                      value={googleName}
                      onChange={(e) => setGoogleName(e.target.value)}
                      className="w-full px-3 py-2 bg-[var(--bg-page)] border border-[var(--border-soft)]"
                      required
                    />
                    <input
                      type="email"
                      placeholder="email@gmail.com"
                      value={googleEmail}
                      onChange={(e) => setGoogleEmail(e.target.value)}
                      className="w-full px-3 py-2 bg-[var(--bg-page)] border border-[var(--border-soft)]"
                      required
                    />
                    <button type="submit" className="btn-solid w-full">Xác nhận tiếp tục</button>
                  </form>
                )}

                <div className="relative text-center text-[11px] text-[var(--text-secondary)]">
                  <span className="bg-[var(--bg-page)] px-2 relative z-10">Hoặc đăng nhập bằng Email</span>
                  <div className="absolute inset-x-0 top-1/2 border-t border-[var(--border-soft)]" />
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!emailAddr.trim()) return;
                    void signInWithEmail(emailName, emailAddr, emailPassword, authMode);
                  }}
                  className="space-y-2.5 text-xs"
                >
                  <div className="grid grid-cols-2 border border-[var(--border-soft)] bg-[var(--bg-elevated)]">
                    <button
                      type="button"
                      onClick={() => setAuthMode('login')}
                      className={`py-2 text-[11px] font-semibold uppercase ${
                        authMode === 'login' ? 'bg-[var(--accent-warm)] text-[var(--on-accent)]' : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      Đăng nhập
                    </button>
                    <button
                      type="button"
                      onClick={() => setAuthMode('signup')}
                      className={`py-2 text-[11px] font-semibold uppercase ${
                        authMode === 'signup' ? 'bg-[var(--accent-warm)] text-[var(--on-accent)]' : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      Đăng ký mới
                    </button>
                  </div>
                  {authMode === 'signup' && (
                    <input
                      type="text"
                      placeholder="Tên hiển thị"
                      value={emailName}
                      onChange={(e) => setEmailName(e.target.value)}
                      className="w-full px-3 py-2 bg-[var(--bg-elevated)] border border-[var(--border-soft)]"
                      required
                    />
                  )}
                  <input
                    type="email"
                    placeholder="Email của bạn"
                    value={emailAddr}
                    onChange={(e) => setEmailAddr(e.target.value)}
                    className="w-full px-3 py-2 bg-[var(--bg-elevated)] border border-[var(--border-soft)]"
                    required
                  />
                  {isSupabaseConfigured && (
                    <input
                      type="password"
                      placeholder="Mật khẩu (tối thiểu 6 ký tự)"
                      value={emailPassword}
                      onChange={(e) => setEmailPassword(e.target.value)}
                      minLength={6}
                      className="w-full px-3 py-2 bg-[var(--bg-elevated)] border border-[var(--border-soft)]"
                      required
                    />
                  )}
                  <button type="submit" className="btn-outline w-full">
                    {authMode === 'signup' ? 'Tạo tài khoản Email' : 'Đăng nhập bằng Email'}
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 5. CHARM GUIDE MODAL */}
      {activeOverlay === 'charm-guide' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
          <div className="pointer-events-auto w-full max-w-2xl bg-[var(--bg-page)] border border-[var(--border-soft)] p-6 space-y-5 max-h-[88vh] overflow-y-auto morph-enter">
            <div className="flex items-center justify-between border-b border-[var(--border-soft)] pb-3">
              <div>
                <p className="eyebrow">Thông tin đá &amp; charm</p>
                <h2 className="font-display text-2xl font-semibold">Đá Tự Nhiên, Ngọc Trai &amp; Charm</h2>
              </div>
              <button type="button" onClick={closeOverlays} className="text-lg px-2">×</button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {ASTRIX_CHARMS.map((c) => {
                const isHl = highlightedCharmId === c.id;
                return (
                  <div
                    key={c.id}
                    className={`p-3.5 border transition-colors ${
                      isHl ? 'border-[var(--accent-warm)] bg-[var(--promo-pink)]/60' : 'border-[var(--border-soft)] bg-[var(--bg-card)]/70'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className="w-4 h-4 rounded-full border border-[var(--accent-warm)]" style={{ backgroundColor: c.colorHex }} />
                        <span className="text-xs font-semibold">{c.name}</span>
                      </div>
                      <span className="text-xs font-semibold text-[var(--accent-warm)]">+{formatVND(c.price)}</span>
                    </div>
                    <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">{c.meaning}</p>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-[var(--border-soft)]">
              <button type="button" onClick={closeOverlays} className="btn-outline">Đóng</button>
              <Link href="/studio" onClick={closeOverlays} className="btn-solid">
                Mở Studio 3D phối thử →
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* TOAST (top position prevents occluding Cart Drawer checkout button) */}
      {toastMessage && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[60] px-5 py-2.5 bg-[var(--text-primary)] text-[var(--bg-page)] text-xs font-semibold tracking-wide rounded-[2px] shadow-xl morph-enter pointer-events-none">
          {toastMessage}
        </div>
      )}
    </>
  );
}

'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  CategoryId,
  FREESHIP_THRESHOLD,
  SHIPPING_FEE,
  VoucherScope,
  calculateVoucherDiscount,
  formatVND
} from '@/data/catalog';
import { useStore } from '@/context/store-context';

interface AppliedVoucher {
  code: string;
  scope?: VoucherScope;
  targetCategory?: CategoryId;
  targetProductIds?: string[];
  type: 'percent' | 'fixed';
  value: number;
  minOrder: number;
  note?: string;
}

export default function CheckoutPage() {
  const router = useRouter();
  const { cart, cartSubtotal, user, hydrated, openOverlay, updateCartQty, removeFromCart, clearCart, showToast, lang } = useStore();
  const en = lang === 'en';

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [note, setNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'vietqr' | 'cod'>('vietqr');
  const [orderCode, setOrderCode] = useState('');
  const [voucherInput, setVoucherInput] = useState('');
  const [appliedVoucher, setAppliedVoucher] = useState<AppliedVoucher | null>(null);
  const [voucherError, setVoucherError] = useState('');
  const [applyingVoucher, setApplyingVoucher] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setOrderCode(`AST${Date.now().toString().slice(-6)}`);
  }, []);

  useEffect(() => {
    if (user?.name && !fullName) {
      setFullName(user.name);
    }
  }, [user, fullName]);

  const discountInfo = appliedVoucher
    ? calculateVoucherDiscount(appliedVoucher, cart, cartSubtotal)
    : { discount: 0, eligibleSubtotal: 0, matchedCount: 0 };
  const discount = discountInfo.discount;

  const afterDiscount = Math.max(0, cartSubtotal - discount);
  const effectiveShipping = afterDiscount >= FREESHIP_THRESHOLD ? 0 : SHIPPING_FEE;
  const finalTotal = afterDiscount + effectiveShipping;

  const handleApplyVoucher = async () => {
    const code = voucherInput.trim().toUpperCase();
    setVoucherError('');
    if (!code) {
      setAppliedVoucher(null);
      return;
    }
    setApplyingVoucher(true);
    try {
      const res = await fetch(`/api/vouchers?code=${encodeURIComponent(code)}`);
      const data = await res.json();
      if (!res.ok || !data?.ok || !data.voucher) {
        setVoucherError(data?.message || 'Mã giảm giá không tồn tại hoặc đã hết hạn.');
        return;
      }
      const v = data.voucher as AppliedVoucher;
      if (cartSubtotal < v.minOrder) {
        setVoucherError(`Mã ${v.code} áp dụng cho đơn từ ${formatVND(v.minOrder)}.`);
        return;
      }
      const check = calculateVoucherDiscount(v, cart, cartSubtotal);
      if (check.discount <= 0) {
        setVoucherError(`Mã ${v.code} không áp dụng cho sản phẩm hiện có trong giỏ hàng.`);
        return;
      }
      setAppliedVoucher(v);
      showToast(`Đã áp dụng mã ${v.code} (-${formatVND(check.discount)})`);
    } catch {
      setVoucherError('Không kiểm tra được mã giảm giá, vui lòng thử lại.');
    } finally {
      setApplyingVoucher(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) {
      showToast('Giỏ hàng đang trống');
      return;
    }
    if (!fullName.trim()) {
      showToast('Vui lòng nhập họ và tên người nhận');
      return;
    }
    const phoneDigits = phone.replace(/\D/g, '');
    if (phoneDigits.length < 9 || phoneDigits.length > 11) {
      showToast('Vui lòng nhập số điện thoại hợp lệ (9-11 số)');
      return;
    }
    if (!address.trim()) {
      showToast('Vui lòng nhập địa chỉ nhận hàng');
      return;
    }

    if (!user) {
      showToast('Vui lòng đăng nhập tài khoản trước khi đặt hàng và thanh toán.');
      openOverlay('account');
      return;
    }

    setSubmitting(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      try {
        const { getSupabaseClient } = await import('@/lib/supabase');
        const sb = getSupabaseClient();
        if (sb) {
          const { data: sessionData } = await sb.auth.getSession();
          if (sessionData?.session?.access_token) {
            headers.Authorization = `Bearer ${sessionData.session.access_token}`;
          }
        }
      } catch {
        // Guest checkout continues normally
      }

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          id: orderCode,
          customerName: fullName.trim(),
          phone: phone.trim(),
          email: user?.email || '',
          address: address.trim(),
          giftNote: note.trim(),
          paymentMethod: paymentMethod === 'vietqr' ? 'VietQR' : 'COD',
          voucherCode: appliedVoucher?.code || '',
          items: cart
        })
      });

      const data = await res.json();
      if (!res.ok || !data?.ok || !data.order) {
        showToast(data?.message || 'Không thể đặt hàng, vui lòng thử lại.');
        return;
      }

      const savedOrder = data.order;
      const orderSummary = {
        orderCode: savedOrder.id,
        fullName: savedOrder.customerName,
        phone: savedOrder.phone,
        address: savedOrder.address,
        note: savedOrder.giftNote || '',
        paymentMethod: savedOrder.paymentMethod === 'VietQR' ? 'vietqr' : 'cod',
        subtotal: savedOrder.subtotal,
        discount: savedOrder.discount ?? 0,
        voucherCode: savedOrder.voucherCode || '',
        shippingFee: savedOrder.shippingFee,
        total: savedOrder.total,
        items: savedOrder.items,
        createdAt: new Date(savedOrder.createdAt).toLocaleString('vi-VN'),
        statusStep: 0
      };

      try {
        sessionStorage.setItem('astrix_last_order', JSON.stringify(orderSummary));
        const existingRaw = localStorage.getItem('astrix_orders_v1');
        const parsed = existingRaw ? JSON.parse(existingRaw) : [];
        const existingList = Array.isArray(parsed) ? parsed : [];
        localStorage.setItem('astrix_orders_v1', JSON.stringify([orderSummary, ...existingList]));
      } catch {
        // Ignore storage errors
      }

      clearCart();
      router.push(`/order-done?code=${encodeURIComponent(savedOrder.id)}`);
    } catch {
      showToast('Lỗi kết nối máy chủ khi đặt hàng.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!hydrated) {
    return <div className="astrix-container py-16 text-xs text-[var(--text-secondary)]">{en ? 'Loading your cart...' : 'Đang tải thông tin giỏ hàng...'}</div>;
  }

  if (cart.length === 0) {
    return (
      <div className="astrix-container py-16 text-center space-y-5">
        <p className="eyebrow">{en ? 'ASTRIX Checkout' : 'Thanh toán ASTRIX'}</p>
        <h1 className="font-display text-4xl font-semibold">{en ? 'Your cart is empty' : 'Giỏ hàng của bạn đang trống'}</h1>
        <p className="text-xs text-[var(--text-secondary)]">
          {en ? 'Pick a 925 silver piece or design your own in 3D Studio before checking out.' : 'Hãy chọn sản phẩm bạc 925 hoặc tự phối trong Studio trước khi thanh toán.'}
        </p>
        <div className="flex justify-center gap-3">
          <Link href="/shop" className="btn-solid">{en ? 'Explore Shop' : 'Xem sản phẩm'}</Link>
          <Link href="/studio" className="btn-outline">{en ? 'Open 3D Studio' : 'Mở Studio 3D'}</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="astrix-container py-10 space-y-8">
      <div className="border-b border-[var(--border-soft)] pb-4">
        <p className="eyebrow">{en ? 'Complete Your Order' : 'Hoàn tất đơn hàng'}</p>
        <h1 className="font-display text-4xl font-semibold">{en ? 'Checkout & Delivery' : 'Thanh toán & Giao hàng'}</h1>
      </div>

      {!user && (
        <div className="p-4 bg-[var(--bg-elevated)] border border-[var(--accent-warm)] flex flex-wrap items-center justify-between gap-3 text-xs">
          <div>
            <strong className="text-[var(--text-primary)]">{en ? 'Sign in required to checkout' : 'Yêu cầu đăng nhập để thanh toán'}</strong>
            <p className="text-[var(--text-secondary)] mt-0.5">
              {en
                ? 'Please sign in with Google or Email to protect your order and track crafting updates.'
                : 'Vui lòng đăng nhập tài khoản Google hoặc Email để bảo vệ đơn hàng và theo dõi tiến độ chế tác.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => openOverlay('account')}
            className="btn-solid shrink-0"
          >
            {en ? 'Sign in now' : 'Đăng nhập ngay'}
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Shipping & Payment */}
        <div className="lg:col-span-7 space-y-6 bg-[var(--bg-card)]/55 border border-[var(--border-soft)] p-6">
          <div className="space-y-4">
            <h2 className="font-display text-2xl font-semibold">{en ? '1. Recipient Details' : '1. Thông tin người nhận'}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="space-y-1.5">
                <label htmlFor="co-name" className="font-semibold">{en ? 'Full Name *' : 'Họ và tên *'}</label>
                <input
                  id="co-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={en ? 'Alex Nguyen' : 'Nguyễn Minh Anh'}
                  className="w-full px-3 py-2.5 bg-[var(--bg-page)] border border-[var(--border-soft)]"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="co-phone" className="font-semibold">{en ? 'Phone Number (Zalo) *' : 'Số điện thoại (Zalo) *'}</label>
                <input
                  id="co-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/[^\d\s+]/g, ''))}
                  placeholder="0901 234 567"
                  className="w-full px-3 py-2.5 bg-[var(--bg-page)] border border-[var(--border-soft)]"
                />
              </div>
            </div>

            <div className="space-y-1.5 text-xs">
              <label htmlFor="co-address" className="font-semibold">{en ? 'Shipping Address *' : 'Địa chỉ nhận hàng *'}</label>
              <input
                id="co-address"
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder={en ? 'Street, Ward, District, City/Province' : 'Số nhà, tên đường, phường/xã, quận/huyện, tỉnh/thành phố'}
                className="w-full px-3 py-2.5 bg-[var(--bg-page)] border border-[var(--border-soft)]"
              />
            </div>

            <div className="space-y-1.5 text-xs">
              <label htmlFor="co-note" className="font-semibold">{en ? 'Gift Wrapping / Handwritten Card Note (optional)' : 'Ghi chú gói quà / Lời chúc viết tay (tùy chọn)'}</label>
              <textarea
                id="co-note"
                rows={4}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={en ? 'Your message for our handwritten gift card...' : 'Lời chúc bạn muốn Studio viết tay lên thiệp...'}
                className="w-full px-3 py-2 bg-[var(--bg-page)] border border-[var(--border-soft)] leading-relaxed"
              />
            </div>
          </div>

          <div className="space-y-4 pt-4 border-t border-[var(--border-soft)]">
            <h2 className="font-display text-2xl font-semibold">{en ? '2. Payment Method' : '2. Phương thức thanh toán'}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <button
                type="button"
                onClick={() => setPaymentMethod('vietqr')}
                className={`p-4 border text-left transition-colors ${
                  paymentMethod === 'vietqr'
                    ? 'bg-[var(--bg-elevated)] border-[var(--accent-warm)]'
                    : 'bg-[var(--bg-page)] border-[var(--border-soft)]'
                }`}
              >
                <div className="font-semibold">{en ? 'Bank Transfer (PayOS)' : 'Chuyển khoản ngân hàng'}</div>
                <div className="text-[11px] text-[var(--text-secondary)] mt-1">
                  {en
                    ? 'Instant bank transfer via PayOS gateway right after placing your order.'
                    : 'Quét mã VietQR ngân hàng hoặc ví điện tử ngay sau khi xác nhận đơn.'}
                </div>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('cod')}
                className={`p-4 border text-left transition-colors ${
                  paymentMethod === 'cod'
                    ? 'bg-[var(--bg-elevated)] border-[var(--accent-warm)]'
                    : 'bg-[var(--bg-page)] border-[var(--border-soft)]'
                }`}
              >
                <div className="font-semibold">{en ? 'Cash on Delivery (COD)' : 'Thanh toán khi nhận hàng (COD)'}</div>
                <div className="text-[11px] text-[var(--text-secondary)] mt-1">
                  {en
                    ? 'Pay upon delivery, with package inspection supported.'
                    : 'Thanh toán khi nhận hàng, hỗ trợ đồng kiểm trước khi nhận.'}
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* Right: Order Summary + Voucher */}
        <div className="lg:col-span-5 bg-[var(--bg-elevated)] border border-[var(--border-soft)] p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-[var(--border-soft)] pb-3">
            <h2 className="font-display text-2xl font-semibold">
              {en ? 'Your Order' : 'Đơn hàng của bạn'} {orderCode ? `(${orderCode})` : ''}
            </h2>
            <Link href="/shop" className="text-[11px] font-semibold text-[var(--accent-warm)] hover:underline">
              {en ? '+ Add items' : '+ Thêm sản phẩm'}
            </Link>
          </div>

          <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
            {cart.map((item) => (
              <div key={item.cartKey} className="flex gap-3 text-xs border-b border-[var(--border-soft)]/60 pb-3">
                <img src={item.image} alt={item.name} className="w-12 h-14 object-cover border border-[var(--border-soft)] shrink-0" />
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="font-semibold truncate">{item.name}</div>
                  <div className="text-[11px] text-[var(--text-secondary)]">{item.material} - {item.size}</div>
                  {item.charmNames.length > 0 && (
                    <div className="text-[11px] text-[var(--text-secondary)]">Charm: {item.charmNames.join(', ')}</div>
                  )}
                  {item.engraving && (
                    <div className="text-[11px] text-[var(--text-secondary)]">Khắc: &ldquo;{item.engraving}&rdquo;</div>
                  )}
                  <div className="flex items-center gap-1.5 pt-0.5">
                    <button
                      type="button"
                      onClick={() => updateCartQty(item.cartKey, -1)}
                      aria-label="Giảm số lượng"
                      className="w-5 h-5 border border-[var(--border-soft)] bg-[var(--bg-page)] font-bold leading-none"
                    >
                      −
                    </button>
                    <span className="w-5 text-center font-semibold tabular-nums">{item.qty}</span>
                    <button
                      type="button"
                      onClick={() => updateCartQty(item.cartKey, 1)}
                      aria-label="Tăng số lượng"
                      className="w-5 h-5 border border-[var(--border-soft)] bg-[var(--bg-page)] font-bold leading-none"
                    >
                      +
                    </button>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.cartKey)}
                      className="ml-2 text-[11px] text-[var(--text-secondary)] underline hover:text-[var(--text-primary)]"
                    >
                      {en ? 'Remove' : 'Xóa'}
                    </button>
                  </div>
                </div>
                <div className="price-text text-xs whitespace-nowrap">{formatVND(item.price * item.qty)}</div>
              </div>
            ))}
          </div>

          {/* Voucher Input */}
          <div className="space-y-1.5 pt-2 border-t border-[var(--border-soft)]">
            <label htmlFor="co-voucher" className="text-xs font-semibold">{en ? 'Promo Code (if any)' : 'Mã giảm giá (nếu có)'}</label>
            <div className="flex gap-2">
              <input
                id="co-voucher"
                type="text"
                value={voucherInput}
                onChange={(e) => {
                  setVoucherInput(e.target.value.toUpperCase());
                  if (voucherError) setVoucherError('');
                }}
                placeholder={en ? 'Enter promo code...' : 'Nhập mã giảm giá...'}
                className="flex-1 px-3 py-2 text-xs bg-[var(--bg-page)] border border-[var(--border-soft)] uppercase"
              />
              <button
                type="button"
                disabled={applyingVoucher}
                onClick={handleApplyVoucher}
                className="btn-outline px-4 py-2 text-xs"
              >
                {applyingVoucher ? (en ? 'Checking...' : 'Đang kiểm tra...') : en ? 'Apply' : 'Áp dụng'}
              </button>
            </div>
            {voucherError && (
              <div className="text-[11px] text-[var(--accent-crimson)] font-medium">{voucherError}</div>
            )}
            {appliedVoucher && (
              <div className="flex items-center justify-between text-[11px] text-[var(--accent-success)] font-semibold">
                <span>{en ? `Using ${appliedVoucher.code}` : `Đang dùng mã ${appliedVoucher.code}`} (-{formatVND(discount)})</span>
                <button type="button" onClick={() => { setAppliedVoucher(null); setVoucherInput(''); setVoucherError(''); }} className="underline">
                  {en ? 'Remove' : 'Bỏ mã'}
                </button>
              </div>
            )}
          </div>

          <div className="space-y-1.5 text-xs pt-2 border-t border-[var(--border-soft)]">
            <div className="flex justify-between text-[var(--text-secondary)]">
              <span>{en ? 'Subtotal' : 'Tạm tính'}</span>
              <span>{formatVND(cartSubtotal)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-[var(--accent-success)] font-semibold">
                <span>{en ? 'Discount' : 'Giảm giá'} ({appliedVoucher?.code})</span>
                <span>-{formatVND(discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[var(--text-secondary)]">
              <span>{en ? 'Shipping' : 'Phí giao hàng'}</span>
              <span>{effectiveShipping === 0 ? (en ? 'Free' : 'Miễn phí') : formatVND(effectiveShipping)}</span>
            </div>
            <div className="flex justify-between items-baseline pt-2 border-t border-[var(--border-soft)]">
              <span className="font-semibold uppercase tracking-wider">{en ? 'Total' : 'Tổng cộng'}</span>
              <span className="price-text text-2xl sm:text-3xl text-[var(--accent-warm)]">{formatVND(finalTotal)}</span>
            </div>
          </div>

          <button type="submit" disabled={submitting} className="btn-solid w-full">
            {submitting
              ? en ? 'Processing order...' : 'Đang xử lý đơn hàng...'
              : paymentMethod === 'vietqr'
                ? en ? 'Place Order & Pay via PayOS' : 'Đặt hàng & Thanh toán PayOS'
                : en ? 'Confirm COD Order' : 'Xác nhận đặt hàng COD'}
          </button>
          <p className="text-[11px] text-[var(--text-secondary)] text-center">
            {en ? 'Our studio will send finished photos via Zalo for your approval before shipping.' : 'Studio sẽ gửi ảnh thành phẩm qua Zalo để bạn duyệt trước khi giao.'}
          </p>
        </div>
      </form>
    </div>
  );
}

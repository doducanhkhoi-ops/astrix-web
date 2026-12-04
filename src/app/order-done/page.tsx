'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { formatVND } from '@/data/catalog';
import { CartItem, useStore } from '@/context/store-context';

interface SavedOrder {
  orderCode: string;
  fullName: string;
  phone: string;
  address: string;
  note: string;
  paymentMethod: 'vietqr' | 'escrow' | 'cod';
  total: number;
  items: CartItem[];
  createdAt: string;
}

interface PaymentInfo {
  mode: 'payos' | 'vietqr_static' | 'paid';
  paymentStatus: string;
  qrImageUrl?: string;
  checkoutUrl?: string;
  bankInfo?: { bankId: string; accountNo: string; accountName: string };
  transferContent?: string;
  amount?: number;
}

function OrderDoneContent() {
  const { lang } = useStore();
  const en = lang === 'en';
  const searchParams = useSearchParams();
  const code = searchParams.get('code') || searchParams.get('id') || 'AST2026';
  const [order, setOrder] = useState<SavedOrder | null>(null);
  const [paymentInfo, setPaymentInfo] = useState<PaymentInfo | null>(null);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem('astrix_last_order');
      if (raw) setOrder(JSON.parse(raw));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const isVietQR = order?.paymentMethod === 'vietqr' || order?.paymentMethod === 'escrow';
  const activeCode = order?.orderCode || code;

  useEffect(() => {
    if (!isVietQR || !activeCode || activeCode === 'AST2026') return;
    let active = true;

    fetch('/api/payments/create', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId: activeCode })
    })
      .then((r) => r.json())
      .then((d) => {
        if (active && d?.ok) setPaymentInfo(d as PaymentInfo);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [isVietQR, activeCode]);

  useEffect(() => {
    if (!isVietQR || !activeCode || !order?.phone || paymentInfo?.paymentStatus === 'paid') return;
    const timer = setInterval(async () => {
      try {
        const res = await fetch(
          `/api/orders?id=${encodeURIComponent(activeCode)}&phone=${encodeURIComponent(order.phone)}`,
          { cache: 'no-store' }
        );
        const data = await res.json();
        if (res.ok && data?.ok && data.order?.paymentStatus === 'paid') {
          setPaymentInfo((prev) => (prev ? { ...prev, paymentStatus: 'paid', mode: 'paid' } : prev));
        }
      } catch {
        // ignore polling error
      }
    }, 5000);
    return () => clearInterval(timer);
  }, [isVietQR, activeCode, order?.phone, paymentInfo?.paymentStatus]);

  return (
    <div className="astrix-container py-14 max-w-2xl space-y-6">
      <div className="p-8 bg-[var(--bg-card)]/65 border border-[var(--border-soft)] space-y-5 text-center morph-enter">
        <span className="inline-block px-3 py-1 bg-[var(--bg-elevated)] border border-[var(--border-soft)] text-[11px] font-semibold uppercase tracking-widest">
          {en ? 'Order Received' : 'Đã tiếp nhận đơn hàng'}
        </span>
        <h1 className="font-display text-4xl font-semibold">
          {en ? 'Thank you for choosing ASTRIX' : 'Cảm ơn bạn đã chọn ASTRIX'}
        </h1>
        <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
          {en ? (
            <>
              Your order ID is <strong className="text-[var(--text-primary)]">{activeCode}</strong>. Our studio will send real finished photos via Zalo for your approval before shipping.
            </>
          ) : (
            <>
              Mã đơn hàng của bạn là <strong className="text-[var(--text-primary)]">{activeCode}</strong>. Studio sẽ gửi ảnh thành phẩm qua Zalo để bạn duyệt trước khi giao hàng.
            </>
          )}
        </p>

        {order && (
          <div className="text-left p-4 bg-[var(--bg-page)] border border-[var(--border-soft)] text-xs space-y-2">
            <div><strong>{en ? 'Recipient:' : 'Người nhận:'}</strong> {order.fullName} - {order.phone}</div>
            <div><strong>{en ? 'Address:' : 'Địa chỉ:'}</strong> {order.address}</div>
            {order.note && (
              <div>
                <strong>{en ? 'Gift Card Note:' : 'Lời nhắn thiệp viết tay:'}</strong>
                <div className="mt-1 p-2.5 bg-[var(--bg-card)] border border-[var(--border-soft)] whitespace-pre-wrap leading-relaxed">
                  {order.note}
                </div>
              </div>
            )}
            <div>
              <strong>{en ? 'Payment:' : 'Thanh toán:'}</strong>{' '}
              {isVietQR ? (en ? 'Bank Transfer (VietQR / PayOS)' : 'Chuyển khoản ngân hàng (VietQR)') : en ? 'Cash on Delivery (COD)' : 'Thanh toán khi nhận hàng (COD)'}
            </div>
            {Array.isArray(order.items) && order.items.length > 0 && (
              <div className="pt-2 border-t border-[var(--border-soft)] space-y-1">
                <strong>{en ? 'Items:' : 'Sản phẩm đã đặt:'}</strong>
                {order.items.map((it, idx) => (
                  <div key={it.cartKey || `${it.id}-${idx}`} className="flex justify-between text-[11px] text-[var(--text-secondary)]">
                    <span>{it.name} ({it.size}) × {it.qty}</span>
                    <span className="tabular-nums">{formatVND(it.price * it.qty)}</span>
                  </div>
                ))}
              </div>
            )}
            <div className="pt-1 border-t border-[var(--border-soft)]">
              <strong>{en ? 'Total:' : 'Tổng đơn:'}</strong> <span className="price-text">{formatVND(order.total)}</span>
            </div>
          </div>
        )}

        {isVietQR && order && (
          <div className="text-left p-5 bg-[var(--bg-elevated)] border border-[var(--accent-warm)] text-xs space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="font-bold uppercase tracking-wider text-[var(--text-primary)]">
                {en ? 'PayOS Bank Transfer' : 'Thanh toán VietQR'}
              </div>
              {paymentInfo?.paymentStatus === 'paid' ? (
                <span className="px-2.5 py-0.5 bg-emerald-700 text-white text-[10px] font-bold uppercase">
                  {en ? 'Paid' : 'Đã thanh toán'}
                </span>
              ) : (
                <span className="px-2.5 py-0.5 bg-[var(--bg-card)] border border-[var(--border-soft)] text-[10px] font-semibold uppercase">
                  {en ? 'Awaiting payment' : 'Chờ chuyển khoản'}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
              {paymentInfo?.mode === 'vietqr_static' && paymentInfo?.qrImageUrl && paymentInfo.paymentStatus !== 'paid' && (
                <div className="sm:col-span-5 flex justify-center">
                  <img
                    src={paymentInfo.qrImageUrl}
                    alt={`Mã VietQR ${activeCode}`}
                    className="w-44 h-44 object-contain bg-white p-1.5 border border-[var(--border-soft)]"
                  />
                </div>
              )}
              <div className={`${paymentInfo?.mode === 'vietqr_static' && paymentInfo?.qrImageUrl && paymentInfo.paymentStatus !== 'paid' ? 'sm:col-span-7' : 'sm:col-span-12'} space-y-1.5`}>
                <div><strong>{en ? 'Bank:' : 'Ngân hàng:'}</strong> {paymentInfo?.bankInfo?.bankId || 'MB'}</div>
                <div>
                  <strong>{en ? 'Account No:' : 'Số tài khoản:'}</strong> {paymentInfo?.bankInfo?.accountNo || '0786398998'} -{' '}
                  <strong>{en ? 'Account Name:' : 'Chủ TK:'}</strong> {paymentInfo?.bankInfo?.accountName || 'DO DUC ANH KHOI'}
                </div>
                <div><strong>{en ? 'Amount:' : 'Số tiền:'}</strong> <strong className="text-[var(--accent-warm)]">{formatVND(order.total)}</strong></div>
                <div><strong>{en ? 'Transfer Note:' : 'Nội dung CK:'}</strong> <strong>{paymentInfo?.transferContent || `ASTRIX ${activeCode}`}</strong></div>
                {paymentInfo?.checkoutUrl && paymentInfo.paymentStatus !== 'paid' && (
                  <div className="pt-2">
                    <a
                      href={paymentInfo.checkoutUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-solid inline-flex"
                    >
                      {en ? 'Open PayOS Payment Gateway →' : 'Mở cổng thanh toán PayOS →'}
                    </a>
                  </div>
                )}
              </div>
            </div>

            <p className="text-[11px] text-[var(--text-secondary)] pt-1">
              {en
                ? 'Status updates automatically once your transfer is received. For urgent support, message Zalo 0786 398 998.'
                : 'Hệ thống tự động cập nhật trạng thái khi nhận được chuyển khoản. Nếu cần hỗ trợ gấp, nhắn Zalo 0786 398 998.'}
            </p>
          </div>
        )}

        <div className="pt-2 flex flex-wrap justify-center gap-3">
          <Link href={`/orders?code=${encodeURIComponent(activeCode)}`} className="btn-solid">{en ? 'Track Order' : 'Theo dõi đơn hàng'}</Link>
          <Link href="/shop" className="btn-outline">{en ? 'Continue Shopping' : 'Tiếp tục mua sắm'}</Link>
        </div>
      </div>
    </div>
  );
}

export default function OrderDonePage() {
  return (
    <Suspense fallback={<div className="astrix-container py-16 text-xs">Đang tải thông tin đơn hàng...</div>}>
      <OrderDoneContent />
    </Suspense>
  );
}

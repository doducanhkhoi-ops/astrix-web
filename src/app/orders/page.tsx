'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { formatVND } from '@/data/catalog';
import { CartItem, useStore } from '@/context/store-context';

export interface TrackedOrder {
  orderCode: string;
  fullName: string;
  phone: string;
  address: string;
  note: string;
  paymentMethod: 'vietqr' | 'cod';
  subtotal: number;
  discount?: number;
  voucherCode?: string;
  shippingFee: number;
  total: number;
  items: CartItem[];
  createdAt: string;
  statusStep: number;
  statusRaw?: string;
}

const ORDER_STEPS_EN = [
  { label: 'Order Received', desc: 'ASTRIX has received your order.' },
  { label: 'Crafting (3-5 days)', desc: 'Our silversmiths are selecting stones and hand-finishing your piece.' },
  { label: 'Zalo Photo Sent', desc: 'Studio has sent real finished photos via Zalo for your approval.' },
  { label: 'Out for Delivery', desc: 'Carrier is delivering your ASTRIX gift box to your address.' },
  { label: 'Delivered', desc: 'Delivered and covered by our lifetime silver polishing warranty.' }
];

const ORDER_STEPS = [
  { label: 'Đã tiếp nhận đơn', desc: 'ASTRIX đã tiếp nhận đơn hàng của bạn.' },
  { label: 'Đang chế tác (3-5 ngày)', desc: 'Thợ kim hoàn đang tuyển đá và hoàn thiện thủ công.' },
  { label: 'Đã gửi ảnh duyệt Zalo', desc: 'Studio đã gửi ảnh thành phẩm thực tế qua Zalo để bạn xác nhận.' },
  { label: 'Đang giao hàng', desc: 'Đơn vị vận chuyển đang giao hộp quà ASTRIX đến địa chỉ của bạn.' },
  { label: 'Giao hàng thành công', desc: 'Đơn hàng đã giao thành công và được bảo hành làm sáng bạc trọn đời.' }
];

const STATUS_TO_STEP: Record<string, number> = {
  pending: 0,
  crafting: 1,
  shipped: 2,
  delivering: 3,
  delivered: 4,
  cancelled: -1
};

const ORDERS_STORAGE_KEY = 'astrix_orders_v1';

function OrdersContent() {
  const { lang } = useStore();
  const en = lang === 'en';
  const orderSteps = en ? ORDER_STEPS_EN : ORDER_STEPS;
  const searchParams = useSearchParams();
  const codeFromUrl = searchParams.get('code')?.trim() || '';

  const [orders, setOrders] = useState<TrackedOrder[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [searchCode, setSearchCode] = useState(codeFromUrl);
  const [lookupError, setLookupError] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<TrackedOrder | null>(null);

  useEffect(() => {
    let localList: TrackedOrder[] = [];
    try {
      const raw = localStorage.getItem(ORDERS_STORAGE_KEY);
      if (raw) {
        localList = JSON.parse(raw);
        setOrders(localList);
      }
    } catch {
      // Ignore storage errors
    }

    const fetchOrderByCode = async (code: string, phone?: string): Promise<TrackedOrder | null> => {
      try {
        const qs = new URLSearchParams({ id: code });
        if (phone) qs.set('phone', phone);
        const res = await fetch(`/api/orders?${qs.toString()}`, { cache: 'no-store' });
        const data = await res.json();
        if (res.ok && data?.ok && data.order) {
          const srv = data.order;
          return {
            orderCode: srv.id,
            fullName: srv.customerName || 'Khách hàng ASTRIX',
            phone: srv.phoneMasked || phone || '',
            address: srv.address || 'Theo thông tin đã xác nhận',
            note: srv.giftNote || '',
            paymentMethod: srv.paymentMethod === 'VietQR' ? 'vietqr' : 'cod',
            subtotal: srv.subtotal ?? srv.total,
            discount: srv.discount ?? 0,
            voucherCode: srv.voucherCode,
            shippingFee: srv.shippingFee ?? 0,
            total: srv.total,
            items: srv.items || [],
            createdAt: new Date(srv.createdAt).toLocaleString('vi-VN'),
            statusRaw: srv.status,
            statusStep: STATUS_TO_STEP[srv.status] ?? 0
          };
        }
      } catch {
        // Ignore network issue
      }
      return null;
    };

    const syncAll = async () => {
      const synced = await Promise.all(
        localList.map(async (o) => {
          const srv = await fetchOrderByCode(o.orderCode, o.phone);
          return srv
            ? {
                ...o,
                address: o.address || srv.address,
                note: o.note || srv.note,
                paymentMethod: srv.paymentMethod,
                discount: srv.discount,
                voucherCode: srv.voucherCode,
                statusRaw: srv.statusRaw,
                statusStep: srv.statusStep
              }
            : o;
        })
      );

      let finalList = synced;
      if (codeFromUrl && !synced.some((x) => x.orderCode.toLowerCase() === codeFromUrl.toLowerCase())) {
        const urlOrder = await fetchOrderByCode(codeFromUrl);
        if (urlOrder) {
          finalList = [urlOrder, ...synced];
        }
      }
      setOrders(finalList);
      setLoadingOrders(false);
    };

    void syncAll();
  }, [codeFromUrl]);

  const handleServerLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchCode.trim();
    if (!q) return;
    setLookupError('');

    try {
      const res = await fetch(`/api/orders?id=${encodeURIComponent(q)}`, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok || !data?.ok || !data.order) {
        setLookupError('Không tìm thấy mã đơn hàng này trên hệ thống.');
        return;
      }
      const srv = data.order;
      const mapped: TrackedOrder = {
        orderCode: srv.id,
        fullName: srv.customerName,
        phone: srv.phoneMasked || '',
        address: srv.address || 'Theo thông tin đã xác nhận',
        note: srv.giftNote || '',
        paymentMethod: srv.paymentMethod === 'VietQR' ? 'vietqr' : 'cod',
        subtotal: srv.subtotal,
        discount: srv.discount ?? 0,
        voucherCode: srv.voucherCode,
        shippingFee: srv.shippingFee,
        total: srv.total,
        items: srv.items || [],
        createdAt: new Date(srv.createdAt).toLocaleString('vi-VN'),
        statusRaw: srv.status,
        statusStep: STATUS_TO_STEP[srv.status] ?? 0
      };
      setOrders((prev) => [mapped, ...prev.filter((x) => x.orderCode.toLowerCase() !== mapped.orderCode.toLowerCase())]);
    } catch {
      setLookupError('Lỗi kết nối khi tra cứu đơn hàng.');
    }
  };

  const visibleOrders = searchCode.trim()
    ? orders.filter(
        (o) =>
          o.orderCode.toLowerCase().includes(searchCode.trim().toLowerCase()) ||
          o.phone.includes(searchCode.trim())
      )
    : orders;

  return (
    <div className="astrix-container py-10 space-y-8">
      <div className="border-b border-[var(--border-soft)] pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <nav className="flex items-center gap-2 text-xs text-[var(--text-secondary)] mb-1.5">
            <Link href="/" className="hover:underline">{en ? 'Home' : 'Trang chủ'}</Link>
            <span>/</span>
            <span className="text-[var(--text-primary)] font-semibold">{en ? 'Track Order' : 'Theo dõi đơn hàng'}</span>
          </nav>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--text-primary)]">
            {en ? 'Order History & Tracking' : 'Lịch sử & Theo dõi đơn hàng'}
          </h1>
        </div>

        <form onSubmit={handleServerLookup} className="flex gap-2 w-full sm:w-auto">
          <input
            type="text"
            value={searchCode}
            onChange={(e) => setSearchCode(e.target.value)}
            placeholder={en ? 'Enter order ID (e.g. AST123456)...' : 'Nhập mã đơn (VD: AST123456)...'}
            className="w-full sm:w-64 px-3.5 py-2 text-xs bg-[var(--bg-card)] border border-[var(--border-soft)] focus:outline-none focus:border-[var(--accent-warm)]"
          />
          <button type="submit" className="btn-solid px-4 py-2 text-xs shrink-0">
            {en ? 'Look up' : 'Tra cứu'}
          </button>
        </form>
      </div>

      {lookupError && (
        <div className="p-3 bg-[#f6e7e6] border border-[#ddb9b7] text-xs text-[#7d1f20]">{lookupError}</div>
      )}

      {loadingOrders && visibleOrders.length === 0 ? (
        <div className="p-10 bg-[var(--bg-card)] border border-[var(--border-soft)] text-center text-xs text-[var(--text-secondary)]">
          {en ? 'Loading orders...' : 'Đang tải thông tin đơn hàng...'}
        </div>
      ) : visibleOrders.length === 0 ? (
        <div className="p-10 sm:p-12 bg-[var(--bg-card)] border border-[var(--border-soft)] text-center space-y-4">
          <h2 className="font-display text-2xl font-semibold">
            {searchCode
              ? en ? 'No matching order found' : 'Không tìm thấy đơn hàng phù hợp'
              : en ? 'You have no orders yet' : 'Bạn chưa có đơn hàng nào'}
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            {en
              ? 'Orders placed or looked up by ID will show crafting and delivery progress here.'
              : 'Đơn hàng sau khi đặt hoặc tra cứu theo mã sẽ hiển thị trạng thái chế tác và giao hàng tại đây.'}
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            {searchCode && (
              <button type="button" onClick={() => setSearchCode('')} className="btn-outline">
                {en ? 'Show all orders' : 'Hiện tất cả đơn'}
              </button>
            )}
            <Link href="/shop" className="btn-solid">{en ? 'Explore Shop' : 'Xem sản phẩm'}</Link>
            <Link href="/studio" className="btn-outline">{en ? 'Open 3D Studio' : 'Mở Studio 3D'}</Link>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {visibleOrders.map((order) => {
            const isCancelled = order.statusRaw === 'cancelled' || order.statusStep === -1;
            const currentStep = Math.max(0, Math.min(orderSteps.length - 1, order.statusStep ?? 0));
            return (
              <article key={order.orderCode} className="bg-[var(--bg-card)] border border-[var(--border-soft)] p-5 sm:p-6 space-y-6 morph-enter">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-soft)] pb-4">
                  <div className="space-y-0.5">
                    <div className="text-xs text-[var(--text-secondary)]">
                      {en ? 'Order ID:' : 'Mã đơn:'} <strong className="text-[var(--text-primary)]">{order.orderCode}</strong> - {en ? 'Placed' : 'Đặt lúc'} {order.createdAt}
                    </div>
                    <div className="text-xs text-[var(--text-secondary)]">
                      {en ? 'Recipient:' : 'Người nhận:'} {order.fullName} {order.phone ? `(${order.phone})` : ''} - {order.address}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedOrder(order)}
                      className="btn-outline px-3 py-1 text-xs"
                    >
                      {en ? 'View details' : 'Xem chi tiết đơn'}
                    </button>
                    <span
                      className={`px-3 py-1 border text-xs font-semibold ${
                        isCancelled
                          ? 'bg-[var(--accent-crimson-soft)] border-[var(--accent-crimson)] text-[var(--accent-crimson-dark)]'
                          : 'bg-[var(--bg-elevated)] border-[var(--border-soft)] text-[var(--text-primary)]'
                      }`}
                    >
                      {isCancelled ? (en ? 'Cancelled' : 'Đã hủy') : orderSteps[currentStep].label}
                    </span>
                  </div>
                </div>

                {!isCancelled && (
                  <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                    {orderSteps.map((step, idx) => {
                      const done = idx <= currentStep;
                      const active = idx === currentStep;
                      return (
                        <div
                          key={step.label}
                          className={`p-3 border transition-colors ${
                            active
                              ? 'bg-[var(--bg-elevated)] border-[var(--accent-warm)]'
                              : done
                                ? 'bg-[var(--bg-page)] border-[var(--accent-muted)]'
                                : 'bg-transparent border-[var(--border-soft)] opacity-55'
                          }`}
                        >
                          <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--accent-muted)]">
                            {en ? `Step 0${idx + 1}` : `Bước 0${idx + 1}`} {done ? '✓' : ''}
                          </div>
                          <div className="text-xs font-semibold mt-0.5 text-[var(--text-primary)]">{step.label}</div>
                          <p className="text-[11px] text-[var(--text-secondary)] mt-1 leading-relaxed">{step.desc}</p>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 pt-2 border-t border-[var(--border-soft)] text-xs">
                  <div className="md:col-span-8 space-y-2">
                    {order.items.map((item, i) => (
                      <div key={item.cartKey || `${item.id}-${i}`} className="flex items-center gap-3">
                        {item.image && (
                          <img src={item.image} alt={item.name} className="w-10 h-12 object-cover border border-[var(--border-soft)]" />
                        )}
                        <div>
                          <div className="font-semibold">{item.name} × {item.qty}</div>
                          <div className="text-[11px] text-[var(--text-secondary)]">
                            {item.material} - {item.size}
                            {item.charmNames?.length > 0 ? ` - Charm: ${item.charmNames.join(', ')}` : ''}
                            {item.engraving ? ` - Khắc "${item.engraving}"` : ''}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="md:col-span-4 md:text-right space-y-1">
                    <div className="text-[var(--text-secondary)]">
                      {order.paymentMethod === 'vietqr'
                        ? en ? 'Bank Transfer (VietQR)' : 'Chuyển khoản VietQR'
                        : en ? 'Cash on Delivery (COD)' : 'Thanh toán COD'}
                    </div>
                    {order.discount && order.discount > 0 ? (
                      <div className="text-[11px] text-[var(--accent-success)]">
                        {en ? 'Discount' : 'Đã giảm'} ({order.voucherCode}): -{formatVND(order.discount)}
                      </div>
                    ) : null}
                    <div className="text-[11px] text-[var(--text-secondary)]">
                      {en ? 'Shipping:' : 'Phí giao hàng:'} {order.shippingFee === 0 ? (en ? 'Free' : 'Miễn phí') : formatVND(order.shippingFee)}
                    </div>
                    <div className="price-text text-xl text-[var(--accent-warm)]">
                      {en ? 'Total:' : 'Tổng:'} {formatVND(order.total)}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#171311]/65 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Chi tiết đơn hàng ${selectedOrder.orderCode}`}
          onClick={() => setSelectedOrder(null)}
        >
          <div
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-[var(--bg-card)] border border-[var(--border-soft)] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 px-5 py-3.5 bg-[var(--bg-elevated)] border-b border-[var(--border-soft)] flex items-center justify-between gap-3">
              <div>
                <p className="eyebrow">Chi tiết đơn hàng</p>
                <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
                  {selectedOrder.orderCode}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                aria-label="Đóng chi tiết đơn"
                className="w-8 h-8 flex items-center justify-center border border-[var(--border-soft)] bg-[var(--bg-card)] text-base hover:border-[var(--accent-warm)]"
              >
                ×
              </button>
            </div>

            <div className="p-5 space-y-5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 bg-[var(--bg-page)] border border-[var(--border-soft)]">
                <div><strong>Người nhận:</strong> {selectedOrder.fullName}</div>
                <div><strong>Số điện thoại:</strong> {selectedOrder.phone || 'Đã xác nhận'}</div>
                <div className="sm:col-span-2"><strong>Địa chỉ giao hàng:</strong> {selectedOrder.address}</div>
                <div><strong>Ngày đặt:</strong> {selectedOrder.createdAt}</div>
                <div>
                  <strong>Thanh toán:</strong>{' '}
                  {selectedOrder.paymentMethod === 'vietqr' ? 'Chuyển khoản VietQR' : 'Thanh toán khi nhận hàng (COD)'}
                </div>
                {selectedOrder.note && (
                  <div className="sm:col-span-2 pt-1.5 border-t border-[var(--border-soft)]">
                    <strong>Lời nhắn thiệp viết tay:</strong>
                    <div className="mt-1 p-2.5 bg-[var(--bg-card)] border border-[var(--border-soft)] whitespace-pre-wrap leading-relaxed">
                      {selectedOrder.note}
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-2.5">
                <div className="font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Sản phẩm trong đơn ({selectedOrder.items.length})
                </div>
                <div className="divide-y divide-[var(--border-soft)] border border-[var(--border-soft)]">
                  {selectedOrder.items.map((item, idx) => (
                    <div key={item.cartKey || `${item.id}-${idx}`} className="p-3 flex items-center justify-between gap-3 bg-[var(--bg-card)]">
                      <div className="flex items-center gap-3 min-w-0">
                        {item.image && (
                          <img src={item.image} alt={item.name} className="w-12 h-14 object-cover border border-[var(--border-soft)] shrink-0" />
                        )}
                        <div className="min-w-0 space-y-0.5">
                          <div className="font-semibold text-[var(--text-primary)]">{item.name} × {item.qty}</div>
                          <div className="text-[11px] text-[var(--text-secondary)]">
                            {item.material} - {item.size}
                          </div>
                          {item.charmNames?.length > 0 && (
                            <div className="text-[11px] text-[var(--text-secondary)]">Charm: {item.charmNames.join(', ')}</div>
                          )}
                          {item.engraving && (
                            <div className="text-[11px] text-[var(--text-secondary)]">Khắc: &ldquo;{item.engraving}&rdquo;</div>
                          )}
                        </div>
                      </div>
                      <div className="price-text text-sm shrink-0">{formatVND(item.price * item.qty)}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-4 bg-[var(--bg-elevated)] border border-[var(--border-soft)] space-y-1.5">
                <div className="flex justify-between text-[var(--text-secondary)]">
                  <span>Tạm tính</span>
                  <span>{formatVND(selectedOrder.subtotal)}</span>
                </div>
                {selectedOrder.discount && selectedOrder.discount > 0 ? (
                  <div className="flex justify-between text-[var(--accent-success)] font-semibold">
                    <span>Giảm giá ({selectedOrder.voucherCode})</span>
                    <span>-{formatVND(selectedOrder.discount)}</span>
                  </div>
                ) : null}
                <div className="flex justify-between text-[var(--text-secondary)]">
                  <span>Phí giao hàng</span>
                  <span>{selectedOrder.shippingFee === 0 ? 'Miễn phí' : formatVND(selectedOrder.shippingFee)}</span>
                </div>
                <div className="flex justify-between items-baseline pt-2 border-t border-[var(--border-soft)]">
                  <span className="font-semibold uppercase tracking-wider">Tổng thanh toán</span>
                  <span className="price-text text-xl text-[var(--accent-warm)]">{formatVND(selectedOrder.total)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function OrdersPage() {
  return (
    <Suspense fallback={<div className="astrix-container py-16 text-xs">Đang tải thông tin đơn hàng...</div>}>
      <OrdersContent />
    </Suspense>
  );
}

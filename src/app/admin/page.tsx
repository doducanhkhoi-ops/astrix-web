'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { CategoryId, VoucherScope, formatVND } from '@/data/catalog';
import { useStore } from '@/context/store-context';
import type { AdminProduct, FeedbackRecord, OrderRecord, OrderStatus, StoreSettings, VoucherRecord } from '@/lib/server-db';
import { uploadAdminAsset, UploadKind } from '@/lib/upload-client';

type AdminTab = 'overview' | 'products' | 'orders' | 'customers' | 'vouchers' | 'feedback' | 'settings';

const ORDER_STATUS_LABELS: Record<OrderStatus, { vi: string; en: string }> = {
  pending: { vi: 'Chờ xác nhận', en: 'Pending' },
  crafting: { vi: 'Đang chế tác', en: 'Crafting' },
  shipped: { vi: 'Đã bàn giao VC', en: 'Handed to Carrier' },
  delivering: { vi: 'Đang giao hàng', en: 'Out for Delivery' },
  delivered: { vi: 'Đã giao thành công', en: 'Delivered' },
  cancelled: { vi: 'Đã hủy', en: 'Cancelled' }
};

export default function AdminPage() {
  const { refreshAdminAuth, signOut, isAdmin, lang } = useStore();
  const en = lang === 'en';
  const statusLabel = (st: OrderStatus) => (en ? ORDER_STATUS_LABELS[st].en : ORDER_STATUS_LABELS[st].vi);
  const [authChecked, setAuthChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [adminEmail, setAdminEmail] = useState('');

  const [emailInput, setEmailInput] = useState('admin@astrix.vn');
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [requires2fa, setRequires2fa] = useState(false);
  const [totpCode, setTotpCode] = useState('');
  const [twoFaError, setTwoFaError] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);
  const totpInputRef = useRef<HTMLInputElement>(null);

  const [tab, setTab] = useState<AdminTab>('overview');
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [vouchers, setVouchers] = useState<VoucherRecord[]>([]);
  const [feedbacks, setFeedbacks] = useState<FeedbackRecord[]>([]);
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [fbFilter, setFbFilter] = useState<'all' | 'chat_escalation' | 'review'>('all');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  // New voucher form state
  const [newVoucher, setNewVoucher] = useState({
    code: '',
    scope: 'all' as VoucherScope,
    targetCategory: 'rings' as CategoryId,
    targetProductIds: [] as string[],
    type: 'percent' as 'percent' | 'fixed',
    value: 10,
    minOrder: 300000,
    note: ''
  });

  // New product form state
  const [showAddForm, setShowAddForm] = useState(false);
  const [uploadingField, setUploadingField] = useState<'image' | 'hoverImage' | 'model3d' | string | null>(null);
  const [newProd, setNewProd] = useState({
    name: '',
    sku: '',
    category: 'necklaces' as CategoryId,
    price: 550000,
    originalPrice: 0,
    stock: 10,
    badge: 'Mới',
    image: '/astrix-sample-images/products/1_main.jpg',
    hasHoverImage: true,
    hoverImage: '/astrix-sample-images/products/1_hover.jpg',
    model3dUrl: '',
    shortDesc: '',
    charmSupported: true,
    dualMaterial: false
  });

  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flashNotice = (msg: string) => {
    setNotice(msg);
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = setTimeout(() => setNotice(null), 3200);
  };

  const loadAdminData = useCallback(async () => {
    const [pRes, oRes, vRes, fRes, sRes] = await Promise.all([
      fetch('/api/products?all=1'),
      fetch('/api/orders'),
      fetch('/api/vouchers'),
      fetch('/api/feedback'),
      fetch('/api/settings')
    ]);
    const [pJson, oJson, vJson, fJson, sJson] = await Promise.all([
      pRes.json(),
      oRes.json(),
      vRes.json(),
      fRes.json(),
      sRes.json()
    ]);
    if (pJson.ok) setProducts(pJson.products);
    if (oJson.ok) setOrders(oJson.orders);
    if (vJson.ok && Array.isArray(vJson.vouchers)) setVouchers(vJson.vouchers);
    if (fJson.ok) setFeedbacks(fJson.feedbacks);
    if (sJson.ok) setSettings(sJson.settings);
  }, []);

  useEffect(() => {
    if (!authChecked) return;
    if (!isAdmin && authenticated) {
      setAuthenticated(false);
    } else if (isAdmin && !authenticated) {
      setAuthenticated(true);
      void loadAdminData();
    }
  }, [authChecked, isAdmin, authenticated, loadAdminData]);

  useEffect(() => {
    fetch('/api/admin/auth')
      .then((r) => r.json())
      .then((d) => {
        if (d.authenticated) {
          setAuthenticated(true);
          setAdminEmail(d.email || 'admin@astrix.vn');
          void loadAdminData();
        }
      })
      .finally(() => setAuthChecked(true));
  }, [loadAdminData]);

  useEffect(() => {
    if (!requires2fa) return;
    const timer = window.setTimeout(() => totpInputRef.current?.focus(), 40);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loggingIn) {
        setRequires2fa(false);
        setTotpCode('');
        setTwoFaError(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [requires2fa, loggingIn]);

  const submitAdminAuth = async (submittedCode?: string) => {
    setLoggingIn(true);
    setAuthError(null);
    if (submittedCode !== undefined) {
      setTwoFaError(null);
    }
    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: emailInput,
          password: passwordInput,
          totpCode: submittedCode
        })
      });
      const data = await res.json();
      if (!data.ok) {
        if (data.requires2fa) {
          setRequires2fa(true);
          if (submittedCode !== undefined) {
            setTwoFaError(
              en
                ? 'Invalid or expired 2FA code. Please enter the latest 6-digit code.'
                : data.message || 'Mã xác thực 2 bước không đúng hoặc đã hết hạn.'
            );
            totpInputRef.current?.focus();
            totpInputRef.current?.select();
          } else {
            setTwoFaError(null);
          }
          return;
        }
        const msg = en ? data.message || 'Invalid admin email or password.' : data.message || 'Đăng nhập thất bại.';
        if (requires2fa) {
          setTwoFaError(msg);
        } else {
          setAuthError(msg);
        }
      } else {
        setAuthenticated(true);
        setAdminEmail(data.email);
        setPasswordInput('');
        setRequires2fa(false);
        setTotpCode('');
        setTwoFaError(null);
        await Promise.all([loadAdminData(), refreshAdminAuth()]);
      }
    } catch {
      const msg = en ? 'Unable to connect to server.' : 'Không thể kết nối máy chủ.';
      if (requires2fa) {
        setTwoFaError(msg);
      } else {
        setAuthError(msg);
      }
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitAdminAuth(undefined);
  };

  const handleVerify2fa = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = totpCode.replace(/\D/g, '');
    if (cleaned.length !== 6) {
      setTwoFaError(en ? 'Please enter all 6 digits from Google Authenticator.' : 'Vui lòng nhập đủ 6 chữ số từ Google Authenticator.');
      totpInputRef.current?.focus();
      return;
    }
    await submitAdminAuth(cleaned);
  };

  const closeTwoFaModal = () => {
    if (loggingIn) return;
    setRequires2fa(false);
    setTotpCode('');
    setTwoFaError(null);
  };

  const handleLogout = async () => {
    await signOut();
    setAuthenticated(false);
    await refreshAdminAuth();
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const { hasHoverImage, ...restProd } = newProd;
    const res = await fetch('/api/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...restProd,
        hoverImage: hasHoverImage ? restProd.hoverImage.trim() : ''
      })
    });
    const data = await res.json();
    if (data.ok) {
      setProducts((prev) => [data.product, ...prev]);
      setShowAddForm(false);
      setNewProd({
        name: '',
        sku: '',
        category: 'necklaces',
        price: 550000,
        originalPrice: 0,
        stock: 10,
        badge: 'Mới',
        image: '/astrix-sample-images/products/1_main.jpg',
        hasHoverImage: true,
        hoverImage: '/astrix-sample-images/products/1_hover.jpg',
        model3dUrl: '',
        shortDesc: '',
        charmSupported: true,
        dualMaterial: false
      });
      flashNotice(en ? `Added product "${data.product.name}".` : `Đã thêm sản phẩm "${data.product.name}".`);
    } else {
      flashNotice(data.message || (en ? 'Unable to add product.' : 'Không thể thêm sản phẩm.'));
    }
  };

  const handleUploadNewProdFile = async (
    file: File | undefined,
    field: 'image' | 'hoverImage' | 'model3d'
  ) => {
    if (!file) return;
    const kind: UploadKind = field === 'model3d' ? 'model3d' : 'image';
    setUploadingField(field);
    const res = await uploadAdminAsset(file, kind, en);
    setUploadingField(null);
    if (!res.ok) {
      flashNotice(res.message);
      return;
    }
    setNewProd((prev) => ({ ...prev, [field === 'model3d' ? 'model3dUrl' : field]: res.url }));
    flashNotice(en ? 'File uploaded successfully.' : 'Đã tải tệp lên thành công.');
  };

  const handleUploadExistingModel3d = async (productId: string, file: File | undefined) => {
    if (!file) return;
    setUploadingField(`row-3d-${productId}`);
    const res = await uploadAdminAsset(file, 'model3d', en);
    setUploadingField(null);
    if (!res.ok) {
      flashNotice(res.message);
      return;
    }
    await handleUpdateProduct(productId, { model3dUrl: res.url });
  };

  const handleUpdateProduct = async (id: string, patch: Partial<AdminProduct> & { clearOriginalPrice?: boolean }) => {
    try {
      const res = await fetch(`/api/products/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch)
      });
      const data = await res.json();
      if (data.ok) {
        setProducts((prev) => prev.map((p) => (p.id === id ? data.product : p)));
        flashNotice(en ? 'Product updated.' : 'Đã cập nhật sản phẩm.');
      } else {
        flashNotice(data.message || (en ? 'Unable to update product.' : 'Không thể cập nhật sản phẩm.'));
      }
    } catch {
      flashNotice(en ? 'Connection error while updating product.' : 'Lỗi kết nối khi cập nhật sản phẩm.');
    }
  };

  const handleReorderProduct = async (id: string, direction: 'top' | 'up' | 'down') => {
    try {
      const res = await fetch('/api/products/reorder', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, direction })
      });
      const data = await res.json();
      if (data.ok && Array.isArray(data.products)) {
        setProducts(data.products);
        flashNotice(en ? 'Updated product display order.' : 'Đã cập nhật thứ tự hiển thị sản phẩm.');
      }
    } catch {
      flashNotice(en ? 'Unable to reorder product.' : 'Không thể sắp xếp lại sản phẩm.');
    }
  };

  const handleDeleteProduct = async (id: string, name: string) => {
    if (!window.confirm(en ? `Delete product "${name}" from catalog?` : `Xóa sản phẩm "${name}" khỏi danh mục?`)) return;
    try {
      const res = await fetch(`/api/products/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.ok) {
        setProducts((prev) => prev.filter((p) => p.id !== id));
        flashNotice(en ? `Deleted "${name}".` : `Đã xóa "${name}".`);
      } else {
        flashNotice(data.message || (en ? 'Unable to delete product.' : 'Không thể xóa sản phẩm.'));
      }
    } catch {
      flashNotice(en ? 'Connection error while deleting product.' : 'Lỗi kết nối khi xóa sản phẩm.');
    }
  };

  const handleUpdateOrderStatus = async (id: string, status: OrderStatus) => {
    try {
      const res = await fetch(`/api/orders/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      const data = await res.json();
      if (data.ok) {
        setOrders((prev) => prev.map((o) => (o.id === id ? data.order : o)));
        fetch('/api/products?all=1', { cache: 'no-store' })
          .then((r) => r.json())
          .then((pData) => {
            if (pData?.ok && Array.isArray(pData.products)) setProducts(pData.products);
          })
          .catch(() => {});
        flashNotice(
          en
            ? `Updated order #${id} to "${statusLabel(status)}".`
            : `Đã chuyển đơn #${id} sang "${statusLabel(status)}".`
        );
      } else {
        flashNotice(data.message || (en ? 'Unable to update order.' : 'Không thể cập nhật đơn hàng.'));
      }
    } catch {
      flashNotice(en ? 'Connection error while updating order.' : 'Lỗi kết nối khi cập nhật đơn hàng.');
    }
  };

  const handleUpdateFeedback = async (id: string, patch: { status?: FeedbackRecord['status']; adminReply?: string }): Promise<boolean> => {
    try {
      const res = await fetch(`/api/feedback/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch)
      });
      const data = await res.json();
      if (data.ok) {
        setFeedbacks((prev) => prev.map((f) => (f.id === id ? data.feedback : f)));
        flashNotice(en ? 'Customer feedback updated.' : 'Đã cập nhật phản hồi khách hàng.');
        return true;
      }
      flashNotice(data.message || (en ? 'Unable to update feedback.' : 'Không thể cập nhật phản hồi.'));
      return false;
    } catch {
      flashNotice(en ? 'Connection error while updating feedback.' : 'Lỗi kết nối khi cập nhật phản hồi.');
      return false;
    }
  };

  const handleDeleteFeedback = async (id: string) => {
    if (!window.confirm(en ? 'Delete this feedback?' : 'Xóa phản hồi này?')) return;
    try {
      const res = await fetch(`/api/feedback/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.ok) {
        setFeedbacks((prev) => prev.filter((f) => f.id !== id));
        flashNotice(en ? 'Feedback deleted.' : 'Đã xóa phản hồi.');
      } else {
        flashNotice(data.message || (en ? 'Unable to delete feedback.' : 'Không thể xóa phản hồi.'));
      }
    } catch {
      flashNotice(en ? 'Connection error while deleting feedback.' : 'Lỗi kết nối khi xóa phản hồi.');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    try {
      const res = await fetch('/api/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings)
      });
      const data = await res.json();
      if (data.ok) {
        setSettings(data.settings);
        flashNotice(en ? 'Store settings saved.' : 'Đã lưu cài đặt cửa hàng.');
      } else {
        flashNotice(data.message || (en ? 'Unable to save settings.' : 'Không thể lưu cài đặt.'));
      }
    } catch {
      flashNotice(en ? 'Connection error while saving settings.' : 'Lỗi kết nối khi lưu cài đặt.');
    }
  };

  if (!authChecked) {
    return (
      <div className="astrix-container py-20 text-center text-xs text-[var(--text-secondary)]">
        {en ? 'Checking admin session...' : 'Đang kiểm tra phiên quản trị...'}
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="astrix-container py-16 flex justify-center">
        <form onSubmit={handleLogin} className="w-full max-w-md bg-[var(--bg-card)] border border-[var(--border-soft)] p-7 space-y-5">
          <div className="border-b border-[var(--border-soft)] pb-3">
            <p className="eyebrow">ASTRIX Backoffice</p>
            <h1 className="font-display text-3xl font-semibold text-[var(--text-primary)]">
              {en ? 'Admin Sign In' : 'Đăng nhập Quản trị'}
            </h1>
          </div>

          {authError && (
            <div className="p-3 bg-[var(--accent-crimson-soft)] border-[var(--accent-crimson)] text-xs text-[var(--accent-crimson-dark)]">{authError}</div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider">
              {en ? 'Admin Email' : 'Email quản trị'}
            </label>
            <input
              type="email"
              required
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-[var(--bg-page)] border border-[var(--border-soft)]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider">
              {en ? 'Password' : 'Mật khẩu'}
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder={en ? 'Enter admin password...' : 'Nhập mật khẩu quản trị...'}
                className="w-full px-3 py-2 pr-10 text-xs bg-[var(--bg-page)] border border-[var(--border-soft)]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? (en ? 'Hide password' : 'Ẩn mật khẩu') : en ? 'Show password' : 'Hiện mật khẩu'}
                title={showPassword ? (en ? 'Hide password' : 'Ẩn mật khẩu') : en ? 'Show password' : 'Hiện mật khẩu'}
                className="absolute inset-y-0 right-0 px-2.5 flex items-center text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                {showPassword ? (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                    <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                    <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
                    <line x1="1" y1="1" x2="23" y2="23" />
                  </svg>
                ) : (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                )}
              </button>
            </div>
          </div>

          <button type="submit" disabled={loggingIn} className="btn-solid w-full">
            {loggingIn ? (en ? 'Verifying...' : 'Đang xác thực...') : en ? 'Sign In' : 'Đăng nhập Admin'}
          </button>
        </form>

        {requires2fa && (
          <div
            className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-2fa-title"
          >
            <form
              onSubmit={handleVerify2fa}
              className="w-full max-w-sm bg-[var(--bg-page)] border border-[var(--border-soft)] p-6 space-y-4 shadow-2xl morph-enter"
            >
              <div className="flex items-start justify-between gap-3 border-b border-[var(--border-soft)] pb-3">
                <div className="space-y-1">
                  <p className="eyebrow flex items-center gap-1.5">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <rect x="3" y="11" width="18" height="11" rx="2" />
                      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                    </svg>
                    <span>{en ? 'Two-Factor Auth' : 'Bảo mật 2 lớp (2FA)'}</span>
                  </p>
                  <h2 id="admin-2fa-title" className="font-display text-2xl font-semibold text-[var(--text-primary)]">
                    {en ? 'Enter Verification Code' : 'Xác thực Google Authenticator'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={closeTwoFaModal}
                  disabled={loggingIn}
                  aria-label={en ? 'Close' : 'Đóng'}
                  className="text-lg leading-none px-2 py-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  ×
                </button>
              </div>

              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                {en
                  ? `Enter the 6-digit code shown in Google Authenticator for ${emailInput}.`
                  : `Nhập mã 6 chữ số đang hiển thị trên ứng dụng Google Authenticator cho tài khoản ${emailInput}.`}
              </p>

              {twoFaError && (
                <div className="p-3 bg-[var(--accent-crimson-soft)] border border-[var(--accent-crimson)] text-xs text-[var(--accent-crimson-dark)]">
                  {twoFaError}
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="admin-totp-input" className="text-xs font-semibold uppercase tracking-wider block">
                  {en ? '6-Digit Code' : 'Mã xác thực 6 số'}
                </label>
                <input
                  id="admin-totp-input"
                  ref={totpInputRef}
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  autoComplete="one-time-code"
                  value={totpCode}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, '').slice(0, 6);
                    setTotpCode(digits);
                    if (twoFaError) setTwoFaError(null);
                  }}
                  placeholder="••••••"
                  className="w-full px-3 py-3 text-center text-lg tracking-[0.45em] font-mono bg-[var(--bg-card)] border border-[var(--border-soft)] focus:outline-none focus:border-[var(--text-primary)]"
                />
              </div>

              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={closeTwoFaModal}
                  disabled={loggingIn}
                  className="btn-outline flex-1"
                >
                  {en ? 'Back' : 'Quay lại'}
                </button>
                <button
                  type="submit"
                  disabled={loggingIn}
                  className="btn-solid flex-1"
                >
                  {loggingIn ? (en ? 'Verifying...' : 'Đang kiểm tra...') : en ? 'Verify' : 'Xác nhận'}
                </button>
              </div>

              <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed border-t border-[var(--border-soft)] pt-3">
                {en
                  ? 'Codes refresh every 30 seconds. Make sure your phone clock is set to automatic time.'
                  : 'Mã tự đổi mỗi 30 giây. Nếu nhập đúng mà vẫn báo lỗi, hãy kiểm tra đồng hồ điện thoại đã bật đặt giờ tự động và Vercel đã Redeploy sau khi lưu ADMIN_TOTP_SECRET.'}
              </p>
            </form>
          </div>
        )}
      </div>
    );
  }

  const paidOrders = orders.filter(
    (o) => o.status !== 'cancelled' && (o.paymentStatus === 'paid' || o.status === 'delivered')
  );
  const paidRevenue = paidOrders.reduce((sum, o) => sum + o.total, 0);
  const awaitingPaymentOrders = orders.filter(
    (o) => o.paymentStatus !== 'paid' && o.status === 'pending' && o.paymentMethod !== 'COD'
  );
  const confirmingOrders = orders.filter(
    (o) =>
      o.paymentStatus !== 'paid' &&
      o.status !== 'cancelled' &&
      !(o.status === 'pending' && o.paymentMethod !== 'COD')
  );
  const totalRevenue = orders
    .filter(
      (o) =>
        o.status !== 'cancelled' &&
        (o.paymentStatus === 'paid' || o.paymentMethod === 'COD' || o.status !== 'pending')
    )
    .reduce((sum, o) => sum + o.total, 0);
  const openFeedbacks = feedbacks.filter((f) => f.status === 'open').length;
  const lowStockProducts = products.filter((p) => p.stock <= 5);
  const filteredFeedbacks = feedbacks.filter((f) => (fbFilter === 'all' ? true : f.type === fbFilter));

  return (
    <div className="astrix-container py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-soft)] pb-4">
        <div>
          <p className="eyebrow">ASTRIX Backoffice - {adminEmail}</p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--text-primary)]">
            {en ? 'Store Admin Dashboard' : 'Trang Quản Trị Cửa Hàng'}
          </h1>
        </div>
        <div className="flex items-center gap-2.5">
          <Link href="/shop" className="btn-outline px-4 py-2 text-xs">
            {en ? 'View Store' : 'Xem cửa hàng'}
          </Link>
          <button type="button" onClick={handleLogout} className="btn-solid px-4 py-2 text-xs">
            {en ? 'Sign Out' : 'Đăng xuất'}
          </button>
        </div>
      </div>

      {notice && (
        <div className="p-3 bg-[var(--bg-elevated)] border border-[var(--accent-warm)] text-xs font-medium text-[var(--text-primary)]">
          {notice}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[var(--border-soft)] pb-3">
        {[
          { id: 'overview', label: en ? 'Overview' : 'Tổng quan' },
          { id: 'products', label: en ? `Products (${products.length})` : `Hàng hóa (${products.length})` },
          { id: 'orders', label: en ? `Orders (${orders.length})` : `Đơn hàng (${orders.length})` },
          { id: 'customers', label: en ? 'Customers' : 'Khách hàng' },
          { id: 'vouchers', label: en ? `Vouchers (${vouchers.length})` : `Voucher (${vouchers.length})` },
          { id: 'feedback', label: en ? `Feedback & AI Chat (${openFeedbacks} new)` : `Phản hồi & Chat AI (${openFeedbacks} mới)` },
          { id: 'settings', label: en ? 'Store Settings' : 'Cài đặt cửa hàng' }
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              const nextTab = t.id as AdminTab;
              setTab(nextTab);
              if (nextTab === 'vouchers' || nextTab === 'customers' || nextTab === 'orders') {
                void loadAdminData();
              }
            }}
            className={`px-4 py-2 text-xs font-semibold border transition-colors ${
              tab === t.id
                ? 'bg-[var(--accent-warm)] text-[var(--on-accent)] border-[var(--accent-warm)]'
                : 'bg-[var(--bg-card)] border-[var(--border-soft)] text-[var(--text-primary)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: OVERVIEW */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="p-5 bg-[var(--bg-card)] border border-[var(--border-soft)]">
              <div className="text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
                {en ? 'Estimated Revenue' : 'Doanh thu ước tính'}
              </div>
              <div className="font-display text-2xl font-semibold mt-1 tabular-nums">{formatVND(totalRevenue)}</div>
              <div className="text-[11px] text-[var(--text-secondary)] mt-1">
                {en ? 'Paid' : 'Đã thanh toán'}: {formatVND(paidRevenue)}
              </div>
            </div>
            <div className="p-5 bg-[var(--bg-card)] border border-[var(--border-soft)]">
              <div className="text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
                {en ? 'Paid Orders' : 'Đơn đã thanh toán'}
              </div>
              <div className="font-display text-3xl font-semibold mt-1 text-[var(--accent-success)]">{paidOrders.length}</div>
            </div>
            <div className="p-5 bg-[var(--bg-card)] border border-[var(--border-soft)]">
              <div className="text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
                {en ? 'Pending / Unpaid' : 'Chờ XN / Chờ TT'}
              </div>
              <div className="font-display text-3xl font-semibold mt-1">
                {confirmingOrders.length}{' '}
                <span className="text-base text-[var(--text-secondary)]">
                  / {awaitingPaymentOrders.length} {en ? 'unpaid' : 'chờ TT'}
                </span>
              </div>
            </div>
            <div className="p-5 bg-[var(--bg-card)] border border-[var(--border-soft)]">
              <div className="text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
                {en ? 'Products / Low Stock' : 'Sản phẩm / Sắp hết hàng'}
              </div>
              <div className="font-display text-3xl font-semibold mt-1">
                {products.length}{' '}
                <span className="text-base text-[var(--text-secondary)]">
                  ({lowStockProducts.length} {en ? 'stock ≤ 5' : 'tồn ≤ 5'})
                </span>
              </div>
            </div>
            <div className="p-5 bg-[var(--bg-card)] border border-[var(--border-soft)]">
              <div className="text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
                {en ? 'New Feedback / AI Chat' : 'Phản hồi / Chat AI mới'}
              </div>
              <div className="font-display text-3xl font-semibold mt-1">{openFeedbacks}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="p-5 bg-[var(--bg-card)] border border-[var(--border-soft)] space-y-3">
              <div className="flex items-center justify-between border-b border-[var(--border-soft)] pb-2">
                <h2 className="font-display text-xl font-semibold">{en ? 'Recent Orders' : 'Đơn hàng gần nhất'}</h2>
                <button type="button" onClick={() => setTab('orders')} className="text-xs underline">
                  {en ? 'View all' : 'Xem tất cả'}
                </button>
              </div>
              {orders.slice(0, 4).map((o) => (
                <div key={o.id} className="flex items-center justify-between text-xs py-2 border-b border-[var(--border-soft)] last:border-0">
                  <div>
                    <div className="font-semibold">#{o.id} - {o.customerName}</div>
                    <div className="text-[11px] text-[var(--text-secondary)]">
                      {o.items.length} {en ? 'items' : 'sản phẩm'} - {o.paymentMethod}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold tabular-nums">{formatVND(o.total)}</div>
                    <div className="text-[10px] uppercase text-[var(--accent-muted)]">{statusLabel(o.status)}</div>
                  </div>
                </div>
              ))}
            </div>

            <div className="p-5 bg-[var(--bg-card)] border border-[var(--border-soft)] space-y-3">
              <div className="flex items-center justify-between border-b border-[var(--border-soft)] pb-2">
                <h2 className="font-display text-xl font-semibold">
                  {en ? 'AI Chatbox Requests & New Reviews' : 'Yêu cầu từ Chatbox AI & Đánh giá mới'}
                </h2>
                <button type="button" onClick={() => setTab('feedback')} className="text-xs underline">
                  {en ? 'Handle now' : 'Xử lý ngay'}
                </button>
              </div>
              {feedbacks.slice(0, 4).map((f) => (
                <div key={f.id} className="text-xs py-2 border-b border-[var(--border-soft)] last:border-0 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">{f.customerName}</span>
                    <span className="text-[10px] uppercase px-2 py-0.5 bg-[var(--bg-elevated)] border border-[var(--border-soft)]">
                      {f.type === 'chat_escalation' ? `AI → ${f.channel.toUpperCase()}` : `${en ? 'Review' : 'Đánh giá'} ${f.rating}★`}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--text-secondary)] line-clamp-2">{f.message}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PRODUCTS CRUD */}
      {tab === 'products' && (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <p className="text-xs text-[var(--text-secondary)]">
              {en
                ? 'Add new items, adjust pricing/stock, or hide/delete products (synced live with the storefront).'
                : 'Thêm mới, điều chỉnh giá, tồn kho hoặc ẩn/xóa sản phẩm (đồng bộ trực tiếp với Cửa hàng).'}
            </p>
            <button type="button" onClick={() => setShowAddForm((v) => !v)} className="btn-solid px-4 py-2 text-xs">
              {showAddForm ? (en ? 'Close Form' : 'Đóng biểu mẫu') : en ? '+ Add New Product' : '+ Thêm sản phẩm mới'}
            </button>
          </div>

          {showAddForm && (
            <form onSubmit={handleCreateProduct} className="p-5 bg-[var(--bg-card)] border border-[var(--accent-warm)] grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="block font-semibold mb-1">{en ? 'Product Name *' : 'Tên sản phẩm *'}</label>
                <input
                  required
                  value={newProd.name}
                  onChange={(e) => setNewProd({ ...newProd, name: e.target.value })}
                  placeholder={en ? 'e.g. Polaris Sterling Necklace' : 'VD: Dây chuyền Sao Bắc Đẩu'}
                  className="w-full px-3 py-2 bg-[var(--bg-page)] border border-[var(--border-soft)]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">{en ? 'Category *' : 'Danh mục *'}</label>
                <select
                  value={newProd.category}
                  onChange={(e) => setNewProd({ ...newProd, category: e.target.value as CategoryId })}
                  className="w-full px-3 py-2 bg-[var(--bg-page)] border border-[var(--border-soft)]"
                >
                  <option value="necklaces">{en ? 'Necklaces' : 'Vòng cổ'}</option>
                  <option value="bracelets">{en ? 'Bracelets' : 'Vòng tay'}</option>
                  <option value="rings">{en ? 'Rings' : 'Nhẫn'}</option>
                  <option value="earrings">{en ? 'Earrings' : 'Khuyên tai'}</option>
                  <option value="sets">{en ? 'Jewelry Sets' : 'Trang sức theo bộ'}</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">{en ? 'Price (VND) *' : 'Giá bán (VNĐ) *'}</label>
                <input
                  type="number"
                  min={10000}
                  step={1000}
                  required
                  value={newProd.price}
                  onChange={(e) => setNewProd({ ...newProd, price: Number(e.target.value) })}
                  className="w-full px-3 py-2 bg-[var(--bg-page)] border border-[var(--border-soft)]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">{en ? 'Stock' : 'Tồn kho'}</label>
                <input
                  type="number"
                  min={0}
                  value={newProd.stock}
                  onChange={(e) => setNewProd({ ...newProd, stock: Number(e.target.value) })}
                  className="w-full px-3 py-2 bg-[var(--bg-page)] border border-[var(--border-soft)]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">{en ? 'Badge' : 'Nhãn nổi bật'}</label>
                <input
                  value={newProd.badge}
                  onChange={(e) => setNewProd({ ...newProd, badge: e.target.value })}
                  placeholder={en ? 'New / Best Seller / Handcrafted' : 'Mới / Best Seller / Thủ công'}
                  className="w-full px-3 py-2 bg-[var(--bg-page)] border border-[var(--border-soft)]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">{en ? 'Product Image' : 'Hình ảnh sản phẩm'}</label>
                <div className="flex items-center gap-1.5">
                  <img
                    src={newProd.image || '/astrix-sample-images/products/1_main.jpg'}
                    alt=""
                    className="w-9 h-9 object-cover border border-[var(--border-soft)] shrink-0 bg-[var(--bg-elevated)]"
                  />
                  <input
                    value={newProd.image}
                    onChange={(e) => setNewProd({ ...newProd, image: e.target.value })}
                    className="flex-1 min-w-0 px-3 py-2 bg-[var(--bg-page)] border border-[var(--border-soft)]"
                  />
                  <label className="btn-outline px-2.5 py-2 text-[11px] cursor-pointer shrink-0">
                    {uploadingField === 'image' ? (en ? 'Uploading...' : 'Đang tải...') : en ? 'Import' : 'Import ảnh'}
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp"
                      className="sr-only"
                      disabled={uploadingField !== null}
                      onChange={(e) => {
                        void handleUploadNewProdFile(e.target.files?.[0], 'image');
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>
                <p className="text-[10px] text-[var(--text-secondary)] mt-1">
                  {en ? 'Formats: JPG, PNG, WEBP · Max 5MB (1:1 ratio recommended)' : 'Định dạng: JPG, PNG, WEBP · Tối đa 5MB (khuyến nghị tỷ lệ 1:1)'}
                </p>
              </div>
              <div className="md:col-span-2">
                <label className="block font-semibold mb-1">{en ? 'Short Description' : 'Mô tả ngắn'}</label>
                <input
                  value={newProd.shortDesc}
                  onChange={(e) => setNewProd({ ...newProd, shortDesc: e.target.value })}
                  placeholder={en ? 'Brief description of material and design...' : 'Mô tả ngắn gọn chất liệu và thiết kế...'}
                  className="w-full px-3 py-2 bg-[var(--bg-page)] border border-[var(--border-soft)]"
                />
              </div>
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="font-semibold">{en ? 'Hover Image (On-Body)' : 'Ảnh khi đeo (Hover)'}</label>
                  <label className="flex items-center gap-1.5 text-[11px] font-medium cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={newProd.hasHoverImage}
                      onChange={(e) => setNewProd({ ...newProd, hasHoverImage: e.target.checked })}
                      className="accent-[var(--accent-warm)]"
                    />
                    <span>{en ? 'Use hover image' : 'Có ảnh hover'}</span>
                  </label>
                </div>
                {newProd.hasHoverImage && (
                  <>
                    <div className="flex items-center gap-1.5">
                      <img
                        src={newProd.hoverImage || newProd.image || '/astrix-sample-images/products/1_hover.jpg'}
                        alt=""
                        className="w-9 h-9 object-cover border border-[var(--border-soft)] shrink-0 bg-[var(--bg-elevated)]"
                      />
                      <input
                        value={newProd.hoverImage}
                        onChange={(e) => setNewProd({ ...newProd, hoverImage: e.target.value })}
                        placeholder={en ? 'Hover image URL...' : 'URL ảnh khi đeo...'}
                        className="flex-1 min-w-0 px-3 py-2 bg-[var(--bg-page)] border border-[var(--border-soft)]"
                      />
                      <label className="btn-outline px-2.5 py-2 text-[11px] cursor-pointer shrink-0">
                        {uploadingField === 'hoverImage' ? (en ? 'Uploading...' : 'Đang tải...') : en ? 'Import' : 'Import ảnh'}
                        <input
                          type="file"
                          accept=".jpg,.jpeg,.png,.webp"
                          className="sr-only"
                          disabled={uploadingField !== null}
                          onChange={(e) => {
                            void handleUploadNewProdFile(e.target.files?.[0], 'hoverImage');
                            e.target.value = '';
                          }}
                        />
                      </label>
                    </div>
                    <p className="text-[10px] text-[var(--text-secondary)] mt-1">
                      {en ? 'Formats: JPG, PNG, WEBP · Max 5MB' : 'Định dạng: JPG, PNG, WEBP · Tối đa 5MB'}
                    </p>
                  </>
                )}
              </div>
              <div>
                <label className="block font-semibold mb-1">{en ? '3D Model File (Studio 3D)' : 'File mô hình 3D (Studio 3D)'}</label>
                <div className="flex items-center gap-1.5">
                  <input
                    value={newProd.model3dUrl}
                    onChange={(e) => setNewProd({ ...newProd, model3dUrl: e.target.value })}
                    placeholder={en ? 'Upload .glb / .gltf or paste URL...' : 'Tải lên file .glb / .gltf hoặc dán URL...'}
                    className="flex-1 min-w-0 px-3 py-2 bg-[var(--bg-page)] border border-[var(--border-soft)]"
                  />
                  <label className="btn-outline px-2.5 py-2 text-[11px] cursor-pointer shrink-0">
                    {uploadingField === 'model3d' ? (en ? 'Uploading...' : 'Đang tải...') : en ? 'Import 3D' : 'Import 3D'}
                    <input
                      type="file"
                      accept=".glb,.gltf"
                      className="sr-only"
                      disabled={uploadingField !== null}
                      onChange={(e) => {
                        void handleUploadNewProdFile(e.target.files?.[0], 'model3d');
                        e.target.value = '';
                      }}
                    />
                  </label>
                  {newProd.model3dUrl && (
                    <button
                      type="button"
                      onClick={() => setNewProd({ ...newProd, model3dUrl: '' })}
                      className="px-2 py-2 border border-[var(--border-soft)] text-[11px] text-[var(--accent-crimson)]"
                    >
                      ×
                    </button>
                  )}
                </div>
                <p className="text-[10px] text-[var(--text-secondary)] mt-1">
                  {en
                    ? 'Formats: .GLB (recommended) or .GLTF · Max 15MB · Syncs directly to Studio 3D'
                    : 'Định dạng: .GLB (khuyến nghị) hoặc .GLTF · Tối đa 15MB · Tự động cập nhật lên Studio 3D'}
                </p>
              </div>
              <div className="flex flex-col justify-center gap-1">
                <label className="flex items-center gap-1.5 font-medium">
                  <input
                    type="checkbox"
                    checked={newProd.charmSupported}
                    onChange={(e) => setNewProd({ ...newProd, charmSupported: e.target.checked })}
                  />
                  {en ? '3D Charm Support' : 'Phối charm 3D'}
                </label>
                <span className="text-[10px] text-[var(--text-secondary)]">
                  {en
                    ? 'Enables charm customization on product page; upload a .glb/.gltf file to render a custom 3D mesh in Studio 3D.'
                    : 'Chỉ bật nút phối charm; muốn hiển thị hình 3D riêng trên Studio 3D cần tải file .glb/.gltf ở ô bên cạnh.'}
                </span>
              </div>
              <div className="md:col-span-3 flex justify-end">
                <button type="submit" disabled={uploadingField !== null} className="btn-solid px-6 py-2 text-xs">
                  {uploadingField !== null ? (en ? 'Uploading...' : 'Đang tải tệp...') : en ? 'Save Product' : 'Lưu sản phẩm'}
                </button>
              </div>
            </form>
          )}

          <div className="overflow-x-auto bg-[var(--bg-card)] border border-[var(--border-soft)]">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--bg-elevated)] border-b border-[var(--border-soft)] uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="p-3">{en ? 'Order' : 'Thứ tự'}</th>
                  <th className="p-3">{en ? 'Product' : 'Sản phẩm'}</th>
                  <th className="p-3">{en ? 'Category' : 'Danh mục'}</th>
                  <th className="p-3">{en ? 'Price / Quick Sale' : 'Giá bán / Giảm nhanh'}</th>
                  <th className="p-3">{en ? 'Stock' : 'Tồn kho'}</th>
                  <th className="p-3">{en ? 'Status' : 'Trạng thái'}</th>
                  <th className="p-3 text-right">{en ? 'Actions' : 'Thao tác'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-soft)]">
                {products.map((p, idx) => (
                  <tr key={p.id}>
                    <td className="p-3 whitespace-nowrap">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleReorderProduct(p.id, 'top')}
                          title={en ? 'Move to top' : 'Đưa lên đầu'}
                          className="px-1.5 py-0.5 border border-[var(--border-soft)] text-[10px] disabled:opacity-30"
                        >
                          {en ? 'Top' : 'Đầu'}
                        </button>
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleReorderProduct(p.id, 'up')}
                          title={en ? 'Move up' : 'Lên'}
                          className="px-1.5 py-0.5 border border-[var(--border-soft)] text-[10px] disabled:opacity-30"
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          disabled={idx === products.length - 1}
                          onClick={() => handleReorderProduct(p.id, 'down')}
                          title={en ? 'Move down' : 'Xuống'}
                          className="px-1.5 py-0.5 border border-[var(--border-soft)] text-[10px] disabled:opacity-30"
                        >
                          ↓
                        </button>
                      </div>
                    </td>
                    <td className="p-3 flex items-center gap-3">
                      <img src={p.image} alt={p.name} className="w-11 h-11 object-cover border border-[var(--border-soft)] shrink-0" />
                      <div>
                        <div className="font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                          <span>{p.name}</span>
                          {p.model3dUrl && (
                            <span className="px-1.5 py-0.5 text-[9px] font-bold uppercase border border-[var(--accent-warm)] text-[var(--text-primary)]">
                              3D
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-[var(--text-secondary)]">
                          {p.sku} - {p.badge} - ★ {p.rating} ({p.reviewCount})
                        </div>
                        <label className="inline-block mt-1 text-[10px] underline cursor-pointer text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
                          {uploadingField === `row-3d-${p.id}`
                            ? en ? 'Uploading 3D...' : 'Đang tải 3D...'
                            : p.model3dUrl
                              ? en ? 'Replace 3D (.glb)' : 'Đổi file 3D (.glb)'
                              : en ? '+ Upload 3D (.glb)' : '+ Tải file 3D (.glb)'}
                          <input
                            type="file"
                            accept=".glb,.gltf"
                            className="sr-only"
                            disabled={uploadingField !== null}
                            onChange={(e) => {
                              void handleUploadExistingModel3d(p.id, e.target.files?.[0]);
                              e.target.value = '';
                            }}
                          />
                        </label>
                      </div>
                    </td>
                    <td className="p-3">{p.categoryLabel}</td>
                    <td className="p-3 space-y-1">
                      <div className="flex items-center gap-1.5">
                        <input
                          key={`${p.id}-price-${p.price}`}
                          type="number"
                          min={1000}
                          step={1000}
                          defaultValue={p.price}
                          onBlur={(e) => {
                            const val = Number(e.target.value);
                            if (val > 0 && val !== p.price) void handleUpdateProduct(p.id, { price: val });
                          }}
                          className="w-24 px-2 py-1 bg-[var(--bg-page)] border border-[var(--border-soft)] tabular-nums"
                        />
                        {p.originalPrice && p.originalPrice > p.price && (
                          <span className="text-[10px] line-through text-[var(--text-secondary)]">
                            {formatVND(p.originalPrice)}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        {[10, 20].map((pct) => (
                          <button
                            key={pct}
                            type="button"
                            onClick={() => {
                              const base = p.originalPrice && p.originalPrice > p.price ? p.originalPrice : p.price;
                              const salePrice = Math.round((base * (100 - pct)) / 100 / 1000) * 1000;
                              void handleUpdateProduct(p.id, {
                                originalPrice: base,
                                price: salePrice,
                                badge: `-${pct}%`
                              });
                            }}
                            className="px-1.5 py-0.5 border border-[var(--border-soft)] bg-[var(--bg-page)] text-[10px] hover:border-[var(--accent-warm)]"
                          >
                            -{pct}%
                          </button>
                        ))}
                        {p.originalPrice && (
                          <button
                            type="button"
                            onClick={() =>
                              void handleUpdateProduct(p.id, {
                                price: p.originalPrice,
                                clearOriginalPrice: true,
                                badge: 'Bạc 925'
                              })
                            }
                            className="px-1.5 py-0.5 border border-[var(--border-soft)] text-[10px] text-[var(--text-secondary)] hover:underline"
                          >
                            {en ? 'Clear sale' : 'Bỏ sale'}
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="p-3">
                      <input
                        key={`${p.id}-stock-${p.stock}`}
                        type="number"
                        min={0}
                        defaultValue={p.stock}
                        onBlur={(e) => {
                          const val = Number(e.target.value);
                          if (val >= 0 && val !== p.stock) void handleUpdateProduct(p.id, { stock: val });
                        }}
                        className="w-16 px-2 py-1 bg-[var(--bg-page)] border border-[var(--border-soft)] tabular-nums"
                      />
                    </td>
                    <td className="p-3">
                      <button
                        type="button"
                        onClick={() => handleUpdateProduct(p.id, { active: !p.active })}
                        className={`px-2.5 py-1 text-[10px] font-semibold uppercase border ${
                          p.active
                            ? 'bg-emerald-500/15 border-emerald-600/40 text-[var(--accent-success)]'
                            : 'bg-[var(--bg-elevated)] border-[var(--border-soft)] text-[var(--text-secondary)]'
                        }`}
                      >
                        {p.active ? (en ? 'Active' : 'Đang bán') : en ? 'Hidden' : 'Đang ẩn'}
                      </button>
                    </td>
                    <td className="p-3 text-right space-x-2">
                      <Link href={`/product?id=${p.id}`} className="text-[11px] underline text-[var(--text-secondary)]">
                        {en ? 'View' : 'Xem'}
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleDeleteProduct(p.id, p.name)}
                        className="text-[11px] text-[var(--accent-crimson)] hover:underline"
                      >
                        {en ? 'Delete' : 'Xóa'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: ORDERS */}
      {tab === 'orders' && (
        <div className="space-y-4">
          {orders.map((o) => {
            const isPaid = o.status !== 'cancelled' && (o.paymentStatus === 'paid' || o.status === 'delivered');
            const isCancelled = o.status === 'cancelled';
            return (
              <div key={o.id} className="p-5 bg-[var(--bg-card)] border border-[var(--border-soft)] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-soft)] pb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-sm">{en ? `Order #${o.id}` : `Đơn #${o.id}`}</span>
                    <span className="text-xs text-[var(--text-secondary)]">
                      {new Date(o.createdAt).toLocaleString(en ? 'en-US' : 'vi-VN')} - {o.paymentMethod}
                    </span>
                    <span
                      className={`px-2 py-0.5 text-[10px] font-semibold uppercase border ${
                        isCancelled
                          ? 'bg-[var(--accent-crimson-soft)] border-[var(--accent-crimson)] text-[var(--accent-crimson-dark)]'
                          : isPaid
                            ? 'bg-emerald-500/15 border-emerald-600/40 text-[var(--accent-success)] dark:text-emerald-300'
                            : 'bg-amber-500/15 border-amber-600/40 text-[var(--accent-star)] dark:text-amber-300'
                      }`}
                    >
                      {isCancelled
                        ? en ? 'Cancelled' : 'Đã hủy'
                        : isPaid
                          ? en ? 'Paid' : 'Đã chuyển'
                          : en ? 'Awaiting Payment' : 'Chờ thanh toán'}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-xl font-semibold tabular-nums">{formatVND(o.total)}</span>
                    {!isCancelled && !isPaid && (
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await fetch(`/api/orders/${o.id}`, {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ paymentStatus: 'paid' })
                          });
                          const data = await res.json();
                          if (data.ok) {
                            setOrders((prev) => prev.map((ord) => (ord.id === o.id ? data.order : ord)));
                            flashNotice(en ? `Marked order #${o.id} as paid.` : `Đã xác nhận thanh toán đơn #${o.id}.`);
                          }
                        }}
                        className="px-2.5 py-1.5 text-[11px] font-semibold border border-emerald-600/40 bg-emerald-500/10 text-[var(--accent-success)] hover:bg-emerald-500/20"
                      >
                        {en ? 'Mark Paid' : 'Xác nhận đã chuyển'}
                      </button>
                    )}
                    <select
                      value={o.status}
                      onChange={(e) => handleUpdateOrderStatus(o.id, e.target.value as OrderStatus)}
                      className="px-3 py-1.5 text-xs bg-[var(--bg-page)] border border-[var(--accent-warm)] font-semibold"
                    >
                      {(Object.keys(ORDER_STATUS_LABELS) as OrderStatus[]).map((st) => (
                        <option key={st} value={st}>{statusLabel(st)}</option>
                      ))}
                    </select>
                  </div>
                </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="space-y-1">
                  <div><strong>{en ? 'Customer:' : 'Khách hàng:'}</strong> {o.customerName}, {o.phone}</div>
                  <div><strong>{en ? 'Address:' : 'Địa chỉ:'}</strong> {o.address}</div>
                  {o.giftNote && <div><strong>{en ? 'Gift note:' : 'Ghi thiệp:'}</strong> &ldquo;{o.giftNote}&rdquo;</div>}
                </div>
                <div className="space-y-1">
                  {o.items.map((it, idx) => (
                    <div key={`${it.id}-${idx}`} className="flex justify-between">
                      <span>
                        {it.name} ({it.material}, {it.size}
                        {it.engraving ? `, ${en ? 'Engraving' : 'Khắc'} "${it.engraving}"` : ''}
                        {it.charmNames?.length ? `, +${it.charmNames.join(', ')}` : ''}) ×{it.qty}
                      </span>
                      <span className="tabular-nums">{formatVND(it.price * it.qty)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            );
          })}
        </div>
      )}

      {/* TAB 4: FEEDBACK & AI CHAT ESCALATIONS */}
      {tab === 'feedback' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'all', label: en ? 'All' : 'Tất cả' },
              { id: 'chat_escalation', label: en ? 'AI Chatbox Requests' : 'Yêu cầu từ Chatbox AI' },
              { id: 'review', label: en ? 'Product Reviews' : 'Đánh giá sản phẩm' }
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFbFilter(f.id as typeof fbFilter)}
                className={`px-3 py-1.5 text-xs border ${
                  fbFilter === f.id
                    ? 'bg-[var(--accent-warm)] text-[var(--on-accent)] border-[var(--accent-warm)]'
                    : 'bg-[var(--bg-card)] border-[var(--border-soft)]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {filteredFeedbacks.map((fb) => (
            <div key={fb.id} className="p-5 bg-[var(--bg-card)] border border-[var(--border-soft)] space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm">{fb.customerName}</span>
                  {fb.contact && <span className="text-[var(--text-secondary)]">({fb.contact})</span>}
                  <span className="px-2 py-0.5 text-[10px] uppercase bg-[var(--bg-elevated)] border border-[var(--border-soft)]">
                    {fb.type === 'chat_escalation'
                      ? `AI → ${fb.channel.toUpperCase()}`
                      : `${fb.rating || 5}★ - ${fb.productName || (en ? 'Product' : 'Sản phẩm')}`}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 text-[10px] rounded-[2px] bg-[var(--bg-elevated)] text-[var(--accent-muted)] font-semibold">
                    {en ? 'Status:' : 'Trạng thái:'}{' '}
                    {fb.status === 'open'
                      ? en ? 'Open' : 'Chờ xử lý'
                      : fb.status === 'replied'
                        ? en ? 'Replied' : 'Đã phản hồi'
                        : fb.status === 'hidden'
                          ? en ? 'Hidden' : 'Đang ẩn'
                          : en ? 'Resolved' : 'Đã xong'}
                  </span>
                  {fb.status !== 'hidden' && (
                    <button
                      type="button"
                      onClick={() => handleUpdateFeedback(fb.id, { status: fb.status === 'resolved' ? 'open' : 'resolved' })}
                      className="px-2.5 py-1 border border-[var(--border-soft)] bg-[var(--bg-page)] hover:border-[var(--accent-warm)] font-medium"
                    >
                      {fb.status === 'resolved' ? (en ? 'Reopen' : 'Mở lại') : en ? 'Mark resolved' : 'Đánh dấu xong'}
                    </button>
                  )}
                  {fb.type === 'review' && (
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateFeedback(fb.id, {
                          status: fb.status === 'hidden' ? (fb.adminReply ? 'replied' : 'open') : 'hidden'
                        })
                      }
                      className="px-2.5 py-1 border border-[var(--border-soft)] bg-[var(--bg-page)] hover:border-[var(--accent-warm)]"
                    >
                      {fb.status === 'hidden' ? (en ? 'Unhide' : 'Hiện lại') : en ? 'Hide review' : 'Ẩn review'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDeleteFeedback(fb.id)}
                    className="px-2.5 py-1 border border-[var(--border-soft)] text-[var(--accent-crimson)]"
                  >
                    {en ? 'Delete' : 'Xóa'}
                  </button>
                </div>
              </div>

              <p className="text-[var(--text-primary)] leading-relaxed">{fb.message}</p>

              {fb.adminReply && (
                <div className="p-3 bg-[var(--bg-elevated)] border-l-2 border-[var(--accent-warm)]">
                  <strong>{en ? 'ASTRIX Reply:' : 'Phản hồi ASTRIX:'}</strong> {fb.adminReply}
                </div>
              )}

              <div className="flex gap-2">
                <input
                  type="text"
                  value={replyDrafts[fb.id] ?? ''}
                  onChange={(e) => setReplyDrafts({ ...replyDrafts, [fb.id]: e.target.value })}
                  placeholder={en ? 'Enter admin reply...' : 'Nhập câu trả lời của Admin...'}
                  className="flex-1 px-3 py-1.5 bg-[var(--bg-page)] border border-[var(--border-soft)]"
                />
                <button
                  type="button"
                  onClick={async () => {
                    const txt = (replyDrafts[fb.id] || '').trim();
                    if (!txt) return;
                    const ok = await handleUpdateFeedback(fb.id, { adminReply: txt, status: 'replied' });
                    if (ok) {
                      setReplyDrafts({ ...replyDrafts, [fb.id]: '' });
                    }
                  }}
                  className="btn-solid px-4 py-1.5 text-xs"
                >
                  {en ? 'Send Reply' : 'Gửi trả lời'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB CUSTOMERS & CSV EXPORT */}
      {tab === 'customers' && (() => {
        type CustomerAccountingStatus = 'paid' | 'pending' | 'mixed' | 'cancelled';
        const customerMap = new Map<
          string,
          {
            name: string;
            phone: string;
            email: string;
            address: string;
            orderCount: number;
            paidTotal: number;
            pendingTotal: number;
            cancelledTotal: number;
            items: string[];
          }
        >();

        const getOrderAccountingState = (o: OrderRecord): 'paid' | 'pending' | 'cancelled' => {
          if (o.status === 'cancelled') return 'cancelled';
          if (o.paymentStatus === 'paid' || o.status === 'delivered') return 'paid';
          return 'pending';
        };

        for (const o of orders) {
          const key = o.phone.replace(/\s+/g, '') || o.customerName;
          const prev = customerMap.get(key) || {
            name: o.customerName,
            phone: o.phone,
            email: o.email || '',
            address: o.address,
            orderCount: 0,
            paidTotal: 0,
            pendingTotal: 0,
            cancelledTotal: 0,
            items: []
          };
          const state = getOrderAccountingState(o);
          prev.orderCount += 1;
          if (state === 'paid') prev.paidTotal += o.total;
          else if (state === 'pending') prev.pendingTotal += o.total;
          else prev.cancelledTotal += o.total;

          for (const it of o.items) {
            prev.items.push(`${it.name} (x${it.qty})`);
          }
          customerMap.set(key, prev);
        }

        const customers = Array.from(customerMap.values()).map((c) => {
          let accountingStatus: CustomerAccountingStatus = 'cancelled';
          if (c.paidTotal > 0 && c.pendingTotal > 0) accountingStatus = 'mixed';
          else if (c.paidTotal > 0) accountingStatus = 'paid';
          else if (c.pendingTotal > 0) accountingStatus = 'pending';
          return { ...c, accountingStatus };
        });

        const totalPaidAll = customers.reduce((s, c) => s + c.paidTotal, 0);
        const totalPendingAll = customers.reduce((s, c) => s + c.pendingTotal, 0);
        const totalCancelledAll = customers.reduce((s, c) => s + c.cancelledTotal, 0);

        const getStatusBadge = (st: CustomerAccountingStatus) => {
          if (st === 'paid') {
            return {
              label: en ? 'Paid' : 'Đã chuyển',
              cls: 'bg-emerald-500/15 border-emerald-600/40 text-[var(--accent-success)]'
            };
          }
          if (st === 'pending') {
            return {
              label: en ? 'Awaiting Payment' : 'Chờ thanh toán',
              cls: 'bg-amber-500/15 border-amber-600/40 text-[var(--accent-star)]'
            };
          }
          if (st === 'mixed') {
            return {
              label: en ? 'Paid + Awaiting' : 'Đã chuyển + Chờ TT',
              cls: 'bg-sky-500/15 border-sky-600/40 text-sky-700 dark:text-sky-300'
            };
          }
          return {
            label: en ? 'Cancelled' : 'Đã hủy',
            cls: 'bg-[var(--accent-crimson-soft)] border-[var(--accent-crimson)] text-[var(--accent-crimson-dark)]'
          };
        };

        const exportCsv = (filename: string, headers: string[], rows: (string | number)[][]) => {
          const escapeCell = (val: string | number) => {
            const raw = String(val);
            const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
            return `"${safe.replace(/"/g, '""')}"`;
          };
          const csv = [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');
          const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = filename;
          a.click();
          URL.revokeObjectURL(url);
        };

        return (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-4 bg-[var(--bg-card)] border border-[var(--border-soft)]">
                <div className="text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">
                  {en ? 'Paid (Counted as Revenue)' : 'Đã chuyển (Tính doanh thu)'}
                </div>
                <div className="font-display text-xl font-semibold text-[var(--accent-success)] mt-1 tabular-nums">
                  {formatVND(totalPaidAll)}
                </div>
              </div>
              <div className="p-4 bg-[var(--bg-card)] border border-[var(--border-soft)]">
                <div className="text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">
                  {en ? 'Awaiting Payment (Not in Revenue)' : 'Chờ thanh toán (Chưa tính doanh thu)'}
                </div>
                <div className="font-display text-xl font-semibold text-[var(--accent-star)] mt-1 tabular-nums">
                  {formatVND(totalPendingAll)}
                </div>
              </div>
              <div className="p-4 bg-[var(--bg-card)] border border-[var(--border-soft)]">
                <div className="text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">
                  {en ? 'Cancelled Orders (Excluded)' : 'Đơn đã hủy (Không tính)'}
                </div>
                <div className="font-display text-xl font-semibold text-[var(--text-secondary)] mt-1 tabular-nums">
                  {formatVND(totalCancelledAll)}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-[var(--text-secondary)]">
                {en
                  ? 'Only "Paid" orders are counted toward realized revenue. Awaiting Payment and Cancelled orders are separated for accurate accounting.'
                  : 'Chỉ các đơn "Đã chuyển" mới tính vào doanh thu thực tế; đơn "Chờ thanh toán" và "Đã hủy" được tách riêng để kế toán đối soát chính xác.'}
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    exportCsv(
                      `astrix-${en ? 'customers' : 'khach-hang'}-${new Date().toISOString().slice(0, 10)}.csv`,
                      en
                        ? [
                            'Customer',
                            'Phone',
                            'Email',
                            'Address',
                            'Payment Status',
                            'Orders',
                            'Paid Revenue (VND)',
                            'Awaiting Payment (VND)',
                            'Cancelled (VND)',
                            'Ordered Items'
                          ]
                        : [
                            'Khách hàng',
                            'SĐT',
                            'Email',
                            'Địa chỉ',
                            'Trạng thái',
                            'Số đơn',
                            'Đã chuyển - Doanh thu (VND)',
                            'Chờ thanh toán (VND)',
                            'Đã hủy (VND)',
                            'Sản phẩm đã đặt'
                          ],
                      customers.map((c) => [
                        c.name,
                        c.phone,
                        c.email,
                        c.address,
                        getStatusBadge(c.accountingStatus).label,
                        c.orderCount,
                        c.paidTotal,
                        c.pendingTotal,
                        c.cancelledTotal,
                        c.items.join('; ')
                      ])
                    )
                  }
                  className="btn-solid px-4 py-2 text-xs"
                >
                  {en ? 'Export Customers CSV (Google Sheets)' : 'Xuất CSV Khách hàng (Google Sheets)'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportCsv(
                      `astrix-${en ? 'orders' : 'don-hang'}-${new Date().toISOString().slice(0, 10)}.csv`,
                      en
                        ? ['Order ID', 'Date', 'Customer', 'Phone', 'Address', 'Payment Method', 'Payment Status', 'Total (VND)', 'Order Status', 'Items']
                        : ['Mã đơn', 'Ngày đặt', 'Khách hàng', 'SĐT', 'Địa chỉ', 'Phương thức', 'Trạng thái thanh toán', 'Tổng tiền (VND)', 'Trạng thái giao hàng', 'Chi tiết món'],
                      orders.map((o) => {
                        const st = getOrderAccountingState(o);
                        const payLabel =
                          st === 'paid'
                            ? en ? 'Paid' : 'Đã chuyển'
                            : st === 'pending'
                              ? en ? 'Awaiting Payment' : 'Chờ thanh toán'
                              : en ? 'Cancelled' : 'Đã hủy';
                        return [
                          o.id,
                          new Date(o.createdAt).toLocaleString(en ? 'en-US' : 'vi-VN'),
                          o.customerName,
                          o.phone,
                          o.address,
                          o.paymentMethod,
                          payLabel,
                          o.total,
                          statusLabel(o.status),
                          o.items.map((i) => `${i.name} x${i.qty}`).join('; ')
                        ];
                      })
                    )
                  }
                  className="btn-outline px-4 py-2 text-xs"
                >
                  {en ? 'Export Orders CSV' : 'Xuất CSV Đơn hàng'}
                </button>
              </div>
            </div>

            <div className="overflow-x-auto bg-[var(--bg-card)] border border-[var(--border-soft)]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[var(--bg-elevated)] border-b border-[var(--border-soft)] uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="p-3">{en ? 'Customer' : 'Khách hàng'}</th>
                    <th className="p-3">{en ? 'Contact' : 'Liên hệ'}</th>
                    <th className="p-3">{en ? 'Status' : 'Trạng thái'}</th>
                    <th className="p-3">{en ? 'Orders' : 'Số đơn'}</th>
                    <th className="p-3">{en ? 'Paid (Revenue)' : 'Đã chuyển (Doanh thu)'}</th>
                    <th className="p-3">{en ? 'Ordered Items' : 'Sản phẩm đã đặt'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-soft)]">
                  {customers.map((c, idx) => {
                    const badge = getStatusBadge(c.accountingStatus);
                    return (
                      <tr key={`${c.phone}-${idx}`}>
                        <td className="p-3 font-semibold">{c.name}</td>
                        <td className="p-3 text-[var(--text-secondary)]">
                          <div>{c.phone}</div>
                          {c.email && <div className="text-[11px]">{c.email}</div>}
                        </td>
                        <td className="p-3 whitespace-nowrap">
                          <span className={`inline-block px-2 py-0.5 text-[10px] font-semibold border ${badge.cls}`}>
                            {badge.label}
                          </span>
                        </td>
                        <td className="p-3 tabular-nums">{c.orderCount}</td>
                        <td className="p-3">
                          <div className="price-text">{formatVND(c.paidTotal)}</div>
                          {c.pendingTotal > 0 && (
                            <div className="text-[10px] text-[var(--accent-star)] tabular-nums">
                              {en ? 'Pending:' : 'Chờ TT:'} {formatVND(c.pendingTotal)}
                            </div>
                          )}
                          {c.cancelledTotal > 0 && c.paidTotal === 0 && c.pendingTotal === 0 && (
                            <div className="text-[10px] text-[var(--text-secondary)] tabular-nums">
                              {en ? 'Cancelled:' : 'Đã hủy:'} {formatVND(c.cancelledTotal)}
                            </div>
                          )}
                        </td>
                        <td className="p-3 text-[11px] text-[var(--text-secondary)] max-w-xs truncate">{c.items.join(', ')}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        );
      })()}

      {/* TAB VOUCHERS */}
      {tab === 'vouchers' && (
        <div className="space-y-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (newVoucher.scope === 'product' && newVoucher.targetProductIds.length === 0) {
                flashNotice(en ? 'Please select at least 1 product for this voucher.' : 'Vui lòng chọn ít nhất 1 sản phẩm áp dụng mã giảm giá.');
                return;
              }
              try {
                const res = await fetch('/api/vouchers', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ action: 'create', ...newVoucher })
                });
                const data = await res.json();
                if (data.ok) {
                  setVouchers(data.vouchers);
                  setNewVoucher({
                    code: '',
                    scope: 'all',
                    targetCategory: 'rings',
                    targetProductIds: [],
                    type: 'percent',
                    value: 10,
                    minOrder: 300000,
                    note: ''
                  });
                  flashNotice(en ? 'Voucher saved.' : 'Đã lưu mã voucher.');
                } else {
                  flashNotice(data.message || (en ? 'Unable to save voucher.' : 'Không thể lưu voucher.'));
                }
              } catch {
                flashNotice(en ? 'Connection error while saving voucher.' : 'Lỗi kết nối khi lưu voucher.');
              }
            }}
            className="p-5 bg-[var(--bg-card)] border border-[var(--border-soft)] space-y-4 text-xs"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-3 items-end">
              <div>
                <label className="block font-semibold mb-1">{en ? 'Voucher Code *' : 'Mã Voucher *'}</label>
                <input
                  required
                  value={newVoucher.code}
                  onChange={(e) => setNewVoucher({ ...newVoucher, code: e.target.value.toUpperCase() })}
                  placeholder={en ? 'e.g. NOELRING20' : 'VD: NOELRING20'}
                  className="w-full px-3 py-2 bg-[var(--bg-page)] border border-[var(--border-soft)] uppercase"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">{en ? 'Scope' : 'Phạm vi áp dụng'}</label>
                <select
                  value={newVoucher.scope}
                  onChange={(e) => setNewVoucher({ ...newVoucher, scope: e.target.value as VoucherScope })}
                  className="w-full px-3 py-2 bg-[var(--bg-page)] border border-[var(--border-soft)]"
                >
                  <option value="all">{en ? 'Entire store' : 'Toàn cửa hàng'}</option>
                  <option value="category">{en ? 'By category (e.g. Rings)' : 'Theo danh mục (VD: Nhẫn)'}</option>
                  <option value="product">{en ? 'Specific products' : 'Theo sản phẩm cụ thể'}</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">{en ? 'Discount Type' : 'Loại giảm'}</label>
                <select
                  value={newVoucher.type}
                  onChange={(e) => setNewVoucher({ ...newVoucher, type: e.target.value as 'percent' | 'fixed' })}
                  className="w-full px-3 py-2 bg-[var(--bg-page)] border border-[var(--border-soft)]"
                >
                  <option value="percent">{en ? 'Percentage (%)' : 'Theo %'}</option>
                  <option value="fixed">{en ? 'Fixed amount (VND)' : 'Số tiền cố định (VNĐ)'}</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">
                  {en ? 'Value' : 'Giá trị'} ({newVoucher.type === 'percent' ? '%' : 'đ'})
                </label>
                <input
                  type="number"
                  min={1}
                  max={newVoucher.type === 'percent' ? 100 : undefined}
                  value={newVoucher.value}
                  onChange={(e) => setNewVoucher({ ...newVoucher, value: Number(e.target.value) })}
                  className="w-full px-3 py-2 bg-[var(--bg-page)] border border-[var(--border-soft)]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">{en ? 'Min Order (VND)' : 'Đơn tối thiểu (VNĐ)'}</label>
                <input
                  type="number"
                  min={0}
                  step={50000}
                  value={newVoucher.minOrder}
                  onChange={(e) => setNewVoucher({ ...newVoucher, minOrder: Number(e.target.value) })}
                  className="w-full px-3 py-2 bg-[var(--bg-page)] border border-[var(--border-soft)]"
                />
              </div>
              <button type="submit" className="btn-solid px-4 py-2 text-xs">
                {en ? '+ Save Voucher' : '+ Lưu Voucher'}
              </button>
            </div>

            {newVoucher.scope === 'category' && (
              <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[var(--border-soft)]">
                <span className="font-semibold">{en ? 'Select discounted category:' : 'Chọn danh mục được giảm:'}</span>
                {[
                  { id: 'necklaces', label: en ? 'Necklaces' : 'Vòng cổ' },
                  { id: 'bracelets', label: en ? 'Bracelets' : 'Vòng tay' },
                  { id: 'rings', label: en ? 'Rings' : 'Nhẫn' },
                  { id: 'earrings', label: en ? 'Earrings' : 'Khuyên tai' },
                  { id: 'sets', label: en ? 'Jewelry Sets' : 'Trang sức theo bộ' }
                ].map((cat) => (
                  <label key={cat.id} className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="voucher-cat"
                      checked={newVoucher.targetCategory === cat.id}
                      onChange={() => setNewVoucher({ ...newVoucher, targetCategory: cat.id as CategoryId })}
                    />
                    <span>{cat.label}</span>
                  </label>
                ))}
              </div>
            )}

            {newVoucher.scope === 'product' && (
              <div className="pt-2 border-t border-[var(--border-soft)] space-y-2">
                <div className="font-semibold">
                  {en ? 'Select eligible products for this voucher:' : 'Chọn các sản phẩm được áp dụng mã này:'}
                </div>
                <div className="flex flex-wrap gap-2">
                  {products.map((p) => {
                    const checked = newVoucher.targetProductIds.includes(p.id);
                    return (
                      <label
                        key={p.id}
                        className={`px-2.5 py-1 border cursor-pointer text-[11px] ${
                          checked ? 'bg-[var(--accent-warm)] text-[var(--on-accent)] border-[var(--accent-warm)]' : 'bg-[var(--bg-page)] border-[var(--border-soft)]'
                        }`}
                      >
                        <input
                          type="checkbox"
                          className="sr-only"
                          checked={checked}
                          onChange={() => {
                            const next = checked
                              ? newVoucher.targetProductIds.filter((id) => id !== p.id)
                              : [...newVoucher.targetProductIds, p.id];
                            setNewVoucher({ ...newVoucher, targetProductIds: next });
                          }}
                        />
                        {p.name}
                      </label>
                    );
                  })}
                </div>
              </div>
            )}
          </form>

          <div className="overflow-x-auto bg-[var(--bg-card)] border border-[var(--border-soft)]">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--bg-elevated)] border-b border-[var(--border-soft)] uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="p-3">{en ? 'Code' : 'Mã'}</th>
                  <th className="p-3">{en ? 'Scope' : 'Phạm vi áp dụng'}</th>
                  <th className="p-3">{en ? 'Discount' : 'Mức giảm'}</th>
                  <th className="p-3">{en ? 'Min Order' : 'Đơn tối thiểu'}</th>
                  <th className="p-3">{en ? 'Status' : 'Trạng thái'}</th>
                  <th className="p-3 text-right">{en ? 'Actions' : 'Thao tác'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-soft)]">
                {vouchers.map((v) => {
                  const catNames: Record<string, string> = en
                    ? { necklaces: 'Necklaces', bracelets: 'Bracelets', rings: 'Rings', earrings: 'Earrings', sets: 'Jewelry Sets' }
                    : { necklaces: 'Vòng cổ', bracelets: 'Vòng tay', rings: 'Nhẫn', earrings: 'Khuyên tai', sets: 'Trang sức theo bộ' };
                  const scopeLabel =
                    v.scope === 'category'
                      ? `${en ? 'Category' : 'Danh mục'}: ${catNames[v.targetCategory || ''] || v.targetCategory}`
                      : v.scope === 'product'
                        ? en
                          ? `${v.targetProductIds?.length || 0} selected products`
                          : `${v.targetProductIds?.length || 0} sản phẩm chỉ định`
                        : en
                          ? 'Entire store'
                          : 'Toàn cửa hàng';
                  return (
                    <tr key={v.code}>
                      <td className="p-3 font-bold">{v.code}</td>
                      <td className="p-3 text-[11px] text-[var(--text-secondary)]">{scopeLabel}</td>
                      <td className="p-3">{v.type === 'percent' ? `${v.value}%` : formatVND(v.value)}</td>
                      <td className="p-3">{formatVND(v.minOrder)}</td>
                      <td className="p-3">
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await fetch('/api/vouchers', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ action: 'toggle', code: v.code })
                            });
                            const data = await res.json();
                            if (data.ok) setVouchers(data.vouchers);
                            else flashNotice(data.message || (en ? 'Unable to toggle voucher status.' : 'Không thể đổi trạng thái mã.'));
                          }}
                          className={`px-2 py-1 border text-[11px] font-semibold ${
                            v.active ? 'bg-[var(--bg-elevated)] border-[var(--accent-warm)]' : 'opacity-50 border-[var(--border-soft)]'
                          }`}
                        >
                          {v.active ? (en ? 'Active' : 'Đang bật') : en ? 'Disabled' : 'Đã tắt'}
                        </button>
                      </td>
                      <td className="p-3 text-right">
                        <button
                          type="button"
                          onClick={async () => {
                            if (!window.confirm(en ? `Delete voucher "${v.code}"?` : `Xóa mã voucher "${v.code}"?`)) return;
                            const res = await fetch('/api/vouchers', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ action: 'delete', code: v.code })
                            });
                            const data = await res.json();
                            if (data.ok) {
                              setVouchers(data.vouchers);
                              flashNotice(en ? `Deleted voucher ${v.code}` : `Đã xóa mã ${v.code}`);
                            } else {
                              flashNotice(data.message || (en ? 'Unable to delete voucher.' : 'Không thể xóa mã.'));
                            }
                          }}
                          className="text-[var(--accent-crimson)] underline text-[11px]"
                        >
                          {en ? 'Delete' : 'Xóa'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: STORE SETTINGS */}
      {tab === 'settings' && settings && (
        <form onSubmit={handleSaveSettings} className="max-w-2xl p-6 bg-[var(--bg-card)] border border-[var(--border-soft)] space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="font-semibold uppercase tracking-wider">
                {en ? 'Zalo Support URL' : 'Link Zalo hỗ trợ'}
              </label>
              <input
                type="url"
                value={settings.zaloUrl}
                onChange={(e) => setSettings({ ...settings, zaloUrl: e.target.value })}
                className="w-full px-3 py-2 bg-[var(--bg-page)] border border-[var(--border-soft)]"
              />
            </div>
            <div className="space-y-1">
              <label className="font-semibold uppercase tracking-wider">
                {en ? 'Messenger Support URL' : 'Link Messenger hỗ trợ'}
              </label>
              <input
                type="url"
                value={settings.messengerUrl}
                onChange={(e) => setSettings({ ...settings, messengerUrl: e.target.value })}
                className="w-full px-3 py-2 bg-[var(--bg-page)] border border-[var(--border-soft)]"
              />
            </div>
            <div className="space-y-1">
              <label className="font-semibold uppercase tracking-wider">Hotline</label>
              <input
                type="text"
                value={settings.hotline}
                onChange={(e) => setSettings({ ...settings, hotline: e.target.value })}
                className="w-full px-3 py-2 bg-[var(--bg-page)] border border-[var(--border-soft)]"
              />
            </div>
            <div className="space-y-1">
              <label className="font-semibold uppercase tracking-wider">
                {en ? 'Support Email' : 'Email CSKH'}
              </label>
              <input
                type="email"
                value={settings.storeEmail}
                onChange={(e) => setSettings({ ...settings, storeEmail: e.target.value })}
                className="w-full px-3 py-2 bg-[var(--bg-page)] border border-[var(--border-soft)]"
              />
            </div>
          </div>
          <button type="submit" className="btn-solid px-6 py-2.5 text-xs">
            {en ? 'Save Settings' : 'Lưu cài đặt'}
          </button>
        </form>
      )}
    </div>
  );
}

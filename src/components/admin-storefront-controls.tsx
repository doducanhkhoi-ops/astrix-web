'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AstrixProduct, CategoryId, formatVND } from '@/data/catalog';
import { useStore } from '@/context/store-context';
import { uploadAdminAsset, UploadKind } from '@/lib/upload-client';

export interface AdminProductEditorModalProps {
  open: boolean;
  mode: 'create' | 'edit';
  initialProduct?: AstrixProduct & { stock?: number; active?: boolean };
  defaultCategory?: CategoryId;
  onClose: () => void;
  onSaved: (saved: AstrixProduct) => void;
  onDeleted?: (id: string) => void;
}

export function AdminProductEditorModal({
  open,
  mode,
  initialProduct,
  defaultCategory = 'bracelets',
  onClose,
  onSaved,
  onDeleted
}: AdminProductEditorModalProps) {
  const { showToast } = useStore();
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [category, setCategory] = useState<CategoryId>(defaultCategory);
  const [price, setPrice] = useState(450000);
  const [originalPrice, setOriginalPrice] = useState(0);
  const [badge, setBadge] = useState('Mới');
  const [stock, setStock] = useState(12);
  const [image, setImage] = useState('/astrix-sample-images/products/1_main.jpg');
  const [hasHoverImage, setHasHoverImage] = useState(true);
  const [hoverImage, setHoverImage] = useState('/astrix-sample-images/products/1_hover.jpg');
  const [model3dUrl, setModel3dUrl] = useState('');
  const [uploadingKind, setUploadingKind] = useState<'image' | 'hoverImage' | 'model3d' | null>(null);
  const [shortDesc, setShortDesc] = useState('');
  const [shortDescEn, setShortDescEn] = useState('');
  const [charmSupported, setCharmSupported] = useState(true);
  const [active, setActive] = useState(true);

  useEffect(() => {
    if (!open) return;
    if (mode === 'edit' && initialProduct) {
      setName(initialProduct.name);
      setNameEn(initialProduct.nameEn || '');
      setCategory(initialProduct.category);
      setPrice(initialProduct.price);
      setOriginalPrice(initialProduct.originalPrice || 0);
      setBadge(initialProduct.badge || 'Bạc 925');
      setStock(initialProduct.stock ?? 10);
      setImage(initialProduct.image);
      const initialHasHover = Boolean(
        initialProduct.hoverImage?.trim() && initialProduct.hoverImage.trim() !== initialProduct.image.trim()
      );
      setHasHoverImage(initialHasHover);
      setHoverImage(initialHasHover ? initialProduct.hoverImage : '');
      setModel3dUrl(initialProduct.model3dUrl || '');
      setShortDesc(initialProduct.shortDesc || '');
      setShortDescEn(initialProduct.shortDescEn || '');
      setCharmSupported(initialProduct.charmSupported);
      setActive(initialProduct.active ?? true);
    } else {
      setName('');
      setNameEn('');
      setCategory(defaultCategory);
      setPrice(450000);
      setOriginalPrice(0);
      setBadge('Mới');
      setStock(12);
      setImage('/astrix-sample-images/products/1_main.jpg');
      setHasHoverImage(true);
      setHoverImage('/astrix-sample-images/products/1_hover.jpg');
      setModel3dUrl('');
      setShortDesc('');
      setShortDescEn('');
      setCharmSupported(defaultCategory === 'necklaces' || defaultCategory === 'bracelets');
      setActive(true);
    }
  }, [open, mode, initialProduct, defaultCategory]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const applyPercentSale = (pct: number) => {
    const base = originalPrice > price ? originalPrice : price;
    setOriginalPrice(base);
    setPrice(Math.round((base * (100 - pct)) / 100 / 1000) * 1000);
    setBadge(`-${pct}%`);
  };

  const handleFileUpload = async (file: File | undefined, target: 'image' | 'hoverImage' | 'model3d') => {
    if (!file) return;
    const kind: UploadKind = target === 'model3d' ? 'model3d' : 'image';
    setUploadingKind(target);
    const res = await uploadAdminAsset(file, kind);
    setUploadingKind(null);
    if (!res.ok) {
      showToast(res.message);
      return;
    }
    if (target === 'image') setImage(res.url);
    else if (target === 'hoverImage') setHoverImage(res.url);
    else setModel3dUrl(res.url);
    showToast('Đã tải tệp lên thành công.');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const url = mode === 'edit' && initialProduct ? `/api/products/${initialProduct.id}` : '/api/products';
      const method = mode === 'edit' ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          nameEn,
          category,
          price,
          originalPrice: originalPrice > price ? originalPrice : undefined,
          clearOriginalPrice: mode === 'edit' && (!originalPrice || originalPrice <= price),
          badge,
          stock,
          image,
          hoverImage: hasHoverImage ? hoverImage.trim() : '',
          model3dUrl,
          shortDesc,
          shortDescEn,
          charmSupported,
          active
        })
      });
      const data = await res.json();
      if (!res.ok || !data?.ok || !data.product) {
        showToast(data?.message || 'Không thể lưu sản phẩm.');
        return;
      }
      showToast(mode === 'edit' ? `Đã cập nhật "${data.product.name}"` : `Đã thêm "${data.product.name}"`);
      onSaved(data.product);
      onClose();
    } catch {
      showToast('Lỗi kết nối máy chủ.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!initialProduct) return;
    if (!window.confirm(`Xóa "${initialProduct.name}" khỏi cửa hàng?`)) return;
    const res = await fetch(`/api/products/${initialProduct.id}`, { method: 'DELETE' });
    const data = await res.json();
    if (data.ok) {
      showToast(`Đã xóa "${initialProduct.name}"`);
      onDeleted?.(initialProduct.id);
      onClose();
    } else {
      showToast(data.message || 'Không thể xóa sản phẩm.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#171311]/70 p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl max-h-[90vh] overflow-y-auto bg-[var(--bg-card)] border border-[var(--accent-warm)] p-5 space-y-4 text-xs shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[var(--border-soft)] pb-3">
          <div>
            <p className="eyebrow">Quản trị trực tiếp</p>
            <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
              {mode === 'edit' ? `Sửa: ${initialProduct?.name}` : 'Thêm mặt hàng mới'}
            </h2>
          </div>
          <button type="button" onClick={onClose} className="w-8 h-8 border border-[var(--border-soft)] text-base">
            ×
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-semibold mb-1">Tên sản phẩm (VI) *</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="VD: Nhẫn Bạc Trăng Khuyết"
              className="w-full px-3 py-2 bg-[var(--bg-page)] border border-[var(--border-soft)]"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Tên tiếng Anh (EN)</label>
            <input
              value={nameEn}
              onChange={(e) => setNameEn(e.target.value)}
              placeholder="e.g. Crescent Moon Silver Ring"
              className="w-full px-3 py-2 bg-[var(--bg-page)] border border-[var(--border-soft)]"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Danh mục *</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as CategoryId)}
              className="w-full px-3 py-2 bg-[var(--bg-page)] border border-[var(--border-soft)]"
            >
              <option value="necklaces">Vòng cổ</option>
              <option value="bracelets">Vòng tay</option>
              <option value="rings">Nhẫn</option>
              <option value="earrings">Khuyên tai</option>
              <option value="sets">Trang sức theo bộ</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold mb-1">Giá bán hiện tại (VNĐ) *</label>
            <input
              type="number"
              required
              min={1000}
              step={1000}
              value={price}
              onChange={(e) => setPrice(Number(e.target.value))}
              className="w-full px-3 py-2 bg-[var(--bg-page)] border border-[var(--border-soft)] tabular-nums"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Giá gốc (nếu đang giảm)</label>
            <input
              type="number"
              min={0}
              step={1000}
              value={originalPrice}
              onChange={(e) => setOriginalPrice(Number(e.target.value))}
              className="w-full px-3 py-2 bg-[var(--bg-page)] border border-[var(--border-soft)] tabular-nums"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 bg-[var(--bg-elevated)] p-2.5 border border-[var(--border-soft)]">
          <span className="font-semibold">Giảm nhanh riêng món này:</span>
          {[10, 15, 20, 30].map((pct) => (
            <button
              key={pct}
              type="button"
              onClick={() => applyPercentSale(pct)}
              className="px-2 py-1 bg-[var(--bg-card)] border border-[var(--border-soft)] hover:border-[var(--accent-warm)] font-semibold"
            >
              -{pct}%
            </button>
          ))}
          {originalPrice > 0 && (
            <button
              type="button"
              onClick={() => {
                setPrice(originalPrice);
                setOriginalPrice(0);
                setBadge('Bạc 925');
              }}
              className="ml-auto underline text-[var(--text-secondary)]"
            >
              Bỏ giảm giá
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block font-semibold mb-1">Nhãn (Badge)</label>
            <input
              value={badge}
              onChange={(e) => setBadge(e.target.value)}
              className="w-full px-3 py-2 bg-[var(--bg-page)] border border-[var(--border-soft)]"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Tồn kho</label>
            <input
              type="number"
              min={0}
              value={stock}
              onChange={(e) => setStock(Number(e.target.value))}
              className="w-full px-3 py-2 bg-[var(--bg-page)] border border-[var(--border-soft)]"
            />
          </div>
          <div className="flex items-end gap-3 pb-1">
            <label className="inline-flex items-center gap-1.5">
              <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
              Đang bán
            </label>
            <label className="inline-flex items-center gap-1.5">
              <input type="checkbox" checked={charmSupported} onChange={(e) => setCharmSupported(e.target.checked)} />
              Phối charm
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-semibold mb-1">Hình ảnh sản phẩm</label>
            <div className="flex gap-1.5">
              <input
                value={image}
                onChange={(e) => setImage(e.target.value)}
                className="flex-1 min-w-0 px-3 py-2 bg-[var(--bg-page)] border border-[var(--border-soft)]"
              />
              <label className="btn-outline px-2.5 py-2 text-[11px] cursor-pointer shrink-0">
                {uploadingKind === 'image' ? 'Đang tải...' : 'Import'}
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp"
                  className="sr-only"
                  disabled={uploadingKind !== null}
                  onChange={(e) => {
                    void handleFileUpload(e.target.files?.[0], 'image');
                    e.target.value = '';
                  }}
                />
              </label>
            </div>
            <p className="text-[10px] text-[var(--text-secondary)] mt-1">JPG, PNG, WEBP · Tối đa 5MB</p>
          </div>
          <div>
            <div className="flex items-center justify-between gap-2 mb-1">
              <label className="font-semibold">Ảnh khi đeo (Hover)</label>
              <label className="flex items-center gap-1.5 text-[11px] font-medium cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={hasHoverImage}
                  onChange={(e) => setHasHoverImage(e.target.checked)}
                  className="accent-[var(--accent-warm)]"
                />
                <span>Có ảnh hover</span>
              </label>
            </div>
            {hasHoverImage ? (
              <>
                <div className="flex gap-1.5">
                  <input
                    value={hoverImage}
                    onChange={(e) => setHoverImage(e.target.value)}
                    placeholder="URL ảnh khi đeo..."
                    className="flex-1 min-w-0 px-3 py-2 bg-[var(--bg-page)] border border-[var(--border-soft)]"
                  />
                  <label className="btn-outline px-2.5 py-2 text-[11px] cursor-pointer shrink-0">
                    {uploadingKind === 'hoverImage' ? 'Đang tải...' : 'Import'}
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp"
                      className="sr-only"
                      disabled={uploadingKind !== null}
                      onChange={(e) => {
                        void handleFileUpload(e.target.files?.[0], 'hoverImage');
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>
                <p className="text-[10px] text-[var(--text-secondary)] mt-1">JPG, PNG, WEBP · Tối đa 5MB</p>
              </>
            ) : (
              <p className="text-[11px] text-[var(--text-secondary)] px-3 py-2 bg-[var(--bg-page)] border border-dashed border-[var(--border-soft)]">
                Không dùng ảnh hover: di chuột vào sản phẩm sẽ chỉ nháy sáng nhẹ.
              </p>
            )}
          </div>
        </div>

        <div>
          <label className="block font-semibold mb-1">File mô hình 3D (Studio 3D)</label>
          <div className="flex gap-1.5">
            <input
              value={model3dUrl}
              onChange={(e) => setModel3dUrl(e.target.value)}
              placeholder="URL hoặc tải file .glb / .gltf..."
              className="flex-1 min-w-0 px-3 py-2 bg-[var(--bg-page)] border border-[var(--border-soft)]"
            />
            <label className="btn-outline px-2.5 py-2 text-[11px] cursor-pointer shrink-0">
              {uploadingKind === 'model3d' ? 'Đang tải...' : 'Import 3D'}
              <input
                type="file"
                accept=".glb,.gltf"
                className="sr-only"
                disabled={uploadingKind !== null}
                onChange={(e) => {
                  void handleFileUpload(e.target.files?.[0], 'model3d');
                  e.target.value = '';
                }}
              />
            </label>
            {model3dUrl && (
              <button
                type="button"
                onClick={() => setModel3dUrl('')}
                className="px-2.5 py-2 border border-[var(--border-soft)] text-[11px] text-[var(--accent-crimson)]"
              >
                Xóa
              </button>
            )}
          </div>
          <p className="text-[10px] text-[var(--text-secondary)] mt-1">
            Định dạng .GLB (khuyến nghị) hoặc .GLTF · Tối đa 15MB · Tự động cập nhật lên Studio 3D.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-semibold mb-1">Mô tả ngắn (VI)</label>
            <textarea
              rows={2}
              value={shortDesc}
              onChange={(e) => setShortDesc(e.target.value)}
              className="w-full px-3 py-2 bg-[var(--bg-page)] border border-[var(--border-soft)]"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Mô tả tiếng Anh (EN)</label>
            <textarea
              rows={2}
              value={shortDescEn}
              onChange={(e) => setShortDescEn(e.target.value)}
              placeholder="e.g. Handcrafted 925 sterling silver ring..."
              className="w-full px-3 py-2 bg-[var(--bg-page)] border border-[var(--border-soft)]"
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-[var(--border-soft)]">
          {mode === 'edit' && initialProduct ? (
            <button type="button" onClick={handleDelete} className="text-[var(--accent-crimson)] font-semibold underline">
              Xóa sản phẩm này
            </button>
          ) : (
            <span className="text-[var(--text-secondary)]">Giá tạm tính: {formatVND(price)}</span>
          )}
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="btn-outline px-4 py-2 text-xs">
              Hủy
            </button>
            <button type="submit" disabled={saving} className="btn-solid px-5 py-2 text-xs">
              {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

export function AdminStorefrontBar() {
  const pathname = usePathname();
  const { isAdmin, adminModeActive, setAdminModeActive } = useStore();

  if (!isAdmin || pathname.startsWith('/admin')) return null;

  return (
    <div className="fixed bottom-4 left-4 z-40 flex flex-wrap items-center gap-2 px-3 py-2 bg-[#1f1b18]/95 text-[#f7f3eb] border border-[#52453b] shadow-xl text-xs backdrop-blur-sm">
      <span className="text-[10px] font-bold uppercase tracking-widest text-[#e2d1bc]">Admin</span>
      <button
        type="button"
        onClick={() => setAdminModeActive(!adminModeActive)}
        className={`px-2.5 py-1 text-[11px] font-semibold border transition-colors ${
          adminModeActive
            ? 'bg-[#f7f3eb] text-[#1f1b18] border-[#f7f3eb]'
            : 'border-[#6e5d51] text-[#f7f3eb] hover:border-[#f7f3eb]'
        }`}
      >
        {adminModeActive ? 'Đang bật Sửa trực tiếp' : 'Bật Sửa trực tiếp'}
      </button>
      <Link href="/admin" className="px-2.5 py-1 border border-[#6e5d51] text-[11px] hover:border-[#f7f3eb]">
        Quản trị tổng →
      </Link>
    </div>
  );
}

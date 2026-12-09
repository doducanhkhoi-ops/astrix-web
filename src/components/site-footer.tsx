'use client';

import Link from 'next/link';
import { AstrixLogo } from '@/components/astrix-logo';
import { useStore } from '@/context/store-context';

export function SiteFooter() {
  const { lang } = useStore();
  const en = lang === 'en';
  return (
    <footer className="border-t border-[var(--border-soft)] bg-[var(--bg-elevated)] pt-14 pb-10">
      <div className="astrix-container">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 pb-10 border-b border-[var(--border-soft)]">
          <div className="md:col-span-1">
            <Link href="/" className="inline-flex items-center" aria-label="ASTRIX Trang chủ">
              <AstrixLogo variant="dark" className="h-10 w-auto" />
            </Link>
            <p className="mt-3.5 text-[13px] font-normal leading-relaxed text-[var(--text-secondary)]">
              {en
                ? 'Wear Your Own Constellation. Handcrafted 925 sterling silver jewelry studio in Ho Chi Minh City, paired with natural stones and selected charms.'
                : 'Wear Your Own Constellation. Thương hiệu trang sức bạc 925 chế tác thủ công tại TP.HCM, kết hợp đá tự nhiên và charm chọn lọc.'}
            </p>
          </div>

          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--text-primary)] mb-3">
              {en ? 'Collections' : 'Bộ sưu tập'}
            </h3>
            <ul className="space-y-2 text-xs font-normal text-[var(--text-secondary)]">
              <li><Link href="/shop" className="hover:text-[var(--text-primary)] hover:underline">{en ? 'All Products' : 'Tất cả sản phẩm'}</Link></li>
              <li><Link href="/shop?cat=necklaces" className="hover:text-[var(--text-primary)] hover:underline">{en ? '925 Silver Necklaces' : 'Vòng cổ bạc 925'}</Link></li>
              <li><Link href="/shop?cat=bracelets" className="hover:text-[var(--text-primary)] hover:underline">{en ? 'Silver & Stone Bracelets' : 'Vòng tay bạc & Vòng tay đá'}</Link></li>
              <li><Link href="/shop?cat=rings" className="hover:text-[var(--text-primary)] hover:underline">{en ? 'Minimalist Silver Rings' : 'Nhẫn bạc tối giản'}</Link></li>
              <li><Link href="/charms" className="hover:text-[var(--text-primary)] hover:underline">{en ? 'Natural Stones & Charms' : 'Đá tự nhiên & Charm'}</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--text-primary)] mb-3">
              {en ? 'Care & Policies' : 'Dịch vụ & Chính sách'}
            </h3>
            <ul className="space-y-2 text-xs font-normal text-[var(--text-secondary)]">
              <li><Link href="/studio" className="hover:text-[var(--text-primary)] hover:underline">{en ? '3D Charm Studio' : 'Studio Phối 3D'}</Link></li>
              <li><Link href="/orders" className="hover:text-[var(--text-primary)] hover:underline">{en ? 'Track Order' : 'Theo dõi đơn hàng'}</Link></li>
              <li><Link href="/story" className="hover:text-[var(--text-primary)] hover:underline">{en ? 'Our Story' : 'Câu chuyện ASTRIX'}</Link></li>
              <li><Link href="/story#bao-hanh" className="hover:text-[var(--text-primary)] hover:underline">{en ? 'Lifetime Silver Polishing' : 'Bảo hành làm sáng bạc trọn đời'}</Link></li>
              <li><Link href="/story#doi-tra" className="hover:text-[var(--text-primary)] hover:underline">{en ? '7-Day Free Resizing' : 'Chỉnh size miễn phí 7 ngày'}</Link></li>
              <li><Link href="/shop" className="hover:text-[var(--text-primary)] hover:underline">{en ? 'Free Shipping from 600,000đ' : 'Miễn phí giao hàng từ 600.000đ'}</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--text-primary)] mb-3">
              {en ? 'Contact & Support' : 'Liên hệ & Hỗ trợ'}
            </h3>
            <ul className="space-y-2 text-xs font-normal text-[var(--text-secondary)]">
              <li><a href="https://zalo.me/0786398998" target="_blank" rel="noopener noreferrer" className="hover:text-[var(--text-primary)] hover:underline">Hotline / Zalo: 0786 398 998</a></li>
              <li><a href="mailto:care@astrix.vn" className="hover:text-[var(--text-primary)] hover:underline">Email: care@astrix.vn</a></li>
              <li>{en ? 'Online Support: 09:00 - 21:00 daily' : 'Tư vấn trực tuyến: 09:00 - 21:00 hằng ngày'}</li>
            </ul>
          </div>
        </div>

        <div className="pt-6 sm:pr-16 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-medium text-[var(--text-secondary)]">
          <span>
            {en
              ? '© 2026 ASTRIX Jewelry Studio. Handcrafted 925 sterling silver.'
              : '© 2026 ASTRIX Jewelry Studio. Trang sức bạc 925 chế tác thủ công.'}
          </span>
          <div className="flex items-center gap-4">
            <Link href="/checkout" className="hover:text-[var(--text-primary)] hover:underline">
              {en ? 'Bank Transfer (VietQR) & Nationwide COD' : 'Thanh toán chuyển khoản (VietQR) & COD toàn quốc'}
            </Link>
            <Link href="/admin" className="hover:text-[var(--text-primary)] hover:underline">
              {en ? 'Admin' : 'Quản trị'}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

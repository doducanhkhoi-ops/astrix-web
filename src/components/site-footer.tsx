import Link from 'next/link';
import { AstrixLogo } from '@/components/astrix-logo';

export function SiteFooter() {
  return (
    <footer className="border-t border-[var(--border-soft)] bg-[var(--bg-elevated)] pt-14 pb-10">
      <div className="astrix-container">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 pb-10 border-b border-[var(--border-soft)]">
          <div className="md:col-span-1">
            <Link href="/" className="inline-flex items-center" aria-label="ASTRIX Trang chủ">
              <AstrixLogo variant="dark" className="h-10 w-auto" />
            </Link>
            <p className="mt-3.5 text-[13px] font-normal leading-relaxed text-[var(--text-secondary)]">
              Wear Your Own Constellation. Thương hiệu trang sức bạc 925 chế tác thủ công tại TP.HCM, kết hợp đá tự nhiên và charm chọn lọc.
            </p>
          </div>

          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--text-primary)] mb-3">
              Bộ sưu tập
            </h3>
            <ul className="space-y-2 text-xs font-normal text-[var(--text-secondary)]">
              <li><Link href="/shop" className="hover:text-[var(--text-primary)] hover:underline">Tất cả sản phẩm</Link></li>
              <li><Link href="/shop?cat=necklaces" className="hover:text-[var(--text-primary)] hover:underline">Vòng cổ bạc 925</Link></li>
              <li><Link href="/shop?cat=bracelets" className="hover:text-[var(--text-primary)] hover:underline">Vòng tay bạc &amp; Vòng tay đá</Link></li>
              <li><Link href="/shop?cat=rings" className="hover:text-[var(--text-primary)] hover:underline">Nhẫn bạc tối giản</Link></li>
              <li><Link href="/charms" className="hover:text-[var(--text-primary)] hover:underline">Đá tự nhiên &amp; Charm</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--text-primary)] mb-3">
              Dịch vụ &amp; Chính sách
            </h3>
            <ul className="space-y-2 text-xs font-normal text-[var(--text-secondary)]">
              <li><Link href="/studio" className="hover:text-[var(--text-primary)] hover:underline">Studio Phối 3D</Link></li>
              <li><Link href="/orders" className="hover:text-[var(--text-primary)] hover:underline">Theo dõi đơn hàng</Link></li>
              <li><Link href="/story" className="hover:text-[var(--text-primary)] hover:underline">Câu chuyện ASTRIX</Link></li>
              <li><Link href="/story#bao-hanh" className="hover:text-[var(--text-primary)] hover:underline">Bảo hành làm sáng bạc trọn đời</Link></li>
              <li><Link href="/story#doi-tra" className="hover:text-[var(--text-primary)] hover:underline">Chỉnh size miễn phí 7 ngày</Link></li>
              <li><Link href="/shop" className="hover:text-[var(--text-primary)] hover:underline">Miễn phí giao hàng từ 600.000đ</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--text-primary)] mb-3">
              Liên hệ &amp; Hỗ trợ
            </h3>
            <ul className="space-y-2 text-xs font-normal text-[var(--text-secondary)]">
              <li><a href="https://zalo.me/0786398998" target="_blank" rel="noopener noreferrer" className="hover:text-[var(--text-primary)] hover:underline">Hotline / Zalo: 0786 398 998</a></li>
              <li><a href="mailto:care@astrix.vn" className="hover:text-[var(--text-primary)] hover:underline">Email: care@astrix.vn</a></li>
              <li>Tư vấn trực tuyến: 09:00 - 21:00 hằng ngày</li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-medium text-[var(--text-secondary)]">
          <span>© 2026 ASTRIX Jewelry Studio. Trang sức bạc 925 chế tác thủ công.</span>
          <div className="flex items-center gap-4">
            <Link href="/checkout" className="hover:text-[var(--text-primary)] hover:underline">
              Thanh toán chuyển khoản (VietQR) &amp; COD toàn quốc
            </Link>
            <Link href="/admin" className="hover:text-[var(--text-primary)] hover:underline">
              Quản trị
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

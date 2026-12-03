import Link from 'next/link';
import { ASTRIX_CHARMS, formatVND } from '@/data/catalog';

export default function StoryPage() {
  return (
    <div className="astrix-container py-14 pb-20 space-y-16">
      {/* Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center border-b border-[var(--border-soft)] pb-12">
        <div className="lg:col-span-6 space-y-5">
          <p className="eyebrow">Câu chuyện thương hiệu - ASTRIX Studio</p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold leading-tight text-[var(--text-primary)]">
            Trang sức bạc 925 chế tác thủ công tại TP.HCM
          </h1>
          <p className="text-sm font-normal text-[var(--text-secondary)] leading-relaxed">
            Mỗi thiết kế kết hợp bạc 925 chuẩn tuổi cùng đá tự nhiên, ngọc trai và charm xà cừ tuyển chọn.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link href="/shop" className="btn-solid">Xem bộ sưu tập</Link>
            <Link href="/studio" className="btn-outline">Mở Studio Phối 3D</Link>
          </div>
        </div>
        <div className="lg:col-span-6 grid grid-cols-2 gap-4 pb-8">
          <div className="media-frame-4x5">
            <img src="/astrix-sample-images/products/poppy.jpg" alt="Vòng tay Poppy bạc 925 thủ công" />
          </div>
          <div className="media-frame-4x5 translate-y-6">
            <img src="/astrix-sample-images/products/5_main.jpg" alt="Vòng tay bạc Ethereal 925" />
          </div>
        </div>
      </section>

      {/* Craft Process */}
      <section className="space-y-8">
        <div className="max-w-xl">
          <p className="eyebrow">Chế tác trong 3-5 ngày</p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold mt-1">Hoàn thiện thủ công tại xưởng</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              step: '01 - Tuyển chọn đá',
              title: 'Vân đá thật, không nhuộm màu',
              desc: 'Từng viên Thạch Anh Hồng, Đá Mặt Trăng, Aquamarine và charm Trăng Xà Cừ được tuyển chọn kỹ theo độ trong và sắc độ.'
            },
            {
              step: '02 - Xâu thủ công',
              title: 'Chắc chắn trong từng mối nối',
              desc: 'Thợ thủ công xâu tay theo đúng size bạn đặt, kiểm tra kỹ độ bền khóa cài và bề mặt bạc 925 trước khi hoàn thiện.'
            },
            {
              step: '03 - Gửi ảnh duyệt Zalo',
              title: 'Xem thành phẩm trước khi giao',
              desc: 'Trước khi đóng hộp nhung, Studio gửi ảnh chụp thật qua Zalo để bạn kiểm tra và xác nhận.'
            }
          ].map((item) => (
            <div key={item.step} className="p-6 bg-[var(--bg-card)]/65 border border-[var(--border-soft)] space-y-2">
              <div className="eyebrow">{item.step}</div>
              <h3 className="font-display text-xl font-bold">{item.title}</h3>
              <p className="text-[13px] font-normal text-[var(--text-secondary)] leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Gemstone Guide */}
      <section className="space-y-6">
        <div className="flex items-end justify-between border-b border-[var(--border-soft)] pb-3">
          <div>
            <p className="eyebrow">Bảng chất liệu</p>
            <h2 className="font-display text-3xl font-bold">{ASTRIX_CHARMS.length} loại Đá tự nhiên &amp; Charm tại ASTRIX</h2>
          </div>
          <Link href="/studio" className="text-xs font-bold text-[var(--accent-warm)] hover:underline">
            Thử phối ngay →
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {ASTRIX_CHARMS.map((c) => (
            <div key={c.id} className="p-4 bg-[var(--bg-elevated)] border border-[var(--border-soft)] space-y-2">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 font-medium text-xs">
                  <span className="w-4 h-4 rounded-full border border-[var(--accent-warm)]" style={{ backgroundColor: c.colorHex }} />
                  {c.name}
                </span>
                <span className="price-text text-xs text-[var(--accent-warm)]">+{formatVND(c.price)}</span>
              </div>
              <p className="text-[13px] font-normal text-[var(--text-secondary)]">{c.meaning}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Warranty & Sizing Policy */}
      <section id="bao-hanh" className="scroll-mt-32 grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-7 bg-[var(--bg-card)] border border-[var(--border-soft)] space-y-3">
          <p className="eyebrow">Cam kết chất lượng</p>
          <h3 className="font-display text-2xl font-bold">Bảo hành làm sáng bạc trọn đời</h3>
          <p className="text-[13px] font-normal text-[var(--text-secondary)] leading-relaxed">
            Bạc 925 có thể xỉn nhẹ tùy cơ địa người đeo. Mỗi đơn hàng đều kèm khăn lau bạc chuyên dụng và được đánh sáng miễn phí trọn đời.
          </p>
        </div>

        <div id="doi-tra" className="scroll-mt-32 p-7 bg-[var(--bg-elevated)] border border-[var(--border-soft)] space-y-3">
          <p className="eyebrow">An tâm khi đặt online</p>
          <h3 className="font-display text-2xl font-bold">Chỉnh size miễn phí trong 7 ngày</h3>
          <p className="text-[13px] font-normal text-[var(--text-secondary)] leading-relaxed">
            Nếu sản phẩm hơi rộng hoặc chật khi nhận hàng, hãy nhắn Zalo Studio trong 7 ngày để được hỗ trợ chỉnh size miễn phí.
          </p>
        </div>
      </section>
    </div>
  );
}

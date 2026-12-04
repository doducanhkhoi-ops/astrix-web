'use client';

import Link from 'next/link';
import { ASTRIX_CHARMS, formatVND } from '@/data/catalog';
import { useStore } from '@/context/store-context';
import { getCharmMeaning, getCharmName } from '@/lib/i18n';

export default function StoryPage() {
  const { lang } = useStore();
  const en = lang === 'en';
  return (
    <div className="astrix-container py-14 pb-20 space-y-16">
      {/* Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center border-b border-[var(--border-soft)] pb-12">
        <div className="lg:col-span-6 space-y-5">
          <p className="eyebrow">{en ? 'Brand Story - ASTRIX Studio' : 'Câu chuyện thương hiệu - ASTRIX Studio'}</p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold leading-tight text-[var(--text-primary)]">
            {en ? 'Handcrafted 925 sterling silver jewelry in Ho Chi Minh City' : 'Trang sức bạc 925 chế tác thủ công tại TP.HCM'}
          </h1>
          <p className="text-sm font-normal text-[var(--text-secondary)] leading-relaxed">
            {en
              ? 'Each design pairs certified 925 sterling silver with selected natural stones, pearls, and mother-of-pearl charms.'
              : 'Mỗi thiết kế kết hợp bạc 925 chuẩn tuổi cùng đá tự nhiên, ngọc trai và charm xà cừ tuyển chọn.'}
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link href="/shop" className="btn-solid">{en ? 'Explore Collection' : 'Xem bộ sưu tập'}</Link>
            <Link href="/studio" className="btn-outline">{en ? 'Open 3D Studio' : 'Mở Studio Phối 3D'}</Link>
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
          <p className="eyebrow">{en ? 'Crafted in 3-5 days' : 'Chế tác trong 3-5 ngày'}</p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold mt-1">
            {en ? 'Hand-finished at our studio' : 'Hoàn thiện thủ công tại xưởng'}
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {(en
            ? [
                {
                  step: '01 - Stone Selection',
                  title: 'Genuine patterns, never dyed',
                  desc: 'Every Rose Quartz, Moonstone, Aquamarine, and Mother of Pearl charm is hand-picked for clarity and tone.'
                },
                {
                  step: '02 - Hand-Strung',
                  title: 'Strength in every link',
                  desc: 'Our silversmiths string each piece to your exact size and inspect every clasp and 925 silver surface.'
                },
                {
                  step: '03 - Zalo Photo Approval',
                  title: 'See your piece before delivery',
                  desc: 'Before boxing, we send real photos via Zalo for your final approval.'
                }
              ]
            : [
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
              ]
          ).map((item) => (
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
            <p className="eyebrow">{en ? 'Material Guide' : 'Bảng chất liệu'}</p>
            <h2 className="font-display text-3xl font-bold">
              {en ? `${ASTRIX_CHARMS.length} Natural Stones & Charms at ASTRIX` : `${ASTRIX_CHARMS.length} loại Đá tự nhiên & Charm tại ASTRIX`}
            </h2>
          </div>
          <Link href="/studio" className="text-xs font-bold text-[var(--accent-warm)] hover:underline">
            {en ? 'Customize now →' : 'Thử phối ngay →'}
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {ASTRIX_CHARMS.map((c) => (
            <div key={c.id} className="p-4 bg-[var(--bg-elevated)] border border-[var(--border-soft)] space-y-2">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 font-medium text-xs">
                  <span className="w-4 h-4 rounded-full border border-[var(--accent-warm)]" style={{ backgroundColor: c.colorHex }} />
                  {getCharmName(c, lang)}
                </span>
                <span className="price-text text-xs text-[var(--accent-warm)]">+{formatVND(c.price)}</span>
              </div>
              <p className="text-[13px] font-normal text-[var(--text-secondary)]">{getCharmMeaning(c, lang)}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Warranty & Sizing Policy */}
      <section id="bao-hanh" className="scroll-mt-32 grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-7 bg-[var(--bg-card)] border border-[var(--border-soft)] space-y-3">
          <p className="eyebrow">{en ? 'Quality Promise' : 'Cam kết chất lượng'}</p>
          <h3 className="font-display text-2xl font-bold">{en ? 'Lifetime Silver Polishing Warranty' : 'Bảo hành làm sáng bạc trọn đời'}</h3>
          <p className="text-[13px] font-normal text-[var(--text-secondary)] leading-relaxed">
            {en
              ? '925 silver can gently oxidize over time depending on skin chemistry. Every order includes a polishing cloth and complimentary lifetime brightening.'
              : 'Bạc 925 có thể xỉn nhẹ tùy cơ địa người đeo. Mỗi đơn hàng đều kèm khăn lau bạc chuyên dụng và được đánh sáng miễn phí trọn đời.'}
          </p>
        </div>

        <div id="doi-tra" className="scroll-mt-32 p-7 bg-[var(--bg-elevated)] border border-[var(--border-soft)] space-y-3">
          <p className="eyebrow">{en ? 'Shop with confidence' : 'An tâm khi đặt online'}</p>
          <h3 className="font-display text-2xl font-bold">{en ? '7-Day Free Resizing' : 'Chỉnh size miễn phí trong 7 ngày'}</h3>
          <p className="text-[13px] font-normal text-[var(--text-secondary)] leading-relaxed">
            {en
              ? 'If your piece feels slightly loose or snug on arrival, message ASTRIX on Zalo within 7 days for complimentary resizing.'
              : 'Nếu sản phẩm hơi rộng hoặc chật khi nhận hàng, hãy nhắn Zalo Studio trong 7 ngày để được hỗ trợ chỉnh size miễn phí.'}
          </p>
        </div>
      </section>
    </div>
  );
}

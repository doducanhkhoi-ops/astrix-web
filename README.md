# ASTRIX ("Wear Your Own Constellation")

Website thương mại điện tử trang sức bạc 925 và mạ vàng 18K chế tác thủ công, cho phép tùy chỉnh charm 3D trực tiếp, đặt hàng trực tuyến hoặc COD, tích hợp AI Chatbox và trang quản trị Admin.

- **Hạ tầng mục tiêu:** Stack miễn phí (Vercel Free, Supabase Free, Google Gemini Free API).
- **Mốc hoàn thành:** Trước `04/12/2026`.
- **Trạng thái hiện tại:** Đã xong giao diện, Studio 3D, Backend JSON local, REST APIs, Chatbox 3 kênh và Admin Portal. Phần còn lại là chuyển database sang Supabase và deploy lên Vercel.

---

## 1. Tech Stack & Biến môi trường

- **Framework:** Next.js `16.4.6` (App Router, Turbopack), React `19.3.0`, TypeScript `5`, Tailwind CSS `4.3.3`
- **3D & Hiệu ứng:** `three` (`OrbitControls`, `RoomEnvironment`), `gsap`
- **AI Chatbox:** Google Gemini API (`gemini-3.5-flash` kèm fallback chain)
- **Database hiện tại:** File JSON local (`data/store-db.json`), đã cài sẵn `@supabase/supabase-js` (`^2.119.2`) để nâng cấp lên Postgres
- **Thanh toán:** Thanh toán trực tuyến (Chuyển khoản / Ví điện tử) và COD. Tài khoản đối soát nội bộ của cửa hàng: VietinBank `0786398998` (`DO DUC ANH KHOI`).

### Chạy dự án tại máy (tới Bước 3)

1. Giải nén thư mục dự án và mở terminal tại `astrix-web`.
2. Copy file `.env.example` thành `.env.local` và điền `GEMINI_API_KEY`.
3. Cài thư viện và chạy server local:
```bash
npm install
npm run dev
```
Mở trình duyệt tại `http://localhost:3000` (trang Admin ở `/admin`, tài khoản mặc định local: `admin@astrix.vn` / `Astrix@2026`).

> **Lưu ý trên Windows:** Tránh chạy lệnh từ đường dẫn junction (`C:\Users\...\Documents`), hãy `cd` thẳng vào đường dẫn vật lý thật (`D:\TaiLieuDaiHoc\Năm III\TMDT\astrix-web`) để Turbopack không lỗi `ENOENT`. Đọc thêm `AGENTS.md` để nắm các thay đổi của Next.js 16.

### Biến môi trường (`.env.local` / Vercel Env)

Xem mẫu tại `.env.example`:
- `GEMINI_API_KEY`: Key miễn phí từ Google AI Studio (dùng cho `/api/chat`).
- `ADMIN_EMAIL` / `ADMIN_PASSWORD` / `ADMIN_SESSION_SECRET`: Tài khoản đăng nhập `/admin` (bắt buộc đổi khi lên production).
- `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` / `SUPABASE_SERVICE_ROLE_KEY`: Dùng khi nối Supabase.
- `STORE_BANK_ID`, `STORE_BANK_ACCOUNT_NO`, `STORE_BANK_ACCOUNT_NAME`: Thông tin tài khoản ngân hàng đối soát nội bộ của cửa hàng.

---

## 2. Cấu trúc File Dự án (Cho Claude Code)

Khi cần đưa context cho Claude Code làm tiếp, chỉ cần đọc `README.md` và các nhóm file dưới đây (không cần đưa `public/astrix-sample-images/*`, `node_modules/`, `.next/`):

### A. Giao diện & Trang (`src/app/`)
- `src/app/layout.tsx` & `src/app/globals.css`: Layout gốc, bảng màu Obsidian Velvet và nền kem sáng (`#FBF9F5` / `#1C1917`), font chữ, Header/Footer/Overlays/Chatbox.
- `src/app/page.tsx`: Trang chủ (Hero banner căn trái, giới thiệu bộ sưu tập, câu chuyện thương hiệu).
- `src/app/shop/page.tsx`: Cửa hàng (lọc danh mục, tìm kiếm, đánh giá sao, lịch sử sản phẩm đã xem).
- `src/app/product/page.tsx`: Chi tiết sản phẩm (ảnh vuông `1:1` kèm thumbnail Ảnh chính/Khi đeo, chọn chất liệu/size/khắc tên tag bạc, xem và gửi đánh giá).
- `src/app/charms/page.tsx`: Thư viện charm.
- `src/app/studio/page.tsx`: Trang tùy chỉnh trang sức 3D.
- `src/app/checkout/page.tsx`, `src/app/order-done/page.tsx`, `src/app/orders/page.tsx`: Luồng giỏ hàng, thanh toán trực tuyến / COD, tạo đơn `POST /api/orders` và tra cứu đơn.
- `src/app/story/page.tsx`: Câu chuyện thương hiệu.
- `src/app/admin/page.tsx`: Cổng quản trị 5 tab (Tổng quan KPI, Hàng hóa CRUD, Đơn hàng 6 trạng thái, Phản hồi & Ticket Chat AI, Cài đặt cửa hàng).

### B. Components (`src/components/`)
- `src/components/studio-three-canvas.tsx`: Engine Three.js render vòng/dây chuyền 3D, giữ nguyên vị trí các charm đã chỉnh khi thêm charm mới, vật liệu đậm màu dễ nhìn.
- `src/components/quick-customize-modal.tsx`: Modal xem nhanh sản phẩm (ảnh `1:1`, tùy chỉnh nhanh, thêm giỏ hàng).
- `src/components/support-chat-widget.tsx`: Widget chat nổi 3 kênh gồm Zalo (`https://zalo.me/0786398998`), Messenger (`https://m.me/astrixjewelry.vn`) và ASTRIX Concierge (AI Chatbox).
- `src/components/site-header.tsx`, `src/components/site-footer.tsx`, `src/components/site-overlays.tsx`: Thanh điều hướng, giỏ hàng slide-over, link vào `/admin` ở footer.

### C. State & Dữ liệu Frontend (`src/context/`, `src/data/`)
- `src/context/store-context.tsx`: Quản lý giỏ hàng, lịch sử đơn hàng, `recentlyViewed` (`localStorage['astrix_recent_v1']`).
- `src/data/catalog.ts`: Kiểu dữ liệu sản phẩm (`CategoryId`, `price` số nguyên VND), charm và dữ liệu seed.

### D. Backend, Bảo mật & API (`src/lib/`, `src/app/api/`)
- `src/lib/server-db.ts`: Tầng đọc/ghi dữ liệu (`products`, `orders`, `feedbacks`, `settings`) trên `data/store-db.json` với hàng đợi ghi tuần tự.
- `src/lib/admin-auth.ts`: Xác thực Admin bằng cookie `HttpOnly` ký `HMAC-SHA256` (TTL 12h), so sánh timing-safe và rate-limit đăng nhập (8 lần / 15 phút).
- `src/lib/supabase.ts`: File khởi tạo sẵn Supabase client (chưa nối vào `server-db.ts`).
- `src/app/api/admin/auth/route.ts`: `GET` / `POST` / `DELETE` phiên đăng nhập Admin.
- `src/app/api/products/route.ts` & `src/app/api/products/[id]/route.ts`: CRUD hàng hóa.
- `src/app/api/orders/route.ts` & `src/app/api/orders/[id]/route.ts`: Tạo đơn (tự trừ tồn kho) và cập nhật trạng thái đơn.
- `src/app/api/feedback/route.ts` & `src/app/api/feedback/[id]/route.ts`: Lưu đánh giá/phản hồi (tự tính lại điểm sao sản phẩm), xử lý hoặc xóa ticket.
- `src/app/api/settings/route.ts`: Đọc và cập nhật cấu hình cửa hàng (Zalo, Messenger, hotline, banner).
- `src/app/api/chat/route.ts`: AI Chatbox dùng `gemini-3.5-flash` (kèm chuỗi fallback), tự tạo ticket `chat_escalation` trong DB khi cần nhân viên hỗ trợ.

---

## 3. Quy ước quan trọng khi sửa tiếp

1. **Tiền tệ luôn là số nguyên (VND):** Không dùng số thực (`float`/`double`) cho giá tiền hoặc tổng đơn.
2. **Không dùng AI Try-On:** Tính năng ghép ảnh thử đồ đã bỏ hoàn toàn theo quyết định sản phẩm, không thêm lại.
3. **Văn phong giao diện:** Không dùng dấu gạch ngang dài hoặc ký tự đặc biệt kiểu AI trong nội dung hiển thị cho khách hàng.
4. **Tầng Database:** Tất cả API route đều đi qua `src/lib/server-db.ts`. Khi chuyển sang Supabase, giữ nguyên tên hàm và kiểu trả về trong `server-db.ts` để không phải sửa các API route và giao diện.

---

## 4. Việc cần làm tiếp theo

1. **Chuyển Database từ JSON sang Supabase (Ưu tiên 1):**
   - Tạo project miễn phí trên Supabase và tạo 4 bảng (`products`, `orders`, `feedbacks`, `settings`) theo cấu trúc trong `data/store-db.json`.
   - Cập nhật `src/lib/server-db.ts` dùng `@supabase/supabase-js` (`SUPABASE_SERVICE_ROLE_KEY`) thay cho đọc/ghi file JSON.
2. **Kiểm tra Build & Deploy lên Vercel (Ưu tiên 2):**
   - Chạy `npx next typegen`, `npx tsc --noEmit`, `npm run lint` và `npm run build`.
   - Đẩy repo lên GitHub, import vào Vercel (Root Directory: `astrix-web`) và điền đủ biến môi trường.
3. **Tính năng mở rộng tùy chọn:** Bổ sung Gift Set (combo quà tặng) hoặc Stack Ring (gợi ý phối nhẫn) nếu còn thời gian.

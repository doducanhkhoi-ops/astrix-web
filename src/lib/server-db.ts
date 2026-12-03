import fs from 'node:fs/promises';
import path from 'node:path';
import { ASTRIX_PRODUCTS, AstrixProduct, CategoryId, VoucherScope } from '@/data/catalog';
import { isSupabaseServerConfigured } from './supabase-admin';
import {
  createFeedbackInSupabase,
  createOrderAtomicInSupabase,
  createProductInSupabase,
  deleteFeedbackInSupabase,
  deleteProductInSupabase,
  deleteVoucherInSupabase,
  getOrderByCodeFromSupabase,
  getOrderByIdFromSupabase,
  markOrderPaidIdempotentInSupabase,
  patchFeedbackInSupabase,
  patchProductInSupabase,
  readDbFromSupabase,
  reorderProductsInSupabase,
  toggleVoucherInSupabase,
  updateOrderInSupabase,
  updateSettingsInSupabase,
  upsertVoucherInSupabase
} from './supabase-store';

export interface AdminProduct extends AstrixProduct {
  stock: number;
  active: boolean;
  rating: number;
  reviewCount: number;
  updatedAt: string;
}

export type OrderStatus = 'pending' | 'crafting' | 'shipped' | 'delivering' | 'delivered' | 'cancelled';
export type PaymentStatus = 'unpaid' | 'paid' | 'expired' | 'refunded';

export interface OrderItemRecord {
  id: string;
  sku: string;
  name: string;
  price: number;
  qty: number;
  material: string;
  size: string;
  charmNames?: string[];
  engraving?: string;
  image?: string;
}

export interface VoucherRecord {
  code: string;
  scope?: VoucherScope;
  targetCategory?: CategoryId;
  targetProductIds?: string[];
  type: 'percent' | 'fixed';
  value: number;
  minOrder: number;
  active: boolean;
  note?: string;
}

export interface OrderRecord {
  id: string;
  orderCode?: number;
  userId?: string;
  createdAt: string;
  customerName: string;
  phone: string;
  email?: string;
  address: string;
  giftNote?: string;
  paymentMethod: 'COD' | 'VietQR';
  paymentStatus?: PaymentStatus;
  paymentUrl?: string;
  qrCode?: string;
  items: OrderItemRecord[];
  subtotal: number;
  discount?: number;
  voucherCode?: string;
  shippingFee: number;
  total: number;
  status: OrderStatus;
}

export type FeedbackType = 'review' | 'chat_escalation' | 'contact';
export type FeedbackStatus = 'open' | 'replied' | 'resolved' | 'hidden';

export interface FeedbackRecord {
  id: string;
  type: FeedbackType;
  productId?: string;
  productName?: string;
  customerName: string;
  contact?: string;
  rating?: number;
  message: string;
  channel: 'web' | 'zalo' | 'messenger';
  status: FeedbackStatus;
  adminReply?: string;
  createdAt: string;
}

export interface StoreSettings {
  zaloUrl: string;
  messengerUrl: string;
  promoBanner: string;
  hotline: string;
  storeEmail: string;
}

export interface StoreDatabase {
  products: AdminProduct[];
  orders: OrderRecord[];
  feedbacks: FeedbackRecord[];
  vouchers: VoucherRecord[];
  settings: StoreSettings;
}

const DB_DIR = path.join(process.cwd(), 'data');
const DB_PATH = path.join(DB_DIR, 'store-db.json');

let writeQueue: Promise<unknown> = Promise.resolve();

function createInitialDb(): StoreDatabase {
  const now = new Date().toISOString();
  const seededProducts: AdminProduct[] = ASTRIX_PRODUCTS.map((p, idx) => ({
    ...p,
    stock: [18, 12, 9, 15, 7][idx] ?? 10,
    active: true,
    rating: [4.9, 5.0, 4.8, 4.9, 4.9][idx] ?? 4.9,
    reviewCount: [42, 36, 21, 29, 18][idx] ?? 12,
    updatedAt: now
  }));

  const seededOrders: OrderRecord[] = [
    {
      id: 'AST-261124-01',
      createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
      customerName: 'Nguyễn Minh Thư',
      phone: '0908 123 456',
      email: 'minhthu@example.com',
      address: '142 Võ Văn Tần, Quận 3, TP.HCM',
      giftNote: 'Chúc mừng sinh nhật tuổi 21 thật rực rỡ!',
      paymentMethod: 'VietQR',
      items: [
        {
          id: 'day-chuyen-mistflower',
          sku: 'AST-NC-001',
          name: 'Dây chuyền Mistflower',
          price: 680000,
          qty: 1,
          material: 'Bạc 925',
          size: '42cm',
          charmNames: ['Charm Trăng Xà Cừ'],
          engraving: 'THU',
          image: '/astrix-sample-images/products/1_main.jpg'
        }
      ],
      subtotal: 680000,
      shippingFee: 0,
      total: 680000,
      status: 'crafting'
    },
    {
      id: 'AST-261126-02',
      createdAt: new Date(Date.now() - 3600000 * 6).toISOString(),
      customerName: 'Trần Gia Hân',
      phone: '0933 889 210',
      email: 'giahan@example.com',
      address: '28 Thảo Điền, TP. Thủ Đức, TP.HCM',
      paymentMethod: 'COD',
      items: [
        {
          id: 'vong-da-pastel',
          sku: 'AST-BR-002',
          name: 'Vòng tay Đá Pastel',
          price: 420000,
          qty: 1,
          material: 'Bạc 925',
          size: '15cm',
          image: '/astrix-sample-images/products/2_main.jpg'
        }
      ],
      subtotal: 420000,
      shippingFee: 30000,
      total: 450000,
      status: 'pending'
    }
  ];

  const seededFeedbacks: FeedbackRecord[] = [
    {
      id: 'FB-001',
      type: 'review',
      productId: 'day-chuyen-mistflower',
      productName: 'Dây chuyền Mistflower',
      customerName: 'Lê Ngọc Anh',
      rating: 5,
      message: 'Dây bạc 925 rất sáng, mặt đá thạch anh hồng trong và nhẹ cổ. Đóng hộp quà kèm thiệp viết tay rất chỉn chu.',
      channel: 'web',
      status: 'replied',
      adminReply: 'ASTRIX cảm ơn Ngọc Anh đã yêu thích Mistflower! Đừng quên nhắn Studio khi cần hỗ trợ đánh sáng miễn phí trọn đời nhé.',
      createdAt: new Date(Date.now() - 86400000 * 4).toISOString()
    },
    {
      id: 'FB-002',
      type: 'review',
      productId: 'vong-da-pastel',
      productName: 'Vòng tay Đá Pastel',
      customerName: 'Phạm Bảo Trâm',
      rating: 5,
      message: 'Xâu đúng size cổ tay 15cm đeo cực kỳ vừa vặn, phối thêm charm xà cừ nhìn ngoài đời còn đẹp hơn hình.',
      channel: 'web',
      status: 'open',
      createdAt: new Date(Date.now() - 86400000 * 2).toISOString()
    },
    {
      id: 'FB-003',
      type: 'chat_escalation',
      customerName: 'Khách cần đặt quà doanh nghiệp',
      contact: '0912 445 778',
      message: '[AI chuyển tiếp] Khách muốn đặt 15 bộ quà vòng tay khắc tên riêng cho sự kiện cuối năm, cần báo giá chiết khấu.',
      channel: 'zalo',
      status: 'open',
      createdAt: new Date(Date.now() - 3600000 * 3).toISOString()
    }
  ];

  return {
    products: seededProducts,
    orders: seededOrders,
    feedbacks: seededFeedbacks,
    vouchers: [
      {
        code: 'ASTRIX10',
        scope: 'all',
        type: 'percent',
        value: 10,
        minOrder: 300000,
        active: true,
        note: 'Giảm 10% toàn cửa hàng cho đơn từ 300.000đ'
      },
      {
        code: 'NOELRING20',
        scope: 'category',
        targetCategory: 'rings',
        type: 'percent',
        value: 20,
        minOrder: 0,
        active: true,
        note: 'Giảm 20% riêng cho Nhẫn bạc 925 dịp lễ'
      },
      {
        code: 'FREESHIP30',
        scope: 'all',
        type: 'fixed',
        value: 30000,
        minOrder: 250000,
        active: true,
        note: 'Giảm 30.000đ phí vận chuyển'
      }
    ],
    settings: {
      zaloUrl: process.env.NEXT_PUBLIC_ZALO_URL || 'https://zalo.me/0786398998',
      messengerUrl: process.env.NEXT_PUBLIC_MESSENGER_URL || 'https://m.me/astrixjewelry.vn',
      promoBanner: 'Miễn phí giao hàng toàn quốc cho đơn từ 600.000đ · Xem bộ sưu tập',
      hotline: '0786 398 998',
      storeEmail: 'care@astrix.vn'
    }
  };
}

function assertWritableLocalOrSupabase() {
  if (!isSupabaseServerConfigured() && process.env.VERCEL === '1') {
    throw new Error(
      'Vercel environment requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.'
    );
  }
}

export async function readDb(): Promise<StoreDatabase> {
  if (isSupabaseServerConfigured()) {
    return readDbFromSupabase();
  }
  assertWritableLocalOrSupabase();
  try {
    const raw = await fs.readFile(DB_PATH, 'utf8');
    const parsed = JSON.parse(raw) as StoreDatabase;
    if (!Array.isArray(parsed.vouchers)) {
      parsed.vouchers = createInitialDb().vouchers;
    }
    if (Array.isArray(parsed.products)) {
      const existingIds = new Set(parsed.products.map((p) => p.id));
      const now = new Date().toISOString();
      for (const seed of ASTRIX_PRODUCTS) {
        if (!existingIds.has(seed.id)) {
          parsed.products.push({
            ...seed,
            stock: 12,
            active: true,
            rating: 4.9,
            reviewCount: 14,
            updatedAt: now
          });
        }
      }
    }
    return parsed;
  } catch {
    const initial = createInitialDb();
    await fs.mkdir(DB_DIR, { recursive: true });
    await fs.writeFile(DB_PATH, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
}

export async function mutateDb<T>(updater: (db: StoreDatabase) => T | Promise<T>): Promise<T> {
  assertWritableLocalOrSupabase();
  const run = async () => {
    const db = await readDb();
    const result = await updater(db);
    await fs.mkdir(DB_DIR, { recursive: true });
    await fs.writeFile(DB_PATH, JSON.stringify(db, null, 2), 'utf8');
    return result;
  };
  const next = writeQueue.then(run, run);
  writeQueue = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

export async function getOrderById(id: string): Promise<OrderRecord | null> {
  if (isSupabaseServerConfigured()) return getOrderByIdFromSupabase(id);
  const db = await readDb();
  return db.orders.find((o) => o.id === id) || null;
}

export async function getOrderByCode(orderCode: number): Promise<OrderRecord | null> {
  if (isSupabaseServerConfigured()) return getOrderByCodeFromSupabase(orderCode);
  const db = await readDb();
  return db.orders.find((o) => o.orderCode === orderCode) || null;
}

export async function createOrderAtomic(
  order: OrderRecord,
  stockDecrements: Array<{ id: string; qty: number }>
): Promise<OrderRecord> {
  if (isSupabaseServerConfigured()) {
    return createOrderAtomicInSupabase(order, stockDecrements);
  }
  return mutateDb((db) => {
    for (const dec of stockDecrements) {
      const prod = db.products.find((p) => p.id === dec.id);
      if (!prod) throw new Error(`PRODUCT_NOT_FOUND:${dec.id}`);
      if (!prod.active) throw new Error(`PRODUCT_INACTIVE:${dec.id}`);
      if (prod.stock < dec.qty) throw new Error(`OUT_OF_STOCK:${dec.id}:${prod.stock}`);
    }
    for (const dec of stockDecrements) {
      const prod = db.products.find((p) => p.id === dec.id);
      if (prod) prod.stock = Math.max(0, prod.stock - dec.qty);
    }
    db.orders.unshift(order);
    return order;
  });
}

export async function updateOrderRecord(
  id: string,
  patch: {
    status?: OrderStatus;
    paymentStatus?: PaymentStatus;
    orderCode?: number;
    paymentUrl?: string;
    qrCode?: string;
  }
): Promise<OrderRecord | null> {
  if (isSupabaseServerConfigured()) return updateOrderInSupabase(id, patch);
  return mutateDb((db) => {
    const order = db.orders.find((o) => o.id === id);
    if (!order) return null;
    if (patch.status && patch.status !== order.status) {
      const movingToCancelled = patch.status === 'cancelled' && order.status !== 'cancelled';
      const restoringFromCancelled = order.status === 'cancelled' && patch.status !== 'cancelled';
      if (movingToCancelled || restoringFromCancelled) {
        for (const item of order.items) {
          const prod = db.products.find((p) => p.id === item.id);
          if (prod) {
            prod.stock = movingToCancelled
              ? prod.stock + item.qty
              : Math.max(0, prod.stock - item.qty);
          }
        }
      }
      order.status = patch.status;
    }
    if (patch.paymentStatus !== undefined) order.paymentStatus = patch.paymentStatus;
    if (patch.orderCode !== undefined) order.orderCode = patch.orderCode;
    if (patch.paymentUrl !== undefined) order.paymentUrl = patch.paymentUrl;
    if (patch.qrCode !== undefined) order.qrCode = patch.qrCode;
    return order;
  });
}

export async function markOrderPaidIdempotent(
  orderCode: number,
  eventId: string,
  payload: unknown
): Promise<{ alreadyProcessed: boolean; order: OrderRecord | null }> {
  if (isSupabaseServerConfigured()) {
    return markOrderPaidIdempotentInSupabase(orderCode, eventId, payload);
  }
  return mutateDb((db) => {
    const order = db.orders.find((o) => o.orderCode === orderCode);
    if (!order) return { alreadyProcessed: false, order: null };
    if (order.paymentStatus === 'paid') return { alreadyProcessed: true, order };
    order.paymentStatus = 'paid';
    if (order.status === 'pending') order.status = 'crafting';
    return { alreadyProcessed: false, order };
  });
}

export async function createProductRecord(product: AdminProduct): Promise<AdminProduct> {
  if (isSupabaseServerConfigured()) return createProductInSupabase(product);
  return mutateDb((db) => {
    db.products.push(product);
    return product;
  });
}

export async function updateProductRecord(
  id: string,
  patch: Partial<AdminProduct>
): Promise<AdminProduct | null> {
  if (isSupabaseServerConfigured()) return patchProductInSupabase(id, patch);
  return mutateDb((db) => {
    const target = db.products.find((p) => p.id === id);
    if (!target) return null;
    Object.assign(target, patch, { updatedAt: new Date().toISOString() });
    return target;
  });
}

export async function deleteProductRecord(id: string): Promise<boolean> {
  if (isSupabaseServerConfigured()) return deleteProductInSupabase(id);
  return mutateDb((db) => {
    const before = db.products.length;
    db.products = db.products.filter((p) => p.id !== id);
    return db.products.length < before;
  });
}

export async function reorderProductRecords(orderedIds: string[]): Promise<AdminProduct[]> {
  if (isSupabaseServerConfigured()) return reorderProductsInSupabase(orderedIds);
  return mutateDb((db) => {
    const byId = new Map(db.products.map((p) => [p.id, p]));
    const nextList: AdminProduct[] = [];
    for (const id of orderedIds) {
      const item = byId.get(id);
      if (item) {
        nextList.push(item);
        byId.delete(id);
      }
    }
    for (const leftover of byId.values()) nextList.push(leftover);
    db.products = nextList;
    return nextList;
  });
}

export async function upsertVoucherRecord(voucher: VoucherRecord): Promise<VoucherRecord> {
  if (isSupabaseServerConfigured()) return upsertVoucherInSupabase(voucher);
  return mutateDb((db) => {
    const idx = db.vouchers.findIndex((v) => v.code === voucher.code);
    if (idx >= 0) db.vouchers[idx] = voucher;
    else db.vouchers.push(voucher);
    return voucher;
  });
}

export async function toggleVoucherRecord(code: string): Promise<VoucherRecord | null> {
  if (isSupabaseServerConfigured()) return toggleVoucherInSupabase(code);
  return mutateDb((db) => {
    const target = db.vouchers.find((v) => v.code === code.trim().toUpperCase());
    if (!target) return null;
    target.active = !target.active;
    return target;
  });
}

export async function deleteVoucherRecord(code: string): Promise<boolean> {
  if (isSupabaseServerConfigured()) return deleteVoucherInSupabase(code);
  return mutateDb((db) => {
    const before = db.vouchers.length;
    db.vouchers = db.vouchers.filter((v) => v.code !== code.trim().toUpperCase());
    return db.vouchers.length < before;
  });
}

export async function createFeedbackRecord(fb: FeedbackRecord): Promise<FeedbackRecord> {
  if (isSupabaseServerConfigured()) return createFeedbackInSupabase(fb);
  return mutateDb((db) => {
    db.feedbacks.unshift(fb);
    if (fb.type === 'review' && fb.productId) {
      const prod = db.products.find((p) => p.id === fb.productId);
      if (prod) {
        const productReviews = db.feedbacks.filter(
          (f) => f.type === 'review' && f.productId === prod.id && f.status !== 'hidden'
        );
        const avg =
          productReviews.reduce((s, r) => s + (r.rating ?? 5), 0) /
          Math.max(1, productReviews.length);
        prod.rating = Number(avg.toFixed(1));
        prod.reviewCount = productReviews.length;
      }
    }
    return fb;
  });
}

export async function updateFeedbackRecord(
  id: string,
  patch: { status?: FeedbackRecord['status']; adminReply?: string }
): Promise<FeedbackRecord | null> {
  if (isSupabaseServerConfigured()) return patchFeedbackInSupabase(id, patch);
  return mutateDb((db) => {
    const item = db.feedbacks.find((f) => f.id === id);
    if (!item) return null;
    if (patch.status) item.status = patch.status;
    if (patch.adminReply !== undefined) item.adminReply = patch.adminReply;
    if (item.type === 'review' && item.productId) {
      const prod = db.products.find((p) => p.id === item.productId);
      if (prod) {
        const visible = db.feedbacks.filter(
          (f) => f.type === 'review' && f.productId === prod.id && f.status !== 'hidden'
        );
        if (visible.length > 0) {
          prod.rating = Number(
            (visible.reduce((s, r) => s + (r.rating ?? 5), 0) / visible.length).toFixed(1)
          );
          prod.reviewCount = visible.length;
        }
      }
    }
    return item;
  });
}

export async function deleteFeedbackRecord(id: string): Promise<boolean> {
  if (isSupabaseServerConfigured()) return deleteFeedbackInSupabase(id);
  return mutateDb((db) => {
    const before = db.feedbacks.length;
    db.feedbacks = db.feedbacks.filter((f) => f.id !== id);
    return db.feedbacks.length < before;
  });
}

export async function updateSettingsRecord(patch: Partial<StoreSettings>): Promise<StoreSettings> {
  if (isSupabaseServerConfigured()) return updateSettingsInSupabase(patch);
  return mutateDb((db) => {
    Object.assign(db.settings, patch);
    return db.settings;
  });
}

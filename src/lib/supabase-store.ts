import { getSupabaseAdmin } from './supabase-admin';
import type {
  AdminProduct,
  FeedbackRecord,
  OrderRecord,
  OrderStatus,
  PaymentStatus,
  StoreDatabase,
  StoreSettings,
  VoucherRecord
} from './server-db';

/* eslint-disable @typescript-eslint/no-explicit-any */
const I18N_MARKER = '\n<!--astrix_i18n:';

function extractCraftNoteI18n(raw: string): {
  craftNote: string;
  nameEn?: string;
  shortDescEn?: string;
  model3dUrl?: string;
} {
  const idx = raw.indexOf(I18N_MARKER);
  if (idx === -1) return { craftNote: raw };
  const craftNote = raw.slice(0, idx);
  const tail = raw.slice(idx + I18N_MARKER.length);
  const endIdx = tail.indexOf('-->');
  if (endIdx === -1) return { craftNote };
  try {
    const parsed = JSON.parse(tail.slice(0, endIdx));
    return {
      craftNote,
      nameEn: typeof parsed.nameEn === 'string' ? parsed.nameEn : undefined,
      shortDescEn: typeof parsed.shortDescEn === 'string' ? parsed.shortDescEn : undefined,
      model3dUrl: typeof parsed.model3dUrl === 'string' ? parsed.model3dUrl : undefined
    };
  } catch {
    return { craftNote };
  }
}

function packCraftNoteI18n(
  craftNote: string,
  nameEn?: string,
  shortDescEn?: string,
  model3dUrl?: string
): string {
  const cleanNote = extractCraftNoteI18n(craftNote || '').craftNote;
  const n = nameEn?.trim();
  const d = shortDescEn?.trim();
  const m = model3dUrl?.trim();
  if (!n && !d && !m) return cleanNote;
  return `${cleanNote}${I18N_MARKER}${JSON.stringify({
    ...(n ? { nameEn: n } : {}),
    ...(d ? { shortDescEn: d } : {}),
    ...(m ? { model3dUrl: m } : {})
  })}-->`;
}

function mapProductRow(r: any): AdminProduct {
  const parsedI18n = extractCraftNoteI18n(r.craft_note || '');
  return {
    id: r.id,
    sku: r.sku,
    name: r.name,
    nameEn: r.name_en || parsedI18n.nameEn,
    category: r.category,
    categoryLabel: r.category_label,
    price: Number(r.price),
    originalPrice: r.original_price != null ? Number(r.original_price) : undefined,
    material: r.material,
    dualMaterial: Boolean(r.dual_material),
    image: r.image,
    hoverImage: r.hover_image,
    sizes: Array.isArray(r.sizes) ? r.sizes : [],
    defaultSize: r.default_size || '',
    charmSupported: Boolean(r.charm_supported),
    model3dUrl: r.model_3d_url || parsedI18n.model3dUrl,
    badge: r.badge || 'Mới',
    giftOccasion: r.gift_occasion || undefined,
    shortDesc: r.short_desc || '',
    shortDescEn: r.short_desc_en || parsedI18n.shortDescEn,
    craftNote: parsedI18n.craftNote,
    setItems: Array.isArray(r.set_items) && r.set_items.length > 0 ? r.set_items : undefined,
    stoneVariants:
      Array.isArray(r.stone_variants) && r.stone_variants.length > 0 ? r.stone_variants : undefined,
    stock: Number(r.stock ?? 0),
    active: r.active !== false,
    rating: Number(r.rating ?? 5),
    reviewCount: Number(r.review_count ?? 0),
    updatedAt: r.updated_at || new Date().toISOString()
  };
}

function mapProductToRow(p: AdminProduct, sortOrder?: number) {
  return {
    id: p.id,
    sku: p.sku,
    name: p.name,
    category: p.category,
    category_label: p.categoryLabel,
    price: Math.round(p.price),
    original_price: p.originalPrice != null ? Math.round(p.originalPrice) : null,
    material: p.material,
    dual_material: Boolean(p.dualMaterial),
    image: p.image,
    hover_image: p.hoverImage,
    sizes: p.sizes,
    default_size: p.defaultSize,
    charm_supported: Boolean(p.charmSupported),
    badge: p.badge,
    gift_occasion: p.giftOccasion || null,
    short_desc: p.shortDesc,
    craft_note: packCraftNoteI18n(p.craftNote || '', p.nameEn, p.shortDescEn, p.model3dUrl),
    set_items: p.setItems || [],
    stone_variants: p.stoneVariants || [],
    stock: Math.max(0, Math.round(p.stock)),
    active: Boolean(p.active),
    ...(sortOrder !== undefined ? { sort_order: sortOrder } : {}),
    rating: p.rating,
    review_count: p.reviewCount,
    updated_at: p.updatedAt || new Date().toISOString()
  };
}

function mapOrderRow(r: any): OrderRecord {
  return {
    id: r.id,
    orderCode: r.order_code != null ? Number(r.order_code) : undefined,
    userId: r.user_id || undefined,
    createdAt: r.created_at,
    customerName: r.customer_name,
    phone: r.phone,
    email: r.email || undefined,
    address: r.address,
    giftNote: r.gift_note || undefined,
    paymentMethod: r.payment_method === 'VietQR' ? 'VietQR' : 'COD',
    paymentStatus: (r.payment_status as PaymentStatus) || 'unpaid',
    paymentUrl: r.payment_url || undefined,
    qrCode: r.qr_code || undefined,
    items: Array.isArray(r.items) ? r.items : [],
    subtotal: Number(r.subtotal ?? 0),
    discount: r.discount != null ? Number(r.discount) : 0,
    voucherCode: r.voucher_code || undefined,
    shippingFee: Number(r.shipping_fee ?? 0),
    total: Number(r.total ?? 0),
    status: (r.status as OrderStatus) || 'pending'
  };
}

function mapVoucherRow(r: any): VoucherRecord {
  return {
    code: r.code,
    scope: r.scope || 'all',
    targetCategory: r.target_category || undefined,
    targetProductIds:
      Array.isArray(r.target_product_ids) && r.target_product_ids.length > 0
        ? r.target_product_ids
        : undefined,
    type: r.type === 'percent' ? 'percent' : 'fixed',
    value: Number(r.value ?? 0),
    minOrder: Number(r.min_order ?? 0),
    active: r.active !== false,
    note: r.note || undefined
  };
}

function mapFeedbackRow(r: any): FeedbackRecord {
  return {
    id: r.id,
    type: r.type,
    productId: r.product_id || undefined,
    productName: r.product_name || undefined,
    customerName: r.customer_name,
    contact: r.contact || undefined,
    rating: r.rating != null ? Number(r.rating) : undefined,
    message: r.message,
    channel: r.channel || 'web',
    status: r.status || 'open',
    adminReply: r.admin_reply || undefined,
    createdAt: r.created_at
  };
}

function mapSettingsRow(r: any): StoreSettings {
  return {
    zaloUrl: r?.zalo_url || process.env.NEXT_PUBLIC_ZALO_URL || 'https://zalo.me/0786398998',
    messengerUrl:
      r?.messenger_url || process.env.NEXT_PUBLIC_MESSENGER_URL || 'https://m.me/astrixjewelry.vn',
    promoBanner:
      r?.promo_banner || 'Miễn phí giao hàng toàn quốc cho đơn từ 600.000đ - Xem bộ sưu tập',
    hotline: r?.hotline || '0786 398 998',
    storeEmail: r?.store_email || 'care@astrix.vn'
  };
}
/* eslint-enable @typescript-eslint/no-explicit-any */

function requireAdmin() {
  const admin = getSupabaseAdmin();
  if (!admin) throw new Error('Supabase server client is not configured');
  return admin;
}

export async function readDbFromSupabase(): Promise<StoreDatabase> {
  const sb = requireAdmin();
  const [prodRes, ordRes, fbRes, vouRes, setRes] = await Promise.all([
    sb.from('products').select('*').order('sort_order', { ascending: true }),
    sb.from('orders').select('*').order('created_at', { ascending: false }),
    sb.from('feedbacks').select('*').order('created_at', { ascending: false }),
    sb.from('vouchers').select('*').order('created_at', { ascending: true }),
    sb.from('store_settings').select('*').eq('id', 'default').maybeSingle()
  ]);

  if (prodRes.error) throw new Error(`Supabase products error: ${prodRes.error.message}`);
  if (ordRes.error) throw new Error(`Supabase orders error: ${ordRes.error.message}`);
  if (fbRes.error) throw new Error(`Supabase feedbacks error: ${fbRes.error.message}`);
  if (vouRes.error) throw new Error(`Supabase vouchers error: ${vouRes.error.message}`);
  if (setRes.error) throw new Error(`Supabase settings error: ${setRes.error.message}`);

  return {
    products: (prodRes.data || []).map(mapProductRow),
    orders: (ordRes.data || []).map(mapOrderRow),
    feedbacks: (fbRes.data || []).map(mapFeedbackRow),
    vouchers: (vouRes.data || []).map(mapVoucherRow),
    settings: mapSettingsRow(setRes.data)
  };
}

export async function getOrderByIdFromSupabase(id: string): Promise<OrderRecord | null> {
  const sb = requireAdmin();
  const { data, error } = await sb.from('orders').select('*').eq('id', id).maybeSingle();
  if (error || !data) return null;
  return mapOrderRow(data);
}

export async function getOrderByCodeFromSupabase(orderCode: number): Promise<OrderRecord | null> {
  const sb = requireAdmin();
  const { data, error } = await sb.from('orders').select('*').eq('order_code', orderCode).maybeSingle();
  if (error || !data) return null;
  return mapOrderRow(data);
}

export async function createOrderAtomicInSupabase(
  order: OrderRecord,
  stockDecrements: Array<{ id: string; qty: number }>
): Promise<OrderRecord> {
  const sb = requireAdmin();
  const { error } = await sb.rpc('create_order_atomic', {
    p_order: order,
    p_stock_decrements: stockDecrements
  });
  if (error) {
    throw new Error(error.message);
  }
  return order;
}

export async function updateOrderInSupabase(
  id: string,
  patch: {
    status?: OrderStatus;
    paymentStatus?: PaymentStatus;
    orderCode?: number;
    paymentUrl?: string;
    qrCode?: string;
  }
): Promise<OrderRecord | null> {
  const sb = requireAdmin();
  const existing = await getOrderByIdFromSupabase(id);
  if (!existing) return null;

  // Adjust stock if status transitions to/from cancelled
  if (patch.status && patch.status !== existing.status) {
    const movingToCancelled = patch.status === 'cancelled' && existing.status !== 'cancelled';
    const restoringFromCancelled = existing.status === 'cancelled' && patch.status !== 'cancelled';
    if (movingToCancelled || restoringFromCancelled) {
      for (const item of existing.items) {
        const { data: prod } = await sb
          .from('products')
          .select('stock')
          .eq('id', item.id)
          .maybeSingle();
        if (prod) {
          const nextStock = movingToCancelled
            ? Number(prod.stock) + item.qty
            : Math.max(0, Number(prod.stock) - item.qty);
          await sb
            .from('products')
            .update({ stock: nextStock, updated_at: new Date().toISOString() })
            .eq('id', item.id);
        }
      }
    }
  }

  const updatePayload: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (patch.status !== undefined) updatePayload.status = patch.status;
  if (patch.paymentStatus !== undefined) updatePayload.payment_status = patch.paymentStatus;
  if (patch.orderCode !== undefined) updatePayload.order_code = patch.orderCode;
  if (patch.paymentUrl !== undefined) updatePayload.payment_url = patch.paymentUrl;
  if (patch.qrCode !== undefined) updatePayload.qr_code = patch.qrCode;

  const { data, error } = await sb
    .from('orders')
    .update(updatePayload)
    .eq('id', id)
    .select('*')
    .single();
  if (error || !data) return null;
  return mapOrderRow(data);
}

export async function createProductInSupabase(product: AdminProduct): Promise<AdminProduct> {
  const sb = requireAdmin();
  const { count } = await sb.from('products').select('id', { count: 'exact', head: true });
  const row = mapProductToRow(product, count ?? 0);
  const { data, error } = await sb.from('products').insert(row).select('*').single();
  if (error || !data) throw new Error(error?.message || 'Insert product failed');
  return mapProductRow(data);
}

export async function patchProductInSupabase(
  id: string,
  patch: Partial<AdminProduct>
): Promise<AdminProduct | null> {
  const sb = requireAdmin();
  const { data: current } = await sb.from('products').select('*').eq('id', id).maybeSingle();
  if (!current) return null;
  const merged: AdminProduct = {
    ...mapProductRow(current),
    ...patch,
    updatedAt: new Date().toISOString()
  };
  const { data, error } = await sb
    .from('products')
    .update(mapProductToRow(merged))
    .eq('id', id)
    .select('*')
    .single();
  if (error || !data) return null;
  return mapProductRow(data);
}

export async function deleteProductInSupabase(id: string): Promise<boolean> {
  const sb = requireAdmin();
  const { data, error } = await sb.from('products').delete().eq('id', id).select('id');
  if (error) return false;
  return Array.isArray(data) && data.length > 0;
}

export async function reorderProductsInSupabase(
  orderedIds: string[]
): Promise<AdminProduct[]> {
  const sb = requireAdmin();
  await Promise.all(
    orderedIds.map((id, idx) => sb.from('products').update({ sort_order: idx }).eq('id', id))
  );
  const { data } = await sb.from('products').select('*').order('sort_order', { ascending: true });
  return (data || []).map(mapProductRow);
}

export async function upsertVoucherInSupabase(voucher: VoucherRecord): Promise<VoucherRecord> {
  const sb = requireAdmin();
  const row = {
    code: voucher.code.toUpperCase(),
    scope: voucher.scope || 'all',
    target_category: voucher.targetCategory || null,
    target_product_ids: voucher.targetProductIds || [],
    type: voucher.type,
    value: Math.round(voucher.value),
    min_order: Math.round(voucher.minOrder),
    active: voucher.active,
    note: voucher.note || null
  };
  const { data, error } = await sb
    .from('vouchers')
    .upsert(row, { onConflict: 'code' })
    .select('*')
    .single();
  if (error || !data) throw new Error(error?.message || 'Upsert voucher failed');
  return mapVoucherRow(data);
}

export async function toggleVoucherInSupabase(code: string): Promise<VoucherRecord | null> {
  const sb = requireAdmin();
  const cleanCode = code.trim().toUpperCase();
  const { data: current } = await sb.from('vouchers').select('*').eq('code', cleanCode).maybeSingle();
  if (!current) return null;
  const { data, error } = await sb
    .from('vouchers')
    .update({ active: !current.active })
    .eq('code', cleanCode)
    .select('*')
    .single();
  if (error || !data) return null;
  return mapVoucherRow(data);
}

export async function deleteVoucherInSupabase(code: string): Promise<boolean> {
  const sb = requireAdmin();
  const { data, error } = await sb
    .from('vouchers')
    .delete()
    .eq('code', code.trim().toUpperCase())
    .select('code');
  if (error) return false;
  return Array.isArray(data) && data.length > 0;
}

async function recomputeProductRatingInSupabase(productId?: string) {
  if (!productId) return;
  const sb = requireAdmin();
  const { data: reviews } = await sb
    .from('feedbacks')
    .select('rating')
    .eq('type', 'review')
    .eq('product_id', productId)
    .neq('status', 'hidden');
  if (!reviews || reviews.length === 0) return;
  const valid = reviews.filter((r) => typeof r.rating === 'number');
  if (valid.length === 0) return;
  const avg = Number(
    (valid.reduce((s, r) => s + Number(r.rating), 0) / valid.length).toFixed(1)
  );
  await sb
    .from('products')
    .update({ rating: avg, review_count: valid.length })
    .eq('id', productId);
}

export async function createFeedbackInSupabase(fb: FeedbackRecord): Promise<FeedbackRecord> {
  const sb = requireAdmin();
  const { data, error } = await sb
    .from('feedbacks')
    .insert({
      id: fb.id,
      type: fb.type,
      product_id: fb.productId || null,
      product_name: fb.productName || null,
      customer_name: fb.customerName,
      contact: fb.contact || null,
      rating: fb.rating ?? null,
      message: fb.message,
      channel: fb.channel,
      status: fb.status,
      admin_reply: fb.adminReply || null,
      created_at: fb.createdAt
    })
    .select('*')
    .single();
  if (error || !data) throw new Error(error?.message || 'Insert feedback failed');
  if (fb.type === 'review' && fb.productId) {
    await recomputeProductRatingInSupabase(fb.productId);
  }
  return mapFeedbackRow(data);
}

export async function patchFeedbackInSupabase(
  id: string,
  patch: { status?: FeedbackRecord['status']; adminReply?: string }
): Promise<FeedbackRecord | null> {
  const sb = requireAdmin();
  const { data: current } = await sb.from('feedbacks').select('*').eq('id', id).maybeSingle();
  if (!current) return null;

  const updatePayload: Record<string, unknown> = {};
  if (patch.status) updatePayload.status = patch.status;
  if (patch.adminReply !== undefined) updatePayload.admin_reply = patch.adminReply;

  const { data, error } = await sb
    .from('feedbacks')
    .update(updatePayload)
    .eq('id', id)
    .select('*')
    .single();
  if (error || !data) return null;
  if (current.type === 'review' && current.product_id) {
    await recomputeProductRatingInSupabase(current.product_id);
  }
  return mapFeedbackRow(data);
}

export async function deleteFeedbackInSupabase(id: string): Promise<boolean> {
  const sb = requireAdmin();
  const { data: current } = await sb.from('feedbacks').select('type, product_id').eq('id', id).maybeSingle();
  const { data, error } = await sb.from('feedbacks').delete().eq('id', id).select('id');
  if (error || !data || data.length === 0) return false;
  if (current?.type === 'review' && current.product_id) {
    await recomputeProductRatingInSupabase(current.product_id);
  }
  return true;
}

export async function updateSettingsInSupabase(
  patch: Partial<StoreSettings>
): Promise<StoreSettings> {
  const sb = requireAdmin();
  const { data: current } = await sb
    .from('store_settings')
    .select('*')
    .eq('id', 'default')
    .maybeSingle();
  const merged = {
    ...mapSettingsRow(current),
    ...patch
  };
  const { data, error } = await sb
    .from('store_settings')
    .upsert(
      {
        id: 'default',
        zalo_url: merged.zaloUrl,
        messenger_url: merged.messengerUrl,
        promo_banner: merged.promoBanner,
        hotline: merged.hotline,
        store_email: merged.storeEmail,
        updated_at: new Date().toISOString()
      },
      { onConflict: 'id' }
    )
    .select('*')
    .single();
  if (error || !data) throw new Error(error?.message || 'Update settings failed');
  return mapSettingsRow(data);
}

export async function markOrderPaidIdempotentInSupabase(
  orderCode: number,
  eventId: string,
  payload: unknown
): Promise<{ alreadyProcessed: boolean; order: OrderRecord | null }> {
  const sb = requireAdmin();

  const { data: ord } = await sb
    .from('orders')
    .select('*')
    .eq('order_code', orderCode)
    .maybeSingle();

  const { error: insertErr } = await sb.from('processed_webhook_events').insert({
    event_id: eventId,
    order_id: ord?.id || null,
    provider: 'payos',
    status: 'completed',
    payload
  });

  if (insertErr) {
    // 23505 = unique_violation (already processed)
    if (insertErr.code === '23505') {
      return { alreadyProcessed: true, order: ord ? mapOrderRow(ord) : null };
    }
    throw new Error(insertErr.message);
  }

  if (!ord) {
    return { alreadyProcessed: false, order: null };
  }

  const { data: updated } = await sb
    .from('orders')
    .update({
      payment_status: 'paid',
      status: ord.status === 'pending' ? 'crafting' : ord.status,
      updated_at: new Date().toISOString()
    })
    .eq('id', ord.id)
    .select('*')
    .single();

  return { alreadyProcessed: false, order: updated ? mapOrderRow(updated) : mapOrderRow(ord) };
}

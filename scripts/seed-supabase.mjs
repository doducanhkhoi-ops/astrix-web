import fs from 'node:fs/promises';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';

async function loadEnvLocal() {
  for (const file of ['.env.local', '.env']) {
    try {
      const raw = await fs.readFile(path.join(process.cwd(), file), 'utf8');
      for (const line of raw.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        const eq = trimmed.indexOf('=');
        if (eq === -1) continue;
        const key = trimmed.slice(0, eq).trim();
        const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
        if (!process.env[key]) process.env[key] = val;
      }
    } catch {
      // ignore missing file
    }
  }
}

async function main() {
  await loadEnvLocal();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local');
    process.exit(1);
  }

  const supabase = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  });

  const dbPath = path.join(process.cwd(), 'data', 'store-db.json');
  const raw = await fs.readFile(dbPath, 'utf8');
  const db = JSON.parse(raw);

  // 1. Seed products
  if (Array.isArray(db.products) && db.products.length > 0) {
    const rows = db.products.map((p, idx) => ({
      id: p.id,
      sku: p.sku,
      name: p.name,
      category: p.category,
      category_label: p.categoryLabel,
      price: Math.round(p.price),
      original_price: p.originalPrice ? Math.round(p.originalPrice) : null,
      material: p.material || 'Bạc 925',
      dual_material: Boolean(p.dualMaterial),
      image: p.image,
      hover_image: p.hoverImage,
      sizes: p.sizes || [],
      default_size: p.defaultSize || '',
      charm_supported: Boolean(p.charmSupported),
      badge: p.badge || 'Mới',
      gift_occasion: p.giftOccasion || null,
      short_desc: p.shortDesc || '',
      craft_note: p.craftNote || '',
      set_items: p.setItems || [],
      stone_variants: p.stoneVariants || [],
      stock: Number.isFinite(p.stock) ? p.stock : 10,
      active: p.active !== false,
      sort_order: idx,
      rating: Number.isFinite(p.rating) ? p.rating : 5,
      review_count: Number.isFinite(p.reviewCount) ? p.reviewCount : 0,
      updated_at: p.updatedAt || new Date().toISOString()
    }));
    const { error } = await supabase.from('products').upsert(rows, { onConflict: 'id' });
    if (error) throw new Error(`Seed products failed: ${error.message}`);
    console.log(`Seeded ${rows.length} products.`);
  }

  // 2. Seed vouchers
  if (Array.isArray(db.vouchers) && db.vouchers.length > 0) {
    const rows = db.vouchers.map((v) => ({
      code: String(v.code).toUpperCase(),
      scope: v.scope || 'all',
      target_category: v.targetCategory || null,
      target_product_ids: v.targetProductIds || [],
      type: v.type,
      value: Math.round(v.value),
      min_order: Math.round(v.minOrder || 0),
      active: v.active !== false,
      note: v.note || null
    }));
    const { error } = await supabase.from('vouchers').upsert(rows, { onConflict: 'code' });
    if (error) throw new Error(`Seed vouchers failed: ${error.message}`);
    console.log(`Seeded ${rows.length} vouchers.`);
  }

  // 3. Seed orders
  if (Array.isArray(db.orders) && db.orders.length > 0) {
    const rows = db.orders.map((o) => ({
      id: o.id,
      order_code: o.orderCode || null,
      created_at: o.createdAt || new Date().toISOString(),
      updated_at: new Date().toISOString(),
      customer_name: o.customerName,
      phone: o.phone,
      email: o.email || null,
      address: o.address,
      gift_note: o.giftNote || null,
      payment_method: o.paymentMethod === 'VietQR' ? 'VietQR' : 'COD',
      payment_status: o.paymentStatus || (o.paymentMethod === 'VietQR' && o.status !== 'pending' ? 'paid' : 'unpaid'),
      items: o.items || [],
      subtotal: Math.round(o.subtotal || 0),
      discount: Math.round(o.discount || 0),
      voucher_code: o.voucherCode || null,
      shipping_fee: Math.round(o.shippingFee || 0),
      total: Math.round(o.total || 0),
      status: o.status || 'pending'
    }));
    const { error } = await supabase.from('orders').upsert(rows, { onConflict: 'id' });
    if (error) throw new Error(`Seed orders failed: ${error.message}`);
    console.log(`Seeded ${rows.length} orders.`);
  }

  // 4. Seed feedbacks
  if (Array.isArray(db.feedbacks) && db.feedbacks.length > 0) {
    const rows = db.feedbacks.map((f) => ({
      id: f.id,
      type: f.type,
      product_id: f.productId || null,
      product_name: f.productName || null,
      customer_name: f.customerName,
      contact: f.contact || null,
      rating: f.rating ?? null,
      message: f.message,
      channel: f.channel || 'web',
      status: f.status || 'open',
      admin_reply: f.adminReply || null,
      created_at: f.createdAt || new Date().toISOString()
    }));
    const { error } = await supabase.from('feedbacks').upsert(rows, { onConflict: 'id' });
    if (error) throw new Error(`Seed feedbacks failed: ${error.message}`);
    console.log(`Seeded ${rows.length} feedbacks.`);
  }

  // 5. Seed settings
  if (db.settings) {
    const { error } = await supabase.from('store_settings').upsert({
      id: 'default',
      zalo_url: db.settings.zaloUrl,
      messenger_url: db.settings.messengerUrl,
      promo_banner: db.settings.promoBanner,
      hotline: db.settings.hotline,
      store_email: db.settings.storeEmail,
      updated_at: new Date().toISOString()
    }, { onConflict: 'id' });
    if (error) throw new Error(`Seed store_settings failed: ${error.message}`);
    console.log('Seeded store_settings.');
  }

  console.log('Supabase seed completed successfully!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

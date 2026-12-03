import assert from "node:assert/strict";
import crypto from "node:crypto";
import test from "node:test";
import {
  buildFallbackVietQRUrl,
  getStoreBankInfo,
  isPayOSConfigured,
  verifyPayOSWebhookSignature,
} from "../src/lib/payos.ts";

test("isPayOSConfigured requires clientId, apiKey, and checksumKey", () => {
  const prev = {
    id: process.env.PAYOS_CLIENT_ID,
    key: process.env.PAYOS_API_KEY,
    chk: process.env.PAYOS_CHECKSUM_KEY,
  };
  try {
    delete process.env.PAYOS_CLIENT_ID;
    delete process.env.PAYOS_API_KEY;
    delete process.env.PAYOS_CHECKSUM_KEY;
    assert.equal(isPayOSConfigured(), false);

    process.env.PAYOS_CLIENT_ID = "cid";
    process.env.PAYOS_API_KEY = "akey";
    process.env.PAYOS_CHECKSUM_KEY = "ckey";
    assert.equal(isPayOSConfigured(), true);
  } finally {
    if (prev.id !== undefined) process.env.PAYOS_CLIENT_ID = prev.id;
    else delete process.env.PAYOS_CLIENT_ID;
    if (prev.key !== undefined) process.env.PAYOS_API_KEY = prev.key;
    else delete process.env.PAYOS_API_KEY;
    if (prev.chk !== undefined) process.env.PAYOS_CHECKSUM_KEY = prev.chk;
    else delete process.env.PAYOS_CHECKSUM_KEY;
  }
});

test("buildFallbackVietQRUrl encodes orderId and rounds amount", () => {
  const { bankId, accountNo } = getStoreBankInfo();
  const url = buildFallbackVietQRUrl("AST123", 450000.4);
  assert.ok(url.startsWith(`https://img.vietqr.io/image/${encodeURIComponent(bankId)}-${encodeURIComponent(accountNo)}-compact2.png`));
  assert.ok(url.includes("amount=450000"));
  assert.ok(url.includes("addInfo=ASTRIX%20AST123"));
});

test("verifyPayOSWebhookSignature validates HMAC-SHA256 sorted payload", () => {
  const prev = process.env.PAYOS_CHECKSUM_KEY;
  try {
    process.env.PAYOS_CHECKSUM_KEY = "test-checksum-secret";
    const payload = { orderCode: 1001, amount: 250000, code: "00" };
    const canonical = "amount=250000&code=00&orderCode=1001";
    const validSig = crypto
      .createHmac("sha256", "test-checksum-secret")
      .update(canonical)
      .digest("hex");

    assert.equal(verifyPayOSWebhookSignature(payload, validSig), true);
    assert.equal(verifyPayOSWebhookSignature({ ...payload, amount: 1 }, validSig), false);
    assert.equal(verifyPayOSWebhookSignature(payload, "deadbeef"), false);
  } finally {
    if (prev !== undefined) process.env.PAYOS_CHECKSUM_KEY = prev;
    else delete process.env.PAYOS_CHECKSUM_KEY;
  }
});

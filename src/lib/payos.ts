import crypto from 'node:crypto';

export function isPayOSConfigured(): boolean {
  return Boolean(
    process.env.PAYOS_CLIENT_ID?.trim() &&
      process.env.PAYOS_API_KEY?.trim() &&
      process.env.PAYOS_CHECKSUM_KEY?.trim()
  );
}

export function getStoreBankInfo() {
  return {
    bankId: process.env.STORE_BANK_ID?.trim() || 'VietinBank',
    accountNo: process.env.STORE_BANK_ACCOUNT_NO?.trim() || '0786398998',
    accountName: process.env.STORE_BANK_ACCOUNT_NAME?.trim() || 'DO DUC ANH KHOI'
  };
}

export function buildFallbackVietQRUrl(orderId: string, amount: number): string {
  const { bankId, accountNo, accountName } = getStoreBankInfo();
  const safeAmount = Math.max(0, Math.round(amount));
  const addInfo = encodeURIComponent(`ASTRIX ${orderId}`);
  const accName = encodeURIComponent(accountName);
  return `https://img.vietqr.io/image/${encodeURIComponent(bankId)}-${encodeURIComponent(accountNo)}-compact2.png?amount=${safeAmount}&addInfo=${addInfo}&accountName=${accName}`;
}

function sortAndJoinForHmac(obj: Record<string, unknown>): string {
  return Object.keys(obj)
    .sort()
    .map((key) => {
      const val = obj[key];
      const str =
        val === null || val === undefined
          ? ''
          : typeof val === 'object'
            ? JSON.stringify(val)
            : String(val);
      return `${key}=${str}`;
    })
    .join('&');
}

export function verifyPayOSWebhookSignature(
  data: Record<string, unknown>,
  signature: string
): boolean {
  const checksumKey = process.env.PAYOS_CHECKSUM_KEY?.trim();
  if (!checksumKey || !signature) return false;
  const queryStr = sortAndJoinForHmac(data);
  const expected = crypto.createHmac('sha256', checksumKey).update(queryStr).digest('hex');
  const a = Buffer.from(signature.toLowerCase());
  const b = Buffer.from(expected.toLowerCase());
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function createPayOSPaymentLink(params: {
  orderCode: number;
  amount: number;
  description: string;
  returnUrl: string;
  cancelUrl: string;
}): Promise<{ checkoutUrl: string; qrCode: string }> {
  const clientId = process.env.PAYOS_CLIENT_ID!.trim();
  const apiKey = process.env.PAYOS_API_KEY!.trim();
  const checksumKey = process.env.PAYOS_CHECKSUM_KEY!.trim();

  const amount = Math.round(params.amount);
  const description = params.description.slice(0, 25);

  const signaturePayload = {
    amount,
    cancelUrl: params.cancelUrl,
    description,
    orderCode: params.orderCode,
    returnUrl: params.returnUrl
  };
  const signature = crypto
    .createHmac('sha256', checksumKey)
    .update(sortAndJoinForHmac(signaturePayload))
    .digest('hex');

  const res = await fetch('https://api-merchant.payos.vn/v2/payment-requests', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-client-id': clientId,
      'x-api-key': apiKey
    },
    signal: AbortSignal.timeout(7000),
    body: JSON.stringify({
      orderCode: params.orderCode,
      amount,
      description,
      returnUrl: params.returnUrl,
      cancelUrl: params.cancelUrl,
      signature
    })
  });

  const json = (await res.json()) as {
    code?: string;
    desc?: string;
    data?: { checkoutUrl?: string; qrCode?: string };
  };
  if (!res.ok || json.code !== '00' || !json.data?.checkoutUrl) {
    throw new Error(json.desc || 'PayOS create payment request failed');
  }

  return {
    checkoutUrl: json.data.checkoutUrl,
    qrCode: json.data.qrCode || ''
  };
}

export async function getPayOSPaymentStatus(orderCode: number): Promise<{
  status: string;
  amountPaid: number;
} | null> {
  if (!isPayOSConfigured()) return null;
  const res = await fetch(`https://api-merchant.payos.vn/v2/payment-requests/${orderCode}`, {
    method: 'GET',
    headers: {
      'x-client-id': process.env.PAYOS_CLIENT_ID!.trim(),
      'x-api-key': process.env.PAYOS_API_KEY!.trim()
    },
    signal: AbortSignal.timeout(6500)
  });
  if (!res.ok) return null;
  const json = (await res.json()) as {
    code?: string;
    data?: { status?: string; amountPaid?: number };
  };
  if (json.code !== '00' || !json.data) return null;
  return {
    status: String(json.data.status || 'PENDING'),
    amountPaid: Number(json.data.amountPaid || 0)
  };
}

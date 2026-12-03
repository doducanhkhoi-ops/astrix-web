import { NextRequest } from 'next/server';
import { getSupabaseAdmin } from './supabase-admin';

const memoryRateMap = new Map<string, { count: number; resetAt: number }>();

export function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  return req.headers.get('x-real-ip')?.trim() || 'local';
}

async function checkUpstashRateLimit(
  bucketKey: string,
  maxRequests: number,
  windowMs: number
): Promise<{ allowed: boolean; remaining: number } | null> {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token) return null;

  try {
    const redisKey = `rl:${bucketKey}`;
    const res = await fetch(`${url.replace(/\/$/, '')}/pipeline`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      signal: AbortSignal.timeout(2500),
      body: JSON.stringify([
        ['INCR', redisKey],
        ['PEXPIRE', redisKey, String(windowMs), 'NX']
      ])
    });
    if (!res.ok) return null;
    const data = (await res.json()) as Array<{ result?: number }>;
    const count = Number(data?.[0]?.result ?? 1);
    return {
      allowed: count <= maxRequests,
      remaining: Math.max(0, maxRequests - count)
    };
  } catch {
    return null;
  }
}

export async function checkRateLimit(
  bucketKey: string,
  maxRequests: number,
  windowMs: number
): Promise<{ allowed: boolean; remaining: number }> {
  // 1. Priority: Upstash Redis (Free Tier - fastest & atomic TTL)
  const upstash = await checkUpstashRateLimit(bucketKey, maxRequests, windowMs);
  if (upstash) return upstash;

  // 2. Fallback: Supabase rate_limits table
  const admin = getSupabaseAdmin();
  const now = Date.now();
  if (admin) {
    try {
      const { data: existing } = await admin
        .from('rate_limits')
        .select('count, reset_at')
        .eq('key', bucketKey)
        .maybeSingle();

      const resetAtMs = existing?.reset_at ? new Date(existing.reset_at).getTime() : 0;
      if (!existing || now > resetAtMs) {
        const nextReset = new Date(now + windowMs).toISOString();
        await admin
          .from('rate_limits')
          .upsert({ key: bucketKey, count: 1, reset_at: nextReset }, { onConflict: 'key' });
        return { allowed: true, remaining: Math.max(0, maxRequests - 1) };
      }

      if (existing.count >= maxRequests) {
        return { allowed: false, remaining: 0 };
      }

      const nextCount = existing.count + 1;
      await admin.from('rate_limits').update({ count: nextCount }).eq('key', bucketKey);
      return { allowed: true, remaining: Math.max(0, maxRequests - nextCount) };
    } catch {
      // Fallback to memory map if rate_limits table isn't ready
    }
  }

  // 3. Local dev in-memory fallback
  const entry = memoryRateMap.get(bucketKey);
  if (!entry || now > entry.resetAt) {
    memoryRateMap.set(bucketKey, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: Math.max(0, maxRequests - 1) };
  }
  if (entry.count >= maxRequests) {
    return { allowed: false, remaining: 0 };
  }
  entry.count += 1;
  return { allowed: true, remaining: Math.max(0, maxRequests - entry.count) };
}

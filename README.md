<div align="center">

# ASTRIX

**3D custom jewelry storefront, interactive charm studio, and order platform built with Next.js 16, Three.js, and Supabase.**

[![CI](https://github.com/doducanhkhoi-ops/astrix-web/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/doducanhkhoi-ops/astrix-web/actions/workflows/ci.yml)
[![CodeQL](https://github.com/doducanhkhoi-ops/astrix-web/actions/workflows/codeql.yml/badge.svg?branch=main)](https://github.com/doducanhkhoi-ops/astrix-web/actions/workflows/codeql.yml)
[![Next.js 16](https://img.shields.io/badge/Next.js-16.4-000000.svg)](https://nextjs.org/)
[![TypeScript 5](https://img.shields.io/badge/TypeScript-5-3178C6.svg)](https://www.typescriptlang.org/)
[![License](https://img.shields.io/github/license/doducanhkhoi-ops/astrix-web)](./LICENSE)

</div>

---

Full-stack e-commerce platform for handcrafted 925 silver & 18K gold-plated jewelry featuring a real-time Three.js 3D charm customizer, PayOS/VietQR checkout, AI concierge, and an HMAC-protected admin portal.

---

## Why ASTRIX?

- **Real-time 3D Studio**: Interactive `Three.js` + `GSAP` canvas (`OrbitControls`, `RoomEnvironment`) with persistent charm placement across edits.
- **Integer-safe currency**: All product prices, vouchers, and order totals are stored and computed in integer VND (`0` floating-point drift).
- **Hardened Admin Auth**: `HttpOnly` cookies signed with `HMAC-SHA256` (12h TTL), `scrypt` password hashing, and timing-safe comparisons.
- **3-Tier Rate Limiting**: Atomic Upstash Redis limiter with automatic fallback to Supabase `rate_limits` and in-memory buckets (`8` login attempts / `15m`).
- **Payment Verification**: `PayOS` webhook `HMAC-SHA256` signature verification with automatic `VietQR` fallback.

---

## Feature Overview

| Layer | Capabilities |
| --- | --- |
| **Storefront** (`src/app/`) | Catalog filtering, search, 1:1 product gallery, engraving/material options, order tracking |
| **3D Studio** (`studio-three-canvas.tsx`) | Live 3D bracelet/necklace charm positioning and material customization |
| **Payments** (`src/app/api/payments/`) | PayOS link creation, webhook reconciliation, VietQR fallback, COD |
| **Admin Portal** (`src/app/admin/`) | KPI overview, product CRUD & reordering, 6-state order workflow, feedback & chat tickets |
| **Concierge** (`src/app/api/chat/`) | 3-channel support widget (Zalo, Messenger, Gemini AI with automatic escalation tickets) |

---

## Quick Start

### 1. Install

```bash
git clone https://github.com/doducanhkhoi-ops/astrix-web.git
cd astrix-web
npm ci
```

### 2. Configure environment

Create `.env.local` from your environment variables:

```env
GEMINI_API_KEY=your_gemini_api_key
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD_HASH=scrypt$...
ADMIN_SESSION_SECRET=your_min_16_char_secret

# Optional: Supabase & PayOS
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
PAYOS_CLIENT_ID=
PAYOS_API_KEY=
PAYOS_CHECKSUM_KEY=
```

Generate a `scrypt` admin password hash or seed Supabase:

```bash
npm run admin:hash
npm run db:seed
```

### 3. Run

```bash
npm run dev
```

Open `http://localhost:3000` (Admin portal at `/admin`).

---

## Testing & Security

```bash
node --test tests/*.test.mjs
npx tsc --noEmit
npm run build
```

| Check | Tool | Scope |
| --- | --- | --- |
| **Unit Tests** | `node --test` (Node 24) | PayOS `HMAC-SHA256` webhook verification, VietQR URL encoding, config guards |
| **Typecheck & Build** | `tsc --noEmit` + `next build` | Full App Router, API routes, and 3D client compilation (`24` routes) |
| **SAST** | GitHub CodeQL | Static vulnerability analysis across TypeScript & JavaScript |

---

## License

[Apache License 2.0](./LICENSE)

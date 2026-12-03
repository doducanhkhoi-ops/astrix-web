import type { Metadata } from 'next';
import React, { Suspense } from 'react';
import localFont from 'next/font/local';
import './globals.css';
import { StoreProvider } from '@/context/store-context';
import { SiteHeader } from '@/components/site-header';
import { SiteOverlays } from '@/components/site-overlays';
import { SiteFooter } from '@/components/site-footer';
import { SupportChatWidget } from '@/components/support-chat-widget';
import { AdminStorefrontBar } from '@/components/admin-storefront-controls';

const nangGaret = localFont({
  src: [
    { path: '../fonts/NANGGaret-Light.ttf', weight: '300', style: 'normal' },
    { path: '../fonts/NANGGaret-Regular.ttf', weight: '400', style: 'normal' },
    { path: '../fonts/NANGGaret-Medium.ttf', weight: '500', style: 'normal' },
    { path: '../fonts/NANGGaret-Bold.ttf', weight: '600', style: 'normal' },
    { path: '../fonts/NANGGaret-Bold.ttf', weight: '700', style: 'normal' },
    { path: '../fonts/NANGGaret-ExtraBold.ttf', weight: '800', style: 'normal' }
  ],
  variable: '--font-garet',
  display: 'swap'
});

const nangUniNeue = localFont({
  src: [
    { path: '../fonts/NANGUniNeue-Light.ttf', weight: '300', style: 'normal' },
    { path: '../fonts/NANGUniNeue-Regular.ttf', weight: '400', style: 'normal' },
    { path: '../fonts/NANGUniNeue-Regular.ttf', weight: '500', style: 'normal' },
    { path: '../fonts/NANGUniNeue-Bold.ttf', weight: '600', style: 'normal' },
    { path: '../fonts/NANGUniNeue-Bold.ttf', weight: '700', style: 'normal' },
    { path: '../fonts/NANGUniNeue-Heavy.ttf', weight: '800', style: 'normal' }
  ],
  variable: '--font-uni-neue',
  display: 'swap'
});

export const metadata: Metadata = {
  title: 'ASTRIX | Wear Your Own Constellation',
  description:
    'Trang sức bạc 925 chế tác thủ công, kết hợp đá tự nhiên và xà cừ chọn lọc tại TP.HCM.'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className={`${nangGaret.variable} ${nangUniNeue.variable}`}>
      <body className="min-h-screen flex flex-col">
        <StoreProvider>
          <Suspense fallback={<div className="h-28 bg-[var(--bg-page)] border-b border-[var(--border-soft)]" />}>
            <SiteHeader />
          </Suspense>
          <main className="flex-1">{children}</main>
          <SiteFooter />
          <SiteOverlays />
          <SupportChatWidget />
          <AdminStorefrontBar />
        </StoreProvider>
      </body>
    </html>
  );
}

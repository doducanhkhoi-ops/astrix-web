import type { Metadata } from 'next';
import React, { Suspense } from 'react';
import localFont from 'next/font/local';
import { Be_Vietnam_Pro } from 'next/font/google';
import './globals.css';
import { StoreProvider } from '@/context/store-context';
import { SiteHeader } from '@/components/site-header';
import { SiteOverlays } from '@/components/site-overlays';
import { SiteFooter } from '@/components/site-footer';
import { SupportChatWidget } from '@/components/support-chat-widget';
import { AdminStorefrontBar } from '@/components/admin-storefront-controls';
import { Analytics } from '@vercel/analytics/next';
import { GoogleAnalytics } from '@next/third-parties/google';

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-be-vietnam',
  display: 'swap'
});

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
  metadataBase: new URL('https://astrix-web.vercel.app'),
  title: 'ASTRIX | Wear Your Own Constellation',
  description:
    'Trang sức bạc 925 chế tác thủ công, kết hợp đá tự nhiên và xà cừ chọn lọc tại TP.HCM.',
  openGraph: {
    title: 'ASTRIX | Wear Your Own Constellation',
    description:
      'Trang sức bạc 925 chế tác thủ công, kết hợp đá tự nhiên và xà cừ chọn lọc tại TP.HCM.',
    url: 'https://astrix-web.vercel.app',
    siteName: 'ASTRIX',
    locale: 'vi_VN',
    type: 'website',
    images: [
      {
        url: '/astrix-og-logo.png',
        width: 1200,
        height: 630,
        alt: 'ASTRIX | Wear Your Own Constellation'
      }
    ]
  },
  twitter: {
    card: 'summary_large_image',
    title: 'ASTRIX | Wear Your Own Constellation',
    description:
      'Trang sức bạc 925 chế tác thủ công, kết hợp đá tự nhiên và xà cừ chọn lọc tại TP.HCM.',
    images: ['/astrix-og-logo.png']
  }
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const gaId = process.env.NEXT_PUBLIC_GA_ID?.trim() || 'G-QRNHG5SRXQ';
  return (
    <html
      lang="vi"
      suppressHydrationWarning
      className={`${beVietnamPro.variable} ${nangGaret.variable} ${nangUniNeue.variable}`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('astrix_theme_v1');if(t==='dark'||t==='light'){document.documentElement.dataset.theme=t;}}catch(e){}})();`
          }}
        />
      </head>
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
        <Analytics />
        {gaId ? <GoogleAnalytics gaId={gaId} /> : null}
      </body>
    </html>
  );
}

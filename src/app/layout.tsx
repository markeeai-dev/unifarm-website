import type { Metadata } from "next";
import { Fraunces, Geist, Geist_Mono } from "next/font/google";
import Script from "next/script";

import { siteConfig } from "@/config/site";
import CdpTracking from "@/components/CdpTracking";
import CustomCursor from "@/components/Customcursor";
import HomeTopHeader from "@/components/Hometopheader";
import SiteIntro from "@/components/Siteintro";
import SmoothScroll from "@/components/SmoothScroll";
import { CDP_INIT_SCRIPT } from "@/lib/cdp";
import { LanguageProvider } from "@/lib/i18n/LanguageProvider";

import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const fraunces = Fraunces({
  variable: "--font-display",
  subsets: ["latin"],
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: siteConfig.name,
  description: siteConfig.description,
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    locale: "vi_VN",
    siteName: siteConfig.name,
    title: siteConfig.name,
    description: siteConfig.description,
    url: siteConfig.url,
    images: [{ url: "/images/UNIFARM/nen-web.png", width: 1200, height: 900, alt: siteConfig.name }],
  },
  twitter: {
    card: "summary_large_image",
    title: siteConfig.name,
    description: siteConfig.description,
    images: ["/images/UNIFARM/nen-web.png"],
  },
};

const GTM_ID = "GTM-P2QPFZTP";

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="vi"
      className={`${geistSans.variable} ${geistMono.variable} ${fraunces.variable} h-full antialiased`}
    >
      <head>
        {/* Google Tag Manager */}
        <Script
          id="gtm-src"
          src={`https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`}
          strategy="afterInteractive"
        />
        <Script id="gtm-init" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
          `}
        </Script>
        {/* CDP Markee (PostHog) — theo dõi hành vi & nguồn quảng cáo, xem src/lib/cdp.ts */}
        <Script id="cdp-posthog" strategy="afterInteractive">
          {CDP_INIT_SCRIPT}
        </Script>
        {/* Chatwoot (Markee Chat) — widget chatbot nổi góc dưới phải */}
        <Script id="chatwoot-widget" strategy="afterInteractive">
          {`
            window.chatwootSettings = { locale: 'vi', position: 'right' };
            (function(d,t) {
              var BASE_URL = 'https://chat.markeeai.com';
              var g = d.createElement(t), s = d.getElementsByTagName(t)[0];
              g.src = BASE_URL + '/packs/js/sdk.js';
              g.async = true;
              s.parentNode.insertBefore(g, s);
              g.onload = function() {
                window.chatwootSDK.run({
                  websiteToken: 'ZaqYG36w6TQUe42T7rx1za5q',
                  baseUrl: BASE_URL
                });
              };
            })(document, 'script');
          `}
        </Script>
      </head>
      <body className="min-h-full flex flex-col">
        {/* Google Tag Manager (noscript) — fallback khi trình duyệt tắt JS */}
        <noscript>
          <iframe
            src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`}
            height="0"
            width="0"
            style={{ display: "none", visibility: "hidden" }}
          />
        </noscript>
        {/* Script chặn, chạy đồng bộ trước khi trình duyệt vẽ khung hình đầu
            tiên — nếu intro đã chạy trong tab này rồi (sessionStorage) thì
            đánh dấu ngay trên <html> để CSS ẩn overlay tức thì, tránh chớp
            hình 1 nhịp khi F5 lại trang (SSR luôn render sẵn overlay vì
            server không biết sessionStorage). */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{if(sessionStorage.getItem('unifarm_intro_seen')==='1'){document.documentElement.setAttribute('data-intro-seen','1');}}catch(e){}",
          }}
        />
        <LanguageProvider>
          <SmoothScroll />
          <CdpTracking />
          <SiteIntro />
          <CustomCursor />
          <HomeTopHeader />
          {children}
        </LanguageProvider>
      </body>
    </html>
  );
}

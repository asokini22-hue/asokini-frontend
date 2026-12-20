import { Anek_Bangla } from "next/font/google";
import "./globals.css";
import ReactQueryProvider from "@/components/shared/ReactQueryProvider";
import { LanguageProvider } from "@/components/shared/LanguageProvider";
import NextTopLoader from "nextjs-toploader";
import TrackingQueue from "@/components/shared/TrackingQueue";

import { GTM_ID } from "@/lib/trackingQueue";

const anekBangla = Anek_Bangla({
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-anek-bangla",
  display: "swap",
});

export const metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://www.asokini.com"),
  title: {
    default: "asokini.com | নির্ভরযোগ্য অনলাইন শপ",
    template: "%s | asokini.com",
  },
  description:
    "সেরা মানের পণ্য এখন ঘরে বসেই ক্যাশ অন ডেলিভারিতে অর্ডার করুন asokini.com থেকে।",
  openGraph: {
    type: "website",
    siteName: "Asokini",
    images: [{ url: "/asokini-share.png", width: 1200, height: 630, alt: "Asokini" }],
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="bn" className={anekBangla.variable} data-scroll-behavior="smooth">
      <head>
        {/* eslint-disable-next-line @next/next/next-script-for-ga -- Put the GTM bootstrap in the initial HTML for Tag Assistant. */}
        <script
          id="google-tag-manager"
          dangerouslySetInnerHTML={{
            __html: `
              (function () {
                window.dataLayer = window.dataLayer || [];
                window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });

                const script = document.createElement("script");
                script.async = true;
                script.onload = () => window.dispatchEvent(new Event("asokini:gtm-ready"));
                script.src = "https://www.googletagmanager.com/gtm.js?id=${GTM_ID}";
                document.head.appendChild(script);
              })();
            `,
          }}
        />
      </head>
      <body className={`${anekBangla.className} antialiased bg-gray-50 text-gray-900`}>
        <noscript>
          <iframe
            src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`}
            title="Google Tag Manager"
            width={0}
            height={0}
            hidden
          />
        </noscript>
        <NextTopLoader
          color="#f97316"
          height={3}
          showSpinner={false}
          shadow="0 0 8px #f97316"
        />
        <TrackingQueue />
        <LanguageProvider>
          <ReactQueryProvider>{children}</ReactQueryProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}

import { Anek_Bangla } from "next/font/google";
import "./globals.css";
import ReactQueryProvider from "@/components/shared/ReactQueryProvider";
import { LanguageProvider } from "@/components/shared/LanguageProvider";
import NextTopLoader from "nextjs-toploader";

const anekBangla = Anek_Bangla({
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-anek-bangla",
  display: "swap",
});

export const metadata = {
  title: {
    default: "asokini.com | নির্ভরযোগ্য অনলাইন শপ",
    template: "%s | asokini.com",
  },
  description:
    "সেরা মানের পণ্য এখন ঘরে বসেই ক্যাশ অন ডেলিভারিতে অর্ডার করুন asokini.com থেকে।",
};

export default function RootLayout({ children }) {
  return (
    <html lang="bn" className={anekBangla.variable} data-scroll-behavior="smooth">
      <body className={`${anekBangla.className} antialiased bg-gray-50 text-gray-900`}>
        <NextTopLoader
          color="#f97316"
          height={3}
          showSpinner={false}
          shadow="0 0 8px #f97316"
        />
        <LanguageProvider>
          <ReactQueryProvider>{children}</ReactQueryProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
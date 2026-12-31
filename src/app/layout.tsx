import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "@idds/react/index.css";
import "./globals.css";
import { SiteHeader } from "@/components/layout/site-header";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { SiteFooter } from "@/components/layout/site-footer";
import { AppProviders } from "@/components/providers/app-providers";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const siteDescription =
  "Pantau persediaan barang Bagian Kesejahteraan Rakyat Kabupaten Kediri: total jenis barang, stok tersedia, stok menipis, dan stok habis dalam satu dasbor.";

export const metadata: Metadata = {
  title: {
    default: "LACI KESRA — Layanan Administrasi dan Catatan Inventaris Kesra",
    template: "%s | LACI KESRA",
  },
  description: siteDescription,
  applicationName: "LACI KESRA",
  keywords: [
    "LACI KESRA",
    "inventaris",
    "persediaan barang",
    "Kesejahteraan Rakyat",
    "Kabupaten Kediri",
  ],
  authors: [
    { name: "Bagian Kesejahteraan Rakyat Kabupaten Kediri" },
  ],
  openGraph: {
    title: "LACI KESRA — Layanan Administrasi dan Catatan Inventaris Kesra",
    description: siteDescription,
    locale: "id_ID",
    type: "website",
    siteName: "LACI KESRA",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0968F6",
  colorScheme: "light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" data-theme="light">
      <body className={`${inter.variable} font-sans antialiased`}>
        <a
          href="#konten"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-blue-600 focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg focus:outline-none"
        >
          Lewati ke konten utama
        </a>

        <AppProviders>
          <div className="flex min-h-dvh flex-col">
            <Suspense fallback={<div aria-hidden="true" className="h-16 border-b border-neutral-200/80 bg-white lg:h-[72px]" />}>
              <SiteHeader />
            </Suspense>
            <main id="konten" tabIndex={-1} className="flex-1 outline-none">
              {children}
            </main>
            <SiteFooter />
            <Suspense fallback={null}>
              <MobileBottomNav />
            </Suspense>
          </div>
        </AppProviders>
      </body>
    </html>
  );
}

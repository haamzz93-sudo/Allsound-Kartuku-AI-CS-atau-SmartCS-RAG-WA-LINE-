import type { Metadata } from "next";
import { Poppins, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-poppins",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "SmartCS RAG — Allsound & Kartuku Taiwan",
  description:
    "Dashboard layanan pelanggan otomatis multi-kanal WhatsApp dan LINE berbasis RAG dengan integrasi API produk dan multi-tenant SaaS.",
  icons: {
    icon: "/images/smartcs-logo.jpg",
    shortcut: "/images/smartcs-logo.jpg",
    apple: "/images/smartcs-logo.jpg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`${poppins.variable} ${jetbrainsMono.variable}`}>
      <body className="font-[family-name:var(--font-poppins)] antialiased overflow-x-hidden">
        {children}
      </body>
    </html>
  );
}

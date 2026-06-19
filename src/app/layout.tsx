import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "ZellaOS™ | The Operating System for Serious Traders",
  description: "Journal, analyze, allocate, and grow your trading capital. ZellaOS is a premium trading operating system for serious individual, swing, options, and futures traders.",
  keywords: ["Trading Journal", "Multi-Broker", "Capital Management", "Banking Ledger", "Trade Analytics", "AI Trading Coach"],
  authors: [{ name: "Craact Technologies (OPC) Private Limited" }],
  openGraph: {
    title: "ZellaOS™ | The Operating System for Serious Traders",
    description: "The complete Trading Operating System. Journal. Analyze. Allocate. Grow.",
    type: "website",
  }
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-white text-gray-900 selection:bg-emerald-100 selection:text-emerald-900 font-sans">
        {children}
      </body>
    </html>
  );
}

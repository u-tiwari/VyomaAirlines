import type { Metadata } from "next";
import {
  Syne,
  DM_Sans,
  DM_Mono,
  Playfair_Display,
  Noto_Sans_Devanagari,
} from "next/font/google";
import "./globals.css";
import { ToastProvider } from "@/components/ui";
import { ApiToastListener } from "@/components/ApiToastListener";
import { AuthProvider } from "@/lib/hooks/useAuth";
import { ThemeProvider } from "@/lib/contexts/ThemeContext";
import { Header, Footer } from "@/components/layout";

const syne = Syne({
  variable: "--font-syne",
  subsets: ["latin"],
  weight: ["700", "800"],
  display: "swap",
});

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  display: "swap",
});

const dmMono = DM_Mono({
  variable: "--font-dm-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
});

const playfairDisplay = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  weight: ["700"],
  style: ["normal", "italic"],
  display: "swap",
});

const notoSansDevanagari = Noto_Sans_Devanagari({
  variable: "--font-devanagari",
  subsets: ["devanagari"],
  weight: ["400", "500"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Vyoma — Sky, Redefined",
  description:
    "Vyoma is a premium Indian flight booking platform. Crafted in India. Built for the World.",
  icons: {
    icon: '/vyoma-icon.svg',
    shortcut: '/vyoma-icon.svg',
    apple: '/vyoma-icon.svg',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="dark">
      <body
        className={`${syne.variable} ${dmSans.variable} ${dmMono.variable} ${playfairDisplay.variable} ${notoSansDevanagari.variable} antialiased`}
      >
        <a href="#main-content" className="skip-to-main">
          Skip to main content
        </a>
        <ToastProvider>
          <ApiToastListener />
          <ThemeProvider>
            <AuthProvider>
              <Header />
              {children}
              <Footer />
            </AuthProvider>
          </ThemeProvider>
        </ToastProvider>
      </body>
    </html>
  );
}

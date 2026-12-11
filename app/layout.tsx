import type { Metadata, Viewport } from "next";
import { Red_Hat_Display, Red_Hat_Text } from "next/font/google";
import "./globals.css";

const display = Red_Hat_Display({
  variable: "--font-display-face",
  weight: "800",
  subsets: ["latin"],
});

const text = Red_Hat_Text({
  variable: "--font-text",
  weight: ["400", "500", "700"],
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Phase 1 prep tracker",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#0b1433",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${text.variable} antialiased`}>
      <body className="font-sans">{children}</body>
    </html>
  );
}

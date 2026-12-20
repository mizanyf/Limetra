import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "Limetra",
  description:
    "Mitigasi Risiko Finansial dalam Negosiasi Rate Card Kreator melalui Agen AI Berbasis Guardrail Deterministik dan Human-in-the-Loop",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${plusJakartaSans.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-[#090514] text-text-main font-sans">
        {children}
      </body>
    </html>
  );
}

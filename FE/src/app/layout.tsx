import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { GoogleAuthProvider } from "@/components/providers/GoogleAuthProvider";

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: {
    template: "%s | Limetra",
    default: "Limetra",
  },
  description:
    "Mitigasi Risiko Finansial dalam Negosiasi Rate Card Kreator melalui Agen AI Berbasis Guardrail Deterministik dan Human-in-the-Loop",
  openGraph: {
    title: "Limetra",
    description:
      "Mitigasi Risiko Finansial dalam Negosiasi Rate Card Kreator melalui Agen AI Berbasis Guardrail Deterministik dan Human-in-the-Loop",
    type: "website",
    siteName: "Limetra",
  },
  icons: {
    icon: "/images/limetra-l-white.png",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${plusJakartaSans.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-[#090514] text-text-main font-sans">
        <GoogleAuthProvider>{children}</GoogleAuthProvider>
      </body>
    </html>
  );
}

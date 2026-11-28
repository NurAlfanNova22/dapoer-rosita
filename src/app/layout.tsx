import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const displayFont = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-display",
  display: "swap",
});

const bodyFont = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-body",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#1A1210",
};

export const metadata: Metadata = {
  title: "Dapoer Rosita | Pesan Menu Online via WhatsApp",
  description:
    "Makan Enak Bukan Sekedar Kenyang. Pilih menu ayam bakar, lele, geprek, tusukan, dan minuman Dapoer Rosita lalu pesan langsung ke WhatsApp.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${displayFont.variable} ${bodyFont.variable} overflow-x-clip`}
    >
      <body className="min-h-screen overflow-x-clip bg-[#FAF6F0] text-[#1C1412] antialiased selection:bg-red-700 selection:text-white">
        {children}
      </body>
    </html>
  );
}

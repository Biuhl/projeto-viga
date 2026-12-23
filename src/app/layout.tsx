import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export const metadata: Metadata = {
  title: "VIGA — Plataforma de Gestão Operacional",
  description: "VIGA: estatísticas operacionais, apontamento de paradas e passagem de turno para fábricas — sem gerenciar tudo pelo WhatsApp.",
  applicationName: "VIGA",
  appleWebApp: {
    capable: true,
    title: "VIGA",
    statusBarStyle: "black-translucent",
  },
  formatDetection: { telephone: false },
};

// Parâmetros de iPhone (Apple HIG + Safari): viewport-fit=cover para
// usar a tela toda respeitando safe areas via CSS env().
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#09090b",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
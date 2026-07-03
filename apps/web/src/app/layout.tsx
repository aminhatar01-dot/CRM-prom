import type { Metadata } from "next";
import "./globals.css";
import { CookieBanner } from "@/components/cookie-banner";

export const metadata: Metadata = {
  title: {
    default: "CRM PRO AI — CRM con IA para equipos comerciales",
    template: "%s | CRM PRO AI",
  },
  description: "CRM conversacional multi-tenant con IA. Conecta WhatsApp, configura asistentes inteligentes y automatiza tu proceso de ventas sin código.",
  openGraph: {
    type: "website",
    locale: "es_AR",
    siteName: "CRM PRO AI",
    title: "CRM PRO AI — CRM con IA para equipos comerciales",
    description: "Conecta WhatsApp, configura asistentes IA y automatiza tu proceso de ventas.",
  },
  twitter: {
    card: "summary_large_image",
    title: "CRM PRO AI",
    description: "CRM conversacional con IA para equipos comerciales en LatAm.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body>
        {children}
        <CookieBanner />
      </body>
    </html>
  );
}

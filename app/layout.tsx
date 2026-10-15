import type { Metadata, Viewport } from "next";
import { SmoothScroll } from "@/components/motion/smooth-scroll";
import { MOTION_BOOT_SCRIPT } from "@/lib/motion/boot-script";
import { SITE } from "@/lib/site";
import { fontVariables } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: `${SITE.name} · ${SITE.slogan}`,
    template: `%s · ${SITE.name}`,
  },
  description: SITE.description,
  applicationName: SITE.name,
  openGraph: {
    type: "website",
    locale: SITE.locale,
    siteName: SITE.name,
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#000000",
  colorScheme: "light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-CO" className={`${fontVariables} antialiased`} suppressHydrationWarning>
      <head>
        {/* Marca .motion-ok antes de pintar (ver lib/motion/boot-script.ts). */}
        <script dangerouslySetInnerHTML={{ __html: MOTION_BOOT_SCRIPT }} />
      </head>
      <body>
        <a
          href="#contenido"
          className="fixed top-2 left-2 z-[200] -translate-y-24 bg-azul-cielo px-4 py-2 font-titular text-sm text-negro focus-visible:translate-y-0"
        >
          Saltar al contenido
        </a>
        <SmoothScroll />
        {children}
      </body>
    </html>
  );
}

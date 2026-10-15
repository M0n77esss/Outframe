import type { Metadata } from "next";
import { PageTransition } from "@/components/motion/page-transition";
import { Closing } from "./_components/closing";
import { ColorSection } from "./_components/color-section";
import { ButtonsSection, CardsSection, TagsSection } from "./_components/components-section";
import { DsHeader } from "./_components/ds-header";
import { Hero, Tapes } from "./_components/hero";
import { LogoSection } from "./_components/logo-section";
import { MotionSection } from "./_components/motion-section";
import { TypeSection } from "./_components/type-section";

export const metadata: Metadata = {
  title: "Sistema de diseño",
  description: "Logo, colores, tipografías, componentes y animaciones de OUTSPACE.",
  robots: { index: false, follow: false },
};

/** Página interna: el sistema de diseño de Outspace funcionando. */
export default function DesignSystemPage() {
  return (
    <>
      <DsHeader />
      <PageTransition>
        <main id="contenido">
          <Hero />
          <Tapes />
          <LogoSection />
          <ColorSection />
          <TypeSection />
          <ButtonsSection />
          <TagsSection />
          <CardsSection />
          <MotionSection />
        </main>
        <Closing />
      </PageTransition>
    </>
  );
}

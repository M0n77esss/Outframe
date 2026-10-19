import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Img,
  Link,
  Preview,
  Section,
  Text,
} from "@react-email/components";

/**
 * Correo de bienvenida. Estilos en línea (los clientes de correo no leen CSS externo) y logo en PNG
 * (Gmail no muestra SVG). Fuentes: Archivo/Montserrat si el cliente las tiene; si no, Arial.
 */
export type WelcomeEmailProps = { name: string; siteUrl: string };

const C = {
  negro: "#000000",
  blanco: "#FFFFFF",
  azul: "#D9D9D9",
  profundo: "#000000",
  niebla: "#EDEDED",
  suave: "#5F5F5F",
};
const titular = {
  fontFamily: "'Archivo Black', 'Arial Black', Arial, sans-serif",
  fontWeight: 900,
  textTransform: "uppercase" as const,
  letterSpacing: "-0.02em",
};
const mono = {
  fontFamily: "'Space Mono', 'Courier New', monospace",
  fontSize: "12px",
  letterSpacing: "0.08em",
  textTransform: "uppercase" as const,
};

export default function WelcomeEmail({
  name = "Laura",
  siteUrl = "https://outspace.co",
}: WelcomeEmailProps) {
  const first = name.split(" ")[0] ?? name;
  return (
    <Html lang="es-CO">
      <Head />
      <Preview>{`Bienvenido a OUTSPACE, ${first}. Tu cuenta ya despegó.`}</Preview>
      <Body
        style={{
          margin: 0,
          backgroundColor: "#F2F2F2",
          fontFamily: "Montserrat, Arial, sans-serif",
          color: C.negro,
        }}
      >
        <Container style={{ maxWidth: "560px", margin: "0 auto", backgroundColor: C.blanco }}>
          <Section style={{ backgroundColor: C.negro, padding: "32px 32px 40px" }}>
            <Img
              src={`${siteUrl}/brand/correo/figura-nombre-blanco.png`}
              width="140"
              height="80"
              alt="OUTSPACE"
            />
            <Text style={{ ...mono, color: C.azul, margin: "40px 0 8px" }}>[ Cuenta creada ]</Text>
            <Heading
              as="h1"
              style={{
                ...titular,
                color: C.blanco,
                fontSize: "44px",
                lineHeight: "0.92",
                margin: 0,
              }}
            >
              Sal de tu
              <br />
              <span style={{ color: C.azul }}>espacio,</span>
              <br />
              {first}.
            </Heading>
          </Section>

          <Section style={{ padding: "32px" }}>
            <Text style={{ fontSize: "16px", lineHeight: "1.6", margin: "0 0 16px" }}>
              Ya eres parte de OUTSPACE. Desde tu cuenta guardas tu carrito, tus direcciones y tu
              lista de deseos, y sigues cada pedido hasta tu puerta.
            </Text>
            <Section
              style={{
                borderLeft: `4px solid ${C.azul}`,
                backgroundColor: C.niebla,
                padding: "16px 20px",
                margin: "8px 0 24px",
              }}
            >
              <Text style={{ ...mono, color: C.profundo, margin: "0 0 6px" }}>
                [ Lo que viene ]
              </Text>
              <Text style={{ fontSize: "14px", lineHeight: "1.6", margin: 0 }}>
                Con cada compra sumas puntos Outspace: 1 punto por cada $ 1.000. Pronto los canjeas
                por descuentos.
              </Text>
            </Section>
            <Button
              href={`${siteUrl}/tienda?orden=novedad`}
              style={{
                ...titular,
                backgroundColor: C.negro,
                color: C.blanco,
                fontSize: "15px",
                padding: "18px 28px",
                textDecoration: "none",
              }}
            >
              Ver lo nuevo →
            </Button>
            <Hr style={{ borderColor: "#E0E0E0", margin: "32px 0 20px" }} />
            <Text style={{ ...mono, color: C.suave, margin: "0 0 6px" }}>
              Revisado uno por uno · Envíos a toda Colombia · PSE, Nequi y tarjeta
            </Text>
            <Text style={{ fontSize: "12px", lineHeight: "1.6", color: C.suave, margin: 0 }}>
              Recibes este correo porque creaste una cuenta en OUTSPACE. Puedes cambiar tus permisos
              de publicidad o borrar tu cuenta desde{" "}
              <Link href={`${siteUrl}/cuenta/privacidad`} style={{ color: C.profundo }}>
                tu cuenta
              </Link>
              . Lee nuestra{" "}
              <Link href={`${siteUrl}/tratamiento-de-datos`} style={{ color: C.profundo }}>
                política de datos
              </Link>
              .
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

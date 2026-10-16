import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Img,
  Preview,
  Section,
  Text,
} from "@react-email/components";

/** Aviso 30 días antes de que caduquen puntos del Outspace Club. */
export type ExpiringPointsEmailProps = {
  siteUrl: string;
  name: string;
  points: number;
  valueCop: string;
  date: string;
};

const titular = {
  fontFamily: "'Archivo Black', 'Arial Black', Arial, sans-serif",
  fontWeight: 900,
  textTransform: "uppercase" as const,
  letterSpacing: "-0.02em",
};

export default function ExpiringPointsEmail({
  siteUrl = "https://outspace.co",
  name = "Laura Gómez",
  points = 340,
  valueCop = "$ 3.400",
  date = "15 de noviembre de 2026",
}: ExpiringPointsEmailProps) {
  const first = name.split(" ")[0] ?? name;
  return (
    <Html lang="es-CO">
      <Head />
      <Preview>{`${points} puntos Outspace vencen el ${date}`}</Preview>
      <Body
        style={{
          margin: 0,
          backgroundColor: "#EEF3F8",
          fontFamily: "Montserrat, Arial, sans-serif",
        }}
      >
        <Container style={{ maxWidth: "560px", margin: "0 auto", backgroundColor: "#FFFFFF" }}>
          <Section
            style={{
              background: "linear-gradient(135deg,#005B97 0%,#057CC2 35%,#209DD7 65%,#7EC1E7 100%)",
              padding: "32px",
            }}
          >
            <Img
              src={`${siteUrl}/brand/correo/figura-nombre-blanco.png`}
              width="140"
              height="80"
              alt="OUTSPACE"
            />
            <Text
              style={{
                fontFamily: "'Space Mono', monospace",
                fontSize: "12px",
                color: "#FFFFFF",
                margin: "32px 0 8px",
              }}
            >
              [ OUTSPACE CLUB ]
            </Text>
            <Heading
              as="h1"
              style={{
                ...titular,
                color: "#FFFFFF",
                fontSize: "38px",
                lineHeight: "0.95",
                margin: 0,
              }}
            >
              {points} puntos
              <br />
              vencen pronto.
            </Heading>
          </Section>
          <Section style={{ padding: "28px 32px 32px" }}>
            <Text style={{ fontSize: "16px", lineHeight: "1.6", margin: "0 0 20px" }}>
              Hola, {first}. Tienes <strong>{points} puntos</strong> ({valueCop} de descuento) que
              vencen el <strong>{date}</strong>. Úsalos en tu próxima compra: pagas hasta el 30 %
              con puntos.
            </Text>
            <Button
              href={`${siteUrl}/tienda?orden=novedad`}
              style={{
                ...titular,
                backgroundColor: "#209DD7",
                color: "#000000",
                fontSize: "15px",
                padding: "18px 28px",
                textDecoration: "none",
              }}
            >
              Usar mis puntos →
            </Button>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

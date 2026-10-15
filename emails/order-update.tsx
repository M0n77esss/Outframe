import {
  Body,
  Button,
  Column,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Img,
  Preview,
  Row,
  Section,
  Text,
} from "@react-email/components";

/**
 * Correos del pedido con la marca: recibido, pago confirmado, enviado (con guía) y entregado.
 * Estilos en línea; logo en PNG (Gmail no muestra SVG). Montos ya formateados en el servidor.
 */
export type OrderEmailKind = "recibido" | "pagado" | "enviado" | "entregado";

export type OrderEmailProps = {
  kind: OrderEmailKind;
  siteUrl: string;
  name: string;
  number: string;
  orderUrl: string;
  items: { name: string; detail: string; total: string; image?: string | null }[];
  subtotal: string;
  discount?: string | null;
  shipping: string;
  total: string;
  points: number;
  address: string;
  delivery: string;
  carrier?: string | null;
  trackingCode?: string | null;
};

const C = {
  negro: "#000000",
  blanco: "#FFFFFF",
  azul: "#209DD7",
  profundo: "#005B97",
  niebla: "#C2DCF2",
  suave: "#5B6573",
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

const COPY: Record<
  OrderEmailKind,
  { tag: string; title: [string, string]; intro: string; preview: string }
> = {
  recibido: {
    tag: "Pedido recibido",
    title: ["Lo tenemos.", "Falta tu pago."],
    intro:
      "Recibimos tu pedido y apartamos tus productos por 30 minutos mientras se confirma el pago.",
    preview: "Recibimos tu pedido",
  },
  pagado: {
    tag: "Pago confirmado",
    title: ["Pago listo.", "Despega."],
    intro: "Tu pago se aprobó. Revisamos que todo sea original y lo empacamos para enviarlo.",
    preview: "Tu pago se aprobó",
  },
  enviado: {
    tag: "Pedido enviado",
    title: ["Va en", "camino."],
    intro: "Tu pedido salió con la transportadora. Con la guía puedes seguirlo hasta tu puerta.",
    preview: "Tu pedido va en camino",
  },
  entregado: {
    tag: "Pedido entregado",
    title: ["Llegó.", "Sal a estrenar."],
    intro:
      "Tu pedido fue entregado. Tienes 5 días hábiles de derecho de retracto si algo no te convence.",
    preview: "Tu pedido llegó",
  },
};

export default function OrderUpdateEmail(props: OrderEmailProps) {
  const p = { ...SAMPLE, ...props };
  const copy = COPY[p.kind];
  const first = p.name.split(" ")[0] ?? p.name;
  return (
    <Html lang="es-CO">
      <Head />
      <Preview>{`${copy.preview} · ${p.number}`}</Preview>
      <Body
        style={{
          margin: 0,
          backgroundColor: "#EEF3F8",
          fontFamily: "Montserrat, Arial, sans-serif",
          color: C.negro,
        }}
      >
        <Container style={{ maxWidth: "560px", margin: "0 auto", backgroundColor: C.blanco }}>
          <Section style={{ backgroundColor: C.negro, padding: "32px" }}>
            <Img
              src={`${p.siteUrl}/brand/correo/figura-nombre-blanco.png`}
              width="140"
              height="80"
              alt="OUTSPACE"
            />
            <Text style={{ ...mono, color: C.azul, margin: "36px 0 8px" }}>
              [ {copy.tag} · {p.number} ]
            </Text>
            <Heading
              as="h1"
              style={{
                ...titular,
                color: C.blanco,
                fontSize: "40px",
                lineHeight: "0.95",
                margin: 0,
              }}
            >
              {copy.title[0]}
              <br />
              <span style={{ color: C.azul }}>{copy.title[1]}</span>
            </Heading>
          </Section>

          <Section style={{ padding: "28px 32px 8px" }}>
            <Text style={{ fontSize: "16px", lineHeight: "1.6", margin: 0 }}>
              Hola, {first}. {copy.intro}
            </Text>
          </Section>

          {p.kind === "enviado" && p.trackingCode && (
            <Section
              style={{ margin: "16px 32px 0", backgroundColor: C.negro, padding: "18px 20px" }}
            >
              <Text style={{ ...mono, color: C.azul, margin: "0 0 6px" }}>[ Guía de envío ]</Text>
              <Text
                style={{
                  fontFamily: "'Space Mono', 'Courier New', monospace",
                  fontSize: "20px",
                  color: C.blanco,
                  margin: 0,
                }}
              >
                {p.trackingCode}
              </Text>
              {p.carrier && (
                <Text style={{ fontSize: "13px", color: "#A9B2BB", margin: "6px 0 0" }}>
                  {p.carrier}
                </Text>
              )}
            </Section>
          )}

          <Section style={{ padding: "16px 32px 0" }}>
            {p.items.map((item, i) => (
              <Row key={i} style={{ borderBottom: "1px solid #DCE3EA" }}>
                <Column style={{ width: "64px", padding: "12px 0" }}>
                  {item.image && (
                    <Img
                      src={item.image}
                      width="56"
                      height="70"
                      alt=""
                      style={{ backgroundColor: C.niebla }}
                    />
                  )}
                </Column>
                <Column style={{ padding: "12px 8px" }}>
                  <Text style={{ ...titular, fontSize: "13px", margin: 0 }}>{item.name}</Text>
                  <Text style={{ fontSize: "12px", color: C.suave, margin: "4px 0 0" }}>
                    {item.detail}
                  </Text>
                </Column>
                <Column
                  style={{
                    textAlign: "right",
                    fontFamily: "'Space Mono', monospace",
                    fontSize: "13px",
                  }}
                >
                  {item.total}
                </Column>
              </Row>
            ))}
          </Section>

          <Section style={{ padding: "8px 32px 0" }}>
            <Row>
              <Column style={{ fontSize: "14px", padding: "4px 0" }}>Productos</Column>
              <Column
                style={{
                  textAlign: "right",
                  fontFamily: "'Space Mono', monospace",
                  fontSize: "14px",
                }}
              >
                {p.subtotal}
              </Column>
            </Row>
            {p.discount && (
              <Row>
                <Column style={{ fontSize: "14px", padding: "4px 0", color: C.profundo }}>
                  Descuento
                </Column>
                <Column
                  style={{
                    textAlign: "right",
                    fontFamily: "'Space Mono', monospace",
                    fontSize: "14px",
                    color: C.profundo,
                  }}
                >
                  − {p.discount}
                </Column>
              </Row>
            )}
            <Row>
              <Column style={{ fontSize: "14px", padding: "4px 0" }}>Envío</Column>
              <Column
                style={{
                  textAlign: "right",
                  fontFamily: "'Space Mono', monospace",
                  fontSize: "14px",
                }}
              >
                {p.shipping}
              </Column>
            </Row>
            <Row style={{ borderTop: `2px solid ${C.negro}` }}>
              <Column style={{ ...titular, fontSize: "15px", padding: "10px 0" }}>Total</Column>
              <Column
                style={{
                  textAlign: "right",
                  fontFamily: "'Space Mono', monospace",
                  fontSize: "16px",
                  fontWeight: 700,
                }}
              >
                {p.total}
              </Column>
            </Row>
          </Section>

          <Section
            style={{
              margin: "16px 32px 0",
              borderLeft: `4px solid ${C.azul}`,
              backgroundColor: C.niebla,
              padding: "14px 18px",
            }}
          >
            <Text style={{ fontSize: "14px", lineHeight: "1.6", margin: 0 }}>
              <strong>Envío a:</strong> {p.address}
              <br />
              <strong>Llega en:</strong> {p.delivery}
              {p.points > 0 && (
                <>
                  <br />
                  <strong>Puntos Outspace:</strong> {p.kind === "recibido" ? "ganarás" : "sumas"}{" "}
                  {p.points} con este pedido.
                </>
              )}
            </Text>
          </Section>

          <Section style={{ padding: "24px 32px 32px" }}>
            <Button
              href={p.orderUrl}
              style={{
                ...titular,
                backgroundColor: C.azul,
                color: C.negro,
                fontSize: "15px",
                padding: "18px 28px",
                textDecoration: "none",
              }}
            >
              Ver mi pedido →
            </Button>
            <Hr style={{ borderColor: "#DCE3EA", margin: "28px 0 16px" }} />
            <Text style={{ ...mono, color: C.suave, margin: "0 0 6px" }}>
              100 % originales · Envíos a toda Colombia
            </Text>
            <Text style={{ fontSize: "12px", lineHeight: "1.6", color: C.suave, margin: 0 }}>
              Tienes derecho de retracto: 5 días hábiles desde que recibes tu pedido (Ley 1480 de
              2011). ¿Dudas? Responde este correo o escríbenos por WhatsApp.
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

/** Datos de ejemplo para la vista previa. */
const SAMPLE: OrderEmailProps = {
  kind: "pagado",
  siteUrl: "https://outspace.co",
  name: "Laura Gómez",
  number: "OUT-000123",
  orderUrl: "https://outspace.co/cuenta/pedidos/OUT-000123",
  items: [
    { name: "Nike Tech Fleece Hoodie", detail: "Talla M · 1 × $ 459.900", total: "$ 459.900" },
  ],
  subtotal: "$ 459.900",
  shipping: "Gratis",
  total: "$ 459.900",
  points: 459,
  address: "Carrera 43A # 1-50, El Poblado, Medellín",
  delivery: "1 a 2 días hábiles",
};

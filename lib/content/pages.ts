/**
 * CONTENIDO DE EJEMPLO de las páginas informativas. Edítalo aquí: textos, plazos y políticas.
 * ⚠ Los textos sobre garantías, plazos, cambios y datos personales deben revisarlos un abogado
 * o contador antes de publicar (en la Fase 7 se añaden las páginas legales completas).
 */

export type InfoBlock = { title: string; body: string[] };
export type InfoPage = {
  slug: string;
  title: string;
  kicker: string;
  headline: [string, string];
  intro: string;
  blocks: InfoBlock[];
  description: string;
};

export const INFO_PAGES = {
  autenticidad: {
    slug: "autenticidad",
    title: "Autenticidad",
    kicker: "Garantía Outspace",
    headline: ["100 %", "originales."],
    description: "Cómo garantizamos que todo lo que vendemos en Outspace es original.",
    intro:
      "No vendemos réplicas, ni 'AAA', ni 'inspirados en'. Todo lo que ves en Outspace es original y te lo podemos demostrar.",
    blocks: [
      {
        title: "De dónde viene",
        body: [
          "Compramos a distribuidores autorizados y tiendas oficiales dentro y fuera de Colombia. Guardamos la factura de compra de cada lote.",
        ],
      },
      {
        title: "Cómo lo revisamos",
        body: [
          "Antes de publicar un producto lo revisamos uno por uno: etiquetas, códigos de estilo, costuras, materiales, empaques y, en perfumes, lote y código de barras.",
          "Los perfumes llegan sellados de fábrica. Los sneakers, en su caja original con etiquetas.",
        ],
      },
      {
        title: "Si no es original, te devolvemos tu dinero",
        body: [
          "Si alguna vez recibes un producto que no es original, te devolvemos el 100 % de lo que pagaste, incluido el envío. Escríbenos con tu número de pedido y fotos.",
        ],
      },
    ],
  },
  envios: {
    slug: "envios",
    title: "Envíos",
    kicker: "Llegamos a toda Colombia",
    headline: ["Sale hoy,", "llega rápido."],
    description: "Tiempos, costos y cobertura de los envíos de Outspace en Colombia.",
    intro:
      "Enviamos a cualquier municipio de Colombia con transportadoras nacionales y guía de seguimiento.",
    blocks: [
      {
        title: "Tiempos estimados",
        body: [
          "Medellín y área metropolitana: 1 a 2 días hábiles.",
          "Ciudades principales (Bogotá, Cali, Barranquilla, Cartagena, Bucaramanga, Pereira…): 2 a 4 días hábiles.",
          "Resto del país: 3 a 7 días hábiles.",
        ],
      },
      {
        title: "Costo",
        body: [
          "El costo se calcula en el checkout según tu ciudad. Envío gratis en compras desde {envioGratis}.",
        ],
      },
      {
        title: "Seguimiento",
        body: [
          "Cuando tu pedido sale te enviamos la guía por correo y WhatsApp para que sepas dónde va.",
        ],
      },
    ],
  },
  cambios: {
    slug: "cambios-y-devoluciones",
    title: "Cambios y devoluciones",
    kicker: "Sin enredos",
    headline: ["¿No te", "quedó?"],
    description: "Cómo pedir un cambio de talla o una devolución en Outspace.",
    intro:
      "Si la talla no te quedó o cambiaste de opinión, lo resolvemos. Solo cuida el producto como lo recibiste.",
    blocks: [
      {
        title: "Cambios de talla",
        body: [
          "Tienes 15 días calendario desde que recibes para pedir cambio de talla, sujeto a disponibilidad. El producto debe estar sin uso, con etiquetas y en su empaque original.",
        ],
      },
      {
        title: "Derecho de retracto",
        body: [
          "Por ser una compra a distancia, tienes 5 días hábiles desde la entrega para retractarte (Ley 1480 de 2011, Estatuto del Consumidor). Te devolvemos el dinero por el mismo medio de pago.",
        ],
      },
      {
        title: "Lo que no aplica",
        body: [
          "Por higiene, los perfumes abiertos o sin sello no tienen cambio ni devolución, salvo defecto de fábrica.",
        ],
      },
    ],
  },
  contacto: {
    slug: "contacto",
    title: "Contacto",
    kicker: "Hablemos",
    headline: ["Escríbenos,", "te respondemos."],
    description: "Contacta a Outspace por WhatsApp, Instagram o correo.",
    intro:
      "Atendemos de lunes a sábado de 9:00 a. m. a 7:00 p. m. (hora de Colombia). Por WhatsApp respondemos más rápido.",
    blocks: [
      {
        title: "WhatsApp",
        body: ["Dudas de tallas, pedidos y disponibilidad. Toca el botón y escríbenos."],
      },
      {
        title: "Correo",
        body: ["hola@outspace.co (correo de ejemplo: cámbialo por el real)."],
      },
      {
        title: "Instagram",
        body: ["Drops, lookbooks y novedades. Síguenos y escríbenos por mensaje directo."],
      },
    ],
  },
  "terminos-y-condiciones": {
    slug: "terminos-y-condiciones",
    title: "Términos y condiciones",
    kicker: "Versión 2026-10 · ejemplo",
    headline: ["Las reglas", "del juego."],
    description:
      "Términos y condiciones de compra en Outspace: precios, pagos, envíos, derecho de retracto y garantías.",
    intro:
      "Texto de EJEMPLO para la tienda en pruebas. Antes de vender de verdad, un abogado debe revisarlo (Fase 7).",
    blocks: [
      {
        title: "Precios y pagos",
        body: [
          "Los precios están en pesos colombianos e incluyen IVA. El total que pagas es el que confirma nuestro servidor al momento de pagar: si un precio o el stock cambia, te avisamos antes de cobrar.",
          "Pagas a través de pasarelas certificadas (Wompi o Mercado Pago). Nunca vemos ni guardamos los datos de tu tarjeta. Tu pedido se confirma solo cuando la pasarela nos confirma el pago.",
          "Al crear el pedido apartamos tus productos por 30 minutos. Si el pago no llega en ese tiempo, los liberamos.",
        ],
      },
      {
        title: "Derecho de retracto (Ley 1480 de 2011)",
        body: [
          "Como compraste a distancia, puedes retractarte dentro de los 5 días hábiles siguientes a recibir tu pedido, siempre que el producto esté sin usar y con sus empaques. Te devolvemos el dinero dentro de los 30 días calendario siguientes.",
          "Los costos de transporte de la devolución corren por tu cuenta. Por higiene, los perfumes abiertos o sin sello no aplican, salvo defecto de fábrica.",
        ],
      },
      {
        title: "Envíos, cambios y garantía",
        body: [
          "Los tiempos de entrega son estimados y empiezan a contar cuando el pago se aprueba.",
          "Todos los productos son originales. Si alguno no lo fuera, te devolvemos el 100 % de tu dinero. La garantía legal aplica según el Estatuto del Consumidor.",
        ],
      },
    ],
  },
  "tratamiento-de-datos": {
    slug: "tratamiento-de-datos",
    title: "Tratamiento de datos personales",
    kicker: "Habeas data · Ley 1581 de 2012",
    headline: ["Tus datos,", "tus reglas."],
    description:
      "Política de tratamiento de datos personales de Outspace: qué datos pedimos, para qué y cómo ejercer tus derechos.",
    intro:
      "Esta es la versión de ejemplo de nuestra política (versión 2026-10). Cuando creas tu cuenta te pedimos aceptarla; la publicidad es una autorización aparte y opcional.",
    blocks: [
      {
        title: "Qué datos pedimos",
        body: [
          "Correo, nombre, celular, direcciones de envío y, si quieres, tu cédula (para la factura electrónica), tu cumpleaños (para tu regalo de puntos) y tu talla habitual.",
          "Nunca vemos ni guardamos los datos de tu tarjeta: los manejan las pasarelas de pago.",
        ],
      },
      {
        title: "Para qué los usamos",
        body: [
          "Para crear tu cuenta, procesar y enviar tus pedidos, hacer la factura, atender cambios y garantías, y manejar tus puntos Outspace.",
          "Solo si lo autorizas aparte: para enviarte novedades, drops y descuentos por correo o WhatsApp. Puedes retirar ese permiso cuando quieras desde tu cuenta.",
        ],
      },
      {
        title: "Tus derechos",
        body: [
          "Puedes conocer, actualizar, rectificar y descargar tus datos desde tu cuenta, retirar tu autorización y pedir que borremos tu cuenta.",
          "Al borrar tu cuenta eliminamos tu perfil, direcciones y lista de deseos. Los pedidos se conservan sin vínculo a tu cuenta el tiempo que exige la ley contable.",
          "También puedes escribirnos a hola@outspace.co (correo de ejemplo: cámbialo por el real) o quejarte ante la Superintendencia de Industria y Comercio.",
        ],
      },
    ],
  },
} satisfies Record<string, InfoPage>;

export type Faq = { q: string; a: string; id?: string };

export const FAQS: { group: string; items: Faq[] }[] = [
  {
    group: "Productos",
    items: [
      {
        q: "¿Los productos son originales?",
        a: "Sí, todos. Compramos a distribuidores autorizados y revisamos cada producto antes de publicarlo. Si alguno no fuera original, te devolvemos el 100 % de tu dinero.",
      },
      {
        q: "¿Cómo sé cuál es mi talla?",
        a: "Cada producto tiene su guía de tallas. Si dudas, escríbenos por WhatsApp desde el botón '¿Dudas con la talla?' y te ayudamos.",
      },
      {
        q: "¿Los perfumes vienen sellados?",
        a: "Sí, llegan sellados de fábrica con su caja original.",
      },
    ],
  },
  {
    group: "Pagos y envíos",
    items: [
      {
        q: "¿Cómo puedo pagar?",
        a: "Con tarjeta de crédito o débito, PSE, Nequi y Botón Bancolombia, a través de pasarelas de pago certificadas. Nunca vemos ni guardamos los datos de tu tarjeta.",
      },
      {
        q: "¿Cuánto se demora mi pedido?",
        a: "Entre 1 y 7 días hábiles según tu ciudad. Te enviamos la guía para que lo sigas.",
      },
      {
        q: "¿Tienen tienda física?",
        a: "No, somos una tienda 100 % online. Así llegamos a toda Colombia con mejores precios.",
      },
    ],
  },
  {
    group: "Tus datos",
    items: [
      {
        id: "datos",
        q: "¿Qué hacen con mis datos personales?",
        a: "Los usamos solo para procesar tus pedidos y, si lo autorizas, para enviarte novedades. Puedes consultar, actualizar o eliminar tus datos cuando quieras (Ley 1581 de 2012). Consulta la política de tratamiento de datos en /tratamiento-de-datos.",
      },
    ],
  },
];

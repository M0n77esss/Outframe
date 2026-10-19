/**
 * CONTENIDO DE EJEMPLO de las páginas informativas. Edítalo aquí: textos, plazos y políticas.
 * ⚠ Las páginas con `legal` son PLANTILLAS: un abogado o contador debe revisarlas y completar los
 * datos entre corchetes ([RAZÓN SOCIAL], [NIT]…) antes de vender de verdad.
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
  /** Páginas legales: se muestran con aviso de PLANTILLA para revisión profesional. */
  legal?: {
    version: string;
    updated: string;
    /** Pon true cuando un abogado/contador lo haya revisado: se quita el aviso de plantilla. */
    reviewed?: boolean;
  };
};

export const INFO_PAGES = {
  calidad: {
    slug: "calidad",
    title: "Calidad",
    kicker: "Revisado uno por uno",
    headline: ["Calidad", "revisada."],
    description: "Cómo revisamos cada producto de Outspace antes de enviarlo.",
    intro:
      "Antes de que un pedido salga, lo revisamos a mano. Lo que ves en la ficha es lo que te llega.",
    blocks: [
      {
        title: "Qué revisamos",
        body: [
          "En ropa y sneakers: talla, color, costuras, suela, cierres y empaque. En perfumes: el sello, la caja y que el frasco llegue sin fugas.",
        ],
      },
      {
        title: "La ficha dice lo que recibes",
        body: [
          "Cada ficha describe el producto con sus fotos, materiales o, en perfumes, la concentración y los mililitros. Si tienes dudas antes de comprar, escríbenos por WhatsApp.",
        ],
      },
      {
        title: "Si algo no está bien",
        body: [
          "Si te llega con un defecto o no corresponde a lo que compraste, escríbenos con tu número de pedido y fotos: lo cambiamos o te devolvemos el dinero. Además tienes la garantía legal, el derecho de retracto y la reversión del pago (ver Cambios y devoluciones).",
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
    legal: { version: "2026-10", updated: "16 de octubre de 2026" },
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
    title: "Cambios, devoluciones y retracto",
    kicker: "Sin enredos",
    headline: ["¿No te", "quedó?"],
    description:
      "Cómo pedir un cambio de talla, una devolución, el derecho de retracto o la reversión del pago en Outspace (Ley 1480 de 2011).",
    intro:
      "Si la talla no te quedó o cambiaste de opinión, lo resolvemos. Solo cuida el producto como lo recibiste.",
    legal: { version: "2026-10", updated: "16 de octubre de 2026" },
    blocks: [
      {
        title: "Cambios de talla",
        body: [
          "Tienes 15 días calendario desde que recibes para pedir cambio de talla o de color, sujeto a disponibilidad. El producto debe estar sin uso, con etiquetas y en su empaque original.",
          "Escríbenos por WhatsApp o a hola@outspace.co con tu número de pedido (OUT-000123). El primer cambio de cada pedido no tiene costo de envío.",
        ],
      },
      {
        title: "Derecho de retracto (artículo 47, Ley 1480 de 2011)",
        body: [
          "Por ser una compra a distancia, puedes retractarte dentro de los 5 días hábiles siguientes a la entrega, sin dar explicaciones. El producto debe volver en el mismo estado en que lo recibiste.",
          "Te devolvemos todo lo pagado, sin descuentos ni retenciones, dentro de los 30 días calendario siguientes al aviso, por el mismo medio de pago. Los costos de transporte y demás que implique devolver el producto corren por tu cuenta.",
          "La ley excluye del retracto los bienes de uso personal: por eso los perfumes abiertos o sin sello no tienen retracto, salvo defecto de fábrica.",
        ],
      },
      {
        title: "Reversión del pago (artículo 51, Ley 1480 de 2011)",
        body: [
          "Si pagaste con tarjeta, PSE u otro medio electrónico y fuiste víctima de fraude, la operación no fue solicitada, el producto no llegó o no corresponde a lo que compraste o está defectuoso, puedes pedir la reversión del pago.",
          "Tienes 5 días hábiles desde que conociste el problema o recibiste el producto. Debes avisarnos y presentar la queja ante el emisor del medio de pago (tu banco); si aplica, devuelves el producto.",
        ],
      },
      {
        title: "Garantía legal",
        body: [
          "Todos los productos tienen garantía legal por calidad e idoneidad (artículos 7 a 18 de la Ley 1480). Si un producto llega con defecto, lo reparamos, lo cambiamos o te devolvemos el dinero, según el caso.",
          "La garantía no cubre el desgaste normal por uso, el mal uso ni los daños posteriores a la entrega.",
        ],
      },
      {
        title: "Peticiones, quejas y reclamos",
        body: [
          "Escríbenos a hola@outspace.co o por WhatsApp. Respondemos en máximo 15 días hábiles. Si no quedas conforme, puedes acudir a la Superintendencia de Industria y Comercio (www.sic.gov.co).",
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
    kicker: "Versión 2026-10",
    headline: ["Las reglas", "del juego."],
    description:
      "Términos y condiciones de compra en Outspace: quiénes somos, precios, pagos, envíos, derecho de retracto, garantías y Outspace Club.",
    intro:
      "Al comprar en outspace.co aceptas estas condiciones. Las escribimos claras y cortas; si algo no se entiende, pregúntanos.",
    legal: { version: "2026-10", updated: "16 de octubre de 2026" },
    blocks: [
      {
        title: "Quiénes somos",
        body: [
          "Outspace es una tienda online operada por [RAZÓN SOCIAL], NIT [NIT], con domicilio en [DIRECCIÓN, CIUDAD], Colombia. Correo: hola@outspace.co · WhatsApp: [NÚMERO].",
          "Somos una tienda multimarca de ropa urbana, sneakers y perfumes. No somos fabricantes ni distribuidores oficiales de las marcas que aparecen en la tienda, salvo que se indique. Cada ficha describe el producto tal como es.",
        ],
      },
      {
        title: "Productos y disponibilidad",
        body: [
          "Las fotos son de referencia; los colores pueden variar levemente según tu pantalla. Cada ficha indica tallas, materiales o, en perfumes, concentración y mililitros.",
          "La disponibilidad se confirma al pagar. Si por un error un producto no está disponible después de tu pago, te avisamos y te devolvemos el 100 % del dinero.",
        ],
      },
      {
        title: "Precios y pagos",
        body: [
          "Los precios están en pesos colombianos e incluyen IVA. El envío se muestra aparte antes de pagar. El total que pagas es el que confirma nuestro servidor al momento del pago: si un precio o el stock cambia, te avisamos antes de cobrar.",
          "Pagas a través de pasarelas certificadas (Wompi o Mercado Pago) con tarjeta, PSE, Nequi o Botón Bancolombia. Nunca vemos ni guardamos los datos de tu tarjeta. Tu pedido se confirma solo cuando la pasarela nos confirma el pago.",
          "Al crear el pedido apartamos tus productos por 30 minutos. Si el pago no llega en ese tiempo, el pedido vence y los liberamos.",
        ],
      },
      {
        title: "Cupones y Outspace Club",
        body: [
          "Los cupones tienen condiciones (fechas, mínimo de compra y usos) que se muestran al aplicarlos; no son acumulables entre sí salvo que se diga.",
          "Los puntos del Outspace Club no son dinero, no se transfieren y caducan a los 12 meses. Se pueden usar hasta por el 30 % del valor de los productos. Las reglas completas están en /club y pueden cambiar con aviso previo.",
        ],
      },
      {
        title: "Envíos",
        body: [
          "Enviamos a toda Colombia. Los tiempos son estimados y empiezan a contar cuando el pago se aprueba. Detalles en la política de envíos (/envios).",
        ],
      },
      {
        title: "Retracto, cambios, reversión del pago y garantía",
        body: [
          "Tienes derecho de retracto dentro de los 5 días hábiles siguientes a la entrega (artículo 47 de la Ley 1480 de 2011) y a pedir la reversión del pago en los casos del artículo 51. Todos los productos tienen garantía legal. Cómo hacerlo, en /cambios-y-devoluciones.",
          "Si lo que recibes no corresponde a lo que describe la ficha, te lo cambiamos o te devolvemos el dinero, incluido el envío.",
        ],
      },
      {
        title: "Tus datos y la ley aplicable",
        body: [
          "Tratamos tus datos según nuestra política de tratamiento de datos (/tratamiento-de-datos) y la Ley 1581 de 2012. Las cookies se explican en /politica-de-cookies.",
          "Estos términos se rigen por las leyes de Colombia, en especial la Ley 1480 de 2011 (Estatuto del Consumidor) y la Ley 527 de 1999 (comercio electrónico). Puedes presentar quejas ante la Superintendencia de Industria y Comercio.",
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
      "Esta es nuestra política (versión 2026-10). Cuando creas tu cuenta te pedimos aceptarla; la publicidad es una autorización aparte y opcional.",
    legal: { version: "2026-10", updated: "16 de octubre de 2026" },
    blocks: [
      {
        title: "Responsable",
        body: [
          "[RAZÓN SOCIAL], NIT [NIT], domicilio en [DIRECCIÓN, CIUDAD], Colombia. Correo para temas de datos: datos@outspace.co (correo de ejemplo: cámbialo por el real) · WhatsApp: [NÚMERO].",
        ],
      },
      {
        title: "Qué datos pedimos",
        body: [
          "Correo, nombre, celular, direcciones de envío y, si quieres, tu cédula (para la factura electrónica), tu cumpleaños (para tu regalo de puntos) y tu talla habitual. También el historial de pedidos y de puntos.",
          "Nunca vemos ni guardamos los datos de tu tarjeta: los manejan las pasarelas de pago. No pedimos datos sensibles ni datos de menores de edad.",
        ],
      },
      {
        title: "Para qué los usamos",
        body: [
          "Para crear tu cuenta, procesar y enviar tus pedidos, hacer la factura, atender cambios, garantías y reclamos, manejar tus puntos Outspace y prevenir fraudes.",
          "Solo si lo autorizas aparte: para enviarte novedades, drops y descuentos por correo o WhatsApp. Puedes retirar ese permiso cuando quieras desde tu cuenta, sin afectar tus compras.",
        ],
      },
      {
        title: "Con quién los compartimos",
        body: [
          "Con proveedores que nos ayudan a operar y que tratan los datos por encargo nuestro: pasarelas de pago (Wompi, Mercado Pago), transportadoras, el servicio de correos (Resend), el alojamiento de la web y la base de datos (Vercel, Supabase). Algunos guardan datos fuera de Colombia (por ejemplo, en Estados Unidos o Canadá), con medidas de seguridad adecuadas.",
          "No vendemos tus datos. Solo los entregamos a autoridades cuando la ley lo exige.",
        ],
      },
      {
        title: "Tus derechos",
        body: [
          "Puedes conocer, actualizar, rectificar y descargar tus datos desde tu cuenta, pedir prueba de tu autorización, retirarla, saber cómo los usamos y pedir que los borremos (salvo los que la ley nos obliga a guardar).",
          "Al borrar tu cuenta eliminamos tu perfil, direcciones y lista de deseos. Los pedidos se conservan sin vínculo a tu cuenta el tiempo que exige la ley contable y tributaria.",
        ],
      },
      {
        title: "Cómo ejercerlos y plazos",
        body: [
          "Escribe a datos@outspace.co con tu nombre, correo de la cuenta y lo que pides. Respondemos las consultas en máximo 10 días hábiles (prorrogables 5) y los reclamos en máximo 15 días hábiles (prorrogables 8), como dice la Ley 1581 de 2012 y el Decreto 1074 de 2015.",
          "Si no quedas conforme, puedes acudir a la Superintendencia de Industria y Comercio (www.sic.gov.co).",
        ],
      },
      {
        title: "Vigencia",
        body: [
          "Esta política rige desde el 16 de octubre de 2026. Guardamos tus datos mientras tengas cuenta o mientras sean necesarios para las finalidades descritas. Si la cambiamos, te avisamos y, si hace falta, te pedimos una nueva autorización.",
        ],
      },
    ],
  },
  "politica-de-cookies": {
    slug: "politica-de-cookies",
    title: "Política de cookies",
    kicker: "Versión 2026-10",
    headline: ["Cookies,", "claras."],
    description: "Qué cookies usa Outspace, para qué sirve cada una y cómo cambiar tu elección.",
    intro:
      "Las cookies son archivos pequeños que guarda tu navegador. Usamos las necesarias para que la tienda funcione; las de analítica y publicidad, solo si aceptas.",
    legal: { version: "2026-10", updated: "16 de octubre de 2026" },
    blocks: [
      {
        title: "Necesarias (siempre activas)",
        body: [
          "Tu sesión (sb-*, outspace-demo), tu elección de cookies (outspace-cookies) y la seguridad del sitio. Tu carrito se guarda en el almacenamiento local del navegador (outspace-carrito). Sin estas, no puedes comprar.",
        ],
      },
      {
        title: "Analítica (opcional)",
        body: [
          "Google Analytics 4 (_ga, _ga_*): cuántas personas visitan, qué páginas ven y qué productos se añaden al carrito o se compran. No enviamos tu nombre ni tu correo. Duran hasta 2 años.",
        ],
      },
      {
        title: "Publicidad (opcional)",
        body: [
          "Meta Pixel (_fbp) y TikTok Pixel (_ttp): para mostrarte anuncios de Outspace en Instagram, Facebook y TikTok y medir si funcionan. Duran hasta 13 meses.",
        ],
      },
      {
        title: "Cómo cambiar tu elección",
        body: [
          'En cualquier momento, desde "Preferencias de cookies" al final de cada página. También puedes borrar las cookies desde tu navegador.',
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
        q: "¿Cómo sé qué estoy comprando?",
        a: "Cada ficha describe el producto con sus fotos, materiales o, en perfumes, la concentración y los mililitros. Lo revisamos a mano antes de enviarlo. Si tienes dudas, escríbenos por WhatsApp antes de comprar.",
      },
      {
        q: "¿Cómo sé cuál es mi talla?",
        a: "Cada producto tiene su guía de tallas. Si dudas, escríbenos por WhatsApp desde el botón '¿Dudas con la talla?' y te ayudamos.",
      },
      {
        q: "¿Los perfumes vienen sellados?",
        a: "Sí, llegan sellados y en su caja.",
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

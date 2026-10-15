# emails

Plantillas de correo con React Email (estilos en línea, logo en PNG porque Gmail no muestra SVG:
`public/brand/correo/`). Se envían con Resend desde `lib/email/send.ts`; sin `RESEND_API_KEY`
solo se anotan en la consola.

- `welcome.tsx` — bienvenida al terminar el registro (Fase 3).
- Próximas: pedido recibido, pago aprobado, pedido enviado (Fase 4).

El correo con el código de acceso lo manda Supabase Auth: su plantilla está en
`supabase/plantillas/acceso.html` (se pega en el panel de Supabase).

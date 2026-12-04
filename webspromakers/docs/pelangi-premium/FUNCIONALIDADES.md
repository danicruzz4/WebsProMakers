# Funcionalidades: operativo, demostrativo y pendiente

Probado el 04/12/2026 en Chromium, escritorio 1440 px y móvil 390 px: los 4 flujos completos, validaciones con errores, calendarios, resúmenes, confirmaciones, panel (consultar, filtrar, revisar, notas, exportar) y navegación. Sin errores de consola.

## Implementado y operativo (funciona tal cual, sin configurar nada)

| Función | Detalle |
|---|---|
| Solicitud de estancia | Fechas (calendario de rango, máx. 30 noches, sin fechas pasadas), adultos/niños/habitaciones, 12 categorías verificadas con aviso de ocupación, preferencias, datos, resumen editable, confirmación |
| Solicitud de mesa | 4 locales reservables con horarios reales; las horas disponibles se calculan según el local y la hora actual |
| Solicitud de spa | 12 tratamientos/ofertas reales, 1 o 2 personas (sala para parejas), hora exacta o franja, preferencia de terapeuta |
| Solicitud de evento | Tipo, fecha, duración, asistentes, montaje, **recomendación automática de sala por aforo verificado**, servicios, habitaciones para grupo, presupuesto orientativo, empresa |
| Validación | Por paso, en tiempo real, resumen de errores, foco en el primer error, email y teléfono con formato internacional, casilla de consentimiento, anti-spam (honeypot) |
| Borrador automático | Si el cliente cierra el asistente, al volver recupera lo que había escrito |
| Confirmación visual | Referencia única (PBR-S-XXXXX), estado «no es una reserva confirmada», próximos pasos |
| Añadir al calendario | Archivo .ics para Google Calendar, Outlook y Apple |
| WhatsApp | Mensaje con el resumen preparado (cliente → hotel y equipo → cliente) |
| Enlaces directos | `#request-stay`, `#request-dining`, `#request-spa`, `#request-event` abren cada asistente (útil para anuncios, QR o Instagram) |
| Panel: gestión | Lista, filtros por tipo/estado, búsqueda, detalle, estados (nueva → revisada → contactada → cerrada), marcar como revisada, notas internas, historial, borrar |
| Panel: seguimiento | Marca «Follow-up due» si una solicitud lleva más de 24 h sin revisar (configurable). Responder por email o WhatsApp abre el mensaje redactado y marca la solicitud como contactada |
| Panel: avisos | Aviso en pantalla al llegar una solicitud nueva y notificación de escritorio opcional (con la pestaña abierta) |
| Panel: exportar | CSV compatible con Excel y Google Sheets |
| Fotos interactivas | Galería con filtros (21 fotos), visor a pantalla completa (deslizar, flechas, teclado, miniaturas) y carrusel de 3 fotos en cada habitación. Sin librerías |
| Recorrido al hacer scroll | 6 escenas (mar → jardines → chalets → piscina → terraza → habitación). Zoom hacia el punto donde empieza la escena siguiente (dos de los cambios son recortes de la misma foto y no se notan), fundido con desenfoque breve, balanceo de cámara e inercia. Termina en el botón de reserva. Preparado para un vídeo real (`WALK.video` en `motion.js`) |
| Movimiento del hero | Zoom lento continuo de la foto principal. Se desactiva si el usuario tiene «reducir movimiento» |
| Diseño | Responsive, menú móvil, barra fija «Request a stay» en móvil, teclado y lector de pantalla, respeta «reducir movimiento» |

## Demostrativo (funciona, pero no sirve para producción tal cual)

| Función | Limitación | Para producción |
|---|---|---|
| Almacenamiento de solicitudes | Solo en el navegador donde se envían (localStorage). No se comparte entre dispositivos; si se borran datos del navegador, se pierden | Google Sheets por webhook (código listo en INTEGRACIONES.md) |
| Panel | Sin login. Lee solo las solicitudes de ese navegador | Cloudflare Access delante de `admin.html`, o usar la hoja de Google como panel |
| Datos de ejemplo | Marcados como «Sample» | Se borran con «Delete all requests» |
| Fotos | Stock de Unsplash | Fotos del resort |

## Integraciones externas pendientes de configurar

| Integración | Estado en la demo | Qué hace falta |
|---|---|---|
| Email de confirmación al cliente | Preparado, no conectado | Cuenta EmailJS (gratis 200 emails/mes) + 2 plantillas → 4 claves en `config.js` |
| Email de aviso al hotel | Preparado, no conectado | La misma cuenta EmailJS |
| Google Sheets / Make / Zapier / n8n | Preparado, no conectado | URL de webhook en `config.js` |
| WhatsApp al número del hotel | Funciona sin número (el usuario elige contacto) | Número oficial de WhatsApp del resort en `config.js` |
| Motor de reservas real (disponibilidad y precios) | **No incluido a propósito** | Enlazar el motor que ya usa el resort (su web enlaza a un motor externo) o su channel manager. No se simulan precios ni disponibilidad |
| Reserva de mesa en tiempo real | No incluido | Pelangi Grill ya usa EatApp: se puede enlazar su widget |

## Fuera de alcance (según el encargo)
PMS, ERP, app móvil, pagos, disponibilidad en tiempo real. La demo no cobra ni pide datos de pago.

## Por qué PREMIUM frente a BUSINESS
BUSINESS informa y deriva al contacto. PREMIUM permite **completar el proceso en la web**: el cliente elige fechas, sala, hora o tratamiento, ve un resumen y recibe una referencia; el equipo recibe la solicitud ordenada, con estado, seguimiento y respuesta en un clic. Todo con herramientas gratuitas o de bajo coste (EmailJS, Google Sheets, Cloudflare), sin servidor propio que mantener.

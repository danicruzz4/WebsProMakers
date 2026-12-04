/* ==========================================================================
   PELANGI PREMIUM DEMO · CONFIGURACIÓN (único archivo a editar para integraciones)
   --------------------------------------------------------------------------
   Todo vacío = modo demostración: las solicitudes se guardan SOLO en este
   navegador (localStorage) y no se envía nada a nadie.
   Ver docs/INTEGRACIONES.md para activar cada conexión paso a paso.
   ========================================================================== */
window.PBR_CONFIG = {
  demo: true,                       // muestra avisos de demostración en toda la web

  agency: {
    name: "WebsProMakers",
    url: "https://webspromakers-site.pages.dev"
  },

  officialSite: "https://www.pelangiresort.com/",

  // WhatsApp del hotel en formato internacional SIN "+" ni espacios (ej. "60123456789").
  // Vacío = el botón abre WhatsApp con el mensaje preparado y el usuario elige el contacto.
  whatsappNumber: "",

  // EmailJS (https://www.emailjs.com · plan gratuito 200 emails/mes)
  // Envía 2 emails por solicitud: confirmación al cliente + aviso al equipo del hotel.
  emailjs: {
    publicKey: "",
    serviceId: "",
    templateGuest: "",              // plantilla de confirmación automática al cliente
    templateTeam: ""                // plantilla de aviso de nueva solicitud al hotel
  },

  // Webhook genérico: Google Apps Script (Google Sheets), Make, Zapier o n8n.
  // Recibe cada solicitud en JSON para guardarla y lanzar flujos de seguimiento.
  webhookUrl: "",

  // Panel: horas sin revisar a partir de las cuales una solicitud se marca "seguimiento pendiente"
  followUpHours: 24
};

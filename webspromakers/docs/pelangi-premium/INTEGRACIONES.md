# Integraciones (todas se activan en `public/assets/js/config.js`)

Mientras un campo esté vacío, esa integración aparece como «Not connected» en la confirmación y en el panel. No hay que tocar más código.

## 1. Emails automáticos con EmailJS (cliente + hotel)

Coste: gratis hasta 200 emails/mes. Cada solicitud envía 2 emails.

1. Crear cuenta en emailjs.com → **Email Services** → conectar el Gmail/Outlook del hotel → copiar el **Service ID**.
2. **Email Templates** → crear dos plantillas:
   - `Confirmación al cliente` · To: `{{to_email}}` · Asunto: `We received your request {{request_id}}`
     Cuerpo: `Dear {{guest_name}}, we received your {{request_type}}. This is not a confirmed booking yet; our team will reply shortly.\n\n{{summary}}`
   - `Aviso al equipo` · To: email de reservas del hotel · Asunto: `New {{request_type}} {{request_id}}` · Cuerpo: `{{summary}}\n\nGuest: {{guest_name}} · {{guest_email}} · {{guest_phone}}`
3. **Account** → copiar la **Public Key**.
4. En `config.js`:
   ```js
   emailjs: { publicKey: "xxxx", serviceId: "service_xxx", templateGuest: "template_a", templateTeam: "template_b" }
   ```
5. En EmailJS → Security: limitar el uso al dominio de la web (la clave pública es visible en el navegador, es normal en EmailJS).

Variables disponibles: `request_id, request_type, guest_name, guest_email, guest_phone, summary, to_email`.

## 2. Google Sheets como base de datos + seguimiento (gratis)

Convierte la hoja en el registro real de solicitudes, visible para todo el equipo desde cualquier dispositivo.

1. Crear una hoja de Google → **Extensiones → Apps Script** → pegar:

```js
const TEAM_EMAIL = "reservas@ejemplo.com";   // cambiar
const FOLLOW_UP_HOURS = 24;

function doPost(e) {
  const req = JSON.parse(e.postData.contents);
  const sh = sheet_();
  sh.appendRow([req.id, req.title, new Date(req.createdAt), "new", req.customer.name, req.customer.email,
    req.customer.phone, req.customer.country, req.customer.contactPref,
    req.summary.map(r => r.join(": ")).join("\n"), ""]);
  MailApp.sendEmail(TEAM_EMAIL, "New " + req.title + " " + req.id,
    req.summary.map(r => r.join(": ")).join("\n") + "\n\n" + req.customer.name + " · " + req.customer.email + " · " + req.customer.phone);
  return ContentService.createTextOutput("ok");
}

// Seguimiento: recordatorio de solicitudes sin revisar (programar cada hora)
function followUp() {
  const rows = sheet_().getDataRange().getValues().slice(1);
  const due = rows.filter(r => r[3] === "new" && (Date.now() - new Date(r[2])) / 36e5 >= FOLLOW_UP_HOURS && !r[10]);
  if (!due.length) return;
  MailApp.sendEmail(TEAM_EMAIL, due.length + " requests waiting for review", due.map(r => r[0] + " · " + r[1] + " · " + r[4]).join("\n"));
}

function sheet_() {
  const ss = SpreadsheetApp.getActive();
  const sh = ss.getSheetByName("Requests") || ss.insertSheet("Requests");
  if (sh.getLastRow() === 0) sh.appendRow(["Reference","Type","Received","Status","Name","Email","Phone","Country","Reply by","Details","Notes"]);
  return sh;
}
```

2. **Implementar → Nueva implementación → Aplicación web** · Ejecutar como: yo · Acceso: cualquier usuario → copiar la URL.
3. En `config.js`: `webhookUrl: "https://script.google.com/macros/s/…/exec"`.
4. Activadores (icono reloj) → añadir `followUp` cada hora.
5. El equipo cambia la columna «Status» a reviewed / contacted / closed en la propia hoja.

## 3. Make, Zapier o n8n (alternativa al punto 2)
Crear un escenario con disparador **Webhook**, pegar su URL en `webhookUrl`. La web envía el JSON completo de la solicitud. Desde ahí: Google Sheets, Slack, CRM, Trello, email de seguimiento a las 48 h, etc.

## 4. WhatsApp
`whatsappNumber: "60XXXXXXXXX"` (formato internacional sin «+»). Con número, el botón de la confirmación abre el chat del hotel con el resumen escrito. Sin número, abre WhatsApp y el usuario elige contacto. No requiere API ni coste. La API oficial de WhatsApp Business (mensajes automáticos) es de pago y no se incluye.

## 5. Panel con login real
Cloudflare Zero Trust → Access → Application → dominio de la web, ruta `admin.html` → política «emails permitidos». Gratis hasta 50 usuarios. Aun así, el panel solo lee el navegador local: en producción se recomienda que el equipo trabaje sobre la hoja de Google (punto 2).

## 6. Política de seguridad (CSP)
Si se activan EmailJS o el webhook, añadir sus dominios en `connect-src` de `_headers` (ver `_headers.ejemplo`).

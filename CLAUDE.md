# WebsProMakers – instrucciones para Claude Code

Agencia de Pablo y Daniel: webs para negocios locales de Langkawi (restaurantes, hoteles, cafés, tiendas, excursiones).

## Cómo hablarnos
- Español de España, frases cortas, al grano. Datos concretos, cero lenguaje de anuncio.
- Si te pedimos una decisión, da una sola recomendación con datos, no varias opciones.
- Listas de negocios y demos siempre en tabla, con los enlaces completos para poder pulsarlos.
- Al terminar una tarea: resumen de 3-5 líneas. No repitas lo que ya hemos visto.

## Autonomía (para ir rápido)
- Haz sin preguntar los pasos rutinarios: buscar, crear demos, npm run check, commit, push y comprobar enlaces de propuestas.
- Para solo y pregunta en estos casos: falta zona, nicho o cantidad; un cambio afecta a la web principal de la agencia (fuera de public/propuestas/); vas a borrar archivos; o algo no está claro y equivocarse costaría rehacer mucho trabajo.
- Si un paso falla dos veces, para y explícanos qué pasa en 2 líneas.

## Atajos que usaremos
- "Campaña: <zona>, <nicho>, <cantidad>" → flujo completo hasta la revisión.
- "Zona: <zona>" → recomienda el mejor nicho de esa zona, con datos (nº de negocios sin web o con web mala).
- "Aprobadas: 1, 3, 5" → prepara el contacto solo de esas demos y actualiza el registro.
- "Cambios en 2: <qué>" → corrige, publica, comprueba el enlace y vuelve a pasarla a revisión.
- "Estado" → tabla del registro: pendientes de revisión, aprobadas, contactadas, respuestas.

## El proyecto
- Web estática publicada en Cloudflare Pages: https://webspromakers-site.pages.dev
- Repo: danicruzz4/WebsProMakers
- El proyecto está en webspromakers/. Todas las rutas y los comandos npm de este archivo son desde ahí.
- Demos de ejemplo por nicho (web principal): public/demos/ (cafe, hotel, restaurant, shop, tours). Comparten demo-base.css, demo.js y qr.js.
- Datos de cada negocio: negocios/<slug>/datos.json + negocios/<slug>/fotos/. Campos en negocios/LEEME.md.
- Plantillas de las propuestas: plantillas/<nicho>/ + plantillas/_comun/.
- Propuestas por negocio: public/propuestas/<slug>/ → https://webspromakers-site.pages.dev/propuestas/<slug>/ (las antiguas son public/propuestas/<slug>.html).
- npm start arranca el servidor local. npm run check revisa la web. Pásalo siempre antes de subir cambios. npm test prueba el generador.

## Flujo de campaña
BUSCAR → INVESTIGAR → CREAR DEMO → npm run check → SUBIR A GITHUB → COMPROBAR ENLACE → REVISIÓN DE PABLO/DANIEL → PREPARAR CONTACTO → REGISTRAR

### 1. Buscar
- Negocios reales de esa zona y nicho. Prioridad: sin web, web desactualizada o con mejoras evidentes, buenas reseñas y mucho turista (más capacidad de pago).
- Solo datos públicos de empresa: nombre, dirección, teléfono/WhatsApp, email comercial, redes.
- No inventes contactos. No des por hecho que un teléfono tiene WhatsApp.
- Sin duplicados: antes de buscar, mira docs/registro-campanas.csv y las carpetas de public/propuestas/. No repitas negocio ni recontactes a quien ya recibió propuesta o pidió no recibir más.

### 2. Demo por negocio
- Las propuestas se crean siempre con el generador, nunca a mano: rellena negocios/<slug>/datos.json, guarda las fotos en negocios/<slug>/fotos/ y ejecuta npm run demo <slug>. Para cualquier cambio, se edita datos.json y se vuelve a generar.
- El generador para si falta un idioma, un dato obligatorio o el contraste de colores no llega. Corrige datos.json; no lo esquives editando el HTML.
- Nichos con plantilla: cafe, restaurant, hotel, shop y tours. Para otro nicho (spa, belleza…), para y pregunta antes.
- Personaliza de verdad: nombre, logo si existe, colores, carta o servicios reales, fotos, contacto, mapa y botones de WhatsApp, llamar y cómo llegar.
- Prohibido inventar precios, horarios, servicios o testimonios. Si falta un dato: placeholder marcado o quita la sección.
- Banner visible: "Propuesta de diseño sin compromiso – no es la web oficial".
- Idiomas: inglés y malayo como mínimo. Chino si el negocio tiene mucho turista chino.

### 3. Calidad mínima de cada demo
- Pensada primero para móvil: el dueño la abrirá desde WhatsApp.
- Rápida: imágenes en WebP, menos de 200 KB cada una, con loading="lazy" salvo la primera.
- Vista previa en WhatsApp: title, meta description y etiquetas Open Graph (og:title, og:description, og:image) con el nombre y una foto del negocio.
- meta robots noindex en todas las propuestas, para que Google no las muestre como web oficial del negocio.
- Genera un código QR de cada demo (con qr.js) para enseñarla en visitas en persona.
- El generador cumple estas reglas solo (WebP, lazy, og:*, noindex, QR en qr.svg y qr.html) y npm run check las comprueba.

### 4. Publicar
- Slug: zona-nombre-negocio, en minúsculas y con guiones (ej. cenang-warung-pak-ali).
- Un commit por negocio: "propuesta: <negocio> (<zona>)".
- Pasa npm run check, haz push y comprueba que el enlace responde y carga. Nunca entregues un enlace sin verificar.

### 5. Revisión (regla obligatoria)
- No prepares ningún mensaje para enviar hasta que Pablo o Daniel aprueben la demo.
- Entrega una tabla: nº · negocio · tipo · zona · enlace demo · canal previsto (WhatsApp/email) · datos que faltaban o placeholders usados.
- Si piden cambios: corrige, vuelve a publicar, comprueba el enlace y vuelve a pasar a revisión.

### 6. Contacto (solo demos aprobadas)
- Prioridad: WhatsApp > email. Solo canales de empresa.
- WhatsApp: prepara un enlace wa.me con el mensaje ya escrito, uno por negocio, en tabla. Lo enviamos nosotros a mano.
- Email: deja asunto y texto listos para copiar. Lo enviamos nosotros.
- Mensaje corto, personalizado por negocio y en su idioma. Sin prometer resultados. Con línea de baja ("si no os interesa, decídnoslo y no volveremos a escribir").
- Nunca digas que algo se ha enviado si no lo hemos enviado nosotros.

### 7. Registro e informe
- Añade cada negocio a docs/registro-campanas.csv (créalo si no existe): Nombre · Tipo · Zona · Web anterior · WhatsApp · Email · Enlace demo · Ruta en repo · Estado revisión · Canal · Fecha · Estado · Respuesta · Observaciones.
- Al terminar: encontrados · demos creadas · publicadas · aprobadas · contactados · no contactados y motivo · incidencias.

## Ahorrar límite del plan
- No leas todo el repo en cada tarea: abre solo negocios/LEEME.md, el datos.json del negocio y los archivos que vayas a tocar. No hace falta leer las plantillas para crear una propuesta.
- Para campañas de 5 negocios o más, investiga los negocios en paralelo con subagentes.
- Usa /ecc:plan y /code-review solo para cambios en plantillas/, scripts/demo*, public/demos/ o la web principal, no para cada propuesta.

## Nuevas instrucciones
Cuando digamos "añade esto al CLAUDE.md", añade la regla en la sección que corresponda, sin duplicar ni contradecir lo que ya hay, y haz commit y push del CLAUDE.md.

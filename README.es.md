# NetWatch

**¿Se cayó, o es solo tu conexión?** NetWatch reúne en una sola página el estado de Cloudflare, un mapa en vivo de sus centros de datos y el estado de 28 juegos y servicios web. Es un sitio estático sin backend, y nunca marca un servicio como operativo si su propia API de estado no lo dice.

Pruébalo en **[xasve.github.io/netwatch](https://xasve.github.io/netwatch)**. Prefer English? [Read the README in English](README.md).

[![CI](https://github.com/Xasve/netwatch/actions/workflows/ci.yml/badge.svg)](https://github.com/Xasve/netwatch/actions/workflows/ci.yml)
[![Licencia: MIT](https://img.shields.io/badge/licencia-MIT-blue)](LICENSE)
![Sin paso de build](https://img.shields.io/badge/build-ninguno-555)
![Dependencias en ejecución: 0](https://img.shields.io/badge/dependencias%20en%20ejecuci%C3%B3n-0-555)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshot-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="docs/screenshot-light.png">
  <img src="docs/screenshot-dark.png" width="1280" alt="NetWatch en la pestaña de Cloudflare: el estado general con el conteo por nivel, el incidente activo y el mantenimiento programado, y debajo un mapa mundial de centros de datos coloreados por estado junto a la lista de regiones.">
</picture>

## Qué hace

- **Cloudflare en detalle.** El estado general, los incidentes activos y el mantenimiento programado, y luego cada componente agrupado por región. Filtra por estado o busca por ciudad o código de aeropuerto. El filtro y la búsqueda quedan en la URL, así que puedes compartir una vista: `?status=degraded&q=paris`.
- **Un mapa en vivo.** Más de 300 centros de datos de Cloudflare, cada uno dibujado con su estado actual. Pasa el cursor o toca uno para ver el detalle. Al filtrar o buscar, el mapa atenúa todo lo que no coincide.
- **Juegos y servicios web.** 28 servicios en dos pestañas: Epic Games, PlayStation Network, Steam, GitHub, Discord, ChatGPT, Claude, Netflix, AWS y más.
- **Honesto con lo que sabe.** Solo una API de estado real puede marcar un servicio como "Operativo". Para un servicio sin API, NetWatch comprueba que el sitio responda y muestra "Responde", que cuenta como sin verificar.
- **Rápido de usar.** Ctrl+K (o ⌘K) te lleva a cualquier servicio o centro de datos. Está en español o inglés, en modo claro u oscuro, sigue la configuración de tu sistema y recuerda lo que elijas.
- **Nada que instalar.** HTML, CSS y módulos de JavaScript: sin framework, sin paso de build, sin dependencias en ejecución, sin backend y sin analítica. Se actualiza cada 2 minutos.

## Inicio rápido

Necesitas [Node.js](https://nodejs.org) 22.13 o superior, para el servidor de desarrollo y las pruebas. La página en sí es estática.

```sh
git clone https://github.com/Xasve/netwatch.git
cd netwatch
npm run dev
```

Abre <http://localhost:8080>. El servidor de desarrollo usa solo la biblioteca estándar de Node, así que no hace falta `npm install` para ver la página. Define `PORT` para usar otro puerto.

Abrir `index.html` directamente desde el disco no funciona, porque los navegadores bloquean los módulos de JavaScript en `file://`. Cualquier servidor de archivos estáticos sirve, por ejemplo `python -m http.server 8080`.

## Atajos de teclado

| Tecla         | Acción                                                         |
| ------------- | -------------------------------------------------------------- |
| Ctrl+K o ⌘K   | Abre el buscador "Ir a": escribe un servicio o centro de datos |
| `/`           | Busca componentes de Cloudflare                                |
| `1`, `2`, `3` | Cambia a Cloudflare, Juegos o Servicios web                    |
| Esc           | Cierra el buscador o la ficha del mapa                         |
| ↑ ↓ y Enter   | En el buscador, elige un resultado y salta a él                |

Los atajos de una sola tecla nunca se activan mientras escribes en un campo, y puedes desactivarlos desde el buscador.

## Cómo se determina el estado

NetWatch consulta la API pública de estado de cada servicio cuando existe. Cloudflare y otros cinco servicios usan [Statuspage](https://www.atlassian.com/software/statuspage), que responde directamente al navegador. Los demás servicios no tienen una API de estado pública, así que NetWatch envía una sonda: una petición que solo puede decir si el sitio respondió.

| Estado            | Cuándo                                                                                | Cuenta como   |
| ----------------- | ------------------------------------------------------------------------------------- | ------------- |
| **Operativo**     | La API de estado no reporta problemas                                                 | Operativo     |
| **Degradado**     | La API de estado reporta un problema menor, rendimiento degradado o una caída parcial | Degradado     |
| **Caída**         | La API de estado reporta un problema mayor o crítico                                  | Caída         |
| **Mantenimiento** | La API de estado reporta mantenimiento                                                | Mantenimiento |
| **Responde**      | La sonda recibió respuesta. El sitio está arriba, pero nada indica que funcione       | Sin verificar |
| **Desconocido**   | La API o la sonda falló, tardó demasiado o respondió algo inutilizable                | Sin verificar |

Una petición que tarda más de 8 segundos cuenta como fallida. Cada tarjeta enlaza a la página de estado oficial del servicio, o a su sitio cuando no tiene una, para que puedas revisar la fuente.

## Agregar un servicio

Los servicios están en [`src/services.js`](src/services.js). Agrega una entrada a `GAMES` o a `WEB_SERVICES`.

Si el servicio tiene una página de estado de Statuspage, abre `https://<su página de estado>/api/v2/status.json`. Si devuelve JSON con un `status.indicator`, usa el tipo `statuspage`:

```js
{
  id: 'discord',
  name: 'Discord',
  category: 'Communication',
  kind: 'statuspage',
  api: 'https://discordstatus.com/api/v2/status.json',
  link: 'https://discordstatus.com',
},
```

Si no, usa una sonda (`probe`). En ese caso NetWatch muestra "Responde" como máximo:

```js
{
  id: 'steam',
  name: 'Steam',
  category: 'Gaming',
  kind: 'probe',
  probeUrl: 'https://steamcommunity.com',
  link: 'https://steamstatus.org',
},
```

`link` es a donde la tarjeta lleva a las personas. Si es el sitio principal del servicio y no una página de estado, agrega `linkLabel: 'link.officialSite'`.

Luego ejecuta `npm install` una vez y `npm test`. La prueba del registro revisa cada entrada: que cada una tenga un id que no se repita, que las URL sean HTTPS y que la API de `statuspage` termine en `/api/v2/status.json`. Una categoría nueva necesita además una etiqueta `category.<Nombre>` en los dos diccionarios de [`src/i18n/messages.js`](src/i18n/messages.js), y su nombre en la lista de categorías de [`test/services.test.js`](test/services.test.js). Los nombres de categoría se escriben en inglés en el registro y se traducen en la página.

## Ejecutar las comprobaciones

```sh
npm install
npm test               # pruebas unitarias con node:test
npm run lint           # ESLint
npm run format:check   # Prettier
npm run test:coverage  # las pruebas otra vez; falla bajo 90 % de líneas o 85 % de ramas cubiertas
```

La integración continua ejecuta lint, la revisión de formato y las pruebas con cobertura en Node 22 y 24 en cada push y pull request.

## Estructura del proyecto

```text
index.html            la página
styles/               tokens.css (color, tipografía, espaciado), base.css, app.css
src/
  main.js             conecta la página: peticiones, renderizado y eventos
  config.js           intervalo de actualización, tiempo límite, URL de Cloudflare
  services.js         el registro de juegos y servicios web
  core/               el modelo de estado, el análisis de Statuspage, las comprobaciones, el mapa
  ui/                 las vistas: Cloudflare, servicios, mapa, buscador, pestañas, tema
  i18n/               los diccionarios en inglés y español
  lib/                utilidades: HTML seguro, HTTP con tiempo límite, preferencias, actualización
  data/               datos del mapa generados
scripts/              el servidor de desarrollo y el generador de datos del mapa
test/                 pruebas de node:test y un resumen de Cloudflare grabado
```

## Publicar

NetWatch es una carpeta de archivos estáticos, así que sirve cualquier hosting estático. No hay nada que compilar.

Para GitHub Pages, sube el repositorio y elige **Settings → Pages → Deploy from a branch → `main` / `(root)`**. El archivo vacío `.nojekyll` le indica a Pages que sirva los archivos tal como están, sin Jekyll.

No hace falta un proxy ni un Worker. Las API de Statuspage envían `Access-Control-Allow-Origin: *`, así que el navegador las llama directamente.

Cuando Cloudflare abra centros de datos nuevos, ejecuta `npm run build:map`. Descarga las formas de tierra de Natural Earth, la lista de OurAirports y el resumen de Cloudflare, y reescribe los archivos de `src/data/`. Los centros de datos que no puede ubicar siguen en la lista, y el mapa indica cuántos dejó fuera.

## Privacidad

La página no usa cookies ni analítica. El navegador de quien la visita llama directamente a las API de estado y a los sitios sondeados, y carga dos fuentes desde Google Fonts. Se guardan tres preferencias en `localStorage`: el tema, el idioma y si los atajos de una tecla están activos.

## Contribuir

Los issues y pull requests son bienvenidos. [CONTRIBUTING.md](CONTRIBUTING.md) explica la instalación y las comprobaciones, y los [formularios de issues](https://github.com/Xasve/netwatch/issues/new/choose) cubren errores y pedidos de servicios. Quienes participan siguen el [código de conducta](CODE_OF_CONDUCT.md). Los problemas de seguridad se reportan en privado, como explica [SECURITY.md](SECURITY.md). Puedes escribir en español o en inglés.

## Licencia y créditos

NetWatch se publica bajo la [licencia MIT](LICENSE).

- Los datos de estado vienen de la página de estado pública de cada proveedor. NetWatch no está afiliado a Cloudflare ni a ningún servicio que muestra, y sus nombres pertenecen a sus dueños.
- Formas de tierra de [Natural Earth](https://www.naturalearthdata.com/) y coordenadas de centros de datos de [OurAirports](https://ourairports.com/data/), ambas de dominio público.
- Tipografías [Host Grotesk](https://fonts.google.com/specimen/Host+Grotesk) y [Atkinson Hyperlegible Mono](https://fonts.google.com/specimen/Atkinson+Hyperlegible+Mono), bajo la SIL Open Font License.
- Diseñado con [Hallmark](https://github.com/nutlope/hallmark).

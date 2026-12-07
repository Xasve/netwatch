/** Supported UI languages. English is the default and the fallback. */
export const LANGUAGES = Object.freeze(['en', 'es']);

// Both dictionaries must have exactly the same keys and the same `{placeholders}`;
// test/i18n.test.js checks it. Copy is sentence case, with no em or en dashes.

/** @type {Record<string, string>} */
const en = {
  'level.operational': 'Operational',
  'level.degraded': 'Degraded',
  'level.outage': 'Outage',
  'level.maintenance': 'Maintenance',
  'level.reachable': 'Reachable',
  'level.unknown': 'Unknown',
  'tally.unverified': 'Not verified',

  'category.AI': 'AI',
  'category.Cloud': 'Cloud',
  'category.Communication': 'Communication',
  'category.Entertainment': 'Entertainment',
  'category.Gaming': 'Gaming',
  'category.Google': 'Google',
  'category.Meta': 'Meta',
  'category.Microsoft': 'Microsoft',

  'header.refresh': 'Refresh',
  'header.refreshing': 'Refreshing…',
  'header.lastUpdated': 'Updated {time}',
  'header.switchLanguage': 'Español',
  'header.theme': 'Dark mode',

  'tabs.label': 'Status sources',
  'tabs.cloudflare': 'Cloudflare',
  'tabs.games': 'Games',
  'tabs.web': 'Web services',
  'panel.cloudflare': 'Cloudflare status',
  'panel.games': 'Game status',
  'panel.web': 'Web service status',

  'filters.label': 'Filter components by status',
  'filters.all': 'All',
  'search.label': 'Search components',

  'state.loading': 'Loading…',
  'action.retry': 'Try again now',
  'cloudflare.error': 'Could not load Cloudflare status. NetWatch retries every 2 minutes.',
  'components.error': 'Component list unavailable. It returns when Cloudflare status loads.',
  'components.empty': 'No components match this filter and search.',
  'components.showAll': 'Show all components',
  'services.empty': 'No services configured.',

  'overview.monitoring': 'Monitoring {n} components',
  'overview.monitoringOne': 'Monitoring 1 component',
  'overview.incidents': 'Active incidents ({n})',
  'overview.noIncidents': 'No active incidents.',
  'overview.maintenance': 'Scheduled maintenance ({n})',
  'overview.noMaintenance': 'No scheduled maintenance.',
  'overview.moreMaintenance': '{n} more on the official status page',
  'time.updated': 'Updated {time}',
  'group.count': '{n} components',
  'group.countOne': '1 component',
  'group.outage': '{n} outages',
  'group.outageOne': '1 outage',
  'group.degraded': '{n} degraded',
  'group.degradedOne': '1 degraded',
  'group.maintenance': '{n} in maintenance',
  'group.maintenanceOne': '1 in maintenance',
  'group.unverified': '{n} not verified',
  'group.unverifiedOne': '1 not verified',
  'incidents.loading': 'Loading incidents…',
  'incidents.error': 'Could not load incidents.',
  'map.title': 'Map of {n} Cloudflare data centers',
  'map.titleOne': 'Map of 1 Cloudflare data center',
  'map.unplaced': '{n} locations not shown on the map',
  'map.unplacedOne': '1 location not shown on the map',
  'map.error': 'Map unavailable. It returns when Cloudflare status loads.',

  'palette.open': 'Jump to',
  'palette.label': 'Jump to a service or component',
  'palette.placeholder': 'Type a service, region or city',
  'palette.noMatches': 'No matches',
  'palette.cloudflareLoading': 'Cloudflare components are still loading.',
  'palette.cloudflareFailed': 'Cloudflare components could not be loaded.',
  'palette.help':
    'Arrow keys choose, Enter jumps and Esc closes. Outside a text field, / searches and 1, 2 or 3 switch tabs.',
  'palette.helpOff': 'Arrow keys choose, Enter jumps and Esc closes. Single-key shortcuts are off.',
  'palette.singleKeysOff': 'Turn off single-key shortcuts',
  'palette.singleKeysOn': 'Turn on single-key shortcuts',

  'link.statusPage': 'Official status page',
  'link.officialSite': 'Official site',

  'detail.statuspageFailed': 'Status API gave no usable answer.',
  'detail.statuspageUnreachable': 'Could not reach the status API.',
  'detail.probeReachable': 'No status API is checked. The site responds.',
  'detail.probeUnreachable': 'Could not reach the site from this browser.',

  'footer.refresh': 'Refreshes automatically every 2 minutes.',
  'footer.reachability': 'Services without a public status API are only checked for reachability.',
  'footer.source': 'Source code on GitHub',
  'footer.mapData': 'Map data:',
};

/** @type {Record<string, string>} */
const es = {
  'level.operational': 'Operativo',
  'level.degraded': 'Degradado',
  'level.outage': 'Caída',
  'level.maintenance': 'Mantenimiento',
  'level.reachable': 'Responde',
  'level.unknown': 'Desconocido',
  'tally.unverified': 'Sin verificar',

  'category.AI': 'IA',
  'category.Cloud': 'Nube',
  'category.Communication': 'Comunicación',
  'category.Entertainment': 'Entretenimiento',
  'category.Gaming': 'Juegos',
  'category.Google': 'Google',
  'category.Meta': 'Meta',
  'category.Microsoft': 'Microsoft',

  'header.refresh': 'Actualizar',
  'header.refreshing': 'Actualizando…',
  'header.lastUpdated': 'Actualizado {time}',
  'header.switchLanguage': 'English',
  'header.theme': 'Modo oscuro',

  'tabs.label': 'Fuentes de estado',
  'tabs.cloudflare': 'Cloudflare',
  'tabs.games': 'Juegos',
  'tabs.web': 'Servicios web',
  'panel.cloudflare': 'Estado de Cloudflare',
  'panel.games': 'Estado de los juegos',
  'panel.web': 'Estado de los servicios web',

  'filters.label': 'Filtrar componentes por estado',
  'filters.all': 'Todos',
  'search.label': 'Buscar componentes',

  'state.loading': 'Cargando…',
  'action.retry': 'Reintentar ahora',
  'cloudflare.error':
    'No se pudo cargar el estado de Cloudflare. NetWatch lo reintenta cada 2 minutos.',
  'components.error':
    'La lista de componentes no está disponible. Volverá cuando cargue el estado de Cloudflare.',
  'components.empty': 'Ningún componente coincide con este filtro y esta búsqueda.',
  'components.showAll': 'Mostrar todos los componentes',
  'services.empty': 'No hay servicios configurados.',

  'overview.monitoring': 'Monitoreando {n} componentes',
  'overview.monitoringOne': 'Monitoreando 1 componente',
  'overview.incidents': 'Incidentes activos ({n})',
  'overview.noIncidents': 'No hay incidentes activos.',
  'overview.maintenance': 'Mantenimiento programado ({n})',
  'overview.noMaintenance': 'No hay mantenimiento programado.',
  'overview.moreMaintenance': '{n} más en la página de estado oficial',
  'time.updated': 'Actualizado {time}',
  'group.count': '{n} componentes',
  'group.countOne': '1 componente',
  'group.outage': '{n} caídas',
  'group.outageOne': '1 caída',
  'group.degraded': '{n} degradados',
  'group.degradedOne': '1 degradado',
  'group.maintenance': '{n} en mantenimiento',
  'group.maintenanceOne': '1 en mantenimiento',
  'group.unverified': '{n} sin verificar',
  'group.unverifiedOne': '1 sin verificar',
  'incidents.loading': 'Cargando incidentes…',
  'incidents.error': 'No se pudieron cargar los incidentes.',
  'map.title': 'Mapa de {n} centros de datos de Cloudflare',
  'map.titleOne': 'Mapa de 1 centro de datos de Cloudflare',
  'map.unplaced': '{n} ubicaciones no aparecen en el mapa',
  'map.unplacedOne': '1 ubicación no se muestra en el mapa',
  'map.error': 'El mapa no está disponible. Volverá cuando cargue el estado de Cloudflare.',

  'palette.open': 'Ir a',
  'palette.label': 'Ir a un servicio o componente',
  'palette.placeholder': 'Escribe un servicio, una región o una ciudad',
  'palette.noMatches': 'Sin resultados',
  'palette.cloudflareLoading': 'Los componentes de Cloudflare todavía se están cargando.',
  'palette.cloudflareFailed': 'No se pudieron cargar los componentes de Cloudflare.',
  'palette.help':
    'Las flechas eligen, Enter abre y Esc cierra. Fuera de un campo de texto, / busca y 1, 2 o 3 cambian de pestaña.',
  'palette.helpOff':
    'Las flechas eligen, Enter abre y Esc cierra. Los atajos de una sola tecla están desactivados.',
  'palette.singleKeysOff': 'Desactivar los atajos de una sola tecla',
  'palette.singleKeysOn': 'Activar los atajos de una sola tecla',

  'link.statusPage': 'Página de estado oficial',
  'link.officialSite': 'Sitio oficial',

  'detail.statuspageFailed': 'La API de estado no dio una respuesta útil.',
  'detail.statuspageUnreachable': 'No se pudo contactar la API de estado.',
  'detail.probeReachable': 'No se consulta ninguna API de estado. El sitio responde.',
  'detail.probeUnreachable': 'No se pudo contactar el sitio desde este navegador.',

  'footer.refresh': 'Se actualiza automáticamente cada 2 minutos.',
  'footer.reachability':
    'De los servicios sin API de estado pública solo se comprueba que respondan.',
  'footer.source': 'Código fuente en GitHub',
  'footer.mapData': 'Datos del mapa:',
};

/** @type {Readonly<{en: Record<string, string>, es: Record<string, string>}>} */
export const MESSAGES = Object.freeze({ en: Object.freeze(en), es: Object.freeze(es) });

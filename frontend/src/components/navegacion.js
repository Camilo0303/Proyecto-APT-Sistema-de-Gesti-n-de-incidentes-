const profesor = [
  ['Mi panel', '/profesor', '⌂'],
  ['Escanear QR', '/escanear', '▦'], ['Mis reportes', '/historial', '☷'],
  ['Emergencia', '/panico', '!'],
];
const administrador = [
  ['Mi panel', '/administrador', '⌂'],
  ['Dashboard', '/administrador?seccion=dashboard', '▥'],
  ['Usuarios registrados', '/administrador?seccion=usuarios', '◎'],
  ['Técnicos en turno', '/administrador?seccion=turnos', '◷'],
  ['Correos autorizados', '/administrador?seccion=correos', '@'],
  ['Historial de incidencias', '/administrador?seccion=historial', '☷'],
  ['Historial de Enfermería', '/administrador?seccion=enfermeria', '+'],
  ['Salas y códigos QR', '/administrador?seccion=salas', '▦'],
];
const enfermeria = [
  ['Mi panel', '/enfermeria', '⌂'],
  ['Pendientes', '/enfermeria?seccion=pendientes', '!'],
  ['En atención', '/enfermeria?seccion=atencion', '+'],
  ['Atendidas recientes', '/enfermeria?seccion=historial', '☷'],
];
const tecnico = [
  ['Mi panel', '/cetecom', '⌂'],
  ['Incidencias activas', '/cetecom?seccion=activas', '☷'],
  ['Pendientes', '/cetecom?seccion=pendientes', '!'],
  ['En atención', '/cetecom?seccion=atencion', '+'],
  ['Historial de incidencias', '/cetecom?seccion=historial', '≡'],
  ['Filtrar incidencias', '/cetecom?seccion=buscar', '⌕'],
  ['Resumen de reportes', '/cetecom?seccion=resumen', '▥'],
];
export function navegacionRol(rol) {
  const grupos = { Profesor: profesor, Administrador: administrador,
    Técnico: tecnico, Enfermería: enfermeria };
  return (grupos[rol] || []).map(([nombre, destino, icono]) => ({ nombre, destino, icono }));
}
export function destinoActivo(destino, pathname, search) {
  const [ruta, consulta = ''] = destino.split('?');
  if (ruta !== pathname) return false;
  return (new URLSearchParams(consulta).get('seccion') || 'inicio') ===
    (new URLSearchParams(search).get('seccion') || 'inicio');
}

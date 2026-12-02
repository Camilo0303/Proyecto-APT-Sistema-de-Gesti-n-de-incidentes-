import { useEffect, useRef, useState } from 'react';
import { api } from '../data/api';
import './HistorialAdministracion.css';
import './HistorialEnfermeria.css';

const vacios = { buscar: '', desde: '', hasta: '', sala: '', tipo: '', estado: '' };
export default function HistorialEnfermeria() {
  const [form, setForm] = useState(vacios);
  const [filtros, setFiltros] = useState(vacios);
  const [pagina, setPagina] = useState(1);
  const [recarga, setRecarga] = useState(0);
  const [catalogos, setCatalogos] = useState(null);
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState('');
  const [errorCatalogos, setErrorCatalogos] = useState('');
  const [id, setId] = useState(null);
  const [detalle, setDetalle] = useState(null);
  const [errorDetalle, setErrorDetalle] = useState('');
  const modal = useRef(null);
  useEffect(() => {
    if (id !== null && !modal.current?.open) modal.current?.showModal();
  }, [id]);
  useEffect(() => {
    let vigente = true;
    setErrorCatalogos('');
    api('/admin/enfermeria/catalogos').then(r => { if (vigente) setCatalogos(r); })
      .catch(e => { if (vigente) setErrorCatalogos(e.message); });
    return () => { vigente = false; };
  }, [recarga]);
  useEffect(() => {
    let vigente = true;
    setDatos(null); setError(''); setId(null);
    api(`/admin/enfermeria?${new URLSearchParams({ ...filtros, pagina })}`)
      .then(r => { if (vigente) setDatos(r); })
      .catch(e => { if (vigente) setError(e.message); });
    return () => { vigente = false; };
  }, [filtros, pagina, recarga]);
  useEffect(() => {
    if (id === null) return;
    let vigente = true;
    setDetalle(null); setErrorDetalle('');
    api(`/admin/enfermeria/${id}/historial`).then(r => { if (vigente) setDetalle(r); })
      .catch(e => { if (vigente) setErrorDetalle(e.message); });
    return () => { vigente = false; };
  }, [id]);
  const campo = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));
  return <section className="ad-historial">
    <div className="ad-historial-cabecera"><div><h2>Historial de Enfermería</h2>
      <p>Alertas pendientes, en atención y finalizadas, con sus movimientos registrados.</p></div>
      <button type="button" onClick={() => setRecarga(n => n + 1)}>Actualizar historial</button></div>
    <form className="he-filtros" onSubmit={e => { e.preventDefault(); setPagina(1); setFiltros({ ...form }); }}>
      <label>Buscar<input name="buscar" value={form.buscar} onChange={campo} maxLength={200} placeholder="N.º de alerta, profesor, responsable o descripción" /></label>
      <label>Desde<input type="date" name="desde" value={form.desde} onChange={campo} max={form.hasta || undefined} /></label>
      <label>Hasta<input type="date" name="hasta" value={form.hasta} onChange={campo} min={form.desde || undefined} /></label>
      <label>Sala<select name="sala" value={form.sala} onChange={campo}><option value="">Todas las salas</option>{catalogos?.salas.map(s => <option key={s.id_sala} value={s.id_sala}>{s.codigo_sala} · {s.nombre}</option>)}</select></label>
      <label>Tipo de emergencia<select name="tipo" value={form.tipo} onChange={campo}><option value="">Todos los tipos</option>{catalogos?.tipos.map(t => <option key={t.id_tipo_emergencia} value={t.id_tipo_emergencia}>{t.nombre}</option>)}</select></label>
      <label>Estado<select name="estado" value={form.estado} onChange={campo}><option value="">Todos los estados</option>{catalogos?.estados.map(s => <option key={s.nombre}>{s.nombre}</option>)}</select></label>
      <div className="ad-historial-controles"><button type="submit">Aplicar filtros</button><button type="button" onClick={() => { setForm(vacios); setFiltros(vacios); setPagina(1); }}>Limpiar filtros</button></div>
      <p>El rango corresponde a la fecha de creación de la alerta e incluye ambos días.</p>
    </form>
    {errorCatalogos && <p className="ad-error" role="alert">No se cargaron los filtros: {errorCatalogos}</p>}
    {error ? <p className="ad-error" role="alert">{error}</p> : !datos ? <p role="status">Cargando historial…</p> : <>
      <p role="status">{datos.total} alertas · Página {datos.pagina} de {datos.paginas}</p>
      {!datos.alertas.length ? <p>No hay alertas para los filtros seleccionados.</p> : <div className="ad-historial-tabla"><table>
        <thead><tr><th>Alerta / fecha</th><th>Sala</th><th>Emergencia</th><th>Profesor</th><th>Estado</th><th>Atendida por</th><th>Seguimiento</th></tr></thead>
        <tbody>{datos.alertas.map(a => <tr key={a.id_alerta}>
          <td><strong>AL-{String(a.id_alerta).padStart(4, '0')}</strong><br />{a.fecha}</td><td>{a.codigo_sala}<br />{a.sala}</td>
          <td>{a.tipo}<p>{a.descripcion || 'Sin descripción inicial'}</p></td><td>{a.profesor}</td><td>{a.estado}</td><td>{a.responsable || 'Sin responsable'}</td>
          <td><button type="button" onClick={() => { setDetalle(null); setErrorDetalle(''); setId(a.id_alerta); }}>Ver trazabilidad</button></td>
        </tr>)}</tbody>
      </table></div>}
      <div className="ad-historial-controles"><button type="button" disabled={pagina <= 1} onClick={() => setPagina(p => p - 1)}>Anterior</button><button type="button" disabled={pagina >= datos.paginas} onClick={() => setPagina(p => p + 1)}>Siguiente</button></div>
    </>}
    {id !== null && <dialog ref={modal} className="he-seguimiento" aria-labelledby="he-seguimiento-titulo" onCancel={() => setId(null)} onClose={() => setId(null)}>
      <div className="ad-historial-cabecera"><h3 id="he-seguimiento-titulo">Trazabilidad de alerta #{id}</h3><button type="button" onClick={() => setId(null)} autoFocus>Cerrar seguimiento</button></div>
      {errorDetalle ? <p role="alert">{errorDetalle}</p> : !detalle ? <p>Cargando movimientos…</p> : <>
        <p><strong>Descripción inicial:</strong> {detalle.alerta.descripcion || 'Sin descripción'}</p>
        {!detalle.historial.length ? <p>No hay movimientos registrados para esta alerta.</p> : <ol className="ad-historial-movimientos">{detalle.historial.map(h => <li key={h.id_historial_alerta}>
          <strong>{h.estado_anterior || 'Inicio'} → {h.estado_nuevo || 'Sin estado'}</strong>
          <p>{h.fecha} · {h.realizado_por || 'Sin usuario registrado'}</p><p>{h.comentario || 'Sin observación registrada'}</p>
        </li>)}</ol>}
      </>}
    </dialog>}
  </section>;
}

import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../data/api';

export default function SalaManualEmergencia() {
  const navigate = useNavigate();
  const [abierto, setAbierto] = useState(false);
  const [salas, setSalas] = useState(null);
  const [seleccion, setSeleccion] = useState('');
  const [error, setError] = useState('');
  const [intento, setIntento] = useState(0);
  useEffect(() => {
    if (!abierto) return;
    let vigente = true;
    api('/emergencias/catalogos').then(r => {
      if (!Array.isArray(r.salas)) throw new Error('No se pudo cargar la lista de salas.');
      if (vigente) setSalas(r.salas);
    }).catch(e => { if (vigente) setError(e.message); });
    return () => { vigente = false; };
  }, [abierto, intento]);
  function continuar(e) {
    e.preventDefault();
    const sala = salas?.find(s => String(s.id_sala) === seleccion);
    if (!sala?.codigo_qr) { setError('Selecciona una sala válida.'); return; }
    navigate(`/panico?qr=${encodeURIComponent(sala.codigo_qr)}`);
  }
  return <details className="panico-manual" onToggle={e => setAbierto(e.currentTarget.open)}>
    <summary>No puedo escanear: seleccionar sala manualmente</summary>
    <p>Si no abre la cámara o no se reconoce el QR, elige la sala donde ocurre la emergencia.</p>
    {error && <p role="alert" className="em-error">{error}</p>}
    {!salas ? error ? <button type="button" onClick={() => { setError(''); setIntento(n => n + 1); }}>Reintentar carga de salas</button> : <p role="status">Cargando salas…</p>
      : !salas.length ? <p>No hay salas activas disponibles.</p> : <form onSubmit={continuar}>
        <label htmlFor="emergencia-sala-manual">Sala de la emergencia</label>
        <select id="emergencia-sala-manual" required value={seleccion} onChange={e => { setSeleccion(e.target.value); setError(''); }}>
          <option value="">Selecciona una sala</option>
          {salas.map(s => <option key={s.id_sala} value={s.id_sala}>{s.nombre}</option>)}
        </select>
        <button type="submit" disabled={!seleccion}>Continuar con esta sala</button>
      </form>}
    <p>Seleccionar la sala no envía una alerta.</p>
  </details>;
}

const express = require('express');

function crearHistorialEnfermeria(pool) {
  const router = express.Router();
  router.use((_req,res,next) => {res.set('Cache-Control','no-store');next();});
  const origen = `FROM alertas a JOIN salas s ON s.id_sala=a.id_sala
    JOIN tipos_emergencia t ON t.id_tipo_emergencia=a.id_tipo_emergencia
    JOIN estados_alerta e ON e.id_estado_alerta=a.id_estado_alerta
    JOIN usuarios u ON u.id_usuario=a.id_usuario
    LEFT JOIN usuarios r ON r.id_usuario=a.atendida_por`;
  router.get('/catalogos', async (_req,res,next) => {
    try {
      const [salas]=await pool.execute('SELECT id_sala,codigo_sala,nombre FROM salas ORDER BY codigo_sala');
      const [tipos]=await pool.execute('SELECT id_tipo_emergencia,nombre FROM tipos_emergencia ORDER BY nombre');
      const [estados]=await pool.execute('SELECT nombre FROM estados_alerta ORDER BY id_estado_alerta');
      res.json({salas,tipos,estados});
    } catch(error) { next(error); }
  });
  router.get('/', async (req,res,next) => {
    try {
      const q=req.query, condiciones=[], valores=[];
      const texto = key => {
        const v=q[key] ?? '';
        if(typeof v!=='string'||v.length>200) throw Object.assign(new Error('Filtro inválido.'),{status:400});
        return v.trim();
      };
      const fechas=['desde','hasta'].map(key => {
        const v=texto(key);
        if(v && (!/^\d{4}-\d{2}-\d{2}$/.test(v)||Number.isNaN(Date.parse(v))||new Date(v).toISOString().slice(0,10)!==v)) throw Object.assign(new Error('Fecha inválida.'),{status:400});
        return v;
      });
      if(fechas[0]&&fechas[1]&&fechas[0]>fechas[1]) throw Object.assign(new Error('Revisa el rango de fechas.'),{status:400});
      if(fechas[0]) {condiciones.push('a.fecha_alerta>=?');valores.push(fechas[0]+' 00:00:00');}
      if(fechas[1]) {condiciones.push('a.fecha_alerta<=?');valores.push(fechas[1]+' 23:59:59.999999');}
      for(const [key,col] of [['sala','a.id_sala'],['tipo','a.id_tipo_emergencia']]) {
        const v=texto(key);
        if(v) {
          if(!/^[1-9]\d{0,9}$/.test(v)) throw Object.assign(new Error('Filtro inválido.'),{status:400});
          condiciones.push(`${col}=?`);valores.push(Number(v));
        }
      }
      const estado=texto('estado'), buscar=texto('buscar');
      if(estado) {condiciones.push('e.nombre=?');valores.push(estado);}
      if(buscar) {
        condiciones.push(`(CAST(a.id_alerta AS CHAR)=? OR LOCATE(?,CONCAT_WS(' ',a.descripcion,s.codigo_sala,s.nombre,u.nombre,u.apellido,r.nombre,r.apellido))>0)`);
        valores.push(buscar,buscar);
      }
      const pagina=Number(texto('pagina')||1);
      if(!Number.isSafeInteger(pagina)||pagina<1||pagina>1000000) throw Object.assign(new Error('Página inválida.'),{status:400});
      const donde=condiciones.length?' WHERE '+condiciones.join(' AND '):'';
      const [[{total}]]=await pool.execute(`SELECT COUNT(*) AS total ${origen}${donde}`,valores);
      const [alertas]=await pool.execute(`SELECT a.id_alerta,a.descripcion,s.codigo_sala,s.nombre AS sala,t.nombre AS tipo,e.nombre AS estado,
        CONCAT_WS(' ',u.nombre,u.apellido) AS profesor,CONCAT_WS(' ',r.nombre,r.apellido) AS responsable,
        DATE_FORMAT(a.fecha_alerta,'%d/%m/%Y %H:%i:%s') AS fecha
        ${origen}${donde} ORDER BY a.fecha_alerta DESC,a.id_alerta DESC LIMIT 20 OFFSET ${(pagina-1)*20}`,valores);
      res.json({alertas,total:Number(total),pagina,paginas:Math.max(1,Math.ceil(total/20))});
    } catch(error) {next(error);}
  });
  router.get('/:id/historial', async (req,res,next) => {
    try {
      const id=Number(req.params.id);
      if(!Number.isSafeInteger(id)||id<1) return res.status(400).json({mensaje:'Alerta inválida.'});
      const [alertas]=await pool.execute(`SELECT a.id_alerta,a.descripcion,e.nombre AS estado ${origen} WHERE a.id_alerta=?`,[id]);
      if(!alertas.length) return res.status(404).json({mensaje:'La alerta no existe.'});
      const [historial]=await pool.execute(`SELECT h.id_historial_alerta,h.comentario,
        DATE_FORMAT(h.fecha_cambio,'%d/%m/%Y %H:%i:%s') AS fecha,
        anterior.nombre AS estado_anterior,nuevo.nombre AS estado_nuevo,
        CONCAT_WS(' ',u.nombre,u.apellido) AS realizado_por
        FROM historial_alertas h LEFT JOIN estados_alerta anterior ON anterior.id_estado_alerta=h.id_estado_anterior
        LEFT JOIN estados_alerta nuevo ON nuevo.id_estado_alerta=h.id_estado_nuevo
        LEFT JOIN usuarios u ON u.id_usuario=h.id_usuario
        WHERE h.id_alerta=? ORDER BY h.fecha_cambio,h.id_historial_alerta`,[id]);
      res.json({alerta:alertas[0],historial});
    } catch(error) {next(error);}
  });
  return router;
}
module.exports={crearHistorialEnfermeria};

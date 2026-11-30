const {test}=require('node:test');
const assert=require('node:assert/strict');
const {crearHistorialEnfermeria}=require('./historial-enfermeria.cjs');
async function invocar(pool,ruta,query={},params={}) {
  const router=crearHistorialEnfermeria(pool);
  let resultado,fallo,status=200;
  const res={json:r=>{resultado=r;},status:n=>{status=n;return res;}};
  await router.stack.find(l=>l.route?.path===ruta).route.stack[0].handle({query,params},res,e=>{fallo=e;});
  return {resultado,fallo,status};
}
test('Historial enfermería valida fechas y paginación antes de consultar',async()=>{
  const pool={execute:()=>assert.fail('No debe consultar con filtros inválidos')};
  for(const q of [{desde:'2026-02-30'},{desde:'2026-11-30',hasta:'2026-11-01'},{pagina:'-1'},{sala:'1 OR 1=1'},{buscar:['a','b']}]) {
    assert.equal((await invocar(pool,'/',q)).fallo.status,400);
  }
});
test('Historial enfermería aplica filtros parametrizados y pagina el listado',async()=>{
  const consultas=[];
  const pool={execute:async(sql,args)=>{consultas.push({sql,args});return sql.includes('COUNT(*)')?[[{total:21}]]:[[{id_alerta:22}]];}};
  const r=await invocar(pool,'/',{desde:'2026-11-01',hasta:'2026-11-30',sala:'9',tipo:'2',estado:'Atendida',buscar:"' OR 1=1 --",pagina:'2'});
  assert.ifError(r.fallo);assert.equal(r.resultado.paginas,2);assert.equal(r.resultado.total,21);
  assert.ok(consultas[1].sql.includes('LIMIT 20 OFFSET 20'));
  assert.ok(!consultas[1].sql.includes("' OR 1=1 --"));
  assert.deepEqual(consultas[0].args,consultas[1].args);
  assert.equal(consultas[0].args[1],'2026-11-30 23:59:59.999999');
});
test('Trazabilidad consulta todos los movimientos en orden y reconoce alertas inexistentes',async()=>{
  let sqlHistorial;
  const pool={execute:async(sql)=>{
    if(sql.includes('FROM historial_alertas')) {sqlHistorial=sql;return [[{id_historial_alerta:1,comentario:'Atención realizada'}]];}
    return [[{id_alerta:7}]];
  }};
  const r=await invocar(pool,'/:id/historial',{}, {id:'7'});
  assert.ifError(r.fallo);assert.equal(r.resultado.historial[0].comentario,'Atención realizada');
  assert.ok(sqlHistorial.includes('ORDER BY h.fecha_cambio,h.id_historial_alerta'));
  assert.equal((await invocar({execute:async()=>[[]]},'/:id/historial',{}, {id:'7'})).status,404);
});

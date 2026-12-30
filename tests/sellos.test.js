// Tests del cálculo de sellos. Correr con: node --test tests/
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('../assets/sellos.js');

const conAgregados = { azucar: true, grasa: true, sodio: true };
const claves = (r) => r.sellos.map((s) => s.clave).sort();

// Producto base de 400 kcal sin ningún exceso: 9 % de azúcares, 27 % de grasas, 9 % de saturadas, 0,5 mg/kcal de sodio.
const base = { energia: 400, azucaresAnadidos: 9, grasasTotales: 12, grasasSaturadas: 4, sodio: 200, agregados: conAgregados };

test('producto sin excesos no lleva sellos', () => {
  const r = S.calcular(base);
  assert.equal(r.alcance, 'aplica');
  assert.deepEqual(r.sellos, []);
});

test('azúcares: 10 % exacto de la energía dispara el sello, 9,9 % no', () => {
  assert.deepEqual(claves(S.calcular({ ...base, azucaresAnadidos: 10 })), ['azucares', 'calorias']);
  assert.deepEqual(claves(S.calcular({ ...base, azucaresAnadidos: 9.9 })), []);
});

test('grasas totales: 30 % dispara, 29,9 % no', () => {
  // 400 kcal * 30 % / 9 = 13,333 g
  assert.ok(claves(S.calcular({ ...base, grasasTotales: 400 * 0.30 / 9 })).includes('grasasTotales'));
  assert.ok(!claves(S.calcular({ ...base, grasasTotales: 400 * 0.299 / 9 })).includes('grasasTotales'));
});

test('grasas saturadas: 10 % dispara, 9,9 % no', () => {
  assert.ok(claves(S.calcular({ ...base, grasasSaturadas: 400 * 0.10 / 9 })).includes('grasasSaturadas'));
  assert.ok(!claves(S.calcular({ ...base, grasasSaturadas: 400 * 0.099 / 9 })).includes('grasasSaturadas'));
});

test('sodio: 1 mg por kcal dispara aunque esté por debajo de 300 mg', () => {
  const r = S.calcular({ ...base, energia: 200, azucaresAnadidos: 0, grasasTotales: 0, grasasSaturadas: 0, sodio: 200 });
  assert.deepEqual(claves(r), ['sodio']);
  const r2 = S.calcular({ ...base, energia: 200, azucaresAnadidos: 0, grasasTotales: 0, grasasSaturadas: 0, sodio: 199 });
  assert.deepEqual(claves(r2), []);
});

test('sodio: 300 mg cada 100 g dispara aunque esté por debajo de 1 mg por kcal', () => {
  assert.ok(claves(S.calcular({ ...base, energia: 500, sodio: 300 })).includes('sodio'));
  assert.ok(!claves(S.calcular({ ...base, energia: 500, sodio: 299 })).includes('sodio'));
});

test('bebida sin aporte energético: sodio desde 40 mg cada 100 ml', () => {
  const bebida = { energia: 0, azucaresAnadidos: 0, grasasTotales: 0, grasasSaturadas: 0, liquido: true, agregados: { sodio: true } };
  assert.deepEqual(claves(S.calcular({ ...bebida, sodio: 40 })), ['sodio']);
  assert.deepEqual(claves(S.calcular({ ...bebida, sodio: 39 })), []);
});

test('calorías: 275 kcal cada 100 g solo con otro sello de azúcares o grasas', () => {
  // 275 kcal y 7 g de azúcares añadidos = 10,2 % → sello de azúcares y de calorías.
  const conAzucar = { energia: 275, azucaresAnadidos: 7, grasasTotales: 0, grasasSaturadas: 0, sodio: 0, agregados: conAgregados };
  assert.deepEqual(claves(S.calcular(conAzucar)), ['azucares', 'calorias']);
  assert.deepEqual(claves(S.calcular({ ...conAzucar, energia: 274.9 })), ['azucares']);
  // Muchas calorías pero sin sello de azúcares ni grasas: no corresponde el de calorías.
  const soloKcal = { ...conAzucar, azucaresAnadidos: 0 };
  assert.deepEqual(claves(S.calcular(soloKcal)), []);
  // Un sello de sodio no habilita el de calorías.
  assert.deepEqual(claves(S.calcular({ ...soloKcal, sodio: 300 })), ['sodio']);
});

test('calorías en bebidas: 25 kcal cada 100 ml', () => {
  const gaseosa = { energia: 25, azucaresAnadidos: 6.25, grasasTotales: 0, grasasSaturadas: 0, sodio: 5, liquido: true, agregados: { azucar: true } };
  assert.deepEqual(claves(S.calcular(gaseosa)), ['azucares', 'calorias']);
  assert.deepEqual(claves(S.calcular({ ...gaseosa, energia: 24, azucaresAnadidos: 6 })), ['azucares']);
});

test('sin azúcares, grasas ni sodio agregados no lleva sellos', () => {
  const r = S.calcular({ ...base, azucaresAnadidos: 30, agregados: {} });
  assert.equal(r.alcance, 'sin_agregados');
  assert.deepEqual(r.sellos, []);
});

test('productos exentos no llevan sellos', () => {
  const r = S.calcular({ energia: 884, grasasTotales: 100, grasasSaturadas: 15, sodio: 0, agregados: conAgregados, exento: 'aceite' });
  assert.equal(r.alcance, 'exento');
  assert.deepEqual(r.sellos, []);
});

test('leyendas de edulcorantes y cafeína sin importar la cantidad', () => {
  const r = S.calcular({ ...base, edulcorantes: true, cafeina: true });
  assert.deepEqual(r.leyendas.map((l) => l.clave), ['edulcorantes', 'cafeina']);
  const sinAgregados = S.calcular({ ...base, agregados: {}, edulcorantes: true });
  assert.deepEqual(sinAgregados.leyendas.map((l) => l.clave), ['edulcorantes']);
});

test('falta el valor energético', () => {
  const r = S.calcular({ ...base, energia: undefined });
  assert.equal(r.alcance, 'faltan_datos');
});

test('primera etapa usa sus propios límites', () => {
  // 15 % de azúcares: sello en la segunda etapa, no en la primera (límite 20 %).
  const d = { ...base, azucaresAnadidos: 15 };
  assert.ok(claves(S.calcular(d)).includes('azucares'));
  assert.ok(!claves(S.calcular({ ...d, etapa: 'primera' })).includes('azucares'));
});

test('conversión de porción a 100 g', () => {
  const r = S.a100({ energia: 120, sodio: 90 }, 30);
  assert.equal(r.energia, 400);
  assert.equal(r.sodio, 300);
  assert.equal(S.a100({ energia: 1 }, 0), null);
});

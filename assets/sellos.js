// Cálculo de sellos de advertencia del etiquetado frontal (Ley 27.642).
// Módulo puro: no toca la página ni la red, así se usa igual en el navegador y en los tests.
(function (raiz, fabrica) {
  if (typeof module === 'object' && module.exports) module.exports = fabrica();
  else raiz.SELLOS = fabrica();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // Límites de la Tabla 1 del Decreto 151/2022, Anexo I, art. 6 (también en el CAA, art. 226,
  // por la Resolución Conjunta 7/2022). Rige la segunda etapa; la primera queda como referencia.
  const FUENTE = 'Decreto 151/2022, Anexo I, art. 6, Tabla 1';
  const LIMITES = {
    segunda: {
      nombre: 'Segunda etapa (vigente)',
      azucares: 10,              // % de la energía total que viene de azúcares añadidos
      grasasTotales: 30,         // % de la energía total que viene de grasas totales
      grasasSaturadas: 10,       // % de la energía total que viene de grasas saturadas
      sodioPorKcal: 1,           // mg de sodio por kcal
      sodioMax100: 300,          // mg cada 100 g/ml: desde acá corresponde el sello sin importar las kcal
      sodioBebidaSinEnergia: 40, // mg cada 100 ml, bebidas analcohólicas sin aporte energético
      kcalAlimento: 275,         // kcal cada 100 g
      kcalBebida: 25             // kcal cada 100 ml, bebidas analcohólicas
    },
    primera: {
      nombre: 'Primera etapa',
      azucares: 20, grasasTotales: 35, grasasSaturadas: 12,
      sodioPorKcal: 5, sodioMax100: 600, sodioBebidaSinEnergia: 40,
      kcalAlimento: 300, kcalBebida: 50
    }
  };

  // Factores de energía del Manual de Aplicación de ANMAT (Disposición 11362/2024, Anexo B).
  const KCAL_POR_G = { azucar: 4, grasa: 9 };

  // Productos que no llevan sellos en la cara principal (Resolución Conjunta 7/2022, CAA art. 226).
  const EXENTOS = {
    azucar: 'azúcar común',
    aceite: 'aceites vegetales',
    frutos_secos: 'frutos secos',
    sal: 'sal común de mesa'
  };

  // Margen para que 10 % exacto no quede en 9,999999 % por redondeo de coma flotante.
  const EPS = 1e-9;
  const alcanza = (valor, limite) => valor + EPS >= limite;

  const numero = (v) => (typeof v === 'number' && isFinite(v) && v >= 0 ? v : null);

  // Lleva los valores declarados por porción a 100 g o 100 ml.
  function a100(valores, porcion) {
    const p = numero(porcion);
    if (!p) return null;
    const r = {};
    for (const k of Object.keys(valores)) r[k] = numero(valores[k]) === null ? null : (valores[k] * 100) / p;
    return r;
  }

  /**
   * datos: {
   *   energia (kcal), azucaresAnadidos (g), grasasTotales (g), grasasSaturadas (g), sodio (mg),
   *     todos cada 100 g o 100 ml;
   *   liquido: true si es una bebida analcohólica (se mide cada 100 ml);
   *   agregados: { azucar, grasa, sodio } true si la receta los agrega;
   *   edulcorantes, cafeina: true si figuran entre los ingredientes;
   *   exento: una clave de EXENTOS, o vacío;
   *   etapa: 'segunda' (por defecto) o 'primera'
   * }
   */
  function calcular(datos) {
    const L = LIMITES[datos.etapa] || LIMITES.segunda;
    const liquido = !!datos.liquido;
    const unidad = liquido ? '100 ml' : '100 g';
    const kcal = numero(datos.energia);
    const az = numero(datos.azucaresAnadidos);
    const gt = numero(datos.grasasTotales);
    const gs = numero(datos.grasasSaturadas);
    const na = numero(datos.sodio);
    const agr = datos.agregados || {};

    const leyendas = [];
    // El texto y el formato exactos de cada leyenda están en el Anexo II (normativa gráfica) de la
    // Resolución Conjunta 7/2022; acá solo se indica cuál corresponde.
    if (datos.edulcorantes) leyendas.push({ clave: 'edulcorantes', texto: 'Leyenda precautoria de edulcorantes' });
    if (datos.cafeina) leyendas.push({ clave: 'cafeina', texto: 'Leyenda precautoria de cafeína' });

    const res = { etapa: L.nombre, unidad, sellos: [], detalle: [], leyendas, alcance: 'aplica', notas: [] };

    if (datos.exento && EXENTOS[datos.exento]) {
      res.alcance = 'exento';
      res.notas.push(`Este producto (${EXENTOS[datos.exento]}) está exceptuado de llevar sellos en la cara principal.`);
      return res;
    }
    if (!agr.azucar && !agr.grasa && !agr.sodio) {
      res.alcance = 'sin_agregados';
      res.notas.push('Los sellos corresponden solo a productos con azúcares, grasas o sodio agregados. Sin agregados no lleva sellos.');
      return res;
    }
    if (kcal === null) {
      res.alcance = 'faltan_datos';
      res.notas.push('Cargá el valor energético para poder calcular.');
      return res;
    }

    const sinEnergia = kcal === 0;
    const pct = (g, factor) => (g === null || sinEnergia ? null : (g * factor * 100) / kcal);

    function evaluar(clave, sello, valor, limite, texto) {
      const excede = valor !== null && alcanza(valor, limite);
      res.detalle.push({ clave, sello, valor, limite, texto, excede });
      if (excede) res.sellos.push({ clave, sello });
    }

    evaluar('azucares', 'EXCESO EN AZÚCARES', pct(az, KCAL_POR_G.azucar), L.azucares,
      '% de la energía que viene de azúcares añadidos');
    evaluar('grasasTotales', 'EXCESO EN GRASAS TOTALES', pct(gt, KCAL_POR_G.grasa), L.grasasTotales,
      '% de la energía que viene de grasas totales');
    evaluar('grasasSaturadas', 'EXCESO EN GRASAS SATURADAS', pct(gs, KCAL_POR_G.grasa), L.grasasSaturadas,
      '% de la energía que viene de grasas saturadas');

    // Sodio: alcanza con superar uno de los dos criterios. Las bebidas sin energía usan su propio límite.
    let sodioExcede = false, sodioTexto;
    if (na === null) {
      sodioTexto = 'sin dato de sodio';
    } else if (liquido && sinEnergia) {
      sodioExcede = alcanza(na, L.sodioBebidaSinEnergia);
      sodioTexto = `${na} mg cada 100 ml (límite para bebidas sin aporte energético: ${L.sodioBebidaSinEnergia} mg)`;
    } else {
      const porKcal = sinEnergia ? null : na / kcal;
      sodioExcede = alcanza(na, L.sodioMax100) || (porKcal !== null && alcanza(porKcal, L.sodioPorKcal));
      sodioTexto = `${porKcal === null ? '—' : porKcal.toFixed(2).replace('.', ',')} mg por kcal (límite ${L.sodioPorKcal}) y ${na} mg cada ${unidad} (límite ${L.sodioMax100})`;
    }
    res.detalle.push({ clave: 'sodio', sello: 'EXCESO EN SODIO', valor: na, limite: null, texto: sodioTexto, excede: sodioExcede });
    if (sodioExcede) res.sellos.push({ clave: 'sodio', sello: 'EXCESO EN SODIO' });

    // Calorías: solo si además corresponde un sello de azúcares, grasas totales o grasas saturadas.
    const limKcal = liquido ? L.kcalBebida : L.kcalAlimento;
    const otroSello = res.sellos.some((s) => s.clave === 'azucares' || s.clave === 'grasasTotales' || s.clave === 'grasasSaturadas');
    const kcalAlcanza = alcanza(kcal, limKcal);
    const kcalExcede = kcalAlcanza && otroSello;
    res.detalle.push({ clave: 'calorias', sello: 'EXCESO EN CALORÍAS', valor: kcal, limite: limKcal,
      texto: `kcal cada ${unidad}` + (kcalAlcanza && !otroSello ? ' (supera el límite, pero sin sello de azúcares o grasas no corresponde)' : ''),
      excede: kcalExcede });
    if (kcalExcede) res.sellos.push({ clave: 'calorias', sello: 'EXCESO EN CALORÍAS' });

    if (sinEnergia) res.notas.push('Sin aporte energético no se calculan los porcentajes de azúcares y grasas.');
    return res;
  }

  return { LIMITES, FUENTE, KCAL_POR_G, EXENTOS, a100, calcular };
});

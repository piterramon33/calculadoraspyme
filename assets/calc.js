// Utilidades compartidas por las calculadoras.
const CP = (() => {
  // Acepta "1.234,56", "1234.56", "1234,5" y "$ 1.234".
  function num(v) {
    if (typeof v === 'number') return v;
    let s = String(v || '').trim().replace(/[^\d.,\-]/g, '');
    if (!s) return NaN;
    const coma = s.lastIndexOf(','), punto = s.lastIndexOf('.');
    if (coma > -1 && punto > -1) {
      s = coma > punto ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
    } else if (coma > -1) {
      s = s.replace(',', '.');
    } else if (punto > -1 && /^\-?\d{1,3}(\.\d{3})+$/.test(s)) {
      s = s.replace(/\./g, '');
    }
    return parseFloat(s);
  }
  const fmtPesos = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 2, minimumFractionDigits: 2 });
  const fmtNum = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 });
  const pesos = (n) => isFinite(n) ? fmtPesos.format(n) : '—';
  const nro = (n) => isFinite(n) ? fmtNum.format(n) : '—';
  const pct = (n) => isFinite(n) ? fmtNum.format(n) + ' %' : '—';
  const $ = (id) => document.getElementById(id);
  const val = (id) => num($(id).value);
  const radio = (name) => (document.querySelector(`input[name="${name}"]:checked`) || {}).value;

  // Guarda los valores en la URL para compartir el cálculo.
  function enlazar(form, calcular) {
    const params = new URLSearchParams(location.search);
    for (const el of form.elements) {
      if (!el.name || !params.has(el.name)) continue;
      if (el.type === 'radio') el.checked = el.value === params.get(el.name);
      else if (el.type === 'checkbox') el.checked = params.get(el.name) === '1';
      else el.value = params.get(el.name);
    }
    const correr = () => {
      calcular();
      const p = new URLSearchParams();
      for (const el of form.elements) {
        if (!el.name) continue;
        if (el.type === 'radio') { if (el.checked) p.set(el.name, el.value); }
        else if (el.type === 'checkbox') p.set(el.name, el.checked ? '1' : '0');
        else if (el.value !== '') p.set(el.name, el.value);
      }
      try { history.replaceState(null, '', location.pathname + '?' + p.toString()); } catch (e) {}
    };
    form.addEventListener('input', correr);
    form.addEventListener('change', correr);
    form.addEventListener('submit', (e) => { e.preventDefault(); correr(); });
    correr();
  }

  function compartir(boton) {
    boton.addEventListener('click', async () => {
      const url = location.href;
      try {
        if (navigator.share) { await navigator.share({ title: document.title, url }); return; }
        await navigator.clipboard.writeText(url);
        const t = boton.textContent; boton.textContent = '¡Link copiado!';
        setTimeout(() => (boton.textContent = t), 1800);
      } catch (e) {}
    });
  }

  return { num, pesos, nro, pct, $, val, radio, enlazar, compartir };
})();

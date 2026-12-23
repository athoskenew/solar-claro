window.SolarVisual = (function () {
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function render(el, st) {
    if (!el) return;
    if (!st) {
      el.innerHTML = '<svg viewBox="0 0 520 150" role="img" aria-label="Resumo visual do sistema solar">' +
        '<rect x="10" y="14" width="500" height="122" rx="16" fill="var(--s2,#f1f5f9)"/>' +
        '<text x="260" y="72" text-anchor="middle" fill="var(--mut,#64748b)" font-size="16" font-weight="600">Informe seu consumo mensal em kWh</text>' +
        '<text x="260" y="96" text-anchor="middle" fill="var(--mut,#64748b)" font-size="13">O gráfico mostra a quantidade de placas, potência e retorno</text>' +
        '</svg>';
      return;
    }
    if (st.modo === 'dim') {
      var n = Math.min(18, Math.max(1, st.placas || 1));
      var cols = Math.min(6, n);
      var rows = Math.ceil(n / cols);
      var cw = 34, ch = 22, gap = 6;
      var startX = 32, startY = 34;
      var rects = '';
      for (var i = 0; i < n; i++) {
        var r = Math.floor(i / cols);
        var c = i % cols;
        var rx = startX + c * (cw + gap);
        var ry = startY + r * (ch + gap);
        rects += '<rect x="' + rx + '" y="' + ry + '" width="' + cw + '" height="' + ch + '" rx="4" fill="#0284C7" opacity=".88"/>';
      }
      el.innerHTML =
        '<svg viewBox="0 0 520 150" role="img" aria-label="' + esc(st.titulo) + '">' +
        '<rect x="10" y="10" width="500" height="130" rx="16" fill="var(--s2,#f1f5f9)"/>' +
        rects +
        '<text x="290" y="46" fill="var(--fg,#0f172a)" font-size="15" font-weight="700">' + esc(st.titulo) + '</text>' +
        '<text x="290" y="72" fill="#D97706" font-size="14" font-weight="700">' + esc(st.destaque) + '</text>' +
        '<text x="290" y="96" fill="var(--mut,#475569)" font-size="13" font-weight="600">' + esc(st.sub) + '</text>' +
        '<text x="290" y="118" fill="var(--mut,#64748b)" font-size="12">' + esc(st.rodape) + '</text>' +
        '</svg>';
    } else {
      var payY = Math.max(0.5, Math.min(25, st.anos || 4));
      var wPay = Math.round((payY / 25) * 440);
      var wLucro = Math.max(0, 440 - wPay);
      el.innerHTML =
        '<svg viewBox="0 0 520 150" role="img" aria-label="' + esc(st.titulo) + '">' +
        '<rect x="10" y="10" width="500" height="130" rx="16" fill="var(--s2,#f1f5f9)"/>' +
        '<text x="30" y="38" fill="var(--fg,#0f172a)" font-size="15" font-weight="700">' + esc(st.titulo) + '</text>' +
        '<rect x="30" y="54" width="' + Math.max(16, wPay) + '" height="28" rx="10" fill="#D97706"/>' +
        '<rect x="' + (30 + Math.max(16, wPay) + 4) + '" y="54" width="' + Math.max(16, wLucro - 4) + '" height="28" rx="10" fill="#047857"/>' +
        '<text x="30" y="104" fill="var(--mut,#475569)" font-size="13" font-weight="600">' + esc(st.sub) + '</text>' +
        '<text x="30" y="124" fill="var(--mut,#64748b)" font-size="12">' + esc(st.rodape) + '</text>' +
        '</svg>';
    }
  }
  return { render: render };
})();

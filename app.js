(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var elModo = $('modo');
  var pDim = $('panel-dim');
  var pPay = $('panel-pay');
  var resMain = $('res-main');
  var resSub = $('res-sub');
  var resGrid = $('res-grid');
  var fig = $('fig');
  var btnCopy = $('btn-copy');
  var lastCopy = '';

  function num(el) {
    if (!el) return NaN;
    var s = String(el.value || '').trim();
    if (!s) return NaN;
    if (s.indexOf(',') !== -1) {
      s = s.replace(/\./g, '').replace(',', '.');
    } else if (/^\d{1,3}(\.\d{3})+$/.test(s)) {
      s = s.replace(/\./g, '');
    }
    var n = parseFloat(s);
    return isFinite(n) ? n : NaN;
  }

  function moeda(v) {
    return 'R$ ' + Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function fmt(v, d) {
    return Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
  }

  function tiles(arr) {
    return arr.map(function (t) {
      return '<div class="res-tile"><span>' + t[0] + '</span><strong>' + t[1] + '</strong></div>';
    }).join('');
  }

  function modoAtual() {
    return (elModo && elModo.value) === 'payback' ? 'payback' : 'dim';
  }

  function syncModo() {
    var m = modoAtual();
    if (pDim) pDim.hidden = m !== 'dim';
    if (pPay) pPay.hidden = m !== 'payback';
    calc();
  }

  function calc() {
    var m = modoAtual();
    if (m === 'dim') {
      var kwh = num($('s-kwh'));
      var hsp = num($('s-regiao'));
      var modW = num($('s-mod'));
      var tarifa = num($('s-tarifa'));
      if (!(hsp > 0)) hsp = 5.0;
      if (!(modW > 0)) modW = 550;
      if (!(tarifa > 0)) tarifa = 0.92;

      if (!(kwh > 0)) {
        resMain.textContent = '—';
        resSub.textContent = 'Informe seu consumo mensal médio em kWh para dimensionar o sistema.';
        resGrid.innerHTML = '';
        lastCopy = '';
        window.SolarVisual.render(fig, null);
        if (window.Kit && Kit.show) Kit.show(null);
        return;
      }

      // Performance ratio típica de 0,78 (perdas térmicas/inversor/cabeamento)
      var pr = 0.78;
      var kwpNec = kwh / (hsp * 30 * pr);
      var placas = Math.max(1, Math.ceil((kwpNec * 1000) / modW));
      var kwpReal = (placas * modW) / 1000;
      var geracaoMes = kwpReal * hsp * 30 * pr;
      var areaM2 = placas * 2.6; // ~2,6 m² por módulo 550W com folga
      // Economia estimada descontando ~15% (custo de disponibilidade + fio B)
      var econMes = Math.min(kwh, geracaoMes) * tarifa * 0.85;
      var econAno = econMes * 12;

      resMain.textContent = placas + (placas === 1 ? ' placa solar' : ' placas solares');
      resMain.setAttribute('data-peek-value', resMain.textContent);
      resSub.textContent = 'Sistema de ' + fmt(kwpReal, 2) + ' kWp · geração estimada de ' + fmt(geracaoMes, 0) + ' kWh/mês';
      resGrid.innerHTML = tiles([
        ['Potência instalada', fmt(kwpReal, 2) + ' kWp (' + placas + '× ' + fmt(modW, 0) + ' W)'],
        ['Área de telhado aprox.', fmt(areaM2, 1) + ' m²'],
        ['Economia mensal est.*', moeda(econMes) + '/mês'],
        ['Economia anual est.*', moeda(econAno) + '/ano']
      ]);
      lastCopy = 'Solar Claro — Consumo ' + fmt(kwh, 0) + ' kWh/mês: ' + placas + ' placas de ' + fmt(modW, 0) + ' W (' + fmt(kwpReal, 2) + ' kWp), área ~' + fmt(areaM2, 1) + ' m², economia estimada de ' + moeda(econMes) + '/mês (' + moeda(econAno) + '/ano).';

      window.SolarVisual.render(fig, {
        modo: 'dim',
        placas: placas,
        titulo: placas + ' módulos · ' + fmt(kwpReal, 2) + ' kWp',
        destaque: moeda(econAno) + '/ano de economia*',
        sub: 'Geração média: ' + fmt(geracaoMes, 0) + ' kWh/mês',
        rodape: 'Telhado ~' + fmt(areaM2, 1) + ' m² · HSP ' + fmt(hsp, 1) + ' h/dia'
      });
      if (window.Kit && Kit.show) Kit.show({ mode: 'dim', placas: placas });
    } else {
      var invest = num($('p-invest'));
      var econ = num($('p-econ'));
      var reaj = num($('p-reaj'));
      if (!isFinite(reaj) || reaj < 0) reaj = 6;

      if (!(invest > 0) || !(econ > 0)) {
        resMain.textContent = '—';
        resSub.textContent = 'Informe o investimento total do projeto e a economia mensal estimada.';
        resGrid.innerHTML = '';
        lastCopy = '';
        window.SolarVisual.render(fig, null);
        if (window.Kit && Kit.show) Kit.show(null);
        return;
      }

      // Simulação mês a mês com reajuste anual da tarifa e degradação de 0,5%/ano dos módulos
      var acum = 0;
      var mesesPay = 0;
      var econ25 = 0;
      for (var mIdx = 1; mIdx <= 300; mIdx++) {
        var anoIdx = Math.floor((mIdx - 1) / 12);
        var fatorTar = Math.pow(1 + reaj / 100, anoIdx);
        var fatorDeg = Math.pow(0.995, anoIdx);
        var ganhoMes = econ * fatorTar * fatorDeg;
        econ25 += ganhoMes;
        if (mesesPay === 0) {
          acum += ganhoMes;
          if (acum >= invest) mesesPay = mIdx;
        }
      }
      var anosPay = mesesPay > 0 ? Math.floor(mesesPay / 12) : 25;
      var remM = mesesPay > 0 ? mesesPay % 12 : 0;
      var prazoTxt = mesesPay === 0 ? 'Acima de 25 anos' : (anosPay > 0 ? anosPay + (anosPay === 1 ? ' ano' : ' anos') + (remM > 0 ? ' e ' + remM + (remM === 1 ? ' mês' : ' meses') : '') : remM + ' meses');
      var lucro25 = econ25 - invest;
      var roiAno = ((econ * 12) / invest) * 100;

      resMain.textContent = prazoTxt;
      resMain.setAttribute('data-peek-value', prazoTxt);
      resSub.textContent = 'Retorno estimado de ' + moeda(invest) + ' com economia inicial de ' + moeda(econ) + '/mês';
      resGrid.innerHTML = tiles([
        ['Retorno no 1º ano (ROI)', fmt(roiAno, 1) + '% a.a.'],
        ['Payback em meses', mesesPay > 0 ? mesesPay + ' meses' : '> 300 meses'],
        ['Economia total (25 anos)', moeda(econ25)],
        ['Saldo líquido em 25 anos', moeda(lucro25)]
      ]);
      lastCopy = 'Solar Claro — Payback estimado: ' + prazoTxt + ' (' + mesesPay + ' meses) para investimento de ' + moeda(invest) + ' com economia de ' + moeda(econ) + '/mês (saldo líquido em 25 anos: ' + moeda(lucro25) + ').';

      window.SolarVisual.render(fig, {
        modo: 'payback',
        anos: mesesPay > 0 ? mesesPay / 12 : 25,
        titulo: 'Retorno em ' + prazoTxt + ' (vida útil 25 anos)',
        sub: 'Laranja: payback · Verde: ~' + Math.max(0, 25 - (mesesPay / 12)).toFixed(1).replace('.', ',') + ' anos de economia líquida',
        rodape: 'Considera reajuste tarifário de ' + fmt(reaj, 1) + '%/ano e degradação de 0,5%/ano.'
      });
      if (window.Kit && Kit.show) Kit.show({ mode: 'payback', meses: mesesPay });
    }
  }

  function exemplo() {
    if (modoAtual() === 'dim') {
      $('s-kwh').value = '450';
      $('s-regiao').value = '5.1';
      $('s-mod').value = '550';
      $('s-tarifa').value = '0,92';
    } else {
      $('p-invest').value = '16500';
      $('p-econ').value = '350';
      $('p-reaj').value = '6';
    }
    calc();
  }

  function limpar() {
    ['s-kwh', 'p-invest', 'p-econ'].forEach(function (id) {
      var el = $(id);
      if (el) el.value = '';
    });
    calc();
  }

  if (btnCopy) {
    btnCopy.addEventListener('click', function () {
      if (!lastCopy) return;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(lastCopy).then(function () {
          if (window.Kit && Kit.toast) Kit.toast('Resumo copiado');
        });
      }
    });
  }

  if (elModo) {
    elModo.addEventListener('change', syncModo);
    elModo.addEventListener('ct-change', syncModo);
  }
  ['s-kwh', 's-regiao', 's-mod', 's-tarifa', 'p-invest', 'p-econ', 'p-reaj'].forEach(function (id) {
    var el = $(id);
    if (!el) return;
    el.addEventListener('input', calc);
    el.addEventListener('change', calc);
  });

  if ($('btn-ex')) $('btn-ex').addEventListener('click', exemplo);
  if ($('btn-limpar')) $('btn-limpar').addEventListener('click', limpar);

  if (location.hash === '#payback' && elModo) elModo.value = 'payback';
  syncModo();
})();

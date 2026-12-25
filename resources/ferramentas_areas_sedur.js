/* ==========================================================================
   FERRAMENTAS CPP/SEDUR - CADASTRO DE ÁREAS (OPENLAYERS / QGIS2WEB)
   Versão Completa Unificada:
   1) Busca Multicamadas: Logradouros/CEP, Consultas Prévias, Condomínios e
      Loteamentos, Imóveis Rurais (CEFIR/SICAR/SIGEF) e Processos SIS-SEDUR
   2) Destaque em Amarelo Vivo (#facc15) com contorno escuro
   3) Captura de coordenadas por duplo clique (sem conflito com régua nativa)
   4) Ir para coordenada (DD, GMS, UTM 24S, WKT) ou link do Google Maps (POI)
   5) Medição livre de distâncias e áreas (m² e hectares)
   6) Transparência independente para Base Maps e Layers
   7) Desenho livre + Importação/Exportação KML e GeoJSON
   8) Painéis flutuantes e arrastáveis (mouse e toque)
   ========================================================================== */

(function () {
  function iniciarFerramentas() {
    if (typeof map === 'undefined' || typeof ol === 'undefined') {
      setTimeout(iniciarFerramentas, 350);
      return;
    }

    /* ----------------------------------------------------------------------
       1. ESTILOS VISUAIS (CSS INJETADO)
       ---------------------------------------------------------------------- */
    const styleEl = document.createElement('style');
    styleEl.innerHTML = `
      .olsedur-box {
        position: fixed;
        z-index: 1600;
        font-family: Arial, Helvetica, sans-serif;
        font-size: 12px;
        color: #111827;
        border-radius: 7px;
        box-shadow: 0 4px 14px rgba(0, 0, 0, 0.32);
        box-sizing: border-box;
      }
      .olsedur-busca {
        top: 10px;
        left: 54px;
        width: 325px;
        max-width: calc(100vw - 115px);
        background: #f5f3ff;
        border: 2px solid #6d28d9;
        padding: 8px;
      }
      .olsedur-dock {
        bottom: 72px;
        left: 12px;
        width: 315px;
        max-width: calc(100vw - 24px);
        background: #ffffff;
        border: 2px solid #374151;
        padding: 8px;
      }
      .olsedur-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-weight: bold;
        font-size: 12px;
        margin: -8px -8px 8px -8px;
        padding: 6px 8px;
        border-radius: 5px 5px 0 0;
        cursor: grab;
        user-select: none;
        touch-action: none;
      }
      .olsedur-header:active { cursor: grabbing; }
      .olsedur-busca .olsedur-header {
        background: #ddd6fe;
        color: #2e1065;
        border-bottom: 1px solid #c4b5fd;
      }
      .olsedur-dock .olsedur-header {
        background: #e5e7eb;
        color: #111827;
        border-bottom: 1px solid #d1d5db;
      }
      .olsedur-toggle {
        background: #ffffff;
        color: #111827;
        border: 1px solid #9ca3af;
        border-radius: 4px;
        padding: 1px 7px;
        font-size: 11px;
        font-weight: bold;
        cursor: pointer;
      }
      .olsedur-toggle:hover { background: #f3f4f6; }
      .olsedur-collapsed .olsedur-body { display: none; }
      .olsedur-row { display: flex; gap: 5px; align-items: center; }
      .olsedur-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 5px; margin-top: 6px; }
      .olsedur-grid-3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 4px; margin-top: 6px; }

      .olsedur-input, .olsedur-select {
        width: 100%;
        padding: 6px 8px;
        font-size: 12px;
        color: #111827;
        background: #ffffff;
        border: 1px solid #8b5cf6;
        border-radius: 4px;
        outline: none;
        box-sizing: border-box;
      }
      .olsedur-select-cat {
        margin-bottom: 5px;
        font-weight: bold;
        font-size: 11.5px;
        background: #ede9fe;
        color: #2e1065;
        border-color: #7c3aed;
      }
      .olsedur-select-opac {
        border-color: #2563eb;
        margin-top: 4px;
      }

      .olsedur-btn {
        padding: 5px 7px;
        font-size: 11px;
        font-weight: bold;
        border-radius: 4px;
        border: 1px solid #9ca3af;
        background: #f3f4f6;
        color: #111827;
        cursor: pointer;
        text-decoration: none;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 4px;
      }
      .olsedur-btn:hover { filter: brightness(0.95); }
      .olsedur-btn-violet { background: #ede9fe; border-color: #7c3aed; color: #3b0764; }
      .olsedur-btn-green { background: #d1fae5; border-color: #059669; color: #064e3b; }
      .olsedur-btn-orange { background: #ffedd5; border-color: #ea580c; color: #7c2d12; }
      .olsedur-btn-yellow { background: #fef3c7; border-color: #d97706; color: #78350f; }
      .olsedur-btn-blue { background: #dbeafe; border-color: #2563eb; color: #1e3a8a; }
      .olsedur-btn-red { background: #fee2e2; border-color: #dc2626; color: #7f1d1d; }
      .olsedur-btn-active { box-shadow: inset 0 0 0 2px #111827; }

      .olsedur-tabs {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 4px;
        margin-bottom: 8px;
      }
      .olsedur-tab {
        padding: 5px 3px;
        font-size: 10.5px;
        font-weight: bold;
        border-radius: 4px;
        border: 1px solid #cbd5e1;
        background: #f8fafc;
        color: #1f2937;
        cursor: pointer;
        text-align: center;
      }
      .olsedur-tab[data-tab="coord"].active { background: #bbf7d0; border-color: #059669; color: #064e3b; }
      .olsedur-tab[data-tab="medir"].active { background: #fed7aa; border-color: #ea580c; color: #7c2d12; }
      .olsedur-tab[data-tab="opac"].active { background: #bfdbfe; border-color: #2563eb; color: #1e3a8a; }
      .olsedur-tab[data-tab="geo"].active { background: #ddd6fe; border-color: #7c3aed; color: #3b0764; }

      .olsedur-pane { display: none; padding: 6px; border-radius: 5px; }
      .olsedur-pane.active { display: block; }
      .olsedur-pane-coord { background: #ecfdf5; border: 1px solid #6ee7b7; }
      .olsedur-pane-medir { background: #fff7ed; border: 1px solid #fdba74; }
      .olsedur-pane-opac { background: #eff6ff; border: 1px solid #93c5fd; }
      .olsedur-pane-geo { background: #f5f3ff; border: 1px solid #c4b5fd; }

      .olsedur-results {
        margin-top: 6px;
        max-height: 230px;
        overflow-y: auto;
        border: 1px solid #c4b5fd;
        border-radius: 4px;
        background: #ffffff;
        display: none;
      }
      .olsedur-result-item {
        padding: 6px 8px;
        border-bottom: 1px solid #f3f4f6;
        cursor: pointer;
        line-height: 1.3;
      }
      .olsedur-result-item:hover { background: #ede9fe; }
      .olsedur-result-title { font-weight: bold; color: #1e1b4b; font-size: 12px; }
      .olsedur-result-meta { font-size: 11px; color: #4b5563; margin-top: 2px; }

      .olsedur-badge {
        display: inline-block;
        border-radius: 3px;
        padding: 0 5px;
        font-weight: bold;
        font-size: 10px;
        margin-right: 4px;
        border: 1px solid transparent;
      }
      .badge-log { background: #ffedd5; color: #7c2d12; border-color: #ea580c; }
      .badge-cp { background: #ede9fe; color: #3b0764; border-color: #7c3aed; }
      .badge-lot { background: #fee2e2; color: #7f1d1d; border-color: #dc2626; }
      .badge-rural { background: #dcfce7; color: #14532d; border-color: #16a34a; }
      .badge-proc { background: #fef3c7; color: #78350f; border-color: #d97706; }

      .olsedur-status {
        margin-top: 6px;
        font-size: 11px;
        color: #1f2937;
        background: #ffffff;
        border-left: 3px solid #6d28d9;
        padding: 4px 6px;
        border-radius: 3px;
      }
      .olsedur-slider-group { margin-bottom: 8px; }
      .olsedur-slider-label {
        display: flex;
        justify-content: space-between;
        font-weight: bold;
        font-size: 11px;
        color: #1e3a8a;
        margin-bottom: 2px;
      }
      .olsedur-slider { width: 100%; cursor: pointer; accent-color: #2563eb; }

      .olsedur-popup {
        background: #ffffff;
        border: 2px solid #059669;
        border-radius: 6px;
        padding: 8px;
        min-width: 260px;
        max-width: 340px;
        max-height: 310px;
        overflow-y: auto;
        box-shadow: 0 4px 16px rgba(0, 0, 0, 0.35);
        font-family: Arial, Helvetica, sans-serif;
        font-size: 11.5px;
        color: #111827;
        position: relative;
      }
      .olsedur-popup-close {
        position: absolute;
        top: 5px;
        right: 6px;
        border: none;
        background: #fee2e2;
        color: #7f1d1d;
        font-weight: bold;
        border-radius: 3px;
        cursor: pointer;
        padding: 1px 6px;
      }
      .olsedur-coord-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 6px;
        padding: 4px 0;
        border-bottom: 1px solid #e5e7eb;
      }
      .olsedur-coord-val {
        font-family: Consolas, Monaco, monospace;
        font-size: 10.8px;
        word-break: break-all;
      }
      .olsedur-attr-table {
        width: 100%;
        border-collapse: collapse;
        margin-top: 4px;
        font-size: 11px;
      }
      .olsedur-attr-table th {
        text-align: left;
        color: #374151;
        padding: 2px 6px 2px 0;
        vertical-align: top;
        white-space: nowrap;
      }
      .olsedur-attr-table td {
        color: #111827;
        padding: 2px 0;
        word-break: break-word;
      }
      .olsedur-measure-tag {
        background: #fff7ed;
        color: #7c2d12;
        border: 1.5px solid #ea580c;
        border-radius: 4px;
        padding: 2px 6px;
        font-family: Arial, sans-serif;
        font-size: 11px;
        font-weight: bold;
        white-space: nowrap;
        box-shadow: 0 2px 6px rgba(0, 0, 0, 0.25);
      }
    `;
    document.head.appendChild(styleEl);

    /* ----------------------------------------------------------------------
       2. UTILITÁRIOS GERAIS, ARRASTE, PROCESSOS SIS-SEDUR E GEODESIA
       ---------------------------------------------------------------------- */
    const mapProj = map.getView().getProjection();
    let maiorZIndex = 1605;

    function normalizar(str) {
      if (str === null || str === undefined) return '';
      return String(str).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    }

    function apenasDigitos(str) {
      return String(str || '').replace(/\D/g, '');
    }

    function escaparHtml(str) {
      return String(str || '')
        .replace(/&/g, '&amp;').replace(/</g, '&lt;')
        .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    function copiarTexto(texto, btn) {
      function ok() {
        if (!btn) return;
        const orig = btn.innerHTML;
        btn.innerHTML = 'Copiado!';
        setTimeout(function () { btn.innerHTML = orig; }, 1200);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(texto).then(ok).catch(function () { fallbackCopy(texto, ok); });
      } else {
        fallbackCopy(texto, ok);
      }
    }

    function fallbackCopy(texto, cb) {
      const ta = document.createElement('textarea');
      ta.value = texto;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); if (cb) cb(); } catch (e) {}
      document.body.removeChild(ta);
    }

    function baixarArquivo(conteudo, nome, mime) {
      const blob = new Blob([conteudo], { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = nome;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    }

    function bloquearEventosMapa(el) {
      ['mousedown', 'dblclick', 'wheel', 'touchstart'].forEach(function (ev) {
        el.addEventListener(ev, function (e) { e.stopPropagation(); }, { passive: true });
      });
    }

    function tornarArrastavel(painel, alca) {
      let arrastando = false;
      let offsetX = 0;
      let offsetY = 0;

      function trazerParaFrente() {
        maiorZIndex += 1;
        painel.style.zIndex = maiorZIndex;
      }

      painel.addEventListener('mousedown', trazerParaFrente);
      painel.addEventListener('touchstart', trazerParaFrente, { passive: true });

      function iniciar(e) {
        if (e.target.closest('.olsedur-toggle')) return;
        const ponto = e.touches ? e.touches[0] : e;
        const rect = painel.getBoundingClientRect();

        painel.style.left = rect.left + 'px';
        painel.style.top = rect.top + 'px';
        painel.style.bottom = 'auto';
        painel.style.right = 'auto';

        offsetX = ponto.clientX - rect.left;
        offsetY = ponto.clientY - rect.top;
        arrastando = true;
        trazerParaFrente();
        e.preventDefault();
      }

      function mover(e) {
        if (!arrastando) return;
        const ponto = e.touches ? e.touches[0] : e;
        const largura = painel.offsetWidth;
        const altura = painel.offsetHeight;

        let novoX = ponto.clientX - offsetX;
        let novoY = ponto.clientY - offsetY;

        const maxX = Math.max(0, window.innerWidth - largura);
        const maxY = Math.max(0, window.innerHeight - altura);
        novoX = Math.min(Math.max(0, novoX), maxX);
        novoY = Math.min(Math.max(0, novoY), maxY);

        painel.style.left = novoX + 'px';
        painel.style.top = novoY + 'px';
      }

      function finalizar() { arrastando = false; }

      alca.addEventListener('mousedown', iniciar);
      document.addEventListener('mousemove', mover);
      document.addEventListener('mouseup', finalizar);

      alca.addEventListener('touchstart', iniciar, { passive: false });
      document.addEventListener('touchmove', mover, { passive: false });
      document.addEventListener('touchend', finalizar);
    }

    /* Extrator e normalizador de números de processos SIS-SEDUR e variações
       Ex.: 02755.22.09.393.2026 | 2755/2026 | 2755-2026 | 02755/2026 -> chave "2755/2026" */
    function extrairProcessosDoTexto(texto) {
      if (!texto) return { chaves: [], brutos: [] };
      const str = String(texto);
      const chavesSet = new Set();
      const brutosSet = new Set();

      const reCompleto = /\b(\d{1,6})\.\d{1,3}\.\d{1,3}\.\d{1,4}\.((?:19|20)\d{2})\b/g;
      let m;
      while ((m = reCompleto.exec(str)) !== null) {
        const num = String(parseInt(m[1], 10));
        const ano = m[2];
        chavesSet.add(num + '/' + ano);
        brutosSet.add(m[0]);
      }

      const semDatas = str
        .replace(reCompleto, ' ')
        .replace(/\b\d{1,2}[\/\-\.]\d{1,2}[\/\-\.](?:19|20)\d{2}\b/g, ' ');

      const reCurto = /\b(\d{1,6})\s*[\/\-\.]\s*((?:19|20)\d{2})\b/g;
      while ((m = reCurto.exec(semDatas)) !== null) {
        const num = String(parseInt(m[1], 10));
        const ano = m[2];
        chavesSet.add(num + '/' + ano);
        brutosSet.add(m[0].replace(/\s+/g, ''));
      }

      return {
        chaves: Array.from(chavesSet),
        brutos: Array.from(brutosSet)
      };
    }

    function decimalParaGMS(valor, ehLat) {
      const h = ehLat ? (valor >= 0 ? 'N' : 'S') : (valor >= 0 ? 'E' : 'W');
      const abs = Math.abs(valor);
      const g = Math.floor(abs);
      const mF = (abs - g) * 60;
      const m = Math.floor(mF);
      const s = (mF - m) * 60;
      return g + '° ' + String(m).padStart(2, '0') + "' " + s.toFixed(2).replace('.', ',') + '" ' + h;
    }

    function latLonParaUTM(lat, lon) {
      const a = 6378137.0;
      const f = 1 / 298.257222101;
      const k0 = 0.9996;
      const e2 = 2 * f - f * f;
      const ep2 = e2 / (1 - e2);
      const fuso = Math.floor((lon + 180) / 6) + 1;
      const lon0 = (fuso - 1) * 6 - 180 + 3;
      const latRad = lat * Math.PI / 180;
      const lonRad = lon * Math.PI / 180;
      const lon0Rad = lon0 * Math.PI / 180;
      const sinL = Math.sin(latRad), cosL = Math.cos(latRad), tanL = Math.tan(latRad);
      const N = a / Math.sqrt(1 - e2 * sinL * sinL);
      const T = tanL * tanL;
      const C = ep2 * cosL * cosL;
      const A = cosL * (lonRad - lon0Rad);
      const M = a * (
        (1 - e2 / 4 - 3 * e2 * e2 / 64 - 5 * e2 * e2 * e2 / 256) * latRad -
        (3 * e2 / 8 + 3 * e2 * e2 / 32 + 45 * e2 * e2 * e2 / 1024) * Math.sin(2 * latRad) +
        (15 * e2 * e2 / 256 + 45 * e2 * e2 * e2 / 1024) * Math.sin(4 * latRad) -
        (35 * e2 * e2 * e2 / 3072) * Math.sin(6 * latRad)
      );
      const easting = k0 * N * (
        A + (1 - T + C) * Math.pow(A, 3) / 6 +
        (5 - 18 * T + T * T + 72 * C - 58 * ep2) * Math.pow(A, 5) / 120
      ) + 500000.0;
      let northing = k0 * (
        M + N * tanL * (
          A * A / 2 + (5 - T + 9 * C + 4 * C * C) * Math.pow(A, 4) / 24 +
          (61 - 58 * T + T * T + 600 * C - 330 * ep2) * Math.pow(A, 6) / 720
        )
      );
      const hemi = lat < 0 ? 'S' : 'N';
      if (lat < 0) northing += 10000000.0;
      const epsg = (hemi === 'S' && fuso >= 18 && fuso <= 25) ? 'EPSG:' + (31960 + fuso) : '';
      return { easting: easting, northing: northing, fuso: fuso + hemi, epsg: epsg };
    }

    function utmParaLatLon(easting, northing, fusoNum, hemisferio) {
      const a = 6378137.0;
      const f = 1 / 298.257222101;
      const k0 = 0.9996;
      const e2 = 2 * f - f * f;
      const e1 = (1 - Math.sqrt(1 - e2)) / (1 + Math.sqrt(1 - e2));
      const ep2 = e2 / (1 - e2);

      const x = easting - 500000.0;
      const y = (hemisferio === 'N') ? northing : (northing - 10000000.0);

      const M = y / k0;
      const mu = M / (a * (1 - e2 / 4 - 3 * e2 * e2 / 64 - 5 * e2 * e2 * e2 / 256));

      const phi1 = mu +
        (3 * e1 / 2 - 27 * Math.pow(e1, 3) / 32) * Math.sin(2 * mu) +
        (21 * e1 * e1 / 16 - 55 * Math.pow(e1, 4) / 32) * Math.sin(4 * mu) +
        (151 * Math.pow(e1, 3) / 96) * Math.sin(6 * mu) +
        (1097 * Math.pow(e1, 4) / 512) * Math.sin(8 * mu);

      const sinP1 = Math.sin(phi1);
      const cosP1 = Math.cos(phi1);
      const tanP1 = Math.tan(phi1);

      const N1 = a / Math.sqrt(1 - e2 * sinP1 * sinP1);
      const T1 = tanP1 * tanP1;
      const C1 = ep2 * cosP1 * cosP1;
      const R1 = a * (1 - e2) / Math.pow(1 - e2 * sinP1 * sinP1, 1.5);
      const D = x / (N1 * k0);

      const latRad = phi1 - (N1 * tanP1 / R1) * (
        D * D / 2 -
        (5 + 3 * T1 + 10 * C1 - 4 * C1 * C1 - 9 * ep2) * Math.pow(D, 4) / 24 +
        (61 + 90 * T1 + 298 * C1 + 45 * T1 * T1 - 252 * ep2 - 3 * C1 * C1) * Math.pow(D, 6) / 720
      );

      const lon0 = (fusoNum - 1) * 6 - 180 + 3;
      const lonRad = (lon0 * Math.PI / 180) + (
        D -
        (1 + 2 * T1 + C1) * Math.pow(D, 3) / 6 +
        (5 - 2 * C1 + 28 * T1 - 3 * C1 * C1 + 8 * ep2 + 24 * T1 * T1) * Math.pow(D, 5) / 120
      ) / cosP1;

      return {
        lat: latRad * 180 / Math.PI,
        lon: lonRad * 180 / Math.PI
      };
    }

    function parseNumeroFlexivel(str) {
      let s = String(str || '').trim().replace(/\s+/g, '');
      const temPonto = s.indexOf('.') !== -1;
      const temVirgula = s.indexOf(',') !== -1;
      if (temPonto && temVirgula) {
        if (s.lastIndexOf(',') > s.lastIndexOf('.')) {
          s = s.replace(/\./g, '').replace(',', '.');
        } else {
          s = s.replace(/,/g, '');
        }
      } else if (temVirgula) {
        s = s.replace(',', '.');
      } else if (/^[+-]?\d{1,3}(\.\d{3})+$/.test(s)) {
        s = s.replace(/\./g, '');
      }
      return parseFloat(s);
    }

    function interpretarEntradaCoordenada(textoBruto) {
      const bruto = String(textoBruto || '').trim();
      if (!bruto) return { erro: 'Digite ou cole uma coordenada ou link do Google Maps.' };

      // 1) Aviso para links curtos (CORS impede redirecionamento direto no navegador)
      if (/https?:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps|g\.co\/kgs)/i.test(bruto)) {
        return {
          erro: 'Link curto detectado. Abra o link no navegador e cole aqui a URL completa da barra de endereços (ou copie as coordenadas do pino).'
        };
      }

      let texto = bruto;
      try { texto = decodeURIComponent(bruto); } catch (e) {}

      // 2) Links completos do Google Maps (prioridade: POI exato !3d...!4d..., depois query/place/@)
      if (/google\.[^\/]+\/maps|maps\.google\./i.test(texto) || /!3d-?\d+\.\d+!4d-?\d+\.\d+/.test(texto)) {
        let m = texto.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
        if (m) return { lat: parseFloat(m[1]), lon: parseFloat(m[2]), origem: 'Google Maps (POI)' };

        m = texto.match(/[?&](?:q|query|ll|destination|viewpoint|center)=(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)/i);
        if (m) return { lat: parseFloat(m[1]), lon: parseFloat(m[2]), origem: 'Google Maps' };

        m = texto.match(/\/place\/(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)/i);
        if (m) return { lat: parseFloat(m[1]), lon: parseFloat(m[2]), origem: 'Google Maps (Local)' };

        m = texto.match(/@(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)/);
        if (m) return { lat: parseFloat(m[1]), lon: parseFloat(m[2]), origem: 'Google Maps (Visão)' };

        texto = texto.replace(/\+/g, ' ');
      }

      // 3) WKT: POINT (lon lat) ou POINT (E N)
      const mWkt = texto.match(/point\s*(?:z|m|zm)?\s*\(\s*([+-]?\d+(?:[.,]\d+)?)\s+([+-]?\d+(?:[.,]\d+)?)/i);
      if (mWkt) {
        const x = parseNumeroFlexivel(mWkt[1]);
        const y = parseNumeroFlexivel(mWkt[2]);
        if (Math.abs(x) <= 180 && Math.abs(y) <= 90) {
          return { lat: y, lon: x, origem: 'WKT (Geográfico)' };
        }
        if (x > 100000 && x < 900000 && y > 1000000 && y < 10000000) {
          const ll = utmParaLatLon(x, y, 24, 'S');
          return { lat: ll.lat, lon: ll.lon, origem: 'WKT (UTM 24S)' };
        }
      }

      // 4) GMS (Graus, Minutos, Segundos) ou GMD (Graus e Minutos Decimais)
      const reGms = /([NSEWO])?\s*([+-]?\d{1,3})\s*[°º]\s*(\d{1,2}(?:[.,]\d+)?)\s*['′’]?\s*(?:(\d{1,2}(?:[.,]\d+)?)\s*(?:["″”]|''))?\s*([NSEWO])?/gi;
      const gmsMatches = [];
      let mg;
      while ((mg = reGms.exec(texto)) !== null) {
        const g = parseFloat(mg[2]);
        const m = parseNumeroFlexivel(mg[3]);
        const s = mg[4] ? parseNumeroFlexivel(mg[4]) : 0;
        if (isNaN(g) || isNaN(m) || isNaN(s)) continue;
        const dir = (mg[1] || mg[5] || '').toUpperCase();
        const sinal = (g < 0 || dir === 'S' || dir === 'W' || dir === 'O') ? -1 : 1;
        const val = sinal * (Math.abs(g) + m / 60 + s / 3600);
        gmsMatches.push({ val: val, dir: dir });
      }
      if (gmsMatches.length >= 2) {
        let lat = gmsMatches[0].val;
        let lon = gmsMatches[1].val;
        if (gmsMatches[0].dir === 'E' || gmsMatches[0].dir === 'W' || gmsMatches[0].dir === 'O') {
          lon = gmsMatches[0].val;
          lat = gmsMatches[1].val;
        }
        if (Math.abs(lat) <= 90 && Math.abs(lon) <= 180) {
          return { lat: lat, lon: lon, origem: 'GMS' };
        }
      }

      // 5) UTM SIRGAS 2000 / WGS 84 (padrão Fuso 24S - EPSG:31984 se não especificado)
      let fusoNum = 24;
      let hemi = 'S';
      const mEpsg = texto.match(/319(7[89]|8[0-5])/);
      if (mEpsg) {
        fusoNum = parseInt(mEpsg[0], 10) - 31960;
        hemi = 'S';
      } else {
        const mFuso = texto.match(/\b(1[89]|2[0-5])\s*([NSLMK])\b/i);
        if (mFuso) {
          fusoNum = parseInt(mFuso[1], 10);
          hemi = mFuso[2].toUpperCase() === 'N' ? 'N' : 'S';
        }
      }

      const textoSemFuso = texto
        .replace(/epsg\s*:\s*\d+/gi, ' ')
        .replace(/sirgas\s*2000/gi, ' ')
        .replace(/wgs\s*84/gi, ' ')
        .replace(/\b(1[89]|2[0-5])\s*[NSLMK]\b/gi, ' ');

      const numsUtm = (textoSemFuso.match(/\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d{6,7}(?:[.,]\d+)?/g) || [])
        .map(parseNumeroFlexivel)
        .filter(function (v) { return !isNaN(v); });

      if (numsUtm.length >= 2) {
        let east = null;
        let north = null;
        numsUtm.forEach(function (v) {
          if (east === null && v >= 100000 && v <= 900000) east = v;
          else if (north === null && v >= 1000000 && v <= 10000000) north = v;
        });
        if (east !== null && north !== null) {
          const ll = utmParaLatLon(east, north, fusoNum, hemi);
          if (Math.abs(ll.lat) <= 90 && Math.abs(ll.lon) <= 180) {
            return { lat: ll.lat, lon: ll.lon, origem: 'UTM ' + fusoNum + hemi };
          }
        }
      }

      // 6) Graus Decimais (DD): -12.700123, -38.321456 ou -12,700123; -38,321456
      const ddTokens = [];
      const reDd = /([NSEWO])?\s*([+-]?\d{1,3}(?:[.,]\d+)?)\s*([NSEWO])?/gi;
      let md;
      while ((md = reDd.exec(texto)) !== null) {
        const v = parseNumeroFlexivel(md[2]);
        if (isNaN(v)) continue;
        const dir = (md[1] || md[3] || '').toUpperCase();
        const val = (dir === 'S' || dir === 'W' || dir === 'O') ? -Math.abs(v) : v;
        ddTokens.push({ val: val, dir: dir });
      }
      if (ddTokens.length >= 2) {
        let lat = ddTokens[0].val;
        let lon = ddTokens[1].val;
        if (ddTokens[0].dir === 'E' || ddTokens[0].dir === 'W' || ddTokens[0].dir === 'O') {
          lon = ddTokens[0].val;
          lat = ddTokens[1].val;
        }
        if (Math.abs(lat) <= 90 && Math.abs(lon) <= 180) {
          return { lat: lat, lon: lon, origem: 'Graus Decimais' };
        }
      }

      return { erro: 'Formato não reconhecido. Use Lat/Lon, GMS, UTM (Fuso 24S), WKT ou link completo do Google Maps.' };
    }

    function calcularComprimentoGeodesico(geom) {
      if (ol.sphere && typeof ol.sphere.getLength === 'function') {
        return ol.sphere.getLength(geom, { projection: mapProj });
      }
      return geom.getLength ? geom.getLength() : 0;
    }

    function calcularAreaGeodesica(geom) {
      if (ol.sphere && typeof ol.sphere.getArea === 'function') {
        return ol.sphere.getArea(geom, { projection: mapProj });
      }
      return geom.getArea ? geom.getArea() : 0;
    }

    function formatarDistancia(m) {
      if (m >= 1000) return (m / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 3 }) + ' km (' + m.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' m)';
      return m.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' m';
    }

    function formatarArea(m2) {
      const ha = m2 / 10000;
      return m2.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' m² (' + ha.toLocaleString('pt-BR', { maximumFractionDigits: 4 }) + ' ha)';
    }

    /* ----------------------------------------------------------------------
       3. CAMADAS INTERNAS DAS FERRAMENTAS (DESTAQUE EM AMARELO VIVO)
       ---------------------------------------------------------------------- */
    const srcDestaque = new ol.source.Vector();
    const lyrDestaque = new ol.layer.Vector({
      source: srcDestaque,
      zIndex: 920,
      style: [
        new ol.style.Style({
          stroke: new ol.style.Stroke({ color: 'rgba(17, 24, 39, 0.85)', width: 9 })
        }),
        new ol.style.Style({
          stroke: new ol.style.Stroke({ color: '#facc15', width: 6 }),
          fill: new ol.style.Fill({ color: 'rgba(250, 204, 21, 0.32)' }),
          image: new ol.style.Circle({
            radius: 8,
            fill: new ol.style.Fill({ color: '#facc15' }),
            stroke: new ol.style.Stroke({ color: '#111827', width: 2 })
          })
        })
      ]
    });
    lyrDestaque.set('isSedurTool', true);

    const srcCoord = new ol.source.Vector();
    const lyrCoord = new ol.layer.Vector({
      source: srcCoord,
      zIndex: 940,
      style: new ol.style.Style({
        image: new ol.style.Circle({
          radius: 8,
          fill: new ol.style.Fill({ color: '#ea580c' }),
          stroke: new ol.style.Stroke({ color: '#ffffff', width: 2.5 })
        })
      })
    });
    lyrCoord.set('isSedurTool', true);

    const srcMedir = new ol.source.Vector();
    const lyrMedir = new ol.layer.Vector({
      source: srcMedir,
      zIndex: 930,
      style: new ol.style.Style({
        fill: new ol.style.Fill({ color: 'rgba(234, 88, 12, 0.22)' }),
        stroke: new ol.style.Stroke({ color: '#ea580c', width: 3, lineDash: [8, 5] }),
        image: new ol.style.Circle({
          radius: 5,
          fill: new ol.style.Fill({ color: '#facc15' }),
          stroke: new ol.style.Stroke({ color: '#ea580c', width: 2 })
        })
      })
    });
    lyrMedir.set('isSedurTool', true);

    const srcUsuario = new ol.source.Vector();
    const lyrUsuario = new ol.layer.Vector({
      source: srcUsuario,
      zIndex: 910,
      style: new ol.style.Style({
        fill: new ol.style.Fill({ color: 'rgba(124, 58, 237, 0.28)' }),
        stroke: new ol.style.Stroke({ color: '#6d28d9', width: 3 }),
        image: new ol.style.Circle({
          radius: 7,
          fill: new ol.style.Fill({ color: '#7c3aed' }),
          stroke: new ol.style.Stroke({ color: '#ffffff', width: 2 })
        })
      })
    });
    lyrUsuario.set('isSedurTool', true);

    map.addLayer(lyrUsuario);
    map.addLayer(lyrDestaque);
    map.addLayer(lyrMedir);
    map.addLayer(lyrCoord);

    /* Overlay popup compartilhado */
    const popupEl = document.createElement('div');
    popupEl.className = 'olsedur-popup';
    popupEl.style.display = 'none';
    bloquearEventosMapa(popupEl);

    const popupOverlay = new ol.Overlay({
      element: popupEl,
      positioning: 'bottom-center',
      offset: [0, -12],
      stopEvent: true
    });
    map.addOverlay(popupOverlay);

    function fecharPopup() {
      popupEl.style.display = 'none';
      popupOverlay.setPosition(undefined);
    }

    function abrirPopup(coord, conteudoNode, corBorda) {
      popupEl.innerHTML = '';
      popupEl.style.borderColor = corBorda || '#059669';
      const btnClose = document.createElement('button');
      btnClose.type = 'button';
      btnClose.className = 'olsedur-popup-close';
      btnClose.textContent = '×';
      btnClose.addEventListener('click', fecharPopup);
      popupEl.appendChild(btnClose);
      popupEl.appendChild(conteudoNode);
      popupEl.style.display = 'block';
      popupOverlay.setPosition(coord);
    }

    /* ----------------------------------------------------------------------
       4. INVENTÁRIO DE CAMADAS E INDEXAÇÃO MULTICAMADAS
       ---------------------------------------------------------------------- */
    function limparTitulo(str) {
      return String(str || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    }

    function listarCamadasDoMapa() {
      const baseMaps = [];
      const overlays = [];

      function percorrer(collection, herdadoBase) {
        collection.forEach(function (lyr) {
          if (!lyr || lyr.get('isSedurTool')) return;
          if (lyr instanceof ol.layer.Group) {
            const grpTitle = normalizar(limparTitulo(lyr.get('title')));
            const ehGrupoBase = herdadoBase || lyr.get('type') === 'base' || grpTitle.indexOf('base') !== -1;
            percorrer(lyr.getLayers(), ehGrupoBase);
            return;
          }
          const tituloRaw = lyr.get('popuplayertitle') || lyr.get('title') || '';
          const titulo = limparTitulo(tituloRaw);
          const tituloNorm = normalizar(titulo);
          const ehBase = herdadoBase ||
            lyr.get('type') === 'base' ||
            (lyr instanceof ol.layer.Tile && (
              /osm|google|esri|waze|opentopo|satellite|imagery|topo|traffic|labels|boundaries/.test(tituloNorm)
            ));

          if (ehBase) baseMaps.push({ layer: lyr, title: titulo || 'Base Map' });
          else overlays.push({ layer: lyr, title: titulo || 'Camada' });
        });
      }

      percorrer(map.getLayers(), false);
      return { baseMaps: baseMaps, overlays: overlays };
    }

    function extrairCampo(props, candidatos) {
      const keys = Object.keys(props || {});
      for (let c = 0; c < candidatos.length; c++) {
        const alvo = candidatos[c];
        for (let k = 0; k < keys.length; k++) {
          const kn = normalizar(keys[k]);
          if (kn === alvo || kn.indexOf(alvo) === 0) {
            const val = props[keys[k]];
            if (val !== null && val !== undefined && String(val).trim() !== '') {
              return String(val).trim();
            }
          }
        }
      }
      return '';
    }

    function classificarCamada(titulo) {
      const t = normalizar(titulo);
      if (t.indexOf('logradour') !== -1 || t.indexOf('enderec') !== -1 || t.indexOf('cepead') !== -1) {
        return { cat: 'logradouros', badge: 'Logradouro', badgeClass: 'badge-log' };
      }
      if (t.indexOf('consulta') !== -1 && t.indexOf('previa') !== -1) {
        return { cat: 'consultas', badge: 'Consulta Prévia', badgeClass: 'badge-cp' };
      }
      if (t.indexOf('loteamento') !== -1 || t.indexOf('condominio') !== -1) {
        return { cat: 'loteamentos', badge: 'Lot./Cond.', badgeClass: 'badge-lot' };
      }
      if (t.indexOf('cefir') !== -1) {
        return { cat: 'rurais', badge: 'CEFIR', badgeClass: 'badge-rural' };
      }
      if (t.indexOf('sicar') !== -1) {
        return { cat: 'rurais', badge: 'SICAR', badgeClass: 'badge-rural' };
      }
      if (t.indexOf('sigef') !== -1 || t.indexOf('incra') !== -1) {
        return { cat: 'rurais', badge: 'SIGEF', badgeClass: 'badge-rural' };
      }
      return { cat: 'outros', badge: 'Processo', badgeClass: 'badge-proc' };
    }

    let indiceGeral = [];

    function construirIndiceMulticamadas() {
      indiceGeral = [];
      const { overlays } = listarCamadasDoMapa();

      overlays.forEach(function (entry) {
        if (!(entry.layer instanceof ol.layer.Vector)) return;
        const src = entry.layer.getSource();
        if (!src || typeof src.getFeatures !== 'function') return;

        const infoCat = classificarCamada(entry.title);
        const feats = src.getFeatures();

        for (let i = 0; i < feats.length; i++) {
          const f = feats[i];
          const props = f.getProperties();
          const keys = Object.keys(props);

          const textoValores = [];
          const procChavesSet = new Set();
          const procBrutosSet = new Set();

          for (let k = 0; k < keys.length; k++) {
            const key = keys[k];
            if (key === 'geometry' || key === 'layerObject' || key === 'idO') continue;
            const val = props[key];
            if (val === null || val === undefined) continue;
            const sVal = String(val).trim();
            if (!sVal) continue;

            textoValores.push(sVal);

            const kn = normalizar(key);
            const ehCampoProc = /proc|sissedur|sedur|protocolo|alvara|consulta|num_?pr/.test(kn);
            const achadosProc = extrairProcessosDoTexto(sVal);
            if (achadosProc.chaves.length > 0) {
              achadosProc.chaves.forEach(function (c) { procChavesSet.add(c); });
              achadosProc.brutos.forEach(function (b) { procBrutosSet.add(b); });
            } else if (ehCampoProc && /\d/.test(sVal)) {
              procBrutosSet.add(sVal);
            }
          }

          const procChaves = Array.from(procChavesSet);
          const procBrutos = Array.from(procBrutosSet);

          if (infoCat.cat === 'outros' && procChaves.length === 0 && procBrutos.length === 0) {
            continue;
          }

          let tituloItem = '';
          let subtitulo = '';
          let cep = '';
          let codigoDestaque = '';

          if (infoCat.cat === 'logradouros') {
            tituloItem = extrairCampo(props, ['logradour', 'logradouro', 'nm_log', 'nome', 'via', 'rua']);
            cep = extrairCampo(props, ['cep']);
            const bairro = extrairCampo(props, ['bairro', 'nm_bairro']);
            const distrito = extrairCampo(props, ['distrito', 'nm_dist']);
            codigoDestaque = cep || extrairCampo(props, ['codlog', 'cod_log']);
            subtitulo = [bairro, distrito].filter(Boolean).join(' • ');
          } else if (infoCat.cat === 'consultas') {
            const procPrinc = procBrutos[0] || extrairCampo(props, ['processo', 'n_proc', 'num_proc', 'protocolo']);
            const req = extrairCampo(props, ['requerente', 'interessad', 'empreend', 'nome', 'name', 'titulo', 'descricao']);
            tituloItem = req || procPrinc || 'Consulta Prévia';
            codigoDestaque = procPrinc;
            const bairro = extrairCampo(props, ['bairro', 'localidade', 'distrito']);
            subtitulo = [req && procPrinc && req !== procPrinc ? procPrinc : '', bairro].filter(Boolean).join(' • ');
          } else if (infoCat.cat === 'loteamentos') {
            tituloItem = extrairCampo(props, ['nome', 'name', 'loteamento', 'condominio', 'empreend', 'denominaca']);
            const tipo = extrairCampo(props, ['tipo', 'programa', 'status']);
            const bairro = extrairCampo(props, ['bairro', 'distrito']);
            codigoDestaque = procBrutos[0] || '';
            subtitulo = [tipo, bairro].filter(Boolean).join(' • ');
          } else if (infoCat.cat === 'rurais') {
            tituloItem = extrairCampo(props, ['denominaca', 'nome_area', 'nome_proje', 'nome', 'name', 'imovel', 'propriedade', 'municipio']) || infoCat.badge;
            codigoDestaque = extrairCampo(props, ['numero_car', 'cod_imovel', 'ide_imovel', 'parcela_co', 'codigo_imo', 'registro_m']);
            const status = extrairCampo(props, ['status', 'situacao', 'area_ha', 'area_hecta']);
            subtitulo = [codigoDestaque, status].filter(Boolean).join(' • ');
          } else {
            tituloItem = procBrutos[0] || extrairCampo(props, ['nome', 'name', 'loteamento', 'inscricao']) || entry.title;
            codigoDestaque = procBrutos[0] || '';
            subtitulo = entry.title;
          }

          if (!tituloItem && !cep && !codigoDestaque && procChaves.length === 0) continue;

          const textoCompletoNorm = normalizar(textoValores.join(' '));

          indiceGeral.push({
            feature: f,
            layer: entry.layer,
            layerTitle: entry.title,
            cat: infoCat.cat,
            badge: infoCat.badge,
            badgeClass: infoCat.badgeClass,
            titulo: tituloItem || '(Sem identificação)',
            subtitulo: subtitulo,
            cep: cep,
            cepDigits: apenasDigitos(cep),
            codigoDestaque: codigoDestaque,
            procChaves: procChaves,
            procBrutos: procBrutos,
            tituloNorm: normalizar(tituloItem),
            textoCompletoNorm: textoCompletoNorm
          });
        }
      });
    }

    construirIndiceMulticamadas();

    /* ----------------------------------------------------------------------
       5. PAINEL 1: BUSCA MULTICAMADAS (FLUTUANTE E ARRASTÁVEL)
       ---------------------------------------------------------------------- */
    const boxBusca = document.createElement('div');
    boxBusca.className = 'olsedur-box olsedur-busca';
    bloquearEventosMapa(boxBusca);
    boxBusca.innerHTML = `
      <div class="olsedur-header">
        <span>Busca Multicamadas (SEDUR)</span>
        <button type="button" class="olsedur-toggle" title="Recolher/Expandir">–</button>
      </div>
      <div class="olsedur-body">
        <select class="olsedur-select olsedur-select-cat" id="olsedur-busca-cat">
          <option value="todas">Todas as camadas</option>
          <option value="logradouros">Logradouros / CEP</option>
          <option value="consultas">Consultas Prévias</option>
          <option value="loteamentos">Condomínios e Loteamentos</option>
          <option value="rurais">Imóveis Rurais (CEFIR / SICAR / SIGEF)</option>
          <option value="processos">Processos (SIS-SEDUR / Geral)</option>
        </select>
        <div class="olsedur-row">
          <input type="text" class="olsedur-input" id="olsedur-busca-input" placeholder="Rua, CEP, 2755/2026, CAR/SIGEF, loteamento...">
          <button type="button" class="olsedur-btn olsedur-btn-violet" id="olsedur-busca-limpar" title="Limpar">×</button>
        </div>
        <div class="olsedur-results" id="olsedur-busca-res"></div>
        <div class="olsedur-status" id="olsedur-busca-st" style="display:none;"></div>
      </div>
    `;
    document.body.appendChild(boxBusca);

    const buscaToggle = boxBusca.querySelector('.olsedur-toggle');
    const buscaCat = boxBusca.querySelector('#olsedur-busca-cat');
    const buscaInput = boxBusca.querySelector('#olsedur-busca-input');
    const buscaLimpar = boxBusca.querySelector('#olsedur-busca-limpar');
    const buscaRes = boxBusca.querySelector('#olsedur-busca-res');
    const buscaSt = boxBusca.querySelector('#olsedur-busca-st');

    buscaToggle.addEventListener('click', function () {
      boxBusca.classList.toggle('olsedur-collapsed');
      buscaToggle.textContent = boxBusca.classList.contains('olsedur-collapsed') ? '+' : '–';
    });

    tornarArrastavel(boxBusca, boxBusca.querySelector('.olsedur-header'));

    function focarItemBusca(item) {
      srcDestaque.clear();
      if (item.layer && !item.layer.getVisible()) {
        item.layer.setVisible(true);
      }
      const clone = item.feature.clone();
      srcDestaque.addFeature(clone);

      const geom = clone.getGeometry();
      if (!geom) return;

      const ext = geom.getExtent();
      map.getView().fit(ext, { maxZoom: 18, padding: [60, 60, 60, 60], duration: 450 });
      const centro = ol.extent.getCenter(ext);

      const props = item.feature.getProperties();
      const aliases = (item.layer && item.layer.get('fieldAliases')) || {};
      const labels = (item.layer && item.layer.get('fieldLabels')) || {};

      const div = document.createElement('div');
      div.innerHTML =
        '<div style="margin-bottom:4px;padding-right:20px;">' +
          '<span class="olsedur-badge ' + item.badgeClass + '">' + escaparHtml(item.badge) + '</span>' +
          '<div style="font-weight:bold;font-size:13px;color:#3b0764;margin-top:3px;">' + escaparHtml(item.titulo) + '</div>' +
          '<div style="font-size:10.5px;color:#6b7280;">' + escaparHtml(item.layerTitle) + '</div>' +
        '</div>';

      const tbl = document.createElement('table');
      tbl.className = 'olsedur-attr-table';
      let linhas = 0;

      Object.keys(props).forEach(function (k) {
        if (k === 'geometry' || k === 'layerObject' || k === 'idO') return;
        if (labels[k] === 'hidden field') return;
        const v = props[k];
        if (v === null || v === undefined || String(v).trim() === '') return;
        if (linhas >= 12) return;
        const tr = document.createElement('tr');
        const nomeCol = aliases[k] || k;
        tr.innerHTML = '<th>' + escaparHtml(nomeCol) + ':</th><td>' + escaparHtml(String(v)) + '</td>';
        tbl.appendChild(tr);
        linhas++;
      });

      div.appendChild(tbl);

      const acoes = document.createElement('div');
      acoes.className = 'olsedur-row';
      acoes.style.marginTop = '7px';
      acoes.style.flexWrap = 'wrap';

      if (item.cep) {
        const bCep = document.createElement('button');
        bCep.type = 'button';
        bCep.className = 'olsedur-btn olsedur-btn-orange';
        bCep.textContent = 'Copiar CEP';
        bCep.addEventListener('click', function () { copiarTexto(item.cep, bCep); });
        acoes.appendChild(bCep);
      }

      if (item.procBrutos.length > 0) {
        const bProc = document.createElement('button');
        bProc.type = 'button';
        bProc.className = 'olsedur-btn olsedur-btn-yellow';
        bProc.textContent = 'Copiar Processo';
        bProc.addEventListener('click', function () { copiarTexto(item.procBrutos[0], bProc); });
        acoes.appendChild(bProc);
      } else if (item.cat === 'rurais' && item.codigoDestaque) {
        const bCod = document.createElement('button');
        bCod.type = 'button';
        bCod.className = 'olsedur-btn olsedur-btn-green';
        bCod.textContent = 'Copiar Código';
        bCod.addEventListener('click', function () { copiarTexto(item.codigoDestaque, bCod); });
        acoes.appendChild(bCod);
      }

      if (acoes.childNodes.length > 0) div.appendChild(acoes);
      abrirPopup(centro, div, '#6d28d9');
    }

    function executarBusca() {
      if (indiceGeral.length === 0) construirIndiceMulticamadas();

      const catFiltro = buscaCat.value;
      const bruto = buscaInput.value.trim();
      const norm = normalizar(bruto);
      const dig = apenasDigitos(bruto);

      buscaRes.innerHTML = '';
      if (norm.length < 2 && dig.length < 3) {
        buscaRes.style.display = 'none';
        buscaSt.style.display = 'none';
        return;
      }

      const procQuery = extrairProcessosDoTexto(bruto);
      const ehBuscaCep = dig.length >= 5 && dig.length <= 8 && /^[0-9\-\.\s]+$/.test(bruto) && procQuery.chaves.length === 0;
      const numPuroSemZero = /^\d{1,6}$/.test(bruto) ? String(parseInt(bruto, 10)) : '';

      const achados = [];

      for (let i = 0; i < indiceGeral.length; i++) {
        const it = indiceGeral[i];

        if (catFiltro === 'processos') {
          if (it.procChaves.length === 0 && it.procBrutos.length === 0) continue;
        } else if (catFiltro !== 'todas') {
          if (it.cat !== catFiltro) continue;
        }

        let score = 0;

        if (procQuery.chaves.length > 0 && it.procChaves.length > 0) {
          for (let q = 0; q < procQuery.chaves.length; q++) {
            if (it.procChaves.indexOf(procQuery.chaves[q]) !== -1) {
              score = Math.max(score, 100);
            }
          }
        }
        if (score < 95 && numPuroSemZero && it.procChaves.length > 0) {
          for (let p = 0; p < it.procChaves.length; p++) {
            if (it.procChaves[p].indexOf(numPuroSemZero + '/') === 0) {
              score = Math.max(score, 88);
            }
          }
        }

        if (ehBuscaCep && it.cepDigits) {
          if (it.cepDigits === dig) score = Math.max(score, 100);
          else if (it.cepDigits.indexOf(dig) === 0) score = Math.max(score, 82);
          else if (it.cepDigits.indexOf(dig) !== -1) score = Math.max(score, 65);
        }

        if (score < 95) {
          if (it.tituloNorm === norm) score = Math.max(score, 96);
          else if (it.tituloNorm.indexOf(norm) === 0) score = Math.max(score, 85);
          else if (it.tituloNorm.indexOf(norm) !== -1) score = Math.max(score, 74);
          else if (it.textoCompletoNorm.indexOf(norm) !== -1) score = Math.max(score, 62);
          else if (dig.length >= 4 && it.cepDigits && it.cepDigits.indexOf(dig) !== -1) score = Math.max(score, 68);
        }

        if (score > 0) {
          achados.push({ score: score, item: it });
        }
      }

      achados.sort(function (a, b) {
        if (b.score !== a.score) return b.score - a.score;
        return a.item.titulo.localeCompare(b.item.titulo);
      });

      const total = achados.length;
      if (total === 0) {
        buscaRes.style.display = 'none';
        buscaSt.textContent = 'Nenhum registro encontrado nesta categoria.';
        buscaSt.style.display = 'block';
        return;
      }

      buscaSt.textContent = total > 35
        ? 'Mostrando 35 de ' + total + ' resultados. Refine a busca.'
        : total + ' resultado(s) encontrado(s).';
      buscaSt.style.display = 'block';

      const lim = Math.min(total, 35);
      for (let j = 0; j < lim; j++) {
        const it = achados[j].item;
        const row = document.createElement('div');
        row.className = 'olsedur-result-item';
        const badgeExtra = it.cep
          ? '<span class="olsedur-badge badge-log">' + escaparHtml(it.cep) + '</span>'
          : (it.procBrutos[0] ? '<span class="olsedur-badge badge-proc">' + escaparHtml(it.procBrutos[0]) + '</span>' : '');

        row.innerHTML =
          '<div class="olsedur-result-title">' +
            '<span class="olsedur-badge ' + it.badgeClass + '">' + escaparHtml(it.badge) + '</span>' +
            escaparHtml(it.titulo) +
          '</div>' +
          '<div class="olsedur-result-meta">' +
            badgeExtra +
            escaparHtml(it.subtitulo || it.layerTitle) +
          '</div>';

        row.addEventListener('click', function () {
          focarItemBusca(it);
          buscaRes.style.display = 'none';
        });
        buscaRes.appendChild(row);
      }

      buscaRes.style.display = 'block';
    }

    buscaInput.addEventListener('input', executarBusca);
    buscaCat.addEventListener('change', executarBusca);
    buscaInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        const first = buscaRes.querySelector('.olsedur-result-item');
        if (first) first.click();
      }
    });
    buscaLimpar.addEventListener('click', function () {
      buscaInput.value = '';
      buscaRes.innerHTML = '';
      buscaRes.style.display = 'none';
      buscaSt.style.display = 'none';
      srcDestaque.clear();
      fecharPopup();
    });

    /* ----------------------------------------------------------------------
       6. PAINEL 2: BARRA DE FERRAMENTAS SEDUR (FLUTUANTE COM 4 ABAS)
       ---------------------------------------------------------------------- */
    const boxDock = document.createElement('div');
    boxDock.className = 'olsedur-box olsedur-dock';
    bloquearEventosMapa(boxDock);
    boxDock.innerHTML = `
      <div class="olsedur-header">
        <span>Ferramentas Territoriais SEDUR</span>
        <button type="button" class="olsedur-toggle" title="Recolher/Expandir">–</button>
      </div>
      <div class="olsedur-body">
        <div class="olsedur-tabs">
          <button type="button" class="olsedur-tab active" data-tab="coord">Coords</button>
          <button type="button" class="olsedur-tab" data-tab="medir">Medir</button>
          <button type="button" class="olsedur-tab" data-tab="opac">Opacidade</button>
          <button type="button" class="olsedur-tab" data-tab="geo">Desenho/KML</button>
        </div>

        <!-- ABA 1: COORDENADAS POR DUPLO CLIQUE E IR PARA PONTO / GOOGLE MAPS -->
        <div class="olsedur-pane olsedur-pane-coord active" id="olsedur-pane-coord">
          <div style="font-size:11px;color:#065f46;line-height:1.35;margin-bottom:6px;" id="olsedur-coord-help">
            <b>Ativo:</b> dê um <b>duplo clique</b> no mapa para capturar DD, GMS, UTM (SIRGAS 2000) e WKT.
          </div>
          <div class="olsedur-row">
            <button type="button" class="olsedur-btn olsedur-btn-green" id="olsedur-coord-toggle" style="flex:1;">Duplo clique: ON</button>
            <button type="button" class="olsedur-btn olsedur-btn-red" id="olsedur-coord-clear">Limpar pino</button>
          </div>
          <div style="margin-top:8px;padding-top:7px;border-top:1px dashed #6ee7b7;">
            <div style="font-size:11px;font-weight:bold;color:#064e3b;margin-bottom:4px;">
              Ir para coordenada ou link do Google Maps:
            </div>
            <div class="olsedur-row">
              <input type="text" class="olsedur-input" id="olsedur-coord-input" style="border-color:#059669;" placeholder="Lat/Lon, GMS, UTM 24S, WKT ou link Maps...">
              <button type="button" class="olsedur-btn olsedur-btn-orange" id="olsedur-coord-go" title="Localizar no mapa">Ir</button>
            </div>
            <div class="olsedur-status" id="olsedur-coord-st" style="border-left-color:#059669;display:none;"></div>
          </div>
        </div>

        <!-- ABA 2: MEDIÇÃO LIVRE -->
        <div class="olsedur-pane olsedur-pane-medir" id="olsedur-pane-medir">
          <div style="font-size:11px;color:#7c2d12;margin-bottom:5px;">Clique nos vértices e finalize com duplo clique:</div>
          <div class="olsedur-grid-3">
            <button type="button" class="olsedur-btn olsedur-btn-orange" id="olsedur-medir-dist">Distância</button>
            <button type="button" class="olsedur-btn olsedur-btn-yellow" id="olsedur-medir-area">Área</button>
            <button type="button" class="olsedur-btn olsedur-btn-red" id="olsedur-medir-clear">Limpar</button>
          </div>
          <div class="olsedur-status" id="olsedur-medir-out" style="border-left-color:#ea580c;display:none;"></div>
        </div>

        <!-- ABA 3: TRANSPARÊNCIA INDEPENDENTE -->
        <div class="olsedur-pane olsedur-pane-opac" id="olsedur-pane-opac">
          <div class="olsedur-slider-group">
            <div class="olsedur-slider-label">
              <span>Base Maps</span>
              <span id="olsedur-val-base">100%</span>
            </div>
            <input type="range" min="0" max="100" value="100" class="olsedur-slider" id="olsedur-rng-base">
          </div>
          <div class="olsedur-slider-group" style="margin-bottom:4px;">
            <div class="olsedur-slider-label">
              <span>Camadas (Layers)</span>
              <span id="olsedur-val-layer">100%</span>
            </div>
            <input type="range" min="0" max="100" value="100" class="olsedur-slider" id="olsedur-rng-layer">
            <select class="olsedur-select olsedur-select-opac" id="olsedur-sel-layer">
              <option value="__ALL__">Aplicar em todas as camadas</option>
            </select>
          </div>
        </div>

        <!-- ABA 4: DESENHO + IMPORTAR / EXPORTAR KML E GEOJSON -->
        <div class="olsedur-pane olsedur-pane-geo" id="olsedur-pane-geo">
          <div class="olsedur-grid-3" style="margin-top:0;">
            <button type="button" class="olsedur-btn olsedur-btn-violet" id="olsedur-draw-pt">Ponto</button>
            <button type="button" class="olsedur-btn olsedur-btn-violet" id="olsedur-draw-ln">Linha</button>
            <button type="button" class="olsedur-btn olsedur-btn-violet" id="olsedur-draw-pg">Polígono</button>
          </div>
          <input type="file" id="olsedur-file-in" accept=".kml,.geojson,.json" multiple style="display:none;">
          <button type="button" class="olsedur-btn olsedur-btn-blue" id="olsedur-btn-imp" style="width:100%;margin-top:6px;">
            Carregar KML ou GeoJSON
          </button>
          <div class="olsedur-grid-2">
            <button type="button" class="olsedur-btn olsedur-btn-green" id="olsedur-exp-gj">Exportar GeoJSON</button>
            <button type="button" class="olsedur-btn olsedur-btn-orange" id="olsedur-exp-kml">Exportar KML</button>
          </div>
          <div class="olsedur-grid-2">
            <button type="button" class="olsedur-btn" id="olsedur-geo-vis">Ocultar camada</button>
            <button type="button" class="olsedur-btn olsedur-btn-red" id="olsedur-geo-clear">Limpar desenhos</button>
          </div>
          <div class="olsedur-status" id="olsedur-geo-st" style="display:none;"></div>
        </div>
      </div>
    `;
    document.body.appendChild(boxDock);

    const dockToggle = boxDock.querySelector('.olsedur-toggle');
    dockToggle.addEventListener('click', function () {
      boxDock.classList.toggle('olsedur-collapsed');
      dockToggle.textContent = boxDock.classList.contains('olsedur-collapsed') ? '+' : '–';
    });

    tornarArrastavel(boxDock, boxDock.querySelector('.olsedur-header'));

    const tabs = boxDock.querySelectorAll('.olsedur-tab');
    const panes = boxDock.querySelectorAll('.olsedur-pane');
    tabs.forEach(function (t) {
      t.addEventListener('click', function () {
        tabs.forEach(function (x) { x.classList.remove('active'); });
        panes.forEach(function (p) { p.classList.remove('active'); });
        t.classList.add('active');
        boxDock.querySelector('#olsedur-pane-' + t.getAttribute('data-tab')).classList.add('active');
        if (t.getAttribute('data-tab') === 'opac') atualizarListaCamadasOpacidade();
      });
    });

    /* ----------------------------------------------------------------------
       7. CONTROLE DE INTERAÇÕES E SINCRONIA COM A RÉGUA NATIVA DO QGIS2WEB
       ---------------------------------------------------------------------- */
    let interacaoAtiva = null;
    const botoesModo = [
      boxDock.querySelector('#olsedur-medir-dist'),
      boxDock.querySelector('#olsedur-medir-area'),
      boxDock.querySelector('#olsedur-draw-pt'),
      boxDock.querySelector('#olsedur-draw-ln'),
      boxDock.querySelector('#olsedur-draw-pg')
    ];

    function reguaNativaEstaAtiva() {
      return (typeof measuring !== 'undefined' && measuring) ||
             (typeof sketch !== 'undefined' && sketch);
    }

    function desligarReguaNativaSeAtiva() {
      if (typeof measuring !== 'undefined' && measuring) {
        const btnNativo = document.querySelector('.measure-button');
        if (btnNativo) btnNativo.click();
      }
    }

    function desativarInteracaoDesenho() {
      if (interacaoAtiva) {
        map.removeInteraction(interacaoAtiva);
        interacaoAtiva = null;
      }
      botoesModo.forEach(function (b) { b.classList.remove('olsedur-btn-active'); });
    }

    const btnReguaNativa = document.querySelector('.measure-button');
    if (btnReguaNativa) {
      btnReguaNativa.addEventListener('click', function () {
        desativarInteracaoDesenho();
      });
    }

    function definirDoubleClickZoom(ativo) {
      map.getInteractions().forEach(function (inter) {
        if (inter instanceof ol.interaction.DoubleClickZoom) {
          inter.setActive(ativo);
        }
      });
    }

    /* ----------------------------------------------------------------------
       8. CAPTURA POR DUPLO CLIQUE + IR PARA COORDENADA / LINK GOOGLE MAPS
       ---------------------------------------------------------------------- */
    let coordAtiva = true;
    definirDoubleClickZoom(false);

    const btnCoordToggle = boxDock.querySelector('#olsedur-coord-toggle');
    const btnCoordClear = boxDock.querySelector('#olsedur-coord-clear');
    const coordHelp = boxDock.querySelector('#olsedur-coord-help');
    const coordInput = boxDock.querySelector('#olsedur-coord-input');
    const btnCoordGo = boxDock.querySelector('#olsedur-coord-go');
    const coordSt = boxDock.querySelector('#olsedur-coord-st');

    function exibirPontoCoordenada(coordMapa, origemTexto, aproximar) {
      srcCoord.clear();
      srcCoord.addFeature(new ol.Feature(new ol.geom.Point(coordMapa)));

      if (aproximar) {
        const view = map.getView();
        const zoomAlvo = Math.max(view.getZoom() || 15, 18);
        view.animate({ center: coordMapa, zoom: zoomAlvo, duration: 450 });
      }

      const lonLat = ol.proj.toLonLat(coordMapa, mapProj);
      const lon = lonLat[0];
      const lat = lonLat[1];

      const ddStr = lat.toFixed(6) + ', ' + lon.toFixed(6);
      const gmsStr = decimalParaGMS(lat, true) + ', ' + decimalParaGMS(lon, false);
      const utm = latLonParaUTM(lat, lon);
      const utmStr = 'E ' + utm.easting.toFixed(2).replace('.', ',') + ' m | N ' +
        utm.northing.toFixed(2).replace('.', ',') + ' m (' + utm.fuso + (utm.epsg ? ' - ' + utm.epsg : '') + ')';
      const wktStr = 'POINT (' + lon.toFixed(6) + ' ' + lat.toFixed(6) + ')';

      const tudo =
        'Graus Decimais (WGS 84): ' + ddStr + '\n' +
        'GMS: ' + gmsStr + '\n' +
        'UTM SIRGAS 2000: ' + utmStr + '\n' +
        'WKT: ' + wktStr;

      const tituloPopup = origemTexto ? ('Coordenada (' + origemTexto + ')') : 'Coordenadas Capturadas';
      const wrap = document.createElement('div');
      wrap.innerHTML = '<div style="font-weight:bold;color:#064e3b;background:#d1fae5;padding:4px 6px;border-radius:4px;margin-bottom:6px;padding-right:22px;">' + escaparHtml(tituloPopup) + '</div>';

      [
        { lbl: 'Graus Decimais (Lat, Lon)', val: ddStr },
        { lbl: 'GMS', val: gmsStr },
        { lbl: 'UTM SIRGAS 2000 (' + utm.fuso + ')', val: utmStr },
        { lbl: 'WKT (QGIS)', val: wktStr }
      ].forEach(function (it) {
        const r = document.createElement('div');
        r.className = 'olsedur-coord-row';
        const tx = document.createElement('div');
        tx.innerHTML = '<div style="font-weight:bold;font-size:10.5px;color:#374151;">' + escaparHtml(it.lbl) + '</div><div class="olsedur-coord-val">' + escaparHtml(it.val) + '</div>';
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'olsedur-btn olsedur-btn-green';
        b.textContent = 'Copiar';
        b.addEventListener('click', function () { copiarTexto(it.val, b); });
        r.appendChild(tx);
        r.appendChild(b);
        wrap.appendChild(r);
      });

      const bar = document.createElement('div');
      bar.className = 'olsedur-row';
      bar.style.marginTop = '7px';
      bar.style.flexWrap = 'wrap';

      const bAll = document.createElement('button');
      bAll.type = 'button';
      bAll.className = 'olsedur-btn olsedur-btn-orange';
      bAll.textContent = 'Copiar tudo';
      bAll.addEventListener('click', function () { copiarTexto(tudo, bAll); });

      const aMaps = document.createElement('a');
      aMaps.className = 'olsedur-btn olsedur-btn-violet';
      aMaps.href = 'https://www.google.com/maps?q=' + lat.toFixed(6) + ',' + lon.toFixed(6);
      aMaps.target = '_blank';
      aMaps.rel = 'noopener noreferrer';
      aMaps.textContent = 'Google Maps';

      const aSV = document.createElement('a');
      aSV.className = 'olsedur-btn olsedur-btn-violet';
      aSV.href = 'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=' + lat.toFixed(6) + ',' + lon.toFixed(6);
      aSV.target = '_blank';
      aSV.rel = 'noopener noreferrer';
      aSV.textContent = 'Street View';

      bar.appendChild(bAll);
      bar.appendChild(aMaps);
      bar.appendChild(aSV);
      wrap.appendChild(bar);

      abrirPopup(coordMapa, wrap, '#059669');
    }

    function localizarPorEntrada() {
      const res = interpretarEntradaCoordenada(coordInput.value);
      if (res.erro) {
        coordSt.style.borderLeftColor = '#dc2626';
        coordSt.textContent = res.erro;
        coordSt.style.display = 'block';
        return;
      }
      const coordMapa = ol.proj.fromLonLat([res.lon, res.lat], mapProj);
      exibirPontoCoordenada(coordMapa, res.origem, true);
      coordSt.style.borderLeftColor = '#059669';
      coordSt.textContent = 'Ponto localizado via ' + res.origem + '.';
      coordSt.style.display = 'block';
    }

    btnCoordGo.addEventListener('click', localizarPorEntrada);
    coordInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') localizarPorEntrada();
    });

    btnCoordToggle.addEventListener('click', function () {
      coordAtiva = !coordAtiva;
      if (coordAtiva) {
        definirDoubleClickZoom(false);
        btnCoordToggle.className = 'olsedur-btn olsedur-btn-green';
        btnCoordToggle.textContent = 'Duplo clique: ON';
        coordHelp.innerHTML = '<b>Ativo:</b> dê um <b>duplo clique</b> no mapa para capturar DD, GMS, UTM (SIRGAS 2000) e WKT.';
      } else {
        definirDoubleClickZoom(true);
        btnCoordToggle.className = 'olsedur-btn olsedur-btn-orange';
        btnCoordToggle.textContent = 'Duplo clique: OFF';
        coordHelp.innerHTML = '<b>Pausado:</b> o duplo clique voltou a dar zoom normal no mapa.';
      }
    });

    btnCoordClear.addEventListener('click', function () {
      srcCoord.clear();
      coordInput.value = '';
      coordSt.style.display = 'none';
      fecharPopup();
    });

    map.on('dblclick', function (evt) {
      if (!coordAtiva || interacaoAtiva || reguaNativaEstaAtiva()) return;
      evt.preventDefault();
      exibirPontoCoordenada(evt.coordinate, '', false);
    });

    /* ----------------------------------------------------------------------
       9. MEDIÇÃO LIVRE DE DISTÂNCIAS E ÁREAS
       ---------------------------------------------------------------------- */
    const btnMedDist = boxDock.querySelector('#olsedur-medir-dist');
    const btnMedArea = boxDock.querySelector('#olsedur-medir-area');
    const btnMedClear = boxDock.querySelector('#olsedur-medir-clear');
    const medirOut = boxDock.querySelector('#olsedur-medir-out');
    const etiquetasMedicao = [];

    function iniciarMedicao(tipo, btn) {
      const jaAtivo = btn.classList.contains('olsedur-btn-active');
      desligarReguaNativaSeAtiva();
      desativarInteracaoDesenho();
      if (jaAtivo) return;

      btn.classList.add('olsedur-btn-active');
      interacaoAtiva = new ol.interaction.Draw({
        source: srcMedir,
        type: tipo
      });
      map.addInteraction(interacaoAtiva);

      let listenerGeom = null;

      interacaoAtiva.on('drawstart', function (evt) {
        const geom = evt.feature.getGeometry();
        listenerGeom = geom.on('change', function (e) {
          const g = e.target;
          if (tipo === 'Polygon') {
            const area = calcularAreaGeodesica(g);
            const perim = calcularComprimentoGeodesico(new ol.geom.LineString(g.getCoordinates()[0]));
            medirOut.innerHTML = '<b>Área:</b> ' + formatarArea(area) + '<br><b>Perímetro:</b> ' + formatarDistancia(perim);
          } else {
            const dist = calcularComprimentoGeodesico(g);
            medirOut.innerHTML = '<b>Distância:</b> ' + formatarDistancia(dist);
          }
          medirOut.style.display = 'block';
        });
      });

      interacaoAtiva.on('drawend', function (evt) {
        if (listenerGeom && ol.Observable && ol.Observable.unByKey) {
          ol.Observable.unByKey(listenerGeom);
        }
        const g = evt.feature.getGeometry();
        let textoTag = '';
        let posTag = null;

        if (tipo === 'Polygon') {
          const area = calcularAreaGeodesica(g);
          const perim = calcularComprimentoGeodesico(new ol.geom.LineString(g.getCoordinates()[0]));
          textoTag = formatarArea(area) + ' | Perím: ' + formatarDistancia(perim);
          posTag = g.getInteriorPoint ? g.getInteriorPoint().getCoordinates() : ol.extent.getCenter(g.getExtent());
        } else {
          const dist = calcularComprimentoGeodesico(g);
          textoTag = formatarDistancia(dist);
          posTag = g.getLastCoordinate();
        }

        const tagEl = document.createElement('div');
        tagEl.className = 'olsedur-measure-tag';
        tagEl.textContent = textoTag;
        const ov = new ol.Overlay({
          element: tagEl,
          position: posTag,
          positioning: 'bottom-center',
          offset: [0, -8]
        });
        map.addOverlay(ov);
        etiquetasMedicao.push(ov);

        medirOut.innerHTML = '<b>Medição concluída:</b> ' + textoTag;
        medirOut.style.display = 'block';
      });
    }

    btnMedDist.addEventListener('click', function () { iniciarMedicao('LineString', btnMedDist); });
    btnMedArea.addEventListener('click', function () { iniciarMedicao('Polygon', btnMedArea); });
    btnMedClear.addEventListener('click', function () {
      desativarInteracaoDesenho();
      srcMedir.clear();
      etiquetasMedicao.forEach(function (ov) { map.removeOverlay(ov); });
      etiquetasMedicao.length = 0;
      medirOut.style.display = 'none';
    });

    /* ----------------------------------------------------------------------
       10. CONTROLE DE TRANSPARÊNCIA INDEPENDENTE (BASE MAPS E LAYERS)
       ---------------------------------------------------------------------- */
    const rngBase = boxDock.querySelector('#olsedur-rng-base');
    const valBase = boxDock.querySelector('#olsedur-val-base');
    const rngLayer = boxDock.querySelector('#olsedur-rng-layer');
    const valLayer = boxDock.querySelector('#olsedur-val-layer');
    const selLayer = boxDock.querySelector('#olsedur-sel-layer');
    let listaOverlaysCache = [];

    function atualizarListaCamadasOpacidade() {
      const atual = selLayer.value;
      const { overlays } = listarCamadasDoMapa();
      listaOverlaysCache = overlays;
      selLayer.innerHTML = '<option value="__ALL__">Aplicar em todas as camadas (' + overlays.length + ')</option>';
      overlays.forEach(function (o, idx) {
        const opt = document.createElement('option');
        opt.value = String(idx);
        opt.textContent = o.title;
        selLayer.appendChild(opt);
      });
      if (atual && selLayer.querySelector('option[value="' + atual + '"]')) {
        selLayer.value = atual;
      }
    }

    atualizarListaCamadasOpacidade();

    rngBase.addEventListener('input', function () {
      const pct = Number(rngBase.value);
      valBase.textContent = pct + '%';
      const op = pct / 100;
      const { baseMaps } = listarCamadasDoMapa();
      baseMaps.forEach(function (b) { b.layer.setOpacity(op); });
    });

    selLayer.addEventListener('change', function () {
      if (selLayer.value === '__ALL__') return;
      const item = listaOverlaysCache[Number(selLayer.value)];
      if (item && item.layer) {
        const opAtual = Math.round((item.layer.getOpacity() || 1) * 100);
        rngLayer.value = opAtual;
        valLayer.textContent = opAtual + '%';
      }
    });

    rngLayer.addEventListener('input', function () {
      const pct = Number(rngLayer.value);
      valLayer.textContent = pct + '%';
      const op = pct / 100;
      if (selLayer.value === '__ALL__') {
        const { overlays } = listarCamadasDoMapa();
        overlays.forEach(function (o) { o.layer.setOpacity(op); });
      } else {
        const item = listaOverlaysCache[Number(selLayer.value)];
        if (item && item.layer) item.layer.setOpacity(op);
      }
    });

    /* ----------------------------------------------------------------------
       11. DESENHO LIVRE + IMPORTAÇÃO E EXPORTAÇÃO (KML E GEOJSON)
       ---------------------------------------------------------------------- */
    const btnDrawPt = boxDock.querySelector('#olsedur-draw-pt');
    const btnDrawLn = boxDock.querySelector('#olsedur-draw-ln');
    const btnDrawPg = boxDock.querySelector('#olsedur-draw-pg');
    const fileIn = boxDock.querySelector('#olsedur-file-in');
    const btnImp = boxDock.querySelector('#olsedur-btn-imp');
    const btnExpGj = boxDock.querySelector('#olsedur-exp-gj');
    const btnExpKml = boxDock.querySelector('#olsedur-exp-kml');
    const btnGeoVis = boxDock.querySelector('#olsedur-geo-vis');
    const btnGeoClear = boxDock.querySelector('#olsedur-geo-clear');
    const geoSt = boxDock.querySelector('#olsedur-geo-st');

    function setGeoStatus(msg) {
      geoSt.textContent = msg;
      geoSt.style.display = 'block';
    }

    function iniciarDesenho(tipo, btn) {
      const jaAtivo = btn.classList.contains('olsedur-btn-active');
      desligarReguaNativaSeAtiva();
      desativarInteracaoDesenho();
      if (jaAtivo) return;

      btn.classList.add('olsedur-btn-active');
      interacaoAtiva = new ol.interaction.Draw({
        source: srcUsuario,
        type: tipo
      });
      map.addInteraction(interacaoAtiva);

      interacaoAtiva.on('drawend', function (evt) {
        const nome = prompt('Nome opcional para a feição desenhada:', '') || 'Feição desenhada';
        evt.feature.set('name', nome);
        setGeoStatus('Feição "' + nome + '" adicionada.');
      });
    }

    btnDrawPt.addEventListener('click', function () { iniciarDesenho('Point', btnDrawPt); });
    btnDrawLn.addEventListener('click', function () { iniciarDesenho('LineString', btnDrawLn); });
    btnDrawPg.addEventListener('click', function () { iniciarDesenho('Polygon', btnDrawPg); });

    btnImp.addEventListener('click', function () { fileIn.click(); });

    const fmtGeoJSON = new ol.format.GeoJSON();
    const fmtKML = new ol.format.KML({ extractStyles: false });

    fileIn.addEventListener('change', function (e) {
      const arquivos = Array.from(e.target.files || []);
      if (!arquivos.length) return;

      let total = 0;
      let proc = 0;

      arquivos.forEach(function (arq) {
        const reader = new FileReader();
        reader.onload = function (ev) {
          try {
            const texto = ev.target.result;
            const nomeLower = arq.name.toLowerCase();
            const opts = { dataProjection: 'EPSG:4326', featureProjection: mapProj };
            const feats = nomeLower.endsWith('.kml')
              ? fmtKML.readFeatures(texto, opts)
              : fmtGeoJSON.readFeatures(texto, opts);

            if (feats && feats.length) {
              srcUsuario.addFeatures(feats);
              total += feats.length;
            }
          } catch (err) {
            console.error('Erro ao importar', arq.name, err);
            setGeoStatus('Erro ao ler ' + arq.name + '. Verifique o formato.');
          }
          proc++;
          if (proc === arquivos.length && total > 0) {
            const ext = srcUsuario.getExtent();
            if (ext && !ol.extent.isEmpty(ext)) {
              map.getView().fit(ext, { maxZoom: 18, padding: [50, 50, 50, 50], duration: 450 });
            }
            setGeoStatus(total + ' feição(ões) importada(s) com sucesso.');
          }
        };
        reader.readAsText(arq, 'UTF-8');
      });

      fileIn.value = '';
    });

    btnExpGj.addEventListener('click', function () {
      const feats = srcUsuario.getFeatures();
      if (!feats.length) {
        setGeoStatus('Desenhe ou importe feições antes de exportar.');
        return;
      }
      const str = fmtGeoJSON.writeFeatures(feats, {
        dataProjection: 'EPSG:4326',
        featureProjection: mapProj
      });
      baixarArquivo(str, 'cadastro_areas_feicoes_sedur.geojson', 'application/geo+json;charset=utf-8');
      setGeoStatus('GeoJSON exportado (' + feats.length + ' feição(ões)).');
    });

    btnExpKml.addEventListener('click', function () {
      const feats = srcUsuario.getFeatures();
      if (!feats.length) {
        setGeoStatus('Desenhe ou importe feições antes de exportar.');
        return;
      }
      const str = fmtKML.writeFeatures(feats, {
        dataProjection: 'EPSG:4326',
        featureProjection: mapProj
      });
      baixarArquivo(str, 'cadastro_areas_feicoes_sedur.kml', 'application/vnd.google-earth.kml+xml;charset=utf-8');
      setGeoStatus('KML exportado (' + feats.length + ' feição(ões)).');
    });

    btnGeoVis.addEventListener('click', function () {
      const vis = !lyrUsuario.getVisible();
      lyrUsuario.setVisible(vis);
      btnGeoVis.textContent = vis ? 'Ocultar camada' : 'Mostrar camada';
    });

    btnGeoClear.addEventListener('click', function () {
      if (!srcUsuario.getFeatures().length) return;
      if (confirm('Deseja remover todas as feições desenhadas e importadas?')) {
        desativarInteracaoDesenho();
        srcUsuario.clear();
        setGeoStatus('Camada do usuário limpa.');
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciarFerramentas);
  } else {
    iniciarFerramentas();
  }
})();
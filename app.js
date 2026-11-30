/* Lógica del calendario. No hace falta tocar este archivo: el contenido está en dias.js */
(function () {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const params = new URLSearchParams(location.search);
  const modoPrueba = !!CONFIG.clavePrueba && params.get('prueba') === CONFIG.clavePrueba;
  const CLAVE = 'adviento-' + CONFIG.anio;
  const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Orden "desordenado" de las casillas, como en los calendarios de verdad
  const ORDEN = [14, 3, 22, 8, 1, 17, 11, 24, 5, 19, 9, 2, 16, 7, 21, 12, 4, 23, 10, 15, 6, 20, 13, 18];
  const ANCHAS = [1, 3, 6, 8, 12, 15, 17, 20, 13];
  const PAPELES = [0, 1, 3, 2, 6, 4, 7, 5];
  const ICONOS = { carta: '💌', foto: '📸', cancion: '🎵', video: '🎬', vale: '🎟️', quiz: '❓', memory: '🧩', pista: '🗺️', regalo: '🎁' };
  const BURLAS = [
    '¡Eh! Nada de trampas 😏',
    'Paciencia, mi amor… 🎄',
    'Cerrado con lazo de Papá Noel 🎀',
    'Los elfos dicen que todavía no 🧝',
    'Buen intento 😘',
    'Ni lo intentes 🙈',
  ];

  /* ---------- Guardado (con try/catch por si el navegador lo bloquea) ---------- */
  const guardado = {
    leer(k, def) {
      try { const v = localStorage.getItem(CLAVE + '-' + k); return v === null ? def : JSON.parse(v); } catch (e) { return def; }
    },
    escribir(k, v) {
      if (modoPrueba && k !== 'dentro' && k !== 'sonido') return; // en modo prueba no se guarda lo abierto
      try { localStorage.setItem(CLAVE + '-' + k, JSON.stringify(v)); } catch (e) { /* nada */ }
    },
  };

  /* ---------- Fechas ---------- */
  function hoy() {
    if (modoPrueba && params.has('hoy')) {
      const d = parseInt(params.get('hoy'), 10) || 0;
      return d <= 0 ? { y: CONFIG.anio, m: 11, d: 30 } : { y: CONFIG.anio, m: 12, d: Math.min(d, 31) };
    }
    const partes = new Intl.DateTimeFormat('en-CA', {
      timeZone: CONFIG.zonaHoraria, year: 'numeric', month: '2-digit', day: '2-digit',
    }).formatToParts(new Date());
    const p = (t) => +partes.find((x) => x.type === t).value;
    return { y: p('year'), m: p('month'), d: p('day') };
  }
  function segundosHastaMedianoche() {
    const partes = new Intl.DateTimeFormat('en-GB', {
      timeZone: CONFIG.zonaHoraria, hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
    }).formatToParts(new Date());
    const p = (t) => +partes.find((x) => x.type === t).value;
    return Math.max(0, 86400 - ((p('hour') % 24) * 3600 + p('minute') * 60 + p('second')));
  }
  function diasEntre(a, b) {
    return Math.round((Date.UTC(b.y, b.m - 1, b.d) - Date.UTC(a.y, a.m - 1, a.d)) / 86400000);
  }
  function ultimoDiaAbierto() {
    if (modoPrueba && !params.has('hoy')) return 24;
    const h = hoy();
    if (h.y > CONFIG.anio) return 24;
    if (h.y < CONFIG.anio || h.m < 12) return 0;
    return Math.min(h.d, 24);
  }
  const faltanPara = (dia) => diasEntre(hoy(), { y: CONFIG.anio, m: 12, d: dia });
  const plural = (n, uno, varios) => n + ' ' + (n === 1 ? uno : varios);

  /* ---------- Utilidades ---------- */
  function escapar(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function diasJuntos() {
    if (!CONFIG.aniversario) return '';
    const [y, m, d] = CONFIG.aniversario.split('-').map(Number);
    return diasEntre({ y, m, d }, hoy()).toLocaleString('es-ES');
  }
  function parrafos(texto) {
    if (!texto) return '';
    texto = String(texto).replace(/\{diasJuntos\}/g, diasJuntos());
    return texto.split(/\n\s*\n/).map((p) => '<p>' + escapar(p).replace(/\n/g, '<br>') + '</p>').join('');
  }
  const normalizar = (s) => String(s || '').replace(/\s+/g, '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const esImagen = (s) => /\.(jpe?g|png|webp|gif|avif)$/i.test(s || '');
  function barajar(a) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  function reanimar(el, clase) { el.classList.remove(clase); void el.offsetWidth; el.classList.add(clase); }
  const centro = (el, fy = 0.5) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * fy]; };

  let temporizadorAviso;
  function aviso(texto) {
    const el = $('#aviso');
    el.textContent = texto;
    el.classList.add('visible');
    clearTimeout(temporizadorAviso);
    temporizadorAviso = setTimeout(() => el.classList.remove('visible'), 2800);
  }

  /* ---------- Sonidos (campanitas generadas, sin archivos) ---------- */
  const audio = { ctx: null, on: guardado.leer('sonido', true) };
  function sonar(tipo) {
    if (!audio.on) return;
    try {
      audio.ctx = audio.ctx || new (window.AudioContext || window.webkitAudioContext)();
      const ctx = audio.ctx;
      if (ctx.state === 'suspended') ctx.resume();
      const notas = {
        abrir: [1046.5, 1318.5, 1568, 2093],
        magia: [784, 988, 1175, 1568, 1976, 2349],
        tic: [1568],
        bien: [1318.5, 1760],
        error: [233, 196],
      }[tipo] || [1046.5];
      const paso = tipo === 'magia' ? 0.07 : tipo === 'error' ? 0.13 : 0.09;
      const dur = tipo === 'error' ? 0.3 : 1.4;
      notas.forEach((f, i) => {
        const t0 = ctx.currentTime + i * paso;
        [[1, tipo === 'error' ? 0.07 : 0.1], [2.01, 0.025]].forEach(([mult, vol]) => {
          const o = ctx.createOscillator(), g = ctx.createGain();
          o.type = tipo === 'error' ? 'triangle' : 'sine';
          o.frequency.value = f * mult;
          g.gain.setValueAtTime(0.0001, t0);
          g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
          g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
          o.connect(g).connect(ctx.destination);
          o.start(t0); o.stop(t0 + dur + 0.05);
        });
      });
    } catch (e) { /* sin sonido */ }
  }
  function pintarBotonSonido() {
    const b = $('#sonido');
    b.textContent = audio.on ? '🔔' : '🔕';
    b.setAttribute('aria-pressed', String(audio.on));
    b.setAttribute('aria-label', audio.on ? 'Silenciar sonidos' : 'Activar sonidos');
  }
  $('#sonido').addEventListener('click', () => {
    audio.on = !audio.on; guardado.escribir('sonido', audio.on); pintarBotonSonido(); sonar('tic');
  });

  /* ---------- Efectos: confeti, chispas y fuegos ---------- */
  const fx = (() => {
    const c = $('#efectos'), ctx = c.getContext('2d');
    let piezas = [], activo = false, w = 0, h = 0;
    const COLORES = ['#e8c170', '#f7e3b0', '#c9973f', '#c23a50', '#2f8a63', '#ffffff'];
    function ajustar() {
      const e = Math.min(window.devicePixelRatio || 1, 2);
      w = innerWidth; h = innerHeight; c.width = w * e; c.height = h * e; ctx.setTransform(e, 0, 0, e, 0, 0);
    }
    ajustar(); addEventListener('resize', ajustar);
    function estrella(x, y, r) {
      ctx.beginPath();
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr = i % 2 ? r * 0.32 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
      ctx.closePath(); ctx.fill();
    }
    function bucle() {
      ctx.clearRect(0, 0, w, h);
      piezas = piezas.filter((p) => p.vida-- > 0 && p.y < h + 40);
      for (const p of piezas) {
        p.vy += p.g; p.vx *= p.roce; p.vy *= p.roce; p.x += p.vx; p.y += p.vy; p.r += p.vr;
        ctx.globalAlpha = Math.min(1, p.vida / p.fade);
        if (p.tipo === 'confeti') {
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.scale(1, Math.cos(p.r * 2.5));
          ctx.fillStyle = p.col; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx.restore();
        } else {
          ctx.fillStyle = p.col; ctx.shadowColor = p.col; ctx.shadowBlur = 10;
          estrella(p.x, p.y, p.s * (0.7 + 0.3 * Math.sin(p.vida * 0.5)));
          ctx.shadowBlur = 0;
        }
      }
      ctx.globalAlpha = 1;
      if (piezas.length) requestAnimationFrame(bucle);
      else { activo = false; ctx.clearRect(0, 0, w, h); }
    }
    const arrancar = () => { if (!activo) { activo = true; requestAnimationFrame(bucle); } };
    return {
      confeti(x = w / 2, y = h * 0.4, n = 150) {
        if (reducido) return;
        for (let i = 0; i < n; i++) {
          piezas.push({ tipo: 'confeti', x: x + (Math.random() - 0.5) * 60, y, vx: (Math.random() - 0.5) * 16, vy: -Math.random() * 15 - 4,
            g: 0.3, roce: 0.99, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, s: Math.random() * 6 + 6,
            col: COLORES[i % COLORES.length], vida: 180, fade: 50 });
        }
        arrancar();
      },
      chispas(x, y, n = 18, fuerza = 5) {
        if (reducido) return;
        for (let i = 0; i < n; i++) {
          const a = Math.random() * Math.PI * 2, v = Math.random() * fuerza + 0.8;
          piezas.push({ tipo: 'chispa', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1, g: 0.05, roce: 0.96, r: 0, vr: 0,
            s: Math.random() * 3 + 2, col: Math.random() < 0.7 ? '#f7e3b0' : '#ffffff', vida: 55 + Math.random() * 45, fade: 40 });
        }
        arrancar();
      },
      fuegos() {
        if (reducido) return;
        [0, 500, 950, 1400, 1900].forEach((t, i) => setTimeout(() => {
          const x = w * (0.18 + Math.random() * 0.64), y = h * (0.15 + Math.random() * 0.25);
          const col = ['#f7e3b0', '#ff6b7f', '#6ee7b0', '#e8c170', '#9cc4ff'][i % 5];
          for (let k = 0; k < 70; k++) {
            const a = (k / 70) * Math.PI * 2, v = 3.5 + Math.random() * 2.5;
            piezas.push({ tipo: 'chispa', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 0.045, roce: 0.97, r: 0, vr: 0,
              s: 2.4, col, vida: 95, fade: 55 });
          }
          sonar('tic'); arrancar();
        }, t));
      },
    };
  })();
  // Chispitas doradas al tocar la pantalla
  document.addEventListener('pointerdown', (e) => { if (e.isPrimary) fx.chispas(e.clientX, e.clientY, 7, 2.5); }, { passive: true });

  /* ---------- Cielo: estrellas, estrellas fugaces y nieve ---------- */
  function cielo() {
    const c = $('#cielo-canvas'), ctx = c.getContext('2d');
    let w, h, estrellas = [], copos = [], fugaz = null, t = 0;
    function nuevoCopo(inicio) {
      const z = Math.random(), prof = z < 0.55 ? 0 : z < 0.9 ? 1 : 2;
      return { x: Math.random() * w, y: inicio ? Math.random() * h : -12, prof,
        r: [1, 1.8, 3.4][prof] * (0.7 + Math.random() * 0.6), v: [0.35, 0.7, 1.25][prof] * (0.8 + Math.random() * 0.4),
        o: Math.random() * Math.PI * 2, a: [0.45, 0.7, 0.8][prof] };
    }
    function ajustar() {
      const e = Math.min(window.devicePixelRatio || 1, 2);
      w = innerWidth; h = innerHeight; c.width = w * e; c.height = h * e; ctx.setTransform(e, 0, 0, e, 0, 0);
      estrellas = Array.from({ length: Math.min(230, Math.round((w * h) / 5500)) }, () => ({
        x: Math.random() * w, y: Math.random() * h * 0.72, r: Math.random() * 1.15 + 0.2,
        f: Math.random() * Math.PI * 2, v: Math.random() * 0.03 + 0.006 }));
      copos = Array.from({ length: Math.round((w * h) / (reducido ? 40000 : 9500)) }, () => nuevoCopo(true));
    }
    ajustar(); addEventListener('resize', ajustar);
    function paso() {
      t++;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#fff8e7';
      for (const s of estrellas) {
        ctx.globalAlpha = 0.3 + 0.7 * Math.abs(Math.sin(s.f + t * s.v));
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.283); ctx.fill();
      }
      if (!fugaz && !reducido && Math.random() < 0.003) {
        fugaz = { x: w * (0.1 + Math.random() * 0.6), y: h * Math.random() * 0.25, vx: 8 + Math.random() * 4, vy: 3 + Math.random() * 2, vida: 50 };
      }
      if (fugaz) {
        const f = fugaz, g = ctx.createLinearGradient(f.x, f.y, f.x - f.vx * 12, f.y - f.vy * 12);
        g.addColorStop(0, 'rgba(255,248,230,.95)'); g.addColorStop(1, 'rgba(255,248,230,0)');
        ctx.globalAlpha = Math.min(1, f.vida / 20); ctx.strokeStyle = g; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x - f.vx * 12, f.y - f.vy * 12); ctx.stroke();
        f.x += f.vx; f.y += f.vy; if (--f.vida <= 0) fugaz = null;
      }
      for (const p of copos) {
        p.y += p.v * (reducido ? 0.3 : 1); p.o += 0.012; p.x += Math.sin(p.o) * (0.2 + p.prof * 0.25);
        if (p.y > h + 12) Object.assign(p, nuevoCopo(false));
        ctx.globalAlpha = p.a;
        if (p.prof === 2) {
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 2);
          g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 2, 0, 6.283); ctx.fill();
          ctx.fillStyle = '#fff8e7';
        } else {
          ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill(); ctx.fillStyle = '#fff8e7';
        }
      }
      ctx.globalAlpha = 1;
      requestAnimationFrame(paso);
    }
    paso();
  }

  /* ---------- Paisaje nevado con pinos y una casita ---------- */
  function paisaje() {
    const W = 1200, H = 320;
    let semilla = 11;
    const rnd = () => { semilla = (semilla * 16807) % 2147483647; return (semilla - 1) / 2147483646; };
    const colina = (base, amp, fr, fase) => (x) => base - amp * (Math.sin(x * fr + fase) * 0.6 + Math.sin(x * fr * 2.3 + fase * 1.7) * 0.4);
    const camino = (f) => { let d = `M0 ${H} `; for (let x = 0; x <= W; x += 20) d += `L${x} ${f(x).toFixed(1)} `; return d + `L${W} ${H} Z`; };
    const pino = (x, y, s, col) => {
      const p = [[x, y - 2.6 * s], [x + 0.5 * s, y - 1.7 * s], [x + 0.25 * s, y - 1.7 * s], [x + 0.78 * s, y - 0.85 * s], [x + 0.4 * s, y - 0.85 * s],
        [x + 1.05 * s, y], [x - 1.05 * s, y], [x - 0.4 * s, y - 0.85 * s], [x - 0.78 * s, y - 0.85 * s], [x - 0.25 * s, y - 1.7 * s], [x - 0.5 * s, y - 1.7 * s]];
      return `<rect x="${(x - 0.12 * s).toFixed(1)}" y="${y.toFixed(1)}" width="${(0.24 * s).toFixed(1)}" height="${(0.35 * s).toFixed(1)}" fill="${col}"/>` +
        `<polygon points="${p.map((q) => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' ')}" fill="${col}"/>`;
    };
    const lejos = colina(165, 30, 0.006, 1), medio = colina(215, 26, 0.0045, 3), cerca = colina(272, 16, 0.003, 5);
    let arbolesLejos = '', arbolesMedio = '', arbolesCerca = '';
    for (let i = 0; i < 34; i++) { const x = rnd() * W; arbolesLejos += pino(x, lejos(x) + 4, 7 + rnd() * 5, '#0f1a3c'); }
    for (let i = 0; i < 20; i++) { const x = rnd() * W; if (x > 830 && x < 960) continue; arbolesMedio += pino(x, medio(x) + 5, 11 + rnd() * 7, '#0b1530'); }
    [40, 95, 150, 1050, 1110, 1165].forEach((x) => { arbolesCerca += pino(x, cerca(x) + 8, 20 + rnd() * 12, '#081126'); });
    const cx = 895, cy = medio(cx) + 3;
    const casita = `
      <g>
        <circle cx="${cx}" cy="${cy - 14}" r="34" fill="url(#calido)"/>
        <rect x="${cx - 17}" y="${cy - 22}" width="34" height="24" fill="#141a33"/>
        <polygon points="${cx - 22},${cy - 21} ${cx},${cy - 40} ${cx + 22},${cy - 21}" fill="#dfe8f6"/>
        <rect x="${cx + 7}" y="${cy - 40}" width="5" height="11" fill="#141a33"/>
        <rect x="${cx - 11}" y="${cy - 15}" width="8" height="8" fill="#ffd27a"/>
        <rect x="${cx + 3}" y="${cy - 15}" width="8" height="8" fill="#ffd27a"/>
      </g>`;
    $('#paisaje').innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <defs>
          <linearGradient id="gLejos" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a3a6e"/><stop offset="1" stop-color="#16244a"/></linearGradient>
          <linearGradient id="gMedio" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a5f93"/><stop offset=".35" stop-color="#2a3b6a"/><stop offset="1" stop-color="#18264c"/></linearGradient>
          <linearGradient id="gCerca" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7f93c2"/><stop offset=".25" stop-color="#3d5288"/><stop offset="1" stop-color="#1a2852"/></linearGradient>
          <radialGradient id="calido"><stop offset="0" stop-color="#ffcf7a" stop-opacity=".55"/><stop offset="1" stop-color="#ffcf7a" stop-opacity="0"/></radialGradient>
        </defs>
        <path d="${camino(lejos)}" fill="url(#gLejos)"/>
        ${arbolesLejos}
        <path d="${camino(medio)}" fill="url(#gMedio)"/>
        ${casita}
        ${arbolesMedio}
        <path d="${camino(cerca)}" fill="url(#gCerca)"/>
        ${arbolesCerca}
      </svg>`;
  }

  /* ---------- Caja de regalo (HTML) ---------- */
  function cajaHTML(numero, icono, candado) {
    return '<span class="env">' +
      '<span class="luz"></span>' +
      '<span class="contenido">' + (icono || '') + '</span>' +
      '<span class="caja"><span class="cinta-h"></span></span>' +
      '<span class="tapa"><span class="lazo"><i></i></span></span>' +
      (numero != null ? '<span class="medalla">' + numero + '</span>' : '') +
      (candado ? '<span class="candado">🔒</span>' : '') +
      '</span>';
  }

  /* ---------- Portada ---------- */
  function iniciar() {
    document.title = 'Calendario de Adviento de ' + CONFIG.nombre + ' 🎄';
    $('#login-nombre').textContent = CONFIG.nombre;
    $('#sello-login').textContent = CONFIG.nombre.charAt(0);
    $('#login-pista').textContent = CONFIG.pistaContrasena || '';
    $('#titulo').textContent = CONFIG.nombre;
    $('#anio').textContent = CONFIG.anio;
    $('#firma').textContent = CONFIG.firma || '';
    paisaje();
    cielo();
    pintarBotonSonido();

    if (guardado.leer('dentro', false) || !CONFIG.contrasena) {
      mostrarCalendario();
      return;
    }
    $('#pantalla-login').classList.remove('oculto');
    $('#form-login').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = $('#input-clave');
      if (normalizar(input.value) === normalizar(CONFIG.contrasena)) {
        guardado.escribir('dentro', true);
        input.blur();
        sonar('magia');
        const inv = $('#invitacion');
        const [x, y] = centro($('#sello-login'));
        fx.chispas(x, y, 60, 7);
        inv.classList.add('abriendo');
        setTimeout(() => {
          $('#pantalla-login').classList.add('oculto');
          mostrarCalendario();
          fx.confeti(innerWidth / 2, innerHeight * 0.3, 180);
        }, 950);
      } else {
        $('#login-error').textContent = 'Mmm… esa no es 🙈';
        sonar('error');
        reanimar($('#invitacion'), 'sacudir');
        input.select();
      }
    });
  }

  /* ---------- Calendario ---------- */
  let ultimoPintado = -1;

  function mostrarCalendario() {
    $('#pantalla-calendario').classList.remove('oculto');
    $('#sonido').classList.remove('oculto');
    pintarCalendario(true);
    actualizarProxima();
    setInterval(() => {
      if (ultimoDiaAbierto() !== ultimoPintado) pintarCalendario(false);
      actualizarProxima();
    }, 1000);
    let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(pintarGuirnalda, 150); });
  }

  function pintarCalendario(entrada) {
    const hasta = ultimoDiaAbierto();
    ultimoPintado = hasta;
    const abiertos = guardado.leer('abiertos', []);
    const h = hoy();
    const cont = $('#calendario');
    cont.innerHTML = '';
    cont.classList.toggle('entrada', !!entrada);
    if (entrada) setTimeout(() => cont.classList.remove('entrada'), 2600);

    ORDEN.forEach((dia, i) => {
      const datos = DIAS[dia] || {};
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'regalo p' + PAPELES[i % PAPELES.length];
      b.style.setProperty('--i', i);
      if (dia === 24) b.classList.add('grande');
      else if (ANCHAS.includes(dia)) b.classList.add('ancha');
      b.dataset.dia = dia;

      const bloqueada = dia > hasta;
      const abierta = !bloqueada && abiertos.includes(dia);
      if (bloqueada) b.classList.add('bloqueada');
      if (abierta) b.classList.add('abierta');
      const esHoy = modoPrueba ? dia === hasta : (h.y === CONFIG.anio && h.m === 12 && dia === h.d);
      if (!bloqueada && !abierta && esHoy) b.classList.add('hoy');

      b.setAttribute('aria-label', 'Día ' + dia + (bloqueada ? ' (todavía cerrado)' : abierta ? ' (ya abierto)' : ''));
      b.innerHTML = cajaHTML(dia, ICONOS[datos.tipo] || '🎁', bloqueada);
      b.addEventListener('click', () => pulsarCasilla(b, dia));
      cont.appendChild(b);
    });
    pintarTextos();
    pintarGuirnalda();
  }

  function pintarTextos() {
    const hasta = ultimoDiaAbierto();
    const abiertos = guardado.leer('abiertos', []);
    const h = hoy();
    let estado;
    if (hasta === 0) {
      const n = faltanPara(1);
      estado = n > 1 ? 'Tu calendario se abre en ' + plural(n, 'día', 'días') + ' ✨' : '¡Esta noche se abre la primera casilla! ✨';
    } else if (hasta >= 24 && (h.m !== 12 || h.d > 24)) {
      estado = '¡Feliz Navidad! 🎅 Puedes volver a abrir todas las casillas';
    } else if (abiertos.includes(hasta)) {
      estado = 'Ya has abierto la de hoy. ¡Vuelve mañana! 💫';
    } else {
      estado = 'Hoy toca abrir la casilla ' + hasta + ' 🎁';
    }
    if (modoPrueba) estado = '🧪 Modo prueba · ' + estado;
    $('#estado').textContent = estado;

    const n = diasEntre(h, { y: CONFIG.anio, m: 12, d: 25 });
    $('#cuenta-navidad').textContent =
      n > 1 ? '🎄 Faltan ' + n + ' días para Navidad' :
      n === 1 ? '🎄 ¡Mañana es Navidad!' :
      n === 0 ? '🎅 ¡Feliz Navidad!' : '❤️ Gracias por este diciembre';
  }

  function actualizarProxima() {
    const el = $('#proxima');
    const sig = ultimoDiaAbierto() + 1;
    if (modoPrueba || sig > 24 || faltanPara(sig) !== 1) { el.hidden = true; return; }
    const s = segundosHastaMedianoche();
    const dos = (n) => String(n).padStart(2, '0');
    el.hidden = false;
    el.innerHTML = 'La casilla <b>' + sig + '</b> se abre en <span class="reloj">' +
      dos(Math.floor(s / 3600)) + ':' + dos(Math.floor((s % 3600) / 60)) + ':' + dos(s % 60) + '</span>';
  }

  /* ---------- Guirnalda: una luz por cada casilla abierta ---------- */
  function pintarGuirnalda() {
    const cont = $('#guirnalda');
    const W = Math.max(280, cont.clientWidth || 320), H = 64, n = 24, pad = 8;
    const abiertos = guardado.leer('abiertos', []).filter((d) => d <= ultimoDiaAbierto());
    const tramos = W < 520 ? 3 : 4;
    const y = (t) => 8 + 28 * Math.sin(Math.PI * ((t * tramos) % 1));
    let d = '';
    for (let i = 0; i <= 200; i++) { const t = i / 200; d += (i ? 'L' : 'M') + (pad + t * (W - 2 * pad)).toFixed(1) + ' ' + y(t).toFixed(1) + ' '; }
    const colores = ['#ffcf5a', '#ff5d6c', '#5be0a0', '#7fb2ff', '#ff9de2'];
    let bombillas = '';
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, x = pad + t * (W - 2 * pad), yy = y(t), on = abiertos.includes(i + 1), col = colores[i % colores.length];
      bombillas +=
        '<g class="bombilla' + (on ? ' on' : '') + '" transform="translate(' + x.toFixed(1) + ' ' + yy.toFixed(1) + ') rotate(' + (i % 2 ? 9 : -9) + ')" style="animation-delay:' + ((i * 0.37) % 3).toFixed(2) + 's">' +
        (on ? '<circle cy="11" r="11" fill="' + col + '" opacity=".45" filter="url(#halo)"/>' : '') +
        '<rect x="-2.6" y="-1" width="5.2" height="5" rx="1.2" fill="#56607f"/>' +
        '<ellipse cy="10.5" rx="4.4" ry="6.6" fill="' + (on ? col : '#3a4363') + '"/>' +
        (on ? '<ellipse cx="-1.4" cy="8.4" rx="1.2" ry="2.2" fill="#fff" opacity=".75"/>' : '') +
        '</g>';
    }
    cont.innerHTML = '<svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true">' +
      '<defs><filter id="halo" x="-150%" y="-150%" width="400%" height="400%"><feGaussianBlur stdDeviation="4.5"/></filter></defs>' +
      '<path d="' + d + '" fill="none" stroke="#56607f" stroke-width="1.5"/>' + bombillas + '</svg>';
    const on = abiertos.length;
    $('#luces').textContent = on === 0 ? 'Cada regalo que abras encenderá una luz ✨' :
      on >= 24 ? '¡Todas las luces encendidas! 🎄' : on + ' de 24 luces encendidas';
  }

  function pulsarCasilla(boton, dia) {
    if (boton.classList.contains('abriendo')) return;
    if (dia > ultimoDiaAbierto()) {
      reanimar(boton, 'sacudir');
      sonar('error');
      const n = faltanPara(dia);
      aviso(BURLAS[Math.floor(Math.random() * BURLAS.length)] + ' Faltan ' + plural(n, 'día', 'días') + '.');
      return;
    }
    if (boton.classList.contains('abierta')) { sonar('tic'); abrirModal(dia, false); return; }

    const abiertos = guardado.leer('abiertos', []);
    if (!abiertos.includes(dia)) { abiertos.push(dia); guardado.escribir('abiertos', abiertos); }
    boton.classList.remove('hoy');
    boton.classList.add('abriendo');
    sonar('abrir');
    setTimeout(() => { const [x, y] = centro(boton, 0.3); fx.chispas(x, y, 34, 6); }, 420);
    setTimeout(() => {
      boton.classList.remove('abriendo');
      boton.classList.add('abierta');
      pintarTextos();
      pintarGuirnalda();
      abrirModal(dia, true);
    }, 1050);
  }

  /* ---------- Ventana de cada día ---------- */
  const modal = $('#modal');
  let ultimoFoco = null;

  function abrirModal(dia, primeraVez) {
    const datos = DIAS[dia] || { tipo: 'carta', titulo: 'Día ' + dia, texto: '' };
    ultimoFoco = document.activeElement;
    $('#modal-sello').textContent = dia;
    $('#modal-dia').textContent = dia + ' de diciembre';
    const cont = $('#modal-contenido');
    cont.innerHTML = '<h2>' + escapar(datos.titulo || '') + '</h2><div class="separador">✦</div>';
    const zona = document.createElement('div');
    cont.appendChild(zona);
    modal.classList.remove('oculto');
    $('#tarjeta-interior').scrollTop = 0;
    document.body.style.overflow = 'hidden';
    (TIPOS[datos.tipo] || TIPOS.carta)(datos, zona, dia);
    $('#cerrar').focus({ preventScroll: true });
    if (primeraVez) {
      fx.confeti();
      if (dia === 24) setTimeout(fx.fuegos, 400);
    }
  }

  function cerrarModal() {
    modal.classList.add('oculto');
    $('#modal-contenido').innerHTML = ''; // para que paren vídeos y canciones
    document.body.style.overflow = '';
    if (ultimoFoco) ultimoFoco.focus({ preventScroll: true });
  }
  $('#cerrar').addEventListener('click', cerrarModal);
  modal.addEventListener('click', (e) => { if (e.target === modal) cerrarModal(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !modal.classList.contains('oculto')) cerrarModal(); });

  // Los huecos de "aquí irá…" solo los ves tú en modo prueba; ella no ve nada
  function hueco(icono, texto) {
    if (!modoPrueba) return '';
    return '<div class="media"><div class="hueco"><div><span>' + icono + '</span>' + escapar(texto) + '</div></div></div>';
  }
  function premio(texto) {
    const el = document.createElement('div');
    el.className = 'premio texto';
    el.innerHTML = '<strong>✦ Premio ✦</strong>' + parrafos(texto);
    return el;
  }
  // Si una foto no existe, se quita sin dejar nada roto (en modo prueba muestra el aviso)
  window.fotoFallida = function (img) {
    const caja = img.closest('.polaroid');
    if (caja) caja.outerHTML = hueco('📸', 'Falta la foto: ' + img.getAttribute('src'));
  };
  function idYoutube(url) {
    if (!url) return '';
    const m = String(url).match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/);
    return m ? m[1] : (/^[\w-]{11}$/.test(url) ? url : '');
  }
  function embedSpotify(url) {
    const m = String(url || '').match(/open\.spotify\.com\/(?:intl-\w+\/)?(track|album|playlist|episode)\/(\w+)/);
    return m ? 'https://open.spotify.com/embed/' + m[1] + '/' + m[2] : '';
  }

  const TIPOS = {
    carta(d, z) {
      z.innerHTML = '<div class="carta texto aparecer">' + parrafos(d.texto) + '</div>';
    },

    foto(d, z) {
      z.innerHTML =
        (d.imagen
          ? '<div class="polaroid"><img src="' + escapar(d.imagen) + '" alt="' + escapar(d.titulo || 'Foto') + '" onerror="fotoFallida(this)"></div>'
          : hueco('📸', 'Aquí irá vuestra foto')) +
        '<div class="texto aparecer">' + parrafos(d.texto) + '</div>';
    },

    cancion(d, z) {
      const sp = embedSpotify(d.spotify);
      const yt = idYoutube(d.youtube);
      let media = null;
      if (sp) media = '<iframe src="' + sp + '" height="152" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy" title="Canción"></iframe>';
      else if (yt) media = '<iframe src="https://www.youtube-nocookie.com/embed/' + yt + '" style="aspect-ratio:16/9" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen title="Canción"></iframe>';
      z.innerHTML = (media ? '<div class="media">' + media + '</div>' : hueco('🎵', 'Aquí irá vuestra canción')) +
        '<div class="texto aparecer">' + parrafos(d.texto) + '</div>';
    },

    video(d, z) {
      const yt = idYoutube(d.youtube);
      let media = null;
      if (yt) media = '<iframe src="https://www.youtube-nocookie.com/embed/' + yt + '" style="aspect-ratio:16/9" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen title="Vídeo"></iframe>';
      else if (d.archivo) media = '<video src="' + escapar(d.archivo) + '" controls playsinline></video>';
      z.innerHTML = (media ? '<div class="media">' + media + '</div>' : hueco('🎬', 'Aquí irá el vídeo')) +
        '<div class="texto aparecer">' + parrafos(d.texto) + '</div>';
    },

    vale(d, z, dia) {
      z.innerHTML =
        '<div class="rasca"><div class="vale">' +
        '<div class="vale-etiqueta">✦ VALE POR ✦</div>' +
        '<div class="vale-texto">' + escapar(d.vale) + '</div>' +
        '<p class="vale-cond">' + escapar(d.condiciones || '') + '</p>' +
        '</div><canvas></canvas></div><p class="ayuda">Rasca el boleto dorado con el dedo ✨</p>';
      const rascados = guardado.leer('rascados', []);
      const canvas = z.querySelector('canvas');
      const ayuda = z.querySelector('.ayuda');
      if (rascados.includes(dia)) { canvas.remove(); ayuda.textContent = 'Guárdalo bien, que es canjeable 😉'; return; }

      requestAnimationFrame(() => {
        const r = canvas.getBoundingClientRect();
        const escala = window.devicePixelRatio || 1;
        canvas.width = r.width * escala; canvas.height = r.height * escala;
        const ctx = canvas.getContext('2d');
        ctx.scale(escala, escala);
        const g = ctx.createLinearGradient(0, 0, r.width, r.height);
        g.addColorStop(0, '#c9973f'); g.addColorStop(0.3, '#f7e3b0'); g.addColorStop(0.5, '#d9a74a');
        g.addColorStop(0.7, '#fff2c9'); g.addColorStop(1, '#b8862e');
        ctx.fillStyle = g; ctx.fillRect(0, 0, r.width, r.height);
        for (let i = 0; i < 90; i++) { // purpurina
          ctx.fillStyle = 'rgba(255,255,255,' + (Math.random() * 0.6) + ')';
          const s = Math.random() * 2 + 0.5;
          ctx.fillRect(Math.random() * r.width, Math.random() * r.height, s, s);
        }
        ctx.fillStyle = 'rgba(90,18,32,.85)';
        ctx.font = '700 15px "DM Sans", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('✦  R A S C A   A Q U Í  ✦', r.width / 2, r.height / 2);
        ctx.globalCompositeOperation = 'destination-out';

        let rascando = false, movimientos = 0, terminado = false, anterior = null;
        const pos = (e) => { const b = canvas.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
        const comprobar = () => {
          if (terminado) return;
          const px = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
          let vacios = 0, total = 0;
          for (let i = 3; i < px.length; i += 64) { total++; if (px[i] === 0) vacios++; }
          if (vacios / total > 0.5) {
            terminado = true;
            canvas.style.opacity = '0';
            setTimeout(() => canvas.remove(), 700);
            ayuda.textContent = 'Guárdalo bien, que es canjeable 😉';
            const lista = guardado.leer('rascados', []);
            if (!lista.includes(dia)) { lista.push(dia); guardado.escribir('rascados', lista); }
            sonar('magia');
            const [x, y] = centro(z.querySelector('.vale'));
            fx.chispas(x, y, 40, 6);
            fx.confeti();
          }
        };
        const rascar = (p) => {
          ctx.lineWidth = 46; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo((anterior || p).x, (anterior || p).y); ctx.lineTo(p.x, p.y); ctx.stroke();
          anterior = p;
          if (++movimientos % 8 === 0) comprobar();
        };
        canvas.addEventListener('pointerdown', (e) => { rascando = true; anterior = null; canvas.setPointerCapture(e.pointerId); rascar(pos(e)); });
        canvas.addEventListener('pointermove', (e) => { if (rascando) rascar(pos(e)); });
        const parar = () => { rascando = false; anterior = null; comprobar(); };
        canvas.addEventListener('pointerup', parar);
        canvas.addEventListener('pointercancel', parar);
      });
    },

    quiz(d, z) {
      const preguntas = d.preguntas || [];
      let i = 0, aciertos = 0;
      const puntos = () => '<div class="quiz-progreso">' + preguntas.map((_, k) =>
        '<span class="' + (k < i ? 'hecho' : k === i ? 'actual' : '') + '"></span>').join('') + '</div>';
      const pintar = () => {
        if (i >= preguntas.length) {
          z.innerHTML = '<p class="resultado aparecer">Has acertado ' + aciertos + ' de ' + preguntas.length + ' ' +
            (aciertos === preguntas.length ? '🏆' : aciertos > 0 ? '😊' : '🙈') + '</p>';
          z.appendChild(premio(d.premio));
          sonar('magia');
          fx.confeti();
          return;
        }
        const q = preguntas[i];
        z.innerHTML = puntos() + '<p class="quiz-pregunta aparecer">' + escapar(q.pregunta) + '</p><div class="opciones"></div>';
        const ops = z.querySelector('.opciones');
        q.opciones.forEach((op, k) => {
          const b = document.createElement('button');
          b.type = 'button'; b.className = 'opcion'; b.textContent = op;
          b.addEventListener('click', () => {
            ops.querySelectorAll('button').forEach((x) => (x.disabled = true));
            if (k === q.correcta) {
              aciertos++; b.classList.add('bien'); b.textContent += '  ✅'; sonar('bien');
              const [x, y] = centro(b); fx.chispas(x, y, 16, 4);
            } else {
              b.classList.add('mal'); b.textContent += '  ❌'; sonar('error');
              ops.children[q.correcta].classList.add('bien');
            }
            setTimeout(() => { i++; pintar(); }, 1300);
          });
          ops.appendChild(b);
        });
      };
      pintar();
    },

    memory(d, z) {
      const base = (d.cartas && d.cartas.length ? d.cartas : ['🎄', '⛄', '🎁', '❤️', '⭐', '🦌']).slice(0, 8);
      const mazo = barajar([...base, ...base]);
      z.innerHTML = '<div class="memory"></div><p class="contador">Intentos: 0</p>';
      const grid = z.querySelector('.memory');
      const contador = z.querySelector('.contador');
      let primera = null, bloqueo = false, parejas = 0, intentos = 0;

      mazo.forEach((valor) => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'carta-m'; b.dataset.valor = valor;
        b.setAttribute('aria-label', 'Carta');
        b.innerHTML = '<span class="caras"><span class="cara atras">✦</span><span class="cara frente">' +
          (esImagen(valor) ? '<img src="' + escapar(valor) + '" alt="">' : escapar(valor)) + '</span></span>';
        b.addEventListener('click', () => {
          if (bloqueo || b === primera || b.classList.contains('hecha')) return;
          b.classList.add('girada');
          sonar('tic');
          if (!primera) { primera = b; return; }
          intentos++; contador.textContent = 'Intentos: ' + intentos;
          if (primera.dataset.valor === b.dataset.valor) {
            primera.classList.add('hecha'); b.classList.add('hecha'); primera = null;
            sonar('bien');
            if (++parejas === base.length) {
              contador.textContent = '¡Todas las parejas en ' + intentos + ' intentos!';
              z.appendChild(premio(d.premio));
              sonar('magia');
              fx.confeti();
            }
          } else {
            bloqueo = true;
            const a = primera; primera = null;
            setTimeout(() => { a.classList.remove('girada'); b.classList.remove('girada'); bloqueo = false; }, 850);
          }
        });
        grid.appendChild(b);
      });
    },

    pista(d, z, dia) {
      const resueltas = guardado.leer('resueltas', []);
      z.innerHTML = '<p class="adivinanza aparecer">' + escapar(d.adivinanza).replace(/\n/g, '<br>') + '</p><div class="zona-respuesta"></div>';
      const zona = z.querySelector('.zona-respuesta');
      const resolver = () => {
        zona.innerHTML = '';
        const p = premio('');
        p.innerHTML = '<strong>✦ ¡Correcto! ✦</strong>' + parrafos(d.texto);
        zona.appendChild(p);
      };
      if (!d.solucion || resueltas.includes(dia)) { resolver(); return; }

      zona.innerHTML =
        '<form class="respuesta"><input placeholder="Tu respuesta…" aria-label="Respuesta"><button class="boton" type="submit">Probar</button></form>' +
        (d.pistaExtra ? '<button type="button" class="enlace">Necesito una pista 🥺</button>' : '');
      const form = zona.querySelector('form');
      const input = zona.querySelector('input');
      const extra = zona.querySelector('.enlace');
      if (extra) extra.addEventListener('click', () => { extra.outerHTML = '<p class="ayuda">💡 ' + escapar(d.pistaExtra) + '</p>'; });
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const r = normalizar(input.value);
        if (r && normalizar(d.solucion).split('|').some((s) => s && r.includes(s))) {
          const lista = guardado.leer('resueltas', []);
          if (!lista.includes(dia)) { lista.push(dia); guardado.escribir('resueltas', lista); }
          resolver(); sonar('magia'); fx.confeti();
        } else {
          reanimar(form, 'sacudir');
          sonar('error');
          aviso('Casi… ¡prueba otra vez! 🤔');
        }
      });
    },

    regalo(d, z) {
      z.innerHTML = '<button type="button" class="regalo regalo-grande p0" aria-label="Abrir el regalo">' + cajaHTML(null, '✨') + '</button>' +
        '<p class="ayuda">Toca el regalo para abrirlo</p>';
      const caja = z.querySelector('.regalo');
      caja.addEventListener('click', () => {
        caja.classList.add('abriendo');
        sonar('abrir');
        setTimeout(() => {
          const [x, y] = centro(caja, 0.3);
          fx.chispas(x, y, 50, 7);
          fx.confeti(x, y, 140);
        }, 450);
        setTimeout(() => {
          z.innerHTML = '<div class="carta texto aparecer">' + parrafos(d.texto) + '</div>';
          sonar('magia');
        }, 1150);
      }, { once: true });
    },
  };

  iniciar();
})();

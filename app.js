/* Lógica del calendario. No hace falta tocar este archivo: el contenido está en dias.js */
(function () {
  'use strict';

  const $ = (s) => document.querySelector(s);
  const params = new URLSearchParams(location.search);
  const modoPrueba = !!CONFIG.clavePrueba && params.get('prueba') === CONFIG.clavePrueba;
  const CLAVE = 'adviento-' + CONFIG.anio;

  // Orden "desordenado" de las casillas, como en los calendarios de verdad
  const ORDEN = [14, 3, 22, 8, 1, 17, 11, 24, 5, 19, 9, 2, 16, 7, 21, 12, 4, 23, 10, 15, 6, 20, 13, 18];
  const ANCHAS = [1, 3, 6, 8, 12, 15, 17, 20, 13];
  const ADORNOS = ['❄', '★', '✦', '❅', '✧', '❆'];
  const ICONOS = { carta: '💌', foto: '📸', cancion: '🎵', video: '🎬', vale: '🎟️', quiz: '❓', memory: '🧩', pista: '🗺️', regalo: '🎁' };
  const BURLAS = [
    '¡Eh! Nada de trampas 😏',
    'Paciencia, mi amor… 🎄',
    'Cerrada con llave de Papá Noel 🔒',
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
      if (modoPrueba && k !== 'dentro') return; // en modo prueba no se guarda nada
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

  let temporizadorAviso;
  function aviso(texto) {
    const el = $('#aviso');
    el.textContent = texto;
    el.classList.add('visible');
    clearTimeout(temporizadorAviso);
    temporizadorAviso = setTimeout(() => el.classList.remove('visible'), 2600);
  }

  /* ---------- Login ---------- */
  function iniciar() {
    document.title = 'Calendario de Adviento de ' + CONFIG.nombre + ' 🎄';
    $('#login-nombre').textContent = CONFIG.nombre;
    $('#login-pista').textContent = CONFIG.pistaContrasena || '';
    $('#titulo').textContent = CONFIG.nombre;
    $('#firma').textContent = CONFIG.firma || '';

    if (guardado.leer('dentro', false) || !CONFIG.contrasena) {
      mostrarCalendario();
    } else {
      $('#pantalla-login').classList.remove('oculto');
      $('#form-login').addEventListener('submit', (e) => {
        e.preventDefault();
        const input = $('#input-clave');
        if (normalizar(input.value) === normalizar(CONFIG.contrasena)) {
          guardado.escribir('dentro', true);
          $('#pantalla-login').classList.add('oculto');
          mostrarCalendario();
          confeti();
        } else {
          $('#login-error').textContent = 'Mmm… esa no es 🙈';
          const t = $('.tarjeta-login');
          t.classList.remove('sacudir'); void t.offsetWidth; t.classList.add('sacudir');
          input.select();
        }
      });
    }
    nieve();
  }

  /* ---------- Calendario ---------- */
  let ultimoPintado = -1;

  function mostrarCalendario() {
    $('#pantalla-calendario').classList.remove('oculto');
    pintarCalendario();
    // Comprueba cada minuto por si cambia el día con la web abierta
    setInterval(() => { if (ultimoDiaAbierto() !== ultimoPintado) pintarCalendario(); else pintarTextos(); }, 60000);
  }

  function pintarCalendario() {
    const hasta = ultimoDiaAbierto();
    ultimoPintado = hasta;
    const abiertos = guardado.leer('abiertos', []);
    const h = hoy();
    const cont = $('#calendario');
    cont.innerHTML = '';

    ORDEN.forEach((dia, i) => {
      const datos = DIAS[dia] || {};
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'casilla color-' + (i % 4);
      if (dia === 24) b.classList.add('grande');
      else if (ANCHAS.includes(dia)) b.classList.add('ancha');
      b.dataset.dia = dia;

      const bloqueada = dia > hasta;
      const abierta = !bloqueada && abiertos.includes(dia);
      if (bloqueada) b.classList.add('bloqueada');
      if (abierta) b.classList.add('abierta');
      if (!bloqueada && !abierta && h.m === 12 && h.y === CONFIG.anio && dia === h.d) b.classList.add('hoy');
      if (modoPrueba && !bloqueada && !abierta && dia === hasta) b.classList.add('hoy');

      b.setAttribute('aria-label', 'Día ' + dia + (bloqueada ? ' (todavía cerrado)' : abierta ? ' (ya abierto)' : ''));
      b.innerHTML =
        '<span class="interior">' + (ICONOS[datos.tipo] || '🎁') + '</span>' +
        '<span class="puerta"><span class="numero">' + dia + '</span>' +
        '<span class="adorno">' + ADORNOS[dia % ADORNOS.length] + '</span>' +
        (bloqueada ? '<span class="candado">🔒</span>' : '') + '</span>';
      b.addEventListener('click', () => pulsarCasilla(b, dia));
      cont.appendChild(b);
    });
    pintarTextos();
  }

  function pintarTextos() {
    const hasta = ultimoDiaAbierto();
    const abiertos = guardado.leer('abiertos', []);
    const h = hoy();
    let estado;
    if (hasta === 0) {
      const n = faltanPara(1);
      estado = n > 0 ? 'El calendario se abre en ' + plural(n, 'día', 'días') + ' ✨' : '¡Ya casi! ✨';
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

  function pulsarCasilla(boton, dia) {
    if (dia > ultimoDiaAbierto()) {
      boton.classList.remove('sacudir'); void boton.offsetWidth; boton.classList.add('sacudir');
      const n = faltanPara(dia);
      aviso(BURLAS[Math.floor(Math.random() * BURLAS.length)] + ' Faltan ' + plural(n, 'día', 'días') + '.');
      return;
    }
    const abiertos = guardado.leer('abiertos', []);
    if (boton.classList.contains('abierta')) { abrirModal(dia, false); return; }

    boton.classList.add('abriendo');
    boton.classList.remove('hoy');
    if (!abiertos.includes(dia)) { abiertos.push(dia); guardado.escribir('abiertos', abiertos); }
    setTimeout(() => {
      boton.classList.remove('abriendo');
      boton.classList.add('abierta');
      abrirModal(dia, true);
      pintarTextos();
    }, 650);
  }

  /* ---------- Ventana de cada día ---------- */
  const modal = $('#modal');
  let ultimoFoco = null;

  function abrirModal(dia, primeraVez) {
    const datos = DIAS[dia] || { tipo: 'carta', titulo: 'Día ' + dia, texto: '' };
    ultimoFoco = document.activeElement;
    $('#modal-dia').textContent = 'Día ' + dia + ' de diciembre';
    const cont = $('#modal-contenido');
    cont.innerHTML = '<h2>' + escapar(datos.titulo || '') + '</h2>';
    const zona = document.createElement('div');
    cont.appendChild(zona);
    modal.classList.remove('oculto');
    document.body.style.overflow = 'hidden';
    (TIPOS[datos.tipo] || TIPOS.carta)(datos, zona, dia);
    $('#cerrar').focus();
    if (primeraVez) confeti();
  }

  function cerrarModal() {
    modal.classList.add('oculto');
    $('#modal-contenido').innerHTML = ''; // para que paren vídeos y canciones
    document.body.style.overflow = '';
    if (ultimoFoco) ultimoFoco.focus();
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
    el.innerHTML = '<strong>🎉 ¡Premio!</strong>' + parrafos(texto);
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
      z.innerHTML = '<div class="carta texto">' + parrafos(d.texto) + '</div>';
    },

    foto(d, z) {
      z.innerHTML =
        (d.imagen
          ? '<div class="polaroid"><img src="' + escapar(d.imagen) + '" alt="' + escapar(d.titulo || 'Foto') + '" onerror="fotoFallida(this)"></div>'
          : hueco('📸', 'Aquí irá vuestra foto')) +
        '<div class="texto">' + parrafos(d.texto) + '</div>';
    },

    cancion(d, z) {
      const sp = embedSpotify(d.spotify);
      const yt = idYoutube(d.youtube);
      let media;
      if (sp) media = '<iframe src="' + sp + '" height="152" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy" title="Canción"></iframe>';
      else if (yt) media = '<iframe src="https://www.youtube-nocookie.com/embed/' + yt + '" style="aspect-ratio:16/9" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen title="Canción"></iframe>';
      else media = null;
      z.innerHTML = (media ? '<div class="media">' + media + '</div>' : hueco('🎵', 'Aquí irá vuestra canción')) +
        '<div class="texto">' + parrafos(d.texto) + '</div>';
    },

    video(d, z) {
      const yt = idYoutube(d.youtube);
      let media;
      if (yt) media = '<iframe src="https://www.youtube-nocookie.com/embed/' + yt + '" style="aspect-ratio:16/9" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen title="Vídeo"></iframe>';
      else if (d.archivo) media = '<video src="' + escapar(d.archivo) + '" controls playsinline></video>';
      else media = null;
      z.innerHTML = (media ? '<div class="media">' + media + '</div>' : hueco('🎬', 'Aquí irá el vídeo')) +
        '<div class="texto">' + parrafos(d.texto) + '</div>';
    },

    vale(d, z, dia) {
      z.innerHTML =
        '<div class="rasca"><div class="vale">' +
        '<div class="vale-etiqueta">VALE POR</div>' +
        '<div class="vale-texto">' + escapar(d.vale) + '</div>' +
        '<p class="vale-cond">' + escapar(d.condiciones || '') + '</p>' +
        '</div><canvas></canvas></div><p class="ayuda">Rasca con el dedo para descubrirlo ✨</p>';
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
        g.addColorStop(0, '#f6d98d'); g.addColorStop(.5, '#d9a441'); g.addColorStop(1, '#f3cd72');
        ctx.fillStyle = g; ctx.fillRect(0, 0, r.width, r.height);
        ctx.fillStyle = 'rgba(125,20,32,.85)';
        ctx.font = '800 20px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('✨ RASCA AQUÍ ✨', r.width / 2, r.height / 2);
        for (let i = 0; i < 40; i++) { // brillitos
          ctx.fillStyle = 'rgba(255,255,255,' + (Math.random() * .5) + ')';
          ctx.fillRect(Math.random() * r.width, Math.random() * r.height, 2, 2);
        }
        ctx.globalCompositeOperation = 'destination-out';

        let rascando = false, movimientos = 0, terminado = false, anterior = null;
        const pos = (e) => { const b = canvas.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
        const rascar = (p) => {
          ctx.lineWidth = 46; ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo((anterior || p).x, (anterior || p).y); ctx.lineTo(p.x, p.y); ctx.stroke();
          anterior = p;
          if (++movimientos % 8 === 0) comprobar();
        };
        const comprobar = () => {
          if (terminado) return;
          const px = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
          let vacios = 0, total = 0;
          for (let i = 3; i < px.length; i += 64) { total++; if (px[i] === 0) vacios++; }
          if (vacios / total > 0.5) {
            terminado = true;
            canvas.style.opacity = '0';
            setTimeout(() => canvas.remove(), 650);
            ayuda.textContent = 'Guárdalo bien, que es canjeable 😉';
            const lista = guardado.leer('rascados', []);
            if (!lista.includes(dia)) { lista.push(dia); guardado.escribir('rascados', lista); }
            confeti();
          }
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
      const pintar = () => {
        if (i >= preguntas.length) {
          z.innerHTML = '<p class="quiz-pregunta">Has acertado ' + aciertos + ' de ' + preguntas.length + ' ' +
            (aciertos === preguntas.length ? '🏆' : aciertos > 0 ? '😊' : '🙈') + '</p>';
          z.appendChild(premio(d.premio));
          confeti();
          return;
        }
        const q = preguntas[i];
        z.innerHTML =
          '<div class="quiz-progreso">Pregunta ' + (i + 1) + ' de ' + preguntas.length + '</div>' +
          '<p class="quiz-pregunta">' + escapar(q.pregunta) + '</p><div class="opciones"></div>';
        const ops = z.querySelector('.opciones');
        q.opciones.forEach((op, k) => {
          const b = document.createElement('button');
          b.type = 'button'; b.className = 'opcion'; b.textContent = op;
          b.addEventListener('click', () => {
            ops.querySelectorAll('button').forEach((x) => (x.disabled = true));
            if (k === q.correcta) { aciertos++; b.classList.add('bien'); b.textContent += '  ✅'; }
            else { b.classList.add('mal'); b.textContent += '  ❌'; ops.children[q.correcta].classList.add('bien'); }
            setTimeout(() => { i++; pintar(); }, 1200);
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
        b.innerHTML = '<span class="caras"><span class="cara atras">❄</span><span class="cara frente">' +
          (esImagen(valor) ? '<img src="' + escapar(valor) + '" alt="">' : escapar(valor)) + '</span></span>';
        b.addEventListener('click', () => {
          if (bloqueo || b === primera || b.classList.contains('hecha')) return;
          b.classList.add('girada');
          if (!primera) { primera = b; return; }
          intentos++; contador.textContent = 'Intentos: ' + intentos;
          if (primera.dataset.valor === b.dataset.valor) {
            primera.classList.add('hecha'); b.classList.add('hecha'); primera = null;
            if (++parejas === base.length) {
              contador.textContent = '¡Todas las parejas en ' + intentos + ' intentos!';
              z.appendChild(premio(d.premio));
              confeti();
            }
          } else {
            bloqueo = true;
            const a = primera; primera = null;
            setTimeout(() => { a.classList.remove('girada'); b.classList.remove('girada'); bloqueo = false; }, 800);
          }
        });
        grid.appendChild(b);
      });
    },

    pista(d, z, dia) {
      const resueltas = guardado.leer('resueltas', []);
      z.innerHTML = '<p class="adivinanza">' + escapar(d.adivinanza).replace(/\n/g, '<br>') + '</p><div class="zona-respuesta"></div>';
      const zona = z.querySelector('.zona-respuesta');
      const resolver = () => {
        zona.innerHTML = '';
        const p = premio(''); p.innerHTML = '<strong>🎉 ¡Correcto!</strong>' + parrafos(d.texto);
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
        if (r && normalizar(d.solucion).split('|').some((s) => r.includes(s.trim()))) {
          const lista = guardado.leer('resueltas', []);
          if (!lista.includes(dia)) { lista.push(dia); guardado.escribir('resueltas', lista); }
          resolver(); confeti();
        } else {
          form.classList.remove('sacudir'); void form.offsetWidth; form.classList.add('sacudir');
          aviso('Casi… ¡prueba otra vez! 🤔');
        }
      });
    },

    regalo(d, z) {
      z.innerHTML = '<button type="button" class="regalo-caja" aria-label="Abrir regalo">🎁</button><p class="ayuda">Toca el regalo para abrirlo</p><div class="zona-regalo"></div>';
      const caja = z.querySelector('.regalo-caja');
      caja.addEventListener('click', () => {
        caja.classList.add('abierto');
        setTimeout(() => {
          z.innerHTML = '<div class="carta texto">' + parrafos(d.texto) + '</div>';
          confeti(); setTimeout(confeti, 400);
        }, 450);
      }, { once: true });
    },
  };

  /* ---------- Nieve ---------- */
  function nieve() {
    const c = $('#nieve'), ctx = c.getContext('2d');
    const poco = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let copos = [], w, h;
    const ajustar = () => {
      const e = window.devicePixelRatio || 1;
      w = innerWidth; h = innerHeight;
      c.width = w * e; c.height = h * e; ctx.setTransform(e, 0, 0, e, 0, 0);
      const n = Math.round((w * h) / (poco ? 40000 : 11000));
      copos = Array.from({ length: n }, () => ({
        x: Math.random() * w, y: Math.random() * h, r: Math.random() * 2.4 + .6,
        v: Math.random() * .6 + .25, o: Math.random() * Math.PI * 2,
      }));
    };
    ajustar(); addEventListener('resize', ajustar);
    const paso = () => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(255,255,255,.8)';
      for (const f of copos) {
        f.y += f.v * (poco ? .3 : 1); f.o += .01; f.x += Math.sin(f.o) * .3;
        if (f.y > h + 5) { f.y = -5; f.x = Math.random() * w; }
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill();
      }
      requestAnimationFrame(paso);
    };
    paso();
  }

  /* ---------- Confeti ---------- */
  let piezas = [], animando = false;
  function confeti() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const c = $('#confeti'), ctx = c.getContext('2d');
    const e = window.devicePixelRatio || 1;
    c.width = innerWidth * e; c.height = innerHeight * e; ctx.setTransform(e, 0, 0, e, 0, 0);
    const colores = ['#e8b64c', '#f6d98d', '#c92a3a', '#2a8a5a', '#ffffff'];
    for (let i = 0; i < 140; i++) {
      piezas.push({
        x: innerWidth / 2 + (Math.random() - .5) * 80, y: innerHeight * .45,
        vx: (Math.random() - .5) * 14, vy: Math.random() * -14 - 4,
        g: .32, r: Math.random() * Math.PI, vr: (Math.random() - .5) * .3,
        s: Math.random() * 6 + 5, col: colores[i % colores.length], vida: 160,
      });
    }
    if (animando) return;
    animando = true;
    const paso = () => {
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      piezas = piezas.filter((p) => p.vida-- > 0 && p.y < innerHeight + 20);
      for (const p of piezas) {
        p.vy += p.g; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
        ctx.globalAlpha = Math.min(1, p.vida / 40);
        ctx.fillStyle = p.col; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
        ctx.restore();
      }
      if (piezas.length) requestAnimationFrame(paso);
      else { animando = false; ctx.clearRect(0, 0, innerWidth, innerHeight); }
    };
    paso();
  }

  iniciar();
})();

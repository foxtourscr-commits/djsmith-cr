/* =====================================================================
   DJ SMITH — comportamiento del sitio
   GSAP + ScrollTrigger + Lenis. Sin build, sin dependencias locales.
   ===================================================================== */
(function () {
  'use strict';

  var $  = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var CFG = window.SMITH_CONFIG || {};
  var tieneGSAP = typeof window.gsap !== 'undefined';
  var sonidoOk = false;   // lo fija el preloader segun como haya entrado
  if (tieneGSAP && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    // la barra de direcciones del movil cambia el alto y dispara resize:
    // sin esto, cada aparicion recalculaba el anclaje a media pagina
    ScrollTrigger.config({ ignoreMobileResize: true });
  }
  var suave = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var Lang = window.SmithLang || { get: function(){return 'es';}, T: function(){return '';},
                                   aplicar: function(){}, alternar: function(){}, alCambiar: function(){} };
  var T = function (k) { return Lang.T(k); };
  var tactil = window.matchMedia('(hover:none) and (pointer:coarse)').matches ||
               ('ontouchstart' in window && window.innerWidth < 1024);

  /* ------------------------------------------------------------------
     CONSENTIMIENTO (cookies de terceros)
     ------------------------------------------------------------------ */
  var Consent = (function () {
    var LLAVE = 'smith_consent_v1';
    var valor = null;
    try { valor = localStorage.getItem(LLAVE); } catch (e) { valor = null; }
    var sesion = false;              // permiso puntual, solo en esta visita

    function guardar(v) {
      valor = v;
      try { localStorage.setItem(LLAVE, v); } catch (e) {}
    }
    return {
      decidido: function () { return valor === 'todo' || valor === 'esencial'; },
      permitido: function () { return valor === 'todo' || sesion; },
      aceptar: function () { guardar('todo'); },
      rechazar: function () { guardar('esencial'); },
      permitirUnaVez: function () { sesion = true; }
    };
  })();

  function initCookies(alAceptar) {
    var caja = $('#cookies');
    if (!caja) return;

    function cerrar() {
      caja.classList.remove('is-in');
      setTimeout(function () { caja.hidden = true; }, 420);
    }
    function abrir() {
      caja.hidden = false;
      requestAnimationFrame(function () { caja.classList.add('is-in'); });
    }
    $('#cookiesOk').addEventListener('click', function () {
      Consent.aceptar(); cerrar(); if (alAceptar) alAceptar();
    });
    $('#cookiesNo').addEventListener('click', function () {
      Consent.rechazar(); cerrar();
    });
    var reabrir = $('#cookiesReopen');
    if (reabrir) reabrir.addEventListener('click', abrir);

    if (!Consent.decidido()) abrir();
  }

  /* ------------------------------------------------------------------
     SCROLL SUAVE
     ------------------------------------------------------------------ */
  function initScroll() {
    if (tactil) return null;
    if (!suave || typeof window.Lenis === 'undefined') return null;
    var lenis = new Lenis({ duration: 1.05, smoothWheel: true, touchMultiplier: 1.4 });
    if (window.ScrollTrigger) lenis.on('scroll', ScrollTrigger.update);
    if (tieneGSAP && gsap.ticker) {
      gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
      gsap.ticker.lagSmoothing(0);
    } else {
      (function raf(t) { lenis.raf(t); requestAnimationFrame(raf); })(0);
    }
    return lenis;
  }

  /* ------------------------------------------------------------------
     MIX DE ENTRADA (SoundCloud Widget API)
     ------------------------------------------------------------------ */
  var Mix = (function () {
    var widget = null, listo = false, sonando = false;
    var caja = $('#player'), frame = $('#scFrame'), btn = $('#playerBtn');

    function montar() {
      var mix = CFG.mixEntrada;
      if (!mix || !mix.url || !frame || typeof window.SC === 'undefined') return false;
      if (!Consent.permitido()) return false;
      if (widget) return true;
      frame.src = 'https://w.soundcloud.com/player/?url=' + encodeURIComponent(mix.url) +
                  '&auto_play=false&hide_related=true&visual=false&show_comments=false&buying=false&sharing=false&download=false';
      try { widget = SC.Widget(frame); } catch (e) { return false; }
      widget.bind(SC.Widget.Events.READY, function () {
        listo = true;
        widget.setVolume(70);
      });
      widget.bind(SC.Widget.Events.PLAY,  function () { sonando = true;  marca(); });
      widget.bind(SC.Widget.Events.PAUSE, function () { sonando = false; marca(); });
      widget.bind(SC.Widget.Events.FINISH, function () { sonando = false; marca(); });
      return true;
    }
    function marca() { if (caja) caja.classList.toggle('is-playing', sonando); }
    function mostrar() {
      if (!caja) return;
      caja.hidden = false;
      if (tieneGSAP) gsap.fromTo(caja, { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: .6, ease: 'power3.out' });
    }
    function arrancar() {
      if (!montar()) return;
      mostrar();
      var go = function () { try { widget.play(); } catch (e) {} };
      listo ? go() : setTimeout(go, 700);
    }
    function alternar() {
      if (!widget) { arrancar(); return; }
      try { sonando ? widget.pause() : widget.play(); } catch (e) {}
    }
    function pausar() { if (widget && sonando) { try { widget.pause(); } catch (e) {} } }

    if (btn) btn.addEventListener('click', alternar);
    var cerrar = $('#playerClose');
    if (cerrar) cerrar.addEventListener('click', function () {
      pausar();
      if (caja) caja.hidden = true;
    });

    return { montar: montar, mostrar: mostrar, arrancar: arrancar, pausar: pausar, disponible: function(){ return !!CFG.mixEntrada; } };
  })();

  /* ------------------------------------------------------------------
     PRELOADER + PUERTA DE ENTRADA
     ------------------------------------------------------------------ */
  function initLoader(hecho) {
    var caja = $('#loader'), num = $('#loaderNum'), marca = $('#loaderWord .mark'), puerta = $('#loaderEnter');
    document.body.classList.add('is-loading');
    if (!caja) { document.body.classList.remove('is-loading'); hecho(false); return; }

    var saliendo = false;
    function salir(conSonido) {
      if (saliendo) return;
      saliendo = true;
      if (conSonido) { Consent.permitirUnaVez(); Mix.arrancar(); }
      document.body.classList.remove('is-loading');
      if (tieneGSAP) {
        gsap.to(caja, {
          opacity: 0, duration: .7, ease: 'power2.inOut',
          onComplete: function () { caja.style.display = 'none'; hecho(conSonido); }
        });
      } else { caja.style.display = 'none'; hecho(conSonido); }
    }

    var bSound = $('#enterSound'), bMute = $('#enterMute');
    if (bSound) bSound.addEventListener('click', function () { salir(true); });
    if (bMute)  bMute.addEventListener('click',  function () { salir(false); });

    function abrirPuerta() {
      if (!puerta) { salir(false); return; }
      // sin mix configurado no ofrecemos "con sonido"
      if (!Mix.disponible() && bSound) bSound.style.display = 'none';
      puerta.hidden = false;
      if (tieneGSAP) gsap.fromTo(puerta.children, { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: .5, stagger: .08, ease: 'power3.out' });
    }

    var n = { v: 0 };
    if (tieneGSAP) {
      var tl = gsap.timeline();
      tl.to(marca, { y: '0%', duration: 1.05, ease: 'power4.out' }, 0)
        .to(n, {
          v: 100, duration: 1.5, ease: 'power1.inOut',
          onUpdate: function () { if (num) num.textContent = String(Math.round(n.v)).padStart(2, '0'); }
        }, 0)
        .add(abrirPuerta, '+=.15');
    } else {
      if (marca) marca.style.transform = 'none';
      if (num) num.textContent = '100';
      abrirPuerta();
    }
  }

  /* ------------------------------------------------------------------
     HERO
     ------------------------------------------------------------------ */
  function heroIn() {
    if (!tieneGSAP) return;
    var tl = gsap.timeline();
    tl.fromTo('#heroName span', { yPercent: 108 }, { yPercent: 0, duration: 1.1, stagger: .08, ease: 'power4.out' })
      .fromTo('.hero__rol', { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .7, ease: 'power3.out' }, .5)
      .fromTo('.hero__foot > *', { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: .8, stagger: .12, ease: 'power3.out' }, .3)
      .fromTo('.nav > *', { y: -18, opacity: 0 }, { y: 0, opacity: 1, duration: .7, stagger: .08, ease: 'power3.out' }, .2);

    if (window.ScrollTrigger) {
      $$('[data-parallax]').forEach(function (el) {
        var f = parseFloat(el.getAttribute('data-parallax')) || .1;
        gsap.to(el, {
          yPercent: f * 100, ease: 'none',
          scrollTrigger: { trigger: el.closest('section') || el, start: 'top bottom', end: 'bottom top', scrub: true }
        });
      });
    }
  }

  /* ------------------------------------------------------------------
     VIDEO DEL HERO — YouTube de fondo, silenciado y en bucle.
     La foto se queda debajo como respaldo y como poster.
     ------------------------------------------------------------------ */
  function initHeroVideo() {
    var caja = $('#heroVideo');
    if (!caja || caja.dataset.montado) return;
    if (!suave) return;

    // Un archivo propio manda sobre YouTube: arranca antes, no depende de
    // nadie y ningun titular puede bloquear la reproduccion incrustada.
    if (CFG.heroVideoArchivo) {
      caja.dataset.montado = '1';
      var v = document.createElement('video');
      v.src = CFG.heroVideoArchivo;
      v.muted = true; v.loop = true; v.autoplay = true;
      v.playsInline = true; v.setAttribute('playsinline', '');
      v.preload = 'metadata';
      v.addEventListener('playing', function () { caja.classList.add('is-listo'); });
      v.addEventListener('error', function () { caja.innerHTML = ''; });
      caja.appendChild(v);
      var intento = v.play();
      if (intento && intento.catch) intento.catch(function () {});
      return;
    }

    if (!CFG.heroVideo) return;
    if (!suave) return;                                   // respeta movimiento reducido
    if (!Consent.permitido()) return;                     // YouTube pone sus cookies
    try { if (navigator.connection && navigator.connection.saveData) return; } catch (e) {}
    caja.dataset.montado = '1';

    var hueco = document.createElement('div');
    hueco.id = 'heroVideoPlayer';
    caja.appendChild(hueco);

    function arranca() {
      new YT.Player('heroVideoPlayer', {
        videoId: CFG.heroVideo,
        playerVars: {
          autoplay: 1, mute: 1, loop: 1, playlist: CFG.heroVideo,
          controls: 0, modestbranding: 1, rel: 0, playsinline: 1,
          disablekb: 1, iv_load_policy: 3
        },
        events: {
          onReady: function (e) { e.target.mute(); e.target.playVideo(); },
          // Solo se muestra cuando esta reproduciendo de verdad. Si el video
          // tiene la incrustacion bloqueada por derechos, YouTube dibuja su
          // aviso de error: asi nunca llega a verse y queda la foto.
          onStateChange: function (e) {
            if (e.data === YT.PlayerState.PLAYING) caja.classList.add('is-listo');
          },
          onError: function () {
            caja.classList.remove('is-listo');
            caja.innerHTML = '';
            caja.dataset.bloqueado = '1';
          }
        }
      });
    }

    if (window.YT && window.YT.Player) { arranca(); return; }
    var previo = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = function () {
      if (typeof previo === 'function') previo();
      arranca();
    };
    if (!document.getElementById('yt-api')) {
      var tag = document.createElement('script');
      tag.id = 'yt-api';
      tag.src = 'https://www.youtube.com/iframe_api';
      document.head.appendChild(tag);
    }
    // si en 9 s no esta reproduciendo, se deja la foto
    setTimeout(function () {
      if (!caja.classList.contains('is-listo')) { caja.innerHTML = ''; }
    }, 9000);
  }

  /* ------------------------------------------------------------------
     MARQUEE
     ------------------------------------------------------------------ */
  function initMarquee() {
    var t = $('#marquee');
    if (!t || !tieneGSAP) return;
    t.innerHTML += t.innerHTML;
    gsap.to(t, { xPercent: -50, duration: 26, ease: 'none', repeat: -1 });
  }

  /* ------------------------------------------------------------------
     TEXTO PARTIDO (manifiesto)
     ------------------------------------------------------------------ */
  function partir(el, animar) {
    var palabras = el.textContent.trim().split(/\s+/);
    el.innerHTML = palabras.map(function (p) {
      return '<span class="w"><i>' + p + '</i></span>';
    }).join(' ');
    if (!animar || !tieneGSAP || !window.ScrollTrigger) {
      $$('.w i', el).forEach(function (i) { i.style.transform = 'none'; });
      return;
    }
    gsap.to($$('.w i', el), {
      y: '0%', duration: .9, stagger: .022, ease: 'power4.out',
      scrollTrigger: { trigger: el, start: 'top 82%' }
    });
  }
  function initSplitText() { $$('[data-split]').forEach(function (el) { partir(el, true); }); }

  /* ------------------------------------------------------------------
     CONTADORES
     ------------------------------------------------------------------ */
  function fmt(n) {
    if (n >= 1000) {
      var v = (n / 1000).toFixed(1).replace('.', ',');
      if (v.slice(-2) === ',0') v = v.slice(0, -2);
      return v + 'K';
    }
    return String(n);
  }

  // Lo que venga de la base entra al HTML como texto, nunca como marcado
  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function initCounters() {
    $$('[data-count]').forEach(function (el) {
      var fin = parseInt(el.getAttribute('data-count'), 10) || 0;
      if (!tieneGSAP || !window.ScrollTrigger) { el.textContent = fmt(fin); return; }
      var o = { v: 0 };
      gsap.to(o, {
        v: fin, duration: 1.8, ease: 'power2.out',
        scrollTrigger: { trigger: el, start: 'top 88%' },
        onUpdate: function () { el.textContent = fmt(Math.round(o.v)); }
      });
    });
  }

  /* ------------------------------------------------------------------
     COLOR AL HACER SCROLL
     Las fotos entran en duotono y recuperan su color al pasar por
     el viewport. Sin hover: automatico.
     ------------------------------------------------------------------ */
  function pintar(el, opciones) {
    el.style.setProperty('--g', 1);
    el.style.setProperty('--dt', .55);
    if (!tieneGSAP || !window.ScrollTrigger) {
      el.style.setProperty('--g', 0); el.style.setProperty('--dt', 0);
      return;
    }
    var st = { trigger: el, start: 'top 86%', end: 'top 38%', scrub: .6 };
    if (opciones && opciones.containerAnimation) {
      st = { trigger: el, containerAnimation: opciones.containerAnimation, start: 'left 88%', end: 'center 58%', scrub: .6 };
    }
    gsap.to(el, { '--g': 0, '--dt': 0, ease: 'none', scrollTrigger: st });
  }
  function initColorScroll() {
    $$('.shot').forEach(function (el) { pintar(el); });
    $$('.sound__aside .cover').forEach(function (el) { pintar(el); });
  }

  /* ------------------------------------------------------------------
     RUTA — scroll horizontal anclado
     ------------------------------------------------------------------ */
  function initRoute() {
    var pin = $('#routePin'), track = $('#routeTrack');
    if (!pin || !track) return;
    // El scroll anclado va tambien en movil: antes ahi la ruta era una
    // tira manual y la experiencia no era la misma.
    if (!tieneGSAP || !window.ScrollTrigger) {
      track.style.overflowX = 'auto';
      track.style.scrollSnapType = 'x mandatory';
      track.style.paddingRight = '6vw';
      var fs = $$('.stop figure', track);
      fs.forEach(function (f) { f.style.setProperty('--g', 1); f.style.setProperty('--dt', .55); });
      var pintarH = function () {
        var w = track.clientWidth;
        fs.forEach(function (f) {
          var r = f.getBoundingClientRect(), tr = track.getBoundingClientRect();
          var centro = r.left + r.width / 2 - tr.left;
          var g = Math.max(0, Math.min(1, (centro - w * 0.45) / (w * 0.5)));
          f.style.setProperty('--g', g.toFixed(3));
          f.style.setProperty('--dt', (g * 0.55).toFixed(3));
        });
      };
      track.addEventListener('scroll', pintarH, { passive: true });
      pintarH();
      return;
    }
    var figuras = $$('.stop figure', track);
    figuras.forEach(function (f) {
      f.style.setProperty('--g', 1);
      f.style.setProperty('--dt', .55);
    });

    // El color va atado al avance del scroll anclado, no a la posicion en
    // pantalla: atado a la posicion, las dos primeras fotos ya estaban
    // pasadas del centro al llegar y nunca se las veia virar.
    function pintarRuta(p) {
      var n = figuras.length, tramo = 1 / n;
      figuras.forEach(function (f, i) {
        var t = (p - i * tramo * 0.88) / (tramo * 1.15);
        var g = 1 - Math.max(0, Math.min(1, t));
        f.style.setProperty('--g', g.toFixed(3));
        f.style.setProperty('--dt', (g * 0.55).toFixed(3));
      });
    }

    var largo = function () { return track.scrollWidth - window.innerWidth + (window.innerWidth * .08); };
    gsap.to(track, {
      x: function () { return -largo(); },
      ease: 'none',
      scrollTrigger: {
        trigger: pin, start: 'top top',
        end: function () { return '+=' + largo(); },
        pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1,
        onUpdate: function (self) { pintarRuta(self.progress); },
        onRefresh: function (self) { pintarRuta(self.progress); }
      }
    });
    pintarRuta(0);
  }

  /* ------------------------------------------------------------------
     CARRUSEL DE REELS (coverflow 3D)
     ------------------------------------------------------------------ */
  function initDeck() {
    var stage = $('#deckStage');
    var reels = window.SMITH_REELS || [];
    if (!stage || !reels.length) return;

    var total = reels.length, activo = 0, tarjetas = [];
    var elNow = $('#deckNow'), elTotal = $('#deckTotal');
    if (elTotal) elTotal.textContent = String(total).padStart(2, '0');

    reels.forEach(function (r, i) {
      var c = document.createElement('figure');
      c.className = 'card';
      c.innerHTML =
        '<img src="img/reels/' + r.code + '.webp?v=2" alt="' + (r.titulo || 'Reel de DJ Smith') + '" loading="lazy">' +
        '<div class="card__shade"></div>' +
        '<span class="card__no">' + String(i + 1).padStart(2, '0') + '</span>' +
        '<button class="card__play" type="button">' + T('verReel') + '</button>' +
        '<h3 class="card__title">' + (r.titulo || '') + '</h3>' +
        '<span class="card__drag"></span>';
      stage.appendChild(c);
      tarjetas.push(c);

      c.addEventListener('click', function (e) {
        if (i !== activo) { ir(i); return; }
        if (e.target.closest('.card__play')) reproducir(i);
      });
    });

    function limpiar(i) {
      var c = tarjetas[i];
      if (!c) return;
      var f = $('iframe', c), g = $('.card__gate', c);
      if (f) f.remove();
      if (g) g.remove();
      c.classList.remove('is-libre');
    }

    function reproducir(i) {
      var c = tarjetas[i], r = reels[i];
      if (!c || $('iframe', c)) return;
      if (!Consent.permitido()) {
        if ($('.card__gate', c)) return;
        var gate = document.createElement('div');
        gate.className = 'card__gate';
        gate.innerHTML = '<p>' + T('reelPermiso') + '</p>' +
                         '<button type="button">' + T('reelCargar') + '</button>';
        gate.querySelector('button').addEventListener('click', function (ev) {
          ev.stopPropagation();
          Consent.permitirUnaVez();
          gate.remove();
          reproducir(i);
        });
        c.appendChild(gate);
        return;
      }
      Mix.pausar();
      var f = document.createElement('iframe');
      f.src = 'https://www.instagram.com/reel/' + r.code + '/embed/';
      f.setAttribute('allowtransparency', 'true');
      f.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture');
      f.setAttribute('title', r.titulo || 'Reel de DJ Smith');
      f.setAttribute('loading', 'lazy');
      f.addEventListener('load', function () { f.classList.add('is-cargado'); });
      c.appendChild(f);
    }

    // Geometria calcada de lolawilde.com: cilindro de radio R, 23 grados
    // por tarjeta, 30px extra de profundidad por paso. Sin escala.
    var PASO = 23, Z_EXTRA = 30;
    function radio() {
      var w = stage.clientWidth || window.innerWidth;
      return Math.max(430, Math.min(820, w * 0.81));
    }

    function colocar(frac) {
      var R = radio();
      var base = activo + (frac || 0);
      tarjetas.forEach(function (c, i) {
        var o = i - base;
        if (o > total / 2) o -= total;
        if (o < -total / 2) o += total;
        var a = Math.abs(Math.round(o));
        var ang = PASO * o, rad = ang * Math.PI / 180;
        var x = R * Math.sin(rad);
        var z = R * (Math.cos(rad) - 1) - Z_EXTRA * a;

        c.style.transform =
          'translate(-50%,-50%) translate3d(' + x.toFixed(1) + 'px,0,' + z.toFixed(1) + 'px) ' +
          'rotateY(' + ang.toFixed(1) + 'deg)';
        c.style.opacity = a <= 2 ? '1' : (a === 3 ? '.5' : '0');
        c.style.pointerEvents = a >= 4 ? 'none' : 'auto';
        c.style.zIndex = String(100 - a * 10);
        c.classList.toggle('is-active', Math.abs(o) < .5);
      });
      if (elNow) elNow.textContent = String(activo + 1).padStart(2, '0');
    }

    function ir(i) {
      var prev = activo;
      activo = ((i % total) + total) % total;
      if (prev !== activo) limpiar(prev);
      colocar();
    }

    document.addEventListener('keydown', function (e) {
      var r = stage.getBoundingClientRect();
      if (r.top > window.innerHeight * .8 || r.bottom < window.innerHeight * .2) return;
      if (e.key === 'ArrowLeft')  ir(activo - 1);
      if (e.key === 'ArrowRight') ir(activo + 1);
    });

    // ---- trinquete: un clic corto cada vez que pasa una tarjeta ----
    var audio = null;
    function trinquete() {
      if (!sonidoOk) return;
      try {
        if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
        if (audio.state === 'suspended') audio.resume();
        var t = audio.currentTime;
        // golpe de ruido muy corto y filtrado: suena a tope mecanico,
        // no a pitido. Se sintetiza, no hay archivo que descargar.
        var buf = audio.createBuffer(1, 700, audio.sampleRate);
        var d = buf.getChannelData(0);
        for (var k = 0; k < d.length; k++) d[k] = (Math.random() * 2 - 1) * (1 - k / d.length);
        var src = audio.createBufferSource(); src.buffer = buf;
        var bp = audio.createBiquadFilter();
        bp.type = 'bandpass'; bp.frequency.value = 2300; bp.Q.value = 1.4;
        var g = audio.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.075, t + 0.002);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
        src.connect(bp); bp.connect(g); g.connect(audio.destination);
        src.start(t); src.stop(t + 0.06);
      } catch (e) { /* sin audio, el carrusel sigue igual */ }
    }

    // ---- arrastre con inercia: mouse, dedo y lapiz ----
    var x0 = null, frac = 0, movido = false;
    var vel = 0, tPrev = 0, xPrev = 0, giro = 0, ultimoIdx = 0;
    var y0 = 0, eje = null;   // null = sin decidir, 'x' gira, 'y' deja pasar el scroll

    // Menos recorrido por tarjeta en tactil: el mismo gesto pasa mas tarjetas.
    function paso() {
      var base = Math.max(120, radio() * Math.sin(PASO * Math.PI / 180));
      return tactil ? base * 0.5 : base;
    }
    function avisar() {
      var ent = Math.round(activo + frac);
      if (ent !== ultimoIdx) { ultimoIdx = ent; trinquete(); }
    }

    function asentar() {
      // se acomoda en la tarjeta mas cercana, sin saltos
      var destino = Math.round(activo + frac);
      var desde = frac, delta = (destino - activo) - desde;
      var t0 = performance.now(), dur = 280;
      (function suave(n) {
        var k = Math.min(1, (n - t0) / dur);
        frac = desde + delta * (1 - Math.pow(1 - k, 3));
        avisar(); colocar(frac);
        if (k < 1) giro = requestAnimationFrame(suave);
        else { frac = 0; giro = 0; ir(destino); }
      })(t0);
    }

    function rodar() {
      cancelAnimationFrame(giro);
      var ultimo = performance.now();
      (function marco(ahora) {
        var dt = Math.min(48, ahora - ultimo); ultimo = ahora;
        frac += vel * dt;
        vel *= Math.pow(0.997, dt);          // rozamiento
        avisar(); colocar(frac);
        if (Math.abs(vel) > 0.00022) giro = requestAnimationFrame(marco);
        else asentar();
      })(performance.now());
    }

    stage.addEventListener('pointerdown', function (e) {
      if (e.target.closest('iframe')) return;
      cancelAnimationFrame(giro); giro = 0;
      // si venia girando, se queda donde esta y se sigue desde ahi
      if (frac) { var aqui = Math.round(activo + frac); frac = 0; ir(aqui); }
      x0 = e.clientX; y0 = e.clientY; eje = null;
      xPrev = e.clientX; tPrev = performance.now();
      vel = 0; frac = 0; movido = false; ultimoIdx = activo;
      stage.classList.add('is-drag');
      stage.setPointerCapture && stage.setPointerCapture(e.pointerId);
    });

    stage.addEventListener('pointermove', function (e) {
      if (x0 === null) return;
      var d = e.clientX - x0, dy = e.clientY - y0;

      // Primero se decide el eje. Si el gesto empieza hacia abajo, el
      // carrusel se aparta y deja que la pagina siga bajando: con el giro
      // mas sensible, si no, cualquier scroll lo haria rodar.
      if (eje === null) {
        if (Math.abs(d) < 6 && Math.abs(dy) < 6) return;
        eje = Math.abs(d) > Math.abs(dy) ? 'x' : 'y';
        if (eje === 'y') { x0 = null; stage.classList.remove('is-drag'); return; }
      }
      if (Math.abs(d) > 4) movido = true;
      frac = -d / paso();
      var ahora = performance.now(), dt = ahora - tPrev;
      if (dt > 0) {
        var inst = -(e.clientX - xPrev) / paso() / dt;   // tarjetas por ms
        vel = vel * 0.7 + inst * 0.3;                    // suavizado
        tPrev = ahora; xPrev = e.clientX;
      }
      avisar(); colocar(frac);
    });

    function soltar() {
      if (x0 === null) return;
      x0 = null;
      stage.classList.remove('is-drag');
      // si se quedo quieto antes de soltar, no hay impulso que arrastrar
      if (performance.now() - tPrev > 90) vel = 0;
      vel = Math.max(-0.02, Math.min(0.02, vel));
      if (Math.abs(vel) > 0.0016) rodar();
      else if (frac) asentar();
      else colocar();
      setTimeout(function () { movido = false; }, 40);
    }
    stage.addEventListener('pointerup', function (e) {
      var tarjeta = e.target.closest ? e.target.closest('.card') : null;
      var fueToque = !movido;
      soltar();
      if (fueToque && tarjeta && tarjeta.classList.contains('is-active')) {
        reproducir(tarjetas.indexOf(tarjeta));
        tarjeta.classList.add('is-libre');
      }
    });
    stage.addEventListener('pointercancel', soltar);
    stage.addEventListener('pointerleave', soltar);

    // un clic que en realidad fue un arrastre no debe abrir nada
    stage.addEventListener('click', function (e) {
      if (movido) { e.stopPropagation(); e.preventDefault(); }
    }, true);

    colocar();
    window.addEventListener('resize', colocar, { passive: true });

    stage.style.setProperty('--g', 1);

    if (tieneGSAP && window.ScrollTrigger) {
      // from + immediateRender:false: el estado natural es visible, asi que
      // si el disparador no llega a correr el carrusel se ve igual
      gsap.from(stage, {
        y: 40, duration: 1, ease: 'power3.out', immediateRender: false,
        scrollTrigger: { trigger: stage, start: 'top 92%' }
      });

      // Aviso de que se arrastra: al llegar, el arco se mueve un poco y
      // vuelve. Nadie adivina que una pila de tarjetas se arrastra.
      var pista = { v: 0 };
      var pintarPista = function () { colocar(pista.v); };
      ScrollTrigger.create({
        trigger: stage, start: 'top 72%', once: true,
        onEnter: function () {
          gsap.timeline({ delay: .5 })
            .to(pista, { v: .22, duration: .62, ease: 'power2.out', onUpdate: pintarPista })
            .to(pista, { v: -.08, duration: .5, ease: 'power1.inOut', onUpdate: pintarPista })
            .to(pista, { v: 0, duration: .65, ease: 'power2.out', onUpdate: pintarPista });
        }
      });
      gsap.to(stage, {
        '--g': 0, ease: 'none',
        scrollTrigger: { trigger: stage, start: 'top 82%', end: 'center 56%', scrub: .6 }
      });
    } else {
      stage.style.setProperty('--g', 0);
    }
  }

  /* ------------------------------------------------------------------
     BANDA DE COLOR — las tres figuras entran en gris y toman color
     una tras otra, cada una con su propia velocidad.
     ------------------------------------------------------------------ */
  function initBanda() {
    var banda = $('#banda');
    if (!banda) return;
    var figs = $$('.band__fig', banda);
    figs.forEach(function (f) { f.style.setProperty('--g', 1); });

    if (!tieneGSAP || !window.ScrollTrigger) {
      figs.forEach(function (f) { f.style.setProperty('--g', 0); });
      return;
    }
    var tramos = [[80, 46], [68, 36], [56, 26]];
    var orden = [1, 0, 2];   // entra primero la del centro
    figs.forEach(function (f, i) {
      var t = tramos[i] || tramos[0];
      var img = $('img', f);

      // entrada: se levantan desde el borde inferior
      gsap.from(f, {
        clipPath: 'inset(100% 0% 0% 0%)', duration: 1.25, ease: 'power3.inOut',
        delay: orden.indexOf(i) * .16, immediateRender: false,
        onComplete: function () { gsap.set(f, { clipPath: 'none' }); },
        scrollTrigger: { trigger: banda, start: 'top 85%' }
      });

      // de gris a color, cada una en su tramo
      gsap.to(f, {
        '--g': 0, ease: 'none',
        scrollTrigger: { trigger: banda, start: 'top ' + t[0] + '%', end: 'top ' + t[1] + '%', scrub: .6 }
      });

      // el parallax va en la foto, no en la figura: la figura ya respira
      // con su propia animacion y las dos se pisarian
      if (img) {
        gsap.fromTo(img, { yPercent: 4 + i * 3 }, {
          yPercent: -(3 + i * 2), ease: 'none',
          scrollTrigger: { trigger: banda, start: 'top bottom', end: 'bottom top', scrub: true }
        });
      }
    });
  }

  /* ------------------------------------------------------------------
     GALERIA — cada pieza se destapa de abajo hacia arriba y la foto
     viaja dentro de su marco mientras se pasa por encima.
     ------------------------------------------------------------------ */
  function initFondoClaro() {
    var img = $('.light__bg img');
    if (!img || !tieneGSAP || !window.ScrollTrigger) return;
    gsap.fromTo(img, { yPercent: -7 }, {
      yPercent: 7, ease: 'none',
      scrollTrigger: { trigger: '.light', start: 'top bottom', end: 'bottom top', scrub: .5 }
    });
  }

  function initGaleria() {
    var rejilla = $('#galleryGrid');
    if (!rejilla) return;
    var piezas = $$('.shot', rejilla);
    if (!tieneGSAP || !window.ScrollTrigger) return;

    piezas.forEach(function (p, i) {
      var img = $('img', p);

      gsap.from(p, {
        clipPath: 'inset(100% 0% 0% 0%)', duration: 1.1, ease: 'power3.inOut',
        delay: (i % 3) * .09, immediateRender: false,
        onComplete: function () { gsap.set(p, { clipPath: 'none' }); },
        scrollTrigger: { trigger: p, start: 'top 94%' }
      });

      if (img) {
        gsap.fromTo(img, { yPercent: -7, scale: 1.14 }, {
          yPercent: 7, scale: 1.14, ease: 'none',
          scrollTrigger: { trigger: p, start: 'top bottom', end: 'bottom top', scrub: .5 }
        });
      }
    });
  }

  /* ------------------------------------------------------------------
     REVEALS GENERICOS
     ------------------------------------------------------------------ */
  function initReveals() {
    if (!tieneGSAP || !window.ScrollTrigger) return;
    var genericos = $$('.sect__head, .figures__grid, .manifesto__sign, .book__form, .wa, .sound__aside, .agenda__list')
      .filter(function (el) { return !el.closest('#trayectoria'); });
    genericos.forEach(function (el) {
      gsap.from(el, {
        y: 44, opacity: 0, duration: .9, ease: 'power3.out', immediateRender: false,
        scrollTrigger: { trigger: el, start: 'top 94%' }
      });
    });
    $$('.book__title .rev').forEach(function (el, i) {
      gsap.from(el, {
        yPercent: 100, opacity: 0, duration: .9, delay: i * .07, ease: 'power4.out',
        immediateRender: false,
        scrollTrigger: { trigger: '.book__title', start: 'top 92%' }
      });
    });
  }

  /* ------------------------------------------------------------------
     QUIEN ES: entradas en 3D movidas por el scroll
     ------------------------------------------------------------------ */
  function initBio() {
    var sec = $('#trayectoria');
    if (!sec || !tieneGSAP || !window.ScrollTrigger || !suave) return;

    // En tactil se baja la profundidad: el giro se mantiene, el
    // desplazamiento en Z se recorta para no cargar la composicion.
    var p = tactil ? 0.5 : 1;

    // Cabecera: se levanta desde el suelo al entrar.
    var cab = $('.sect__head', sec);
    if (cab) {
      gsap.fromTo(cab,
        { rotationX: -72 * p, z: -340 * p, y: 64, opacity: 0, transformOrigin: '50% 100% -140px' },
        { rotationX: 0, z: 0, y: 0, opacity: 1, duration: 1.15, ease: 'power3.out',
          clearProps: 'transform', immediateRender: false,
          scrollTrigger: { trigger: sec, start: 'top 78%' } });
    }

    // Parrafos: cada uno gira hacia su sitio mientras se baja. Al ir atados
    // al scroll (scrub) el giro lo controla el dedo, no un temporizador.
    $$('.bio__texto p', sec).forEach(function (el, i) {
      gsap.fromTo(el,
        { rotationX: -48 * p, rotationY: (i % 2 ? -7 : 7) * p, z: -260 * p, y: 54, opacity: 0,
          transformOrigin: '50% 100%' },
        { rotationX: 0, rotationY: 0, z: 0, y: 0, opacity: 1, ease: 'none',
          scrollTrigger: { trigger: el, start: 'top 97%', end: 'top 60%', scrub: 0.6 } });
    });

    // Rotulos de cada lista.
    $$('.bio__rotulo', sec).forEach(function (el) {
      gsap.fromTo(el,
        { z: -160 * p, y: 26, opacity: 0, transformOrigin: '0% 50%' },
        { z: 0, y: 0, opacity: 1, ease: 'none',
          scrollTrigger: { trigger: el, start: 'top 99%', end: 'top 78%', scrub: 0.4 } });
    });

    // Filas: entran como si estuvieran montadas en un cilindro que rueda.
    $$('.bio__listas .track', sec).forEach(function (el) {
      gsap.fromTo(el,
        { rotationX: -64 * p, z: -280 * p, y: 42, opacity: 0, transformOrigin: '50% 50% -110px' },
        { rotationX: 0, z: 0, y: 0, opacity: 1, ease: 'none',
          scrollTrigger: { trigger: el, start: 'top 99%', end: 'top 66%', scrub: 0.5 } });
    });

    // La linea de marcas gira sobre su propio eje vertical.
    var marcas = $('.bio__marcas', sec);
    if (marcas) {
      gsap.fromTo(marcas,
        { rotationY: 26 * p, z: -200 * p, opacity: 0, transformOrigin: '0% 50%' },
        { rotationY: 0, z: 0, opacity: 1, ease: 'none',
          scrollTrigger: { trigger: marcas, start: 'top 98%', end: 'top 72%', scrub: 0.5 } });
    }

    // Deriva lenta del bloque entero: da sensacion de camara, no de pagina.
    if (!tactil) {
      gsap.fromTo($('.bio__wrap', sec),
        { rotationX: 3.2 }, { rotationX: -3.2, ease: 'none',
          scrollTrigger: { trigger: sec, start: 'top bottom', end: 'bottom top', scrub: 1.1 } });
    }
  }

  /* ------------------------------------------------------------------
     NAV + CURSOR
     ------------------------------------------------------------------ */
  function initNav(lenis) {
    $$('a[href^="#"]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        var id = a.getAttribute('href');
        if (!id || id === '#') return;
        var t = document.querySelector(id);
        if (!t) return;
        e.preventDefault();
        if (lenis) lenis.scrollTo(t, { offset: -10, duration: 1.1 });
        else t.scrollIntoView({ behavior: 'smooth' });
      });
    });
    var y = $('#year');
    if (y) y.textContent = new Date().getFullYear();

    var nav = $('#nav'), ultimo = 0;
    if (nav) {
      window.addEventListener('scroll', function () {
        var v = window.scrollY || 0;
        if (v > 160 && v > ultimo + 6) nav.classList.add('is-hidden');
        else if (v < ultimo - 6 || v < 160) nav.classList.remove('is-hidden');
        ultimo = v;
      }, { passive: true });
    }
  }

  function initCursor() {
    var c = $('#cursor'), l = $('#cursorLabel');
    if (!c || !window.matchMedia('(hover:hover) and (pointer:fine)').matches) return;
    var x = 0, y = 0, cx = 0, cy = 0;
    window.addEventListener('mousemove', function (e) { x = e.clientX; y = e.clientY; });
    (function loop() {
      cx += (x - cx) * .2; cy += (y - cy) * .2;
      c.style.transform = 'translate(' + cx + 'px,' + cy + 'px) translate(-50%,-50%)';
      requestAnimationFrame(loop);
    })();
    $$('[data-cursor]').forEach(function (el) {
      el.addEventListener('mouseenter', function () {
        c.classList.add('is-big');
        if (l) l.textContent = el.getAttribute('data-cursor');
      });
      el.addEventListener('mouseleave', function () {
        c.classList.remove('is-big');
        if (l) l.textContent = '';
      });
    });
  }

  /* ------------------------------------------------------------------
     DATOS (Supabase con respaldo local)
     ------------------------------------------------------------------ */
  var sb = null;
  function initDB() {
    if (!CFG.supabaseUrl || !CFG.supabaseKey || typeof window.supabase === 'undefined') return null;
    try { sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseKey); } catch (e) { sb = null; }
    return sb;
  }
  function fetchTable(tabla, orden) {
    if (!sb) return Promise.resolve(null);
    var q = sb.from(tabla).select('*');
    if (orden) q = q.order(orden.col, { ascending: orden.asc !== false });
    return q.then(function (r) { return (r && !r.error && r.data && r.data.length) ? r.data : null; })
            .catch(function () { return null; });
  }

  function renderMixes(lista) {
    var caja = $('#soundList');
    if (!caja) return;
    caja.setAttribute('data-state', 'listo');
    caja.innerHTML = lista.map(function (m, i) {
      var plays = m.plays ? '<span class="track__plays">' + fmt(m.plays) + ' ' + T('plays') + '</span>' : '<span class="track__plays"></span>';
      var href = m.url || 'https://soundcloud.com/djsmith_cr';
      return '<a class="track" href="' + href + '" target="_blank" rel="noopener" data-cursor="escuchar">' +
               '<span class="track__no">' + String(i + 1).padStart(2, '0') + '</span>' +
               '<span class="track__name">' + m.titulo +
                 '<em class="track__desc">' + (m.descripcion || '') + '</em>' +
               '</span>' + plays +
             '</a>';
    }).join('');
    initCursorOn(caja);
  }

  function renderShows(lista) {
    var caja = $('#agendaList');
    if (!caja) return;
    caja.setAttribute('data-state', 'listo');
    if (!lista || !lista.length) {
      caja.innerHTML =
        '<div class="agenda__empty">' +
          '<p>' + T('agendaVacia') + '</p>' +
          '<a class="link-ext" href="https://wa.me/' + (CFG.whatsapp || '') + '" target="_blank" rel="noopener">' + T('agendaCta') + '</a>' +
        '</div>';
      return;
    }
    caja.innerHTML = lista.map(function (s) {
      var f = s.fecha ? new Date(s.fecha + 'T00:00:00') : null;
      var loc = Lang.get() === 'en' ? 'en-US' : 'es-CR';
      var txt = f ? f.toLocaleDateString(loc, { day: '2-digit', month: 'long' }) : (s.fecha_texto || '');
      var flyer = s.flyer_url
        ? '<a class="show__flyer" href="' + esc(s.flyer_url) + '" target="_blank" rel="noopener" data-cursor="' + T('verFlyer') + '">' +
            '<img src="' + esc(s.flyer_url) + '" alt="" loading="lazy">' +
          '</a>'
        : '<span class="show__flyer show__flyer--vacio" aria-hidden="true"></span>';
      var cola = s.url_entradas
        ? '<a class="show__tix" href="' + esc(s.url_entradas) + '" target="_blank" rel="noopener">' + T('entradas') + '</a>'
        : '<span class="show__tag">' + esc(s.estado || T('agendaEstado')) + '</span>';
      return '<div class="show' + (s.flyer_url ? ' show--flyer' : '') + '">' +
               flyer +
               '<span class="show__date">' + txt + '</span>' +
               '<span class="show__venue">' + esc(s.venue || '') +
                 '<em class="show__city">' + esc(s.ciudad || '') + '</em>' +
               '</span>' + cola +
             '</div>';
    }).join('');
    initCursorOn(caja);
  }

  function initCursorOn(scope) {
    var c = $('#cursor'), l = $('#cursorLabel');
    if (!c) return;
    $$('[data-cursor]', scope).forEach(function (el) {
      el.addEventListener('mouseenter', function () {
        c.classList.add('is-big');
        if (l) l.textContent = el.getAttribute('data-cursor');
      });
      el.addEventListener('mouseleave', function () {
        c.classList.remove('is-big');
        if (l) l.textContent = '';
      });
    });
  }

  /* ------------------------------------------------------------------
     FORMULARIO
     ------------------------------------------------------------------ */
  function initForm() {
    var f = $('#bookForm'), msg = $('#bookMsg');
    if (!f) return;
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var d = {};
      new FormData(f).forEach(function (v, k) { d[k] = String(v).trim(); });
      if (!d.nombre || !d.contacto) {
        msg.textContent = T('formFalta');
        return;
      }
      var btn = $('.btn', f);
      btn.setAttribute('disabled', 'disabled');
      msg.textContent = T('formEnviando');

      function porWhatsApp() {
        var t = 'Hola Smith, soy ' + d.nombre + '. Quiero consultar por una fecha' +
                (d.fecha ? ' el ' + d.fecha : '') + (d.lugar ? ' en ' + d.lugar : '') +
                '. Tipo de evento: ' + (d.tipo || 'por definir') + '.' +
                (d.mensaje ? ' ' + d.mensaje : '') + ' Mi contacto: ' + d.contacto + '.';
        window.open('https://wa.me/' + (CFG.whatsapp || '') + '?text=' + encodeURIComponent(t), '_blank');
        msg.textContent = T('formWA');
        btn.removeAttribute('disabled');
      }

      if (!sb) { porWhatsApp(); return; }
      // la tabla guarda fecha_evento / tipo_evento, y una fecha vacia debe ir nula
      var fila = {
        nombre: d.nombre,
        contacto: d.contacto,
        fecha_evento: d.fecha || null,
        tipo_evento: d.tipo || null,
        lugar: d.lugar || null,
        mensaje: d.mensaje || null
      };
      sb.from('solicitudes').insert([fila])
        .then(function (r) {
          if (r && r.error) { porWhatsApp(); return; }
          f.reset();
          msg.textContent = T('formListo');
          btn.removeAttribute('disabled');
        })
        .catch(porWhatsApp);
    });
  }

  /* ------------------------------------------------------------------
     ARRANQUE
     ------------------------------------------------------------------ */
  function boot() {
    Lang.aplicar();
    var lenis = initScroll();
    var SEED = window.SMITH_SEED || { mixes: [], shows: [] };

    initCookies(function () {
      // si acepta despues de entrar, dejamos el mix disponible
      Mix.montar();
      initHeroVideo();
    });

    // si ya hay permiso guardado, el reproductor se arma durante el preloader
    // para que al pulsar "entrar con sonido" suene de inmediato
    Mix.montar();

    initDB();
    renderMixes(SEED.mixes);
    renderShows(SEED.shows);
    if (sb) {
      fetchTable('mixes', { col: 'orden', asc: true }).then(function (d) { if (d) renderMixes(d); });
      fetchTable('shows', { col: 'fecha', asc: true }).then(function (d) { if (d) renderShows(d); });
    }

    initMarquee();
    initSplitText();
    initCounters();
    initColorScroll();
    initRoute();
    initDeck();
    initBanda();
    initGaleria();
    initFondoClaro();
    initBio();
    initReveals();
    initNav(lenis);
    initCursor();
    initForm();

    var btnLang = $('#langBtn');
    if (btnLang) btnLang.addEventListener('click', function () { Lang.alternar(); });
    Lang.alCambiar(function () {
      // lo que no vive en el HTML hay que rehacerlo a mano
      $$('[data-split]').forEach(function (el) { partir(el, false); });
      $$('.card__play').forEach(function (b) { b.textContent = T('verReel'); });
      renderMixes(SEED.mixes);
      renderShows(SEED.shows);
      if (sb) {
        fetchTable('mixes', { col: 'orden', asc: true }).then(function (d) { if (d) renderMixes(d); });
        fetchTable('shows', { col: 'fecha', asc: true }).then(function (d) { if (d) renderShows(d); });
      }
      if (window.ScrollTrigger) setTimeout(function () { ScrollTrigger.refresh(); }, 120);
    });

    if (tactil && window.ScrollTrigger && ScrollTrigger.normalizeScroll) {
      try { ScrollTrigger.normalizeScroll(true); } catch (e) {}
    }

    initLoader(function (conSonido) {
      sonidoOk = !!conSonido;
      heroIn();
      initHeroVideo();
      if (window.ScrollTrigger) {
        setTimeout(function () { ScrollTrigger.refresh(); }, 240);
        setTimeout(function () { ScrollTrigger.refresh(); }, 1400);
      }
    });

    // si algo quedo oculto por un disparador que no corrio, se destapa
    function rescate() {
      var st = $('#deckStage');
      if (st && parseFloat(getComputedStyle(st).opacity) < .05) gsap.set(st, { opacity: 1, y: 0 });
      var vistas = $$('.card');
      if (vistas.length && vistas.every(function (c) { return parseFloat(c.style.opacity || '1') === 0; })) {
        // si todas quedaron invisibles, el carrusel nunca se coloco bien
        vistas.forEach(function (c, i) { c.style.opacity = i < 3 ? '1' : '0'; });
        window.dispatchEvent(new Event('resize'));
      }
      $$('.band__fig, .shot').forEach(function (el) {
        var cp = getComputedStyle(el).clipPath;
        if (cp && cp.indexOf('100%') >= 0) gsap.set(el, { clipPath: 'none' });
      });
      // Ojo: en el bloque "Quien es" la opacidad 0 es legitima mientras el
      // elemento no ha entrado. Solo se rescata lo que ya deberia verse.
      $$('#trayectoria .sect__head, #trayectoria .bio__texto p, #trayectoria .track, #trayectoria .bio__rotulo')
        .forEach(function (el) {
          var r = el.getBoundingClientRect();
          var dentro = r.bottom > window.innerHeight * .25 && r.top < window.innerHeight * .75;
          if (dentro && parseFloat(getComputedStyle(el).opacity) < .05) {
            gsap.set(el, { opacity: 1, x: 0, y: 0, z: 0, rotationX: 0, rotationY: 0 });
          }
        });
    }
    var anchoPrevio = window.innerWidth;
    window.addEventListener('resize', function () {
      // en movil el alto cambia solo con la barra de direcciones; recalcular
      // ahi era justo lo que hacia brincar la pagina
      if (window.innerWidth === anchoPrevio) return;
      anchoPrevio = window.innerWidth;
      clearTimeout(window.__smithRs);
      window.__smithRs = setTimeout(function () {
        if (window.ScrollTrigger) ScrollTrigger.refresh();
        rescate();
      }, 260);
    }, { passive: true });
    setTimeout(rescate, 2600);
    if (window.ScrollTrigger) ScrollTrigger.addEventListener('refresh', function () {
      setTimeout(rescate, 60);
    });
    $$('a[href^="#"]').forEach(function (a) {
      a.addEventListener('click', function () { setTimeout(rescate, 900); });
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

/*
 * Conecta la lógica (juego.js, cronometro.js, puntuaciones.js) con la página.
 */
(function (Parejas) {
  'use strict';

  const { NIVELES, POKEMON, Partida, Cronometro, Puntuaciones, formatearTiempo, barajar } = Parejas;
  const PAUSA_FALLO_MS = 900;
  const PAUSA_VICTORIA_MS = 700;
  const VUELO_CARTA_MS = 520; // debe coincidir con la animación "repartir" de estilos.css
  const PUNTO_MS = 1100; // debe coincidir con la animación "punto-sube" de estilos.css
  const REPARTO_TOTAL_MS = 1400; // lo que tarda en repartirse el tablero entero, sea cual sea el nivel
  const sinMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)');

  const $ = (selector) => document.querySelector(selector);
  const ui = {
    tablero: $('#tablero'),
    niveles: document.querySelectorAll('.nivel'),
    parejas: $('#parejas'),
    parejasTotal: $('#parejas-total'),
    intentos: $('#intentos'),
    tiempo: $('#tiempo'),
    aviso: $('#aviso'),
    btnNueva: $('#btn-nueva'),
    btnRanking: $('#btn-ranking'),
    dlgVictoria: $('#dlg-victoria'),
    formVictoria: $('#form-victoria'),
    resumen: $('#victoria-resumen'),
    nota: $('#victoria-nota'),
    campoNombre: $('#campo-nombre'),
    nombre: $('#nombre'),
    btnOtra: $('#btn-otra'),
    btnGuardar: $('#btn-guardar'),
    dlgRanking: $('#dlg-ranking'),
    pestanas: document.querySelectorAll('.pestana'),
    tablaRanking: $('#ranking-tabla'),
    btnBorrarRanking: $('#btn-borrar-ranking'),
    btnCerrarRanking: $('#btn-cerrar-ranking'),
  };

  const estado = {
    nivel: NIVELES.facil,
    partida: null,
    temporizador: null,
    reparto: null,
    nivelRanking: 'facil',
    destacado: null,
  };

  const cronometro = new Cronometro((ms) => {
    ui.tiempo.textContent = formatearTiempo(ms);
  });

  /* ---------- Partida ---------- */

  function nuevaPartida(nivelId = estado.nivel.id) {
    clearTimeout(estado.temporizador);
    clearTimeout(estado.reparto);
    cronometro.reiniciar();

    estado.nivel = NIVELES[nivelId];
    estado.partida = new Partida(estado.nivel, POKEMON);

    ui.niveles.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.nivel === nivelId)));
    ui.parejasTotal.textContent = estado.nivel.parejas;
    pintarTablero();
    repartir();
    pintarMarcador();
    avisar('Da la vuelta a una carta para empezar. El reloj arranca solo.');
  }

  function pintarTablero() {
    const fragmento = document.createDocumentFragment();
    estado.partida.cartas.forEach((carta) => {
      const li = document.createElement('li');
      li.className = 'hueco';
      li.innerHTML = `
        <button type="button" class="carta" data-indice="${carta.indice}" data-estado="oculta">
          <span class="carta__giro">
            <span class="carta__cara carta__dorso" aria-hidden="true"></span>
            <span class="carta__cara carta__frente" aria-hidden="true">
              <img src="${carta.pokemon.img}" alt="" width="128" height="128" decoding="async">
              <span class="carta__nombre">${carta.pokemon.nombre}</span>
            </span>
          </span>
        </button>`;
      fragmento.appendChild(li);
      etiquetar(li.firstElementChild, carta);
    });
    ui.tablero.dataset.nivel = estado.nivel.id;
    ui.tablero.replaceChildren(fragmento);
  }

  /*
   * Las cartas empiezan amontonadas a la derecha del tablero (si no hay sitio, en su borde derecho)
   * y se reparten una a una, en orden aleatorio, hasta su sitio. Solo se calcula aquí (posiciones y turnos);
   * el movimiento lo hace la animación "repartir" de estilos.css.
   */
  function repartir() {
    ui.tablero.classList.remove('tablero--repartiendo');
    if (sinMovimiento.matches) return;

    const huecos = [...ui.tablero.children];
    const caja = ui.tablero.getBoundingClientRect();
    const carta = huecos[0].getBoundingClientRect();
    const separacion = Math.max(16, carta.width * 0.35);
    const centroX = Math.min(caja.right + separacion + carta.width / 2, window.innerWidth - carta.width / 2 - 8);
    const centroY = caja.top + caja.height / 2;
    const turnos = barajar(huecos.map((_, i) => i));
    const paso = Math.min(90, Math.max(20, REPARTO_TOTAL_MS / huecos.length));
    const azar = (max) => (Math.random() * 2 - 1) * max; // número entre -max y +max

    huecos.forEach((hueco, i) => {
      const r = hueco.getBoundingClientRect();
      const dx = centroX - (r.left + r.width / 2) + azar(4);
      const dy = centroY - (r.top + r.height / 2) + azar(4);
      hueco.style.setProperty('--dx', `${dx.toFixed(1)}px`);
      hueco.style.setProperty('--dy', `${dy.toFixed(1)}px`);
      hueco.style.setProperty('--rot', `${azar(5).toFixed(1)}deg`);
      hueco.style.setProperty('--retraso', `${turnos[i] * paso}ms`);
      hueco.style.setProperty('--capa', huecos.length - turnos[i]); // la primera en salir va arriba de la tonga
    });

    ui.tablero.classList.add('tablero--repartiendo');
    estado.reparto = setTimeout(() => {
      ui.tablero.classList.remove('tablero--repartiendo');
    }, (huecos.length - 1) * paso + VUELO_CARTA_MS + 80);
  }

  /*
   * Al encontrar una pareja sale un "+1" sobre la carta que se acaba de girar, con un anillo que se expande,
   * y el contador de parejas da un pequeño salto. Es solo decoración: el aviso ya lo anuncia por voz.
   */
  function celebrarPareja(carta) {
    if (sinMovimiento.matches) return;

    const boton = ui.tablero.querySelector(`[data-indice="${carta.indice}"]`);
    const r = boton.getBoundingClientRect();
    const punto = document.createElement('div');
    punto.className = 'punto';
    punto.setAttribute('aria-hidden', 'true');
    punto.style.left = `${r.left + r.width / 2}px`;
    punto.style.top = `${r.top + r.height * 0.1}px`;
    punto.style.setProperty('--tamano', `${Math.round(Math.min(44, Math.max(20, r.width * 0.42)))}px`);
    punto.innerHTML = '<span class="punto__anillo"></span><span class="punto__texto">+1</span>';
    document.body.appendChild(punto);
    setTimeout(() => punto.remove(), PUNTO_MS + 100);

    ui.parejas.classList.remove('dato--salta');
    void ui.parejas.offsetWidth; // reinicia la animación aunque se encadenen parejas
    ui.parejas.classList.add('dato--salta');
  }

  function pintarCarta(carta, extra) {
    const boton = ui.tablero.querySelector(`[data-indice="${carta.indice}"]`);
    boton.dataset.estado = carta.estado;
    boton.classList.toggle('carta--fallo', extra === 'fallo');
    etiquetar(boton, carta);
  }

  function etiquetar(boton, carta) {
    const n = carta.indice + 1;
    const textos = {
      oculta: `Carta ${n}, boca abajo`,
      visible: `Carta ${n}: ${carta.pokemon.nombre}`,
      emparejada: `Carta ${n}: ${carta.pokemon.nombre}, emparejada`,
    };
    boton.setAttribute('aria-label', textos[carta.estado]);
    boton.setAttribute('aria-disabled', String(carta.estado === 'emparejada'));
  }

  function pintarMarcador() {
    ui.parejas.textContent = estado.partida.parejasEncontradas;
    ui.intentos.textContent = estado.partida.intentos;
  }

  /*
   * Al cerrar un diálogo el navegador devuelve el foco a lo que lo tenía antes.
   * Si era una carta de la partida anterior, ya no existe y el foco acaba en <body>:
   * lo llevamos a la primera carta para que con teclado se pueda seguir jugando.
   */
  function enfocarTablero() {
    const primera = ui.tablero.querySelector('.carta');
    if (primera) primera.focus();
  }

  function avisar(texto) {
    ui.aviso.textContent = texto;
  }

  function alPulsarCarta(evento) {
    const boton = evento.target.closest('.carta');
    if (!boton) return;

    const partida = estado.partida;
    const resultado = partida.voltear(Number(boton.dataset.indice));
    if (resultado.tipo === 'ignorada') return;

    cronometro.iniciar();
    const [a, b] = resultado.cartas;

    switch (resultado.tipo) {
      case 'primera':
        pintarCarta(a);
        avisar(`${a.pokemon.nombre}. Busca su pareja.`);
        break;

      case 'acierto':
        pintarCarta(a);
        pintarCarta(b);
        pintarMarcador();
        celebrarPareja(b);
        if (partida.terminada) {
          terminarPartida();
        } else {
          const quedan = partida.nivel.parejas - partida.parejasEncontradas;
          avisar(`Pareja de ${a.pokemon.nombre}. ${quedan === 1 ? 'Queda 1' : `Quedan ${quedan}`}.`);
        }
        break;

      case 'fallo':
        pintarCarta(a, 'fallo');
        pintarCarta(b, 'fallo');
        pintarMarcador();
        avisar(`${a.pokemon.nombre} y ${b.pokemon.nombre} no son pareja.`);
        estado.temporizador = setTimeout(() => {
          partida.ocultarFallo().forEach((carta) => pintarCarta(carta));
        }, PAUSA_FALLO_MS);
        break;
    }
  }

  function terminarPartida() {
    cronometro.detener();
    const { partida } = estado;
    const ms = cronometro.ms;
    const tiempo = formatearTiempo(ms);
    avisar(`Tablero completado en ${tiempo} con ${partida.intentos} intentos.`);

    const entra = Puntuaciones.entraria(partida.nivel.id, ms, partida.intentos);
    ui.resumen.innerHTML = `
      <span class="resultado__cifra">${tiempo}</span>
      <span class="resultado__detalle">${partida.nivel.parejas} parejas en ${partida.intentos} intentos, nivel ${partida.nivel.nombre.toLowerCase()}</span>`;
    ui.nota.textContent = entra
      ? 'Entras en el ranking de este nivel.'
      : 'Esta vez no entras en el top 10 de este nivel.';
    ui.campoNombre.hidden = !entra;
    ui.nombre.required = entra;
    ui.btnGuardar.hidden = !entra;
    ui.nombre.value = Puntuaciones.ultimoNombre;
    ui.dlgVictoria.dataset.ms = ms;

    estado.temporizador = setTimeout(() => {
      ui.dlgVictoria.showModal();
      (entra ? ui.nombre : ui.btnOtra).focus();
    }, PAUSA_VICTORIA_MS);
  }

  function alCerrarVictoria() {
    const accion = ui.dlgVictoria.returnValue;
    ui.dlgVictoria.returnValue = '';
    if (accion === 'guardar') {
      const { partida } = estado;
      const nombre = ui.nombre.value;
      Puntuaciones.ultimoNombre = nombre.trim();
      const guardado = Puntuaciones.guardar(partida.nivel.id, {
        nombre,
        ms: Number(ui.dlgVictoria.dataset.ms),
        intentos: partida.intentos,
      });
      nuevaPartida();
      abrirRanking(partida.nivel.id, guardado && guardado.id);
    } else if (accion === 'otra') {
      nuevaPartida();
      enfocarTablero();
    }
    // Con Escape no se hace nada: el tablero terminado se queda a la vista.
  }

  /* ---------- Ranking ---------- */

  const formatoFecha = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });

  function abrirRanking(nivelId = estado.nivel.id, destacado = null) {
    estado.destacado = destacado;
    seleccionarPestana(nivelId);
    if (!ui.dlgRanking.open) ui.dlgRanking.showModal();
  }

  function seleccionarPestana(nivelId, enfocar = false) {
    estado.nivelRanking = nivelId;
    ui.pestanas.forEach((p) => {
      const activa = p.dataset.nivel === nivelId;
      p.setAttribute('aria-selected', String(activa));
      p.tabIndex = activa ? 0 : -1;
      if (activa && enfocar) p.focus();
    });
    pintarRanking();
  }

  function cancelarBorrado() {
    delete ui.btnBorrarRanking.dataset.confirmar;
    ui.btnBorrarRanking.textContent = 'Borrar este ranking';
  }

  function pintarRanking() {
    cancelarBorrado();
    const nivel = NIVELES[estado.nivelRanking];
    const lista = Puntuaciones.listar(nivel.id);
    ui.btnBorrarRanking.hidden = lista.length === 0;

    if (lista.length === 0) {
      ui.tablaRanking.innerHTML = `<p class="vacio">Aún no hay partidas en nivel ${nivel.nombre.toLowerCase()}. Completa un tablero y aparecerás aquí.</p>`;
      return;
    }

    const tabla = document.createElement('table');
    tabla.className = 'ranking';
    tabla.innerHTML = `
      <caption class="solo-lectores">Mejores tiempos, nivel ${nivel.nombre}</caption>
      <thead><tr><th scope="col">#</th><th scope="col">Nombre</th><th scope="col">Tiempo</th><th scope="col">Intentos</th><th scope="col">Fecha</th></tr></thead>
      <tbody></tbody>`;
    const cuerpo = tabla.tBodies[0];
    lista.forEach((r, i) => {
      const fila = cuerpo.insertRow();
      if (r.id === estado.destacado) fila.className = 'ranking__nuevo';
      [String(i + 1), r.nombre, formatearTiempo(r.ms), String(r.intentos), formatoFecha.format(new Date(r.fecha))]
        .forEach((texto) => { fila.insertCell().textContent = texto; }); // textContent: el nombre nunca se interpreta como HTML
    });
    ui.tablaRanking.replaceChildren(tabla);
  }

  function alTeclearPestanas(evento) {
    const orden = [...ui.pestanas].map((p) => p.dataset.nivel);
    const actual = orden.indexOf(estado.nivelRanking);
    const destinos = {
      ArrowRight: (actual + 1) % orden.length,
      ArrowLeft: (actual - 1 + orden.length) % orden.length,
      Home: 0,
      End: orden.length - 1,
    };
    if (evento.key in destinos) {
      evento.preventDefault();
      seleccionarPestana(orden[destinos[evento.key]], true);
    }
  }

  /** Cerrar un diálogo al pulsar fuera de él (en el fondo oscuro). */
  function cerrarAlPulsarFuera(dialogo) {
    dialogo.addEventListener('click', (e) => {
      if (e.target === dialogo) dialogo.close();
    });
  }

  /* ---------- Arranque ---------- */

  ui.tablero.addEventListener('click', alPulsarCarta);
  // El número de parejas de cada nivel sale de NIVELES: así solo se define en un sitio.
  ui.niveles.forEach((b) => {
    b.querySelector('.nivel__cantidad').textContent = NIVELES[b.dataset.nivel].parejas;
    b.addEventListener('click', () => nuevaPartida(b.dataset.nivel));
  });
  ui.btnNueva.addEventListener('click', () => nuevaPartida());
  ui.btnRanking.addEventListener('click', () => abrirRanking());
  ui.dlgVictoria.addEventListener('close', alCerrarVictoria);
  /*
   * Con Enter, el navegador "pulsa" el primer botón de envío del formulario, que es
   * "Jugar otra vez": se perdería la puntuación sin guardar. Enter en el nombre guarda.
   */
  ui.nombre.addEventListener('keydown', (evento) => {
    if (evento.key !== 'Enter' || evento.isComposing) return;
    evento.preventDefault();
    ui.formVictoria.requestSubmit(ui.btnGuardar);
  });
  ui.pestanas.forEach((p) => p.addEventListener('click', () => seleccionarPestana(p.dataset.nivel)));
  ui.pestanas[0].parentElement.addEventListener('keydown', alTeclearPestanas);
  ui.btnCerrarRanking.addEventListener('click', () => ui.dlgRanking.close());
  // Borrar pide un segundo clic en el mismo botón, sin ventanas del navegador.
  ui.btnBorrarRanking.addEventListener('click', () => {
    const nivel = NIVELES[estado.nivelRanking];
    if (ui.btnBorrarRanking.dataset.confirmar === 'si') {
      Puntuaciones.borrar(nivel.id);
      cancelarBorrado();
      pintarRanking();
      ui.btnCerrarRanking.focus();
      return;
    }
    ui.btnBorrarRanking.dataset.confirmar = 'si';
    ui.btnBorrarRanking.textContent = `Pulsa otra vez para borrar el nivel ${nivel.nombre.toLowerCase()}`;
  });
  ui.dlgRanking.addEventListener('close', () => {
    cancelarBorrado();
    // Abierto con el botón Puntuaciones, el foco ya vuelve a él; tras guardar, el foco se habría perdido.
    if (document.activeElement === document.body) enfocarTablero();
  });
  cerrarAlPulsarFuera(ui.dlgRanking);

  nuevaPartida('facil');
})(window.Parejas = window.Parejas || {});

/*
 * Ranking por nivel guardado en localStorage bajo una única clave, como JSON.
 * Si el almacenamiento no está disponible (modo privado, bloqueado...), el juego sigue funcionando.
 */
(function (Parejas) {
  'use strict';

  const CLAVE = 'parejas-pokemon:puntuaciones';
  const CLAVE_NOMBRE = 'parejas-pokemon:ultimo-nombre';
  const MAXIMO_POR_NIVEL = 10;

  /*
   * Lo guardado puede venir de otra versión del juego o estar editado a mano.
   * Un solo registro mal formado (por ejemplo, una fecha inválida) haría fallar el ranking entero,
   * así que se descarta al leer en lugar de confiar en él.
   */
  function esRegistroValido(r) {
    return r !== null && typeof r === 'object'
      && typeof r.id === 'string'
      && typeof r.nombre === 'string'
      && Number.isFinite(r.ms) && r.ms >= 0
      && Number.isInteger(r.intentos) && r.intentos >= 0
      && !Number.isNaN(Date.parse(r.fecha));
  }

  /** Devuelve siempre un objeto { nivel: [registros válidos] }. */
  function leer() {
    let datos;
    try {
      datos = JSON.parse(localStorage.getItem(CLAVE));
    } catch {
      return {};
    }
    if (!datos || typeof datos !== 'object' || Array.isArray(datos)) return {};

    const limpio = {};
    for (const [nivelId, lista] of Object.entries(datos)) {
      if (Array.isArray(lista)) limpio[nivelId] = lista.filter(esRegistroValido);
    }
    return limpio;
  }

  function escribir(datos) {
    try {
      localStorage.setItem(CLAVE, JSON.stringify(datos));
      return true;
    } catch {
      return false;
    }
  }

  /** Menos tiempo gana; a igualdad de tiempo, menos intentos. */
  function comparar(a, b) {
    return a.ms - b.ms || a.intentos - b.intentos;
  }

  const Puntuaciones = {
    listar(nivelId) {
      return (leer()[nivelId] || []).sort(comparar);
    },

    /** Guarda el resultado y devuelve su posición (1..10) o null si no entra en el ranking. */
    guardar(nivelId, { nombre, ms, intentos }) {
      const datos = leer();
      const registro = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        nombre: nombre.trim().slice(0, 20) || 'Anónimo',
        ms: Math.round(ms),
        intentos,
        fecha: new Date().toISOString(),
      };
      const lista = [...(datos[nivelId] || []), registro].sort(comparar).slice(0, MAXIMO_POR_NIVEL);
      datos[nivelId] = lista;
      if (!escribir(datos)) return null;
      const posicion = lista.findIndex((r) => r.id === registro.id);
      return posicion === -1 ? null : { posicion: posicion + 1, id: registro.id };
    },

    /** Lo que entraría en el ranking, sin guardarlo: sirve para avisar antes de pedir el nombre. */
    entraria(nivelId, ms, intentos) {
      const lista = this.listar(nivelId);
      if (lista.length < MAXIMO_POR_NIVEL) return true;
      return comparar({ ms, intentos }, lista[lista.length - 1]) < 0;
    },

    borrar(nivelId) {
      const datos = leer();
      delete datos[nivelId];
      escribir(datos);
    },

    get ultimoNombre() {
      try { return localStorage.getItem(CLAVE_NOMBRE) || ''; } catch { return ''; }
    },

    set ultimoNombre(nombre) {
      try { localStorage.setItem(CLAVE_NOMBRE, nombre); } catch { /* sin almacenamiento */ }
    },
  };

  Parejas.Puntuaciones = Puntuaciones;
})(window.Parejas = window.Parejas || {});

/*
 * Ranking por nivel guardado en localStorage bajo una única clave, como JSON.
 * Si el almacenamiento no está disponible (modo privado, bloqueado...), el juego sigue funcionando.
 */
(function (Parejas) {
  'use strict';

  const CLAVE = 'parejas-pokemon:puntuaciones';
  const CLAVE_NOMBRE = 'parejas-pokemon:ultimo-nombre';
  const MAXIMO_POR_NIVEL = 10;

  function leer() {
    try {
      const datos = JSON.parse(localStorage.getItem(CLAVE));
      return datos && typeof datos === 'object' ? datos : {};
    } catch {
      return {};
    }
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
      const lista = leer()[nivelId];
      return Array.isArray(lista) ? lista.slice().sort(comparar) : [];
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

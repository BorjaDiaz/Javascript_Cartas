/*
 * Lógica de una partida, sin tocar el DOM.
 * Saber qué cartas están ocultas, visibles o emparejadas vive aquí;
 * pintarlas es cosa de app.js.
 */
(function (Parejas) {
  'use strict';

  Parejas.NIVELES = Object.freeze({
    facil: { id: 'facil', nombre: 'Fácil', parejas: 8 },
    media: { id: 'media', nombre: 'Media', parejas: 18 },
    dificil: { id: 'dificil', nombre: 'Difícil', parejas: 32 },
  });

  /** Fisher-Yates sobre una copia: no modifica el array recibido. */
  function barajar(lista, aleatorio = Math.random) {
    const copia = lista.slice();
    for (let i = copia.length - 1; i > 0; i--) {
      const j = Math.floor(aleatorio() * (i + 1));
      [copia[i], copia[j]] = [copia[j], copia[i]];
    }
    return copia;
  }

  /** Elige N Pokémon distintos al azar, duplica cada uno y baraja el mazo entero. */
  function crearMazo(catalogo, parejas, aleatorio = Math.random) {
    if (parejas > catalogo.length) {
      throw new Error(`Hacen falta ${parejas} imágenes y solo hay ${catalogo.length}.`);
    }
    const elegidos = barajar(catalogo, aleatorio).slice(0, parejas);
    const mazo = barajar([...elegidos, ...elegidos], aleatorio);
    return mazo.map((pokemon, indice) => ({ indice, pokemon, estado: 'oculta' }));
  }

  class Partida {
    constructor(nivel, catalogo, aleatorio = Math.random) {
      this.nivel = nivel;
      this.cartas = crearMazo(catalogo, nivel.parejas, aleatorio);
      this.seleccion = [];
      this.parejasEncontradas = 0;
      this.intentos = 0;
      this.bloqueada = false;
    }

    get terminada() {
      return this.parejasEncontradas === this.nivel.parejas;
    }

    /**
     * Da la vuelta a una carta.
     * Devuelve { tipo, cartas } con tipo: 'ignorada' | 'primera' | 'acierto' | 'fallo'.
     * Tras un 'fallo' el tablero queda bloqueado hasta llamar a ocultarFallo().
     */
    voltear(indice) {
      const carta = this.cartas[indice];
      if (!carta || this.bloqueada || this.terminada || carta.estado !== 'oculta') {
        return { tipo: 'ignorada', cartas: [] };
      }

      carta.estado = 'visible';
      this.seleccion.push(carta);
      if (this.seleccion.length === 1) {
        return { tipo: 'primera', cartas: [carta] };
      }

      const [a, b] = this.seleccion;
      this.intentos++;
      if (a.pokemon.id === b.pokemon.id) {
        a.estado = b.estado = 'emparejada';
        this.parejasEncontradas++;
        this.seleccion = [];
        return { tipo: 'acierto', cartas: [a, b] };
      }

      this.bloqueada = true;
      return { tipo: 'fallo', cartas: [a, b] };
    }

    /** Vuelve a tapar la pareja fallida y desbloquea el tablero. */
    ocultarFallo() {
      const tapadas = this.seleccion;
      tapadas.forEach((carta) => { carta.estado = 'oculta'; });
      this.seleccion = [];
      this.bloqueada = false;
      return tapadas;
    }
  }

  Parejas.barajar = barajar;
  Parejas.crearMazo = crearMazo;
  Parejas.Partida = Partida;
})(window.Parejas = window.Parejas || {});

/*
 * Cronómetro basado en marcas de tiempo, no en contar ticks:
 * aunque el navegador ralentice los temporizadores (pestaña en segundo plano),
 * el tiempo medido sigue siendo exacto.
 */
(function (Parejas) {
  'use strict';

  class Cronometro {
    constructor(alActualizar) {
      this.alActualizar = alActualizar;
      this.inicio = null;
      this.acumulado = 0;
      this.frame = null;
    }

    get enMarcha() {
      return this.inicio !== null;
    }

    get ms() {
      return this.acumulado + (this.enMarcha ? performance.now() - this.inicio : 0);
    }

    iniciar() {
      if (this.enMarcha) return;
      this.inicio = performance.now();
      this.pintar();
    }

    detener() {
      if (!this.enMarcha) return;
      this.acumulado = this.ms;
      this.inicio = null;
      cancelAnimationFrame(this.frame);
      this.alActualizar(this.ms);
    }

    reiniciar() {
      cancelAnimationFrame(this.frame);
      this.inicio = null;
      this.acumulado = 0;
      this.alActualizar(0);
    }

    pintar() {
      this.alActualizar(this.ms);
      this.frame = requestAnimationFrame(() => this.pintar());
    }
  }

  /** 83456 ms -> "01:23.4" ; más de una hora -> "1:02:03.4" */
  function formatearTiempo(ms) {
    const decimas = Math.floor(ms / 100) % 10;
    const totalSeg = Math.floor(ms / 1000);
    const seg = totalSeg % 60;
    const min = Math.floor(totalSeg / 60) % 60;
    const horas = Math.floor(totalSeg / 3600);
    const dos = (n) => String(n).padStart(2, '0');
    const base = `${dos(min)}:${dos(seg)}.${decimas}`;
    return horas > 0 ? `${horas}:${base}` : base;
  }

  Parejas.Cronometro = Cronometro;
  Parejas.formatearTiempo = formatearTiempo;
})(window.Parejas = window.Parejas || {});

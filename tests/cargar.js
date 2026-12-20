/*
 * Carga los scripts del juego (pensados para el navegador) dentro de un contexto aislado de Node,
 * con un reloj, un requestAnimationFrame y un localStorage falsos que los tests controlan.
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const RAIZ = path.join(__dirname, '..');

function crearAlmacen({ fallaLeer = false, fallaEscribir = false } = {}) {
  const datos = new Map();
  return {
    datos,
    getItem(clave) {
      if (fallaLeer) throw new Error('almacenamiento bloqueado');
      return datos.has(clave) ? datos.get(clave) : null;
    },
    setItem(clave, valor) {
      if (fallaEscribir) throw new Error('cuota superada');
      datos.set(clave, String(valor));
    },
    removeItem(clave) {
      datos.delete(clave);
    },
  };
}

/** Devuelve { Parejas, reloj, almacen } con los archivos indicados ya ejecutados. */
function cargar(archivos, opciones = {}) {
  const reloj = { ahora: 0, frames: [] };
  const almacen = opciones.almacen || crearAlmacen();
  const contexto = {
    console,
    Intl,
    performance: { now: () => reloj.ahora },
    requestAnimationFrame: (fn) => reloj.frames.push(fn),
    cancelAnimationFrame: () => { reloj.frames = []; },
    localStorage: almacen,
  };
  contexto.window = contexto;
  vm.createContext(contexto);
  for (const archivo of archivos) {
    const ruta = path.join(RAIZ, archivo);
    vm.runInContext(fs.readFileSync(ruta, 'utf8'), contexto, { filename: ruta });
  }
  return { Parejas: contexto.Parejas, reloj, almacen };
}

/** Generador pseudoaleatorio reproducible (mulberry32). */
function semilla(n) {
  let a = n >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

module.exports = { cargar, crearAlmacen, semilla };

/** Los arrays y objetos creados dentro del contexto aislado tienen otro prototipo: se normalizan para comparar. */
function plano(valor) {
  return valor === undefined ? valor : JSON.parse(JSON.stringify(valor));
}

module.exports.plano = plano;

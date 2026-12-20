'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { cargar, semilla, plano } = require('./cargar');

const { Parejas } = cargar(['js/pokemon.js', 'js/juego.js']);
const { barajar, crearMazo, Partida, NIVELES, POKEMON } = Parejas;

/** Mini catálogo para que los tests no dependan de las imágenes reales. */
const catalogo = Array.from({ length: 10 }, (_, i) => ({ id: `p${i}`, nombre: `P${i}`, img: `p${i}.png` }));

/** Índices de las dos cartas de cada pareja: [[i, j], ...] */
function parejas(partida) {
  const porId = new Map();
  partida.cartas.forEach((c) => porId.set(c.pokemon.id, [...(porId.get(c.pokemon.id) || []), c.indice]));
  return [...porId.values()];
}

test('el catálogo real tiene ids únicos y llega para el nivel difícil', () => {
  const ids = POKEMON.map((p) => p.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(POKEMON.length >= NIVELES.dificil.parejas);
});

test('barajar devuelve una permutación y no modifica el original', () => {
  const original = [1, 2, 3, 4, 5, 6];
  for (let s = 0; s < 50; s++) {
    const resultado = barajar(original, semilla(s));
    assert.deepEqual(plano(original), [1, 2, 3, 4, 5, 6]);
    assert.deepEqual(plano([...resultado].sort()), [...original].sort());
  }
});

test('barajar de una lista vacía o de un elemento', () => {
  assert.deepEqual(plano(barajar([])), []);
  assert.deepEqual(plano(barajar(['a'])), ['a']);
});

test('barajar reparte cada elemento por todas las posiciones', () => {
  const vistos = Array.from({ length: 4 }, () => new Set());
  const aleatorio = semilla(7);
  for (let i = 0; i < 400; i++) {
    barajar([0, 1, 2, 3], aleatorio).forEach((v, pos) => vistos[v].add(pos));
  }
  vistos.forEach((posiciones) => assert.equal(posiciones.size, 4));
});

test('crearMazo: cada Pokémon aparece exactamente dos veces y todo empieza boca abajo', () => {
  const mazo = crearMazo(catalogo, 6, semilla(1));
  assert.equal(mazo.length, 12);
  assert.deepEqual(plano(mazo.map((c) => c.indice)), [...Array(12).keys()]);
  assert.ok(mazo.every((c) => c.estado === 'oculta'));
  const cuenta = new Map();
  mazo.forEach((c) => cuenta.set(c.pokemon.id, (cuenta.get(c.pokemon.id) || 0) + 1));
  assert.equal(cuenta.size, 6);
  assert.ok([...cuenta.values()].every((n) => n === 2));
});

test('crearMazo elige Pokémon distintos en partidas distintas', () => {
  const aleatorio = semilla(3);
  const conjuntos = new Set();
  for (let i = 0; i < 20; i++) {
    conjuntos.add(crearMazo(catalogo, 4, aleatorio).map((c) => c.pokemon.id).sort().join());
  }
  assert.ok(conjuntos.size > 1);
});

test('crearMazo no separa las parejas en mitades fijas del tablero', () => {
  const aleatorio = semilla(11);
  let ambasEnLaMismaMitad = 0;
  for (let i = 0; i < 50; i++) {
    const partida = new Partida({ id: 't', parejas: 8 }, catalogo, aleatorio);
    ambasEnLaMismaMitad += parejas(partida).filter(([a, b]) => (a < 8) === (b < 8)).length;
  }
  assert.ok(ambasEnLaMismaMitad > 0);
});

test('crearMazo falla con un mensaje claro si faltan imágenes', () => {
  assert.throws(() => crearMazo(catalogo, 11), /Hacen falta 11 imágenes y solo hay 10/);
});

test('crearMazo no reutiliza los objetos del catálogo entre cartas de forma peligrosa', () => {
  const mazo = crearMazo(catalogo, 2, semilla(2));
  mazo[0].estado = 'visible';
  assert.ok(mazo.slice(1).every((c) => c.estado === 'oculta'));
});

test('partida: acierto suma pareja e intento y deja las cartas emparejadas', () => {
  const p = new Partida({ id: 't', parejas: 3 }, catalogo, semilla(4));
  const [[a, b]] = parejas(p);
  assert.equal(p.voltear(a).tipo, 'primera');
  const r = p.voltear(b);
  assert.equal(r.tipo, 'acierto');
  assert.equal(p.parejasEncontradas, 1);
  assert.equal(p.intentos, 1);
  assert.equal(p.cartas[a].estado, 'emparejada');
  assert.equal(p.cartas[b].estado, 'emparejada');
});

test('partida: la misma carta dos veces no cuenta', () => {
  const p = new Partida({ id: 't', parejas: 3 }, catalogo, semilla(4));
  p.voltear(0);
  assert.equal(p.voltear(0).tipo, 'ignorada');
  assert.equal(p.intentos, 0);
});

test('partida: fallo bloquea el tablero hasta ocultarFallo', () => {
  const p = new Partida({ id: 't', parejas: 3 }, catalogo, semilla(4));
  const [[a], [c, d]] = parejas(p);
  p.voltear(a);
  assert.equal(p.voltear(c).tipo, 'fallo');
  assert.equal(p.intentos, 1);
  assert.equal(p.voltear(d).tipo, 'ignorada', 'bloqueada mientras se ve el fallo');
  const tapadas = p.ocultarFallo();
  assert.equal(tapadas.length, 2);
  assert.equal(p.cartas[a].estado, 'oculta');
  assert.equal(p.cartas[c].estado, 'oculta');
  assert.equal(p.voltear(d).tipo, 'primera');
});

test('partida: las cartas emparejadas no se pueden volver a usar', () => {
  const p = new Partida({ id: 't', parejas: 3 }, catalogo, semilla(4));
  const [[a, b]] = parejas(p);
  p.voltear(a);
  p.voltear(b);
  assert.equal(p.voltear(a).tipo, 'ignorada');
  assert.equal(p.voltear(b).tipo, 'ignorada');
  assert.equal(p.intentos, 1);
  assert.equal(p.parejasEncontradas, 1);
});

test('partida: índices inválidos se ignoran', () => {
  const p = new Partida({ id: 't', parejas: 3 }, catalogo, semilla(4));
  for (const indice of [-1, 6, 1.5, NaN, undefined, null]) {
    assert.equal(p.voltear(indice).tipo, 'ignorada', `índice ${indice}`);
  }
  assert.equal(p.intentos, 0);
});

test('partida: termina al encontrar todas las parejas y luego ignora clics', () => {
  const p = new Partida({ id: 't', parejas: 4 }, catalogo, semilla(9));
  parejas(p).forEach(([a, b]) => {
    assert.equal(p.terminada, false);
    p.voltear(a);
    p.voltear(b);
  });
  assert.equal(p.terminada, true);
  assert.equal(p.intentos, 4);
  assert.equal(p.voltear(0).tipo, 'ignorada');
});

test('partida: ocultarFallo sin un fallo pendiente no tapa nada', { todo: 'Severidad baja: app.js solo lo llama tras un fallo' }, () => {
  const p = new Partida({ id: 't', parejas: 3 }, catalogo, semilla(4));
  p.voltear(0);
  assert.deepEqual(plano(p.ocultarFallo()), []);
  assert.equal(p.cartas[0].estado, 'visible');
});

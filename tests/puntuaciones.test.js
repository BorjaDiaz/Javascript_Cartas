'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { cargar, crearAlmacen, plano } = require('./cargar');

const CLAVE = 'parejas-pokemon:puntuaciones';

function nuevo(opciones) {
  const { Parejas, almacen } = cargar(['js/puntuaciones.js'], opciones);
  return { P: Parejas.Puntuaciones, almacen };
}

test('sin datos guardados el ranking está vacío', () => {
  const { P } = nuevo();
  assert.deepEqual(plano(P.listar('facil')), []);
  assert.equal(P.entraria('facil', 999999, 99), true);
});

test('guardar ordena por tiempo y, a igualdad, por intentos', () => {
  const { P } = nuevo();
  P.guardar('facil', { nombre: 'B', ms: 5000, intentos: 12 });
  P.guardar('facil', { nombre: 'A', ms: 5000, intentos: 9 });
  const r = P.guardar('facil', { nombre: 'C', ms: 3000, intentos: 20 });
  assert.equal(r.posicion, 1);
  assert.deepEqual(plano(P.listar('facil').map((x) => x.nombre)), ['C', 'A', 'B']);
});

test('los niveles no se mezclan y borrar solo afecta a uno', () => {
  const { P } = nuevo();
  P.guardar('facil', { nombre: 'A', ms: 1000, intentos: 8 });
  P.guardar('media', { nombre: 'B', ms: 2000, intentos: 18 });
  P.borrar('facil');
  assert.deepEqual(plano(P.listar('facil')), []);
  assert.equal(P.listar('media').length, 1);
});

test('el ranking guarda como máximo 10 por nivel', () => {
  const { P } = nuevo();
  for (let i = 1; i <= 10; i++) P.guardar('facil', { nombre: `J${i}`, ms: i * 1000, intentos: 8 });
  assert.equal(P.entraria('facil', 11000, 8), false);
  assert.equal(P.entraria('facil', 9500, 8), true);
  assert.equal(P.guardar('facil', { nombre: 'Lento', ms: 20000, intentos: 8 }), null);
  const r = P.guardar('facil', { nombre: 'Rápido', ms: 500, intentos: 8 });
  assert.equal(r.posicion, 1);
  const lista = P.listar('facil');
  assert.equal(lista.length, 10);
  assert.ok(!lista.some((x) => x.nombre === 'J10'));
});

test('el nombre se recorta, se limita a 20 caracteres y vacío pasa a Anónimo', () => {
  const { P } = nuevo();
  P.guardar('facil', { nombre: '   ', ms: 1, intentos: 8 });
  P.guardar('facil', { nombre: '  Borja  ', ms: 2, intentos: 8 });
  P.guardar('facil', { nombre: 'x'.repeat(50), ms: 3, intentos: 8 });
  assert.deepEqual(plano(P.listar('facil').map((x) => x.nombre)), ['Anónimo', 'Borja', 'x'.repeat(20)]);
});

test('el nombre se guarda tal cual, sin interpretar HTML', () => {
  const { P } = nuevo();
  P.guardar('facil', { nombre: '<img src=x onerror=alert(1)>', ms: 1, intentos: 8 });
  assert.equal(P.listar('facil')[0].nombre, '<img src=x onerror=a');
});

test('datos corruptos en el almacenamiento no rompen el juego', () => {
  for (const basura of ['{no es json', '5', '"texto"', 'null', '[]', '{"facil":"x"}', '{"facil":[1,null,"a"]}']) {
    const almacen = crearAlmacen();
    almacen.setItem(CLAVE, basura);
    const { P } = nuevo({ almacen });
    assert.deepEqual(plano(P.listar('facil')), [], `con ${basura}`);
    const r = P.guardar('facil', { nombre: 'A', ms: 1000, intentos: 8 });
    assert.equal(r.posicion, 1, `con ${basura}`);
    assert.equal(P.listar('facil').length, 1, `con ${basura}`);
  }
});

test('registros incompletos o con fecha inválida se descartan al leer', () => {
  const almacen = crearAlmacen();
  almacen.setItem(CLAVE, JSON.stringify({
    facil: [
      { id: 'ok', nombre: 'Bien', ms: 1000, intentos: 8, fecha: '2026-12-20T10:00:00.000Z' },
      { id: 'sin-ms', nombre: 'Mal', intentos: 8, fecha: '2026-12-20T10:00:00.000Z' },
      { id: 'fecha', nombre: 'Mal', ms: 900, intentos: 8, fecha: 'ayer' },
      { id: 'nombre', nombre: 42, ms: 800, intentos: 8, fecha: '2026-12-20T10:00:00.000Z' },
    ],
  }));
  const { P } = nuevo({ almacen });
  assert.deepEqual(plano(P.listar('facil').map((x) => x.id)), ['ok']);
});

test('si el almacenamiento falla, guardar devuelve null y listar no lanza', () => {
  const { P } = nuevo({ almacen: crearAlmacen({ fallaLeer: true, fallaEscribir: true }) });
  assert.deepEqual(plano(P.listar('facil')), []);
  assert.equal(P.guardar('facil', { nombre: 'A', ms: 1, intentos: 8 }), null);
  assert.equal(P.ultimoNombre, '');
  assert.doesNotThrow(() => { P.ultimoNombre = 'A'; });
});

test('recuerda el último nombre usado', () => {
  const { P } = nuevo();
  P.ultimoNombre = 'Borja';
  assert.equal(P.ultimoNombre, 'Borja');
});

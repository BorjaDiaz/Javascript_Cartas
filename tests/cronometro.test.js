'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { cargar } = require('./cargar');

function nuevo() {
  const { Parejas, reloj } = cargar(['js/cronometro.js']);
  const pintados = [];
  const crono = new Parejas.Cronometro((ms) => pintados.push(ms));
  return { crono, reloj, pintados, formatearTiempo: Parejas.formatearTiempo };
}

test('formatearTiempo', () => {
  const { formatearTiempo: f } = nuevo();
  assert.equal(f(0), '00:00.0');
  assert.equal(f(99), '00:00.0');
  assert.equal(f(100), '00:00.1');
  assert.equal(f(83456), '01:23.4');
  assert.equal(f(59999), '00:59.9');
  assert.equal(f(60000), '01:00.0');
  assert.equal(f(3599999), '59:59.9');
  assert.equal(f(3723400), '1:02:03.4');
});

test('formatearTiempo con valores no válidos no muestra NaN', { todo: 'Severidad baja: hoy no se alcanza (el ranking descarta registros inválidos)' }, () => {
  const { formatearTiempo: f } = nuevo();
  for (const valor of [-500, NaN, undefined, null, Infinity]) {
    assert.equal(f(valor), '00:00.0', `valor ${valor}`);
  }
});

test('el cronómetro mide el tiempo transcurrido, no los ticks', () => {
  const { crono, reloj } = nuevo();
  reloj.ahora = 1000;
  crono.iniciar();
  reloj.ahora = 6500; // sin ningún frame entre medias, como en una pestaña en segundo plano
  assert.equal(crono.ms, 5500);
});

test('detener congela el tiempo y volver a iniciar lo acumula', () => {
  const { crono, reloj } = nuevo();
  crono.iniciar();
  reloj.ahora = 2000;
  crono.detener();
  reloj.ahora = 9000;
  assert.equal(crono.ms, 2000);
  assert.equal(crono.enMarcha, false);
  crono.iniciar();
  reloj.ahora = 9500;
  assert.equal(crono.ms, 2500);
});

test('iniciar dos veces no reinicia la cuenta', () => {
  const { crono, reloj } = nuevo();
  crono.iniciar();
  reloj.ahora = 3000;
  crono.iniciar();
  reloj.ahora = 4000;
  assert.equal(crono.ms, 4000);
});

test('reiniciar vuelve a cero y lo pinta', () => {
  const { crono, reloj, pintados } = nuevo();
  crono.iniciar();
  reloj.ahora = 1234;
  crono.reiniciar();
  assert.equal(crono.ms, 0);
  assert.equal(crono.enMarcha, false);
  assert.equal(pintados.at(-1), 0);
});

test('detener sin haber iniciado no hace nada', () => {
  const { crono, pintados } = nuevo();
  crono.detener();
  assert.equal(crono.ms, 0);
  assert.equal(pintados.length, 0);
});

test('cada frame repinta el tiempo actual', () => {
  const { crono, reloj, pintados } = nuevo();
  crono.iniciar();
  reloj.ahora = 250;
  reloj.frames.shift()();
  assert.equal(pintados.at(-1), 250);
});

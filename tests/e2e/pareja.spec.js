'use strict';

const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { test, expect } = require('@playwright/test');

const INDEX = pathToFileURL(path.join(__dirname, '..', '..', 'index.html')).href;

/** Índices de dos cartas iguales y de dos distintas, leídos del DOM. */
async function elegirCartas(page) {
  const nombres = await page.locator('.carta .carta__nombre').allTextContents();
  const pareja = nombres.reduce((acc, n, i) => {
    acc[n] = [...(acc[n] || []), i];
    return acc;
  }, {});
  const [iguales] = Object.values(pareja);
  const distinta = nombres.findIndex((n) => n !== nombres[iguales[0]]);
  return { iguales, distinta };
}

const carta = (page, i) => page.locator(`.carta[data-indice="${i}"]`);

async function esperarReparto(page) {
  await page.goto(INDEX);
  await expect(page.locator('#tablero')).toHaveClass(/tablero--repartiendo/);
  await expect(page.locator('#tablero')).not.toHaveClass(/tablero--repartiendo/);
}

test('la tonga está a la derecha del tablero al empezar el reparto', async ({ page }) => {
  await page.goto(INDEX);
  await expect(page.locator('#tablero')).toHaveClass(/tablero--repartiendo/);
  const { tablero, ultima } = await page.evaluate(() => {
    const huecos = [...document.querySelectorAll('.hueco')];
    const ultimo = huecos.reduce((a, b) => (parseFloat(b.style.getPropertyValue('--retraso')) > parseFloat(a.style.getPropertyValue('--retraso')) ? b : a));
    return {
      tablero: document.querySelector('#tablero').getBoundingClientRect().right,
      ultima: ultimo.getBoundingClientRect().left,
    };
  });
  expect(ultima).toBeGreaterThan(tablero);
});

test('al hacer pareja sale un +1 que luego desaparece', async ({ page }) => {
  await esperarReparto(page);
  const { iguales } = await elegirCartas(page);
  await carta(page, iguales[0]).click();
  await carta(page, iguales[1]).click();

  await expect(page.locator('.punto')).toHaveCount(1);
  await expect(page.locator('.punto')).toHaveText('+1');
  await expect(page.locator('.punto')).toHaveCount(0, { timeout: 3000 });
  await expect(page.locator('#parejas')).toHaveText('1');
});

test('al fallar no sale ningún +1', async ({ page }) => {
  await esperarReparto(page);
  const { iguales, distinta } = await elegirCartas(page);
  await carta(page, iguales[0]).click();
  await carta(page, distinta).click();

  await expect(page.locator('#aviso')).toContainText('no son pareja');
  await expect(page.locator('.punto')).toHaveCount(0);
});

test('con "reducir movimiento" no sale el +1 pero la pareja cuenta igual', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(INDEX);
  const { iguales } = await elegirCartas(page);
  await carta(page, iguales[0]).click();
  await carta(page, iguales[1]).click();

  await expect(page.locator('#parejas')).toHaveText('1');
  await expect(page.locator('.punto')).toHaveCount(0);
});

'use strict';

const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { test, expect } = require('@playwright/test');

const INDEX = pathToFileURL(path.join(__dirname, '..', '..', 'index.html')).href;
const CLAVE_RANKING = 'parejas-pokemon:puntuaciones';

/** Gana el nivel actual: las caras están en el DOM aunque estén ocultas, así que se emparejan por nombre. */
async function completarTablero(page) {
  const nombres = await page.locator('.carta .carta__nombre').allTextContents();
  const indicesPorNombre = new Map();
  nombres.forEach((nombre, indice) => {
    indicesPorNombre.set(nombre, [...(indicesPorNombre.get(nombre) || []), indice]);
  });
  for (const [a, b] of indicesPorNombre.values()) {
    await page.locator(`.carta[data-indice="${a}"]`).click();
    await page.locator(`.carta[data-indice="${b}"]`).click();
  }
}

test.beforeEach(async ({ page }) => {
  await page.goto(INDEX);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
});

test('Enter en el campo de nombre guarda la puntuación y abre el ranking', async ({ page }) => {
  await completarTablero(page);
  await expect(page.locator('#dlg-victoria')).toBeVisible();

  await page.locator('#nombre').fill('Prueba');
  await page.keyboard.press('Enter');

  await expect(page.locator('#dlg-ranking')).toBeVisible();
  await expect(page.locator('#ranking-tabla')).toContainText('Prueba');
  const guardado = await page.evaluate((clave) => localStorage.getItem(clave), CLAVE_RANKING);
  expect(guardado).toContain('Prueba');
});

test('el botón Guardar puntuación también guarda', async ({ page }) => {
  await completarTablero(page);
  await page.locator('#nombre').fill('Otra');
  await page.getByRole('button', { name: 'Guardar puntuación' }).click();

  await expect(page.locator('#ranking-tabla')).toContainText('Otra');
});

test('Jugar otra vez no guarda nada y empieza una partida nueva', async ({ page }) => {
  await completarTablero(page);
  await page.getByRole('button', { name: 'Jugar otra vez' }).click();

  await expect(page.locator('#dlg-victoria')).toBeHidden();
  await expect(page.locator('#parejas')).toHaveText('0');
  const guardado = await page.evaluate((clave) => localStorage.getItem(clave), CLAVE_RANKING);
  expect(guardado).toBeNull();
});

'use strict';

const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { test, expect } = require('@playwright/test');

const INDEX = pathToFileURL(path.join(__dirname, '..', '..', 'index.html')).href;

test('las cartas se reparten y, al terminar, se puede jugar', async ({ page }) => {
  await page.goto(INDEX);
  await expect(page.locator('#tablero')).toHaveClass(/tablero--repartiendo/);
  await expect(page.locator('#tablero')).not.toHaveClass(/tablero--repartiendo/);

  await page.locator('.carta[data-indice="0"]').click();
  await expect(page.locator('.carta[data-indice="0"]')).toHaveAttribute('data-estado', 'visible');
});

test('cada nivel se vuelve a repartir y termina con todas las cartas en su sitio', async ({ page }) => {
  await page.goto(INDEX);
  for (const nivel of ['media', 'dificil']) {
    await page.locator(`.nivel[data-nivel="${nivel}"]`).click();
    await expect(page.locator('#tablero')).not.toHaveClass(/tablero--repartiendo/);
    const sinMover = await page.evaluate(() => [...document.querySelectorAll('.hueco')]
      .every((h) => getComputedStyle(h).translate === 'none' || getComputedStyle(h).translate === '0px'));
    expect(sinMover).toBe(true);
  }
});

test('con "reducir movimiento" no hay reparto: el tablero es jugable al instante', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(INDEX);
  await expect(page.locator('#tablero')).not.toHaveClass(/tablero--repartiendo/);
  await page.locator('.carta[data-indice="0"]').click({ timeout: 1000 });
  await expect(page.locator('.carta[data-indice="0"]')).toHaveAttribute('data-estado', 'visible');
});

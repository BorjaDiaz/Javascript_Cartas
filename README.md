# Parejas Pokémon

Juego de memoria en HTML, CSS y JavaScript sin dependencias. Da la vuelta a dos cartas por turno, encuentra todas las parejas y entra en el ranking de cada nivel.

## Cómo jugar

- Elige nivel: **Fácil** (8 parejas), **Media** (18) o **Difícil** (32).
- El reloj arranca al girar la primera carta.
- Si las dos cartas no coinciden, se vuelven a tapar y cuenta como intento.
- Al terminar puedes guardar tu nombre. El ranking ordena por tiempo y, a igualdad, por intentos.

Cada partida elige Pokémon distintos de un catálogo de 54 y los reparte al azar por todo el tablero.

## Ejecutarlo

Abre `index.html` en el navegador. No necesita servidor ni instalación.

Para publicarlo, sirve la carpeta tal cual (por ejemplo con GitHub Pages: *Settings → Pages → Deploy from branch*).

## Desarrollo

El juego no tiene dependencias. Para los tests y los linters hace falta Node 20 o superior:

```
npm install      # solo herramientas de desarrollo
npm test         # tests unitarios de la lógica (node --test)
npm run lint     # ESLint, Stylelint y html-validate
npm run check    # las dos cosas
```

Los tests cargan los scripts tal cual, con reloj y almacenamiento simulados, y cubren barajado, reglas de la partida, cronómetro y ranking (incluidos datos guardados corruptos).

## Estructura

```
index.html            Página y diálogos (victoria, ranking)
css/estilos.css       Diseño: tapete, cartas, marcador, diálogos, móvil
css/fuente.css        Tipografía incrustada para que funcione con doble clic
js/pokemon.js         Catálogo de cartas (añade aquí nuevas imágenes)
js/juego.js           Lógica de la partida, sin DOM: barajar, voltear, aciertos
js/cronometro.js      Cronómetro por marcas de tiempo (preciso aunque la pestaña se pause)
js/puntuaciones.js    Ranking por nivel en localStorage (top 10)
js/app.js             Conecta la lógica con la página
tests/                Tests unitarios
img/pokemon/          Imágenes de las cartas
fuentes/              Bricolage Grotesque (.woff2) y su licencia OFL
Documentacion/        Memoria original del proyecto
Prototipos/           Prototipos de las pantallas
```

## Accesibilidad

- Las cartas son botones: se juega con teclado (Tab y Enter o Espacio).
- Los lectores de pantalla anuncian cada carta y el resultado de cada turno.
- Si el sistema pide reducir el movimiento, las cartas cambian sin animación de giro.

## Créditos

Tipografía [Bricolage Grotesque](https://github.com/ateliertriay/bricolage), licencia SIL Open Font License 1.1.
Pokémon y sus imágenes son marcas de Nintendo, Creatures y Game Freak; se usan en un proyecto personal sin ánimo de lucro.

'use strict';

module.exports = {
  extends: ['stylelint-config-standard'],
  rules: {
    // Las clases siguen BEM en español: bloque, bloque__elemento, bloque--modificador.
    'selector-class-pattern': [
      '^[a-z][a-z0-9-]*(__[a-z0-9-]+)?(--[a-z0-9-]+)?$',
      { message: 'Usa BEM: bloque, bloque__elemento o bloque--modificador' },
    ],
    // Transparencias en decimal (0.25), como en el resto del CSS.
    'alpha-value-notation': 'number',
    // Sintaxis clásica (max-width: 640px): la de rangos no funciona en Safari anterior a 16.4.
    'media-feature-range-notation': 'prefix',
    // Safari aún necesita estos prefijos para el giro de cartas y el tamaño de texto en iOS.
    'property-no-vendor-prefix': [true, { ignoreProperties: ['-webkit-backface-visibility', '-webkit-text-size-adjust'] }],
    // Avisa de selectores con especificidad descendente que aquí nunca coinciden sobre el mismo
    // elemento (una carta no puede estar emparejada y fallada a la vez); da falsos positivos.
    'no-descending-specificity': null,
  },
};

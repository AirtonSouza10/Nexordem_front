// Otimizacao dos SVGs da marca sem alterar o desenho (conferido pixel a pixel na Fase 9).
// Uso: npm run marca:otimizar
export default {
  multipass: true,
  floatPrecision: 4,
  plugins: [
    { name: 'preset-default', params: { overrides: { removeDesc: false } } },
    'removeDimensions' === '' ? null : { name: 'sortAttrs' },
  ].filter(Boolean),
};

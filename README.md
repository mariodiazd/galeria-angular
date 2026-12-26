# Horizontes, galería de paisajes en Angular

Actividad 2 de Desarrollo de Aplicaciones en Red. Página publicada: https://mariodiazd.github.io/galeria-angular/

## Uso

```bash
npm install
npm start          # http://localhost:4200
npm test           # pruebas unitarias
npx ng deploy      # compila y publica en GitHub Pages
```

Necesita Node 20.19, 22.12 o 24 y Chrome para las pruebas.

## Estructura

- `src/app/componentes/galeria`: componente principal, con el array de imágenes y el estado.
- `src/app/componentes/tarjeta-imagen`: cada imagen de la galería.
- `src/app/componentes/visor-imagen`: imagen ampliada, navegación y presentación.
- `src/app/directivas/deslizar.ts`: gesto de deslizar en pantallas táctiles.
- `herramientas/generar_paisajes.py`: programa que dibuja las imágenes (Python con NumPy y Pillow).

# para vos

Una experiencia pequeña y progresiva: el mensaje se descubre etapa por etapa,
termina en un rompecabezas de 6 piezas y en una revelación.

## Abrir

No necesita instalación ni build.

- Doble clic en `index.html`, o
- servidor local: `python -m http.server 8000` y abrir `http://localhost:8000`.

Funciona sin internet; las tipografías de Google Fonts son una mejora opcional
y caen a Georgia / system-ui si no cargan.

## Archivos

```
index.html      etapas y textos originales
styles.css      paleta, tipografía, animaciones y responsive
app.js          recorrido entre etapas y revelado palabra por palabra
puzzle.js       rompecabezas: arrastre, toque y teclado
assets/puzzle.svg   ilustración que se arma (proporción 3:2)
```

## Cambiar el mensaje

Cada etapa tiene su texto en `index.html`:

- Fragmentos y mensaje final: `<p class="prose" data-prose>…</p>`.
  El texto se divide en palabras automáticamente al entrar; no hay que tocar nada más.
- Revelación: las tres líneas con `data-chars` (`data-base` y `data-stagger`
  controlan el ritmo).
- Cierre: `.closing__line`.

## Cambiar la imagen del rompecabezas

La imagen vive en `assets/puzzle.svg` y se recorta sola en 6 piezas cuadradas.

- Para usar una foto, reemplazá el archivo por una imagen de **900 × 600**
  (o cualquier 3:2) y actualizá una línea en `styles.css`:

  ```css
  .puzzle{ --puzzle-img: url("assets/puzzle.jpg"); }
  ```

- Evitá detalles importantes justo sobre las líneas de corte
  (a 1/3 y 2/3 de ancho, y a la mitad de alto).

## Detalles

- Sin audio ni reproducción automática.
- Respeta `prefers-reduced-motion`.
- El rompecabezas se puede resolver arrastrando, tocando pieza + lugar,
  o con teclado (Enter para elegir, Tab para recorrer, Enter para colocar).
- “Volver a empezar” reinicia todo el recorrido sin recargar la página.

# Portafolio 3D · Jermin Vasquez

Sitio multipágina estático hecho con **Vite** y **Three.js**. Cada ruta es un HTML propio (mejor SEO y carga más rápida que una SPA).

## Ejecutar en local

```bash
npm install
npm run dev        # http://127.0.0.1:4173
npm test           # build de producción + pruebas de SEO y rendimiento
npm run preview    # sirve la carpeta dist/ en http://127.0.0.1:4173
```

## Estructura

| Carpeta | Contenido |
|---|---|
| `index.html`, `experience/`, `projects/`, `about/`, `contact/` | Una página por ruta |
| `partials/` | Encabezado y pie compartidos (se insertan al compilar) |
| `src/css/` | `base.css` compartido + un CSS por página |
| `src/js/pages/` | Un módulo por página |
| `src/js/three/` | Escenas 3D (se cargan solo cuando son visibles) |
| `public/` | Imágenes, CV, certificado, `robots.txt`, `sitemap.xml` |
| `historial/anterior/` | Código del sitio anterior (rama `main` del repositorio) |
| `historial/gh-pages/` | Versión publicada antes en GitHub Pages |
| `scripts/check-build.mjs` | Pruebas automáticas del build |

## Antes de publicar

- La URL del sitio está en `.env` (`VITE_SITE_URL`). Cámbiala si usas otro dominio, junto con `public/robots.txt` y `public/sitemap.xml`.
- Pega el código de Google Search Console en `index.html` (está comentado).
- Este repositorio local **no tiene remoto** y tiene un hook que bloquea `git push`: nada se sube a GitHub sin tu aprobación.

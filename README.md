# calculadoraspyme

Sitio estático de [calculadoraspyme.com](https://calculadoraspyme.com): calculadoras gratis para emprendedores y pymes de Argentina. HTML, CSS y JS sin dependencias. Se publica con el Git de Hostinger (rama `main`).

## Calculadora de sellos del etiquetado frontal

### Español

**Qué resuelve.** Una pyme alimenticia carga la tabla nutricional de su producto y ve qué sellos de advertencia de la Ley 27.642 le corresponden (azúcares, grasas totales, grasas saturadas, sodio y calorías), qué leyendas precautorias aplican (edulcorantes, cafeína) y el motivo de cada uno. Es orientativa: el rotulado final lo valida un profesional.

```mermaid
flowchart LR
    A[Tabla nutricional<br/>por porción o cada 100 g/ml] --> B[Llevar a 100 g o 100 ml]
    B --> C{¿Agrega azúcar,<br/>grasas o sodio?<br/>¿Producto exento?}
    C -- no / exento --> D[Sin sellos]
    C -- sí --> E[Comparar con la Tabla 1<br/>del Decreto 151/2022]
    E --> F[Sellos, leyendas<br/>y motivo de cada uno]
```

**Fuentes.** Los límites están en un solo lugar, `assets/sellos.js`, con la norma de cada uno:

- [Decreto 151/2022](https://servicios.infoleg.gob.ar/infolegInternet/anexos/360000-364999/362577/norma.htm), Anexo I, art. 6, Tabla 1 (límites de la primera y la segunda etapa; rige la segunda).
- [Resolución Conjunta 7/2022](https://servicios.infoleg.gob.ar/infolegInternet/anexos/370000-374999/371965/norma.htm): incorpora los límites al Código Alimentario (art. 226) y exceptúa al azúcar, los aceites vegetales, los frutos secos y la sal. Su Anexo II tiene el diseño de los sellos y el texto de las leyendas, que esta página no reproduce.
- [Disposición ANMAT 11362/2024](https://servicios.infoleg.gob.ar/infolegInternet/anexos/405000-409999/407673/norma.htm) y su Manual de Aplicación: factores de 4 kcal por gramo de azúcar y 9 kcal por gramo de grasa.

El decreto aplica el sello cuando el valor es "igual o mayor" al límite, y así calcula la página; el manual de ANMAT dice "supera". La diferencia se aclara en la página.

**Correrla en local** (PowerShell, desde la carpeta del repo; el sitio usa rutas absolutas, así que hace falta un servidor):

```powershell
python -m http.server 8000
```

Después abrí http://localhost:8000/sellos-etiquetado-frontal/.

**Tests** (Node 18 o más nuevo, sin instalar nada):

```powershell
node --test tests/sellos.test.js tests/enlaces.test.js
```

GitHub Actions corre lo mismo en cada push y en cada pull request. Las carpetas `tests/` y `.github/` quedan bloqueadas en el sitio publicado por una regla de `.htaccess`.

**Publicación y costo.** Se publica igual que el resto del sitio, al mergear a `main`. No usa servicios pagos ni guarda datos: el cálculo corre en el navegador. Para sacarla, borrá la carpeta `sellos-etiquetado-frontal/`, `assets/sellos.js`, su línea del sitemap y los enlaces del menú y la portada.

### English

**What it does.** A small food producer enters a product's nutrition facts and sees which Argentine front-of-pack warning seals (Law 27,642) apply: added sugars, total fat, saturated fat, sodium and calories, plus the sweetener and caffeine warning legends, with the reason for each. It is guidance only; a professional signs off the final label.

The diagram above shows the flow: values are scaled to 100 g or 100 ml, products without added sugar, fat or sodium (or exempt products such as table sugar, vegetable oils, nuts and salt) get no seals, and the rest are compared with Table 1 of Decree 151/2022.

**Sources.** All cut-offs live in `assets/sellos.js`, each with its legal source: Decree 151/2022 (Annex I, art. 6, Table 1, second stage in force), Joint Resolution 7/2022 (Food Code art. 226 and exemptions; its Annex II holds the official seal artwork and legend wording, which this page does not reproduce) and ANMAT Disposition 11362/2024 (4 kcal/g for sugar, 9 kcal/g for fat). The decree applies a seal at "equal to or above" the limit, while the ANMAT manual says "exceeds"; the page follows the decree and says so.

**Run it locally** (PowerShell, from the repo folder): `python -m http.server 8000`, then open http://localhost:8000/sellos-etiquetado-frontal/.

**Tests:** `node --test tests/sellos.test.js tests/enlaces.test.js` (Node 18+, no install). GitHub Actions runs the same checks on every push and pull request; `.htaccess` blocks `tests/` and `.github/` on the live site.

**Deploy and cost.** It ships with the rest of the site when merged to `main` (Hostinger Git). No paid services and no data storage: everything runs in the browser. To remove it, delete `sellos-etiquetado-frontal/`, `assets/sellos.js`, its sitemap line and the menu and home links.

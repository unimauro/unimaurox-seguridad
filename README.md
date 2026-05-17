# unimaurox-seguridad

Mapa interactivo de seguridad ciudadana en el Perú, por región.

**Live:** https://unimauro.github.io/unimaurox-seguridad/

## Indicadores incluidos (MVP)

| Indicador | Fuente | Año |
|---|---|---|
| Victimización (% pob. 15+) | INEI — ENAPRES | 2023 |
| Percepción de inseguridad (% pob. 15+) | INEI — ENAPRES | 2023 |
| Homicidios por 100k hab. | Sinadef / INEI | 2023 |
| Denuncias patrimoniales (miles) | PNP | 2023 |

Series temporales 2015-2024 disponibles a nivel nacional para victimización y homicidios.

## Stack

Vanilla HTML + Bootstrap 5 + Leaflet + Chart.js, todo por CDN. Sin build step. GeoJSON departamental tomado de [juaneladio/peru-geojson](https://github.com/juaneladio/peru-geojson).

## Estructura

```
unimaurox-seguridad/
├── index.html
├── css/style.css
├── js/main.js
├── data/
│   ├── peru.geojson
│   └── seguridad_regiones.json
└── README.md
```

## Aviso metodológico

Los valores actuales son **seed referenciales** basados en publicaciones 2022-2024 de INEI, PNP y Sinadef. Verificar contra la fuente original antes de citar. Próxima iteración: scrapers automáticos contra [datos.inei.gob.pe](https://datos.inei.gob.pe/).

La cifra negra (delitos no denunciados) en Perú ronda 85%, por lo que las denuncias PNP no representan la victimización real. Para esa lectura usar ENAPRES.

## Roadmap

- [ ] Scrapers automáticos contra INEI / datos abiertos
- [ ] Series temporales por región
- [ ] Desagregación urbano/rural y por sexo
- [ ] Capa de delitos específicos (feminicidio, extorsión, sicariato)
- [ ] Comparativa Latam (UNODC)
- [ ] Plantillas Ley 27806 para datos no publicados

## Familia unimaurox

- [peru-finanzas-publicas](https://unimauro.github.io/peru-finanzas-publicas/) — Finanzas del Estado
- [unimaurox-colegios](https://unimauro.github.io/unimaurox-colegios/) — Resultados educativos
- [unimaurox-separaciones-denuncias](https://unimauro.github.io/unimaurox-separaciones-denuncias/) — Justicia familiar Latam
- [salariosperu](https://unimauro.github.io/salariosperu/) — Salarios

## Licencia

MIT

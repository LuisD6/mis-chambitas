# Estudio de Mercado Local — Mis Chambitas (Tlapa de Comonfort, Guerrero)

**Fecha:** Junio–Diciembre 2026  
**Área de estudio:** Cabecera municipal de Tlapa de Comonfort y colonias conurbadas (Región de La Montaña, Guerrero, C.P. 41300–41349).

---

## 1. Contexto Demográfico y Económico

- **Población y alcance regional:** De acuerdo con datos del INEGI, el municipio de Tlapa de Comonfort supera los **96,000–102,000 habitantes**, con más de **66,000 habitantes concentrados en la cabecera urbana**. Además, funciona como el principal centro comercial, bancario, educativo y de servicios de toda la región de **La Montaña** (atendiendo población flotante de municipios vecinos como Alcozauca, Malinaltepec, Metlatónoc y Cochoapa el Grande).
- **Dinámica económica:**
  - Alta actividad de **comercio minorista**, construcción residencial y ampliación de viviendas impulsada por **remesas** de migrantes y comercios locales.
  - Presencia multilingüe (español, náhuatl, mixteco y tlapaneco *me'phaa*), lo que exige una interfaz **visual, sencilla, directa y orientada a móvil** con contacto rápido por **WhatsApp (lada 757)**.
- **Problema detectado en la contratación local:** La mayoría de los servicios de oficio se consiguen por recomendación informal ("de boca en boca") o en grupos locales de Facebook, generando incertidumbre sobre precios justos, disponibilidad real y confiabilidad.

---

## 2. Cobertura Geográfica Aplicada (20 Colonias y Barrios Reales)

Para eliminar búsquedas vacías y cubrir la mancha urbana real de Tlapa (C.P. 41300–41349), la plataforma estandariza estas 20 zonas en todos los filtros, formularios y en **ChambiBot IA**:

1. **Barrios tradicionales y centro:** `Centro`, `San Francisco`, `Caltitlán`, `San Diego`, `El Peligro`, `San Antonio`.
2. **Colonias populares y de crecimiento habitacional/comercial:** `El Tepeyac`, `Aviación`, `Loma Bonita`, `5 de Mayo`, `Constitución`, `Benito Juárez`, `Mirasol`, `FOVISSSTE`, `Cuba`, `Emiliano Zapata`, `La Angostura`, `Vicente Guerrero`, `El Alto`, `Contadero`, `Chapa` *(seleccionadas las 20 de mayor densidad urbana y demanda de servicios)*.

---

## 3. Demanda de Oficios (12 Categorías Prioritarias)

Además de los 8 oficios base de construcción y mantenimiento, el clima cálido de Tlapa, el crecimiento comercial y la autoconstrucción generan alta demanda en 4 categorías adicionales:

| # | Categoría | Demanda típica en Tlapa |
|---|---|---|
| 1 | **Albañilería** | Ampliaciones de cuartos, bardas perimetrales, colado de losas, aplanados y firmes. |
| 2 | **Plomería** | Instalación de tinacos, bombas de agua, boilers solares/de gas, fugas y drenajes. |
| 3 | **Electricidad** | Centros de carga, acometidas CFE, ventiladores de techo, cortocircuitos e iluminación. |
| 4 | **Loseta** | Pisos cerámicos, porcelanato, azulejo en baños y cocinas. |
| 5 | **Pintura** | Fachadas comerciales/residenciales, texturizados y resanado por humedad. |
| 6 | **Carpintería** | Puertas, clósets, libreros y muebles de cocina en madera y melamina. |
| 7 | **Herrería** | Portones corredizos, protecciones para ventanas, barandales y techos de lámina. |
| 8 | **Impermeabilización** | Sellado de losas y techos antes y durante temporada de lluvias, combate al salitre. |
| 9 | **Aire Acondicionado y Refrigeración** | Instalación, carga de gas y mantenimiento de minisplits y refrigeración comercial. |
| 10 | **Cerrajería** | Apertura de chapas sin daño, cambio de cerraduras de seguridad y duplicados a domicilio. |
| 11 | **Tablaroca y Yeso** | Muros divisorios ligeros, plafones decorativos para comercios y oficinas, acabados en yeso. |
| 12 | **Jardinería y Limpieza** | Limpieza profunda de cisternas/tinacos, poda de árboles, deshierbe de terrenos y patios. |

---

## 4. Tabulador Orientativo de Tarifas en Tlapa (MXN)

El estudio de precios locales (mano de obra, sin materiales salvo acuerdo previo) alimenta tanto los perfiles de prueba como el **prompt del asistente ChambiBot IA** para orientar a clientes y trabajadores con rangos realistas:

- **Visita de diagnóstico / revisión:** `$120 – $300 MXN` *(frecuentemente bonificada si se realiza el trabajo)*.
- **Mano de obra por hora (electricidad, plomería, cerrajería, A/C):** `$160 – $320 MXN`.
- **Jornada diaria en obra (albañilería / pintura / impermeabilización):**
  - Oficial / maestro: `$450 – $700 MXN` por día.
  - Ayudante / chalán: `$300 – $450 MXN` por día.
- **Trabajos frecuentes de referencia:**
  - Reparación de fuga visible / cambio de mezcladora o llave: `$350 – $900 MXN`.
  - Instalación de ventilador de techo o cambio de pastilla/apagador: `$250 – $700 MXN`.
  - Mantenimiento preventivo de minisplit: `$550 – $950 MXN`.
  - Apertura / cambio de chapa residencial: `$300 – $750 MXN`.
  - Colocación de loseta / muro de tabique (por m²): `$130 – $280 MXN/m²`.
- **Consideraciones locales:**
  1. **Materiales aparte:** el trabajador cotiza mano de obra; el cliente aporta material de tlapalería/ferretería o acuerda su compra.
  2. **Traslados:** colonias periféricas pueden requerir ajuste mínimo por transporte de herramienta pesada.
  3. **Urgencias nocturnas o domingo/festivos:** incremento habitual del **+30% al +50%**.

---

## 5. Estrategia Móvil y Adopción

- **Android (Samsung / Motorola):** distribución directa mediante **APK instalable** generado con Capacitor + API productiva en Render, evitando fricción para pruebas de campo y equipo.
- **iOS (iPhone 16 Pro Max / 17 Pro Max):** **PWA completa** (`manifest.webmanifest`, `apple-touch-icon`, `viewport-fit=cover`, `safe-area-inset` para Dynamic Island y barra inferior) instalable desde Safari con **"Agregar a pantalla de inicio"**, más enlace directo a **WhatsApp (`wa.me/52757...`)** y llamada telefónica (`tel:`).

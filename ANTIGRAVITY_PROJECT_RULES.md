# Guía Maestra de Arquitectura, Gobernanza y Diseño — `@noxus_mcbo`

Este documento concentra el resumen ejecutivo, las reglas de arquitectura, seguridad y gobernanza, la guía visual (colores, tipografía y estilos) y el prompt listo para ejecutar en **Antigravity**.

---

## 1. Resumen Ejecutivo de Decisiones Técnicas

* **Stack principal:** **Next.js (App Router) + TypeScript (`strict: true`) + Tailwind CSS**.
* **Por qué Next.js y no NestJS en el MVP:**
  * Next.js resuelve interfaz visual, SEO, optimización de imágenes y rutas de servidor en un solo repositorio con despliegue nativo en **Vercel**.
  * NestJS es un *framework* exclusivo de backend que requiere un *frontend* separado; añadiría fricción innecesaria para salir hoy.
  * La lógica de negocio se aislará mediante patrones limpios (`Repository` / `Service` por dominio) para que, si en el futuro se extrae un servicio NestJS o se conecta PostgreSQL, la capa visual no se rompa.
* **Estrategia de datos:**
  * **Fase 1 (Hoy):** Datos *mock/seed* tipados y validados con **Zod** detrás de una interfaz `CatalogRepository`, más carrito/lista de pedido persistido en `localStorage` con salida formateada para **WhatsApp / Instagram DM**.
  * **Fase 2 (Siguiente iteración):** Migración transparente a **PostgreSQL** (Neon/Supabase) + autenticación y panel administrativo protegido.

---

## 2. Reglas de Gobernanza, Arquitectura y Seguridad (`.cursorrules` / Antigravity Rules)

Usa estas reglas como estándar obligatorio del repositorio:

### 2.1 Arquitectura y Organización del Código
1. **Separación por dominios:** Todo el código de negocio vive en `src/modules/<dominio>/` (ej. `src/modules/catalog/`), nunca mezclado dentro de los componentes de página (`src/app/`).
2. **Inversión de dependencias en datos:** La UI y los casos de uso consumen interfaces (`CatalogRepository`), nunca fuentes de datos acopladas. Cambiar de `MockCatalogRepository` a `PostgresCatalogRepository` debe requerir tocar solo el adaptador.
3. **Tipado estricto:** Prohibido el uso de `any` implícito o explícito sin justificación documentada. `strict: true` obligatorio en `tsconfig.json`.
4. **Componentes pequeños y reutilizables:** Separar componentes de presentación (`src/components/ui/`) de componentes de dominio (`src/components/catalog/`).
5. **Convenciones en inglés / UI en español:** Toda convención técnica —nombres de archivos, carpetas, rutas (`/products/[slug]`), identificadores, tipos, valores de *enums* de dominio, comentarios en código/SQL/`.env`, commits y documentación (`README.md`)— debe escribirse en **inglés**. Únicamente los textos visibles de la interfaz renderizada al usuario final (y mensajes de pedido hacia WhatsApp/DM) se mantienen en **español**.

### 2.2 Seguridad y Calidad
1. **Validación en fronteras:** Todo dato externo (parámetros de URL, formularios, estado hidratado desde `localStorage`, respuestas de API) debe validarse con esquemas **Zod**.
2. **Gestión de secretos:** Ninguna clave o URL privada va en el código fuente. Todo debe declararse en `.env.example` y configurarse en las variables de entorno de Vercel (`Development`, `Preview`, `Production`).
3. **Cabeceras HTTP seguras:** Configurar en `next.config.*`:
   * `X-Content-Type-Options: nosniff`
   * `X-Frame-Options: SAMEORIGIN`
   * `Referrer-Policy: strict-origin-when-cross-origin`
   * `Permissions-Policy: camera=(), microphone=(), geolocation=()`
4. **Sanitización de enlaces externos:** Al construir enlaces de WhatsApp o Instagram (`wa.me`, `instagram.com`), codificar siempre los textos con `encodeURIComponent` y usar `rel="noopener noreferrer"` en enlaces `target="_blank"`.
5. **CI/CD obligatorio:** Ningún cambio pasa a `main` sin superar `lint`, `typecheck` (`tsc --noEmit`) y `build` en GitHub Actions y Preview Deployments en Vercel.

---

## 3. Sistema de Diseño, Colores y Estilos (`@noxus_mcbo`)

Dado que el catálogo nace vinculado a una marca de Instagram (`@noxus_mcbo`) con estética moderna, urbana/editorial y enfocada en producto visual, definimos una paleta de alto contraste, limpia y adaptable (con tokens listos para ajustar en un solo lugar si luego cambian los tonos exactos del logo).

### 3.1 Paleta de Colores Oficial (Tokens CSS / Tailwind — Proporción 60/25/10/5)
* **Filosofía:** Identidad oscura gótica/editorial (`60% #101010 Negro · 25% #343434 Gris carbón · 10% #F2F2F2 Blanco · 5% #850F1C Rojo sangre`) alineada al logotipo oficial `public/images/brand/noxus-logo.png`.

| Token | Rol | Valor HEX | Uso principal |
| :--- | :--- | :--- | :--- |
| `--bg-primary` | Fondo principal (60%) | `#101010` | Fondo general de la tienda (Negro) |
| `--bg-surface` | Superficies / Tarjetas | `#1B1B1B` | Cards de producto, modales, drawer de carrito |
| `--bg-charcoal` | Secciones / Chips (25%) | `#343434` | Tarjetas secundarias, bordes, pills y divisores |
| `--bg-subtle` | Fondo de inputs | `#242424` | Inputs de búsqueda y contenedores internos |
| `--text-primary` | Texto principal (10%) | `#F2F2F2` | Títulos, nombres de producto, precios (Blanco) |
| `--text-secondary` | Texto secundario | `#A8A8B0` | Descripciones, categorías, metadatos |
| `--brand-primary` | Color de marca / CTA (5%) | `#850F1C` | Botones principales y acentos (Rojo sangre) |
| `--brand-accent` | Acento destacado | `#850F1C` | Etiquetas "Pieza única" / "Destacado" |
| `--whatsapp-cta` | Acción de cierre | `#16A34A` | Botón de envío directo de pedido a WhatsApp |
| `--border-subtle` | Bordes y divisores | `#343434` | Contornos de tarjetas, separadores |
| `--status-error` | Error / Agotado | `#DC2626` | Estados "Agotado" o validaciones fallidas |

### 3.2 Tipografía y Jerarquía Visual
* **Fuente principal (UI y cuerpo):** `Plus Jakarta Sans` o `Inter` (vía `next/font/google`).
* **Fuente de títulos / marca (Display):** `Space Grotesk` o `Syne` para encabezados y nombre de la tienda (`NOXUS`), aportando carácter moderno.
* **Escala recomendada:**
  * Nombre de marca / Hero: `2rem` – `3rem` (`font-bold`, `tracking-tight`).
  * Título de producto en card: `0.95rem` – `1rem` (`font-semibold`).
  * Precio: `1.05rem` (`font-bold`, números tabulares `tabular-nums`).
  * Badges / etiquetas: `0.75rem` (`uppercase`, `tracking-wider`, `font-medium`).

### 3.3 Reglas de UI y Fotografía de Producto
* **Relación de aspecto estándar:** `aspect-[4/5]` (vertical estilo Instagram) con `object-cover` para mantener coherencia visual con `@noxus_mcbo`.
* **Mobile-First:** Diseño pensado primero para pantallas de teléfono (de donde vendrá el 80%+ del tráfico desde el enlace en bio de Instagram):
  * Grilla de **2 columnas en móvil** (`grid-cols-2 gap-3`) y **3 a 4 columnas en escritorio** (`md:grid-cols-3 lg:grid-cols-4 gap-6`).
  * Botón flotante o barra inferior accesible para abrir el resumen de selección/carrito con 1 toque.
* **Micro-interacciones:** Transiciones suaves (`transition-all duration-200`), estados `:hover` y `:focus-visible` accesibles, y *skeletons* de carga.

### 3.4 Reglas de UI/UX Minimalista y Concisa (Rol Permanente)
1. **Identidad oscura de alto contraste:** Paleta oficial `60% #101010 / 25% #343434 / 10% #F2F2F2 / 5% #850F1C` con el logotipo oficial (`public/images/brand/noxus-logo.png`) y cero ruido visual.
2. **Product-First Above the Fold:** Sin *hero banners* gigantes ni texto de relleno; en móvil el usuario debe ver búsqueda, filtros y la primera fila de productos de inmediato.
3. **Tarjetas ultra limpias:** Fotografía `aspect-[4/5]`, máximo 2 líneas para el nombre, talla + código (`SKU`), precio tabular en USD y acción rápida de 1 toque.
4. **Visibilidad real de inventario:** Señalar piezas únicas (`stock === 1`) y agotadas (`stock === 0`) con claridad, ofreciendo filtro rápido *"Solo disponibles"*.

---

## 4. Estructura de Carpetas Esperada

```text
noxus-catalog/
├── .github/
│   └── workflows/
│       └── ci.yml                 # Lint + Typecheck + Build en cada PR/Push
├── docs/
│   └── schema.sql                 # Borrador de modelo relacional PostgreSQL (Fase 2)
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   └── health/route.ts    # Healthcheck del servicio
│   │   ├── products/
│   │   │   └── [slug]/page.tsx    # Ficha individual del producto
│   │   ├── globals.css            # Tokens de color y estilos base Tailwind
│   │   ├── layout.tsx             # Header, fuentes, metadatos SEO y estado global
│   │   └── page.tsx               # Catálogo principal con filtros y búsqueda
│   ├── components/
│   │   ├── catalog/               # ProductCard, FilterBar, ProductModal, CartDrawer
│   │   └── ui/                    # Button, Badge, Input, Drawer, Skeleton
│   ├── config/
│   │   └── brand.ts               # Configuración central de @noxus_mcbo (redes, moneda, WhatsApp)
│   └── modules/
│       └── catalog/
│           ├── domain/            # Entidades, tipos e interfaz CatalogRepository
│           ├── infrastructure/    # MockCatalogRepository + productos seed de prueba
│           ├── application/       # Casos de uso (listar, filtrar, buscar, detalle)
│           └── schemas/           # Esquemas de validación Zod
├── .env.example
├── next.config.ts
├── package.json
└── README.md
```

---

## 5. Prompt Maestro para Antigravity (Copiar y Pegar)

```markdown
Actúa como Arquitecto de Software Principal y Senior Full-Stack Engineer especializado en Next.js (App Router), TypeScript estricto, sistemas de diseño y seguridad web.

Objetivo:
Construir desde cero el MVP del catálogo online para la marca "@noxus_mcbo", listo para desplegar hoy mismo en Vercel con arquitectura modular, datos de prueba bien estructurados y estándares empresariales de gobernanza y seguridad. No usar WordPress ni WooCommerce.

Especificaciones técnicas obligatorias:
1. Stack y configuración:
   - Next.js (App Router, última versión estable), TypeScript con `strict: true`, Tailwind CSS, Zod, ESLint y Prettier.
   - Fuentes con `next/font/google`: `Space Grotesk` para títulos/marca y `Plus Jakarta Sans` para interfaz y cuerpo.
   - Define variables CSS en `src/app/globals.css` siguiendo esta paleta: fondo principal `#FAFAFA`, superficies `#FFFFFF`, fondo sutil `#F1F1F3`, texto principal `#0F0F12`, texto secundario `#52525B`, marca primaria `#111115`, acento `#C8A96A`, CTA cierre `#16A34A`, bordes `#E4E4E7`.

2. Arquitectura modular por dominio:
   - Crea `src/config/brand.ts` con la configuración de `@noxus_mcbo` (nombre, handle de Instagram `https://www.instagram.com/noxus_mcbo/`, moneda por defecto, número de WhatsApp configurable por variable de entorno).
   - Crea `src/modules/catalog/` separado en `domain/`, `schemas/` (Zod), `infrastructure/` (`MockCatalogRepository` con al menos 8-10 productos variados de prueba, categorías, etiquetas "Nuevo"/"Destacado", variantes de talla/color y estado de disponibilidad) y `application/` (casos de uso de filtrado, búsqueda y detalle).
   - La interfaz `CatalogRepository` debe desacoplar la lógica de negocio del origen de datos para facilitar la futura migración a PostgreSQL.
   - Incluye en `docs/schema.sql` el diseño inicial relacional en PostgreSQL (tablas `categories`, `products`, `product_variants`, `users` con roles).

3. Funcionalidades del MVP (Mobile-First):
   - Header limpio con identidad de `@noxus_mcbo`, enlace directo a su Instagram y acceso al contador de selección/carrito.
   - Catálogo responsive (2 columnas en móvil, 3-4 en escritorio) con imágenes en proporción `aspect-[4/5]`, búsqueda instantánea por nombre/descripción, filtro por categoría y ordenamiento (destacados, menor precio, mayor precio).
   - Ruta de detalle `/products/[slug]` y vista rápida con selector de variante (talla/color) y cantidad.
   - Carrito / Lista de Consulta persistido en `localStorage` (validado con Zod al leer para evitar corrupción de estado), cálculo exacto de subtotales y botón que genera un mensaje formateado y seguro (`encodeURIComponent`) para enviar el pedido por WhatsApp o copiarlo para Instagram DM.
   - Endpoint `/api/health` devolviendo estado y timestamp.

4. Gobernanza, seguridad y CI/CD:
   - Configura cabeceras HTTP de seguridad en `next.config.ts` (`X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`).
   - Crea `.env.example` documentando variables públicas (`NEXT_PUBLIC_WHATSAPP_NUMBER`, `NEXT_PUBLIC_SITE_URL`, etc.) sin secretos reales.
   - Crea `.github/workflows/ci.yml` ejecutando `npm ci`, `npm run lint`, `npx tsc --noEmit` y `npm run build`.
   - Crea un `README.md` claro con guía de inicio rápido, cómo editar los productos de prueba en `MockCatalogRepository` y pasos de despliegue en Vercel.

Forma de trabajo:
1. Primero muestra brevemente el árbol de archivos y decisiones clave.
2. Luego genera todos los archivos completos y funcionales.
3. Verifica que no haya errores de tipos, imports rotos ni configuraciones incompletas, y dame los comandos exactos para probar en local y desplegar en Vercel hoy mismo.
```

---

## 6. Checklist Rápido para Hoy

- [ ] Crear repositorio en GitHub (ej. `noxus-mcbo-catalog`).
- [ ] Guardar este archivo como `ANTIGRAVITY_PROJECT_RULES.md` en la raíz del proyecto.
- [ ] Ejecutar el **Prompt Maestro** en Antigravity.
- [ ] Verificar localmente con `npm run lint && npx tsc --noEmit && npm run build`.
- [ ] Importar el repositorio en **Vercel**, añadir las variables de `.env.example` y desplegar la URL inicial para compartirla en `@noxus_mcbo`.
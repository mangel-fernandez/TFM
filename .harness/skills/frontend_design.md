# SKILL: diseño de frontend — descomposición de componentes

## Cuándo usar esta skill

La aplica `frontend-designer.md` en Fase A del pipeline LARGE, cuando la feature tiene impacto UI significativo.

## Entradas necesarias

- Spec BDD con escenarios `R-nnn` (qué ve el usuario, cómo interactúa)
- `stack-tecnico.md` §1.1 con patrones frontend acordados
- Diseño de `architect.md` (descomposición estructural, flujos backend→frontend) si aplica

## Proceso de diseño

### 1. Identificar páginas y rutas

Del contexto y la Spec, extrae:
- Rutas nuevas (`/portfolio/[id]`, `/compare`, etc.)
- Layouts que envuelven esas rutas
- Componentes compartidos existentes que se reutilizan

### 2. Descomponer componentes

Para cada página:

1. **División visual:** identifica regiones de la pantalla (header, sidebar, main content, modales).
2. **Responsabilidad única:** cada región → un componente con nombre semántico (`PortfolioChart`, `AssetTable`, `SearchBar`).
3. **Composición:** componentes hijos anidados. Máximo 3 niveles de profundidad por página (si supera, extrae subcomponentes).

### 3. Definir props y tipos

```typescript
// Props mínimas: solo lo que el componente necesita
interface PortfolioChartProps {
  data: TimeSeriesPoint[];
  timeframe: '1M' | '3M' | '1Y';
  onTimeframeChange: (tf: string) => void;
}

// Sin props "por si acaso" — si se necesitan después se añaden
```

### 4. Modelar estados visuales

Por cada componente que carga datos:

| Estado | Comportamiento |
|---|---|
| **Loading** | Skeleton / Spinner (no "Cargando..." texto) |
| **Empty** | Mensaje contextual + CTA (ej: "Añade tu primer activo") |
| **Error** | Alert contextual + botón reintentar (sin crash) |
| **Success** | Datos renderizados normalmente |

Sin excepción: si el componente recibe datos asíncronos, define los 4 estados.

### 5. Diseñar data flow

| Patrón | Cuándo usarlo |
|---|---|
| **Server Component fetch** | Datos iniciales de página, sin interacción del usuario |
| **React Query / SWR** | Datos que cambian con interacción (filtros, búsqueda) |
| **Zustand store** | Estado compartido entre componentes no relacionados (sesión, cartera activa) |
| **Props drilling (máx 2 niveles)** | Estado local de página a hijos directos |

### 6. Documentar eventos

Cada acción del usuario que cambia estado o navega:
```typescript
// Eventos hacia arriba
interface ComponentEvents {
  onSelect: (id: string) => void;
  onDelete: (id: string) => Promise<void>;
}
```

## Convenciones de diseño

- **Server Components por defecto**, Client Components solo cuando hay交互 (eventos, estado, efectos).
- **Nombres de componentes:** `PascalCase`, sufijo descriptivo (`Table`, `Chart`, `Form`, `Card`, `List`).
- **Props booleanas:** prefijo `is`/`has` (`isLoading`, `hasError`).
- **Event handlers:** prefijo `on` (`onSelect`, `onSubmit`).

## Anti-patrones a flag

| Anti-patrón | Alternativa |
|---|---|
| Un componente de página con 500+ líneas | Dividir en subcomponentes por región |
| Props que bajan 4+ niveles sin necesidad | Context / Zustand / Composición |
| Pasar el objeto `data` entero en vez de campos específicos | Props explícitas por campo |
| Mezclar fetch y render en el mismo componente | Separar en container + presentational |
| Sin estado loading/empty/error | Siempre definir — aunque sea un simple div |
| Dependencia directa de API en componente de presentación | Pasar datos ya transformados como props |

## Qué no hacer

- No diseñes backend, BD ni APIs (eso es architect + database-reviewer).
- No generes código de producción — esto es diseño conceptual.
- No asumas librerías no definidas en `stack-tecnico.md` §1.1.

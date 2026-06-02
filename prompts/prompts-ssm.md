# Pruebas E2E con Cypress — Interfaz "Position" (Kanban)

## Descripción del ejercicio

Pruebas End-to-End con Cypress sobre la interfaz "position" del sistema LTI: una vista
tipo kanban que muestra los candidatos de una posición organizados en columnas por fase
del proceso de contratación.

Se cubren dos escenarios:
1. **Carga de la página**: se verifica el título de la posición, que se muestre una columna
   por cada fase, y que cada candidato aparezca en la columna correcta.
2. **Cambio de fase (drag & drop)**: se mueve un candidato entre columnas y se verifica tanto
   el cambio visual como la actualización en backend mediante `PUT`.

Los tests usan `cy.intercept` con fixtures (`interviewFlow.json`, `candidates.json`) para
servir datos deterministas, de modo que son independientes del estado de la base de datos.

## Cómo ejecutar las pruebas

Requisitos: backend en `http://localhost:3010` y frontend en `http://localhost:3000`.

1. Levantar el entorno:
   - Docker (Postgres): `docker-compose up -d` (en la raíz)
   - Backend: `cd backend && npm install && npx prisma generate && npx prisma migrate dev && npx ts-node prisma/seed.ts && npm run dev`
   - Frontend: `cd frontend && npm install && npm start`
2. Ejecutar Cypress (desde `frontend/`):
   - Interactivo: `npm run cypress:open`
   - Headless: `npm run cypress:run`
3. En el Launchpad: **E2E Testing** → navegador → `position.cy.js`.


## Prompts utilizados  Claude Code


### Prompt 1 — Test de carga de la página

Contexto: Estoy escribiendo pruebas E2E con Cypress para la interfaz "position" (kanban) 
del proyecto LTI, en la carpeta `frontend/` (Create React App, React 18). Cypress ya está 
instalado y configurado con baseUrl http://localhost:3000. Ya existen las fixtures 
`cypress/fixtures/interviewFlow.json` y `cypress/fixtures/candidates.json`.

La página vive en la ruta `/positions/:id` y la renderiza `src/components/PositionDetails.js`:
- Hace GET a /positions/:id/interviewFlow y lee `data.interviewFlow.positionName` (título, 
  en un <h2>) y `data.interviewFlow.interviewFlow.interviewSteps` (las fases).
- Hace GET a /positions/:id/candidates (array con fullName, currentInterviewStep, 
  candidateId, applicationId, averageScore).
- Renderiza una columna por fase (componente StageColumn: un Card de react-bootstrap con 
  un `.card-header` que muestra el nombre de la fase y un `.card-body` con las tarjetas).
- Cada candidato es una CandidateCard (Card de react-bootstrap con un `.card-title` con 
  el nombre). Filtra cada candidato a su columna comparando 
  candidate.currentInterviewStep === stage.title.

Tarea: Crea el archivo `cypress/e2e/position.cy.js` con un bloque de pruebas para la CARGA 
de la página. NO modifiques ningún componente del frontend. Usa selectores por texto y 
clases de Bootstrap, nunca IDs autogenerados.

Requisitos:
1. En un beforeEach, intercepta las dos peticiones GET y respóndelas con las fixtures:
   - cy.intercept('GET', '**/positions/*/interviewFlow', { fixture: 'interviewFlow.json' }).as('getInterviewFlow')
   - cy.intercept('GET', '**/positions/*/candidates', { fixture: 'candidates.json' }).as('getCandidates')
   Luego cy.visit('/positions/1') y cy.wait(['@getInterviewFlow', '@getCandidates']).
2. Test "muestra el título de la posición": verifica un <h2> con el texto 
   "Senior Full-Stack Engineer".
3. Test "muestra una columna por cada fase": verifica que hay 3 elementos `.card-header` 
   y que sus textos son "Initial Screening", "Technical Interview" y "Manager Interview".
4. Test "coloca cada candidato en su columna":
   - La columna "Initial Screening" contiene una tarjeta con "Carlos García".
   - La columna "Technical Interview" contiene "John Doe" y "Jane Smith".
   Para localizar la columna: cy.contains('.card-header', NOMBRE_FASE).parent('.card'), 
   y dentro busca el .card-title del candidato.

Usa describe/it con nombres descriptivos en español. No uses cy.wait con milisegundos fijos; 
espera siempre por los alias de los intercepts.


### Prompt 2 — Test de cambio de fase (drag & drop)

En el mismo archivo `cypress/e2e/position.cy.js`, AÑADE un segundo bloque describe para 
el CAMBIO DE FASE de un candidato mediante drag & drop. No modifiques ningún componente 
del frontend.

Contexto técnico:
- El kanban usa react-beautiful-dnd. Cada tarjeta de candidato es el drag handle y tiene 
  el atributo `data-rbd-drag-handle-draggable-id="<candidateId>"`.
- John Doe tiene candidateId 1 y applicationId 1, y está en la columna "Technical Interview".
- Al arrastrar, el componente hace PUT a /candidates/<candidateId> con body 
  { applicationId, currentInterviewStep }, donde currentInterviewStep es el id numérico 
  de la fase destino. La fase "Manager Interview" tiene id 3.

Requisitos del nuevo bloque:
1. En el beforeEach (puedes reutilizar el patrón del bloque existente): intercepta los dos 
   GET con las fixtures (interviewFlow.json y candidates.json) con alias, intercepta también 
   el PUT con:
   cy.intercept('PUT', '**/candidates/*', { statusCode: 200, body: { message: 'ok' } }).as('updateStage')
   Luego cy.visit('/positions/1') y espera por los alias de los GET.

2. Test "mueve un candidato de Technical Interview a Manager Interview mediante arrastre por 
   teclado":
   - Selecciona el drag handle de John Doe: cy.get('[data-rbd-drag-handle-draggable-id="1"]')
   - Simula el arrastre por teclado disparando eventos keydown sobre ese elemento, en este 
     orden, pasando tanto keyCode como key para máxima compatibilidad con react-beautiful-dnd:
       a) Espacio para levantar:   { keyCode: 32, key: ' ', which: 32 }
       b) Flecha derecha para mover:{ keyCode: 39, key: 'ArrowRight', which: 39 }
       c) Espacio para soltar:      { keyCode: 32, key: ' ', which: 32 }
     Usa .focus() antes del primer evento. Si hace falta, añade { force: true } en los triggers.

3. Verifica el resultado:
   - Visual: la columna "Manager Interview" ahora contiene una tarjeta con "John Doe".
     (Localiza el .card-header con texto "Manager Interview", sube con .parent('.card') y 
     dentro busca el .card-title "John Doe".)
   - Backend: cy.wait('@updateStage') y comprueba que la petición fue a /candidates/1 y que 
     el body es { applicationId: 1, currentInterviewStep: 3 }.

Usa describe/it con nombres en español. Selectores estables (texto y clases de Bootstrap, 
y los data-rbd-* de la librería). No uses cy.wait con milisegundos fijos para esperar la red.

## Prompts utilizados  Claude AI

## Prompts de planificación y diagnóstico (Claude.ai)

El ejercicio se trabajó con un flujo dual: **Claude.ai** para entender el reto, planificar
por fases, diseñar las fixtures y diagnosticar problemas de entorno; **Claude Code** para
generar el código de los tests. Estos son los prompts (destilados) usados en la fase de
planificación y resolución:

### Planificación inicial
Tengo el repositorio base de un ejercicio de QA con Cypress que pide "probar la interfaz
position que creé anteriormente". Analiza el repo: ¿necesito haber hecho el ejercicio
anterior (el kanban) o el repo base ya lo incluye? Revisa los componentes del frontend
y confírmalo. Luego dame un plan paso a paso para escribir las pruebas E2E.


### Diseño de fixtures
Revisa el controller y el service del backend para los endpoints
GET /positions/:id/interviewFlow y GET /positions/:id/candidates, y dime la estructura
EXACTA del JSON que devuelven (el componente parece leer interviewFlow anidado dos veces).
Con eso, genera las fixtures de Cypress que respeten esa forma real.


### Diagnóstico — error de ts-node en el backend
Al correr el seed del backend (npx ts-node prisma/seed.ts) obtengo este error:
[Debug Failure ... resolveTypeReferenceDirective]. ¿Qué lo causa y cómo lo arreglo?
Revisa las versiones de typescript y ts-node declaradas en package.json.


### Diagnóstico — Cypress no arranca
Cypress falla al verificar con STATUS_ILLEGAL_INSTRUCTION y "bad option: --smoke-test".
¿Es problema de versión, de hardware (CPU/AVX2) o de otra cosa? Mi CPU es un i7-8750H.
Dame el método para identificar la causa real y la solución.


### Diagnóstico — pantalla blanca en Cypress
La ventana de Cypress abre pero el contenido queda en blanco (no renderiza la UI).
¿Qué lo causa en una laptop con GPU dual y cómo lo resuelvo?


### Diagnóstico — avisos de ESLint en los specs
ESLint marca "'cy' is not defined" en todo el spec de Cypress. Al intentar instalar
eslint-plugin-cypress hay conflicto de peer dependencies con la versión de ESLint que
arrastra react-scripts. ¿Cómo resuelvo los avisos sin romper la config de Create React App?


### Revisión de calidad de los tests
Aquí está el spec position.cy.js que generó Claude Code. Revísalo: ¿los tests verifican
algo real o son "test theater"? En particular, confirma que el test de drag & drop
verifica el PUT al backend con el body correcto, no solo el cambio visual.


## Notas y decisiones de entorno

Se resolvieron varias incompatibilidades del repositorio base, documentadas para quien
reproduzca el proyecto:

- **ts-node / TypeScript**: el backend declaraba `ts-node@9`, incompatible con TypeScript 4.9
  (error `resolveTypeReferenceDirective`). Se actualizó a `ts-node@10` y `ts-node-dev@2`.
- **Cypress 13 LTS**: se usó Cypress 13 en lugar de la última versión por incompatibilidad
  del binario de Electron con el entorno local (`STATUS_ILLEGAL_INSTRUCTION`).
- **Aceleración por GPU**: el Electron de Cypress no renderizaba (pantalla en blanco). Se
  ejecuta con `ELECTRON_DISABLE_GPU=1`, configurado en los scripts `cypress:open` /
  `cypress:run` vía `cross-env`.
- **ESLint**: se añadió `cypress/.eslintrc.json` (`env: mocha` + globals de Cypress) para
  resolver los avisos `'cy' is not defined`, evitando conflictos de versión con `react-scripts`.
- **Selectores**: no se modificaron los componentes; se usan selectores por texto, clases de
  Bootstrap y los atributos `data-rbd-*` de react-beautiful-dnd.
- **Endpoint de actualización**: el componente usa `PUT /candidates/:id` (no `/candidate/:id/stage`).
- **Carpeta de specs**: `cypress/e2e/position.cy.js` (convención de Cypress 10+) en lugar de
  `cypress/integration/position.spec.js`.
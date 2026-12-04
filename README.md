# UADEnet - Gestión Académica y Planificación

Frontend React, TypeScript y Vite del módulo de Gestión Académica.

## Estado actual

Todas las pantallas activas consumen el backend. El modo demo, los datos de ejemplo en
`localStorage` y las pantallas mock fueron eliminados. Una autenticación exitosa siempre
abre `AppReal` y las altas, consultas y modificaciones se realizan mediante los servicios
HTTP de `src/services`. En desarrollo, la ruta `/preview` muestra el panel sin autenticar
ni datos, para revisar la interfaz con Spring Boot apagado.

La autenticación disponible hoy es la sesión local del backend:

- `POST /api/auth/login` crea la sesión;
- `GET /api/auth/me` reconstruye la sesión al recargar;
- `POST /api/auth/logout` la invalida;
- Axios envía la cookie `JSESSIONID` con `withCredentials`;
- un `401` durante el uso vuelve al login e informa que la sesión venció;
- una cuenta sin permiso `ADMINISTRATIVO` no entra al portal.

No hay llamadas desde el frontend a rutas inexistentes como `/api/usuarios`.

## Inicio local

1. Copiar `.env.example` como `.env`.
2. Configurar `VITE_API_URL=http://localhost:8080`.
3. Ejecutar `npm install`.
4. Ejecutar `npm run dev`.

```powershell
npm.cmd run dev
```

## Pantallas conectadas

| Sección | API utilizada |
| --- | --- |
| Carreras | `/api/v1/academica/carreras` |
| Planes | `/api/v1/academica/carreras/{id}/planes` y `/api/v1/academica/planes/{id}` |
| Asignaturas | `/api/v1/academica/planes/{id}/asignaturas` |
| Correlatividades | `/api/v1/academica/asignaturas/{id}/correlatividades`; devuelve condiciones agrupadas por tipo y cada materia correlativa con ID, código y nombre |
| Sedes y aulas | Sólo lectura: `GET /api/v1/planificacion/sedes`, `GET /sedes/{id}/aulas` y `POST /sedes/sincronizar`. Muestra únicamente lo vinculado a Backoffice (`backofficeSiteId` / `backofficeLocationId`); los selectores de cursos y asignaciones ofrecen sólo sedes y aulas `ACTIVE`. |
| Cursos | `/api/v1/planificacion/cursos`, horario, condiciones de regularidad y consultas `/cursos/{id}/docentes` y `/cursos/{id}/alumnos` |
| Docentes por curso | `GET` y `POST /api/v1/planificacion/cursos/{id}/docentes` con `{docenteId, rol}`, `PUT …/docentes/{docenteId}` con `{rol}` para cambiar el rol y `DELETE …/docentes/{docenteId}` para quitarlo (con confirmación). El `docenteId` es el userId (UUID) de CORE/Backoffice. Un solo titular por curso y sin superposición horaria del docente: las reglas las aplica el backend y la pantalla muestra su mensaje. Los alumnos siguen siendo sólo lectura. |
| Asignaciones | `/api/v1/planificacion/asignaciones` |
| Agenda | `/api/v1/planificacion/aulas/{id}/agenda?desde=&hasta=` |
| Períodos | `/api/v1/planificacion/periodos` |
| Turnos | `/api/v1/planificacion/turnos-examen` |
| Regularidad | `GET /api/v1/regularidad/cursos/{cursoId}` y correlativas de la asignatura |

Los formularios anticipan las reglas del backend y bloquean el doble envío. La pantalla de
planes sólo habilita `Activo` si el plan tiene asignaturas y no
es de un año futuro; así, un plan futuro queda como borrador. Los selectores de cursos y
asignaciones ofrecen sólo asignaturas de planes activos, y los de cursos sólo períodos no
finalizados. El detalle de un curso muestra únicamente los cambios de estado permitidos.

La agenda selecciona un aula, consulta un rango de 42 días para cubrir el mes visible y
muestra las reservas del día elegido.

En la edición de un curso, docentes y alumnos son secciones de consulta. El frontend
obtiene ambas listas mediante sus endpoints `GET` y no muestra formularios de alta,
inscripción ni modificación de resultados en esa pantalla.

La creación del curso exige `asistenciaMinima` (0–100) y `promedioMinimo` (0–10).
Ambos campos pueden modificarse desde la administración del curso. La pantalla de
Regularidad sólo solicita elegir el curso: no pide un ID de alumno ni valores obtenidos,
y combina los mínimos persistidos con las correlativas de la asignatura.

La pantalla de correlatividades cancela las consultas anteriores al cambiar de
asignatura, ignora respuestas tardías y no ofrece materias ya configuradas ni de años
posteriores. Un rechazo al agregar, como un ciclo, se muestra sin bloquear la pantalla.

## Estructura

```text
src/
├── app/             store, hooks y navegación
├── components/      componentes reutilizables
├── features/real/   pantallas conectadas al backend
├── layouts/         estructura general de la aplicación
├── services/        cliente Axios, servicios y slices de Redux
├── types/           contratos TypeScript de la API
└── App.tsx          autenticación y entrada a la aplicación real
```

## Integración con CORE

El frontend todavía no usa el login ni el gateway de CORE. No debe configurarse una URL
ficticia para simular esa integración. La migración requiere primero que CORE publique
el módulo y confirme el mapeo de rutas, JWT, permisos y ambientes.

Los pedidos necesarios y las brechas comprobadas están en
[`INTEGRACION_CORE.md`](../Backend/Backend/docs/INTEGRACION_CORE.md).

## Verificación

```powershell
npm.cmd run lint
npm.cmd run build
```

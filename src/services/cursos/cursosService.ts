import { authAxios } from "../api/authAxios";
import type {
  AsignarDocenteCurso,
  ActualizarHorarioCurso,
  ActualizarInscripcionCurso,
  CrearInscripcionCurso,
  CrearCurso,
  Curso,
  CursoDetalle,
  DocenteCurso,
  RolDocenteCurso,
} from "../../types/api";

const BASE = "/api/v1/planificacion/cursos";

export const cursosService = {
  listar: (periodoId?: number) =>
    authAxios
      .get<Curso[]>(BASE, { params: periodoId ? { periodoId } : undefined })
      .then((r) => r.data),
  obtener: (id: number) =>
    Promise.all([
      authAxios.get<{
        curso: Curso & { asignatura: { id: number }; periodo: { id: number } }
      }>(`${BASE}/${id}`),
      authAxios.get<CursoDetalle['docentes']>(`${BASE}/${id}/docentes`),
      authAxios.get<CursoDetalle['inscripciones']>(`${BASE}/${id}/alumnos`),
      authAxios.get<CursoDetalle['regularidad']>(`/api/v1/regularidad/cursos/${id}`),
    ]).then(([detalle, docentes, alumnos, regularidad]) => ({
      ...detalle.data.curso,
      asignaturaId: detalle.data.curso.asignatura.id,
      periodoId: detalle.data.curso.periodo.id,
      docentes: docentes.data,
      inscripciones: alumnos.data,
      regularidad: regularidad.data,
    })),
  crear: (datos: CrearCurso) =>
    authAxios.post<Curso>(BASE, datos).then((r) => r.data),
  actualizarEstado: (id: number, estado: string) =>
    authAxios.put(`${BASE}/${id}/estado`, { estado }).then(() => undefined),
  actualizarHorario: (id: number, datos: ActualizarHorarioCurso) =>
    authAxios.put(`${BASE}/${id}/horario`, datos).then(() => undefined),
  listarDocentes: (id: number) =>
    authAxios.get<DocenteCurso[]>(`${BASE}/${id}/docentes`).then((r) => r.data),
  asignarDocente: (id: number, datos: AsignarDocenteCurso) =>
    authAxios.post(`${BASE}/${id}/docentes`, datos).then(() => undefined),
  // DELETE → 204. 404 si el docente no está asignado o el curso no existe; 400 si el curso está
  // finalizado o cancelado.
  quitarDocente: (cursoId: number, docenteId: string) =>
    authAxios
      .delete(`${BASE}/${cursoId}/docentes/${encodeURIComponent(docenteId)}`)
      .then(() => undefined),
  // PUT → 200 { id, docenteId, rol }. 400 si el curso ya tiene titular o está finalizado/cancelado.
  cambiarRolDocente: (cursoId: number, docenteId: string, rol: RolDocenteCurso) =>
    authAxios
      .put<DocenteCurso>(`${BASE}/${cursoId}/docentes/${encodeURIComponent(docenteId)}`, { rol })
      .then((r) => r.data),
  guardarInscripcion: (id: number, datos: CrearInscripcionCurso) =>
    authAxios.post(`${BASE}/${id}/inscripciones`, datos).then(() => undefined),
  actualizarInscripcion: (
    id: number,
    alumnoId: string,
    datos: ActualizarInscripcionCurso,
  ) =>
    authAxios
      .put(`${BASE}/${id}/inscripciones/${encodeURIComponent(alumnoId)}`, datos)
      .then(() => undefined),
};

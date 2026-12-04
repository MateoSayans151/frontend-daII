import { ArrowsClockwise, Trash, UserPlus, WarningCircle } from '@phosphor-icons/react'
import { useEffect, useState } from 'react'
import { useAppDispatch, useAppSelector } from '../../app/hooks'
import { AcademicSelect, type AcademicSelectOption } from '../../components/ui/AcademicSelect'
import { EmptyState } from '../../components/ui/EmptyState'
import { SurfaceSkeleton } from '../../components/ui/SurfaceSkeleton'
import { extraerMensajeError } from '../../services/api/erroresApi'
import { catalogosService, type AsignaturaCatalogo } from '../../services/catalogos/catalogosService'
import {
  asignarDocenteCurso,
  cambiarRolDocenteCurso,
  limpiarDocentesCurso,
  listarCursos,
  listarDocentesCurso,
  quitarDocenteCurso,
} from '../../services/cursos/cursosSlice'
import { listarPeriodos } from '../../services/periodos/periodosSlice'
import type { Curso, DocenteCurso, RolDocenteCurso } from '../../types/api'

// Mismo patrón que valida el backend (CursoDto.USER_ID_CORE): userId UUID de CORE/Backoffice.
const UUID_CORE = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/
const UUID_MENSAJE = 'Ingresá el userId (UUID) del docente en CORE/Backoffice, con el formato xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx (sólo 0-9 y a-f).'

// Valores del enum RolDocenteCurso del backend.
const roles: { value: RolDocenteCurso; label: string }[] = [
  { value: 'TITULAR', label: 'Titular' },
  { value: 'ADJUNTO', label: 'Adjunto' },
  { value: 'AUXILIAR', label: 'Auxiliar' },
]

const diasSemana: Record<string, string> = {
  MONDAY: 'Lunes', TUESDAY: 'Martes', WEDNESDAY: 'Miércoles', THURSDAY: 'Jueves',
  FRIDAY: 'Viernes', SATURDAY: 'Sábado', SUNDAY: 'Domingo',
}

const estadosCurso: Record<string, { label: string; tono: 'success' | 'draft' | 'warning' | 'neutral' }> = {
  PLANIFICADO: { label: 'Planificado', tono: 'draft' },
  EN_CURSO: { label: 'En curso', tono: 'success' },
  FINALIZADO: { label: 'Finalizado', tono: 'neutral' },
  CANCELADO: { label: 'Cancelado', tono: 'warning' },
}

const nombreRol = (rol: string) => roles.find((opcion) => opcion.value === rol)?.label ?? rol
const estadoCurso = (estado: string) => estadosCurso[estado] ?? { label: estado, tono: 'neutral' as const }

function diaYHorario(curso: Curso) {
  const dia = curso.diaSemana ? diasSemana[curso.diaSemana] ?? curso.diaSemana : 'Sin día'
  const horario = curso.horaInicio && curso.horaFin ? `${curso.horaInicio.slice(0, 5)}–${curso.horaFin.slice(0, 5)}` : 'sin horario'
  return `${dia} · ${horario}`
}

function sedeYAula(curso: Curso) {
  const aula = curso.aulaNombre ?? (curso.aulaId ? `Aula #${curso.aulaId}` : 'Sin aula')
  return `${curso.sedeNombre ?? 'Sede no disponible'} · ${aula}`
}

function nombreAsignatura(curso: Curso, asignaturas: AsignaturaCatalogo[]) {
  const asignatura = asignaturas.find((item) => item.id === curso.asignaturaId)
  return asignatura ? `${asignatura.codigo} · ${asignatura.nombre}` : `Asignatura #${curso.asignaturaId}`
}

/**
 * Docentes de un curso: lista (GET), asigna (POST), cambia el rol (PUT) y quita (DELETE) sobre
 * /planificacion/cursos/{cursoId}/docentes[/{docenteId}]. Las reglas (un solo titular, superposición
 * horaria, cursos finalizados o cancelados) las valida el backend; acá sólo se muestra su `detail`.
 */
export function DocentesCursoPanel({ onNotify }: { onNotify: (value: string) => void }) {
  const dispatch = useAppDispatch()
  const periodos = useAppSelector((state) => state.periodos)
  const {
    items: cursos, cargando: cargandoCursos, error: errorCursos,
    docentes, docentesCursoId, cargandoDocentes, errorDocentes, asignandoDocente, errorAsignacionDocente,
    docenteEnEnvio, errorAccionDocente,
  } = useAppSelector((state) => state.cursos)
  const [periodoId, setPeriodoId] = useState('')
  const [cursoId, setCursoId] = useState('')
  const [docenteId, setDocenteId] = useState('')
  const [rol, setRol] = useState<RolDocenteCurso>('TITULAR')
  // Rol elegido en una fila mientras viaja el PUT; si falla se descarta y el select vuelve al rol guardado.
  const [rolEnEnvio, setRolEnEnvio] = useState<{ docenteId: string; rol: RolDocenteCurso } | null>(null)
  const [asignaturas, setAsignaturas] = useState<AsignaturaCatalogo[]>([])
  const [cargandoAsignaturas, setCargandoAsignaturas] = useState(true)
  const [errorAsignaturas, setErrorAsignaturas] = useState('')

  useEffect(() => { dispatch(listarPeriodos()) }, [dispatch])

  useEffect(() => {
    let activo = true
    catalogosService.listarAsignaturas()
      .then((datos) => { if (activo) setAsignaturas(datos) })
      .catch((error) => {
        if (activo) setErrorAsignaturas(extraerMensajeError(error, 'No se pudieron cargar los nombres de las asignaturas'))
      })
      .finally(() => { if (activo) setCargandoAsignaturas(false) })
    return () => { activo = false }
  }, [])

  useEffect(() => {
    if (periodoId) dispatch(listarCursos(Number(periodoId)))
  }, [dispatch, periodoId])

  useEffect(() => {
    dispatch(limpiarDocentesCurso())
    if (cursoId) dispatch(listarDocentesCurso(Number(cursoId)))
  }, [dispatch, cursoId])

  useEffect(() => () => { dispatch(limpiarDocentesCurso()) }, [dispatch])

  // El listado de cursos es compartido con la pantalla "Cursos": se filtra por el período elegido.
  const cursosDelPeriodo = periodoId ? cursos.filter((curso) => curso.periodoId === Number(periodoId)) : []
  const cursoSeleccionado = cursosDelPeriodo.find((curso) => curso.id === Number(cursoId)) ?? null
  const docentesVisibles = docentesCursoId === Number(cursoId) ? docentes : []

  const opcionesPeriodo: AcademicSelectOption[] = [...periodos.items]
    .sort((a, b) => b.anio - a.anio || b.numero - a.numero)
    .map((periodo) => ({
      value: String(periodo.id),
      label: `${periodo.numero}.º cuatrimestre ${periodo.anio}`,
      meta: `${periodo.fechaInicio} – ${periodo.fechaFin}`,
    }))

  const opcionesCurso: AcademicSelectOption[] = cursosDelPeriodo.map((curso) => {
    const estado = estadoCurso(curso.estado)
    return {
      value: String(curso.id),
      code: curso.codigo,
      label: nombreAsignatura(curso, asignaturas),
      description: `${diaYHorario(curso)} · ${sedeYAula(curso)}`,
      meta: `${curso.inscriptosActivos ?? 0} inscriptos activos · cupo ${curso.cupoMaximo}`,
      badge: estado.label,
      badgeTone: estado.tono,
    }
  })

  const docenteIdLimpio = docenteId.trim()
  const uuidValido = UUID_CORE.test(docenteIdLimpio)
  const mostrarErrorUuid = docenteIdLimpio.length > 0 && !uuidValido

  const asignar = async () => {
    if (!cursoSeleccionado || !uuidValido || asignandoDocente) return
    const id = cursoSeleccionado.id
    const resultado = await dispatch(asignarDocenteCurso({ id, datos: { docenteId: docenteIdLimpio, rol } }))
    if (asignarDocenteCurso.fulfilled.match(resultado)) {
      onNotify(`Docente asignado al curso ${cursoSeleccionado.codigo} como ${nombreRol(rol).toLocaleLowerCase()}`)
      setDocenteId('')
      dispatch(listarDocentesCurso(id))
    }
  }

  const cambiarRol = async (docente: DocenteCurso, nuevoRol: RolDocenteCurso) => {
    if (!cursoSeleccionado || docenteEnEnvio || nuevoRol === docente.rol) return
    const id = cursoSeleccionado.id
    setRolEnEnvio({ docenteId: docente.docenteId, rol: nuevoRol })
    const resultado = await dispatch(cambiarRolDocenteCurso({ cursoId: id, docenteId: docente.docenteId, rol: nuevoRol }))
    setRolEnEnvio(null)
    if (cambiarRolDocenteCurso.fulfilled.match(resultado)) {
      onNotify(`El docente ${docente.docenteId} ahora es ${nombreRol(nuevoRol).toLocaleLowerCase()} en ${cursoSeleccionado.codigo}`)
      dispatch(listarDocentesCurso(id))
    }
  }

  const quitar = async (docente: DocenteCurso) => {
    if (!cursoSeleccionado || docenteEnEnvio) return
    const { id, codigo } = cursoSeleccionado
    if (!window.confirm(`¿Quitar al docente ${docente.docenteId} del curso ${codigo}? Las notas ya cargadas no se pierden.`)) return
    const resultado = await dispatch(quitarDocenteCurso({ cursoId: id, docenteId: docente.docenteId }))
    if (quitarDocenteCurso.fulfilled.match(resultado)) {
      onNotify(`Docente quitado del curso ${codigo}`)
      dispatch(listarDocentesCurso(id))
    }
  }

  return <>
    <article className="panel">
      <p className="muted-copy">Elegí el período y el curso. Los docentes se identifican por su userId (UUID) de CORE/Backoffice.</p>
      {periodos.error && <ErrorMessage message={periodos.error} />}
      {errorAsignaturas && <ErrorMessage message={errorAsignaturas} />}
      {errorCursos && periodoId && <ErrorMessage message={errorCursos} />}
      <div className="form-grid">
        <AcademicSelect
          label="Período"
          value={periodoId}
          options={opcionesPeriodo}
          onChange={(value) => {
            setPeriodoId(value)
            setCursoId('')
          }}
          placeholder="Seleccioná un período"
          searchPlaceholder="Buscar período..."
          emptyMessage="No hay períodos cargados."
          loading={periodos.cargando}
          disabled={!periodos.cargando && opcionesPeriodo.length === 0}
        />
        <AcademicSelect
          label="Curso"
          value={cursoId}
          options={opcionesCurso}
          onChange={setCursoId}
          placeholder={periodoId ? 'Seleccioná un curso' : 'Primero seleccioná un período'}
          searchPlaceholder="Buscar por código, asignatura, día, sede o aula..."
          emptyMessage="No hay cursos en este período."
          loading={cargandoCursos}
          helperText={cargandoAsignaturas ? 'Cargando nombres de asignaturas…' : undefined}
          disabled={!periodoId}
        />
      </div>
    </article>

    {cursoSeleccionado && <>
      <div className="section-title planning-section-divider">
        <span><h2>Docentes de {cursoSeleccionado.codigo}</h2></span>
      </div>
      <p className="muted-copy">
        {nombreAsignatura(cursoSeleccionado, asignaturas)} · {diaYHorario(cursoSeleccionado)} · {sedeYAula(cursoSeleccionado)} · {cursoSeleccionado.inscriptosActivos ?? 0} inscriptos activos · {' '}
        <span className={`status ${estadoCurso(cursoSeleccionado.estado).tono}`}><i />{estadoCurso(cursoSeleccionado.estado).label}</span>
      </p>
      <div className="list-meta">
        <span>{docentesVisibles.length} {docentesVisibles.length === 1 ? 'docente asignado' : 'docentes asignados'}</span>
        <button className="text-button" type="button" onClick={() => dispatch(listarDocentesCurso(cursoSeleccionado.id))} disabled={cargandoDocentes} aria-busy={cargandoDocentes}>
          <ArrowsClockwise size={14} aria-hidden="true" /> Actualizar
        </button>
      </div>
      <p className="muted-copy">Cada curso puede tener un solo titular.</p>
      {errorDocentes && <ErrorMessage message={errorDocentes} />}
      {errorAccionDocente && <ErrorMessage message={errorAccionDocente} />}
      {cargandoDocentes && docentesVisibles.length === 0 ? <SurfaceSkeleton label="docentes del curso" rows={2} /> : (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Docente (userId)</th><th>Rol</th><th>Acciones</th></tr></thead>
            <tbody>{docentesVisibles.map((docente) => {
              const enviando = docenteEnEnvio === docente.docenteId
              const rolVisible = rolEnEnvio?.docenteId === docente.docenteId ? rolEnEnvio.rol : docente.rol
              return <tr key={docente.id} aria-busy={enviando || undefined}>
                <td><code>{docente.docenteId}</code></td>
                <td>{nombreRol(docente.rol)}</td>
                <td>
                  <div className="docente-curso-acciones">
                    <select
                      value={rolVisible}
                      onChange={(event) => void cambiarRol(docente, event.target.value as RolDocenteCurso)}
                      disabled={Boolean(docenteEnEnvio)}
                      aria-label={`Rol del docente ${docente.docenteId}`}
                    >
                      {roles.map((opcion) => <option key={opcion.value} value={opcion.value}>{opcion.label}</option>)}
                    </select>
                    <button
                      className="row-action danger"
                      type="button"
                      onClick={() => void quitar(docente)}
                      disabled={Boolean(docenteEnEnvio)}
                      aria-label={`Quitar al docente ${docente.docenteId} del curso`}
                    >
                      <Trash size={16} aria-hidden="true" /> {enviando ? 'Enviando...' : 'Quitar'}
                    </button>
                  </div>
                </td>
              </tr>
            })}</tbody>
          </table>
          {!cargandoDocentes && !errorDocentes && docentesVisibles.length === 0 && <EmptyState query="" />}
        </div>
      )}

      <article className="panel planning-section-divider">
        <h2>Asignar docente</h2>
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            void asignar()
          }}
        >
          <div className="form-grid">
            <label>
              ID del docente (UUID)
              <input
                value={docenteId}
                onChange={(event) => setDocenteId(event.target.value)}
                placeholder="Ej. 3f2a1c9e-8b7d-4e6f-9a01-2b3c4d5e6f70"
                autoComplete="off"
                spellCheck={false}
                aria-invalid={mostrarErrorUuid || undefined}
                aria-describedby={mostrarErrorUuid ? 'docente-id-error' : undefined}
              />
              {mostrarErrorUuid && <small id="docente-id-error" className="field-error">{UUID_MENSAJE}</small>}
            </label>
            <label>
              Rol
              <select value={rol} onChange={(event) => setRol(event.target.value as RolDocenteCurso)}>
                {roles.map((opcion) => <option key={opcion.value} value={opcion.value}>{opcion.label}</option>)}
              </select>
            </label>
          </div>
          {errorAsignacionDocente && <ErrorMessage message={errorAsignacionDocente} />}
          <button className="primary-button" type="submit" disabled={asignandoDocente || !uuidValido} aria-busy={asignandoDocente}>
            <UserPlus size={16} /> {asignandoDocente ? 'Asignando...' : 'Asignar'}
          </button>
        </form>
      </article>
    </>}
  </>
}

function ErrorMessage({ message }: { message: string }) {
  return <div className="form-error summary" role="alert"><WarningCircle size={15} /> {message}</div>
}

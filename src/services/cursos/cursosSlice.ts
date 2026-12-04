import { createAsyncThunk, createSlice, isAnyOf, type PayloadAction } from '@reduxjs/toolkit'
import { extraerMensajeError } from '../api/erroresApi'
import { cursosService } from './cursosService'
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
} from '../../types/api'

interface EstadoCursos {
  items: Curso[]
  seleccionado: CursoDetalle | null
  cargando: boolean
  cargandoDetalle: boolean
  error: string | null
  // Pantalla "Docentes por curso": docentes del curso elegido y alta de asignaciones.
  docentes: DocenteCurso[]
  docentesCursoId: number | null
  cargandoDocentes: boolean
  errorDocentes: string | null
  solicitudDocentes: string | null
  asignandoDocente: boolean
  errorAsignacionDocente: string | null
  // Quitar / cambiar rol: docente (userId) de la fila que se está enviando y error de esa acción.
  docenteEnEnvio: string | null
  solicitudAccionDocente: string | null
  errorAccionDocente: string | null
}

const estadoInicial: EstadoCursos = {
  items: [],
  seleccionado: null,
  cargando: false,
  cargandoDetalle: false,
  error: null,
  docentes: [],
  docentesCursoId: null,
  cargandoDocentes: false,
  errorDocentes: null,
  solicitudDocentes: null,
  asignandoDocente: false,
  errorAsignacionDocente: null,
  docenteEnEnvio: null,
  solicitudAccionDocente: null,
  errorAccionDocente: null,
}

export const listarCursos = createAsyncThunk<Curso[], number | undefined, { rejectValue: string }>(
  'cursos/listar',
  async (periodoId, { rejectWithValue }) => {
    try {
      return await cursosService.listar(periodoId)
    } catch (error) {
      return rejectWithValue(extraerMensajeError(error))
    }
  },
)

export const obtenerCurso = createAsyncThunk<CursoDetalle, number, { rejectValue: string }>(
  'cursos/obtener',
  async (id, { rejectWithValue }) => {
    try {
      return await cursosService.obtener(id)
    } catch (error) {
      return rejectWithValue(extraerMensajeError(error))
    }
  },
)

export const crearCurso = createAsyncThunk<Curso, CrearCurso, { rejectValue: string }>(
  'cursos/crear',
  async (datos, { rejectWithValue }) => {
    try {
      return await cursosService.crear(datos)
    } catch (error) {
      return rejectWithValue(extraerMensajeError(error))
    }
  },
)

export const actualizarEstadoCurso = createAsyncThunk<
  void,
  { id: number; estado: string },
  { rejectValue: string }
>('cursos/actualizarEstado', async ({ id, estado }, { rejectWithValue }) => {
  try {
    await cursosService.actualizarEstado(id, estado)
  } catch (error) {
    return rejectWithValue(extraerMensajeError(error))
  }
})

export const actualizarHorarioCurso = createAsyncThunk<
  void,
  { id: number; datos: ActualizarHorarioCurso },
  { rejectValue: string }
>('cursos/actualizarHorario', async ({ id, datos }, { rejectWithValue }) => {
  try {
    await cursosService.actualizarHorario(id, datos)
  } catch (error) {
    return rejectWithValue(extraerMensajeError(error))
  }
})

export const listarDocentesCurso = createAsyncThunk<DocenteCurso[], number, { rejectValue: string }>(
  'cursos/listarDocentes',
  async (id, { rejectWithValue }) => {
    try {
      return await cursosService.listarDocentes(id)
    } catch (error) {
      return rejectWithValue(extraerMensajeError(error, 'No se pudieron obtener los docentes del curso'))
    }
  },
)

export const asignarDocenteCurso = createAsyncThunk<
  void,
  { id: number; datos: AsignarDocenteCurso },
  { rejectValue: string }
>('cursos/asignarDocente', async ({ id, datos }, { rejectWithValue }) => {
  try {
    await cursosService.asignarDocente(id, datos)
  } catch (error) {
    return rejectWithValue(extraerMensajeError(error, 'No se pudo asignar el docente al curso'))
  }
})

export const quitarDocenteCurso = createAsyncThunk<
  void,
  { cursoId: number; docenteId: string },
  { rejectValue: string }
>('cursos/quitarDocente', async ({ cursoId, docenteId }, { rejectWithValue }) => {
  try {
    await cursosService.quitarDocente(cursoId, docenteId)
  } catch (error) {
    return rejectWithValue(extraerMensajeError(error, 'No se pudo quitar el docente del curso'))
  }
})

export const cambiarRolDocenteCurso = createAsyncThunk<
  DocenteCurso,
  { cursoId: number; docenteId: string; rol: RolDocenteCurso },
  { rejectValue: string }
>('cursos/cambiarRolDocente', async ({ cursoId, docenteId, rol }, { rejectWithValue }) => {
  try {
    return await cursosService.cambiarRolDocente(cursoId, docenteId, rol)
  } catch (error) {
    return rejectWithValue(extraerMensajeError(error, 'No se pudo cambiar el rol del docente'))
  }
})

export const inscribirAlumnoCurso = createAsyncThunk<
  void,
  { id: number; datos: CrearInscripcionCurso },
  { rejectValue: string }
>('cursos/inscribirAlumno', async ({ id, datos }, { rejectWithValue }) => {
  try {
    await cursosService.guardarInscripcion(id, datos)
  } catch (error) {
    return rejectWithValue(extraerMensajeError(error))
  }
})

export const actualizarInscripcionCurso = createAsyncThunk<
  void,
  { id: number; alumnoId: string; datos: ActualizarInscripcionCurso },
  { rejectValue: string }
>('cursos/actualizarInscripcion', async ({ id, alumnoId, datos }, { rejectWithValue }) => {
  try {
    await cursosService.actualizarInscripcion(id, alumnoId, datos)
  } catch (error) {
    return rejectWithValue(extraerMensajeError(error))
  }
})

const cursosSlice = createSlice({
  name: 'cursos',
  initialState: estadoInicial,
  reducers: {
    limpiarCursoSeleccionado(state) {
      state.seleccionado = null
      state.error = null
    },
    limpiarDocentesCurso(state) {
      state.docentes = []
      state.docentesCursoId = null
      state.cargandoDocentes = false
      state.errorDocentes = null
      state.solicitudDocentes = null
      state.errorAsignacionDocente = null
      state.docenteEnEnvio = null
      state.solicitudAccionDocente = null
      state.errorAccionDocente = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(listarCursos.pending, (state) => {
        state.cargando = true
        state.error = null
      })
      .addCase(listarCursos.fulfilled, (state, action: PayloadAction<Curso[]>) => {
        state.cargando = false
        state.items = action.payload
      })
      .addCase(listarCursos.rejected, (state, action) => {
        state.cargando = false
        state.error = action.payload ?? 'No se pudieron obtener los cursos'
      })
      .addCase(obtenerCurso.pending, (state) => {
        state.cargandoDetalle = true
        state.error = null
      })
      .addCase(obtenerCurso.fulfilled, (state, action: PayloadAction<CursoDetalle>) => {
        state.cargandoDetalle = false
        state.seleccionado = action.payload
      })
      .addCase(obtenerCurso.rejected, (state, action) => {
        state.cargandoDetalle = false
        state.error = action.payload ?? 'No se pudo obtener el curso'
      })
      .addCase(crearCurso.pending, (state) => {
        state.error = null
      })
      .addCase(crearCurso.fulfilled, (state, action: PayloadAction<Curso>) => {
        state.items.push(action.payload)
      })
      .addCase(crearCurso.rejected, (state, action) => {
        state.error = action.payload ?? 'No se pudo crear el curso'
      })
      // Sólo se aplica la respuesta del último pedido: si se cambia de curso rápido, una respuesta
      // vieja no pisa los docentes del curso que está elegido ahora.
      .addCase(listarDocentesCurso.pending, (state, action) => {
        if (state.docentesCursoId !== action.meta.arg) state.docentes = []
        state.docentesCursoId = action.meta.arg
        state.cargandoDocentes = true
        state.errorDocentes = null
        state.solicitudDocentes = action.meta.requestId
      })
      .addCase(listarDocentesCurso.fulfilled, (state, action) => {
        if (state.solicitudDocentes !== action.meta.requestId) return
        state.cargandoDocentes = false
        state.docentes = action.payload
        state.solicitudDocentes = null
      })
      .addCase(listarDocentesCurso.rejected, (state, action) => {
        if (state.solicitudDocentes !== action.meta.requestId) return
        state.cargandoDocentes = false
        state.errorDocentes = action.payload ?? 'No se pudieron obtener los docentes del curso'
        state.solicitudDocentes = null
      })
      .addCase(asignarDocenteCurso.pending, (state) => {
        state.asignandoDocente = true
        state.errorAsignacionDocente = null
      })
      .addCase(asignarDocenteCurso.fulfilled, (state) => {
        state.asignandoDocente = false
      })
      .addCase(asignarDocenteCurso.rejected, (state, action) => {
        state.asignandoDocente = false
        state.errorAsignacionDocente = action.payload ?? 'No se pudo asignar el docente al curso'
      })
      // Quitar y cambiar rol: una fila a la vez. Si se cambió de curso mientras viajaba el pedido
      // (limpiarDocentesCurso), la respuesta vieja no toca el estado del curso nuevo.
      .addCase(quitarDocenteCurso.fulfilled, (state, action) => {
        const { cursoId, docenteId } = action.meta.arg
        if (state.docentesCursoId === cursoId) {
          state.docentes = state.docentes.filter((docente) => docente.docenteId !== docenteId)
        }
      })
      .addCase(cambiarRolDocenteCurso.fulfilled, (state, action) => {
        const { cursoId, docenteId } = action.meta.arg
        if (state.docentesCursoId !== cursoId) return
        const docente = state.docentes.find((item) => item.docenteId === docenteId)
        if (docente) docente.rol = action.payload?.rol ?? action.meta.arg.rol
      })
      .addMatcher(
        isAnyOf(quitarDocenteCurso.pending, cambiarRolDocenteCurso.pending),
        (state, action) => {
          state.docenteEnEnvio = action.meta.arg.docenteId
          state.solicitudAccionDocente = action.meta.requestId
          state.errorAccionDocente = null
        },
      )
      .addMatcher(
        isAnyOf(quitarDocenteCurso.fulfilled, cambiarRolDocenteCurso.fulfilled),
        (state, action) => {
          if (state.solicitudAccionDocente !== action.meta.requestId) return
          state.docenteEnEnvio = null
          state.solicitudAccionDocente = null
        },
      )
      .addMatcher(
        isAnyOf(quitarDocenteCurso.rejected, cambiarRolDocenteCurso.rejected),
        (state, action) => {
          if (state.solicitudAccionDocente !== action.meta.requestId) return
          state.docenteEnEnvio = null
          state.solicitudAccionDocente = null
          if (state.docentesCursoId === action.meta.arg.cursoId) {
            state.errorAccionDocente = action.payload ?? 'No se pudo actualizar el docente del curso'
          }
        },
      )
      .addMatcher(
        (action) =>
          [
            actualizarEstadoCurso.pending.type,
            actualizarHorarioCurso.pending.type,
            inscribirAlumnoCurso.pending.type,
            actualizarInscripcionCurso.pending.type,
          ].includes(action.type),
        (state) => {
          state.error = null
        },
      )
      .addMatcher(
        (action) =>
          [
            actualizarEstadoCurso.rejected.type,
            actualizarHorarioCurso.rejected.type,
            inscribirAlumnoCurso.rejected.type,
            actualizarInscripcionCurso.rejected.type,
          ].includes(action.type),
        (state, action: { payload?: string }) => {
          state.error = action.payload ?? 'No se pudo actualizar el curso'
        },
      )
  },
})

export const { limpiarCursoSeleccionado, limpiarDocentesCurso } = cursosSlice.actions
export default cursosSlice.reducer

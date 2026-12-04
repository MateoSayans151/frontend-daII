import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit'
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

/*
 * SEM6 — Tabla de mediciones históricas
 * Nelly Parrado — CSE6011 Advanced Computer Structures
 *
 * Muestra: id, dispositivo, fecha y hora, temperatura y humedad.
 * Incluye filtros por fecha inicial y final, paginación y botón
 * para limpiar los filtros. Consume el endpoint PÚBLICO /api/lecturas
 * (sin JWT) y comparte el dispositivo y el rango con los gráficos.
 */
import { useCallback, useEffect, useState } from 'react'
import {
  CAlert,
  CButton,
  CCard,
  CCardBody,
  CCardHeader,
  CCol,
  CFormInput,
  CFormLabel,
  CRow,
  CSpinner,
  CTable,
  CTableBody,
  CTableDataCell,
  CTableHead,
  CTableHeaderCell,
  CTableRow,
} from '@coreui/react'
import { obtenerLecturas } from '../../api'

const LIMITE_POR_PAGINA = 10

function fechaHora(texto) {
  if (!texto) return '—'
  const d = new Date(String(texto).replace(' ', 'T'))
  return isNaN(d) ? String(texto) : d.toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'medium' })
}

export default function TablaHistorial({ dispositivo }) {
  const [fechaInicio, setFechaInicio] = useState('')
  const [fechaFin, setFechaFin] = useState('')
  const [pagina, setPagina] = useState(1)
  const [datos, setDatos] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)

  const cargar = useCallback(async () => {
    setCargando(true)
    setError(null)
    try {
      const respuesta = await obtenerLecturas(dispositivo, {
        fechaInicio,
        fechaFin,
        pagina,
        limite: LIMITE_POR_PAGINA,
      })
      setDatos(respuesta)
    } catch (e) {
      setError('No hay conexión con la API: la tabla histórica no se puede mostrar.')
      setDatos(null)
    } finally {
      setCargando(false)
    }
  }, [dispositivo, fechaInicio, fechaFin, pagina])

  useEffect(() => {
    cargar()
  }, [cargar])

  const limpiarFiltros = () => {
    setFechaInicio('')
    setFechaFin('')
    setPagina(1)
  }

  const cambiarPagina = (nueva) => {
    if (datos && nueva >= 1 && nueva <= datos.paginas) setPagina(nueva)
  }

  return (
    <CCard className="mb-4">
      <CCardHeader>
        <strong>Mediciones históricas</strong> — dispositivo <em>{dispositivo}</em>
      </CCardHeader>
      <CCardBody>
        {/* Filtros por rango de fechas */}
        <CRow className="g-3 align-items-end mb-3">
          <CCol xs={6} md={3}>
            <CFormLabel htmlFor="fInicio" className="fw-semibold small">
              Fecha inicial
            </CFormLabel>
            <CFormInput
              id="fInicio"
              type="date"
              value={fechaInicio}
              onChange={(e) => { setFechaInicio(e.target.value); setPagina(1) }}
            />
          </CCol>
          <CCol xs={6} md={3}>
            <CFormLabel htmlFor="fFin" className="fw-semibold small">
              Fecha final
            </CFormLabel>
            <CFormInput
              id="fFin"
              type="date"
              value={fechaFin}
              onChange={(e) => { setFechaFin(e.target.value); setPagina(1) }}
            />
          </CCol>
          <CCol xs={12} md={6} className="d-flex gap-2">
            <CButton color="secondary" variant="outline" onClick={limpiarFiltros}>
              🧹 Limpiar filtros
            </CButton>
          </CCol>
        </CRow>

        {cargando && (
          <div className="text-center my-3">
            <CSpinner color="primary" size="sm" className="me-2" /> Cargando tabla…
          </div>
        )}
        {error && <CAlert color="danger">{error}</CAlert>}
        {!cargando && !error && datos && datos.lecturas.length === 0 && (
          <CAlert color="info">
            No hay mediciones para el dispositivo y el rango de fechas seleccionados. Ajusta los
            filtros o envía una nueva medición.
          </CAlert>
        )}

        {!cargando && !error && datos && datos.lecturas.length > 0 && (
          <>
            <div className="table-responsive">
              <CTable striped hover bordered align="middle" className="mb-2">
                <CTableHead color="dark">
                  <CTableRow>
                    <CTableHeaderCell scope="col">ID</CTableHeaderCell>
                    <CTableHeaderCell scope="col">Dispositivo</CTableHeaderCell>
                    <CTableHeaderCell scope="col">Fecha y hora</CTableHeaderCell>
                    <CTableHeaderCell scope="col">Temperatura (°C)</CTableHeaderCell>
                    <CTableHeaderCell scope="col">Humedad (%)</CTableHeaderCell>
                  </CTableRow>
                </CTableHead>
                <CTableBody>
                  {datos.lecturas.map((l) => (
                    <CTableRow key={l.id}>
                      <CTableDataCell>{l.id}</CTableDataCell>
                      <CTableDataCell>{l.sensor_id}</CTableDataCell>
                      <CTableDataCell>{fechaHora(l.fecha_medicion)}</CTableDataCell>
                      <CTableDataCell>{l.temperatura.toFixed(1)}</CTableDataCell>
                      <CTableDataCell>{l.humedad.toFixed(1)}</CTableDataCell>
                    </CTableRow>
                  ))}
                </CTableBody>
              </CTable>
            </div>

            {/* Paginación */}
            <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
              <span className="text-medium-emphasis small">
                {datos.total} registro(s) en total — página {datos.pagina} de {datos.paginas}
              </span>
              <nav>
                <ul className="pagination pagination-sm mb-0">
                  <li className={`page-item ${datos.pagina <= 1 ? 'disabled' : ''}`}>
                    <button className="page-link" onClick={() => cambiarPagina(datos.pagina - 1)}>
                      «
                    </button>
                  </li>
                  {Array.from({ length: datos.paginas }, (_, i) => i + 1)
                    .filter((n) => Math.abs(n - datos.pagina) <= 2 || n === 1 || n === datos.paginas)
                    .map((n) => (
                      <li key={n} className={`page-item ${n === datos.pagina ? 'active' : ''}`}>
                        <button className="page-link" onClick={() => cambiarPagina(n)}>
                          {n}
                        </button>
                      </li>
                    ))}
                  <li className={`page-item ${datos.pagina >= datos.paginas ? 'disabled' : ''}`}>
                    <button className="page-link" onClick={() => cambiarPagina(datos.pagina + 1)}>
                      »
                    </button>
                  </li>
                </ul>
              </nav>
            </div>
          </>
        )}
      </CCardBody>
    </CCard>
  )
}

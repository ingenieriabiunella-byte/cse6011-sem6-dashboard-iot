/*
 * SEM6 — Dashboard meteorológico (tarjetas + gráficos + tabla histórica)
 * Nelly Parrado — CSE6011 Advanced Computer Structures
 *
 * Vista principal de la plantilla CoreUI, adaptada al proyecto:
 *  - Selector de dispositivo, tarjetas de valores actuales y estados
 *  - Gráficos de evolución (temperatura, humedad) y promedios diarios
 *  - Tabla histórica con filtros de fechas, paginación y limpiar filtros
 * Todo consume los endpoints PÚBLICOS del backend (sin JWT).
 */
import { useCallback, useEffect, useState } from 'react'
import {
  CAlert,
  CBadge,
  CButton,
  CCard,
  CCardBody,
  CCardHeader,
  CCol,
  CFormLabel,
  CFormSelect,
  CRow,
  CSpinner,
} from '@coreui/react'
import { obtenerUltima } from '../../api'
import Graficos from './Graficos'
import TablaHistorial from './Tabla'

// Dispositivos registrados en la tabla sensores
const DISPOSITIVOS = [
  'ESP32-DHT22-NELLY-01',
  'ESP32-DHT22-NELLY-02',
  'ESP32-DHT22-NELLY-03',
  'ESP32-DHT22-NELLY-04',
]

// Intervalo de actualización automática (documentado en el informe)
const INTERVALO_MS = 15000

function formatearFecha(texto) {
  if (!texto) return '—'
  const d = new Date(String(texto).replace(' ', 'T'))
  return isNaN(d) ? texto : d.toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'medium' })
}

function Tarjeta({ titulo, valor, unidad, color, icono }) {
  return (
    <CCol sm={6} xl={3}>
      <CCard className="mb-4" textColor="white" style={{ background: color }}>
        <CCardBody className="text-center py-4">
          <div style={{ fontSize: '2rem' }}>{icono}</div>
          <div className="fs-1 fw-semibold">
            {valor} <span className="fs-5 fw-normal">{unidad}</span>
          </div>
          <div className="text-uppercase fs-6" style={{ opacity: 0.9 }}>
            {titulo}
          </div>
        </CCardBody>
      </CCard>
    </CCol>
  )
}

export default function Dashboard() {
  const [dispositivo, setDispositivo] = useState(DISPOSITIVOS[0])
  const [lectura, setLectura] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)
  const [actualizado, setActualizado] = useState(null)

  const cargar = useCallback(async () => {
    setCargando(true)
    setError(null)
    try {
      const datos = await obtenerUltima(dispositivo)
      setLectura(datos)           // datos = null si el dispositivo no tiene lecturas
      setActualizado(new Date())
    } catch (e) {
      setError('No hay conexión con la API. Verifica que uvicorn esté corriendo en el puerto 8000.')
      setLectura(null)
    } finally {
      setCargando(false)
    }
  }, [dispositivo])

  // Carga inicial + actualización automática cada INTERVALO_MS
  useEffect(() => {
    cargar()
    const t = setInterval(cargar, INTERVALO_MS)
    return () => clearInterval(t)
  }, [cargar])

  return (
    <>
      {/* Selector de dispositivo + botón de actualización manual */}
      <CCard className="mb-4">
        <CCardBody>
          <CRow className="g-3 align-items-end">
            <CCol xs={12} md={6} lg={4}>
              <CFormLabel htmlFor="selDispositivo" className="fw-semibold">
                Dispositivo de la estación
              </CFormLabel>
              <CFormSelect
                id="selDispositivo"
                value={dispositivo}
                onChange={(e) => setDispositivo(e.target.value)}
              >
                {DISPOSITIVOS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </CFormSelect>
            </CCol>
            <CCol xs={12} md={6} lg={4}>
              <CButton color="primary" onClick={cargar} disabled={cargando}>
                {cargando ? (
                  <>
                    <CSpinner size="sm" className="me-2" /> Actualizando…
                  </>
                ) : (
                  '🔄 Actualizar ahora'
                )}
              </CButton>
            </CCol>
            <CCol xs={12} lg={4}>
              <CBadge color="info" className="p-2">
                Actualización automática cada {INTERVALO_MS / 1000} s
              </CBadge>
              {actualizado && (
                <div className="text-medium-emphasis small mt-1">
                  Última consulta: {formatearFecha(actualizado.toISOString().slice(0, 19).replace('T', ' '))}
                </div>
              )}
            </CCol>
          </CRow>
        </CCardBody>
      </CCard>

      {/* Mensajes de estado */}
      {error && <CAlert color="danger">{error}</CAlert>}
      {!cargando && !error && lectura === null && (
        <CAlert color="warning">
          El dispositivo <strong>{dispositivo}</strong> todavía no tiene lecturas guardadas. Envía una
          medición desde Wokwi o Postman y aparecerá aquí.
        </CAlert>
      )}

      {/* Tarjetas de valores actuales */}
      {lectura && (
        <CRow>
          <Tarjeta
            titulo="Temperatura actual"
            valor={lectura.temperatura.toFixed(1)}
            unidad="°C"
            color="#4f5d75"
            icono="🌡️"
          />
          <Tarjeta
            titulo="Humedad relativa actual"
            valor={lectura.humedad.toFixed(1)}
            unidad="%"
            color="#2f9e8f"
            icono="💧"
          />
          <CCol sm={6} xl={3}>
            <CCard className="mb-4">
              <CCardHeader>Última lectura</CCardHeader>
              <CCardBody className="text-center py-4">
                <div style={{ fontSize: '2rem' }}>🕒</div>
                <div className="fw-semibold">{formatearFecha(lectura.fecha_medicion)}</div>
              </CCardBody>
            </CCard>
          </CCol>
          <CCol sm={6} xl={3}>
            <CCard className="mb-4">
              <CCardHeader>Dispositivo</CCardHeader>
              <CCardBody className="text-center py-4">
                <div style={{ fontSize: '2rem' }}>📡</div>
                <div className="fw-semibold">{lectura.sensor_id}</div>
                <div className="text-medium-emphasis small">Registro #{lectura.id}</div>
              </CCardBody>
            </CCard>
          </CCol>
        </CRow>
      )}

      {/* Gráficos de evolución y promedios */}
      <Graficos dispositivo={dispositivo} />

      {/* Tabla de mediciones históricas */}
      <TablaHistorial dispositivo={dispositivo} />
    </>
  )
}

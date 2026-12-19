/*
 * SEM6 — Gráficos del dashboard meteorológico
 * Nelly Parrado — CSE6011 Advanced Computer Structures
 *
 * Tres gráficos de línea (Chart.js vía @coreui/react-chartjs):
 *  1. Evolución de la temperatura (°C)
 *  2. Evolución de la humedad relativa (%)
 *  3. Promedios diarios de temperatura y humedad
 * Los datos provienen de los endpoints PÚBLICOS del backend (sin JWT).
 * Los registros llegan del más reciente al más antiguo y se ordenan
 * cronológicamente (de más antiguo a más reciente) para las series.
 */
import { useCallback, useEffect, useState } from 'react'
import { CAlert, CCard, CCardBody, CCardHeader, CCol, CRow, CSpinner } from '@coreui/react'
import { CChartLine } from '@coreui/react-chartjs'
import { obtenerLecturas, obtenerPromedios } from '../../api'

// Máximo de puntos que representan los gráficos de evolución (documentado)
const MAX_PUNTOS = 200
const INTERVALO_MS = 15000

function fechaCorta(texto) {
  const d = new Date(String(texto).replace(' ', 'T'))
  return isNaN(d)
    ? String(texto)
    : d.toLocaleString('es-CO', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
}

export default function Graficos({ dispositivo }) {
  const [datos, setDatos] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)

  const cargar = useCallback(async () => {
    setCargando(true)
    setError(null)
    try {
      const [historial, promedios] = await Promise.all([
        obtenerLecturas(dispositivo, { limite: MAX_PUNTOS }),
        obtenerPromedios(dispositivo),
      ])
      // Ordenar cronológicamente (el endpoint trae descendente)
      setDatos({
        evolucion: [...(historial.lecturas || [])].reverse(),
        promedios: promedios.promedios || [],
      })
    } catch (e) {
      setError('No hay conexión con la API: los gráficos no se pueden mostrar.')
    } finally {
      setCargando(false)
    }
  }, [dispositivo])

  useEffect(() => {
    cargar()
    const t = setInterval(cargar, INTERVALO_MS)
    return () => clearInterval(t)
  }, [cargar])

  if (cargando) {
    return (
      <div className="text-center my-4">
        <CSpinner color="primary" />
        <div className="text-medium-emphasis mt-2">Cargando gráficos…</div>
      </div>
    )
  }
  if (error) return <CAlert color="danger">{error}</CAlert>
  if (!datos || datos.evolucion.length === 0) {
    return (
      <CAlert color="warning">
        No hay mediciones para graficar del dispositivo <strong>{dispositivo}</strong>.
      </CAlert>
    )
  }

  const etiquetas = datos.evolucion.map((l) => fechaCorta(l.fecha_medicion))
  const opciones = (tituloY) => ({
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      x: { ticks: { maxTicksLimit: 10 } },
      y: { title: { display: true, text: tituloY } },
    },
  })

  const datosTemp = {
    labels: etiquetas,
    datasets: [
      {
        label: 'Temperatura (°C)',
        data: datos.evolucion.map((l) => l.temperatura),
        borderColor: '#d94f4f',
        backgroundColor: 'rgba(217, 79, 79, 0.15)',
        fill: true,
        tension: 0.3,
        pointRadius: 2,
      },
    ],
  }

  const datosHum = {
    labels: etiquetas,
    datasets: [
      {
        label: 'Humedad (%)',
        data: datos.evolucion.map((l) => l.humedad),
        borderColor: '#2f9e8f',
        backgroundColor: 'rgba(47, 158, 143, 0.15)',
        fill: true,
        tension: 0.3,
        pointRadius: 2,
      },
    ],
  }

  const dias = datos.promedios.map((p) => p.fecha)
  const datosProm = {
    labels: dias,
    datasets: [
      {
        label: 'Temperatura promedio (°C)',
        data: datos.promedios.map((p) => p.temperatura_promedio),
        borderColor: '#c47f17',
        backgroundColor: 'rgba(196, 127, 23, 0.15)',
        fill: true,
        tension: 0.3,
      },
      {
        label: 'Humedad promedio (%)',
        data: datos.promedios.map((p) => p.humedad_promedio),
        borderColor: '#3d6cb9',
        backgroundColor: 'rgba(61, 108, 185, 0.15)',
        fill: true,
        tension: 0.3,
      },
    ],
  }
  const opcionesProm = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: true, position: 'bottom' } },
    scales: {
      x: { title: { display: true, text: 'Fecha' } },
      y: { title: { display: true, text: 'Valor promedio' } },
    },
  }

  return (
    <CRow>
      <CCol lg={6}>
        <CCard className="mb-4">
          <CCardHeader>
            <strong>Evolución de la temperatura</strong> (últimas {datos.evolucion.length} lecturas, °C)
          </CCardHeader>
          <CCardBody style={{ height: 300 }}>
            <CChartLine data={datosTemp} options={opciones('Temperatura (°C)')} />
          </CCardBody>
        </CCard>
      </CCol>
      <CCol lg={6}>
        <CCard className="mb-4">
          <CCardHeader>
            <strong>Evolución de la humedad relativa</strong> (%, mismas lecturas)
          </CCardHeader>
          <CCardBody style={{ height: 300 }}>
            <CChartLine data={datosHum} options={opciones('Humedad (%)')} />
          </CCardBody>
        </CCard>
      </CCol>
      <CCol lg={12}>
        <CCard className="mb-4">
          <CCardHeader>
            <strong>Promedios diarios</strong> de temperatura y humedad (el tamaño de la muestra
            aparece al pasar el mouse por cada día)
          </CCardHeader>
          <CCardBody style={{ height: 320 }}>
            {datos.promedios.length === 0 ? (
              <CAlert color="info" className="m-0">
                No hay promedios diarios para este dispositivo todavía.
              </CAlert>
            ) : (
              <CChartLine data={datosProm} options={opcionesProm} />
            )}
          </CCardBody>
        </CCard>
      </CCol>
    </CRow>
  )
}

# SEM6 — Dashboard de la Estación Meteorológica IoT

CSE6011 – Advanced Computer Structures · Broward International University (BIU)
Nelly Parrado · Fall 2026

Dashboard web en **React** (plantilla **CoreUI Free React Admin Template**, licencia **MIT**) que consume los
endpoints **públicos de lectura** del backend **FastAPI + MySQL** y presenta la estación meteorológica IoT:

- Tarjetas de valores actuales (temperatura, humedad, última lectura, dispositivo)
- Gráficos de evolución temporal (temperatura y humedad) y promedios diarios (Chart.js)
- Tabla de mediciones históricas con filtros por fechas, paginación y limpieza de filtros
- Selección de dispositivo, actualización manual y automática (cada 15 s)
- Mensajes de carga, periodo sin datos y fallo de conexión; diseño adaptable (móvil y escritorio)

**Las consultas de lectura NO usan JWT.** Las operaciones de creación (POST) y actualización (PATCH)
**conservan la protección JWT por dispositivo** implementada en la SEM5.

## Arquitectura

```
DHT22 → ESP32 (Wokwi) → túnel Cloudflare → FastAPI (uvicorn) → MySQL
                                                     ↓ GET públicos (sin JWT)
                                              Dashboard React (Vite, puerto 3000)
```

## Estructura

- `backend/` — API FastAPI (`main.py`, `base_datos.py`), endpoints públicos de lectura y escrituras protegidas
- `frontend/` — aplicación React basada en CoreUI Free React Admin Template:
  - `src/api.js` — capa de acceso a la API (URL por variable de entorno)
  - `src/views/dashboard/Dashboard.jsx` — vista meteorológica (selector, tarjetas, estados)
  - `src/views/dashboard/Graficos.jsx` — gráficos de evolución y promedios
  - `src/views/dashboard/Tabla.jsx` — tabla histórica con filtros y paginación

## Endpoints

| Endpoint | Uso en el dashboard |
|---|---|
| `GET /api/lecturas/ultima?sensor_id=...` | Última medición (tarjetas) |
| `GET /api/lecturas?sensor_id=&fecha_inicio=&fecha_fin=&pagina=&limite=` | Historial paginado (tabla y gráficos) |
| `GET /api/lecturas/promedios?sensor_id=&fecha_inicio=&fecha_fin=` | Promedios diarios (gráfico) |
| `POST /api/auth/token` | Emisión de JWT (protegido por credenciales) |
| `POST /api/lecturas` | Crear medición (**requiere JWT** + permiso `lecturas:crear`) |
| `PATCH /api/lecturas/{id}` | Actualizar medición (**requiere JWT** + permiso `lecturas:actualizar`) |

Parámetros de fecha: `fecha_inicio` y `fecha_fin` inclusivos (formato `AAAA-MM-DD` o con hora).
Paginación: `pagina` (desde 1) y `limite` (1–200, 20 por defecto).

## Instalación y ejecución

### Backend

1. Requisitos: Python 3.11+ y MySQL 8 (base de datos `estacion_iot`).
2. Crear la base de datos con el script SQL del proyecto (tabla `sensores` y `datos_sensores`).
3. Instalar dependencias:
   ```bash
   python -m venv venv
   venv\Scripts\activate
   pip install fastapi uvicorn sqlalchemy pymysql pyjwt
   ```
4. Crear `.env` a partir de `.env.example` (ajustar `DATABASE_URL` y `JWT_CLAVE_SECRETA`).
5. Arrancar:
   ```bash
   uvicorn main:app --host 0.0.0.0 --port 8000
   ```

### Frontend

1. Requisitos: Node.js LTS.
2. Instalar y arrancar:
   ```bash
   npm install
   npm start
   ```
3. Abrir `http://localhost:3000` — el dashboard consume los endpoints públicos.
4. Configurar la dirección del backend en `.env` (ver `.env.example`): `VITE_API_URL=http://127.0.0.1:8000`.

> Nota: con el proyecto corriendo, cada cambio de código se refleja al refrescar el navegador
> (Vite con recarga en caliente).

## Seguridad

- Claves de dispositivos almacenadas solo como hash SHA-256; identidad del JWT (`sub`) y permisos
  leídos desde la base de datos en cada emisión de token.
- Las respuestas públicas incluyen únicamente mediciones y datos descriptivos: nunca claves,
  hashes ni credenciales.
- El archivo `.env` real no forma parte del repositorio; solo se publica `.env.example` sin secretos.

## Licencias y atribución

- Plantilla: [CoreUI Free React Admin Template](https://github.com/coreui/coreui-free-react-admin-template) — licencia MIT, con las modificaciones de este proyecto (vista meteorológica, componentes nuevos, retirada del inicio de sesión).
- Gráficos: [Chart.js](https://www.chartjs.org/) vía `@coreui/react-chartjs`.

## Autoría

Proyecto individual desarrollado por **Nelly Parrado** (diseño del backend SEM5 y su adaptación
pública, selección y adaptación de la plantilla, componentes del dashboard, pruebas Postman y de
recorrido del dato con ESP32 en Wokwi). Los problemas encontrados y su resolución se documentan en
el informe de entrega.

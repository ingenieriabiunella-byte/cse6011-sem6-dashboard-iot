// ============================================================
// server.js — Servidor de producción del dashboard (SEM7)
// AWS Elastic Beanstalk ejecuta este archivo para publicar el
// dashboard compilado (carpeta dist/, generada por npm run build).
// No necesita librerías extra: usa solo lo que trae Node.
// ============================================================

const http = require("http");
const fs = require("fs");
const path = require("path");

// Carpeta que sirve (la compilación de producción de Vite).
// CoreUI compila a "build/"; otros proyectos Vite usan "dist/".
// Usamos la que exista.
const DIST = fs.existsSync(path.join(__dirname, "build"))
  ? path.join(__dirname, "build")
  : path.join(__dirname, "dist");

// Beanstalk nos dice el puerto con la variable de entorno PORT;
// si no existe (prueba local), usamos el 3000 de siempre.
const PUERTO = process.env.PORT || 3000;

// Tipos de archivo que puede servir
const TIPOS = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".map": "application/json",
};

const servidor = http.createServer((req, res) => {
  let ruta = decodeURIComponent(new URL(req.url, "http://localhost").pathname);

  // Seguridad: nunca salir de la carpeta dist
  let archivo = path.normalize(path.join(DIST, ruta));
  if (!archivo.startsWith(DIST)) {
    res.writeHead(403);
    res.end("Prohibido");
    return;
  }

  // Si el archivo no existe (rutas de React), servimos index.html
  if (!fs.existsSync(archivo) || fs.statSync(archivo).isDirectory()) {
    archivo = path.join(DIST, "index.html");
  }

  fs.readFile(archivo, (err, datos) => {
    if (err) {
      res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Error interno del servidor");
      return;
    }
    const ext = path.extname(archivo).toLowerCase();
    res.writeHead(200, { "Content-Type": TIPOS[ext] || "application/octet-stream" });
    res.end(datos);
  });
});

servidor.listen(PUERTO, () => {
  console.log(`Dashboard corriendo en el puerto ${PUERTO}`);
});

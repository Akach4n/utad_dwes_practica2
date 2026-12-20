import fs from "node:fs";
import path from "node:path";

const LOG_DIR = process.env.LOG_DIR ?? "logs";

// Fecha y hora válidas para un nombre de fichero: 2026-01-31_18-30-00
const fileDate = new Date().toISOString().slice(0, 19).replace("T", "_").replaceAll(":", "-");

fs.mkdirSync(LOG_DIR, { recursive: true });
export const logFile = path.join(LOG_DIR, `log-${fileDate}.log`);

// Escribe una línea en la terminal y en el fichero
const write = (type, area, message) => {
  // Se quitan los saltos de línea para que no se puedan falsificar entradas
  const clean = String(message).replace(/[\r\n]+/g, " ");
  const line = `[${new Date().toISOString()}] [${type}] [${area}] ${clean}`;
  if (process.env.LOG_SILENT !== "true") {
    console[type === "INFO" ? "log" : type.toLowerCase()](line);
  }
  fs.appendFileSync(logFile, `${line}\n`);
};

export const logger = {
  info: (area, message) => write("INFO", area, message),
  warn: (area, message) => write("WARN", area, message),
  error: (area, message) => write("ERROR", area, message),
};

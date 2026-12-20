import { logger } from "./logger.js";
import { notifySlack } from "./slack.js";

// Error con un código de respuesta concreto
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Devuelve el área de la API a partir de la ruta: /users/login -> USERS
export const getArea = (req) => req.originalUrl.split("?")[0].split("/")[1]?.toUpperCase() || "APP";

// Responde al error con el código que le corresponde
export const handleError = (req, res, err, message = "Internal server error") => {
  let status = err.status ?? 500;
  let error = err.message;

  if (err.name === "ValidationError" || err.name === "CastError") {
    status = 400;
    error = "Invalid data";
  } else if (err.code === 11000) {
    status = 409;
    error = "Resource already exists";
  } else if (err.type === "entity.parse.failed") {
    error = "Invalid JSON";
  } else if (status >= 500) {
    error = message;
  }

  if (status >= 500) {
    const detail = `${req.method} ${req.originalUrl.split("?")[0]} -> ${status}: ${err.message}`;
    logger.error(getArea(req), detail);
    notifySlack(`:rotating_light: [${getArea(req)}] ${detail}`);
  }

  res.status(status).json({ error });
};

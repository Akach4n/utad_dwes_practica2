import { logger } from "../utils/logger.js";
import { getArea } from "../utils/errors.js";

// Registra cada petición al terminar de responder
export const requestLogger = (req, res, next) => {
  const start = Date.now();
  // Se guardan antes porque los routers modifican la URL
  const area = getArea(req);
  const url = req.originalUrl.split("?")[0];

  res.on("finish", () => {
    const type = res.statusCode >= 500 ? "error" : res.statusCode >= 400 ? "warn" : "info";
    logger[type](area, `${req.method} ${url} ${res.statusCode} ${Date.now() - start}ms`);
  });
  next();
};

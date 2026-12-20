import { body, param, checkExact, validationResult, matchedData } from "express-validator";

// Ejecuta los validadores, rechaza campos desconocidos y deja los datos en req.data
export const validate = (validators) => [
  checkExact(validators),
  (req, res, next) => {
    const result = validationResult(req);
    if (!result.isEmpty()) {
      const details = result.array().map((e) => ({ field: e.path ?? e.fields?.map((f) => f.path).join(", "), message: e.msg }));
      return res.status(400).json({ error: "Invalid data", details });
    }
    req.data = matchedData(req, { locations: ["body"] });
    next();
  },
];

// En las actualizaciones hace falta al menos un campo
export const requireBody = (req, res, next) => {
  if (!req.body || Object.keys(req.body).length === 0) {
    return res.status(400).json({ error: "Missing data" });
  }
  next();
};

// Validador de un ID de Mongo en la URL
export const idParam = (name = "id") => param(name).isMongoId().withMessage("Invalid ID");

// Validador de un ID de Mongo en el body
export const idBody = (name) => body(name).isString().bail().isMongoId().withMessage("Invalid ID");

// Validador de texto obligatorio (u opcional en las actualizaciones)
export const text = (name, max, optional = false) => {
  const chain = body(name);
  if (optional) chain.optional();
  return chain
    .isString().withMessage("Must be a string").bail()
    .trim()
    .isLength({ min: 1, max }).withMessage(`Must have between 1 and ${max} characters`);
};

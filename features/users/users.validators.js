import { body } from "express-validator";
import { text, idParam } from "../../middlewares/validate.js";

const userFields = (optional) => {
  const field = (name) => (optional ? body(name).optional() : body(name));
  return [
    text("userName", 30, optional),
    text("fullName", 100, optional),
    text("description", 500, optional),
    field("email").isString().bail().trim().isEmail().withMessage("Invalid email").toLowerCase(),
    field("password")
      .isString().bail()
      .isLength({ min: 8 }).withMessage("Must have at least 8 characters")
      // bcrypt ignora lo que pasa de 72 bytes
      .isByteLength({ max: 72 }).withMessage("Too long"),
    field("birthDate")
      .isString().bail()
      .isISO8601({ strict: true }).withMessage("Use the format YYYY-MM-DD").bail()
      .custom((value) => new Date(value) < new Date()).withMessage("Must be in the past"),
  ];
};

export const idRules = [idParam()];
export const createRules = userFields(false);
export const updateRules = [idParam(), ...userFields(true)];
export const loginRules = [
  body("email").isString().bail().trim().isEmail().withMessage("Invalid email").toLowerCase(),
  body("password").isString().bail().notEmpty().withMessage("Required"),
];

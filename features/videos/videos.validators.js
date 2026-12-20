import { body } from "express-validator";
import { text, idParam } from "../../middlewares/validate.js";

const videoFields = (optional) => {
  const field = (name) => (optional ? body(name).optional() : body(name));
  const url = (name) => field(name)
    .isString().bail()
    .isURL({ protocols: ["http", "https"], require_protocol: true }).withMessage("Invalid URL");
  return [
    text("title", 100, optional),
    text("description", 1000, optional),
    url("thumbnail"),
    url("url"),
    field("kidsFriendly").isBoolean({ strict: true }).withMessage("Must be true or false"),
  ];
};

export const idRules = [idParam()];
export const authorRules = [idParam("userId")];
export const createRules = videoFields(false);
export const updateRules = [idParam(), ...videoFields(true)];

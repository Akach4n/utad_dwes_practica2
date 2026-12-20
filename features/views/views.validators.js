import { body } from "express-validator";
import { idParam, idBody } from "../../middlewares/validate.js";

const day = () => body("day").isString().bail().isISO8601({ strict: true }).withMessage("Use the format YYYY-MM-DD");

export const idRules = [idParam()];
export const createRules = [idBody("video"), day().optional()];
export const updateRules = [idParam(), day()];

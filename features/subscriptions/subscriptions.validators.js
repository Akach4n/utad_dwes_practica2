import { body } from "express-validator";
import { idParam, idBody } from "../../middlewares/validate.js";

const reminder = () => body("reminder").isBoolean({ strict: true }).withMessage("Must be true or false");

export const idRules = [idParam()];
export const userRules = [idParam("userId")];
export const createRules = [idBody("channel"), reminder().optional()];
export const updateRules = [idParam(), reminder()];

import { text, idParam, idBody } from "../../middlewares/validate.js";

export const idRules = [idParam()];
export const videoRules = [idParam("videoId")];
export const userRules = [idParam("userId")];
export const createRules = [text("text", 1000), idBody("video"), idBody("parent").optional()];
export const updateRules = [idParam(), text("text", 1000)];

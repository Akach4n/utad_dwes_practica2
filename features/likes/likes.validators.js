import { idParam, idBody } from "../../middlewares/validate.js";

export const videoRules = [idParam("videoId")];
export const userRules = [idParam("userId")];
export const createRules = [idBody("video")];

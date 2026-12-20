import Video from "../features/videos/videos.model.js";
import { findActive, assertCanWatch } from "../utils/access.js";
import { handleError } from "../utils/errors.js";

// Carga el vídeo en req.video si el usuario puede interactuar con él
export const videoAccess = (getId) => async (req, res, next) => {
  try {
    req.video = await findActive(Video, getId(req), "Video");
    assertCanWatch(req.video, req.user);
    next();
  } catch (err) {
    handleError(req, res, err, "Error checking video access");
  }
};

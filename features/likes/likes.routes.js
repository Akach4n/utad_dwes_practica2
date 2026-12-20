import { Router } from "express";
import { getUserLikes, getVideoLikes, countVideoLikes, createLike, unlikeVideo } from "./likes.controller.js";
import { videoRules, userRules, createRules } from "./likes.validators.js";
import { requireAuth, optionalAuth } from "../../middlewares/auth.js";
import { validate } from "../../middlewares/validate.js";
import { videoAccess } from "../../middlewares/videoAccess.js";

const router = Router();
const fromParams = videoAccess((req) => req.params.videoId);

router.get("/video/:videoId/count", optionalAuth, validate(videoRules), fromParams, countVideoLikes);

// El resto de rutas requieren autenticación
router.use(requireAuth);

router.get("/video/:videoId", validate(videoRules), fromParams, getVideoLikes);
router.get("/user/:userId", validate(userRules), getUserLikes);
router.post("/", validate(createRules), videoAccess((req) => req.data.video), createLike);
router.delete("/video/:videoId", validate(videoRules), unlikeVideo);

export default router;

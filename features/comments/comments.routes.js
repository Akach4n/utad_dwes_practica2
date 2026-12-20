import { Router } from "express";
import { getVideoComments, getUserComments, createComment, updateComment, deleteComment } from "./comments.controller.js";
import { idRules, videoRules, userRules, createRules, updateRules } from "./comments.validators.js";
import { requireAuth, optionalAuth } from "../../middlewares/auth.js";
import { validate } from "../../middlewares/validate.js";
import { videoAccess } from "../../middlewares/videoAccess.js";

const router = Router();

router.get("/video/:videoId", optionalAuth, validate(videoRules), videoAccess((req) => req.params.videoId), getVideoComments);
router.get("/user/:userId", optionalAuth, validate(userRules), getUserComments);
router.post("/", requireAuth, validate(createRules), videoAccess((req) => req.data.video), createComment);
router.put("/:id", requireAuth, validate(updateRules), updateComment);
router.delete("/:id", requireAuth, validate(idRules), deleteComment);

export default router;

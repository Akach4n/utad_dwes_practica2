import { Router } from "express";
import { getVideos, getVideo, getVideosByAuthor, createVideo, updateVideo, deleteVideo } from "./videos.controller.js";
import { idRules, authorRules, createRules, updateRules } from "./videos.validators.js";
import { requireAuth, optionalAuth } from "../../middlewares/auth.js";
import { validate, requireBody } from "../../middlewares/validate.js";
import { videoAccess } from "../../middlewares/videoAccess.js";

const router = Router();

router.get("/", optionalAuth, validate([]), getVideos);
router.get("/author/:userId", optionalAuth, validate(authorRules), getVideosByAuthor);
router.get("/:id", optionalAuth, validate(idRules), videoAccess((req) => req.params.id), getVideo);
router.post("/", requireAuth, validate(createRules), createVideo);
router.put("/:id", requireAuth, requireBody, validate(updateRules), updateVideo);
router.delete("/:id", requireAuth, validate(idRules), deleteVideo);

export default router;

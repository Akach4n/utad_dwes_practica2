import { Router } from "express";
import { getViews, getView, createView, updateView, deleteView } from "./views.controller.js";
import { idRules, createRules, updateRules } from "./views.validators.js";
import { requireAuth } from "../../middlewares/auth.js";
import { validate } from "../../middlewares/validate.js";
import { videoAccess } from "../../middlewares/videoAccess.js";

const router = Router();

// Todas las rutas requieren autenticación
router.use(requireAuth);

router.get("/", validate([]), getViews);
router.get("/:id", validate(idRules), getView);
router.post("/", validate(createRules), videoAccess((req) => req.data.video), createView);
router.put("/:id", validate(updateRules), updateView);
router.delete("/:id", validate(idRules), deleteView);

export default router;

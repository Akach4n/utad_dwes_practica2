import { Router } from "express";
import { getSubscribers, getSubscribed, countSubscribers, createSubscription, updateSubscription, deleteSubscription } from "./subscriptions.controller.js";
import { idRules, userRules, createRules, updateRules } from "./subscriptions.validators.js";
import { requireAuth } from "../../middlewares/auth.js";
import { validate } from "../../middlewares/validate.js";

const router = Router();

router.get("/count/:userId", validate(userRules), countSubscribers);

// El resto de rutas requieren autenticación
router.use(requireAuth);

router.get("/subscribers", validate([]), getSubscribers);
router.get("/subscribed", validate([]), getSubscribed);
router.post("/", validate(createRules), createSubscription);
router.put("/:id", validate(updateRules), updateSubscription);
router.delete("/:id", validate(idRules), deleteSubscription);

export default router;

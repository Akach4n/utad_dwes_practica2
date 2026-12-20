import { Router } from "express";
import { login, getUsers, getUser, createUser, updateUser, deleteUser } from "./users.controller.js";
import { loginRules, createRules, updateRules, idRules } from "./users.validators.js";
import { requireAuth } from "../../middlewares/auth.js";
import { validate, requireBody } from "../../middlewares/validate.js";

const router = Router();

router.post("/login", validate(loginRules), login);

// El resto de rutas requieren autenticación
router.use(requireAuth);

router.get("/", validate([]), getUsers);
router.get("/:id", validate(idRules), getUser);
router.post("/", validate(createRules), createUser);
router.put("/:id", requireBody, validate(updateRules), updateUser);
router.delete("/:id", validate(idRules), deleteUser);

export default router;

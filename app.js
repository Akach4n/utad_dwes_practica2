import express from "express";
import swaggerUi from "swagger-ui-express";
import { swaggerSpec } from "./docs/swagger.js";
import { requestLogger } from "./middlewares/requestLogger.js";
import { handleError } from "./utils/errors.js";
import usersRoutes from "./features/users/users.routes.js";
import videosRoutes from "./features/videos/videos.routes.js";
import commentsRoutes from "./features/comments/comments.routes.js";
import likesRoutes from "./features/likes/likes.routes.js";
import subscriptionsRoutes from "./features/subscriptions/subscriptions.routes.js";
import viewsRoutes from "./features/views/views.routes.js";

const app = express();
app.use(requestLogger);
app.use(express.json());

app.use("/docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.use("/users", usersRoutes);
app.use("/videos", videosRoutes);
app.use("/comments", commentsRoutes);
app.use("/likes", likesRoutes);
app.use("/subscriptions", subscriptionsRoutes);
app.use("/views", viewsRoutes);

// Rutas que no existen
app.use((req, res) => res.status(404).json({ error: "Route not found" }));

// Errores que no ha capturado ningún controlador
app.use((err, req, res, _next) => handleError(req, res, err));

export default app;

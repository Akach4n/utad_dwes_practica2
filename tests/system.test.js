import { describe, test, expect, jest, afterEach } from "@jest/globals";
import fs from "node:fs";
import { api, useDatabase } from "./helpers.js";
import User from "../features/users/users.model.js";
import { logFile } from "../utils/logger.js";
import { swaggerSpec } from "../docs/swagger.js";
import usersRoutes from "../features/users/users.routes.js";
import videosRoutes from "../features/videos/videos.routes.js";
import commentsRoutes from "../features/comments/comments.routes.js";
import likesRoutes from "../features/likes/likes.routes.js";
import subscriptionsRoutes from "../features/subscriptions/subscriptions.routes.js";
import viewsRoutes from "../features/views/views.routes.js";

useDatabase();
afterEach(() => jest.restoreAllMocks());

const login = () => api().post("/users/login").send({ email: "a@test.com", password: "password123" });

describe("errores y logs", () => {
  test("un error 500 se envía a Slack sin filtrar detalles al cliente", async () => {
    const slack = jest.spyOn(globalThis, "fetch").mockResolvedValue({ ok: true });
    jest.spyOn(User, "findOne").mockRejectedValue(new Error("database down"));
    const res = await login();
    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: "Error logging in" });
    expect(slack).toHaveBeenCalledTimes(1);
    expect(slack.mock.calls[0][1].body).toContain("database down");
  });

  test("los errores del cliente no se envían a Slack", async () => {
    const slack = jest.spyOn(globalThis, "fetch");
    expect((await login()).status).toBe(401);
    expect((await api().get("/nothing")).status).toBe(404);
    const badJson = await api().post("/users/login").set("Content-Type", "application/json").send("{");
    expect(badJson.status).toBe(400);
    expect(slack).not.toHaveBeenCalled();
  });

  test("escribe en el fichero con fecha, tipo, área y mensaje", async () => {
    await api().get("/videos");
    expect(logFile).toMatch(/log-\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}\.log$/);
    expect(fs.readFileSync(logFile, "utf8")).toMatch(/\[\d{4}-.+Z\] \[INFO\] \[VIDEOS\] GET \/videos 200/);
  });
});

describe("Swagger", () => {
  test("todas las rutas están documentadas", () => {
    const routers = {
      users: usersRoutes, videos: videosRoutes, comments: commentsRoutes,
      likes: likesRoutes, subscriptions: subscriptionsRoutes, views: viewsRoutes,
    };
    const routes = Object.entries(routers).flatMap(([name, router]) => router.stack
      .filter((layer) => layer.route)
      .flatMap(({ route }) => Object.keys(route.methods).map((method) => {
        const path = `/${name}${route.path === "/" ? "" : route.path}`.replace(/:(\w+)/g, "{$1}");
        return `${method} ${path}`;
      })));
    const documented = Object.entries(swaggerSpec.paths).flatMap(([path, methods]) =>
      Object.keys(methods).filter((key) => key !== "parameters").map((method) => `${method} ${path}`));
    expect(documented.sort()).toEqual(routes.sort());
  });

  test("GET /docs muestra la documentación", async () => {
    expect((await api().get("/docs/")).status).toBe(200);
  });
});

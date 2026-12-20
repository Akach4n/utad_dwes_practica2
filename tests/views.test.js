import { describe, test, expect } from "@jest/globals";
import { api, useDatabase, createScenario } from "./helpers.js";
import View from "../features/views/views.model.js";

useDatabase();

const view = (user, video) => api().post("/views").set(user.auth).send({ video });

describe("visualizaciones", () => {
  test("registrar", async () => {
    const { other, minor, kids, adult } = await createScenario();
    expect((await api().post("/views").send({ video: kids })).status).toBe(401);
    expect((await view(minor, adult)).status).toBe(403);
    expect((await view(other, kids)).status).toBe(201);
  });

  test("leer, actualizar y borrar sin IDOR", async () => {
    const { owner, other, minor, kids } = await createScenario();
    const id = (await view(other, kids)).body._id;

    expect((await api().get("/views").set(other.auth)).body).toHaveLength(1);
    expect((await api().get("/views").set(owner.auth)).body).toHaveLength(0);
    expect((await api().get(`/views/${id}`).set(owner.auth)).status).toBe(200);
    expect((await api().get(`/views/${id}`).set(minor.auth)).status).toBe(403);
    expect((await api().put(`/views/${id}`).set(owner.auth).send({ day: "2026-01-01" })).status).toBe(403);
    expect((await api().put(`/views/${id}`).set(other.auth).send({ day: "2026-01-01" })).status).toBe(200);
    expect((await api().delete(`/views/${id}`).set(owner.auth)).status).toBe(403);
    expect((await api().delete(`/views/${id}`).set(other.auth)).status).toBe(204);
    expect((await View.findById(id)).deletedAt).not.toBeNull();
  });
});

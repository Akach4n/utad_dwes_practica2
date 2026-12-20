import { describe, test, expect } from "@jest/globals";
import { api, useDatabase, createScenario } from "./helpers.js";
import Like from "../features/likes/likes.model.js";

useDatabase();

const like = (user, video) => api().post("/likes").set(user.auth).send({ video });

describe("likes", () => {
  test("dar y quitar like", async () => {
    const { other, minor, kids, adult } = await createScenario();
    expect((await api().post("/likes").send({ video: kids })).status).toBe(401);
    expect((await like(minor, adult)).status).toBe(403);
    expect((await like(other, kids)).status).toBe(201);
    expect((await like(other, kids)).status).toBe(409);
    expect((await api().delete(`/likes/video/${kids}`).set(other.auth)).status).toBe(204);
    expect((await api().delete(`/likes/video/${kids}`).set(other.auth)).status).toBe(404);
    // Se puede volver a dar like y el anterior se conserva
    expect((await like(other, kids)).status).toBe(201);
    expect(await Like.countDocuments()).toBe(2);
  });

  test("cada usuario solo ve sus interacciones", async () => {
    const { owner, other, minor, kids } = await createScenario();
    await like(other, kids);

    expect((await api().get(`/likes/user/${other.id}`).set(other.auth)).body).toHaveLength(1);
    expect((await api().get(`/likes/user/${other.id}`).set(owner.auth)).status).toBe(403);
    expect((await api().get(`/likes/video/${kids}`).set(owner.auth)).body[0].user.userName).toBe("other");
    expect((await api().get(`/likes/video/${kids}`).set(other.auth)).status).toBe(403);
    expect((await api().get(`/likes/video/${kids}`).set(minor.auth)).status).toBe(403);
  });

  test("el número de likes es público salvo en vídeos de adultos", async () => {
    const { other, kids, adult } = await createScenario();
    await like(other, kids);
    expect((await api().get(`/likes/video/${kids}/count`)).body).toEqual({ count: 1 });
    expect((await api().get(`/likes/video/${adult}/count`)).status).toBe(401);
  });
});

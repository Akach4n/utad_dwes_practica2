import { describe, test, expect } from "@jest/globals";
import { api, useDatabase, createScenario, videoData } from "./helpers.js";
import Video from "../features/videos/videos.model.js";

useDatabase();

describe("lectura de vídeos", () => {
  test("GET /videos oculta los de adultos a anónimos y menores", async () => {
    const { owner, minor } = await createScenario();
    expect((await api().get("/videos")).body).toHaveLength(1);
    expect((await api().get("/videos").set(minor.auth)).body).toHaveLength(1);
    expect((await api().get("/videos").set(owner.auth)).body).toHaveLength(2);
  });

  test("GET /videos/:id protege los vídeos de adultos", async () => {
    const { other, minor, kids, adult } = await createScenario();
    expect((await api().get(`/videos/${kids}`)).status).toBe(200);
    expect((await api().get(`/videos/${adult}`)).status).toBe(401);
    expect((await api().get(`/videos/${adult}`).set(minor.auth)).status).toBe(403);
    expect((await api().get(`/videos/${adult}`).set(other.auth)).status).toBe(200);
    expect((await api().get("/videos/1")).status).toBe(400);
  });

  test("GET /videos/author/:userId filtra por autor", async () => {
    const { owner, other } = await createScenario();
    expect((await api().get(`/videos/author/${owner.id}`)).body).toHaveLength(1);
    expect((await api().get(`/videos/author/${other.id}`)).body).toHaveLength(0);
  });
});

describe("escritura de vídeos", () => {
  test("POST /videos usa el usuario del token", async () => {
    const { other, minor } = await createScenario();
    expect((await api().post("/videos").send(videoData())).status).toBe(401);
    const res = await api().post("/videos").set(other.auth).send(videoData());
    expect(res.status).toBe(201);
    expect(res.body.user).toBe(other.id);
    expect((await api().post("/videos").set(other.auth).send({ ...videoData(), url: "x" })).status).toBe(400);
    expect((await api().post("/videos").set(other.auth).send({ ...videoData(), user: minor.id })).status).toBe(400);
    expect((await api().post("/videos").set(minor.auth).send(videoData(false))).status).toBe(403);
  });

  test("PUT /videos/:id solo para el propietario", async () => {
    const { owner, other, kids } = await createScenario();
    expect((await api().put(`/videos/${kids}`).set(other.auth).send({ title: "x" })).status).toBe(403);
    const res = await api().put(`/videos/${kids}`).set(owner.auth).send({ title: "New" });
    expect(res.body.title).toBe("New");
  });

  test("DELETE /videos/:id borra de forma lógica", async () => {
    const { owner, other, kids } = await createScenario();
    expect((await api().delete(`/videos/${kids}`).set(other.auth)).status).toBe(403);
    expect((await api().delete(`/videos/${kids}`).set(owner.auth)).status).toBe(204);
    expect((await api().get(`/videos/${kids}`)).status).toBe(404);
    expect(await Video.findById(kids)).not.toBeNull();
  });
});

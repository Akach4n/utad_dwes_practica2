import { describe, test, expect } from "@jest/globals";
import { api, useDatabase, createUser, userData, FAKE_ID } from "./helpers.js";
import User from "../features/users/users.model.js";

useDatabase();

describe("POST /users/login", () => {
  test("devuelve un token con caducidad", async () => {
    await createUser("ana");
    const res = await api().post("/users/login").send({ email: "ANA@test.com", password: "password123" });
    expect(res.status).toBe(200);
    const payload = JSON.parse(Buffer.from(res.body.token.split(".")[1], "base64url"));
    expect(payload.exp).toBeGreaterThan(payload.iat);
  });

  test("rechaza credenciales incorrectas y datos no válidos", async () => {
    await createUser("ana");
    expect((await api().post("/users/login").send({ email: "ana@test.com", password: "bad" })).status).toBe(401);
    expect((await api().post("/users/login").send({ email: "no@test.com", password: "bad" })).status).toBe(401);
    expect((await api().post("/users/login").send({ email: { $ne: null }, password: "x" })).status).toBe(400);
  });
});

describe("autenticación", () => {
  test("exige un token válido", async () => {
    expect((await api().get("/users")).status).toBe(401);
    expect((await api().get("/users").set("Authorization", "Bearer bad")).status).toBe(401);
  });
});

describe("POST /users", () => {
  test("registra un usuario y guarda la contraseña hasheada", async () => {
    const ana = await createUser("ana");
    const res = await api().post("/users").set(ana.auth).send(userData("eva"));
    expect(res.status).toBe(201);
    expect(res.body.password).toBeUndefined();
    const saved = await User.findOne({ userName: "eva" });
    expect(saved.password).toMatch(/^\$2b\$/);
  });

  test("valida los datos, los campos extra y los duplicados", async () => {
    const ana = await createUser("ana");
    const send = (body) => api().post("/users").set(ana.auth).send(body);
    expect((await send({ userName: "eva" })).status).toBe(400);
    expect((await send({ ...userData("eva"), birthDate: "ayer" })).status).toBe(400);
    expect((await send({ ...userData("eva"), deletedAt: null })).status).toBe(400);
    expect((await send(userData("ana"))).status).toBe(409);
  });
});

describe("GET, PUT y DELETE /users", () => {
  test("oculta los datos privados de otros usuarios", async () => {
    const ana = await createUser("ana");
    const eva = await createUser("eva");
    const list = await api().get("/users").set(ana.auth);
    expect(list.body).toHaveLength(2);
    const other = await api().get(`/users/${eva.id}`).set(ana.auth);
    expect(other.body.email).toBeUndefined();
    const own = await api().get(`/users/${ana.id}`).set(ana.auth);
    expect(own.body.email).toBe("ana@test.com");
    expect((await api().get(`/users/${FAKE_ID}`).set(ana.auth)).status).toBe(404);
    expect((await api().get("/users/1").set(ana.auth)).status).toBe(400);
  });

  test("solo permite actualizar tu usuario", async () => {
    const ana = await createUser("ana");
    const eva = await createUser("eva");
    expect((await api().put(`/users/${eva.id}`).set(ana.auth).send({ fullName: "x" })).status).toBe(403);
    expect((await api().put(`/users/${ana.id}`).set(ana.auth).send({})).status).toBe(400);
    const res = await api().put(`/users/${ana.id}`).set(ana.auth).send({ password: "newpassword1" });
    expect(res.status).toBe(200);
    const login = await api().post("/users/login").send({ email: "ana@test.com", password: "newpassword1" });
    expect(login.status).toBe(200);
  });

  test("borra de forma lógica solo tu usuario", async () => {
    const ana = await createUser("ana");
    const eva = await createUser("eva");
    expect((await api().delete(`/users/${eva.id}`).set(ana.auth)).status).toBe(403);
    expect((await api().delete(`/users/${ana.id}`).set(ana.auth)).status).toBe(204);
    expect((await User.findById(ana.id)).deletedAt).not.toBeNull();
    expect((await api().get("/users").set(ana.auth)).status).toBe(401);
    expect((await api().get(`/users/${ana.id}`).set(eva.auth)).status).toBe(404);
  });
});

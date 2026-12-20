import { describe, test, expect } from "@jest/globals";
import { api, useDatabase, createScenario } from "./helpers.js";
import Comment from "../features/comments/comments.model.js";

useDatabase();

const comment = async (user, video, parent) =>
  (await api().post("/comments").set(user.auth).send({ text: "Hi", video, ...(parent && { parent }) })).body._id;

describe("comentarios", () => {
  test("POST /comments exige sesión, edad y un padre del mismo vídeo", async () => {
    const { other, minor, kids, adult } = await createScenario();
    expect((await api().post("/comments").send({ text: "Hi", video: kids })).status).toBe(401);
    expect((await api().post("/comments").set(minor.auth).send({ text: "Hi", video: adult })).status).toBe(403);
    expect((await api().post("/comments").set(other.auth).send({ video: kids })).status).toBe(400);
    const parent = await comment(other, kids);
    const res = await api().post("/comments").set(other.auth).send({ text: "Hi", video: adult, parent });
    expect(res.status).toBe(400);
  });

  test("las lecturas son públicas salvo en vídeos de adultos", async () => {
    const { other, kids, adult } = await createScenario();
    const first = await comment(other, kids);
    const hidden = await comment(other, adult);
    await comment(other, kids, first);

    expect((await api().get(`/comments/user/${other.id}`)).body).toHaveLength(2);
    expect((await api().get(`/comments/user/${other.id}`).set(other.auth)).body).toHaveLength(3);
    expect(hidden).toBeDefined();
    expect((await api().get(`/comments/video/${adult}`)).status).toBe(401);

    const tree = await api().get(`/comments/video/${kids}`);
    expect(tree.body).toHaveLength(1);
    expect(tree.body[0].replies).toHaveLength(1);
  });

  test("PUT y DELETE solo para el autor, con borrado lógico", async () => {
    const { owner, other, kids } = await createScenario();
    const first = await comment(other, kids);
    await comment(owner, kids, first);

    expect((await api().put(`/comments/${first}`).set(owner.auth).send({ text: "x" })).status).toBe(403);
    expect((await api().put(`/comments/${first}`).set(other.auth).send({ text: "Edited" })).body.text).toBe("Edited");
    expect((await api().delete(`/comments/${first}`).set(owner.auth)).status).toBe(403);
    expect((await api().delete(`/comments/${first}`).set(other.auth)).status).toBe(204);
    expect(await Comment.findById(first)).not.toBeNull();

    // La respuesta sigue visible bajo un comentario vacío
    const tree = await api().get(`/comments/video/${kids}`);
    expect(tree.body[0]).toMatchObject({ deleted: true });
    expect(tree.body[0].text).toBeUndefined();
    expect(tree.body[0].replies).toHaveLength(1);
  });
});

import { describe, test, expect } from "@jest/globals";
import { api, useDatabase, createScenario } from "./helpers.js";
import Video from "../features/videos/videos.model.js";
import Comment from "../features/comments/comments.model.js";
import Like from "../features/likes/likes.model.js";
import Subscription from "../features/subscriptions/subscriptions.model.js";
import View from "../features/views/views.model.js";
import { notDeleted } from "../utils/access.js";

useDatabase();

// El otro usuario comenta, da like y ve el vídeo, y se suscribe al propietario
const interact = async ({ owner, other, kids }) => {
  const send = (url, body) => api().post(url).set(other.auth).send(body).expect(201);
  await send("/comments", { text: "Hi", video: kids });
  await send("/likes", { video: kids });
  await send("/views", { video: kids });
  await send("/subscriptions", { channel: owner.id });
};

const active = (Model) => Model.countDocuments(notDeleted);

describe("borrado en cadena", () => {
  test("borrar un vídeo borra sus comentarios, likes y visualizaciones", async () => {
    const scenario = await createScenario();
    await interact(scenario);
    await api().delete(`/videos/${scenario.kids}`).set(scenario.owner.auth).expect(204);

    for (const Model of [Comment, Like, View]) {
      expect(await active(Model)).toBe(0);
      expect(await Model.countDocuments()).toBe(1);
    }
    expect(await active(Video)).toBe(1);
    expect(await active(Subscription)).toBe(1);
  });

  test("borrar un usuario borra todo lo relacionado", async () => {
    const scenario = await createScenario();
    await interact(scenario);
    await api().delete(`/users/${scenario.owner.id}`).set(scenario.owner.auth).expect(204);

    for (const Model of [Video, Comment, Like, View, Subscription]) {
      expect(await active(Model)).toBe(0);
    }
  });
});

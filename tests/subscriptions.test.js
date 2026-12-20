import { describe, test, expect } from "@jest/globals";
import { api, useDatabase, createScenario } from "./helpers.js";
import Subscription from "../features/subscriptions/subscriptions.model.js";

useDatabase();

const subscribe = (user, channel) => api().post("/subscriptions").set(user.auth).send({ channel });

describe("suscripciones", () => {
  test("suscribirse", async () => {
    const { owner, other } = await createScenario();
    expect((await api().post("/subscriptions").send({ channel: owner.id })).status).toBe(401);
    expect((await subscribe(other, other.id)).status).toBe(400);
    const res = await subscribe(other, owner.id);
    expect(res.status).toBe(201);
    expect(res.body.subscriber).toBe(other.id);
    expect((await subscribe(other, owner.id)).status).toBe(409);
  });

  test("listados propios y contador público", async () => {
    const { owner, other } = await createScenario();
    await subscribe(other, owner.id);

    expect((await api().get("/subscriptions/subscribers").set(owner.auth)).body[0].subscriber.userName).toBe("other");
    expect((await api().get("/subscriptions/subscribed").set(other.auth)).body[0].channel.userName).toBe("owner");
    expect((await api().get(`/subscriptions/count/${owner.id}`)).body).toEqual({ count: 1 });
  });

  test("actualizar y cancelar solo para el suscriptor", async () => {
    const { owner, other } = await createScenario();
    const id = (await subscribe(other, owner.id)).body._id;

    expect((await api().put(`/subscriptions/${id}`).set(owner.auth).send({ reminder: true })).status).toBe(403);
    expect((await api().put(`/subscriptions/${id}`).set(other.auth).send({ channel: other.id })).status).toBe(400);
    expect((await api().put(`/subscriptions/${id}`).set(other.auth).send({ reminder: true })).body.reminder).toBe(true);
    expect((await api().delete(`/subscriptions/${id}`).set(owner.auth)).status).toBe(403);
    expect((await api().delete(`/subscriptions/${id}`).set(other.auth)).status).toBe(204);
    expect((await Subscription.findById(id)).deletedAt).not.toBeNull();
    expect((await subscribe(other, owner.id)).status).toBe(201);
  });
});

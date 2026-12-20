import { beforeAll, afterAll, beforeEach } from "@jest/globals";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import request from "supertest";
import app from "../app.js";
import User from "../features/users/users.model.js";
import Video from "../features/videos/videos.model.js";

export const api = () => request(app);
export const FAKE_ID = "665f1c2e9b1e8a0012345678";

// Base de datos en memoria, vacía antes de cada test
export const useDatabase = () => {
  let server;
  beforeAll(async () => {
    server = await MongoMemoryServer.create();
    await mongoose.connect(server.getUri());
    await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
  });
  beforeEach(async () => {
    await Promise.all(Object.values(mongoose.models).map((model) => model.deleteMany()));
  });
  afterAll(async () => {
    await mongoose.disconnect();
    await server.stop();
  });
};

export const userData = (name, birthDate = "1990-01-01") => ({
  userName: name,
  fullName: `${name} Test`,
  description: "Test user",
  email: `${name}@test.com`,
  password: "password123",
  birthDate,
});

// Crea un usuario y devuelve su ID y la cabecera con su token
export const createUser = async (name, birthDate) => {
  const user = await User.create(userData(name, birthDate));
  const token = jwt.sign({ sub: user.id }, process.env.JWT_SECRET, { expiresIn: "1h" });
  return { id: user.id, auth: { Authorization: `Bearer ${token}` } };
};

export const videoData = (kidsFriendly = true) => ({
  title: "Video",
  description: "Test video",
  thumbnail: "https://example.com/thumb.png",
  url: "https://example.com/video.mp4",
  kidsFriendly,
});

export const createVideo = async (owner, kidsFriendly) =>
  (await Video.create({ ...videoData(kidsFriendly), user: owner.id })).id;

// Un adulto propietario, otro adulto, un menor, un vídeo para niños y otro para adultos
export const createScenario = async () => {
  const owner = await createUser("owner");
  const other = await createUser("other");
  const minor = await createUser("minor", "2015-01-01");
  const kids = await createVideo(owner, true);
  const adult = await createVideo(owner, false);
  return { owner, other, minor, kids, adult };
};

// Crea un usuario desde la terminal: hace falta para el primero,
// porque POST /users solo lo pueden usar usuarios autenticados
import readline from "node:readline";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import User from "../features/users/users.model.js";

await connectDB();

const rl = readline.createInterface({ input: process.stdin });
const lines = rl[Symbol.asyncIterator]();
const data = {};
for (const field of ["userName", "fullName", "description", "email", "password", "birthDate"]) {
  process.stdout.write(`${field}${field === "birthDate" ? " (AAAA-MM-DD)" : ""}: `);
  data[field] = ((await lines.next()).value ?? "").trim();
}
rl.close();

try {
  if (Object.values(data).some((value) => !value) || data.password.length < 8) {
    throw new Error("todos los campos son obligatorios y la contraseña necesita 8 caracteres");
  }
  const user = await User.create(data);
  console.log(`\nUsuario creado con ID ${user.id}`);
} catch (err) {
  console.error(`\nNo se ha podido crear: ${err.message}`);
  process.exitCode = 1;
}

await mongoose.disconnect();

import { HttpError } from "./errors.js";

// Filtro para ignorar los documentos borrados de forma lógica
export const notDeleted = { deletedAt: null };

// Plugin de Mongoose que añade el campo de borrado lógico
export const softDelete = (schema) => {
  schema.add({ deletedAt: { type: Date, default: null } });
};

// Busca un documento no borrado por su ID o responde 404
export const findActive = async (Model, id, name) => {
  const doc = await Model.findOne({ _id: id, ...notDeleted });
  if (!doc) throw new HttpError(404, `${name} not found`);
  return doc;
};

// Marca como borrado el documento
export const markDeleted = async (doc) => {
  doc.deletedAt = new Date();
  await doc.save();
};

// Comprueba si el ID pertenece al usuario autenticado
export const isSameUser = (id, user) => Boolean(user) && String(id) === String(user._id);

// Impide tocar recursos de otro usuario (IDOR)
export const assertOwner = (ownerId, user) => {
  if (!isSameUser(ownerId, user)) throw new HttpError(403, "Forbidden");
};

// Comprueba si el usuario tiene 18 años o más
export const isAdult = (user) => {
  if (!user?.birthDate) return false;
  const limit = new Date();
  limit.setFullYear(limit.getFullYear() - 18);
  return user.birthDate <= limit;
};

// Los vídeos que no son aptos para niños requieren un usuario mayor de edad
export const assertCanWatch = (video, user) => {
  if (video.kidsFriendly) return;
  if (!user) throw new HttpError(401, "Authentication required");
  if (!isAdult(user)) throw new HttpError(403, "Adults only");
};

// Filtro de los vídeos que puede ver el usuario
export const visibleVideos = (user) => ({ ...notDeleted, ...(isAdult(user) ? {} : { kidsFriendly: true }) });

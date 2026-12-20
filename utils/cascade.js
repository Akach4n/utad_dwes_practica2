import Video from "../features/videos/videos.model.js";
import Comment from "../features/comments/comments.model.js";
import Like from "../features/likes/likes.model.js";
import Subscription from "../features/subscriptions/subscriptions.model.js";
import View from "../features/views/views.model.js";
import { notDeleted } from "./access.js";

// Borra de forma lógica todos los documentos que cumplan el filtro
const softDeleteMany = (Model, filter) => Model.updateMany({ ...filter, ...notDeleted }, { deletedAt: new Date() });

// Borra los comentarios, likes y visualizaciones de unos vídeos
export const deleteVideoContent = (videoIds) => Promise.all(
  [Comment, Like, View].map((Model) => softDeleteMany(Model, { video: { $in: videoIds } })),
);

// Borra todo lo relacionado con un usuario
export const deleteUserContent = async (userId) => {
  const videoIds = await Video.find({ user: userId, ...notDeleted }).distinct("_id");
  await deleteVideoContent(videoIds);
  await Promise.all([
    softDeleteMany(Video, { user: userId }),
    ...[Comment, Like, View].map((Model) => softDeleteMany(Model, { user: userId })),
    softDeleteMany(Subscription, { $or: [{ subscriber: userId }, { channel: userId }] }),
  ]);
};

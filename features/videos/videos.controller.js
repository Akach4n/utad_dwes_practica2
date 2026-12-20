import Video from "./videos.model.js";
import User from "../users/users.model.js";
import { deleteVideoContent } from "../../utils/cascade.js";
import { HttpError, handleError } from "../../utils/errors.js";
import { findActive, markDeleted, assertOwner, isAdult, visibleVideos } from "../../utils/access.js";

// Un menor no puede publicar vídeos para adultos
const assertCanPublish = (data, user) => {
  if (data.kidsFriendly === false && !isAdult(user)) throw new HttpError(403, "Adults only");
};

// Devuelve todos los vídeos que puede ver el usuario
export const getVideos = async (req, res) => {
  try {
    const videos = await Video.find(visibleVideos(req.user));
    res.json(videos);
  } catch (err) {
    handleError(req, res, err, "Error fetching videos");
  }
};

// Devuelve un vídeo por su ID (lo carga el middleware videoAccess)
export const getVideo = (req, res) => res.json(req.video);

// Devuelve los vídeos de un autor
export const getVideosByAuthor = async (req, res) => {
  try {
    await findActive(User, req.params.userId, "User");
    const videos = await Video.find({ ...visibleVideos(req.user), user: req.params.userId });
    res.json(videos);
  } catch (err) {
    handleError(req, res, err, "Error fetching videos");
  }
};

// Crea un vídeo del usuario autenticado
export const createVideo = async (req, res) => {
  try {
    assertCanPublish(req.data, req.user);
    const video = await Video.create({ ...req.data, user: req.user._id });
    res.status(201).json(video);
  } catch (err) {
    handleError(req, res, err, "Error creating video");
  }
};

// Actualiza un vídeo propio
export const updateVideo = async (req, res) => {
  try {
    const current = await findActive(Video, req.params.id, "Video");
    assertOwner(current.user, req.user);
    assertCanPublish(req.data, req.user);
    const video = await Video.findByIdAndUpdate(current._id, req.data, { returnDocument: "after", runValidators: true });
    res.json(video);
  } catch (err) {
    handleError(req, res, err, "Error updating video");
  }
};

// Borra de forma lógica un vídeo propio y todo lo relacionado
export const deleteVideo = async (req, res) => {
  try {
    const video = await findActive(Video, req.params.id, "Video");
    assertOwner(video.user, req.user);
    await deleteVideoContent([video._id]);
    await markDeleted(video);
    res.sendStatus(204);
  } catch (err) {
    handleError(req, res, err, "Error deleting video");
  }
};

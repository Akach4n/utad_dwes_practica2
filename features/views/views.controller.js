import View from "./views.model.js";
import Video from "../videos/videos.model.js";
import { handleError } from "../../utils/errors.js";
import { findActive, markDeleted, assertOwner, isSameUser, visibleVideos, notDeleted } from "../../utils/access.js";

// Devuelve las visualizaciones del usuario autenticado
export const getViews = async (req, res) => {
  try {
    const videos = await Video.find(visibleVideos(req.user)).distinct("_id");
    const views = await View.find({ user: req.user._id, video: { $in: videos }, ...notDeleted });
    res.json(views);
  } catch (err) {
    handleError(req, res, err, "Error fetching views");
  }
};

// Devuelve una visualización propia o de un vídeo propio
export const getView = async (req, res) => {
  try {
    const view = await findActive(View, req.params.id, "View");
    const video = await findActive(Video, view.video, "Video");
    if (!isSameUser(view.user, req.user)) assertOwner(video.user, req.user);
    res.json(view);
  } catch (err) {
    handleError(req, res, err, "Error fetching view");
  }
};

// Registra una visualización del usuario autenticado
export const createView = async (req, res) => {
  try {
    const view = await View.create({ ...req.data, user: req.user._id });
    res.status(201).json(view);
  } catch (err) {
    handleError(req, res, err, "Error creating view");
  }
};

// Actualiza una visualización propia
export const updateView = async (req, res) => {
  try {
    const current = await findActive(View, req.params.id, "View");
    assertOwner(current.user, req.user);
    const view = await View.findByIdAndUpdate(current._id, req.data, { returnDocument: "after", runValidators: true });
    res.json(view);
  } catch (err) {
    handleError(req, res, err, "Error updating view");
  }
};

// Borra de forma lógica una visualización propia
export const deleteView = async (req, res) => {
  try {
    const view = await findActive(View, req.params.id, "View");
    assertOwner(view.user, req.user);
    await markDeleted(view);
    res.sendStatus(204);
  } catch (err) {
    handleError(req, res, err, "Error deleting view");
  }
};

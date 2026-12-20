import Like from "./likes.model.js";
import Video from "../videos/videos.model.js";
import { HttpError, handleError } from "../../utils/errors.js";
import { findActive, markDeleted, assertOwner, visibleVideos, notDeleted } from "../../utils/access.js";

// Likes de un usuario en los vídeos que puede ver
const findUserLikes = async (user) => {
  const videos = await Video.find(visibleVideos(user)).distinct("_id");
  return Like.find({ user: user._id, video: { $in: videos }, ...notDeleted });
};

// Devuelve los likes que ha dado un usuario (solo a él mismo)
export const getUserLikes = async (req, res) => {
  try {
    assertOwner(req.params.userId, req.user);
    res.json(await findUserLikes(req.user));
  } catch (err) {
    handleError(req, res, err, "Error fetching likes");
  }
};

// Devuelve los likes de un vídeo (solo a su propietario)
export const getVideoLikes = async (req, res) => {
  try {
    assertOwner(req.video.user, req.user);
    const likes = await Like.find({ video: req.video._id, ...notDeleted }).populate("user", "userName fullName");
    res.json(likes);
  } catch (err) {
    handleError(req, res, err, "Error fetching likes");
  }
};

// Devuelve el número de likes de un vídeo
export const countVideoLikes = async (req, res) => {
  try {
    const count = await Like.countDocuments({ video: req.video._id, ...notDeleted });
    res.json({ count });
  } catch (err) {
    handleError(req, res, err, "Error counting likes");
  }
};

// Da like a un vídeo
export const createLike = async (req, res) => {
  try {
    const filter = { user: req.user._id, video: req.video._id };
    if (await Like.exists({ ...filter, ...notDeleted })) throw new HttpError(409, "Video already liked");
    const like = await Like.create(filter);
    res.status(201).json(like);
  } catch (err) {
    handleError(req, res, err, "Error creating like");
  }
};

// Quita el like de un vídeo
export const unlikeVideo = async (req, res) => {
  try {
    const like = await Like.findOne({ user: req.user._id, video: req.params.videoId, ...notDeleted });
    if (!like) throw new HttpError(404, "Like not found");
    await markDeleted(like);
    res.sendStatus(204);
  } catch (err) {
    handleError(req, res, err, "Error deleting like");
  }
};

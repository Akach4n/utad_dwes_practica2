import Comment from "./comments.model.js";
import Video from "../videos/videos.model.js";
import User from "../users/users.model.js";
import { HttpError, handleError } from "../../utils/errors.js";
import { findActive, markDeleted, assertOwner, assertCanWatch, visibleVideos, notDeleted } from "../../utils/access.js";

// Comentarios no borrados de los vídeos que puede ver el usuario
const findVisible = async (user, filter = {}) => {
  const videos = await Video.find(visibleVideos(user)).distinct("_id");
  return Comment.find({ video: { $in: videos }, ...filter, ...notDeleted });
};

// Monta el árbol de respuestas; los borrados con respuestas se muestran vacíos
const buildTree = (comments, parent = null) => comments
  .filter((comment) => String(comment.parent) === String(parent))
  .flatMap((comment) => {
    const replies = buildTree(comments, comment._id);
    if (!comment.deletedAt) return [{ ...comment.toJSON(), replies }];
    if (replies.length === 0) return [];
    return [{ _id: comment._id, deleted: true, replies }];
  });

// Devuelve los comentarios de un vídeo con sus respuestas
export const getVideoComments = async (req, res) => {
  try {
    const comments = await Comment.find({ video: req.video._id }).sort({ publishedAt: 1 });
    res.json(buildTree(comments));
  } catch (err) {
    handleError(req, res, err, "Error fetching comments");
  }
};

// Devuelve los comentarios que ha escrito un usuario
export const getUserComments = async (req, res) => {
  try {
    await findActive(User, req.params.userId, "User");
    res.json(await findVisible(req.user, { user: req.params.userId }));
  } catch (err) {
    handleError(req, res, err, "Error fetching comments");
  }
};

// Crea un comentario o una respuesta del usuario autenticado
export const createComment = async (req, res) => {
  try {
    if (req.data.parent) {
      const parent = await findActive(Comment, req.data.parent, "Parent comment");
      if (!parent.video.equals(req.video._id)) throw new HttpError(400, "Parent belongs to another video");
    }
    const comment = await Comment.create({ ...req.data, user: req.user._id });
    res.status(201).json(comment);
  } catch (err) {
    handleError(req, res, err, "Error creating comment");
  }
};

// Actualiza un comentario propio
export const updateComment = async (req, res) => {
  try {
    const current = await findActive(Comment, req.params.id, "Comment");
    assertOwner(current.user, req.user);
    assertCanWatch(await findActive(Video, current.video, "Video"), req.user);
    const comment = await Comment.findByIdAndUpdate(current._id, req.data, { returnDocument: "after", runValidators: true });
    res.json(comment);
  } catch (err) {
    handleError(req, res, err, "Error updating comment");
  }
};

// Borra de forma lógica un comentario propio
export const deleteComment = async (req, res) => {
  try {
    const comment = await findActive(Comment, req.params.id, "Comment");
    assertOwner(comment.user, req.user);
    await markDeleted(comment);
    res.sendStatus(204);
  } catch (err) {
    handleError(req, res, err, "Error deleting comment");
  }
};

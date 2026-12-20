import mongoose from "mongoose";
import { softDelete } from "../../utils/access.js";

const likeSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  video: { type: mongoose.Schema.Types.ObjectId, ref: "Video", required: true },
}, { timestamps: true });

likeSchema.plugin(softDelete);

// Un usuario solo puede tener un like activo por vídeo
likeSchema.index({ user: 1, video: 1 }, { unique: true, partialFilterExpression: { deletedAt: null } });

const Like = mongoose.model("Like", likeSchema);

export default Like;

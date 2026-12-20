import mongoose from "mongoose";
import { softDelete } from "../../utils/access.js";

const commentSchema = new mongoose.Schema({
  text: { type: String, required: true },
  publishedAt: { type: Date, default: Date.now },
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  video: { type: mongoose.Schema.Types.ObjectId, ref: "Video", required: true },
  parent: { type: mongoose.Schema.Types.ObjectId, ref: "Comment", default: null },
}, { timestamps: true });

commentSchema.plugin(softDelete);

const Comment = mongoose.model("Comment", commentSchema);

export default Comment;

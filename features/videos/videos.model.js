import mongoose from "mongoose";
import { softDelete } from "../../utils/access.js";

const videoSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
  thumbnail: { type: String, required: true },
  url: { type: String, required: true },
  publishedAt: { type: Date, default: Date.now },
  // false significa que el vídeo es para mayores de edad
  kidsFriendly: { type: Boolean, default: false },
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
}, { timestamps: true });

videoSchema.plugin(softDelete);

const Video = mongoose.model("Video", videoSchema);

export default Video;

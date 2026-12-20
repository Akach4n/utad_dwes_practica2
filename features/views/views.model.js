import mongoose from "mongoose";
import { softDelete } from "../../utils/access.js";

const viewSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  video: { type: mongoose.Schema.Types.ObjectId, ref: "Video", required: true },
  day: { type: Date, default: Date.now },
}, { timestamps: true });

viewSchema.plugin(softDelete);

const View = mongoose.model("View", viewSchema);

export default View;

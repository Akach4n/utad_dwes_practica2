import mongoose from "mongoose";
import { softDelete } from "../../utils/access.js";

const subscriptionSchema = new mongoose.Schema({
  subscriber: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  channel: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  subscribedAt: { type: Date, default: Date.now },
  reminder: { type: Boolean, default: false },
}, { timestamps: true });

subscriptionSchema.plugin(softDelete);

// Solo una suscripción activa por usuario y canal
subscriptionSchema.index({ subscriber: 1, channel: 1 }, { unique: true, partialFilterExpression: { deletedAt: null } });

const Subscription = mongoose.model("Subscription", subscriptionSchema);

export default Subscription;

import Subscription from "./subscriptions.model.js";
import User from "../users/users.model.js";
import { HttpError, handleError } from "../../utils/errors.js";
import { findActive, markDeleted, assertOwner, isSameUser, notDeleted } from "../../utils/access.js";

const PUBLIC_FIELDS = "userName fullName";

// Devuelve los suscriptores del usuario
export const getSubscribers = async (req, res) => {
  try {
    const subscriptions = await Subscription.find({ channel: req.user._id, ...notDeleted })
      .populate("subscriber", PUBLIC_FIELDS);
    res.json(subscriptions);
  } catch (err) {
    handleError(req, res, err, "Error fetching subscribers");
  }
};

// Devuelve los canales a los que está suscrito el usuario
export const getSubscribed = async (req, res) => {
  try {
    const subscriptions = await Subscription.find({ subscriber: req.user._id, ...notDeleted })
      .populate("channel", PUBLIC_FIELDS);
    res.json(subscriptions);
  } catch (err) {
    handleError(req, res, err, "Error fetching subscriptions");
  }
};

// Devuelve el número de suscriptores de un usuario
export const countSubscribers = async (req, res) => {
  try {
    await findActive(User, req.params.userId, "User");
    const count = await Subscription.countDocuments({ channel: req.params.userId, ...notDeleted });
    res.json({ count });
  } catch (err) {
    handleError(req, res, err, "Error counting subscribers");
  }
};

// Suscribe al usuario autenticado a un canal
export const createSubscription = async (req, res) => {
  try {
    const { channel } = req.data;
    if (isSameUser(channel, req.user)) throw new HttpError(400, "You cannot subscribe to yourself");
    await findActive(User, channel, "Channel");

    const filter = { subscriber: req.user._id, channel };
    if (await Subscription.exists({ ...filter, ...notDeleted })) throw new HttpError(409, "Already subscribed");
    const subscription = await Subscription.create({ ...req.data, ...filter });
    res.status(201).json(subscription);
  } catch (err) {
    handleError(req, res, err, "Error creating subscription");
  }
};

// Actualiza el aviso de una suscripción propia
export const updateSubscription = async (req, res) => {
  try {
    const current = await findActive(Subscription, req.params.id, "Subscription");
    assertOwner(current.subscriber, req.user);
    const subscription = await Subscription.findByIdAndUpdate(current._id, req.data, { returnDocument: "after", runValidators: true });
    res.json(subscription);
  } catch (err) {
    handleError(req, res, err, "Error updating subscription");
  }
};

// Cancela de forma lógica una suscripción propia
export const deleteSubscription = async (req, res) => {
  try {
    const subscription = await findActive(Subscription, req.params.id, "Subscription");
    assertOwner(subscription.subscriber, req.user);
    await markDeleted(subscription);
    res.sendStatus(204);
  } catch (err) {
    handleError(req, res, err, "Error deleting subscription");
  }
};

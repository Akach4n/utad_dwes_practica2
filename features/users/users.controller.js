import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import User from "./users.model.js";
import { deleteUserContent } from "../../utils/cascade.js";
import { HttpError, handleError } from "../../utils/errors.js";
import { findActive, markDeleted, assertOwner, isSameUser, notDeleted } from "../../utils/access.js";

// De los demás usuarios solo se muestran los datos públicos
const serialize = (user, viewer) => {
  if (isSameUser(user._id, viewer)) return user.toJSON();
  const { _id, userName, fullName, description } = user;
  return { _id, userName, fullName, description };
};

// Comprueba las credenciales y devuelve un token JWT
export const login = async (req, res) => {
  try {
    const user = await User.findOne({ email: req.data.email, ...notDeleted });
    if (!user || !(await bcrypt.compare(req.data.password, user.password))) throw new HttpError(401, "Wrong email or password");

    const token = jwt.sign({ sub: user.id }, process.env.JWT_SECRET, {
      algorithm: "HS256",
      expiresIn: process.env.JWT_EXPIRES_IN ?? "1h",
    });
    res.json({ token });
  } catch (err) {
    handleError(req, res, err, "Error logging in");
  }
};

// Devuelve todos los usuarios
export const getUsers = async (req, res) => {
  try {
    const users = await User.find(notDeleted);
    res.json(users.map((user) => serialize(user, req.user)));
  } catch (err) {
    handleError(req, res, err, "Error fetching users");
  }
};

// Devuelve un usuario por su ID
export const getUser = async (req, res) => {
  try {
    const user = await findActive(User, req.params.id, "User");
    res.json(serialize(user, req.user));
  } catch (err) {
    handleError(req, res, err, "Error fetching user");
  }
};

// Crea un usuario con los datos del body
export const createUser = async (req, res) => {
  try {
    const user = await User.create(req.data);
    res.status(201).json(serialize(user, req.user));
  } catch (err) {
    handleError(req, res, err, "Error creating user");
  }
};

// Actualiza el usuario autenticado
export const updateUser = async (req, res) => {
  try {
    const current = await findActive(User, req.params.id, "User");
    assertOwner(current._id, req.user);
    const user = await User.findByIdAndUpdate(current._id, req.data, { returnDocument: "after", runValidators: true });
    res.json(user);
  } catch (err) {
    handleError(req, res, err, "Error updating user");
  }
};

// Borra de forma lógica el usuario autenticado y todo lo relacionado
export const deleteUser = async (req, res) => {
  try {
    const user = await findActive(User, req.params.id, "User");
    assertOwner(user._id, req.user);

    await deleteUserContent(user._id);
    await markDeleted(user);
    res.sendStatus(204);
  } catch (err) {
    handleError(req, res, err, "Error deleting user");
  }
};

import jwt from "jsonwebtoken";
import User from "../features/users/users.model.js";
import { HttpError, handleError } from "../utils/errors.js";
import { notDeleted } from "../utils/access.js";

// Devuelve el usuario del token "Bearer"
const getUserFromToken = async (header) => {
  const [type, token] = header.split(" ");
  if (type !== "Bearer" || !token) throw new HttpError(401, "Invalid token");

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
  } catch {
    throw new HttpError(401, "Invalid or expired token");
  }

  // Un usuario borrado no puede seguir usando su token
  const user = await User.findOne({ _id: payload.sub, ...notDeleted });
  if (!user) throw new HttpError(401, "Invalid token");
  return user;
};

// Obliga a estar autenticado
export const requireAuth = async (req, res, next) => {
  try {
    if (!req.headers.authorization) throw new HttpError(401, "Authentication required");
    req.user = await getUserFromToken(req.headers.authorization);
    next();
  } catch (err) {
    handleError(req, res, err, "Error authenticating user");
  }
};

// Identifica al usuario si envía token, pero no lo exige
export const optionalAuth = async (req, res, next) => {
  try {
    if (req.headers.authorization) req.user = await getUserFromToken(req.headers.authorization);
    next();
  } catch (err) {
    handleError(req, res, err, "Error authenticating user");
  }
};

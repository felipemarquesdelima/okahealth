import jwt from "jsonwebtoken";
import { config } from "./config.js";
export const JWT_SECRET =
  config.jwtSecret || "development-secret-not-for-production";
export function auth(req, res, next) {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token)
    return res.status(401).json({ message: "Faça login para continuar." });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ message: "Sessão inválida ou expirada." });
  }
}
export const allow =
  (...roles) =>
  (req, res, next) =>
    roles.includes(req.user.role)
      ? next()
      : res
          .status(403)
          .json({ message: "Você não tem permissão para esta ação." });

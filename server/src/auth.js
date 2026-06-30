import jwt from "jsonwebtoken";
import { config } from "./config.js";
import { db } from "./db.js";

export const JWT_SECRET =
  config.jwtSecret || "development-secret-not-for-production";

export function permissionsForUser(user) {
  const custom = db
    .prepare("SELECT permission_key FROM user_permissions WHERE user_id=?")
    .all(user.id)
    .map((row) => row.permission_key);

  if (custom.length) return custom;

  return db
    .prepare("SELECT permission_key FROM role_permissions WHERE role=?")
    .all(user.role)
    .map((row) => row.permission_key);
}

export function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    company_id: user.company_id,
    phone: user.phone || "",
    position: user.position || "",
    practice_area: user.practice_area || "",
    permissions: permissionsForUser(user),
  };
}

export function auth(req, res, next) {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token)
    return res.status(401).json({ message: "Faça login para continuar." });

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const user = db
      .prepare("SELECT * FROM users WHERE id=? AND active=1 AND deleted_at IS NULL")
      .get(payload.id);

    if (!user) {
      return res.status(401).json({ message: "Sessão inválida ou expirada." });
    }

    req.user = publicUser(user);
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

export const requirePermission =
  (...permissions) =>
  (req, res, next) => {
    const userPermissions = new Set(req.user.permissions || []);
    if (permissions.some((permission) => userPermissions.has(permission))) {
      return next();
    }
    return res
      .status(403)
      .json({ message: "Você não tem permissão para esta ação." });
  };

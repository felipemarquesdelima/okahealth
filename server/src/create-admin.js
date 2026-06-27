import bcrypt from "bcryptjs";
import { db } from "./db.js";
import "./migrate.js";

const args = Object.fromEntries(
  process.argv.slice(2).map((item) => {
    const [key, ...value] = item.replace(/^--/, "").split("=");
    return [key, value.join("=")];
  }),
);
const name = String(args.name || process.env.ADMIN_NAME || "").trim();
const email = String(args.email || process.env.ADMIN_EMAIL || "")
  .trim()
  .toLowerCase();
const password = String(process.env.ADMIN_PASSWORD || "");

if (name.length < 3 || !email.includes("@") || password.length < 10) {
  throw new Error(
    "Informe --name, --email e ADMIN_PASSWORD com ao menos 10 caracteres.",
  );
}

const existing = db.prepare("SELECT id FROM users WHERE email=?").get(email);
if (existing) throw new Error("Já existe um usuário com este e-mail.");
db.prepare("INSERT OR IGNORE INTO roles(name) VALUES ('admin')").run();
db.prepare(
  "INSERT INTO users(name,email,password,role) VALUES (?,?,?,'admin')",
).run(name, email, bcrypt.hashSync(password, 12));
console.log(`Administrador criado: ${email}`);

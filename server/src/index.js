import express from "express";
import cors from "cors";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import multer from "multer";
import path from "node:path";
import fs from "node:fs";
import { createHash, randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";
import { config } from "./config.js";
import { db } from "./db.js";
import "./migrate.js";
import { auth, allow, JWT_SECRET } from "./auth.js";

const app = express();
const here = path.dirname(fileURLToPath(import.meta.url));
const uploadDir = config.uploadDir;
fs.mkdirSync(uploadDir, { recursive: true });
const upload = multer({
  dest: uploadDir,
  limits: { fileSize: config.maxUploadBytes },
  fileFilter: (req, file, cb) => {
    const allowed = [
      "application/pdf",
      "image/jpeg",
      "image/png",
      "image/webp",
      "video/mp4",
      "video/webm",
    ];
    cb(
      allowed.includes(file.mimetype)
        ? null
        : new Error("Tipo de arquivo não permitido."),
      allowed.includes(file.mimetype),
    );
  },
});
app.use(cors({ origin: config.clientOrigin, credentials: true }));
app.use(express.json({ limit: "1mb" }));
app.use("/uploads", express.static(uploadDir));

const publicUser = (u) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  role: u.role,
  company_id: u.company_id,
});
const slugify = (value) =>
  String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
app.get("/api/health", (_, res) => res.json({ status: "ok" }));
app.post("/api/auth/login", (req, res) => {
  const user = db
    .prepare("SELECT * FROM users WHERE email=?")
    .get(String(req.body.email || "").toLowerCase());
  if (
    !user ||
    !user.active ||
    user.deleted_at ||
    !bcrypt.compareSync(req.body.password || "", user.password)
  )
    return res.status(401).json({ message: "E-mail ou senha incorretos." });
  res.json({
    token: jwt.sign(publicUser(user), JWT_SECRET, { expiresIn: "12h" }),
    user: publicUser(user),
  });
});
app.post("/api/auth/register", (req, res) => {
  const name = String(req.body.name || "").trim(),
    email = String(req.body.email || "")
      .trim()
      .toLowerCase(),
    password = String(req.body.password || "");
  if (name.length < 3 || !email.includes("@") || password.length < 10)
    return res.status(400).json({
      message:
        "Informe nome, e-mail válido e senha com pelo menos 10 caracteres.",
    });
  try {
    const info = db
      .prepare(
        "INSERT INTO users(name,email,password,role) VALUES (?,?,?,'student')",
      )
      .run(name, email, bcrypt.hashSync(password, 12));
    const user = {
      id: Number(info.lastInsertRowid),
      name,
      email,
      role: "student",
    };
    res
      .status(201)
      .json({ token: jwt.sign(user, JWT_SECRET, { expiresIn: "12h" }), user });
  } catch {
    res.status(409).json({ message: "Este e-mail já está cadastrado." });
  }
});
app.get("/api/auth/me", auth, (req, res) => res.json(req.user));
app.post("/api/auth/forgot-password", (req, res) => {
  const email = String(req.body.email || "")
      .trim()
      .toLowerCase(),
    user = db
      .prepare("SELECT id FROM users WHERE email=? AND active=1")
      .get(email);
  let developmentToken = null;
  if (user) {
    const token = randomBytes(32).toString("hex"),
      hash = createHash("sha256").update(token).digest("hex");
    db.prepare(
      "INSERT INTO password_reset_tokens(user_id,token_hash,expires_at) VALUES (?,?,datetime('now','+1 hour'))",
    ).run(user.id, hash);
    if (!config.isProduction) developmentToken = token;
  }
  res.json({
    message:
      "Se o e-mail estiver cadastrado, as instruções de recuperação serão enviadas.",
    ...(developmentToken ? { development_token: developmentToken } : {}),
  });
});
app.post("/api/auth/reset-password", (req, res) => {
  const token = String(req.body.token || ""),
    password = String(req.body.password || "");
  if (token.length < 20 || password.length < 10)
    return res
      .status(400)
      .json({ message: "Token inválido ou senha com menos de 10 caracteres." });
  const hash = createHash("sha256").update(token).digest("hex"),
    record = db
      .prepare(
        "SELECT * FROM password_reset_tokens WHERE token_hash=? AND used_at IS NULL AND expires_at>CURRENT_TIMESTAMP",
      )
      .get(hash);
  if (!record)
    return res.status(400).json({ message: "Token inválido ou expirado." });
  const update = db.transaction(() => {
    db.prepare(
      "UPDATE users SET password=?,updated_at=CURRENT_TIMESTAMP WHERE id=?",
    ).run(bcrypt.hashSync(password, 12), record.user_id);
    db.prepare(
      "UPDATE password_reset_tokens SET used_at=CURRENT_TIMESTAMP WHERE id=?",
    ).run(record.id);
  });
  update();
  res.json({ message: "Senha atualizada com sucesso." });
});

const courseSelect = `SELECT c.*,cc.name category,u.name instructor,(SELECT COUNT(*) FROM lessons l JOIN modules m ON m.id=l.module_id WHERE m.course_id=c.id) lesson_count FROM courses c JOIN course_categories cc ON cc.id=c.category_id JOIN users u ON u.id=c.instructor_id`;
app.get("/api/categories", (_, res) =>
  res.json(db.prepare("SELECT * FROM course_categories ORDER BY name").all()),
);
app.get("/api/courses", (req, res) => {
  let sql =
      courseSelect +
      " WHERE c.status IN ('approved','published') AND c.active=1 AND c.deleted_at IS NULL",
    args = [];
  if (req.query.category) {
    sql += " AND cc.slug=?";
    args.push(req.query.category);
  }
  if (req.query.q) {
    sql += " AND (c.title LIKE ? OR c.description LIKE ?)";
    args.push(`%${req.query.q}%`, `%${req.query.q}%`);
  }
  res.json(db.prepare(sql + " ORDER BY c.featured DESC,c.id").all(...args));
});
app.get("/api/courses/:id", (req, res) => {
  const course = db
    .prepare(
      courseSelect +
        " WHERE c.id=? AND c.status IN ('approved','published') AND c.active=1 AND c.deleted_at IS NULL",
    )
    .get(req.params.id);
  if (!course)
    return res.status(404).json({ message: "Curso não encontrado." });
  course.modules = db
    .prepare("SELECT * FROM modules WHERE course_id=? ORDER BY position")
    .all(course.id)
    .map((m) => ({
      ...m,
      lessons: db
        .prepare("SELECT * FROM lessons WHERE module_id=? ORDER BY position")
        .all(m.id),
    }));
  course.materials = db
    .prepare("SELECT * FROM materials WHERE course_id=?")
    .all(course.id);
  res.json(course);
});
app.post("/api/courses/:id/enroll", auth, allow("student"), (req, res) => {
  const course = db
    .prepare("SELECT * FROM courses WHERE id=?")
    .get(req.params.id);
  if (!course)
    return res.status(404).json({ message: "Curso não encontrado." });
  if (!["approved", "published"].includes(course.status) || !course.active)
    return res
      .status(409)
      .json({ message: "Este curso não está disponível para matrícula." });
  if (course.price > 0 && !config.paymentProvider)
    return res.status(503).json({
      message:
        "Pagamento ainda não configurado. Configure um gateway de pagamento para liberar vendas reais.",
    });
  if (course.price > 0) {
    const orderId = Number(
      db
        .prepare(
          "INSERT INTO orders(user_id,total,status,provider) VALUES (?,?,'pending',?)",
        )
        .run(req.user.id, course.price, config.paymentProvider).lastInsertRowid,
    );
    db.prepare(
      "INSERT INTO order_items(order_id,course_id,price) VALUES (?,?,?)",
    ).run(orderId, course.id, course.price);
    return res.status(202).json({
      message:
        "Pedido criado. Continue no gateway de pagamento para liberar o acesso.",
      order_id: orderId,
      provider: config.paymentProvider,
    });
  }
  db.prepare(
    "INSERT OR IGNORE INTO enrollments(user_id,course_id) VALUES (?,?)",
  ).run(req.user.id, course.id);
  db.prepare(
    "INSERT OR IGNORE INTO course_access(user_id,course_id,source) VALUES (?,?,'free')",
  ).run(req.user.id, course.id);
  res.status(201).json({ message: "Matrícula realizada com sucesso." });
});
app.get("/api/payments/config", (_, res) =>
  res.json({
    enabled: Boolean(config.paymentProvider),
    provider: config.paymentProvider || null,
  }),
);
app.get("/api/me/courses", auth, allow("student"), (req, res) =>
  res.json(
    db
      .prepare(
        `${courseSelect} JOIN enrollments e ON e.course_id=c.id WHERE e.user_id=? ORDER BY e.enrolled_at DESC`,
      )
      .all(req.user.id)
      .map((c) => {
        const enrollment = db
          .prepare(
            "SELECT progress,status enrollment_status FROM enrollments WHERE user_id=? AND course_id=?",
          )
          .get(req.user.id, c.id);
        const nextLesson = db
          .prepare(
            "SELECT l.id,l.title FROM lessons l JOIN modules m ON m.id=l.module_id LEFT JOIN lesson_progress lp ON lp.lesson_id=l.id AND lp.user_id=? WHERE m.course_id=? AND lp.id IS NULL ORDER BY m.position,l.position LIMIT 1",
          )
          .get(req.user.id, c.id);
        return {
          ...c,
          ...enrollment,
          next_lesson: nextLesson || null,
          certificate:
            db
              .prepare(
                "SELECT * FROM certificates WHERE user_id=? AND course_id=?",
              )
              .get(req.user.id, c.id) || null,
        };
      }),
  ),
);
app.post("/api/lessons/:id/complete", auth, allow("student"), (req, res) => {
  const lesson = db
    .prepare(
      "SELECT l.*,m.course_id FROM lessons l JOIN modules m ON m.id=l.module_id WHERE l.id=?",
    )
    .get(req.params.id);
  if (!lesson) return res.status(404).json({ message: "Aula não encontrada." });
  if (
    !db
      .prepare("SELECT 1 FROM enrollments WHERE user_id=? AND course_id=?")
      .get(req.user.id, lesson.course_id)
  )
    return res.status(403).json({ message: "Você não está matriculado." });
  db.prepare(
    "INSERT OR IGNORE INTO lesson_progress(user_id,lesson_id) VALUES (?,?)",
  ).run(req.user.id, lesson.id);
  const stats = db
    .prepare(
      "SELECT COUNT(*) total, SUM(CASE WHEN lp.id IS NOT NULL THEN 1 ELSE 0 END) complete FROM lessons l JOIN modules m ON m.id=l.module_id LEFT JOIN lesson_progress lp ON lp.lesson_id=l.id AND lp.user_id=? WHERE m.course_id=?",
    )
    .get(req.user.id, lesson.course_id);
  const progress = Math.round((stats.complete / stats.total) * 100);
  db.prepare(
    "UPDATE enrollments SET progress=?,status=? WHERE user_id=? AND course_id=?",
  ).run(
    progress,
    progress === 100 ? "completed" : "active",
    req.user.id,
    lesson.course_id,
  );
  res.json({ message: "Aula concluída.", progress });
});
app.post("/api/lessons/:id/questions", auth, allow("student"), (req, res) => {
  const question = String(req.body.question || "").trim();
  if (question.length < 5 || question.length > 2000)
    return res
      .status(400)
      .json({ message: "A pergunta deve possuir entre 5 e 2000 caracteres." });
  const lesson = db
    .prepare(
      "SELECT l.id,m.course_id FROM lessons l JOIN modules m ON m.id=l.module_id WHERE l.id=?",
    )
    .get(req.params.id);
  if (
    !lesson ||
    !db
      .prepare("SELECT id FROM enrollments WHERE user_id=? AND course_id=?")
      .get(req.user.id, lesson.course_id)
  )
    return res.status(403).json({ message: "Acesso ao curso não encontrado." });
  const id = Number(
    db
      .prepare(
        "INSERT INTO lesson_questions(lesson_id,user_id,question) VALUES (?,?,?)",
      )
      .run(lesson.id, req.user.id, question).lastInsertRowid,
  );
  res.status(201).json({ id, message: "Pergunta enviada ao instrutor." });
});
app.get("/api/courses/:id/progress", auth, allow("student"), (req, res) => {
  if (
    !db
      .prepare("SELECT 1 FROM enrollments WHERE user_id=? AND course_id=?")
      .get(req.user.id, req.params.id)
  )
    return res
      .status(403)
      .json({ message: "Você não está matriculado neste curso." });
  res.json({
    completed: db
      .prepare(
        "SELECT lesson_id FROM lesson_progress lp JOIN lessons l ON l.id=lp.lesson_id JOIN modules m ON m.id=l.module_id WHERE lp.user_id=? AND m.course_id=?",
      )
      .all(req.user.id, req.params.id)
      .map((x) => x.lesson_id),
  });
});

app.get("/api/courses/:id/quiz", auth, allow("student"), (req, res) => {
  if (
    !db
      .prepare("SELECT 1 FROM enrollments WHERE user_id=? AND course_id=?")
      .get(req.user.id, req.params.id)
  )
    return res
      .status(403)
      .json({ message: "Você não está matriculado neste curso." });
  const quiz = db
    .prepare("SELECT * FROM quizzes WHERE course_id=?")
    .get(req.params.id);
  if (!quiz)
    return res.status(404).json({ message: "Avaliação não encontrada." });
  quiz.questions = db
    .prepare("SELECT id,question,options FROM quiz_questions WHERE quiz_id=?")
    .all(quiz.id)
    .map((q) => ({ ...q, options: JSON.parse(q.options) }));
  res.json(quiz);
});
app.post("/api/quizzes/:id/submit", auth, allow("student"), (req, res) => {
  const quiz = db
    .prepare("SELECT * FROM quizzes WHERE id=?")
    .get(req.params.id);
  if (!quiz)
    return res.status(404).json({ message: "Avaliação não encontrada." });
  if (
    !db
      .prepare("SELECT 1 FROM enrollments WHERE user_id=? AND course_id=?")
      .get(req.user.id, quiz.course_id)
  )
    return res
      .status(403)
      .json({ message: "Você não está matriculado neste curso." });
  const qs = db
    .prepare("SELECT * FROM quiz_questions WHERE quiz_id=?")
    .all(quiz.id);
  const answers = req.body.answers || {};
  const score = Math.round(
    (qs.filter((q) => Number(answers[q.id]) === q.correct).length / qs.length) *
      100,
  );
  const passed = score >= quiz.passing_grade;
  db.prepare(
    "INSERT INTO quiz_attempts(quiz_id,user_id,grade,passed,answers) VALUES (?,?,?,?,?)",
  ).run(quiz.id, req.user.id, score, passed ? 1 : 0, JSON.stringify(answers));
  const enr = db
    .prepare("SELECT progress FROM enrollments WHERE user_id=? AND course_id=?")
    .get(req.user.id, quiz.course_id);
  let certificate = null;
  if (passed && enr?.progress === 100) {
    const existing = db
      .prepare("SELECT * FROM certificates WHERE user_id=? AND course_id=?")
      .get(req.user.id, quiz.course_id);
    if (existing) certificate = existing;
    else {
      const code = `OA-${Date.now().toString(36).toUpperCase()}-${req.user.id}`;
      const id = Number(
        db
          .prepare(
            "INSERT INTO certificates(user_id,course_id,code,grade) VALUES (?,?,?,?)",
          )
          .run(req.user.id, quiz.course_id, code, score).lastInsertRowid,
      );
      certificate = db.prepare("SELECT * FROM certificates WHERE id=?").get(id);
    }
  }
  res.json({
    score,
    passed,
    certificate,
    message: passed
      ? certificate
        ? "Aprovado! Seu certificado foi emitido."
        : "Aprovado! Conclua todas as aulas para emitir o certificado."
      : "Nota insuficiente. Revise o conteúdo e tente novamente.",
  });
});
app.get("/api/certificates", auth, allow("student"), (req, res) =>
  res.json(
    db
      .prepare(
        "SELECT ce.*,COALESCE(c.title,l.title) course,COALESCE(c.duration,l.duration/60.0) duration,u.name student,u.email,COALESCE(i.name,li.name) instructor,COALESCE(cc.name,lc.name) category,CASE WHEN ce.training_id IS NOT NULL THEN 'live' ELSE 'course' END type FROM certificates ce LEFT JOIN courses c ON c.id=ce.course_id LEFT JOIN live_trainings l ON l.id=ce.training_id LEFT JOIN users u ON u.id=ce.user_id LEFT JOIN users i ON i.id=c.instructor_id LEFT JOIN users li ON li.id=l.instructor_id LEFT JOIN course_categories cc ON cc.id=c.category_id LEFT JOIN course_categories lc ON lc.id=l.category_id WHERE ce.user_id=? ORDER BY ce.issued_at DESC",
      )
      .all(req.user.id),
  ),
);
app.get("/api/certificates/validate/:code", (req, res) => {
  const cert = db
    .prepare(
      "SELECT ce.*,COALESCE(c.title,l.title) course,u.name student,CASE WHEN ce.training_id IS NOT NULL THEN 'live' ELSE 'course' END type FROM certificates ce LEFT JOIN courses c ON c.id=ce.course_id LEFT JOIN live_trainings l ON l.id=ce.training_id JOIN users u ON u.id=ce.user_id WHERE ce.code=?",
    )
    .get(req.params.code);
  cert
    ? res.json(cert)
    : res.status(404).json({ message: "Certificado não encontrado." });
});

app.get("/api/live", (_, res) =>
  res.json(
    db
      .prepare(
        "SELECT l.*,u.name instructor,c.name category,(SELECT COUNT(*) FROM live_attendance a WHERE a.training_id=l.id) participants FROM live_trainings l JOIN users u ON u.id=l.instructor_id JOIN course_categories c ON c.id=l.category_id ORDER BY l.starts_at",
      )
      .all(),
  ),
);
app.get("/api/live/:id", (req, res) => {
  const live = db
    .prepare(
      "SELECT l.*,u.name instructor,c.name category FROM live_trainings l JOIN users u ON u.id=l.instructor_id JOIN course_categories c ON c.id=l.category_id WHERE l.id=?",
    )
    .get(req.params.id);
  live
    ? res.json({
        ...live,
        materials: db
          .prepare("SELECT * FROM materials WHERE live_training_id=?")
          .all(live.id),
      })
    : res.status(404).json({ message: "Treinamento não encontrado." });
});
app.get("/api/materials/:id/download", auth, (req, res) => {
  const material = db
    .prepare("SELECT * FROM materials WHERE id=?")
    .get(req.params.id);
  if (!material)
    return res.status(404).json({ message: "Material não encontrado." });
  const storedName = path.basename(
    material.file_url.replace(/^\/uploads\//, ""),
  );
  const filePath = path.join(uploadDir, storedName);
  if (!fs.existsSync(filePath))
    return res
      .status(404)
      .json({ message: "Arquivo não encontrado no armazenamento." });
  res.download(filePath, material.title);
});
app.post(
  "/api/live/:id/join",
  auth,
  allow("student", "instructor", "admin"),
  (req, res) => {
    const live = db
      .prepare("SELECT * FROM live_trainings WHERE id=?")
      .get(req.params.id);
    if (!live)
      return res.status(404).json({ message: "Treinamento não encontrado." });
    if (live.status === "ended")
      return res
        .status(409)
        .json({ message: "Este treinamento já foi encerrado." });
    db.prepare(
      "INSERT INTO live_attendance(training_id,user_id,entered_at,left_at) VALUES (?,?,datetime('now'),NULL) ON CONFLICT(training_id,user_id) DO UPDATE SET entered_at=datetime('now'),left_at=NULL",
    ).run(req.params.id, req.user.id);
    res.json({ message: "Presença iniciada." });
  },
);
app.post(
  "/api/live/:id/leave",
  auth,
  allow("student", "instructor", "admin"),
  (req, res) => {
    const live = db
      .prepare("SELECT duration FROM live_trainings WHERE id=?")
      .get(req.params.id);
    if (!live)
      return res.status(404).json({ message: "Treinamento não encontrado." });
    const att = db
      .prepare(
        "SELECT *,MAX(1,ROUND((julianday(CURRENT_TIMESTAMP)-julianday(entered_at))*1440)) elapsed FROM live_attendance WHERE training_id=? AND user_id=? AND entered_at IS NOT NULL AND left_at IS NULL",
      )
      .get(req.params.id, req.user.id);
    if (!att)
      return res
        .status(400)
        .json({ message: "Não há uma presença ativa para encerrar." });
    const mins = Math.min(live.duration, att.minutes + att.elapsed),
      pct = Math.round((mins / live.duration) * 100),
      qualified = pct >= 75;
    db.prepare(
      "UPDATE live_attendance SET left_at=datetime('now'),minutes=?,percentage=?,qualified=? WHERE id=?",
    ).run(mins, pct, qualified ? 1 : 0, att.id);
    let certificate = null;
    if (qualified && req.user.role === "student") {
      certificate = db
        .prepare("SELECT * FROM certificates WHERE user_id=? AND training_id=?")
        .get(req.user.id, req.params.id);
      if (!certificate) {
        const code = `OA-LIVE-${Date.now().toString(36).toUpperCase()}-${req.user.id}`;
        const certId = Number(
          db
            .prepare(
              "INSERT INTO certificates(user_id,training_id,code,grade) VALUES (?,?,?,?)",
            )
            .run(req.user.id, req.params.id, code, pct).lastInsertRowid,
        );
        certificate = db
          .prepare("SELECT * FROM certificates WHERE id=?")
          .get(certId);
      }
    }
    res.json({ minutes: mins, percentage: pct, qualified, certificate });
  },
);

app.get("/api/dashboard", auth, (req, res) => {
  const role = req.user.role;
  let data = { role };
  if (role === "student")
    data = {
      ...data,
      courses: db
        .prepare("SELECT COUNT(*) n FROM enrollments WHERE user_id=?")
        .get(req.user.id).n,
      certificates: db
        .prepare("SELECT COUNT(*) n FROM certificates WHERE user_id=?")
        .get(req.user.id).n,
      average: db
        .prepare(
          "SELECT COALESCE(ROUND(AVG(progress)),0) n FROM enrollments WHERE user_id=?",
        )
        .get(req.user.id).n,
      nextLives: db
        .prepare("SELECT COUNT(*) n FROM live_trainings WHERE status!='ended'")
        .get().n,
      nextTraining: db
        .prepare(
          "SELECT id,title,starts_at,status FROM live_trainings WHERE status!='ended' ORDER BY CASE status WHEN 'live' THEN 0 ELSE 1 END,starts_at LIMIT 1",
        )
        .get(),
      currentCourses: db
        .prepare(
          "SELECT c.id,c.title,e.progress,cc.name category FROM enrollments e JOIN courses c ON c.id=e.course_id JOIN course_categories cc ON cc.id=c.category_id WHERE e.user_id=? ORDER BY CASE WHEN e.progress<100 THEN 0 ELSE 1 END,e.enrolled_at DESC LIMIT 3",
        )
        .all(req.user.id),
    };
  if (role === "instructor")
    data = {
      ...data,
      courses: db
        .prepare("SELECT COUNT(*) n FROM courses WHERE instructor_id=?")
        .get(req.user.id).n,
      students: db
        .prepare(
          "SELECT COUNT(DISTINCT e.user_id) n FROM enrollments e JOIN courses c ON c.id=e.course_id WHERE c.instructor_id=?",
        )
        .get(req.user.id).n,
      lives: db
        .prepare(
          "SELECT COUNT(*) n FROM live_trainings WHERE instructor_id=? AND status!='ended'",
        )
        .get(req.user.id).n,
      certificates: db
        .prepare(
          "SELECT COUNT(*) n FROM certificates ce JOIN courses c ON c.id=ce.course_id WHERE c.instructor_id=?",
        )
        .get(req.user.id).n,
      courseList: db
        .prepare(
          "SELECT c.id,c.title,c.status,COUNT(e.id) students,COALESCE(ROUND(AVG(e.progress)),0) progress FROM courses c LEFT JOIN enrollments e ON e.course_id=c.id WHERE c.instructor_id=? GROUP BY c.id ORDER BY c.created_at DESC LIMIT 4",
        )
        .all(req.user.id),
      trainingList: db
        .prepare(
          "SELECT id,title,starts_at,status FROM live_trainings WHERE instructor_id=? ORDER BY CASE status WHEN 'live' THEN 0 WHEN 'scheduled' THEN 1 ELSE 2 END,starts_at LIMIT 3",
        )
        .all(req.user.id),
    };
  if (role === "company") {
    const cid = req.user.company_id;
    data = {
      ...data,
      collaborators: db
        .prepare(
          "SELECT COUNT(*) n FROM users WHERE company_id=? AND role='student'",
        )
        .get(cid).n,
      assignments: db
        .prepare(
          "SELECT COUNT(*) n FROM enrollments e JOIN users u ON u.id=e.user_id WHERE u.company_id=?",
        )
        .get(cid).n,
      certificates: db
        .prepare(
          "SELECT COUNT(*) n FROM certificates c JOIN users u ON u.id=c.user_id WHERE u.company_id=?",
        )
        .get(cid).n,
      average: db
        .prepare(
          "SELECT COALESCE(ROUND(AVG(progress)),0) n FROM enrollments e JOIN users u ON u.id=e.user_id WHERE u.company_id=?",
        )
        .get(cid).n,
      pending: db
        .prepare(
          "SELECT COUNT(*) n FROM enrollments e JOIN users u ON u.id=e.user_id WHERE u.company_id=? AND e.progress<100",
        )
        .get(cid).n,
      team: db
        .prepare(
          "SELECT u.id,u.name,COUNT(DISTINCT e.id) courses,COALESCE(ROUND(AVG(e.progress)),0) progress,COUNT(DISTINCT ce.id) certificates FROM users u LEFT JOIN enrollments e ON e.user_id=u.id LEFT JOIN certificates ce ON ce.user_id=u.id WHERE u.company_id=? AND u.role='student' GROUP BY u.id ORDER BY progress ASC LIMIT 4",
        )
        .all(cid),
    };
  }
  if (role === "admin")
    data = {
      ...data,
      users: db.prepare("SELECT COUNT(*) n FROM users").get().n,
      courses: db.prepare("SELECT COUNT(*) n FROM courses").get().n,
      lives: db.prepare("SELECT COUNT(*) n FROM live_trainings").get().n,
      sales: db
        .prepare(
          "SELECT COALESCE(SUM(total),0) n FROM orders WHERE status='paid'",
        )
        .get().n,
      certificates: db.prepare("SELECT COUNT(*) n FROM certificates").get().n,
      pendingCourses: db
        .prepare("SELECT COUNT(*) n FROM courses WHERE status='pending'")
        .get().n,
      recentCourses: db
        .prepare(
          "SELECT c.id,c.title,c.status,cc.name category FROM courses c JOIN course_categories cc ON cc.id=c.category_id ORDER BY c.created_at DESC LIMIT 4",
        )
        .all(),
      recentUsers: db
        .prepare(
          "SELECT id,name,email,role FROM users ORDER BY created_at DESC,id DESC LIMIT 4",
        )
        .all(),
    };
  res.json(data);
});
app.get(
  "/api/reports/overview",
  auth,
  allow("instructor", "company", "admin"),
  (req, res) => {
    let enrollmentWhere = "",
      attendanceWhere = "",
      args = [];
    if (req.user.role === "instructor") {
      enrollmentWhere =
        " JOIN courses scope_c ON scope_c.id=e.course_id WHERE scope_c.instructor_id=?";
      attendanceWhere =
        " JOIN live_trainings scope_l ON scope_l.id=a.training_id WHERE scope_l.instructor_id=?";
      args = [req.user.id];
    }
    if (req.user.role === "company") {
      enrollmentWhere =
        " JOIN users scope_u ON scope_u.id=e.user_id WHERE scope_u.company_id=?";
      attendanceWhere =
        " JOIN users scope_u ON scope_u.id=a.user_id WHERE scope_u.company_id=?";
      args = [req.user.company_id];
    }
    const eBase = ` FROM enrollments e${enrollmentWhere}`,
      aBase = ` FROM live_attendance a${attendanceWhere}`;
    const val = (sql, arg = args) => db.prepare(sql).get(...arg).n;
    let latestFilter = "",
      latestArgs = [];
    if (req.user.role === "instructor") {
      latestFilter = "WHERE l.instructor_id=?";
      latestArgs = [req.user.id];
    }
    if (req.user.role === "company") {
      latestFilter =
        "WHERE EXISTS(SELECT 1 FROM live_attendance ca JOIN users cu ON cu.id=ca.user_id WHERE ca.training_id=l.id AND cu.company_id=?)";
      latestArgs = [req.user.company_id];
    }
    const latest = db
      .prepare(
        `SELECT l.title,u.name instructor,l.status,l.recording_status,COUNT(a.id) registered,SUM(CASE WHEN a.entered_at IS NOT NULL THEN 1 ELSE 0 END) present FROM live_trainings l JOIN users u ON u.id=l.instructor_id LEFT JOIN live_attendance a ON a.training_id=l.id ${latestFilter} GROUP BY l.id ORDER BY CASE WHEN l.status='ended' THEN 0 ELSE 1 END,l.starts_at DESC LIMIT 1`,
      )
      .get(...latestArgs);
    let averageGrade = 0;
    if (req.user.role === "admin")
      averageGrade = val(
        "SELECT COALESCE(ROUND(AVG(grade)),0) n FROM quiz_attempts",
      );
    if (req.user.role === "instructor")
      averageGrade = val(
        "SELECT COALESCE(ROUND(AVG(qa.grade)),0) n FROM quiz_attempts qa JOIN quizzes q ON q.id=qa.quiz_id JOIN courses c ON c.id=q.course_id WHERE c.instructor_id=?",
        [req.user.id],
      );
    if (req.user.role === "company")
      averageGrade = val(
        "SELECT COALESCE(ROUND(AVG(qa.grade)),0) n FROM quiz_attempts qa JOIN users u ON u.id=qa.user_id WHERE u.company_id=?",
        [req.user.company_id],
      );
    let categoryReport = [];
    if (req.user.role === "admin")
      categoryReport = db
        .prepare(
          "SELECT cc.name,COUNT(c.id) courses FROM course_categories cc LEFT JOIN courses c ON c.category_id=cc.id AND c.deleted_at IS NULL GROUP BY cc.id ORDER BY cc.name",
        )
        .all();
    if (req.user.role === "instructor")
      categoryReport = db
        .prepare(
          "SELECT cc.name,COUNT(c.id) courses FROM course_categories cc LEFT JOIN courses c ON c.category_id=cc.id AND c.instructor_id=? AND c.deleted_at IS NULL GROUP BY cc.id ORDER BY cc.name",
        )
        .all(req.user.id);
    if (req.user.role === "company")
      categoryReport = db
        .prepare(
          "SELECT cc.name,COUNT(u.id) courses FROM course_categories cc LEFT JOIN courses c ON c.category_id=cc.id LEFT JOIN enrollments e ON e.course_id=c.id LEFT JOIN users u ON u.id=e.user_id AND u.company_id=? GROUP BY cc.id ORDER BY cc.name",
        )
        .all(req.user.company_id);
    res.json({
      course: {
        enrolled: val(`SELECT COUNT(*) n${eBase}`),
        inProgress: val(
          `SELECT COUNT(*) n${eBase}${enrollmentWhere ? " AND" : " WHERE"} e.progress<100`,
        ),
        completed: val(
          `SELECT COUNT(*) n${eBase}${enrollmentWhere ? " AND" : " WHERE"} e.progress=100`,
        ),
        averageGrade,
        certificates:
          req.user.role === "admin"
            ? val(
                "SELECT COUNT(*) n FROM certificates WHERE course_id IS NOT NULL",
              )
            : val(
                `SELECT COUNT(*) n FROM certificates ce JOIN enrollments e ON e.user_id=ce.user_id AND e.course_id=ce.course_id${enrollmentWhere}`,
              ),
      },
      live: {
        registered: val(`SELECT COUNT(*) n${aBase}`),
        present: val(
          `SELECT COUNT(*) n${aBase}${attendanceWhere ? " AND" : " WHERE"} a.entered_at IS NOT NULL`,
        ),
        averageMinutes: val(
          `SELECT COALESCE(ROUND(AVG(a.minutes)),0) n${aBase}`,
        ),
        certified: val(
          `SELECT COUNT(*) n${aBase}${attendanceWhere ? " AND" : " WHERE"} a.qualified=1`,
        ),
        recording: latest?.recording_status || "Indisponível",
      },
      latest: latest || null,
      categories: categoryReport,
    });
  },
);
app.get("/api/company/team", auth, allow("company"), (req, res) =>
  res.json(
    db
      .prepare(
        "SELECT u.id,u.name,u.email,COUNT(DISTINCT e.id) courses,COALESCE(ROUND(AVG(e.progress)),0) progress,COUNT(DISTINCT ce.id) certificates FROM users u LEFT JOIN enrollments e ON e.user_id=u.id LEFT JOIN certificates ce ON ce.user_id=u.id WHERE u.company_id=? AND u.role='student' GROUP BY u.id ORDER BY u.name",
      )
      .all(req.user.company_id),
  ),
);
app.post("/api/company/team", auth, allow("company"), (req, res) => {
  const name = String(req.body.name || "").trim(),
    email = String(req.body.email || "")
      .trim()
      .toLowerCase();
  if (name.length < 3 || !email.includes("@"))
    return res.status(400).json({ message: "Informe nome e e-mail válidos." });
  try {
    const temporaryPassword = randomBytes(9).toString("base64url");
    const info = db
      .prepare(
        "INSERT INTO users(name,email,password,role,company_id) VALUES (?,?,?,'student',?)",
      )
      .run(
        name,
        email,
        bcrypt.hashSync(temporaryPassword, 12),
        req.user.company_id,
      );
    db.prepare(
      "INSERT INTO company_users(company_id,user_id) VALUES (?,?)",
    ).run(req.user.company_id, info.lastInsertRowid);
    res.status(201).json({
      message:
        "Colaborador cadastrado. Envie a senha temporária por um canal seguro.",
      temporary_password: temporaryPassword,
    });
  } catch {
    res.status(409).json({ message: "Este e-mail já está cadastrado." });
  }
});
app.post(
  "/api/company/team/:userId/assign",
  auth,
  allow("company"),
  (req, res) => {
    const member = db
      .prepare(
        "SELECT id FROM users WHERE id=? AND company_id=? AND role='student' AND active=1",
      )
      .get(req.params.userId, req.user.company_id);
    const course = db
      .prepare(
        "SELECT id FROM courses WHERE id=? AND status IN ('approved','published') AND active=1",
      )
      .get(req.body.course_id);
    if (!member || !course)
      return res
        .status(404)
        .json({ message: "Colaborador ou curso não encontrado." });
    db.prepare(
      "INSERT OR IGNORE INTO enrollments(user_id,course_id) VALUES (?,?)",
    ).run(member.id, course.id);
    db.prepare(
      "INSERT OR IGNORE INTO course_access(user_id,course_id,source,reference_id) VALUES (?,?,'company',?)",
    ).run(member.id, course.id, req.user.company_id);
    res.status(201).json({ message: "Curso atribuído ao colaborador." });
  },
);

app.get("/api/live/:id/messages", auth, (req, res) =>
  res.json(
    db
      .prepare(
        "SELECT m.id,m.type,m.message,m.created_at,u.id user_id,u.name FROM live_messages m JOIN users u ON u.id=m.user_id WHERE m.training_id=? ORDER BY m.created_at LIMIT 200",
      )
      .all(req.params.id),
  ),
);
app.post("/api/live/:id/messages", auth, (req, res) => {
  const message = String(req.body.message || "").trim(),
    type = req.body.type === "question" ? "question" : "chat";
  if (!message || message.length > 1000)
    return res
      .status(400)
      .json({ message: "A mensagem deve possuir entre 1 e 1000 caracteres." });
  if (
    !db.prepare("SELECT id FROM live_trainings WHERE id=?").get(req.params.id)
  )
    return res.status(404).json({ message: "Treinamento não encontrado." });
  const id = Number(
    db
      .prepare(
        "INSERT INTO live_messages(training_id,user_id,type,message) VALUES (?,?,?,?)",
      )
      .run(req.params.id, req.user.id, type, message).lastInsertRowid,
  );
  res
    .status(201)
    .json(
      db
        .prepare(
          "SELECT m.id,m.type,m.message,m.created_at,u.id user_id,u.name FROM live_messages m JOIN users u ON u.id=m.user_id WHERE m.id=?",
        )
        .get(id),
    );
});
app.get("/api/live/:id/participants", auth, (req, res) =>
  res.json(
    db
      .prepare(
        "SELECT u.id,u.name,u.role,a.entered_at,a.left_at,a.minutes,CASE WHEN a.entered_at IS NOT NULL AND a.left_at IS NULL THEN 1 ELSE 0 END online FROM live_attendance a JOIN users u ON u.id=a.user_id WHERE a.training_id=? ORDER BY online DESC,u.name",
      )
      .all(req.params.id),
  ),
);

app.get("/api/admin/bootstrap", auth, allow("admin"), (req, res) =>
  res.json({
    categories: db
      .prepare("SELECT * FROM course_categories WHERE active=1 ORDER BY name")
      .all(),
    instructors: db
      .prepare(
        "SELECT id,name,email FROM users WHERE role='instructor' AND active=1 ORDER BY name",
      )
      .all(),
    companies: db
      .prepare(
        "SELECT * FROM companies WHERE active=1 AND deleted_at IS NULL ORDER BY name",
      )
      .all(),
    courses: db
      .prepare(
        "SELECT c.id,c.title,c.description,c.status,c.duration,c.price,c.audience,c.category_id,c.instructor_id,c.certificate_enabled,cc.name category,u.name instructor FROM courses c JOIN course_categories cc ON cc.id=c.category_id JOIN users u ON u.id=c.instructor_id WHERE c.deleted_at IS NULL ORDER BY c.created_at DESC",
      )
      .all(),
    modules: db
      .prepare(
        "SELECT m.id,m.title,m.course_id,c.title course FROM modules m JOIN courses c ON c.id=m.course_id WHERE c.deleted_at IS NULL ORDER BY c.title,m.position",
      )
      .all(),
    quizzes: db
      .prepare(
        "SELECT q.id,q.title,q.course_id,c.title course FROM quizzes q JOIN courses c ON c.id=q.course_id ORDER BY c.title",
      )
      .all(),
    trainings: db
      .prepare(
        "SELECT l.id,l.title,l.starts_at,l.status,u.name instructor FROM live_trainings l JOIN users u ON u.id=l.instructor_id ORDER BY l.starts_at DESC",
      )
      .all(),
    users: db
      .prepare(
        "SELECT id,name,email,role,active FROM users WHERE deleted_at IS NULL ORDER BY created_at DESC",
      )
      .all(),
    payments: db
      .prepare(
        "SELECT p.id,p.payment_status,p.amount,p.provider,p.created_at,u.name customer FROM payments p JOIN orders o ON o.id=p.order_id JOIN users u ON u.id=o.user_id ORDER BY p.created_at DESC LIMIT 50",
      )
      .all(),
  }),
);
app.post("/api/admin/categories", auth, allow("admin"), (req, res) => {
  const name = String(req.body.name || "").trim(),
    slug = slugify(req.body.slug || name);
  if (name.length < 2 || !slug)
    return res.status(400).json({ message: "Informe uma categoria válida." });
  try {
    const id = Number(
      db
        .prepare("INSERT INTO course_categories(name,slug) VALUES (?,?)")
        .run(name, slug).lastInsertRowid,
    );
    res.status(201).json({ id, name, slug, message: "Categoria criada." });
  } catch {
    res
      .status(409)
      .json({ message: "Categoria ou identificador já cadastrado." });
  }
});
app.post("/api/admin/companies", auth, allow("admin"), (req, res) => {
  const name = String(req.body.name || "").trim(),
    cnpj = String(req.body.cnpj || "").trim() || null;
  if (name.length < 3)
    return res
      .status(400)
      .json({ message: "Informe o nome da empresa ou hospital." });
  try {
    const id = Number(
      db
        .prepare("INSERT INTO companies(name,cnpj) VALUES (?,?)")
        .run(name, cnpj).lastInsertRowid,
    );
    res.status(201).json({ id, message: "Empresa cadastrada." });
  } catch {
    res.status(409).json({ message: "CNPJ já cadastrado." });
  }
});
app.post("/api/admin/users", auth, allow("admin"), (req, res) => {
  const name = String(req.body.name || "").trim(),
    email = String(req.body.email || "")
      .trim()
      .toLowerCase(),
    password = String(req.body.password || ""),
    role = String(req.body.role || "");
  if (
    name.length < 3 ||
    !email.includes("@") ||
    password.length < 10 ||
    !["student", "instructor", "company", "admin"].includes(role)
  )
    return res.status(400).json({
      message:
        "Informe nome, e-mail, perfil e senha com ao menos 10 caracteres.",
    });
  const companyId = req.body.company_id ? Number(req.body.company_id) : null;
  if (role === "company" && !companyId)
    return res
      .status(400)
      .json({ message: "Vincule o usuário corporativo a uma empresa." });
  try {
    const id = Number(
      db
        .prepare(
          "INSERT INTO users(name,email,password,role,company_id) VALUES (?,?,?,?,?)",
        )
        .run(name, email, bcrypt.hashSync(password, 12), role, companyId)
        .lastInsertRowid,
    );
    res.status(201).json({ id, message: "Usuário criado." });
  } catch {
    res.status(409).json({ message: "E-mail já cadastrado." });
  }
});
app.post("/api/admin/courses", auth, allow("admin"), (req, res) => {
  const title = String(req.body.title || "").trim(),
    description = String(req.body.description || "").trim(),
    categoryId = Number(req.body.category_id),
    instructorId = Number(req.body.instructor_id),
    status = ["draft", "pending", "approved", "published"].includes(
      req.body.status,
    )
      ? req.body.status
      : "draft";
  if (title.length < 3 || !categoryId || !instructorId)
    return res
      .status(400)
      .json({ message: "Informe título, categoria e instrutor." });
  try {
    const id = Number(
      db
        .prepare(
          "INSERT INTO courses(title,slug,description,category_id,instructor_id,audience,duration,price,status,certificate_enabled) VALUES (?,?,?,?,?,?,?,?,?,?)",
        )
        .run(
          title,
          slugify(req.body.slug || title),
          description,
          categoryId,
          instructorId,
          String(req.body.audience || ""),
          Math.max(1, Number(req.body.duration) || 1),
          Math.max(0, Number(req.body.price) || 0),
          status,
          req.body.certificate_enabled === false ? 0 : 1,
        ).lastInsertRowid,
    );
    res.status(201).json({ id, message: "Curso criado." });
  } catch {
    res.status(409).json({
      message:
        "Não foi possível criar o curso. Verifique slug, categoria e instrutor.",
    });
  }
});
app.patch("/api/admin/courses/:id", auth, allow("admin"), (req, res) => {
  const course = db
    .prepare("SELECT * FROM courses WHERE id=? AND deleted_at IS NULL")
    .get(req.params.id);
  if (!course)
    return res.status(404).json({ message: "Curso não encontrado." });
  if (
    req.body.status &&
    ![
      "draft",
      "pending",
      "approved",
      "published",
      "rejected",
      "inactive",
    ].includes(req.body.status)
  )
    return res.status(400).json({ message: "Status de curso inválido." });
  const fields = {
    title: req.body.title ?? course.title,
    description: req.body.description ?? course.description,
    category_id: Number(req.body.category_id || course.category_id),
    instructor_id: Number(req.body.instructor_id || course.instructor_id),
    audience: req.body.audience ?? course.audience,
    duration: Math.max(1, Number(req.body.duration || course.duration)),
    price: Math.max(0, Number(req.body.price ?? course.price)),
    status: req.body.status || course.status,
    certificate_enabled:
      req.body.certificate_enabled === undefined
        ? course.certificate_enabled
        : req.body.certificate_enabled
          ? 1
          : 0,
  };
  db.prepare(
    "UPDATE courses SET title=?,description=?,category_id=?,instructor_id=?,audience=?,duration=?,price=?,status=?,certificate_enabled=?,updated_at=CURRENT_TIMESTAMP WHERE id=?",
  ).run(
    fields.title,
    fields.description,
    fields.category_id,
    fields.instructor_id,
    fields.audience,
    fields.duration,
    fields.price,
    fields.status,
    fields.certificate_enabled,
    course.id,
  );
  res.json({ message: "Curso atualizado." });
});
app.delete("/api/admin/courses/:id", auth, allow("admin"), (req, res) => {
  const result = db
    .prepare(
      "UPDATE courses SET active=0,status='inactive',deleted_at=CURRENT_TIMESTAMP,updated_at=CURRENT_TIMESTAMP WHERE id=? AND deleted_at IS NULL",
    )
    .run(req.params.id);
  result.changes
    ? res.json({ message: "Curso desativado." })
    : res.status(404).json({ message: "Curso não encontrado." });
});
app.post(
  "/api/admin/courses/:id/modules",
  auth,
  allow("admin", "instructor"),
  (req, res) => {
    const title = String(req.body.title || "").trim();
    if (title.length < 2)
      return res.status(400).json({ message: "Informe o título do módulo." });
    const course = db
      .prepare(
        "SELECT id,instructor_id FROM courses WHERE id=? AND deleted_at IS NULL",
      )
      .get(req.params.id);
    if (!course)
      return res.status(404).json({ message: "Curso não encontrado." });
    if (req.user.role === "instructor" && course.instructor_id !== req.user.id)
      return res
        .status(403)
        .json({ message: "Você não pode alterar este curso." });
    const position = db
      .prepare(
        "SELECT COALESCE(MAX(position),0)+1 n FROM modules WHERE course_id=?",
      )
      .get(course.id).n;
    const id = Number(
      db
        .prepare("INSERT INTO modules(course_id,title,position) VALUES (?,?,?)")
        .run(course.id, title, position).lastInsertRowid,
    );
    res.status(201).json({ id, message: "Módulo criado." });
  },
);
app.post(
  "/api/admin/modules/:id/lessons",
  auth,
  allow("admin", "instructor"),
  (req, res) => {
    const title = String(req.body.title || "").trim();
    if (title.length < 2)
      return res.status(400).json({ message: "Informe o título da aula." });
    const moduleRecord = db
      .prepare(
        "SELECT m.id,c.instructor_id FROM modules m JOIN courses c ON c.id=m.course_id WHERE m.id=? AND c.deleted_at IS NULL",
      )
      .get(req.params.id);
    if (!moduleRecord)
      return res.status(404).json({ message: "Módulo não encontrado." });
    if (
      req.user.role === "instructor" &&
      moduleRecord.instructor_id !== req.user.id
    )
      return res
        .status(403)
        .json({ message: "Você não pode alterar este curso." });
    const position = db
      .prepare(
        "SELECT COALESCE(MAX(position),0)+1 n FROM lessons WHERE module_id=?",
      )
      .get(req.params.id).n;
    const id = Number(
      db
        .prepare(
          "INSERT INTO lessons(module_id,title,duration,video_url,position) VALUES (?,?,?,?,?)",
        )
        .run(
          req.params.id,
          title,
          Math.max(1, Number(req.body.duration) || 15),
          String(req.body.video_url || "") || null,
          position,
        ).lastInsertRowid,
    );
    res.status(201).json({ id, message: "Aula criada." });
  },
);
app.post(
  "/api/admin/materials",
  auth,
  allow("admin", "instructor"),
  (req, res) => {
    const title = String(req.body.title || "").trim(),
      fileUrl = String(req.body.file_url || "").trim();
    if (title.length < 2 || !fileUrl.startsWith("/uploads/"))
      return res
        .status(400)
        .json({ message: "Envie um arquivo válido e informe o título." });
    const id = Number(
      db
        .prepare(
          "INSERT INTO materials(course_id,live_training_id,title,file_url,mime_type,size) VALUES (?,?,?,?,?,?)",
        )
        .run(
          req.body.course_id || null,
          req.body.live_training_id || null,
          title,
          fileUrl,
          req.body.mime_type || null,
          req.body.size || null,
        ).lastInsertRowid,
    );
    res.status(201).json({ id, message: "Material vinculado." });
  },
);
app.post(
  "/api/admin/courses/:id/quiz",
  auth,
  allow("admin", "instructor"),
  (req, res) => {
    const title = String(req.body.title || "Avaliação final").trim(),
      passing = Math.min(
        100,
        Math.max(0, Number(req.body.passing_grade) || 70),
      );
    try {
      const id = Number(
        db
          .prepare(
            "INSERT INTO quizzes(course_id,title,passing_grade) VALUES (?,?,?)",
          )
          .run(req.params.id, title, passing).lastInsertRowid,
      );
      res.status(201).json({ id, message: "Avaliação criada." });
    } catch {
      res.status(409).json({ message: "Este curso já possui uma avaliação." });
    }
  },
);
app.post(
  "/api/admin/quizzes/:id/questions",
  auth,
  allow("admin", "instructor"),
  (req, res) => {
    const question = String(req.body.question || "").trim(),
      options = Array.isArray(req.body.options)
        ? req.body.options.map((v) => String(v).trim()).filter(Boolean)
        : [],
      correct = Number(req.body.correct);
    if (
      question.length < 5 ||
      options.length < 2 ||
      correct < 0 ||
      correct >= options.length
    )
      return res.status(400).json({
        message:
          "Informe a pergunta, ao menos duas alternativas e a resposta correta.",
      });
    const position = db
      .prepare(
        "SELECT COALESCE(MAX(position),0)+1 n FROM quiz_questions WHERE quiz_id=?",
      )
      .get(req.params.id).n;
    const id = Number(
      db
        .prepare(
          "INSERT INTO quiz_questions(quiz_id,question,options,correct,position) VALUES (?,?,?,?,?)",
        )
        .run(
          req.params.id,
          question,
          JSON.stringify(options),
          correct,
          position,
        ).lastInsertRowid,
    );
    res.status(201).json({ id, message: "Questão adicionada." });
  },
);
app.post("/api/admin/trainings", auth, allow("admin"), (req, res) => {
  const title = String(req.body.title || "").trim(),
    startsAt = String(req.body.starts_at || "");
  if (
    title.length < 3 ||
    !startsAt ||
    !req.body.instructor_id ||
    !req.body.category_id
  )
    return res
      .status(400)
      .json({ message: "Informe título, data, categoria e instrutor." });
  const id = Number(
    db
      .prepare(
        "INSERT INTO live_trainings(title,description,instructor_id,category_id,starts_at,duration,status,audience,provider) VALUES (?,?,?,?,?,?,?,?,?)",
      )
      .run(
        title,
        String(req.body.description || ""),
        req.body.instructor_id,
        req.body.category_id,
        startsAt,
        Math.max(15, Number(req.body.duration) || 60),
        req.body.status || "scheduled",
        String(req.body.audience || ""),
        req.body.provider || null,
      ).lastInsertRowid,
  );
  res.status(201).json({ id, message: "Treinamento criado." });
});
app.post(
  "/api/uploads",
  auth,
  allow("instructor", "admin"),
  upload.single("file"),
  (req, res) => {
    if (!req.file)
      return res
        .status(400)
        .json({ message: "Selecione um arquivo para enviar." });
    res.status(201).json({
      url: `/uploads/${req.file.filename}`,
      name: req.file.originalname,
      mime_type: req.file.mimetype,
      size: req.file.size,
    });
  },
);
app.get("/api/admin/users", auth, allow("admin"), (_, res) =>
  res.json(
    db
      .prepare("SELECT id,name,email,role,created_at FROM users ORDER BY id")
      .all(),
  ),
);
app.patch("/api/admin/courses/:id/status", auth, allow("admin"), (req, res) => {
  if (
    ![
      "draft",
      "approved",
      "published",
      "pending",
      "rejected",
      "inactive",
    ].includes(req.body.status)
  )
    return res.status(400).json({ message: "Status inválido." });
  const result = db
    .prepare("UPDATE courses SET status=? WHERE id=?")
    .run(req.body.status, req.params.id);
  if (!result.changes)
    return res.status(404).json({ message: "Curso não encontrado." });
  res.json({ message: "Status atualizado." });
});

app.use("/api", (req, res) =>
  res.status(404).json({ message: "Rota não encontrada." }),
);
const clientDist = path.join(here, "..", "..", "client", "dist");
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.use((req, res, next) =>
    req.method === "GET"
      ? res.sendFile(path.join(clientDist, "index.html"))
      : next(),
  );
}
app.use((err, req, res, next) => {
  console.error(err);
  if (
    err instanceof multer.MulterError ||
    err.message === "Tipo de arquivo não permitido."
  )
    return res.status(400).json({
      message:
        err.code === "LIMIT_FILE_SIZE"
          ? "Arquivo acima do tamanho permitido."
          : err.message,
    });
  res
    .status(500)
    .json({ message: "Ocorreu um erro interno. Tente novamente." });
});
const port = config.port;
app.listen(port, () =>
  console.log(`API Okamed Academy em http://localhost:${port}`),
);

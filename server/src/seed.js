import bcrypt from "bcryptjs";
import { config } from "./config.js";
import { db } from "./db.js";
import "./migrate.js";

if (config.isProduction) {
  throw new Error("O seed de desenvolvimento é bloqueado em produção.");
}
const password = bcrypt.hashSync("123456", 10);
const seed = db.transaction(() => {
  db.exec(
    "DELETE FROM password_reset_tokens; DELETE FROM lesson_questions; DELETE FROM live_messages; DELETE FROM quiz_attempts; DELETE FROM quiz_questions; DELETE FROM quizzes; DELETE FROM reports; DELETE FROM invoices; DELETE FROM payments; DELETE FROM order_items; DELETE FROM orders; DELETE FROM course_access; DELETE FROM lesson_progress; DELETE FROM certificates; DELETE FROM live_attendance; DELETE FROM materials; DELETE FROM live_trainings; DELETE FROM lessons; DELETE FROM modules; DELETE FROM enrollments; DELETE FROM courses; DELETE FROM course_categories; DELETE FROM company_users; DELETE FROM users; DELETE FROM companies; DELETE FROM roles;",
  );
  ["student", "instructor", "company", "admin"].forEach((name) =>
    db.prepare("INSERT INTO roles(name) VALUES (?)").run(name),
  );
  const companyId = Number(
    db
      .prepare("INSERT INTO companies(name,cnpj) VALUES (?,?)")
      .run("Hospital São Lucas", "12.345.678/0001-90").lastInsertRowid,
  );
  const addUser = db.prepare(
    "INSERT INTO users(name,email,password,role,company_id) VALUES (?,?,?,?,?)",
  );
  const admin = Number(
    addUser.run(
      "Marina Costa",
      "admin@okamedacademy.com",
      password,
      "admin",
      null,
    ).lastInsertRowid,
  );
  const instructor = Number(
    addUser.run(
      "Dr. Ricardo Menezes",
      "instrutor@okamedacademy.com",
      password,
      "instructor",
      null,
    ).lastInsertRowid,
  );
  const student = Number(
    addUser.run(
      "Ana Oliveira",
      "aluno@okamedacademy.com",
      password,
      "student",
      companyId,
    ).lastInsertRowid,
  );
  const student2 = Number(
    addUser.run(
      "Bruno Santos",
      "bruno@okamedacademy.com",
      password,
      "student",
      companyId,
    ).lastInsertRowid,
  );
  const student3 = Number(
    addUser.run(
      "Carla Souza",
      "carla@okamedacademy.com",
      password,
      "student",
      companyId,
    ).lastInsertRowid,
  );
  const company = Number(
    addUser.run(
      "Hospital São Lucas",
      "empresa@okamedacademy.com",
      password,
      "company",
      companyId,
    ).lastInsertRowid,
  );
  db.prepare("INSERT INTO company_users(company_id,user_id) VALUES (?,?)").run(
    companyId,
    student,
  );
  db.prepare(
    "INSERT INTO company_users(company_id,user_id) VALUES (?,?),(?,?)",
  ).run(companyId, student2, companyId, student3);
  const cat = db.prepare(
    "INSERT INTO course_categories(name,slug) VALUES (?,?)",
  );
  const assistance = Number(
    cat.run("Assistência", "assistencia").lastInsertRowid,
  );
  const engineering = Number(
    cat.run("Engenharia Clínica", "engenharia-clinica").lastInsertRowid,
  );
  const live = Number(
    cat.run("Treinamentos ao vivo", "ao-vivo").lastInsertRowid,
  );
  const courses = [
    [
      "Uso Seguro de Bomba de Infusão",
      "uso-seguro-bomba",
      "Domine a operação segura, alarmes e boas práticas no uso de bombas de infusão. Reduza riscos e aumente a segurança do paciente.",
      assistance,
      "Enfermagem, fisioterapia e equipes assistenciais",
      6,
      189,
      1,
    ],
    [
      "Introdução à Engenharia Clínica",
      "introducao-engenharia-clinica",
      "Fundamentos da gestão de tecnologias em saúde, ciclo de vida e rotinas essenciais da engenharia clínica.",
      engineering,
      "Técnicos, engenheiros e coordenadores",
      8,
      249,
      1,
    ],
    [
      "Segurança Elétrica em Equipamentos Hospitalares",
      "seguranca-eletrica",
      "Princípios, ensaios e normas aplicáveis à segurança elétrica de equipamentos médico-hospitalares.",
      engineering,
      "Engenharia clínica e manutenção",
      5,
      219,
      1,
    ],
    [
      "Monitor Multiparamétrico na Prática Assistencial",
      "monitor-multiparametrico",
      "Configuração, leitura de parâmetros, alarmes e cuidados para uma monitorização confiável.",
      assistance,
      "Equipes assistenciais de UTI e emergência",
      4,
      159,
      0,
    ],
    [
      "Gestão de Manutenção Preventiva Hospitalar",
      "manutencao-preventiva",
      "Estruture planos preventivos, indicadores e rotinas para um parque tecnológico mais seguro.",
      engineering,
      "Gestores e engenharia clínica",
      10,
      299,
      0,
    ],
  ];
  const addCourse = db.prepare(
    "INSERT INTO courses(title,slug,description,category_id,instructor_id,audience,duration,price,featured,image,status) VALUES (?,?,?,?,?,?,?,?,?,?,'approved')",
  );
  const courseIds = [];
  const lessonIds = [];
  courses.forEach((c, ci) => {
    const [
      title,
      slug,
      description,
      categoryId,
      audience,
      duration,
      price,
      featured,
    ] = c;
    const courseId = Number(
      addCourse.run(
        title,
        slug,
        description,
        categoryId,
        instructor,
        audience,
        duration,
        price,
        featured,
        `course-${ci + 1}`,
      ).lastInsertRowid,
    );
    courseIds.push(courseId);
    for (let m = 1; m <= 2; m++) {
      const moduleId = Number(
        db
          .prepare(
            "INSERT INTO modules(course_id,title,position) VALUES (?,?,?)",
          )
          .run(
            courseId,
            m === 1 ? "Fundamentos e segurança" : "Aplicação prática",
            m,
          ).lastInsertRowid,
      );
      for (let l = 1; l <= 2; l++)
        lessonIds.push(
          Number(
            db
              .prepare(
                "INSERT INTO lessons(module_id,title,duration,video_url,position) VALUES (?,?,?,?,?)",
              )
              .run(
                moduleId,
                l === 1 ? "Conceitos essenciais" : "Casos práticos e checklist",
                18 + l * 5,
                "https://www.youtube.com/embed/ysz5S6PUM-U",
                l,
              ).lastInsertRowid,
          ),
        );
    }
    db.prepare(
      "INSERT INTO materials(course_id,title,file_url) VALUES (?,?,?)",
    ).run(courseId, "Guia prático do curso", "/sample-material.pdf");
    const quizId = Number(
      db
        .prepare(
          "INSERT INTO quizzes(course_id,title,passing_grade) VALUES (?,?,70)",
        )
        .run(courseId, "Avaliação final").lastInsertRowid,
    );
    db.prepare(
      "INSERT INTO quiz_questions(quiz_id,question,options,correct) VALUES (?,?,?,?)",
    ).run(
      quizId,
      "Qual é a primeira medida antes de operar um equipamento? ",
      JSON.stringify([
        "Verificar integridade e condições de uso",
        "Desativar todos os alarmes",
        "Iniciar sem inspeção",
        "Ignorar o manual",
      ]),
      0,
    );
    db.prepare(
      "INSERT INTO quiz_questions(quiz_id,question,options,correct) VALUES (?,?,?,?)",
    ).run(
      quizId,
      "A segurança do paciente depende de:",
      JSON.stringify([
        "Somente da tecnologia",
        "Boas práticas, capacitação e processos",
        "Apenas da manutenção corretiva",
        "Somente do fabricante",
      ]),
      1,
    );
  });
  db.prepare(
    "INSERT INTO enrollments(user_id,course_id,progress) VALUES (?,?,?)",
  ).run(student, courseIds[0], 50);
  db.prepare(
    "INSERT INTO enrollments(user_id,course_id,progress) VALUES (?,?,?)",
  ).run(student, courseIds[1], 25);
  db.prepare(
    "INSERT INTO lesson_progress(user_id,lesson_id) VALUES (?,?),(?,?)",
  ).run(student, lessonIds[0], student, lessonIds[1]);
  db.prepare(
    "INSERT INTO enrollments(user_id,course_id,progress,status) VALUES (?,?,100,'completed'),(?,?,75,'active'),(?,?,25,'active')",
  ).run(student2, courseIds[0], student2, courseIds[2], student3, courseIds[0]);
  lessonIds
    .slice(0, 4)
    .forEach((id) =>
      db
        .prepare("INSERT INTO lesson_progress(user_id,lesson_id) VALUES (?,?)")
        .run(student2, id),
    );
  lessonIds
    .slice(8, 11)
    .forEach((id) =>
      db
        .prepare("INSERT INTO lesson_progress(user_id,lesson_id) VALUES (?,?)")
        .run(student2, id),
    );
  const firstQuiz = db
    .prepare("SELECT id FROM quizzes WHERE course_id=?")
    .get(courseIds[0]).id;
  db.prepare(
    "INSERT INTO quiz_attempts(quiz_id,user_id,grade,passed,answers) VALUES (?,?,92,1,?)",
  ).run(firstQuiz, student2, '{"1":0,"2":1}');
  db.prepare(
    "INSERT INTO certificates(user_id,course_id,code,grade,issued_at) VALUES (?,?,?,?,datetime('now','-5 days'))",
  ).run(student2, courseIds[0], "OA-DEMO-CURSO-001", 92);
  const at = (days, hour) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    d.setHours(hour, 0, 0, 0);
    return d.toISOString();
  };
  const lives = [
    [
      "Treinamento ao Vivo: Segurança no Uso de Equipamentos em UTI",
      "Encontro prático com protocolos de segurança.",
      assistance,
      at(0, 19),
      90,
      "live",
      "Equipes de UTI",
    ],
    [
      "Workshop: Como Montar um Plano de Preventiva Hospitalar",
      "Da criticidade ao cronograma de execução.",
      engineering,
      at(3, 10),
      120,
      "scheduled",
      "Engenharia clínica",
    ],
    [
      "Aula Ao Vivo: Boas Práticas no Uso de Bomba de Infusão",
      "Rotinas seguras e prevenção de eventos.",
      live,
      at(7, 19),
      90,
      "scheduled",
      "Assistência",
    ],
    [
      "Revisão: Indicadores da Engenharia Clínica",
      "Treinamento concluído usado nos relatórios de demonstração.",
      engineering,
      at(-5, 14),
      60,
      "ended",
      "Engenharia clínica",
    ],
  ];
  const addLive = db.prepare(
    "INSERT INTO live_trainings(title,description,instructor_id,category_id,starts_at,duration,status,audience) VALUES (?,?,?,?,?,?,?,?)",
  );
  const liveIds = lives.map((v) =>
    Number(
      addLive.run(v[0], v[1], instructor, v[2], v[3], v[4], v[5], v[6])
        .lastInsertRowid,
    ),
  );
  db.prepare(
    "INSERT INTO materials(live_training_id,title,file_url) VALUES (?,?,?),(?,?,?)",
  ).run(
    liveIds[0],
    "Checklist de segurança em UTI",
    "material-checklist.txt",
    liveIds[0],
    "Slides do treinamento",
    "material-slides.txt",
  );
  db.prepare(
    "INSERT INTO live_attendance(training_id,user_id,entered_at,left_at,minutes,percentage,qualified) VALUES (?,?,datetime('now','-5 days','-55 minutes'),datetime('now','-5 days'),55,92,1),(?,?,datetime('now','-5 days','-25 minutes'),datetime('now','-5 days'),25,42,0)",
  ).run(liveIds[3], student2, liveIds[3], student3);
  db.prepare(
    "INSERT INTO certificates(user_id,training_id,code,grade,issued_at) VALUES (?,?,?,92,datetime('now','-5 days'))",
  ).run(student2, liveIds[3], "OA-DEMO-AOVIVO-001");
  [
    [student, courseIds[0], courses[0][6]],
    [student, courseIds[1], courses[1][6]],
    [student2, courseIds[0], courses[0][6]],
  ].forEach(([userId, courseId, amount]) => {
    const orderId = Number(
      db
        .prepare(
          "INSERT INTO orders(user_id,total,status,provider) VALUES (?,?,'paid','development')",
        )
        .run(userId, amount).lastInsertRowid,
    );
    db.prepare(
      "INSERT INTO order_items(order_id,course_id,price) VALUES (?,?,?)",
    ).run(orderId, courseId, amount);
    db.prepare(
      "INSERT INTO payments(order_id,provider,payment_status,amount,paid_at) VALUES (?,'development','paid',?,datetime('now'))",
    ).run(orderId, amount);
    db.prepare(
      "INSERT OR IGNORE INTO course_access(user_id,course_id,source,reference_id) VALUES (?,?,'payment',?)",
    ).run(userId, courseId, orderId);
  });
  db.prepare(
    "INSERT INTO reports(type,reference_id,payload) VALUES (?,?,?),(?,?,?)",
  ).run(
    "course",
    courseIds[0],
    '{"status":"ready"}',
    "live",
    liveIds[3],
    '{"status":"ready"}',
  );
});
seed();
console.log("Banco recriado e dados iniciais inseridos.");

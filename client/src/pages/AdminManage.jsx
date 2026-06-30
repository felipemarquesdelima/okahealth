import { useEffect, useMemo, useState } from "react";
import {
  Award,
  Ban,
  BarChart3,
  BookOpen,
  Building2,
  CalendarDays,
  CheckSquare,
  ClipboardList,
  FileQuestion,
  FileText,
  KeyRound,
  Layers3,
  LayoutDashboard,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Save,
  Settings,
  ShieldCheck,
  Square,
  SquarePen,
  Trash2,
  Upload,
  UserPlus,
  Users,
} from "lucide-react";
import { api } from "../api";
import {
  AppShell,
  Empty,
  Loader,
  PageHead,
  Toast,
  dateTime,
  money,
} from "../components";
import { useAuth } from "../AuthContext";

const roleLabels = {
  student: "Aluno",
  instructor: "Instrutor",
  company: "Empresa/Hospital",
  admin: "Administrador",
};

const practiceAreas = [
  ["assistencia", "Assistência"],
  ["engenharia_clinica", "Engenharia clínica"],
  ["administrativo", "Administrativo"],
  ["gestao", "Gestão"],
  ["outro", "Outro"],
];

const emptyCourse = {
  title: "",
  description: "",
  category_id: "",
  instructor_id: "",
  audience: "",
  practice_area: "assistencia",
  duration: 1,
  price: 0,
  status: "draft",
  certificate_enabled: true,
  passing_grade: 70,
  attendance_minimum: 0,
  cover_image: "",
};

const emptyLesson = {
  module_id: "",
  title: "",
  duration: 15,
  lesson_type: "video",
  video_url: "",
  content: "",
  required: true,
};

const emptyTraining = {
  title: "",
  description: "",
  course_id: "",
  category_id: "",
  instructor_id: "",
  starts_at: "",
  ends_at: "",
  duration: 60,
  capacity: "",
  attendance_minimum: 75,
  audience: "",
  practice_area: "assistencia",
  provider: "",
};

const emptyUser = {
  name: "",
  email: "",
  password: "",
  phone: "",
  role: "student",
  active: true,
  company_id: "",
  position: "",
  practice_area: "assistencia",
  permissions: [],
};

export function AdminManage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [section, setSection] = useState("dashboard");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [courseStep, setCourseStep] = useState("general");
  const [courseId, setCourseId] = useState("");
  const [trainingId, setTrainingId] = useState("");
  const [userId, setUserId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [companyId, setCompanyId] = useState("");
  const [trainingPanel, setTrainingPanel] = useState("inscritos");
  const [forms, setForms] = useState({
    course: emptyCourse,
    module: { title: "", position: 0 },
    lesson: emptyLesson,
    material: { title: "", file: null, course_id: "", live_training_id: "" },
    quiz: { course_id: "", title: "Avaliação final", passing_grade: 70 },
    question: { quiz_id: "", question: "", options: "", correct: 0 },
    training: emptyTraining,
    enrollment: { user_id: "" },
    user: emptyUser,
    category: { name: "", slug: "", active: true },
    company: { name: "", cnpj: "", active: true },
  });

  const load = () =>
    api("/admin/bootstrap")
      .then(setData)
      .catch((err) => setError(err.message));

  useEffect(() => {
    load();
  }, []);

  const permissionSet = new Set(user?.permissions || []);
  const can = (permission) =>
    permissionSet.size ? permissionSet.has(permission) : user?.role === "admin";

  const roleDefaults = useMemo(() => {
    const map = {};
    for (const item of data?.role_permissions || []) {
      map[item.role] ||= [];
      map[item.role].push(item.permission_key);
    }
    return map;
  }, [data]);

  const groupedPermissions = useMemo(() => {
    const grouped = {};
    for (const permission of data?.permissions || []) {
      grouped[permission.area] ||= [];
      grouped[permission.area].push(permission);
    }
    return grouped;
  }, [data]);

  const selectedCourse = data?.courses?.find((item) => item.id === Number(courseId));
  const courseModules = (data?.modules || []).filter(
    (item) => item.course_id === Number(courseId),
  );
  const courseLessons = (data?.lessons || []).filter(
    (item) => item.course_id === Number(courseId),
  );
  const selectedTraining = data?.trainings?.find(
    (item) => item.id === Number(trainingId),
  );
  const selectedUser = data?.users?.find((item) => item.id === Number(userId));

  function setForm(form, key, value) {
    setForms((current) => ({
      ...current,
      [form]: { ...current[form], [key]: value },
    }));
  }

  function fillCourse(course) {
    setCourseId(String(course.id));
    setForms((current) => ({
      ...current,
      course: {
        title: course.title || "",
        description: course.description || "",
        category_id: String(course.category_id || ""),
        instructor_id: String(course.instructor_id || ""),
        audience: course.audience || "",
        practice_area: course.practice_area || "assistencia",
        duration: course.duration || 1,
        price: course.price || 0,
        status: course.status || "draft",
        certificate_enabled: Boolean(course.certificate_enabled),
        passing_grade: course.passing_grade || 70,
        attendance_minimum: course.attendance_minimum || 0,
        cover_image: course.cover_image || "",
      },
      material: { ...current.material, course_id: String(course.id) },
      quiz: {
        ...current.quiz,
        course_id: String(course.id),
        passing_grade: course.passing_grade || 70,
      },
    }));
    setSection("courses");
    setCourseStep("general");
  }

  function fillTraining(training) {
    setTrainingId(String(training.id));
    setForms((current) => ({
      ...current,
      training: {
        title: training.title || "",
        description: training.description || "",
        course_id: String(training.course_id || ""),
        category_id: String(training.category_id || ""),
        instructor_id: String(training.instructor_id || ""),
        starts_at: toDateTimeLocal(training.starts_at),
        ends_at: toDateTimeLocal(training.ends_at),
        duration: training.duration || 60,
        capacity: training.capacity || "",
        attendance_minimum: training.attendance_minimum || 75,
        audience: training.audience || "",
        practice_area: training.practice_area || "assistencia",
        provider: training.provider || "",
      },
      material: { ...current.material, live_training_id: String(training.id) },
    }));
    setSection("trainings");
  }

  function fillUser(value) {
    setUserId(String(value.id));
    setForms((current) => ({
      ...current,
      user: {
        name: value.name || "",
        email: value.email || "",
        password: "",
        phone: value.phone || "",
        role: value.role || "student",
        active: Boolean(value.active),
        company_id: String(value.company_id || ""),
        position: value.position || "",
        practice_area: value.practice_area || "assistencia",
        permissions: value.permissions?.length
          ? value.permissions
          : roleDefaults[value.role] || [],
      },
    }));
    setSection("users");
  }

  function fillCategory(value) {
    setCategoryId(String(value.id));
    setForms((current) => ({
      ...current,
      category: {
        name: value.name || "",
        slug: value.slug || "",
        active: Boolean(value.active),
      },
    }));
  }

  function fillCompany(value) {
    setCompanyId(String(value.id));
    setForms((current) => ({
      ...current,
      company: {
        name: value.name || "",
        cnpj: value.cnpj || "",
        active: Boolean(value.active),
      },
    }));
  }

  async function run(action, success) {
    setSaving(true);
    setError("");
    try {
      const result = await action();
      setMessage(result?.message || success || "Alteração salva.");
      await load();
      return result;
    } catch (err) {
      setError(err.message);
      return null;
    } finally {
      setSaving(false);
    }
  }

  async function saveCourse(e) {
    e.preventDefault();
    const payload = normalizeCoursePayload(forms.course);
    if (!payload.title || !payload.category_id || !payload.instructor_id) {
      setError("Informe título, categoria e instrutor.");
      return;
    }
    const result = await run(() =>
      api(courseId ? `/admin/courses/${courseId}` : "/admin/courses", {
        method: courseId ? "PATCH" : "POST",
        body: JSON.stringify(payload),
      }),
    );
    if (result?.id && !courseId) setCourseId(String(result.id));
  }

  async function publishCourse(status) {
    if (!courseId) return setError("Selecione ou salve um curso antes.");
    await run(() =>
      api(`/admin/courses/${courseId}/publication`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      }),
    );
  }

  async function addModule(e) {
    e.preventDefault();
    if (!courseId) return setError("Selecione um curso.");
    await run(() =>
      api(`/admin/courses/${courseId}/modules`, {
        method: "POST",
        body: JSON.stringify(forms.module),
      }),
    );
    setForms((current) => ({ ...current, module: { title: "", position: 0 } }));
  }

  async function addLesson(e) {
    e.preventDefault();
    const payload = forms.lesson;
    if (!payload.module_id) return setError("Selecione o módulo da aula.");
    await run(() =>
      api(`/admin/modules/${payload.module_id}/lessons`, {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    );
    setForms((current) => ({ ...current, lesson: emptyLesson }));
  }

  async function uploadMaterial(e) {
    e.preventDefault();
    if (!forms.material.file) return setError("Selecione um arquivo.");
    const body = new FormData();
    body.append("file", forms.material.file);
    const uploaded = await run(() => api("/uploads", { method: "POST", body }));
    if (!uploaded) return;
    await run(() =>
      api("/admin/materials", {
        method: "POST",
        body: JSON.stringify({
          course_id: forms.material.course_id || null,
          live_training_id: forms.material.live_training_id || null,
          title: forms.material.title || uploaded.name,
          file_url: uploaded.url,
          mime_type: uploaded.mime_type,
          size: uploaded.size,
        }),
      }),
    );
    setForms((current) => ({
      ...current,
      material: { title: "", file: null, course_id: courseId, live_training_id: trainingId },
    }));
  }

  async function createQuiz(e) {
    e.preventDefault();
    if (!forms.quiz.course_id) return setError("Selecione o curso.");
    await run(() =>
      api(`/admin/courses/${forms.quiz.course_id}/quiz`, {
        method: "POST",
        body: JSON.stringify(forms.quiz),
      }),
    );
  }

  async function addQuestion(e) {
    e.preventDefault();
    const options = forms.question.options
      .split("\n")
      .map((item) => item.trim())
      .filter(Boolean);
    if (!forms.question.quiz_id || options.length < 2) {
      setError("Selecione a avaliação e informe ao menos duas alternativas.");
      return;
    }
    await run(() =>
      api(`/admin/quizzes/${forms.question.quiz_id}/questions`, {
        method: "POST",
        body: JSON.stringify({
          question: forms.question.question,
          options,
          correct: Number(forms.question.correct),
        }),
      }),
    );
    setForms((current) => ({
      ...current,
      question: { quiz_id: forms.question.quiz_id, question: "", options: "", correct: 0 },
    }));
  }

  async function deactivateCourse(id) {
    if (!window.confirm("Desativar este curso?")) return;
    await run(() => api(`/admin/courses/${id}`, { method: "DELETE" }));
  }

  async function saveTraining(e) {
    e.preventDefault();
    const payload = normalizeTrainingPayload(forms.training);
    if (!payload.title || !payload.starts_at || !payload.instructor_id) {
      setError("Informe título, data, horário e instrutor.");
      return;
    }
    const result = await run(() =>
      api(trainingId ? `/admin/trainings/${trainingId}` : "/admin/trainings", {
        method: trainingId ? "PATCH" : "POST",
        body: JSON.stringify(payload),
      }),
    );
    if (result?.id && !trainingId) setTrainingId(String(result.id));
  }

  async function changeTrainingStatus(id, status) {
    await run(() =>
      api(`/admin/trainings/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      }),
    );
  }

  async function enrollStudent(e) {
    e.preventDefault();
    if (!trainingId || !forms.enrollment.user_id)
      return setError("Selecione treinamento e aluno.");
    await run(() =>
      api(`/admin/trainings/${trainingId}/enrollments`, {
        method: "POST",
        body: JSON.stringify({ user_id: forms.enrollment.user_id }),
      }),
    );
    setForms((current) => ({ ...current, enrollment: { user_id: "" } }));
  }

  async function removeEnrollment(trainingIdValue, userIdValue) {
    if (!window.confirm("Remover este inscrito?")) return;
    await run(() =>
      api(`/admin/trainings/${trainingIdValue}/enrollments/${userIdValue}`, {
        method: "DELETE",
      }),
    );
  }

  async function saveUser(e) {
    e.preventDefault();
    const payload = normalizeUserPayload(forms.user);
    if (!payload.name || !payload.email || !payload.role) {
      setError("Informe nome, e-mail e perfil.");
      return;
    }
    if (!userId && !payload.password) {
      setError("Informe a senha temporária na criação.");
      return;
    }
    const result = await run(() =>
      api(userId ? `/admin/users/${userId}` : "/admin/users", {
        method: userId ? "PATCH" : "POST",
        body: JSON.stringify(payload),
      }),
    );
    if (result?.id && !userId && can("users.edit")) {
      await api(`/admin/users/${result.id}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      });
      setUserId(String(result.id));
      await load();
    }
  }

  async function resetPassword(id) {
    const result = await run(() =>
      api(`/admin/users/${id}/reset-password`, { method: "POST" }),
    );
    if (result?.temporary_password) {
      setMessage(`Senha temporária: ${result.temporary_password}`);
    }
  }

  async function toggleUserStatus(value) {
    await run(() =>
      api(`/admin/users/${value.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ active: !value.active }),
      }),
    );
  }

  async function saveCategory(e) {
    e.preventDefault();
    const path = categoryId ? `/admin/categories/${categoryId}` : "/admin/categories";
    await run(() =>
      api(path, {
        method: categoryId ? "PATCH" : "POST",
        body: JSON.stringify(forms.category),
      }),
    );
    setCategoryId("");
    setForms((current) => ({ ...current, category: { name: "", slug: "", active: true } }));
  }

  async function saveCompany(e) {
    e.preventDefault();
    const path = companyId ? `/admin/companies/${companyId}` : "/admin/companies";
    await run(() =>
      api(path, {
        method: companyId ? "PATCH" : "POST",
        body: JSON.stringify(forms.company),
      }),
    );
    setCompanyId("");
    setForms((current) => ({ ...current, company: { name: "", cnpj: "", active: true } }));
  }

  async function cancelCertificate(id) {
    if (!window.confirm("Cancelar este certificado?")) return;
    await run(() =>
      api(`/admin/certificates/${id}/cancel`, {
        method: "PATCH",
      }),
    );
  }

  function applyRoleDefaults(role = forms.user.role) {
    setForms((current) => ({
      ...current,
      user: {
        ...current.user,
        role,
        permissions: roleDefaults[role] || [],
      },
    }));
  }

  function togglePermission(permission) {
    setForms((current) => {
      const selected = new Set(current.user.permissions || []);
      selected.has(permission) ? selected.delete(permission) : selected.add(permission);
      return {
        ...current,
        user: { ...current.user, permissions: [...selected] },
      };
    });
  }

  if (!data)
    return (
      <AppShell>
        <Loader />
      </AppShell>
    );

  const navigation = [
    ["dashboard", "Dashboard", LayoutDashboard, "admin.access"],
    ["courses", "Cursos", BookOpen, "courses.view"],
    ["trainings", "Treinamentos", CalendarDays, "trainings.view"],
    ["users", "Usuários", Users, "users.view"],
    ["permissions", "Permissões", KeyRound, "admin.permissions"],
    ["categories", "Categorias", SquarePen, "admin.categories"],
    ["companies", "Empresas/Hospitais", Building2, "companies.view"],
    ["certificates", "Certificados", Award, "certificates.view"],
    ["reports", "Relatórios", BarChart3, "reports.view"],
    ["settings", "Configurações", Settings, "admin.settings"],
  ].filter((item) => can(item[3]) || item[0] === "dashboard");

  return (
    <AppShell>
      <div className="app-page admin-console">
        <PageHead eyebrow="Administração" title="Painel administrativo">
          Gerencie cursos, treinamentos, usuários e permissões da Okamed Academy.
        </PageHead>

        <div className="admin-layout">
          <aside className="admin-nav">
            {navigation.map(([id, label, Icon]) => (
              <button
                key={id}
                className={section === id ? "active" : ""}
                onClick={() => setSection(id)}
              >
                <Icon />
                <span>{label}</span>
              </button>
            ))}
          </aside>

          <main className="admin-panel">
            {error && <div className="alert error">{error}</div>}

            {section === "dashboard" && (
              <DashboardSection data={data} setSection={setSection} />
            )}

            {section === "courses" && (
              <section className="admin-section">
                <SectionHead
                  title="Cursos"
                  text="Cadastre cursos completos, organize módulos e publique apenas quando o conteúdo estiver pronto."
                  action={
                    can("courses.create") && (
                      <button
                        className="btn small"
                        onClick={() => {
                          setCourseId("");
                          setForms((current) => ({ ...current, course: emptyCourse }));
                          setCourseStep("general");
                        }}
                      >
                        <Plus /> Novo curso
                      </button>
                    )
                  }
                />
                <div className="admin-two-col">
                  <div className="admin-card">
                    <div className="segmented">
                      {[
                        ["general", "Informações gerais"],
                        ["content", "Conteúdo"],
                        ["materials", "Materiais"],
                        ["assessment", "Avaliação"],
                        ["certificate", "Certificado"],
                        ["publication", "Publicação"],
                      ].map(([id, label]) => (
                        <button
                          key={id}
                          className={courseStep === id ? "active" : ""}
                          onClick={() => setCourseStep(id)}
                          type="button"
                        >
                          {label}
                        </button>
                      ))}
                    </div>

                    {courseStep === "general" && (
                      <form className="admin-form" onSubmit={saveCourse}>
                        <Field label="Título" value={forms.course.title} onChange={(v) => setForm("course", "title", v)} />
                        <Field label="Descrição" area value={forms.course.description} onChange={(v) => setForm("course", "description", v)} />
                        <div className="form-row">
                          <Select label="Categoria" value={forms.course.category_id} onChange={(v) => setForm("course", "category_id", v)} options={data.categories} />
                          <Select label="Instrutor responsável" value={forms.course.instructor_id} onChange={(v) => setForm("course", "instructor_id", v)} options={data.instructors} />
                        </div>
                        <div className="form-row">
                          <SelectPairs label="Área de atuação" value={forms.course.practice_area} onChange={(v) => setForm("course", "practice_area", v)} options={practiceAreas} />
                          <Field label="Público-alvo" value={forms.course.audience} onChange={(v) => setForm("course", "audience", v)} />
                        </div>
                        <div className="form-row">
                          <Field label="Carga horária" type="number" value={forms.course.duration} onChange={(v) => setForm("course", "duration", v)} />
                          <Field label="Preço" type="number" value={forms.course.price} onChange={(v) => setForm("course", "price", v)} />
                        </div>
                        <Field label="Imagem/capa do curso" required={false} value={forms.course.cover_image} onChange={(v) => setForm("course", "cover_image", v)} />
                        <button className="btn" disabled={saving || !can(courseId ? "courses.edit" : "courses.create")}>
                          <Save /> {courseId ? "Salvar alterações" : "Salvar curso"}
                        </button>
                      </form>
                    )}

                    {courseStep === "content" && (
                      <div className="admin-stack">
                        <form className="admin-form compact" onSubmit={addModule}>
                          <Field label="Novo módulo" value={forms.module.title} onChange={(v) => setForm("module", "title", v)} />
                          <button className="btn" disabled={!can("courses.manage_modules") || saving}>
                            <Layers3 /> Adicionar módulo
                          </button>
                        </form>
                        <form className="admin-form compact" onSubmit={addLesson}>
                          <Select label="Módulo" value={forms.lesson.module_id} onChange={(v) => setForm("lesson", "module_id", v)} options={courseModules} />
                          <Field label="Título da aula" value={forms.lesson.title} onChange={(v) => setForm("lesson", "title", v)} />
                          <div className="form-row">
                            <SelectPairs label="Tipo" value={forms.lesson.lesson_type} onChange={(v) => setForm("lesson", "lesson_type", v)} options={[["video", "Vídeo"], ["text", "Texto"], ["pdf", "PDF"], ["live", "Aula ao vivo vinculada"]]} />
                            <Field label="Duração" type="number" value={forms.lesson.duration} onChange={(v) => setForm("lesson", "duration", v)} />
                          </div>
                          <Field label="Link do vídeo ou material" required={false} value={forms.lesson.video_url} onChange={(v) => setForm("lesson", "video_url", v)} />
                          <Toggle label="Aula obrigatória" checked={forms.lesson.required} onChange={(v) => setForm("lesson", "required", v)} />
                          <button className="btn" disabled={!can("courses.manage_lessons") || saving}>
                            <Plus /> Adicionar aula
                          </button>
                        </form>
                        <Structure courseModules={courseModules} lessons={courseLessons} />
                      </div>
                    )}

                    {courseStep === "materials" && (
                      <MaterialForm
                        forms={forms}
                        setForm={setForm}
                        uploadMaterial={uploadMaterial}
                        data={data}
                        saving={saving}
                      />
                    )}

                    {courseStep === "assessment" && (
                      <div className="admin-stack">
                        <form className="admin-form compact" onSubmit={createQuiz}>
                          <Select label="Curso" value={forms.quiz.course_id} onChange={(v) => setForm("quiz", "course_id", v)} options={data.courses} />
                          <Field label="Título da avaliação" value={forms.quiz.title} onChange={(v) => setForm("quiz", "title", v)} />
                          <Field label="Nota mínima (%)" type="number" value={forms.quiz.passing_grade} onChange={(v) => setForm("quiz", "passing_grade", v)} />
                          <button className="btn" disabled={!can("courses.manage_assessments") || saving}>
                            <FileQuestion /> Criar avaliação
                          </button>
                        </form>
                        <form className="admin-form compact" onSubmit={addQuestion}>
                          <Select label="Avaliação" value={forms.question.quiz_id} onChange={(v) => setForm("question", "quiz_id", v)} options={data.quizzes} />
                          <Field label="Pergunta" area value={forms.question.question} onChange={(v) => setForm("question", "question", v)} />
                          <Field label="Respostas, uma por linha" area value={forms.question.options} onChange={(v) => setForm("question", "options", v)} />
                          <Field label="Resposta correta (começa em 0)" type="number" value={forms.question.correct} onChange={(v) => setForm("question", "correct", v)} />
                          <button className="btn" disabled={!can("courses.manage_assessments") || saving}>
                            <Plus /> Adicionar pergunta
                          </button>
                        </form>
                      </div>
                    )}

                    {courseStep === "certificate" && (
                      <form className="admin-form" onSubmit={saveCourse}>
                        <Toggle label="Gera certificado" checked={forms.course.certificate_enabled} onChange={(v) => setForm("course", "certificate_enabled", v)} />
                        <div className="form-row">
                          <Field label="Nota mínima para aprovação (%)" type="number" value={forms.course.passing_grade} onChange={(v) => setForm("course", "passing_grade", v)} />
                          <Field label="Presença mínima quando aplicável (%)" type="number" value={forms.course.attendance_minimum} onChange={(v) => setForm("course", "attendance_minimum", v)} />
                        </div>
                        <button className="btn" disabled={saving || !courseId}>
                          <Save /> Salvar regras de certificado
                        </button>
                      </form>
                    )}

                    {courseStep === "publication" && (
                      <div className="admin-actions-card">
                        <h3>{selectedCourse?.title || "Curso ainda não salvo"}</h3>
                        <p>Para publicar, o curso precisa ter título, categoria, instrutor, carga horária, pelo menos um módulo e uma aula.</p>
                        <div className="action-row">
                          <button className="btn" disabled={!courseId || !can("courses.publish")} onClick={() => publishCourse("published")}>
                            <ShieldCheck /> Publicar
                          </button>
                          <button className="btn ghost" disabled={!courseId || !can("courses.publish")} onClick={() => publishCourse("draft")}>
                            Manter rascunho
                          </button>
                          <button className="btn ghost danger" disabled={!courseId || !can("courses.deactivate")} onClick={() => deactivateCourse(courseId)}>
                            <Ban /> Desativar
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  <ResourceTable
                    title="Cursos cadastrados"
                    empty="Nenhum curso cadastrado ainda. Crie o primeiro curso da Okamed Academy."
                    items={data.courses}
                    columns={["Curso", "Status", "Conteúdo", "Ações"]}
                    render={(item) => [
                      <MainCell title={item.title} subtitle={`${item.category} · ${item.instructor}`} />,
                      <Status value={item.status} />,
                      `${item.module_count} módulos · ${item.lesson_count} aulas`,
                      <div className="row-actions">
                        <button className="icon-action" onClick={() => fillCourse(item)} title="Editar">
                          <Pencil />
                        </button>
                        <button className="icon-action" onClick={() => { fillCourse(item); setCourseStep("content"); }} title="Ver conteúdo">
                          <FileText />
                        </button>
                        <button className="icon-action danger" onClick={() => deactivateCourse(item.id)} title="Desativar">
                          <Trash2 />
                        </button>
                      </div>,
                    ]}
                  />
                </div>
              </section>
            )}

            {section === "trainings" && (
              <TrainingsSection
                data={data}
                forms={forms}
                setForm={setForm}
                saving={saving}
                trainingId={trainingId}
                selectedTraining={selectedTraining}
                fillTraining={fillTraining}
                saveTraining={saveTraining}
                changeTrainingStatus={changeTrainingStatus}
                enrollStudent={enrollStudent}
                removeEnrollment={removeEnrollment}
                trainingPanel={trainingPanel}
                setTrainingPanel={setTrainingPanel}
                can={can}
              />
            )}

            {section === "users" && (
              <UsersSection
                data={data}
                forms={forms}
                setForm={setForm}
                saving={saving}
                userId={userId}
                selectedUser={selectedUser}
                fillUser={fillUser}
                saveUser={saveUser}
                resetPassword={resetPassword}
                toggleUserStatus={toggleUserStatus}
                groupedPermissions={groupedPermissions}
                togglePermission={togglePermission}
                applyRoleDefaults={applyRoleDefaults}
                roleDefaults={roleDefaults}
                can={can}
              />
            )}

            {section === "permissions" && (
              <PermissionsMatrix
                groupedPermissions={groupedPermissions}
                roleDefaults={roleDefaults}
              />
            )}

            {section === "categories" && (
              <DirectorySection
                title="Categorias"
                text="Organize cursos e treinamentos por linhas de capacitação."
                form={
                  <form className="admin-form" onSubmit={saveCategory}>
                    <Field label="Nome" value={forms.category.name} onChange={(v) => setForm("category", "name", v)} />
                    <Field label="Identificador" required={false} value={forms.category.slug} onChange={(v) => setForm("category", "slug", v)} />
                    <Toggle label="Categoria ativa" checked={forms.category.active} onChange={(v) => setForm("category", "active", v)} />
                    <button className="btn" disabled={saving}>
                      <Save /> {categoryId ? "Atualizar categoria" : "Criar categoria"}
                    </button>
                  </form>
                }
                table={
                  <ResourceTable
                    title="Categorias cadastradas"
                    items={data.categories}
                    columns={["Categoria", "Status", "Ações"]}
                    render={(item) => [
                      <MainCell title={item.name} subtitle={item.slug} />,
                      item.active ? "Ativa" : "Inativa",
                      <button className="icon-action" onClick={() => fillCategory(item)} title="Editar">
                        <Pencil />
                      </button>,
                    ]}
                  />
                }
              />
            )}

            {section === "companies" && (
              <DirectorySection
                title="Empresas/Hospitais"
                text="Cadastre instituições e acompanhe colaboradores vinculados."
                form={
                  <form className="admin-form" onSubmit={saveCompany}>
                    <Field label="Empresa ou hospital" value={forms.company.name} onChange={(v) => setForm("company", "name", v)} />
                    <Field label="CNPJ" required={false} value={forms.company.cnpj} onChange={(v) => setForm("company", "cnpj", v)} />
                    <Toggle label="Cadastro ativo" checked={forms.company.active} onChange={(v) => setForm("company", "active", v)} />
                    <button className="btn" disabled={saving}>
                      <Save /> {companyId ? "Atualizar empresa" : "Criar empresa"}
                    </button>
                  </form>
                }
                table={
                  <ResourceTable
                    title="Empresas cadastradas"
                    items={data.companies}
                    columns={["Empresa", "Colaboradores", "Status", "Ações"]}
                    render={(item) => [
                      <MainCell title={item.name} subtitle={item.cnpj || "CNPJ não informado"} />,
                      item.collaborators || 0,
                      item.active ? "Ativa" : "Inativa",
                      <button className="icon-action" onClick={() => fillCompany(item)} title="Editar">
                        <Pencil />
                      </button>,
                    ]}
                  />
                }
              />
            )}

            {section === "certificates" && (
              <ResourceTable
                title="Certificados"
                empty="Nenhum certificado emitido até o momento."
                items={data.certificates}
                columns={["Aluno", "Origem", "Emissão", "Status", "Ações"]}
                render={(item) => [
                  <MainCell title={item.student} subtitle={item.email} />,
                  item.title,
                  dateTime(item.issued_at),
                  item.revoked_at ? "Cancelado" : "Válido",
                  <button
                    className="icon-action danger"
                    disabled={Boolean(item.revoked_at) || !can("certificates.cancel")}
                    onClick={() => cancelCertificate(item.id)}
                    title="Cancelar certificado"
                  >
                    <Ban />
                  </button>,
                ]}
              />
            )}

            {section === "reports" && <ReportsSection data={data} />}

            {section === "settings" && <SettingsSection data={data} />}
          </main>
        </div>
        <Toast message={message} onClose={() => setMessage("")} />
      </div>
    </AppShell>
  );
}

function DashboardSection({ data, setSection }) {
  const stats = [
    ["Usuários ativos", data.reports.active_users, Users],
    ["Cursos publicados", data.reports.published_courses, BookOpen],
    ["Treinamentos ativos", data.reports.scheduled_trainings, CalendarDays],
    ["Certificados válidos", data.reports.certificates, Award],
  ];
  return (
    <section className="admin-section">
      <div className="admin-stat-grid">
        {stats.map(([label, value, Icon]) => (
          <article key={label}>
            <span><Icon /></span>
            <div>
              <strong>{value}</strong>
              <small>{label}</small>
            </div>
          </article>
        ))}
      </div>
      <div className="admin-quick-grid">
        {[
          ["Cursos", "Criar e publicar conteúdos completos.", "courses", BookOpen],
          ["Treinamentos", "Programar capacitações ao vivo.", "trainings", CalendarDays],
          ["Usuários", "Cadastrar acessos e permissões.", "users", Users],
          ["Relatórios", "Acompanhar indicadores reais.", "reports", BarChart3],
        ].map(([title, text, id, Icon]) => (
          <button key={id} className="admin-quick" onClick={() => setSection(id)}>
            <Icon />
            <strong>{title}</strong>
            <span>{text}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

function TrainingsSection(props) {
  const {
    data,
    forms,
    setForm,
    saving,
    trainingId,
    selectedTraining,
    fillTraining,
    saveTraining,
    changeTrainingStatus,
    enrollStudent,
    removeEnrollment,
    trainingPanel,
    setTrainingPanel,
    can,
  } = props;
  const enrollments = (data.training_enrollments || []).filter(
    (item) => item.training_id === Number(trainingId) && item.status === "enrolled",
  );
  const attendance = (data.attendance || []).filter(
    (item) => item.training_id === Number(trainingId),
  );
  return (
    <section className="admin-section">
      <SectionHead
        title="Treinamentos"
        text="Programe, edite, inicie, encerre e acompanhe inscrições e presença."
      />
      <div className="admin-two-col">
        <div className="admin-card">
          <form className="admin-form" onSubmit={saveTraining}>
            <Field label="Título" value={forms.training.title} onChange={(v) => setForm("training", "title", v)} />
            <Field label="Descrição" area value={forms.training.description} onChange={(v) => setForm("training", "description", v)} />
            <div className="form-row">
              <Select label="Curso vinculado" required={false} value={forms.training.course_id} onChange={(v) => setForm("training", "course_id", v)} options={data.courses} />
              <Select label="Categoria" value={forms.training.category_id} onChange={(v) => setForm("training", "category_id", v)} options={data.categories} />
            </div>
            <div className="form-row">
              <Select label="Instrutor responsável" value={forms.training.instructor_id} onChange={(v) => setForm("training", "instructor_id", v)} options={data.instructors} />
              <SelectPairs label="Área de atuação" value={forms.training.practice_area} onChange={(v) => setForm("training", "practice_area", v)} options={practiceAreas} />
            </div>
            <div className="form-row">
              <Field label="Início" type="datetime-local" value={forms.training.starts_at} onChange={(v) => setForm("training", "starts_at", v)} />
              <Field label="Término" type="datetime-local" required={false} value={forms.training.ends_at} onChange={(v) => setForm("training", "ends_at", v)} />
            </div>
            <div className="form-row">
              <Field label="Carga horária em minutos" type="number" value={forms.training.duration} onChange={(v) => setForm("training", "duration", v)} />
              <Field label="Limite de participantes" type="number" required={false} value={forms.training.capacity} onChange={(v) => setForm("training", "capacity", v)} />
            </div>
            <div className="form-row">
              <Field label="Presença mínima para certificado (%)" type="number" value={forms.training.attendance_minimum} onChange={(v) => setForm("training", "attendance_minimum", v)} />
              <Field label="Público-alvo" value={forms.training.audience} onChange={(v) => setForm("training", "audience", v)} />
            </div>
            <Field label="Sala externa ou provedor" required={false} value={forms.training.provider} onChange={(v) => setForm("training", "provider", v)} />
            <button className="btn" disabled={saving || !can(trainingId ? "trainings.edit" : "trainings.create")}>
              <Save /> {trainingId ? "Salvar treinamento" : "Programar treinamento"}
            </button>
          </form>

          {selectedTraining && (
            <div className="admin-actions-card">
              <h3>Sala {selectedTraining.room_code}</h3>
              <p>Status atual: {selectedTraining.status}</p>
              <div className="action-row">
                <button className="btn" disabled={!can("trainings.start")} onClick={() => changeTrainingStatus(selectedTraining.id, "live")}>
                  <Play /> Iniciar treinamento
                </button>
                <button className="btn ghost" disabled={!can("trainings.end")} onClick={() => changeTrainingStatus(selectedTraining.id, "ended")}>
                  Encerrar treinamento
                </button>
                <button className="btn ghost danger" disabled={!can("trainings.cancel")} onClick={() => changeTrainingStatus(selectedTraining.id, "cancelled")}>
                  <Ban /> Cancelar
                </button>
              </div>
            </div>
          )}

          {selectedTraining && (
            <div className="admin-card flat">
              <div className="segmented">
                {["inscritos", "presenca", "relatorio"].map((item) => (
                  <button key={item} className={trainingPanel === item ? "active" : ""} onClick={() => setTrainingPanel(item)}>
                    {item}
                  </button>
                ))}
              </div>
              {trainingPanel === "inscritos" && (
                <>
                  <form className="admin-form compact" onSubmit={enrollStudent}>
                    <Select label="Adicionar aluno" value={forms.enrollment.user_id} onChange={(v) => setForm("enrollment", "user_id", v)} options={data.students} />
                    <button className="btn" disabled={!can("trainings.manage_enrollments")}>
                      <UserPlus /> Adicionar aluno
                    </button>
                  </form>
                  <MiniList
                    empty="Nenhum inscrito neste treinamento."
                    items={enrollments}
                    render={(item) => (
                      <>
                        <MainCell title={item.user} subtitle={item.email} />
                        <button className="icon-action danger" onClick={() => removeEnrollment(item.training_id, item.user_id)}>
                          <Trash2 />
                        </button>
                      </>
                    )}
                  />
                </>
              )}
              {trainingPanel === "presenca" && (
                <MiniList
                  empty="Nenhuma presença registrada."
                  items={attendance}
                  render={(item) => (
                    <>
                      <MainCell title={item.user} subtitle={`${item.minutes || 0} minutos · ${item.percentage || 0}%`} />
                      <span className="pill">{item.qualified ? "Certificado" : "Sem certificado"}</span>
                    </>
                  )}
                />
              )}
              {trainingPanel === "relatorio" && (
                <div className="report-card">
                  <strong>{enrollments.length}</strong><span>inscritos</span>
                  <strong>{attendance.length}</strong><span>presenças registradas</span>
                  <strong>{attendance.filter((item) => item.qualified).length}</strong><span>aptos a certificado</span>
                </div>
              )}
            </div>
          )}
        </div>

        <ResourceTable
          title="Treinamentos programados"
          empty="Nenhum treinamento programado. Programe uma nova capacitação ao vivo."
          items={data.trainings}
          columns={["Treinamento", "Data", "Inscritos", "Ações"]}
          render={(item) => [
            <MainCell title={item.title} subtitle={`${item.category} · ${item.instructor}`} />,
            item.starts_at ? dateTime(item.starts_at) : "Sem data",
            `${item.enrollment_count || 0} inscritos`,
            <div className="row-actions">
              <button className="icon-action" onClick={() => fillTraining(item)} title="Editar">
                <Pencil />
              </button>
              <button className="icon-action" onClick={() => { fillTraining(item); setTrainingPanel("presenca"); }} title="Ver presença">
                <ClipboardList />
              </button>
              <button className="icon-action" onClick={() => { fillTraining(item); setTrainingPanel("relatorio"); }} title="Gerar relatório">
                <BarChart3 />
              </button>
            </div>,
          ]}
        />
      </div>
    </section>
  );
}

function UsersSection(props) {
  const {
    data,
    forms,
    setForm,
    saving,
    userId,
    selectedUser,
    fillUser,
    saveUser,
    resetPassword,
    toggleUserStatus,
    groupedPermissions,
    togglePermission,
    applyRoleDefaults,
    roleDefaults,
    can,
  } = props;
  return (
    <section className="admin-section">
      <SectionHead title="Usuários" text="Crie acessos, vincule empresas e personalize permissões por usuário." />
      <div className="admin-two-col">
        <form className="admin-card admin-form" onSubmit={saveUser}>
          <div className="form-row">
            <Field label="Nome completo" value={forms.user.name} onChange={(v) => setForm("user", "name", v)} />
            <Field label="E-mail" type="email" value={forms.user.email} onChange={(v) => setForm("user", "email", v)} />
          </div>
          <div className="form-row">
            <Field label="Senha temporária" type="password" required={!userId} value={forms.user.password} onChange={(v) => setForm("user", "password", v)} />
            <Field label="Telefone" required={false} value={forms.user.phone} onChange={(v) => setForm("user", "phone", v)} />
          </div>
          <div className="form-row">
            <SelectPairs
              label="Perfil principal"
              value={forms.user.role}
              onChange={(v) => applyRoleDefaults(v)}
              options={Object.entries(roleLabels)}
            />
            <Select label="Empresa/Hospital" required={false} value={forms.user.company_id} onChange={(v) => setForm("user", "company_id", v)} options={data.companies} />
          </div>
          <div className="form-row">
            <Field label="Cargo/Função" required={false} value={forms.user.position} onChange={(v) => setForm("user", "position", v)} />
            <SelectPairs label="Área de atuação" value={forms.user.practice_area} onChange={(v) => setForm("user", "practice_area", v)} options={practiceAreas} />
          </div>
          <Toggle label="Usuário ativo" checked={forms.user.active} onChange={(v) => setForm("user", "active", v)} />
          <PermissionsEditor
            groupedPermissions={groupedPermissions}
            selected={forms.user.permissions}
            togglePermission={togglePermission}
            setAll={(permissions) => setForm("user", "permissions", permissions)}
            defaults={roleDefaults[forms.user.role] || []}
          />
          <button className="btn" disabled={saving || !can(userId ? "users.edit" : "users.create")}>
            <Save /> {userId ? "Salvar usuário" : "Novo usuário"}
          </button>
        </form>

        <ResourceTable
          title="Usuários cadastrados"
          empty="Nenhum usuário encontrado. Cadastre usuários para liberar acesso à plataforma."
          items={data.users}
          columns={["Usuário", "Perfil", "Status", "Ações"]}
          render={(item) => [
            <MainCell title={item.name} subtitle={item.email} />,
            roleLabels[item.role],
            item.active ? "Ativo" : "Inativo",
            <div className="row-actions">
              <button className="icon-action" onClick={() => fillUser(item)} title="Editar">
                <Pencil />
              </button>
              <button className="icon-action" onClick={() => fillUser(item)} title="Permissões">
                <KeyRound />
              </button>
              <button className="icon-action" disabled={!can("users.reset_password")} onClick={() => resetPassword(item.id)} title="Redefinir senha">
                <RotateCcw />
              </button>
              <button className="icon-action danger" disabled={!can("users.deactivate")} onClick={() => toggleUserStatus(item)} title={item.active ? "Desativar" : "Ativar"}>
                <Ban />
              </button>
            </div>,
          ]}
        />
      </div>
      {selectedUser && <p className="admin-hint">Editando {selectedUser.name}. As permissões marcadas substituem o padrão do perfil.</p>}
    </section>
  );
}

function PermissionsMatrix({ groupedPermissions, roleDefaults }) {
  return (
    <section className="admin-section">
      <SectionHead title="Permissões" text="Matriz de permissões usada por perfis base e personalizações individuais." />
      <div className="permissions-matrix">
        {Object.entries(groupedPermissions).map(([area, permissions]) => (
          <article key={area}>
            <h3>{area}</h3>
            {permissions.map((permission) => (
              <div key={permission.permission_key}>
                <span>{permission.label}</span>
                {Object.keys(roleLabels).map((role) => (
                  <i key={role} className={(roleDefaults[role] || []).includes(permission.permission_key) ? "on" : ""}>
                    {roleLabels[role]}
                  </i>
                ))}
              </div>
            ))}
          </article>
        ))}
      </div>
    </section>
  );
}

function ReportsSection({ data }) {
  return (
    <section className="admin-section">
      <SectionHead title="Relatórios" text="Indicadores preparados para dados reais de cursos, treinamentos, presença e certificados." />
      <div className="admin-stat-grid">
        <article><span><Users /></span><div><strong>{data.reports.enrollments}</strong><small>Alunos inscritos em cursos</small></div></article>
        <article><span><CalendarDays /></span><div><strong>{data.reports.attendance_records}</strong><small>Presenças registradas</small></div></article>
        <article><span><Award /></span><div><strong>{data.reports.certificates}</strong><small>Certificados emitidos</small></div></article>
        <article><span><BookOpen /></span><div><strong>{data.reports.published_courses}</strong><small>Cursos publicados</small></div></article>
      </div>
      <ResourceTable
        title="Pagamentos registrados"
        empty="Nenhum pagamento registrado."
        items={data.payments}
        columns={["Cliente", "Valor", "Status", "Data"]}
        render={(item) => [
          item.customer,
          money(item.amount),
          item.payment_status,
          dateTime(item.created_at),
        ]}
      />
    </section>
  );
}

function SettingsSection({ data }) {
  return (
    <section className="admin-section">
      <SectionHead title="Configurações" text="Resumo operacional do ambiente atual." />
      <div className="settings-grid">
        <Info label="Pagamento" value={data.settings.payment_provider || "Não configurado"} />
        <Info label="Storage" value={data.settings.storage_provider} />
        <Info label="Upload máximo" value={`${data.settings.max_upload_mb} MB`} />
        <Info label="Origens permitidas" value={data.settings.allowed_origins.join(", ")} />
      </div>
    </section>
  );
}

function DirectorySection({ title, text, form, table }) {
  return (
    <section className="admin-section">
      <SectionHead title={title} text={text} />
      <div className="admin-two-col">
        <div className="admin-card">{form}</div>
        {table}
      </div>
    </section>
  );
}

function MaterialForm({ forms, setForm, uploadMaterial, data, saving }) {
  return (
    <form className="admin-form" onSubmit={uploadMaterial}>
      <div className="form-row">
        <Select label="Curso" required={false} value={forms.material.course_id} onChange={(v) => setForm("material", "course_id", v)} options={data.courses} />
        <Select label="Treinamento" required={false} value={forms.material.live_training_id} onChange={(v) => setForm("material", "live_training_id", v)} options={data.trainings} />
      </div>
      <Field label="Título do material" value={forms.material.title} onChange={(v) => setForm("material", "title", v)} />
      <label>
        Arquivo
        <input type="file" accept=".pdf,image/*,video/mp4,video/webm" onChange={(e) => setForm("material", "file", e.target.files?.[0] || null)} />
      </label>
      <button className="btn" disabled={saving}>
        <Upload /> Enviar material
      </button>
    </form>
  );
}

function PermissionsEditor({ groupedPermissions, selected, togglePermission, setAll, defaults }) {
  const all = Object.values(groupedPermissions).flat().map((item) => item.permission_key);
  const selectedSet = new Set(selected || []);
  return (
    <div className="permission-editor">
      <div className="permission-tools">
        <button type="button" onClick={() => setAll(all)}><CheckSquare /> Selecionar todas</button>
        <button type="button" onClick={() => setAll([])}><Square /> Limpar permissões</button>
        <button type="button" onClick={() => setAll(defaults)}><RotateCcw /> Aplicar padrão do perfil</button>
      </div>
      {Object.entries(groupedPermissions).map(([area, permissions]) => (
        <fieldset key={area}>
          <legend>{area}</legend>
          {permissions.map((permission) => (
            <label key={permission.permission_key} className="check-line">
              <input
                type="checkbox"
                checked={selectedSet.has(permission.permission_key)}
                onChange={() => togglePermission(permission.permission_key)}
              />
              <span>{permission.label}</span>
            </label>
          ))}
        </fieldset>
      ))}
    </div>
  );
}

function Structure({ courseModules, lessons }) {
  if (!courseModules.length)
    return <Empty title="Nenhum módulo criado">Crie o primeiro módulo para organizar as aulas do curso.</Empty>;
  return (
    <div className="structure-list">
      {courseModules.map((module) => (
        <article key={module.id}>
          <h3>{module.position}. {module.title}</h3>
          {(lessons.filter((lesson) => lesson.module_id === module.id)).map((lesson) => (
            <p key={lesson.id}>
              <span>{lesson.position}</span>
              <strong>{lesson.title}</strong>
              <small>{lesson.lesson_type} · {lesson.required ? "Obrigatória" : "Opcional"}</small>
            </p>
          ))}
        </article>
      ))}
    </div>
  );
}

function ResourceTable({ title, items = [], columns, render, empty }) {
  return (
    <section className="admin-card resource-table">
      <h2>{title}</h2>
      {items.length ? (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>{columns.map((column) => <th key={column}>{column}</th>)}</tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  {render(item).map((cell, index) => (
                    <td key={`${item.id}-${index}`}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty title={empty || "Nenhum registro encontrado."}>Os dados aparecerão aqui após o cadastro.</Empty>
      )}
    </section>
  );
}

function MiniList({ items, render, empty }) {
  if (!items.length) return <Empty title={empty}>Use as ações disponíveis para atualizar esta lista.</Empty>;
  return (
    <div className="mini-list">
      {items.map((item) => (
        <article key={item.id}>{render(item)}</article>
      ))}
    </div>
  );
}

function SectionHead({ title, text, action }) {
  return (
    <div className="admin-section-head">
      <div>
        <h2>{title}</h2>
        <p>{text}</p>
      </div>
      {action}
    </div>
  );
}

function MainCell({ title, subtitle }) {
  return (
    <div className="main-cell">
      <strong>{title}</strong>
      {subtitle && <small>{subtitle}</small>}
    </div>
  );
}

function Status({ value }) {
  return <span className={`status ${value}`}>{value}</span>;
}

function Info({ label, value }) {
  return (
    <article className="info-card">
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  );
}

function Field({ label, value, onChange, type = "text", area = false, required = true }) {
  return (
    <label>
      {label}
      {area ? (
        <textarea required={required} value={value || ""} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input required={required} type={type} value={value ?? ""} onChange={(e) => onChange(e.target.value)} />
      )}
    </label>
  );
}

function Select({ label, value, onChange, options = [], required = true }) {
  return (
    <label>
      {label}
      <select required={required} value={value || ""} onChange={(e) => onChange(e.target.value)}>
        <option value="">Selecione</option>
        {options.map((item) => (
          <option key={item.id} value={item.id}>
            {item.name || item.title}
          </option>
        ))}
      </select>
    </label>
  );
}

function SelectPairs({ label, value, onChange, options = [] }) {
  return (
    <label>
      {label}
      <select value={value || ""} onChange={(e) => onChange(e.target.value)}>
        {options.map(([id, labelText]) => (
          <option key={id} value={id}>
            {labelText}
          </option>
        ))}
      </select>
    </label>
  );
}

function Toggle({ label, checked, onChange }) {
  return (
    <label className="toggle-line">
      <input type="checkbox" checked={Boolean(checked)} onChange={(e) => onChange(e.target.checked)} />
      <span>{label}</span>
    </label>
  );
}

function normalizeCoursePayload(value) {
  return {
    ...value,
    category_id: value.category_id ? Number(value.category_id) : null,
    instructor_id: value.instructor_id ? Number(value.instructor_id) : null,
    duration: Number(value.duration) || 1,
    price: Number(value.price) || 0,
    passing_grade: Number(value.passing_grade) || 70,
    attendance_minimum: Number(value.attendance_minimum) || 0,
  };
}

function normalizeTrainingPayload(value) {
  return {
    ...value,
    course_id: value.course_id ? Number(value.course_id) : null,
    category_id: value.category_id ? Number(value.category_id) : null,
    instructor_id: value.instructor_id ? Number(value.instructor_id) : null,
    duration: Number(value.duration) || 60,
    capacity: value.capacity ? Number(value.capacity) : null,
    attendance_minimum: Number(value.attendance_minimum) || 75,
  };
}

function normalizeUserPayload(value) {
  return {
    ...value,
    company_id: value.company_id ? Number(value.company_id) : null,
    permissions: value.permissions || [],
  };
}

function toDateTimeLocal(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

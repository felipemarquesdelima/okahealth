import { useEffect, useState } from "react";
import {
  Building2,
  BookOpen,
  CalendarDays,
  DollarSign,
  FolderPlus,
  Layers3,
  Pencil,
  Trash2,
  Upload,
  Users,
} from "lucide-react";
import { api } from "../api";
import { AppShell, Empty, Loader, PageHead, Toast, money } from "../components";

const initial = {
  category: { name: "" },
  company: { name: "", cnpj: "" },
  user: {
    name: "",
    email: "",
    password: "",
    role: "instructor",
    company_id: "",
  },
  course: {
    title: "",
    description: "",
    category_id: "",
    instructor_id: "",
    audience: "",
    duration: 1,
    price: 0,
    status: "draft",
    certificate_enabled: true,
  },
  module: { course_id: "", title: "" },
  lesson: { module_id: "", title: "", duration: 15, video_url: "" },
  quiz: { course_id: "", title: "Avaliação final", passing_grade: 70 },
  question: { quiz_id: "", question: "", options: "", correct: 0 },
  training: {
    title: "",
    description: "",
    category_id: "",
    instructor_id: "",
    starts_at: "",
    duration: 60,
    status: "scheduled",
    audience: "",
    provider: "",
  },
  material: { course_id: "", title: "", file: null },
};

export function AdminManage() {
  const [data, setData] = useState(null),
    [tab, setTab] = useState("courses"),
    [forms, setForms] = useState(initial),
    [message, setMessage] = useState(""),
    [error, setError] = useState(""),
    [saving, setSaving] = useState(false),
    [editingCourse, setEditingCourse] = useState(null);
  const load = () =>
    api("/admin/bootstrap")
      .then(setData)
      .catch((e) => setError(e.message));
  useEffect(load, []);
  const set = (name, key, value) =>
    setForms((current) => ({
      ...current,
      [name]: { ...current[name], [key]: value },
    }));
  async function submit(name, path, payload = forms[name]) {
    setSaving(true);
    setError("");
    try {
      const result = await api(path, {
        method: "POST",
        body: JSON.stringify(payload),
      });
      setMessage(result.message);
      setForms((current) => ({ ...current, [name]: initial[name] }));
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }
  async function uploadMaterial(e) {
    e.preventDefault();
    const value = forms.material;
    if (!value.file) return setError("Selecione um arquivo.");
    setSaving(true);
    try {
      const body = new FormData();
      body.append("file", value.file);
      const uploaded = await api("/uploads", { method: "POST", body });
      const result = await api("/admin/materials", {
        method: "POST",
        body: JSON.stringify({
          course_id: value.course_id,
          title: value.title,
          file_url: uploaded.url,
          mime_type: uploaded.mime_type,
          size: uploaded.size,
        }),
      });
      setMessage(result.message);
      setForms((current) => ({ ...current, material: initial.material }));
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }
  async function saveCourse() {
    setSaving(true);
    setError("");
    try {
      const result = await api(
        editingCourse ? `/admin/courses/${editingCourse}` : "/admin/courses",
        {
          method: editingCourse ? "PATCH" : "POST",
          body: JSON.stringify(forms.course),
        },
      );
      setMessage(result.message);
      setEditingCourse(null);
      setForms((current) => ({ ...current, course: initial.course }));
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }
  function editCourse(course) {
    setEditingCourse(course.id);
    setForms((current) => ({
      ...current,
      course: {
        title: course.title,
        description: course.description,
        category_id: course.category_id,
        instructor_id: course.instructor_id,
        audience: course.audience,
        duration: course.duration,
        price: course.price,
        status: course.status,
        certificate_enabled: Boolean(course.certificate_enabled),
      },
    }));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  async function deactivateCourse(id) {
    if (!window.confirm("Deseja desativar este curso?")) return;
    try {
      const result = await api(`/admin/courses/${id}`, { method: "DELETE" });
      setMessage(result.message);
      await load();
    } catch (e) {
      setError(e.message);
    }
  }
  if (!data)
    return (
      <AppShell>
        <Loader />
      </AppShell>
    );
  const tabs = [
    ["courses", "Cursos", BookOpen],
    ["people", "Pessoas", Users],
    ["companies", "Empresas", Building2],
    ["live", "Ao vivo", CalendarDays],
    ["payments", "Pagamentos", DollarSign],
  ];
  return (
    <AppShell>
      <div className="app-page">
        <PageHead eyebrow="Configuração inicial" title="Gestão da plataforma">
          Cadastre e publique os recursos reais da Okamed Academy.
        </PageHead>
        <div className="manage-tabs">
          {tabs.map(([id, label, Icon]) => (
            <button
              key={id}
              className={tab === id ? "active" : ""}
              onClick={() => setTab(id)}
            >
              <Icon />
              {label}
            </button>
          ))}
        </div>
        {error && <div className="alert error">{error}</div>}
        {tab === "courses" && (
          <div className="manage-grid">
            <section className="manage-card">
              <h2>
                <FolderPlus />
                Nova categoria
              </h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submit("category", "/admin/categories");
                }}
              >
                <Field
                  label="Nome"
                  value={forms.category.name}
                  onChange={(v) => set("category", "name", v)}
                />
                <Submit saving={saving}>Criar categoria</Submit>
              </form>
              <h2>
                <BookOpen />
                {editingCourse ? "Editar curso" : "Novo curso"}
              </h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  saveCourse();
                }}
              >
                <Field
                  label="Título"
                  value={forms.course.title}
                  onChange={(v) => set("course", "title", v)}
                />
                <Field
                  label="Descrição"
                  area
                  value={forms.course.description}
                  onChange={(v) => set("course", "description", v)}
                />
                <Select
                  label="Categoria"
                  value={forms.course.category_id}
                  onChange={(v) => set("course", "category_id", v)}
                  options={data.categories}
                />
                <Select
                  label="Instrutor"
                  value={forms.course.instructor_id}
                  onChange={(v) => set("course", "instructor_id", v)}
                  options={data.instructors}
                />
                <Field
                  label="Público-alvo"
                  value={forms.course.audience}
                  onChange={(v) => set("course", "audience", v)}
                />
                <div className="form-row">
                  <Field
                    label="Carga horária"
                    type="number"
                    value={forms.course.duration}
                    onChange={(v) => set("course", "duration", v)}
                  />
                  <Field
                    label="Preço"
                    type="number"
                    value={forms.course.price}
                    onChange={(v) => set("course", "price", v)}
                  />
                </div>
                <label>
                  Status
                  <select
                    value={forms.course.status}
                    onChange={(e) => set("course", "status", e.target.value)}
                  >
                    <option value="draft">Rascunho</option>
                    <option value="pending">Em revisão</option>
                    <option value="approved">Aprovado</option>
                    <option value="published">Publicado</option>
                  </select>
                </label>
                <Submit saving={saving}>
                  {editingCourse ? "Atualizar curso" : "Salvar curso"}
                </Submit>
                {editingCourse && (
                  <button
                    type="button"
                    className="btn ghost"
                    onClick={() => {
                      setEditingCourse(null);
                      setForms((current) => ({
                        ...current,
                        course: initial.course,
                      }));
                    }}
                  >
                    Cancelar edição
                  </button>
                )}
              </form>
            </section>
            <section className="manage-card">
              <h2>
                <Layers3 />
                Estrutura do curso
              </h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submit(
                    "module",
                    `/admin/courses/${forms.module.course_id}/modules`,
                    { title: forms.module.title },
                  );
                }}
              >
                <Select
                  label="Curso"
                  value={forms.module.course_id}
                  onChange={(v) => set("module", "course_id", v)}
                  options={data.courses}
                />
                <Field
                  label="Título do módulo"
                  value={forms.module.title}
                  onChange={(v) => set("module", "title", v)}
                />
                <Submit saving={saving}>Adicionar módulo</Submit>
              </form>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submit(
                    "lesson",
                    `/admin/modules/${forms.lesson.module_id}/lessons`,
                    forms.lesson,
                  );
                }}
              >
                <Select
                  label="Módulo"
                  value={forms.lesson.module_id}
                  onChange={(v) => set("lesson", "module_id", v)}
                  options={data.modules}
                />
                <Field
                  label="Título da aula"
                  value={forms.lesson.title}
                  onChange={(v) => set("lesson", "title", v)}
                />
                <Field
                  label="Duração em minutos"
                  type="number"
                  value={forms.lesson.duration}
                  onChange={(v) => set("lesson", "duration", v)}
                />
                <Field
                  label="URL do vídeo"
                  required={false}
                  value={forms.lesson.video_url}
                  onChange={(v) => set("lesson", "video_url", v)}
                />
                <Submit saving={saving}>Adicionar aula</Submit>
              </form>
              <h2>
                <FolderPlus />
                Avaliação
              </h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submit(
                    "quiz",
                    `/admin/courses/${forms.quiz.course_id}/quiz`,
                    forms.quiz,
                  );
                }}
              >
                <Select
                  label="Curso"
                  value={forms.quiz.course_id}
                  onChange={(v) => set("quiz", "course_id", v)}
                  options={data.courses}
                />
                <Field
                  label="Título da avaliação"
                  value={forms.quiz.title}
                  onChange={(v) => set("quiz", "title", v)}
                />
                <Field
                  label="Nota mínima (%)"
                  type="number"
                  value={forms.quiz.passing_grade}
                  onChange={(v) => set("quiz", "passing_grade", v)}
                />
                <Submit saving={saving}>Criar avaliação</Submit>
              </form>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submit(
                    "question",
                    "/admin/quizzes/" + forms.question.quiz_id + "/questions",
                    {
                      question: forms.question.question,
                      options: forms.question.options.split("\n"),
                      correct: Number(forms.question.correct),
                    },
                  );
                }}
              >
                <Select
                  label="Avaliação"
                  value={forms.question.quiz_id}
                  onChange={(v) => set("question", "quiz_id", v)}
                  options={data.quizzes}
                />
                <Field
                  label="Pergunta"
                  area
                  value={forms.question.question}
                  onChange={(v) => set("question", "question", v)}
                />
                <Field
                  label="Alternativas (uma por linha)"
                  area
                  value={forms.question.options}
                  onChange={(v) => set("question", "options", v)}
                />
                <Field
                  label="Índice da resposta correta (começa em 0)"
                  type="number"
                  value={forms.question.correct}
                  onChange={(v) => set("question", "correct", v)}
                />
                <Submit saving={saving}>Adicionar questão</Submit>
              </form>
              <h2>
                <Upload />
                Material de apoio
              </h2>
              <form onSubmit={uploadMaterial}>
                <Select
                  label="Curso"
                  value={forms.material.course_id}
                  onChange={(v) => set("material", "course_id", v)}
                  options={data.courses}
                />
                <Field
                  label="Título"
                  value={forms.material.title}
                  onChange={(v) => set("material", "title", v)}
                />
                <label>
                  Arquivo
                  <input
                    type="file"
                    accept=".pdf,image/*,video/mp4,video/webm"
                    onChange={(e) => set("material", "file", e.target.files[0])}
                  />
                </label>
                <Submit saving={saving}>Enviar material</Submit>
              </form>
            </section>
            <ResourceList
              title="Cursos cadastrados"
              items={data.courses}
              render={(item) => (
                <>
                  <div>
                    <strong>{item.title}</strong>
                    <small>
                      {item.category} · {item.instructor}
                    </small>
                  </div>
                  <span className="pill">{item.status}</span>
                  <b>{money(item.price)}</b>
                  <button
                    className="icon-action"
                    onClick={() => editCourse(item)}
                    aria-label="Editar curso"
                  >
                    <Pencil />
                  </button>
                  <button
                    className="icon-action danger"
                    onClick={() => deactivateCourse(item.id)}
                    aria-label="Desativar curso"
                  >
                    <Trash2 />
                  </button>
                </>
              )}
            />
          </div>
        )}
        {tab === "people" && (
          <div className="manage-grid">
            <section className="manage-card">
              <h2>
                <Users />
                Novo usuário
              </h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submit("user", "/admin/users");
                }}
              >
                <Field
                  label="Nome"
                  value={forms.user.name}
                  onChange={(v) => set("user", "name", v)}
                />
                <Field
                  label="E-mail"
                  type="email"
                  value={forms.user.email}
                  onChange={(v) => set("user", "email", v)}
                />
                <Field
                  label="Senha inicial"
                  type="password"
                  value={forms.user.password}
                  onChange={(v) => set("user", "password", v)}
                />
                <label>
                  Perfil
                  <select
                    value={forms.user.role}
                    onChange={(e) => set("user", "role", e.target.value)}
                  >
                    <option value="instructor">Instrutor</option>
                    <option value="student">Aluno</option>
                    <option value="company">Empresa/Hospital</option>
                    <option value="admin">Administrador</option>
                  </select>
                </label>
                {forms.user.role === "company" && (
                  <Select
                    label="Empresa"
                    value={forms.user.company_id}
                    onChange={(v) => set("user", "company_id", v)}
                    options={data.companies}
                  />
                )}
                <Submit saving={saving}>Criar usuário</Submit>
              </form>
            </section>
            <ResourceList
              title="Usuários"
              items={data.users}
              empty="Nenhum usuário cadastrado."
              render={(item) => (
                <>
                  <div>
                    <strong>{item.name}</strong>
                    <small>{item.email}</small>
                  </div>
                  <span className="pill">{item.role}</span>
                </>
              )}
            />
          </div>
        )}
        {tab === "companies" && (
          <div className="manage-grid">
            <section className="manage-card">
              <h2>
                <Building2 />
                Nova empresa ou hospital
              </h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submit("company", "/admin/companies");
                }}
              >
                <Field
                  label="Razão social / nome"
                  value={forms.company.name}
                  onChange={(v) => set("company", "name", v)}
                />
                <Field
                  label="CNPJ"
                  required={false}
                  value={forms.company.cnpj}
                  onChange={(v) => set("company", "cnpj", v)}
                />
                <Submit saving={saving}>Cadastrar empresa</Submit>
              </form>
            </section>
            <ResourceList
              title="Empresas cadastradas"
              items={data.companies}
              empty="Nenhuma empresa cadastrada."
              render={(item) => (
                <div>
                  <strong>{item.name}</strong>
                  <small>{item.cnpj || "CNPJ não informado"}</small>
                </div>
              )}
            />
          </div>
        )}
        {tab === "live" && (
          <div className="manage-grid">
            <section className="manage-card">
              <h2>
                <CalendarDays />
                Novo treinamento ao vivo
              </h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submit("training", "/admin/trainings");
                }}
              >
                <Field
                  label="Título"
                  value={forms.training.title}
                  onChange={(v) => set("training", "title", v)}
                />
                <Field
                  label="Descrição"
                  area
                  value={forms.training.description}
                  onChange={(v) => set("training", "description", v)}
                />
                <Select
                  label="Categoria"
                  value={forms.training.category_id}
                  onChange={(v) => set("training", "category_id", v)}
                  options={data.categories}
                />
                <Select
                  label="Instrutor"
                  value={forms.training.instructor_id}
                  onChange={(v) => set("training", "instructor_id", v)}
                  options={data.instructors}
                />
                <Field
                  label="Data e horário"
                  type="datetime-local"
                  value={forms.training.starts_at}
                  onChange={(v) => set("training", "starts_at", v)}
                />
                <Field
                  label="Duração em minutos"
                  type="number"
                  value={forms.training.duration}
                  onChange={(v) => set("training", "duration", v)}
                />
                <Field
                  label="Provedor / sala externa"
                  required={false}
                  value={forms.training.provider}
                  onChange={(v) => set("training", "provider", v)}
                />
                <Submit saving={saving}>Agendar treinamento</Submit>
              </form>
            </section>
            <ResourceList
              title="Treinamentos"
              items={data.trainings}
              empty="Nenhum treinamento agendado."
              render={(item) => (
                <>
                  <div>
                    <strong>{item.title}</strong>
                    <small>{item.instructor}</small>
                  </div>
                  <span className={`status ${item.status}`}>{item.status}</span>
                </>
              )}
            />
          </div>
        )}
        {tab === "payments" && (
          <ResourceList
            title="Pagamentos registrados"
            items={data.payments}
            empty="Nenhum pagamento registrado."
            render={(item) => (
              <>
                <div>
                  <strong>{item.customer}</strong>
                  <small>
                    {item.provider} ·{" "}
                    {new Date(item.created_at).toLocaleDateString("pt-BR")}
                  </small>
                </div>
                <span className="pill">{item.payment_status}</span>
                <b>{money(item.amount)}</b>
              </>
            )}
          />
        )}
        <Toast message={message} onClose={() => setMessage("")} />
      </div>
    </AppShell>
  );
}
function Field({
  label,
  area,
  type = "text",
  value,
  onChange,
  required = true,
}) {
  return (
    <label>
      {label}
      {area ? (
        <textarea
          required={required}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <input
          required={required}
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </label>
  );
}
function Select({ label, value, onChange, options = [] }) {
  return (
    <label>
      {label}
      <select required value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">Selecione</option>
        {options.map((item) => (
          <option key={item.id} value={item.id}>
            {item.name || item.title}
            {item.course ? ` — ${item.course}` : ""}
          </option>
        ))}
      </select>
    </label>
  );
}
function Submit({ saving, children }) {
  return (
    <button className="btn" disabled={saving}>
      {saving ? "Salvando..." : children}
    </button>
  );
}
function ResourceList({
  title,
  items = [],
  render,
  empty = "Nenhum registro cadastrado.",
}) {
  return (
    <section className="manage-card resource-list">
      <h2>{title}</h2>
      {items.length ? (
        items.map((item) => <article key={item.id}>{render(item)}</article>)
      ) : (
        <Empty title={empty}>
          Use o formulário para criar o primeiro registro.
        </Empty>
      )}
    </section>
  );
}

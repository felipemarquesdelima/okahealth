import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen,
  CalendarDays,
  CheckCircle2,
  DollarSign,
  FileBarChart,
  GraduationCap,
  Plus,
  TrendingUp,
  Users,
} from "lucide-react";
import { api } from "../api";
import {
  AppShell,
  dateTime,
  Empty,
  Loader,
  PageHead,
  Progress,
  Toast,
} from "../components";
import { useAuth } from "../AuthContext";

const configs = {
  student: {
    title: "Seu aprendizado continua aqui",
    subtitle: "Acompanhe o progresso e veja seus próximos compromissos.",
    stats: [
      ["courses", "Cursos em andamento", BookOpen],
      ["average", "Progresso geral", TrendingUp, "%"],
      ["nextLives", "Próximos ao vivo", CalendarDays],
      ["certificates", "Certificados", GraduationCap],
      ["pending", "Pendências da equipe", FileBarChart],
    ],
  },
  instructor: {
    title: "Painel do instrutor",
    subtitle: "Gerencie conteúdos, alunos e treinamentos em um só lugar.",
    stats: [
      ["courses", "Cursos publicados", BookOpen],
      ["students", "Alunos inscritos", Users],
      ["lives", "Treinamentos agendados", CalendarDays],
      ["certificates", "Certificados emitidos", GraduationCap],
    ],
  },
  company: {
    title: "Visão da sua equipe",
    subtitle: "Acompanhe a capacitação dos colaboradores do hospital.",
    stats: [
      ["collaborators", "Colaboradores", Users],
      ["assignments", "Cursos atribuídos", BookOpen],
      ["average", "Progresso médio", TrendingUp, "%"],
      ["certificates", "Certificados", GraduationCap],
    ],
  },
  admin: {
    title: "Visão geral da plataforma",
    subtitle: "Indicadores operacionais e atalhos de gestão.",
    stats: [
      ["users", "Usuários", Users],
      ["courses", "Cursos", BookOpen],
      ["lives", "Treinamentos", CalendarDays],
      ["sales", "Pagamentos confirmados", DollarSign, "R$"],
      ["certificates", "Certificados", GraduationCap],
    ],
  },
};
export function Dashboard() {
  const { user } = useAuth(),
    [data, setData] = useState(null),
    [error, setError] = useState("");
  useEffect(() => {
    api("/dashboard")
      .then(setData)
      .catch((e) => setError(e.message));
  }, []);
  const cfg = configs[user.role];
  return (
    <AppShell>
      <div className="app-page">
        <PageHead eyebrow={`Olá, ${user.name.split(" ")[0]}`} title={cfg.title}>
          {cfg.subtitle}
        </PageHead>
        {error ? (
          <div className="alert error">{error}</div>
        ) : !data ? (
          <Loader />
        ) : (
          <>
            <div className="stat-grid">
              {cfg.stats.map(([key, label, Icon, suffix]) => (
                <article key={key}>
                  <span>
                    <Icon />
                  </span>
                  <div>
                    <strong>
                      {suffix === "R$"
                        ? Number(data[key]).toLocaleString("pt-BR", {
                            style: "currency",
                            currency: "BRL",
                          })
                        : `${data[key]}${suffix || ""}`}
                    </strong>
                    <p>{label}</p>
                  </div>
                </article>
              ))}
            </div>
            <div className="dash-grid">
              <section className="dash-card">
                <div className="card-head">
                  <div>
                    <span className="eyebrow">Próximos passos</span>
                    <h2>
                      {user.role === "student"
                        ? "Continue sua jornada"
                        : "Ações rápidas"}
                    </h2>
                  </div>
                </div>
                <div className="quick-list">
                  {user.role === "student" ? (
                    <>
                      <Link to="/meus-cursos">
                        <BookOpen />
                        <span>
                          <strong>Retomar meus cursos</strong>
                          <small>
                            Continue a partir da última aula assistida
                          </small>
                        </span>
                        →
                      </Link>
                      <Link to="/ao-vivo">
                        <CalendarDays />
                        <span>
                          <strong>Ver agenda ao vivo</strong>
                          <small>Participe dos próximos treinamentos</small>
                        </span>
                        →
                      </Link>
                      <Link to="/certificados">
                        <GraduationCap />
                        <span>
                          <strong>Meus certificados</strong>
                          <small>Consulte e imprima suas conquistas</small>
                        </span>
                        →
                      </Link>
                    </>
                  ) : (
                    <>
                      <Link
                        to={
                          user.role === "company"
                            ? "/equipe"
                            : user.role === "admin"
                              ? "/gestao"
                              : "/cursos"
                        }
                      >
                        <Plus />
                        <span>
                          <strong>
                            {user.role === "company"
                              ? "Cadastrar colaborador"
                              : user.role === "admin"
                                ? "Configurar plataforma"
                                : "Revisar meus conteúdos"}
                          </strong>
                          <small>Acesse a área de gestão correspondente</small>
                        </span>
                        →
                      </Link>
                      <Link to="/relatorios">
                        <FileBarChart />
                        <span>
                          <strong>Acessar relatórios</strong>
                          <small>Indicadores consolidados da operação</small>
                        </span>
                        →
                      </Link>
                      <Link to="/ao-vivo">
                        <CalendarDays />
                        <span>
                          <strong>Gerenciar treinamentos</strong>
                          <small>Agenda e controle de presença</small>
                        </span>
                        →
                      </Link>
                    </>
                  )}
                </div>
              </section>
              <section className="dash-card health-card">
                <span className="eyebrow">Status da plataforma</span>
                <h2>Operação saudável</h2>
                <div className="health">
                  <CheckCircle2 />
                  <div>
                    <strong>Todos os serviços ativos</strong>
                    <p>Banco, autenticação e conteúdos disponíveis.</p>
                  </div>
                </div>
                <div className="health">
                  <CheckCircle2 />
                  <div>
                    <strong>Dados persistidos</strong>
                    <p>Indicadores calculados diretamente a partir do banco.</p>
                  </div>
                </div>
              </section>
            </div>
            <RoleWorkspace role={user.role} data={data} />
          </>
        )}
      </div>
    </AppShell>
  );
}
function RoleWorkspace({ role, data }) {
  if (role === "student")
    return (
      <div className="workspace-grid">
        <section className="workspace-card">
          <div className="card-head">
            <div>
              <span className="eyebrow">Em andamento</span>
              <h2>Seus cursos prioritários</h2>
            </div>
            <Link to="/meus-cursos">Ver todos</Link>
          </div>
          <div className="compact-courses">
            {data.currentCourses?.length ? (
              data.currentCourses.map((course) => (
                <Link key={course.id} to={`/aprender/${course.id}`}>
                  <div>
                    <span>{course.category}</span>
                    <strong>{course.title}</strong>
                  </div>
                  <Progress value={course.progress} />
                </Link>
              ))
            ) : (
              <div className="compact-empty">Nenhum curso em andamento.</div>
            )}
          </div>
        </section>
        <section className="workspace-card live-highlight">
          <span className="status live">Próximo encontro</span>
          <CalendarDays />
          <h2>{data.nextTraining?.title || "Nenhum treinamento agendado"}</h2>
          {data.nextTraining && (
            <>
              <p>{dateTime(data.nextTraining.starts_at)}</p>
              <Link className="btn small" to={`/sala/${data.nextTraining.id}`}>
                Acessar sala
              </Link>
            </>
          )}
        </section>
      </div>
    );
  if (role === "instructor")
    return (
      <div className="workspace-grid">
        <section className="workspace-card">
          <div className="card-head">
            <div>
              <span className="eyebrow">Conteúdos</span>
              <h2>Desempenho dos cursos</h2>
            </div>
            <Link to="/cursos">Abrir catálogo</Link>
          </div>
          <div className="management-list">
            {data.courseList?.length ? (
              data.courseList.map((c) => (
                <div key={c.id}>
                  <span className="management-icon">
                    <BookOpen />
                  </span>
                  <div>
                    <strong>{c.title}</strong>
                    <small>
                      {c.students} aluno(s) · progresso médio {c.progress}%
                    </small>
                  </div>
                  <span className="pill">{c.status}</span>
                </div>
              ))
            ) : (
              <div className="compact-empty">
                Nenhum curso atribuído ao instrutor.
              </div>
            )}
          </div>
        </section>
        <section className="workspace-card">
          <div className="card-head">
            <div>
              <span className="eyebrow">Agenda</span>
              <h2>Treinamentos</h2>
            </div>
            <Link to="/ao-vivo">Ver agenda</Link>
          </div>
          <div className="schedule-list">
            {data.trainingList?.length ? (
              data.trainingList.map((item) => (
                <Link to={`/sala/${item.id}`} key={item.id}>
                  <CalendarDays />
                  <div>
                    <strong>{item.title}</strong>
                    <small>{dateTime(item.starts_at)}</small>
                  </div>
                  <span className={`status ${item.status}`}>
                    {item.status === "live"
                      ? "Ao vivo"
                      : item.status === "scheduled"
                        ? "Agendado"
                        : "Encerrado"}
                  </span>
                </Link>
              ))
            ) : (
              <div className="compact-empty">Nenhum treinamento na agenda.</div>
            )}
          </div>
        </section>
      </div>
    );
  if (role === "company")
    return (
      <section className="workspace-card workspace-full">
        <div className="card-head">
          <div>
            <span className="eyebrow">Visão corporativa</span>
            <h2>Progresso dos colaboradores</h2>
          </div>
          <Link to="/equipe">Gerenciar equipe</Link>
        </div>
        <div className="team-cards">
          {data.team?.length ? (
            data.team.map((person) => (
              <article key={person.id}>
                <div className="team-avatar">{person.name[0]}</div>
                <div>
                  <strong>{person.name}</strong>
                  <small>
                    {person.courses} curso(s) · {person.certificates}{" "}
                    certificado(s)
                  </small>
                  <Progress value={person.progress} />
                </div>
                <span className={person.progress < 50 ? "risk" : "good"}>
                  {person.progress < 50 ? "Requer atenção" : "No ritmo"}
                </span>
              </article>
            ))
          ) : (
            <div className="compact-empty">Nenhum colaborador cadastrado.</div>
          )}
        </div>
      </section>
    );
  return (
    <div className="workspace-grid admin-workspace">
      <section className="workspace-card">
        <div className="card-head">
          <div>
            <span className="eyebrow">Conteúdo</span>
            <h2>Cursos recentes</h2>
          </div>
          <Link to="/cursos">Ver cursos</Link>
        </div>
        <div className="management-list">
          {data.recentCourses?.length ? (
            data.recentCourses.map((c) => (
              <div key={c.id}>
                <span className="management-icon">
                  <BookOpen />
                </span>
                <div>
                  <strong>{c.title}</strong>
                  <small>{c.category}</small>
                </div>
                <span className="pill">{c.status}</span>
              </div>
            ))
          ) : (
            <div className="compact-empty">
              Nenhum curso cadastrado. Use a Gestão da plataforma para começar.
            </div>
          )}
        </div>
      </section>
      <section className="workspace-card">
        <div className="card-head">
          <div>
            <span className="eyebrow">Comunidade</span>
            <h2>Usuários recentes</h2>
          </div>
          <Link to="/usuarios">Gerenciar</Link>
        </div>
        <div className="management-list">
          {data.recentUsers?.length ? (
            data.recentUsers.map((u) => (
              <div key={u.id}>
                <span className="team-avatar">{u.name[0]}</span>
                <div>
                  <strong>{u.name}</strong>
                  <small>{u.email}</small>
                </div>
                <span className="pill">{u.role}</span>
              </div>
            ))
          ) : (
            <div className="compact-empty">Nenhum usuário cadastrado.</div>
          )}
        </div>
      </section>
    </div>
  );
}
export function Reports() {
  const [data, setData] = useState(null),
    [error, setError] = useState("");
  useEffect(() => {
    api("/reports/overview")
      .then(setData)
      .catch((e) => setError(e.message));
  }, []);
  if (error)
    return (
      <AppShell>
        <div className="app-page">
          <div className="alert error">{error}</div>
        </div>
      </AppShell>
    );
  if (!data)
    return (
      <AppShell>
        <Loader />
      </AppShell>
    );
  const noReports =
    data.course.enrolled === 0 &&
    data.live.registered === 0 &&
    data.course.certificates === 0;
  return (
    <AppShell>
      <div className="app-page">
        <PageHead eyebrow="Inteligência de aprendizagem" title="Relatórios">
          Indicadores consolidados dos cursos e treinamentos.
        </PageHead>
        {noReports ? (
          <Empty title="Nenhum relatório disponível no momento">
            Os dados serão exibidos conforme os alunos participarem dos cursos e
            treinamentos.
          </Empty>
        ) : (
          <>
            <div className="report-grid">
              <Report
                title="Cursos gravados"
                rows={[
                  ["Alunos inscritos", data.course.enrolled],
                  ["Em andamento", data.course.inProgress],
                  ["Concluídos", data.course.completed],
                  ["Média das avaliações", `${data.course.averageGrade}%`],
                  ["Certificados emitidos", data.course.certificates],
                ]}
              />
              <Report
                title="Treinamentos ao vivo"
                rows={[
                  ["Inscrições", data.live.registered],
                  ["Presentes", data.live.present],
                  ["Tempo médio assistido", `${data.live.averageMinutes} min`],
                  ["Elegíveis a certificado", data.live.certified],
                  ["Status da gravação", data.live.recording],
                ]}
              />
            </div>
            {data.categories?.length > 0 && (
              <section className="table-card">
                <div className="card-head">
                  <div>
                    <span className="eyebrow">Distribuição</span>
                    <h2>Cursos por categoria</h2>
                  </div>
                </div>
                <table>
                  <thead>
                    <tr>
                      <th>Categoria</th>
                      <th>Cursos / atribuições</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.categories.map((item) => (
                      <tr key={item.name}>
                        <td>{item.name}</td>
                        <td>{item.courses}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            )}
            <section className="table-card">
              <div className="card-head">
                <div>
                  <span className="eyebrow">Resumo operacional</span>
                  <h2>Último treinamento</h2>
                </div>
                <button
                  className="btn ghost small"
                  onClick={() => window.print()}
                >
                  Exportar relatório
                </button>
              </div>
              <table>
                <thead>
                  <tr>
                    <th>Treinamento</th>
                    <th>Instrutor</th>
                    <th>Inscritos</th>
                    <th>Presença</th>
                    <th>Gravação</th>
                  </tr>
                </thead>
                <tbody>
                  {data.latest ? (
                    <tr>
                      <td>{data.latest.title}</td>
                      <td>{data.latest.instructor}</td>
                      <td>{data.latest.registered}</td>
                      <td>{data.latest.present}</td>
                      <td>
                        <span className="pill">{data.live.recording}</span>
                      </td>
                    </tr>
                  ) : (
                    <tr>
                      <td colSpan="5">Nenhum treinamento encontrado.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </section>
          </>
        )}
      </div>
    </AppShell>
  );
}
function Report({ title, rows }) {
  return (
    <section className="report-card">
      <h2>{title}</h2>
      {rows.map(([k, v]) => (
        <div key={k}>
          <span>{k}</span>
          <strong>{v}</strong>
        </div>
      ))}
    </section>
  );
}
export function UsersPage() {
  const [users, setUsers] = useState(null);
  useEffect(() => {
    api("/admin/users").then(setUsers);
  }, []);
  return (
    <AppShell>
      <div className="app-page">
        <PageHead eyebrow="Administração" title="Usuários da plataforma">
          Contas cadastradas e seus respectivos perfis.
        </PageHead>
        {!users ? (
          <Loader />
        ) : users.length ? (
          <section className="table-card">
            <table>
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>E-mail</th>
                  <th>Perfil</th>
                  <th>Cadastro</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <strong>{u.name}</strong>
                    </td>
                    <td>{u.email}</td>
                    <td>
                      <span className="pill">{u.role}</span>
                    </td>
                    <td>
                      {new Date(u.created_at).toLocaleDateString("pt-BR")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        ) : (
          <Empty title="Nenhum usuário cadastrado">
            Use a Gestão da plataforma para criar o primeiro usuário.
          </Empty>
        )}
      </div>
    </AppShell>
  );
}
export function Team() {
  const [team, setTeam] = useState(null),
    [courses, setCourses] = useState([]),
    [assignments, setAssignments] = useState({}),
    [showForm, setShowForm] = useState(false),
    [form, setForm] = useState({ name: "", email: "" }),
    [message, setMessage] = useState(""),
    [error, setError] = useState("");
  const load = () =>
    Promise.all([api("/company/team"), api("/courses")])
      .then(([people, available]) => {
        setTeam(people);
        setCourses(available);
      })
      .catch((e) => setError(e.message));
  useEffect(load, []);
  async function submit(e) {
    e.preventDefault();
    try {
      const result = await api("/company/team", {
        method: "POST",
        body: JSON.stringify(form),
      });
      setMessage(
        result.temporary_password
          ? `${result.message} Senha temporária: ${result.temporary_password}`
          : result.message,
      );
      setForm({ name: "", email: "" });
      setShowForm(false);
      load();
    } catch (e) {
      setError(e.message);
    }
  }
  async function assign(userId) {
    const courseId = assignments[userId];
    if (!courseId) return setError("Selecione um curso para atribuir.");
    try {
      const result = await api(`/company/team/${userId}/assign`, {
        method: "POST",
        body: JSON.stringify({ course_id: courseId }),
      });
      setMessage(result.message);
      load();
    } catch (e) {
      setError(e.message);
    }
  }
  return (
    <AppShell>
      <div className="app-page">
        <PageHead
          eyebrow="Gestão corporativa"
          title="Colaboradores"
          action={
            <button className="btn" onClick={() => setShowForm(!showForm)}>
              <Plus />
              {showForm ? "Cancelar" : "Cadastrar colaborador"}
            </button>
          }
        >
          Cadastre profissionais e acompanhe a capacitação da sua organização.
        </PageHead>
        {showForm && (
          <form className="inline-form" onSubmit={submit}>
            <label>
              Nome completo
              <input
                required
                minLength="3"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Nome do colaborador"
              />
            </label>
            <label>
              E-mail
              <input
                required
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="nome@hospital.com"
              />
            </label>
            <button className="btn">Salvar colaborador</button>
            <small>
              Uma senha temporária segura será gerada após o cadastro.
            </small>
          </form>
        )}
        {error && <div className="alert error">{error}</div>}
        {!team ? (
          <Loader />
        ) : team.length ? (
          <section className="table-card">
            <table>
              <thead>
                <tr>
                  <th>Colaborador</th>
                  <th>Cursos atribuídos</th>
                  <th>Progresso</th>
                  <th>Situação</th>
                  <th>Atribuir curso</th>
                </tr>
              </thead>
              <tbody>
                {team.map((person) => (
                  <tr key={person.id}>
                    <td>
                      <strong>{person.name}</strong>
                      <br />
                      <small>{person.email}</small>
                    </td>
                    <td>
                      <div className="assign-control">
                        <select
                          value={assignments[person.id] || ""}
                          onChange={(e) =>
                            setAssignments({
                              ...assignments,
                              [person.id]: e.target.value,
                            })
                          }
                        >
                          <option value="">Selecione</option>
                          {courses.map((course) => (
                            <option key={course.id} value={course.id}>
                              {course.title}
                            </option>
                          ))}
                        </select>
                        <button
                          className="btn small"
                          onClick={() => assign(person.id)}
                        >
                          Atribuir
                        </button>
                      </div>
                    </td>
                    <td>{person.courses}</td>
                    <td>
                      <Progress value={person.progress} />
                    </td>
                    <td>
                      <span className="pill">
                        {person.progress === 100
                          ? "Concluído"
                          : person.courses
                            ? "Em andamento"
                            : "Pendente"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        ) : (
          <Empty title="Nenhum colaborador cadastrado">
            Cadastre o primeiro profissional para começar a atribuir
            capacitações.
          </Empty>
        )}
        <Toast message={message} onClose={() => setMessage("")} />
      </div>
    </AppShell>
  );
}

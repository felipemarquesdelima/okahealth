import { useEffect, useMemo, useState } from "react";
import {
  Link,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import {
  BookOpen,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  GraduationCap,
  PlayCircle,
  Search,
  Users,
} from "lucide-react";
import { api } from "../api";
import {
  CourseCard,
  Empty,
  Header,
  Loader,
  PageHead,
  Progress,
  Toast,
  money,
} from "../components";
import { useAuth } from "../AuthContext";

export function Courses() {
  const [params, setParams] = useSearchParams();
  const [courses, setCourses] = useState([]),
    [cats, setCats] = useState([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState("");
  const q = params.get("q") || "",
    cat = params.get("categoria") || "";
  useEffect(() => {
    setLoading(true);
    setError("");
    Promise.all([
      api(`/courses?q=${encodeURIComponent(q)}&category=${cat}`),
      api("/categories"),
    ])
      .then(([c, k]) => {
        setCourses(c);
        setCats(k);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [q, cat]);
  function change(k, v) {
    const p = new URLSearchParams(params);
    v ? p.set(k, v) : p.delete(k);
    setParams(p);
  }
  return (
    <>
      <Header />
      <main className="catalog">
        <div className="container">
          <PageHead
            eyebrow="Catálogo de cursos"
            title="Conhecimento aplicado à rotina hospitalar"
          >
            Encontre a capacitação certa para o seu momento profissional.
          </PageHead>
          <div className="filters">
            <div className="search">
              <Search />
              <input
                aria-label="Buscar cursos"
                placeholder="Buscar por curso ou tema"
                value={q}
                onChange={(e) => change("q", e.target.value)}
              />
            </div>
            <select
              aria-label="Filtrar por categoria"
              value={cat}
              onChange={(e) => change("categoria", e.target.value)}
            >
              <option value="">Todas as categorias</option>
              {cats
                .filter((c) => c.slug !== "ao-vivo")
                .map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.name}
                  </option>
                ))}
            </select>
            {(q || cat) && (
              <button className="clear-filter" onClick={() => setParams({})}>
                Limpar filtros
              </button>
            )}
          </div>
          {loading ? (
            <Loader />
          ) : error ? (
            <div className="alert error">{error}</div>
          ) : (
            <>
              <div className="result-count">
                {courses.length}{" "}
                {courses.length === 1
                  ? "curso encontrado"
                  : "cursos encontrados"}
              </div>
              {courses.length ? (
                <div className="course-grid">
                  {courses.map((c) => (
                    <CourseCard key={c.id} course={c} />
                  ))}
                </div>
              ) : (
                <Empty title="Nenhum curso publicado">
                  Os cursos aparecerão aqui assim que forem publicados pela
                  equipe Okamed Academy.
                </Empty>
              )}
            </>
          )}
        </div>
      </main>
    </>
  );
}
export function CourseDetail() {
  const { id } = useParams(),
    nav = useNavigate(),
    { user } = useAuth();
  const [course, setCourse] = useState(null),
    [message, setMessage] = useState(""),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(false);
  useEffect(() => {
    api(`/courses/${id}`)
      .then(setCourse)
      .catch((e) => setError(e.message));
  }, [id]);
  async function enroll() {
    if (!user) return nav(`/login?redirect=/cursos/${id}`);
    if (user.role !== "student") return nav("/painel");
    setLoading(true);
    try {
      const d = await api(`/courses/${id}/enroll`, { method: "POST" });
      setMessage(d.message);
      setTimeout(() => nav(`/aprender/${id}`), 500);
    } catch (e) {
      setMessage(e.message);
    } finally {
      setLoading(false);
    }
  }
  if (error)
    return (
      <>
        <Header />
        <div className="auth-required">
          <BookOpen />
          <h2>Curso indisponível</h2>
          <p>{error}</p>
          <Link className="btn" to="/cursos">
            Voltar ao catálogo
          </Link>
        </div>
      </>
    );
  if (!course)
    return (
      <>
        <Header />
        <Loader />
      </>
    );
  const management = user && user.role !== "student";
  return (
    <>
      <Header />
      <main className="detail">
        <section className="detail-hero">
          <div className="container detail-grid">
            <div>
              <Link to="/cursos" className="back-link">
                ← Voltar ao catálogo
              </Link>
              <span className="pill">{course.category}</span>
              <h1>{course.title}</h1>
              <p>{course.description}</p>
              <div className="detail-meta">
                <span>
                  <Users /> {course.audience}
                </span>
                <span>
                  <Clock /> {course.duration} horas
                </span>
                <span>
                  <GraduationCap /> Certificado incluso
                </span>
              </div>
              <div className="instructor">
                <i>{course.instructor[0]}</i>
                <span>
                  Instrutor<strong>{course.instructor}</strong>
                </span>
              </div>
            </div>
            <aside className="buy-card">
              <div className={`course-cover c${(course.id % 4) + 1}`}>
                <PlayCircle />
              </div>
              <span>
                {management ? "Visualização de gestão" : "Investimento"}
              </span>
              <strong>
                {management ? "Conteúdo publicado" : money(course.price)}
              </strong>
              <button className="btn full" disabled={loading} onClick={enroll}>
                {loading
                  ? "Liberando acesso..."
                  : management
                    ? "Voltar ao painel"
                    : course.price > 0
                      ? "Comprar curso"
                      : "Matricular-se gratuitamente"}
              </button>
              <small>
                {management
                  ? "Matrículas são exclusivas para o perfil aluno."
                  : course.price > 0
                    ? "O acesso será liberado após a confirmação do pagamento."
                    : "Acesso liberado imediatamente após a matrícula."}
              </small>
              <hr />
              <b>Este curso inclui:</b>
              <ul>
                <li>
                  <PlayCircle /> {course.lesson_count} aulas gravadas
                </li>
                <li>
                  <FileText /> {course.materials.length} material(is) de apoio
                </li>
                <li>
                  <GraduationCap /> Certificado verificável
                </li>
              </ul>
            </aside>
          </div>
        </section>
        <section className="section">
          <div className="container content-narrow">
            <span className="eyebrow">Conteúdo programático</span>
            <h2>O que você vai aprender</h2>
            {course.modules.map((m, i) => (
              <div className="module" key={m.id}>
                <div>
                  <span>{String(i + 1).padStart(2, "0")}</span>
                  <h3>{m.title}</h3>
                </div>
                {m.lessons.map((l) => (
                  <p key={l.id}>
                    <PlayCircle />
                    {l.title}
                    <small>{l.duration} min</small>
                  </p>
                ))}
              </div>
            ))}
          </div>
        </section>
      </main>
      <Toast message={message} onClose={() => setMessage("")} />
    </>
  );
}

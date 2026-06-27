import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  CheckCircle2,
  CalendarDays,
  ChevronLeft,
  Download,
  FileText,
  Lock,
  MessageSquare,
  Play,
  Printer,
} from "lucide-react";
import { api, downloadFile } from "../api";
import {
  AppShell,
  Empty,
  Loader,
  PageHead,
  Progress,
  Toast,
  dateTime,
} from "../components";

export function MyCourses() {
  const [courses, setCourses] = useState(null),
    [filter, setFilter] = useState("all"),
    [error, setError] = useState(""),
    [nextLive, setNextLive] = useState(null);
  useEffect(() => {
    api("/me/courses")
      .then(setCourses)
      .catch((e) => {
        setError(e.message);
        setCourses([]);
      });
    api("/live").then((items) =>
      setNextLive(items.find((item) => item.status !== "ended") || null),
    );
  }, []);
  const visible = courses?.filter(
    (c) =>
      filter === "all" ||
      (filter === "done" ? c.progress === 100 : c.progress < 100),
  );
  return (
    <AppShell>
      <div className="app-page">
        <PageHead eyebrow="Minha aprendizagem" title="Meus cursos">
          Continue de onde parou e acompanhe suas conquistas.
        </PageHead>
        {courses && (
          <div className="learning-summary">
            <div>
              <strong>{courses.length}</strong>
              <span>Cursos matriculados</span>
            </div>
            <div>
              <strong>
                {courses.filter((c) => c.progress === 100).length}
              </strong>
              <span>Conteúdos concluídos</span>
            </div>
            <div>
              <strong>{courses.filter((c) => c.certificate).length}</strong>
              <span>Certificados disponíveis</span>
            </div>
          </div>
        )}
        {nextLive && (
          <div className="student-live-banner">
            <div className="live-badge">
              <CalendarDays />
            </div>
            <div>
              <span className="eyebrow">Próximo treinamento ao vivo</span>
              <strong>{nextLive.title}</strong>
              <small>
                {dateTime(nextLive.starts_at)} · {nextLive.instructor}
              </small>
            </div>
            <Link className="btn small" to={`/sala/${nextLive.id}`}>
              {nextLive.status === "live" ? "Entrar agora" : "Ver treinamento"}
            </Link>
          </div>
        )}
        <div className="segmented">
          <button
            className={filter === "all" ? "active" : ""}
            onClick={() => setFilter("all")}
          >
            Todos
          </button>
          <button
            className={filter === "active" ? "active" : ""}
            onClick={() => setFilter("active")}
          >
            Em andamento
          </button>
          <button
            className={filter === "done" ? "active" : ""}
            onClick={() => setFilter("done")}
          >
            Concluídos
          </button>
        </div>
        {error ? (
          <div className="alert error">{error}</div>
        ) : !courses ? (
          <Loader />
        ) : visible.length === 0 ? (
          <Empty title="Nenhum curso nesta categoria">
            Use os filtros acima ou explore o catálogo.
          </Empty>
        ) : (
          <div className="my-grid">
            {visible.map((c) => (
              <article className="my-course" key={c.id}>
                <div className={`my-cover c${(c.id % 4) + 1}`}>
                  <Play />
                  <span>{c.duration}h</span>
                </div>
                <div>
                  <span className="pill">{c.category}</span>
                  <h3>{c.title}</h3>
                  <Progress value={c.progress} />
                  <p>
                    {c.progress === 100
                      ? "Todas as aulas foram concluídas"
                      : c.next_lesson
                        ? `Próxima aula: ${c.next_lesson.title}`
                        : "Continue seus estudos"}
                  </p>
                  <div className="my-actions">
                    <Link className="btn small" to={`/aprender/${c.id}`}>
                      {c.progress === 100
                        ? "Rever conteúdo"
                        : c.progress
                          ? "Continuar curso"
                          : "Começar curso"}
                    </Link>
                    {c.progress === 100 && !c.certificate && (
                      <Link className="btn ghost small" to={`/prova/${c.id}`}>
                        Fazer avaliação
                      </Link>
                    )}
                  </div>
                  {c.certificate && (
                    <Link className="cert-link" to="/certificados">
                      <CheckCircle2 />
                      Certificado disponível
                    </Link>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
export function Player() {
  const { courseId } = useParams();
  const [course, setCourse] = useState(null),
    [completed, setCompleted] = useState([]),
    [active, setActive] = useState(null),
    [toast, setToast] = useState(""),
    [error, setError] = useState(""),
    [question, setQuestion] = useState("");
  useEffect(() => {
    Promise.all([
      api(`/courses/${courseId}`),
      api(`/courses/${courseId}/progress`),
    ])
      .then(([c, p]) => {
        setCourse(c);
        setCompleted(p.completed);
        setActive(c.modules[0]?.lessons[0]);
      })
      .catch((e) => setError(e.message));
  }, [courseId]);
  if (error)
    return (
      <AppShell>
        <div className="auth-required">
          <Lock />
          <h2>Curso indisponível</h2>
          <p>{error}</p>
          <Link className="btn" to="/meus-cursos">
            Voltar aos meus cursos
          </Link>
        </div>
      </AppShell>
    );
  if (!course || !active)
    return (
      <AppShell>
        <Loader />
      </AppShell>
    );
  const total = course.modules.flatMap((m) => m.lessons).length,
    progress = Math.round((completed.length / total) * 100);
  async function complete() {
    try {
      const d = await api(`/lessons/${active.id}/complete`, { method: "POST" });
      setCompleted((x) => [...new Set([...x, active.id])]);
      setToast(d.message);
    } catch (e) {
      setToast(e.message);
    }
  }
  async function material() {
    const item = course.materials[0];
    if (!item)
      return setToast("Este curso ainda não possui material disponível.");
    try {
      await downloadFile(`/materials/${item.id}/download`, `${item.title}.txt`);
      setToast("Download iniciado.");
    } catch (e) {
      setToast(e.message);
    }
  }
  async function sendQuestion() {
    try {
      const result = await api(`/lessons/${active.id}/questions`, {
        method: "POST",
        body: JSON.stringify({ question }),
      });
      setQuestion("");
      setToast(result.message);
    } catch (e) {
      setToast(e.message);
    }
  }
  return (
    <div className="player-page">
      <header className="player-head">
        <Link to="/meus-cursos">
          <ChevronLeft />
        </Link>
        <div>
          <strong>{course.title}</strong>
          <Progress value={progress} />
        </div>
        <Link className="btn small" to={`/prova/${course.id}`}>
          Fazer avaliação
        </Link>
      </header>
      <div className="player-layout">
        <main>
          <div className="video-frame">
            {active.video_url ? (
              <video src={active.video_url} controls preload="metadata" />
            ) : (
              <div className="video-empty">
                <Play />
                <strong>Vídeo ainda não publicado</strong>
                <span>
                  O conteúdo ficará disponível assim que o instrutor concluir a
                  publicação desta aula.
                </span>
              </div>
            )}
          </div>
          <div className="lesson-info">
            <span className="eyebrow">Aula atual</span>
            <h1>{active.title}</h1>
            <div className="lesson-actions">
              <button
                className="btn"
                onClick={complete}
                disabled={completed.includes(active.id)}
              >
                {completed.includes(active.id) ? (
                  <>
                    <CheckCircle2 />
                    Aula concluída
                  </>
                ) : (
                  <>
                    <CheckCircle2 />
                    Marcar como concluída
                  </>
                )}
              </button>
              <button className="btn ghost" onClick={material}>
                <Download />
                Baixar material
              </button>
            </div>
            <div className="questions">
              <h3>
                <MessageSquare />
                Dúvidas sobre esta aula
              </h3>
              <textarea
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Escreva uma pergunta para o instrutor..."
              />
              <button
                className="btn small"
                disabled={!question.trim()}
                onClick={sendQuestion}
              >
                Enviar pergunta
              </button>
            </div>
          </div>
        </main>
        <aside className="lesson-list">
          <div>
            <span>Conteúdo do curso</span>
            <strong>
              {completed.length} de {total} aulas
            </strong>
          </div>
          {course.modules.map((m, i) => (
            <section key={m.id}>
              <h4>
                Módulo {i + 1} · {m.title}
              </h4>
              {m.lessons.map((l) => (
                <button
                  className={active.id === l.id ? "active" : ""}
                  key={l.id}
                  onClick={() => setActive(l)}
                >
                  {completed.includes(l.id) ? (
                    <CheckCircle2 className="done" />
                  ) : (
                    <Play />
                  )}
                  <span>
                    {l.title}
                    <small>{l.duration} minutos</small>
                  </span>
                </button>
              ))}
            </section>
          ))}
        </aside>
      </div>
      <Toast message={toast} onClose={() => setToast("")} />
    </div>
  );
}
export function Quiz() {
  const { courseId } = useParams(),
    nav = useNavigate();
  const [quiz, setQuiz] = useState(null),
    [answers, setAnswers] = useState({}),
    [result, setResult] = useState(null),
    [loading, setLoading] = useState(false);
  useEffect(() => {
    api(`/courses/${courseId}/quiz`).then(setQuiz);
  }, [courseId]);
  if (!quiz)
    return (
      <AppShell>
        <Loader />
      </AppShell>
    );
  async function submit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      setResult(
        await api(`/quizzes/${quiz.id}/submit`, {
          method: "POST",
          body: JSON.stringify({ answers }),
        }),
      );
    } finally {
      setLoading(false);
    }
  }
  return (
    <AppShell>
      <div className="app-page narrow">
        <PageHead eyebrow="Avaliação final" title={quiz.title}>
          Responda todas as questões. A nota mínima é {quiz.passing_grade}%.
        </PageHead>
        {result ? (
          <div className={`result-box ${result.passed ? "pass" : "fail"}`}>
            <strong>{result.score}%</strong>
            <h2>
              {result.passed ? "Você foi aprovado" : "Continue estudando"}
            </h2>
            <p>{result.message}</p>
            <div>
              {result.certificate && (
                <Link className="btn" to="/certificados">
                  Ver certificado
                </Link>
              )}
              <button
                className="btn ghost"
                onClick={() => {
                  setResult(null);
                  setAnswers({});
                }}
              >
                {result.passed ? "Refazer avaliação" : "Tentar novamente"}
              </button>
            </div>
          </div>
        ) : (
          <form className="quiz" onSubmit={submit}>
            {quiz.questions.map((q, i) => (
              <fieldset key={q.id}>
                <legend>
                  <span>{i + 1}</span>
                  {q.question}
                </legend>
                {q.options.map((o, oi) => (
                  <label key={o}>
                    <input
                      type="radio"
                      name={`q${q.id}`}
                      required
                      checked={Number(answers[q.id]) === oi}
                      onChange={() => setAnswers({ ...answers, [q.id]: oi })}
                    />
                    <i />
                    {o}
                  </label>
                ))}
              </fieldset>
            ))}
            <button className="btn" disabled={loading}>
              {loading ? "Corrigindo..." : "Enviar respostas"}
            </button>
          </form>
        )}
      </div>
    </AppShell>
  );
}
export function Certificates() {
  const [certs, setCerts] = useState(null),
    [selected, setSelected] = useState(null);
  useEffect(() => {
    api("/certificates").then(setCerts);
  }, []);
  return (
    <AppShell>
      <div className="app-page">
        <PageHead eyebrow="Suas conquistas" title="Certificados">
          Documentos emitidos após o cumprimento dos critérios de conclusão.
        </PageHead>
        {!certs ? (
          <Loader />
        ) : certs.length === 0 ? (
          <Empty title="Nenhum certificado emitido">
            Conclua 100% das aulas e seja aprovado na avaliação.
          </Empty>
        ) : (
          <div className="cert-list">
            {certs.map((c) => (
              <article key={c.id}>
                <GraduationIcon />
                <div>
                  <span>Certificado de conclusão</span>
                  <h3>{c.course}</h3>
                  <p>
                    Emitido em {dateTime(c.issued_at)} · Código {c.code}
                  </p>
                </div>
                <button
                  className="btn ghost small"
                  onClick={() => setSelected(c)}
                >
                  Visualizar
                </button>
              </article>
            ))}
          </div>
        )}
        {selected && (
          <div className="modal">
            <div className="certificate">
              <button className="modal-close" onClick={() => setSelected(null)}>
                ×
              </button>
              <div className="cert-border">
                <span>Okamed Academy</span>
                <h1>Certificado</h1>
                <p>Certificamos que</p>
                <h2>{selected.student}</h2>
                <p>concluiu com aproveitamento o curso</p>
                <h3>{selected.course}</h3>
                <p>
                  com carga horária de {selected.duration} horas, ministrado por{" "}
                  {selected.instructor}.
                </p>
                <div className="cert-sign">
                  <span>
                    {new Date(selected.issued_at).toLocaleDateString("pt-BR")}
                    <small>Data de conclusão</small>
                  </span>
                  <span>
                    {selected.code}
                    <small>Código de validação</small>
                  </span>
                </div>
              </div>
              <button className="btn print" onClick={() => window.print()}>
                <Printer />
                Imprimir / salvar PDF
              </button>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
function GraduationIcon() {
  return (
    <div className="cert-icon">
      <FileText />
    </div>
  );
}

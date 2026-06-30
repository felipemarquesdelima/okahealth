import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  FileBarChart,
  GraduationCap,
  HeartPulse,
  MonitorPlay,
  Network,
  Radio,
  Settings,
  ShieldCheck,
  Stethoscope,
  TrendingUp,
  Users,
} from "lucide-react";
import { api } from "../api";
import { CourseCard, Empty, Header } from "../components";
import { useAuth } from "../AuthContext";

export function Home() {
  const [courses, setCourses] = useState(null);
  useEffect(() => {
    api("/courses")
      .then(setCourses)
      .catch(() => setCourses([]));
  }, []);
  return (
    <>
      <Header />
      <main>
        <section className="hero">
          <div className="container hero-grid">
            <div>
              <span className="hero-label">
                <ShieldCheck />
                Educação que protege vidas
              </span>
              <h1>
                Capacitação hospitalar para <em>assistência</em> e engenharia
                clínica
              </h1>
              <p>
                Conhecimento prático para equipes mais seguras, equipamentos
                mais confiáveis e hospitais preparados para cuidar melhor.
              </p>
              <div className="hero-actions">
                <Link className="btn" to="/cursos">
                  Explorar cursos <ArrowRight />
                </Link>
                <Link className="btn ghost" to="/ao-vivo">
                  <Radio />
                  Ver treinamentos ao vivo
                </Link>
              </div>
              <div className="trust">
                <span>
                  <CheckCircle2 />
                  Certificados verificáveis
                </span>
                <span>
                  <CheckCircle2 />
                  Conteúdo especializado
                </span>
                <span>
                  <CheckCircle2 />
                  Assistência e engenharia clínica
                </span>
              </div>
            </div>
          </div>
        </section>
        <section className="impact-strip">
          <div className="container">
            <div className="impact-item">
              <span className="impact-icon" aria-hidden="true">
                <BookOpen />
              </span>
              <div>
                <strong>Aprendizado aplicado</strong>
                <p>
                  Conteúdos desenvolvidos para a rotina real de profissionais
                  que atuam no ambiente hospitalar.
                </p>
              </div>
            </div>
            <div className="impact-item">
              <span className="impact-icon" aria-hidden="true">
                <HeartPulse />
              </span>
              <div>
                <strong>Assistência em saúde</strong>
                <p>
                  Capacitação para equipes que atuam diretamente no cuidado,
                  segurança e atendimento ao paciente.
                </p>
              </div>
            </div>
            <div className="impact-item">
              <span className="impact-icon" aria-hidden="true">
                <Settings />
              </span>
              <div>
                <strong>Engenharia clínica</strong>
                <p>
                  Treinamentos voltados à gestão, manutenção e uso seguro das
                  tecnologias médico-hospitalares.
                </p>
              </div>
            </div>
            <div className="impact-item">
              <span className="impact-icon" aria-hidden="true">
                <TrendingUp />
              </span>
              <div>
                <strong>Evolução profissional</strong>
                <p>
                  Cursos, treinamentos e certificações para atualização
                  contínua e crescimento na carreira.
                </p>
              </div>
            </div>
          </div>
        </section>
        <section className="section categories">
          <div className="container">
            <div className="section-title">
              <span className="eyebrow">Trilhas especializadas</span>
              <h2>
                Formação para quem cuida e para quem mantém o cuidado
                funcionando
              </h2>
            </div>
            <div className="category-grid">
              <Category
                icon={<Users />}
                title="Assistência"
                text="Treinamentos para enfermagem, fisioterapia e equipes que atuam diretamente com o paciente."
                link="/cursos?categoria=assistencia"
              />
              <Category
                icon={<MonitorPlay />}
                title="Engenharia Clínica"
                text="Gestão, manutenção, segurança e desempenho de tecnologias médico-hospitalares."
                link="/cursos?categoria=engenharia-clinica"
              />
              <Category
                icon={<Radio />}
                title="Treinamentos ao vivo"
                text="Encontros interativos com especialistas, presença registrada e materiais de apoio."
                link="/ao-vivo"
              />
            </div>
          </div>
        </section>
        <section className="section care-section">
          <div className="container">
            <div className="section-title row">
              <div>
                <span className="eyebrow">Ambiente hospitalar</span>
                <h2>Trilhas conectadas à prática clínica e operacional</h2>
              </div>
              <Link to="/empresas">Soluções para hospitais →</Link>
            </div>
            <div className="care-grid">
              <article>
                <span>
                  <HeartPulse />
                </span>
                <h3>Assistência em saúde</h3>
                <p>
                  Capacitações voltadas à segurança do paciente, rotinas de
                  cuidado, atualização técnica e padronização de boas práticas.
                </p>
              </article>
              <article>
                <span>
                  <Stethoscope />
                </span>
                <h3>Engenharia clínica</h3>
                <p>
                  Formação para uso seguro, gestão, manutenção e rastreabilidade
                  de tecnologias médico-hospitalares.
                </p>
              </article>
              <article>
                <span>
                  <Network />
                </span>
                <h3>Empresas e hospitais</h3>
                <p>
                  Gestão do conhecimento com trilhas, colaboradores,
                  certificados e relatórios em uma experiência simples.
                </p>
              </article>
              <article>
                <span>
                  <ClipboardCheck />
                </span>
                <h3>Certificação profissional</h3>
                <p>
                  Critérios de conclusão, presença e avaliação organizados para
                  apoiar auditorias e desenvolvimento contínuo.
                </p>
              </article>
            </div>
          </div>
        </section>
        <section className="section platform-section">
          <div className="container">
            <div className="section-title">
              <span className="eyebrow">Uma plataforma, toda a jornada</span>
              <h2>Capacitação mensurável do primeiro acesso ao certificado</h2>
              <p>
                Recursos conectados para profissionais, instrutores e gestores
                hospitalares.
              </p>
            </div>
            <div className="benefits-grid">
              <div>
                <span>
                  <BookOpen />
                </span>
                <h3>Cursos gravados</h3>
                <p>
                  Conteúdo organizado em módulos, materiais e avaliação final.
                </p>
              </div>
              <div>
                <span>
                  <Radio />
                </span>
                <h3>Treinamentos ao vivo</h3>
                <p>
                  Sala focada na apresentação, interação e presença registrada.
                </p>
              </div>
              <div>
                <span>
                  <GraduationCap />
                </span>
                <h3>Certificados</h3>
                <p>Emissão baseada em conclusão, nota e frequência mínima.</p>
              </div>
              <div>
                <span>
                  <FileBarChart />
                </span>
                <h3>Relatórios</h3>
                <p>
                  Indicadores claros para instrutores, empresas e administração.
                </p>
              </div>
            </div>
          </div>
        </section>
        <section className="section muted">
          <div className="container">
            <div className="section-title row">
              <div>
                <span className="eyebrow">Conteúdos em destaque</span>
                <h2>Aprenda com quem vive a rotina hospitalar</h2>
              </div>
              <Link to="/cursos">Ver catálogo completo →</Link>
            </div>
            <div className="course-grid">
              {courses ? (
                courses.length ? (
                  courses
                    .slice(0, 3)
                    .map((c) => <CourseCard key={c.id} course={c} />)
                ) : (
                  <div className="grid-empty">
                    <Empty title="Novos cursos serão publicados aqui">
                      A equipe Okamed Academy está preparando o catálogo de
                      capacitações.
                    </Empty>
                  </div>
                )
              ) : (
                [1, 2, 3].map((item) => (
                  <div className="course-skeleton" key={item}>
                    <i />
                    <span />
                    <span />
                    <b />
                  </div>
                ))
              )}
            </div>
          </div>
        </section>
        <section className="section">
          <div className="container split-feature">
            <div className="feature-art">
              <MonitorPlay />
              <div>
                <span>Treinamento ao vivo</span>
                <strong>Uma sala limpa, focada no aprendizado</strong>
              </div>
            </div>
            <div>
              <span className="eyebrow">Experiência completa</span>
              <h2>Do conteúdo à comprovação de competência</h2>
              <p>
                Cursos gravados, encontros ao vivo, avaliações, controle de
                presença e certificados reunidos em uma única plataforma.
              </p>
              <ul className="check-list">
                <li>
                  <CheckCircle2 />
                  Aprenda no seu ritmo ou participe ao vivo
                </li>
                <li>
                  <CheckCircle2 />
                  Acompanhe progresso e critérios obrigatórios
                </li>
                <li>
                  <CheckCircle2 />
                  Emita certificados com código de validação
                </li>
              </ul>
              <Link className="btn" to="/login?cadastro=1">
                Começar agora
              </Link>
            </div>
          </div>
        </section>
        <section className="hospital-cta">
          <div className="container">
            <Building2 />
            <div>
              <span>Soluções corporativas</span>
              <h2>Capacite seu hospital com visão de gestão</h2>
              <p>
                Atribua cursos, acompanhe pendências e reúna certificados de
                toda a equipe.
              </p>
            </div>
            <Link className="btn light" to="/empresas">
              Conhecer solução
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
function Category({ icon, title, text, link }) {
  return (
    <Link className="category-card" to={link}>
      <span>{icon}</span>
      <h3>{title}</h3>
      <p>{text}</p>
      <b>
        Conhecer trilha <ArrowRight />
      </b>
    </Link>
  );
}
export function Companies() {
  return (
    <>
      <Header />
      <main className="simple-page">
        <section className="company-hero">
          <div className="container">
            <span className="hero-label">
              <Building2 />
              Okamed Academy para organizações
            </span>
            <h1>Capacitação organizada. Equipes mais preparadas.</h1>
            <p>
              Uma visão clara das competências, obrigações e resultados de todos
              os colaboradores do hospital.
            </p>
            <Link className="btn" to="/login">
              Acessar plataforma
            </Link>
          </div>
        </section>
        <section className="section">
          <div className="container stats-show">
            <div>
              <strong>Visão centralizada</strong>
              <p>
                Progresso, presença e certificados em um painel corporativo.
              </p>
            </div>
            <div>
              <strong>Cursos obrigatórios</strong>
              <p>Atribua capacitações por função, área ou criticidade.</p>
            </div>
            <div>
              <strong>Relatórios prontos</strong>
              <p>Dados consistentes para auditorias e gestão de pessoas.</p>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
export function NotFound() {
  return (
    <>
      <Header />
      <main className="not-found">
        <span>404</span>
        <h1>Esta página não foi encontrada</h1>
        <p>O endereço pode ter mudado ou não existe mais.</p>
        <div>
          <Link className="btn" to="/">
            Voltar ao início
          </Link>
          <Link className="btn ghost" to="/cursos">
            Explorar cursos
          </Link>
        </div>
      </main>
    </>
  );
}
export function Login() {
  const loc = useLocation(),
    nav = useNavigate(),
    { login, register } = useAuth();
  const query = new URLSearchParams(loc.search);
  const [signup, setSignup] = useState(query.has("cadastro")),
    [forgot, setForgot] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
  });
  const [error, setError] = useState(""),
    [loading, setLoading] = useState(false),
    [notice, setNotice] = useState("");
  async function submit(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      if (signup) {
        await register(form);
      } else await login(form.email, form.password);
      const redirect = query.get("redirect");
      nav(redirect?.startsWith("/") ? redirect : "/painel");
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }
  async function recover(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const result = await api("/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email: form.email }),
      });
      setNotice(result.message);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }
  return (
    <div className="auth-page">
      <div className="auth-brand">
        <Link to="/" className="back">
          ← Voltar ao início
        </Link>
        <div>
          <ShieldCheck />
          <h1>Conhecimento que fortalece o cuidado.</h1>
          <p>Capacitação especializada para o ambiente hospitalar.</p>
        </div>
      </div>
      <div className="auth-form">
        <div className="auth-box">
          <span className="eyebrow">
            {forgot
              ? "Recuperação de acesso"
              : signup
                ? "Comece agora"
                : "Bem-vindo de volta"}
          </span>
          <h2>
            {forgot
              ? "Recupere sua senha"
              : signup
                ? "Crie sua conta"
                : "Entre na plataforma"}
          </h2>
          <p>
            {forgot
              ? "Informe seu e-mail para receber as instruções de recuperação."
              : signup
                ? "Tenha acesso ao catálogo e às trilhas de aprendizagem."
                : "Use suas credenciais para continuar."}
          </p>
          {error && <div className="alert error">{error}</div>}
          {notice && <div className="alert success">{notice}</div>}
          <form onSubmit={forgot ? recover : submit}>
            {signup && (
              <label>
                Nome completo
                <input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                  placeholder="Seu nome"
                />
              </label>
            )}
            <label>
              {signup || forgot ? "E-mail" : "Login"}
              <input
                type={signup || forgot ? "email" : "text"}
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required
              />
            </label>
            {!forgot && (
              <label>
                Senha
                <input
                  type="password"
                  value={form.password}
                  onChange={(e) =>
                    setForm({ ...form, password: e.target.value })
                  }
                  required
                  minLength={signup ? 10 : 1}
                />
              </label>
            )}
            <button className="btn full" disabled={loading}>
              {loading
                ? "Aguarde..."
                : forgot
                  ? "Enviar instruções"
                  : signup
                    ? "Criar conta"
                    : "Entrar"}
            </button>
          </form>
          {!signup && !forgot && (
            <button className="switch-auth" onClick={() => setForgot(true)}>
              Esqueci minha senha
            </button>
          )}
          <button
            className="switch-auth"
            onClick={() => {
              if (forgot) {
                setForgot(false);
                setNotice("");
              } else setSignup(!signup);
            }}
          >
            {forgot
              ? "Voltar ao login"
              : signup
                ? "Já possui conta? Entrar"
                : "Ainda não possui conta? Criar agora"}
          </button>
        </div>
      </div>
    </div>
  );
}
function Footer() {
  return (
    <footer>
      <div className="container">
        <div>
          <strong>Okamed Academy</strong>
          <p>
            Capacitação hospitalar que transforma conhecimento em cuidado
            seguro.
          </p>
        </div>
        <div>
          <Link to="/cursos">Cursos</Link>
          <Link to="/ao-vivo">Ao vivo</Link>
          <Link to="/empresas">Para hospitais</Link>
        </div>
        <span>© 2026 Okamed Academy</span>
      </div>
    </footer>
  );
}

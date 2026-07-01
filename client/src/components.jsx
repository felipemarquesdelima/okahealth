import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import {
  Award,
  BarChart3,
  BookOpen,
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Clock3,
  LayoutDashboard,
  LogOut,
  Menu,
  KeyRound,
  Radio,
  ShieldCheck,
  SquarePen,
  Stethoscope,
  UserRound,
  Users,
  X,
  GraduationCap,
  FileBarChart,
  ArrowRight,
  Settings,
} from "lucide-react";
import { useAuth } from "./AuthContext";

export const money = (v) =>
  Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const dateTime = (v) =>
  new Date(v).toLocaleString("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  });
export function Logo({ light = false }) {
  return (
    <Link className={`logo ${light ? "light" : ""}`} to="/">
      <span>
        <ShieldCheck size={23} />
      </span>
      Okamed <b>Academy</b>
    </Link>
  );
}
export function Header() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <header className="header">
      <div className="container header-in">
        <Logo />
        <button
          className="menu-btn"
          onClick={() => setOpen(!open)}
          aria-label="Menu"
        >
          {open ? <X /> : <Menu />}
        </button>
        <nav className={open ? "open" : ""} onClick={close}>
          <NavLink to="/cursos">
            <BookOpen />
            Cursos
          </NavLink>
          <NavLink to="/ao-vivo">
            <Radio />
            Ao vivo
          </NavLink>
          <NavLink to="/empresas">
            <Building2 />
            Para hospitais
          </NavLink>
          {user ? (
            <>
              <NavLink className="btn small" to="/painel">
                Abrir painel
              </NavLink>
              <button className="link-btn" onClick={logout}>
                Sair
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login">Entrar</NavLink>
              <Link className="btn small" to="/login?cadastro=1">
                Criar conta
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
const roleNames = {
  student: "Aluno",
  instructor: "Instrutor",
  company: "Empresa / Hospital",
  admin: "Administrador",
};
const hasPermission = (user, permission) =>
  user?.permissions?.length
    ? user.permissions.includes(permission)
    : user?.role === "admin";

const managementNavigation = [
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
];

const managementPath = (section) =>
  section === "dashboard" ? "/gestao" : `/gestao?secao=${section}`;

export function AppShell({ children }) {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const isManagementRoute = location.pathname === "/gestao";
  const requestedManagementSection =
    new URLSearchParams(location.search).get("secao") || "dashboard";
  const [managementOpen, setManagementOpen] = useState(isManagementRoute);
  const close = () => setOpen(false);
  const visibleManagementNavigation = managementNavigation.filter(
    ([id, , , permission]) => id === "dashboard" || hasPermission(user, permission),
  );
  const currentManagementSection = visibleManagementNavigation.some(
    ([id]) => id === requestedManagementSection,
  )
    ? requestedManagementSection
    : "dashboard";

  useEffect(() => {
    if (isManagementRoute) setManagementOpen(true);
  }, [isManagementRoute]);

  function signOut() {
    logout();
    nav("/login");
  }

  function toggleManagement() {
    if (!isManagementRoute) {
      setManagementOpen(true);
      nav("/gestao");
      return;
    }
    setManagementOpen((value) => !value);
  }

  return (
    <div className="app-shell">
      <button
        className={`side-overlay ${open ? "show" : ""}`}
        onClick={close}
        aria-label="Fechar menu"
      />
      <aside className={open ? "side open" : "side"}>
        <div className="side-top">
          <Logo light />
          <button onClick={close} className="side-close">
            <X />
          </button>
        </div>
        <div className="user-card">
          <div className="avatar">{user?.name?.[0]}</div>
          <div>
            <strong>{user?.name}</strong>
            <span>{roleNames[user?.role]}</span>
          </div>
        </div>
        <nav>
          <NavLink to="/painel" onClick={close}>
            <LayoutDashboard />
            Visão geral
          </NavLink>
          {user?.role === "student" && (
            <>
              <NavLink to="/meus-cursos" onClick={close}>
                <BookOpen />
                Meus cursos
              </NavLink>
              <NavLink to="/certificados" onClick={close}>
                <GraduationCap />
                Certificados
              </NavLink>
            </>
          )}
          <NavLink to="/cursos" onClick={close}>
            <BookOpen />
            Catálogo
          </NavLink>
          <NavLink to="/ao-vivo" onClick={close}>
            <CalendarDays />
            Treinamentos ao vivo
          </NavLink>
          {(user?.role !== "student" || hasPermission(user, "reports.view")) && (
            <NavLink to="/relatorios" onClick={close}>
              <FileBarChart />
              Relatórios
            </NavLink>
          )}
          {user?.role === "company" && (
            <NavLink to="/equipe" onClick={close}>
              <Users />
              Colaboradores
            </NavLink>
          )}
          {hasPermission(user, "admin.access") && (
            <div className={`side-group ${managementOpen ? "open" : ""}`}>
              <button
                type="button"
                className={`side-group-trigger ${isManagementRoute ? "active" : ""}`}
                onClick={toggleManagement}
                aria-expanded={managementOpen}
              >
                <Settings />
                <span>Gestão da plataforma</span>
                <ChevronDown className="side-group-chevron" />
              </button>
              {managementOpen && (
                <div className="side-subnav">
                  {visibleManagementNavigation.map(([id, label, Icon]) => (
                    <Link
                      key={id}
                      to={managementPath(id)}
                      onClick={close}
                      className={
                        isManagementRoute && currentManagementSection === id
                          ? "active"
                          : ""
                      }
                    >
                      <Icon />
                      <span>{label}</span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}
        </nav>
        <button className="logout" onClick={signOut}>
          <LogOut />
          Encerrar sessão
        </button>
      </aside>
      <main className="app-main">
        <div className="mobile-appbar">
          <button onClick={() => setOpen(true)}>
            <Menu />
          </button>
          <Logo />
          <span>{roleNames[user?.role]}</span>
        </div>
        {children}
      </main>
    </div>
  );
}
export function PageHead({ eyebrow, title, children, action }) {
  return (
    <div className="page-head">
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        {children && <p>{children}</p>}
      </div>
      {action}
    </div>
  );
}
const practiceAreaLabels = {
  assistencia: "Assistência em saúde",
  engenharia_clinica: "Engenharia clínica",
  administrativo: "Administrativo hospitalar",
  gestao: "Gestão em saúde",
  outro: "Capacitação hospitalar",
};
const statusLabels = {
  active: "Em andamento",
  approved: "Publicado",
  completed: "Concluído",
  draft: "Rascunho",
  inactive: "Inativo",
  pending: "Em revisão",
  published: "Publicado",
};
export function CourseCard({ course }) {
  const area = practiceAreaLabels[course.practice_area] || course.category;
  const progress =
    course.progress === undefined || course.progress === null
      ? null
      : Math.max(0, Math.min(100, Number(course.progress) || 0));
  const isFree = Number(course.price) <= 0;
  const hasCertificate = course.certificate_enabled !== 0;
  return (
    <article className="course-card">
      <Link
        className={`course-cover c${(course.id % 4) + 1}`}
        to={`/cursos/${course.id}`}
      >
        <span>{area}</span>
        <Stethoscope size={42} />
      </Link>
      <div className="course-body">
        <div className="meta">
          <span>
            <Clock3 />
            {course.duration}h
          </span>
          {course.lesson_count !== undefined && (
            <span>
              <BookOpen />
              {course.lesson_count} aulas
            </span>
          )}
          {hasCertificate && (
            <span>
              <Award />
              Certificado
            </span>
          )}
        </div>
        <h3>
          <Link to={`/cursos/${course.id}`}>{course.title}</Link>
        </h3>
        <p>{course.description}</p>
        <small className="audience">
          <Users />
          <span>
            <b>Público</b>
            {course.audience || "Profissionais de saúde"}
          </span>
        </small>
        {course.instructor && (
          <small className="course-instructor">
            <UserRound />
            Instrutor: {course.instructor}
          </small>
        )}
        {progress !== null && <Progress value={progress} />}
        <div className="course-foot">
          <div>
            <small>{isFree ? "Acesso" : "Investimento"}</small>
            <strong>{isFree ? "Gratuito" : money(course.price)}</strong>
          </div>
          <div className="course-actions">
            {course.status && (
              <span className={`status ${course.status}`}>
                <CheckCircle2 />
                {statusLabels[course.status] || course.status}
              </span>
            )}
            <Link
              aria-label={`Ver detalhes de ${course.title}`}
              to={`/cursos/${course.id}`}
            >
              Ver curso <ArrowRight />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
export function Progress({ value }) {
  return (
    <div className="progress-wrap">
      <div className="progress">
        <i style={{ width: `${value}%` }} />
      </div>
      <span>{value}%</span>
    </div>
  );
}
export function Loader() {
  return (
    <div className="loader">
      <i />
      <span>Carregando...</span>
    </div>
  );
}
export function Empty({ title, children }) {
  return (
    <div className="empty">
      <BookOpen />
      <h3>{title}</h3>
      <p>{children}</p>
    </div>
  );
}
export function Toast({ message, type = "success", onClose }) {
  if (!message) return null;
  return (
    <div className={`toast ${type}`}>
      <span>{message}</span>
      <button onClick={onClose}>×</button>
    </div>
  );
}
export function RequireAuth({ children, roles, permissions }) {
  const { user } = useAuth();
  const nav = useNavigate();
  if (!user)
    return (
      <div className="auth-required">
        <ShieldCheck />
        <h2>Acesso protegido</h2>
        <p>Entre na sua conta para acessar esta área.</p>
        <button className="btn" onClick={() => nav("/login")}>
          Fazer login
        </button>
      </div>
    );
  if (roles && !roles.includes(user.role))
    return (
      <div className="auth-required">
        <ShieldCheck />
        <h2>Acesso não permitido</h2>
        <p>Seu perfil não possui permissão para esta área.</p>
        <button className="btn" onClick={() => nav("/painel")}>
          Voltar ao painel
        </button>
      </div>
    );
  if (
    permissions?.length &&
    !permissions.some((permission) => hasPermission(user, permission))
  )
    return (
      <div className="auth-required">
        <ShieldCheck />
        <h2>Acesso não permitido</h2>
        <p>Seu usuário não possui permissão para esta área.</p>
        <button className="btn" onClick={() => nav("/painel")}>
          Voltar ao painel
        </button>
      </div>
    );
  return children;
}
export const icons = { Building2, CalendarDays, GraduationCap, Users };

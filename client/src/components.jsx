import { Link, NavLink, useNavigate } from "react-router-dom";
import { useState } from "react";
import {
  BookOpen,
  Building2,
  CalendarDays,
  Award,
  CheckCircle2,
  Clock3,
  LayoutDashboard,
  LogOut,
  Menu,
  Radio,
  ShieldCheck,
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
export function AppShell({ children }) {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  function signOut() {
    logout();
    nav("/login");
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
        <nav onClick={close}>
          <NavLink to="/painel">
            <LayoutDashboard />
            Visão geral
          </NavLink>
          {user?.role === "student" && (
            <>
              <NavLink to="/meus-cursos">
                <BookOpen />
                Meus cursos
              </NavLink>
              <NavLink to="/certificados">
                <GraduationCap />
                Certificados
              </NavLink>
            </>
          )}
          <NavLink to="/cursos">
            <BookOpen />
            Catálogo
          </NavLink>
          <NavLink to="/ao-vivo">
            <CalendarDays />
            Treinamentos ao vivo
          </NavLink>
          {(user?.role !== "student" || hasPermission(user, "reports.view")) && (
            <NavLink to="/relatorios">
              <FileBarChart />
              Relatórios
            </NavLink>
          )}
          {user?.role === "company" && (
            <NavLink to="/equipe">
              <Users />
              Colaboradores
            </NavLink>
          )}
          {hasPermission(user, "admin.access") && (
            <>
              <NavLink to="/gestao">
                <Settings />
                Gestão da plataforma
              </NavLink>
              <NavLink to="/usuarios">
                <Users />
                Usuários
              </NavLink>
            </>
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

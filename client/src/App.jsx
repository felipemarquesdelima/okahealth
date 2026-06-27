import { Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./AuthContext";
import { RequireAuth } from "./components";
import { Companies, Home, Login, NotFound } from "./pages/Public";
import { CourseDetail, Courses } from "./pages/Courses";
import { Certificates, MyCourses, Player, Quiz } from "./pages/Learning";
import { LiveList, LiveRoom } from "./pages/Live";
import { Dashboard, Reports, Team, UsersPage } from "./pages/Dashboard";
import { AdminManage } from "./pages/AdminManage";
function Protected({ children, roles }) {
  return <RequireAuth roles={roles}>{children}</RequireAuth>;
}
function AppRoutes() {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route
        path="/login"
        element={user ? <Navigate to="/painel" /> : <Login />}
      />
      <Route path="/cursos" element={<Courses />} />
      <Route path="/cursos/:id" element={<CourseDetail />} />
      <Route path="/empresas" element={<Companies />} />
      <Route path="/ao-vivo" element={<LiveList />} />
      <Route path="/sala/:id" element={<LiveRoom />} />
      <Route
        path="/painel"
        element={
          <Protected>
            <Dashboard />
          </Protected>
        }
      />
      <Route
        path="/meus-cursos"
        element={
          <Protected roles={["student"]}>
            <MyCourses />
          </Protected>
        }
      />
      <Route
        path="/aprender/:courseId"
        element={
          <Protected roles={["student"]}>
            <Player />
          </Protected>
        }
      />
      <Route
        path="/prova/:courseId"
        element={
          <Protected roles={["student"]}>
            <Quiz />
          </Protected>
        }
      />
      <Route
        path="/certificados"
        element={
          <Protected roles={["student"]}>
            <Certificates />
          </Protected>
        }
      />
      <Route
        path="/relatorios"
        element={
          <Protected roles={["instructor", "company", "admin"]}>
            <Reports />
          </Protected>
        }
      />
      <Route
        path="/gestao"
        element={
          <Protected roles={["admin"]}>
            <AdminManage />
          </Protected>
        }
      />
      <Route
        path="/usuarios"
        element={
          <Protected roles={["admin"]}>
            <UsersPage />
          </Protected>
        }
      />
      <Route
        path="/equipe"
        element={
          <Protected roles={["company"]}>
            <Team />
          </Protected>
        }
      />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
}

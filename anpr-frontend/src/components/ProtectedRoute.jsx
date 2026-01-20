import { Navigate, Outlet } from "react-router-dom";

export default function ProtectedRoute({ role, children }) {
  // 🔐 Leer token desde sessionStorage (pestaña independiente)
  const token = sessionStorage.getItem("token");

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  try {
    const payload = JSON.parse(atob(token.split(".")[1]));

    const userRole =
      payload.role ||
      payload.roles?.[0] ||
      payload.type ||
      null;

    if (!userRole) {
      return <Navigate to="/login" replace />;
    }

    // 🔐 Normalizar y validar rol
    if (role && userRole.toUpperCase() !== role.toUpperCase()) {
      return <Navigate to="/login" replace />;
    }

    // ✅ Renderizar ruta protegida
    return children ? children : <Outlet />;

  } catch (error) {
    // 🧹 Token inválido o corrupto
    sessionStorage.removeItem("token");
    return <Navigate to="/login" replace />;
  }
}

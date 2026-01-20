import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Login from "./auth/Login";
import ProtectedRoute from "./components/ProtectedRoute";

// ================= GUARDIA =================
import GuardLayout from "./pages/guard/GuardLayout";
import GuardDashboard from "./pages/guard/GuardDashboard";
import GuardPersons from "./pages/guard/GuardPersons";
import GuardVehicles from "./pages/guard/GuardVehicles";
import GuardHistory from "./pages/guard/GuardHistory";

// ================= ADMIN =================
import AdminLayout from "./pages/admin/AdminLayout";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminApprovals from "./pages/admin/AdminApprovals";
import AdminHistory from "./pages/admin/AdminHistory";
import AdminCameras from "./pages/admin/AdminCameras";

// 🆕 NUEVO – Gestión de Personas ADMIN
import AdminPersons from "./pages/admin/AdminPersons";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* ================= LOGIN ================= */}
        <Route path="/login" element={<Login />} />

        {/* ================= GUARDIA ================= */}
        <Route
          path="/guard"
          element={
            <ProtectedRoute role="GUARDIA">
              <GuardLayout />
            </ProtectedRoute>
          }
        >
          {/* Dashboard OCR */}
          <Route index element={<GuardDashboard />} />

          {/* Personas (docentes) */}
          <Route path="persons" element={<GuardPersons />} />

          {/* Vehículos */}
          <Route path="vehicles" element={<GuardVehicles />} />

          {/* Historial */}
          <Route path="history" element={<GuardHistory />} />
        </Route>

        {/* ================= ADMIN ================= */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute role="ADMIN">
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          {/* Dashboard */}
          <Route index element={<AdminDashboard />} />

          {/* Aprobación de vehículos */}
          <Route path="approvals" element={<AdminApprovals />} />

          {/* 🆕 Gestión completa de personas */}
          <Route path="persons" element={<AdminPersons />} />

          {/* Historial completo */}
          <Route path="history" element={<AdminHistory />} />

          {/* Cámaras */}
          <Route path="cameras" element={<AdminCameras />} />
        </Route>

        {/* ================= DEFAULT ================= */}
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="*" element={<Navigate to="/login" replace />} />

      </Routes>
    </BrowserRouter>
  );
}

import { Outlet, useNavigate, useLocation } from "react-router-dom";
import { useState } from "react";

export default function GuardLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    localStorage.clear();
    navigate("/login", { replace: true });
  };

  const isActive = (path) =>
    location.pathname === path
      ? "bg-white text-red-700"
      : "bg-red-600 text-white hover:bg-red-500";

  const NavButton = ({ path, label }) => (
    <button
      onClick={() => {
        navigate(path);
        setMenuOpen(false);
      }}
      className={`px-3 py-2 rounded text-sm font-semibold w-full md:w-auto text-left md:text-center ${isActive(
        path
      )}`}
    >
      {label}
    </button>
  );

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col">

      {/* ================= HEADER ================= */}
      <header className="bg-red-700 text-white px-4 py-3 flex justify-between items-center">
        <h1 className="text-lg md:text-xl font-bold">
          Sistema ANPR – Guardia
        </h1>

        {/* BOTÓN HAMBURGUESA (MÓVIL) */}
        <button
          className="md:hidden text-white focus:outline-none"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          ☰
        </button>

        {/* MENÚ DESKTOP */}
        <nav className="hidden md:flex gap-2 items-center">
          <NavButton path="/guard" label="Dashboard" />
          <NavButton path="/guard/persons" label="Docentes" />
          <NavButton path="/guard/vehicles" label="Vehículos" />
          <NavButton path="/guard/history" label="Historial" />

          <button
            onClick={handleLogout}
            className="bg-white text-red-700 px-3 py-2 rounded hover:bg-gray-200 text-sm font-semibold"
          >
            Cerrar sesión
          </button>
        </nav>
      </header>

      {/* ================= MENÚ MÓVIL ================= */}
      {menuOpen && (
        <div className="md:hidden bg-red-700 px-4 py-3 space-y-2">
          <NavButton path="/guard" label="Dashboard" />
          <NavButton path="/guard/persons" label="Docentes" />
          <NavButton path="/guard/vehicles" label="Vehículos" />
          <NavButton path="/guard/history" label="Historial" />

          <button
            onClick={handleLogout}
            className="w-full bg-white text-red-700 px-3 py-2 rounded hover:bg-gray-200 text-sm font-semibold"
          >
            Cerrar sesión
          </button>
        </div>
      )}

      {/* ================= CONTENIDO ================= */}
      <main className="flex-1 p-4 md:p-6">
        <Outlet />
      </main>

      {/* ================= FOOTER ================= */}
      <footer className="text-center text-xs text-gray-500 py-3">
        © 2025 Sistema ANPR – ESPOCH
      </footer>
    </div>
  );
}

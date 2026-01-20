import { useEffect, useState } from "react";
import { api } from "../../api/api";

export default function GuardPersons() {
  const [persons, setPersons] = useState([]);
  const [form, setForm] = useState({
    full_name: "",
    ci: "",
    type: "DOCENTE",
    career: "",
  });

  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);
  const [loading, setLoading] = useState(false);

  // =========================
  // VALIDACIONES
  // =========================
  const isValidCI = /^[0-9]{10}$/.test(form.ci);
  const isValidName = /^[A-Za-zÁÉÍÓÚáéíóúÑñ\s]+$/.test(form.full_name);

  const isCareerValid =
    form.type !== "DOCENTE" || form.career.trim().length > 2;

  const formValid = isValidCI && isValidName && isCareerValid;

  // =========================
  // OBTENER PERSONAS
  // =========================
  const fetchPersons = async () => {
    try {
      setError(null);
      const res = await api.get("/persons");
      setPersons(Array.isArray(res.data) ? res.data : []);
    } catch {
      setPersons([]);
      setError("❌ No se pudo cargar la lista de personas.");
    }
  };

  useEffect(() => {
    fetchPersons();
  }, []);

  // =========================
  // REGISTRAR PERSONA
  // =========================
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);
    setLoading(true);

    try {
      await api.post("/persons", {
        full_name: form.full_name.trim(),
        ci: form.ci,
        type: form.type,
        career: form.type === "DOCENTE" ? form.career.trim() : undefined,
      });

      setSuccessMessage("✅ Persona registrada correctamente.");
      setForm({
        full_name: "",
        ci: "",
        type: "DOCENTE",
        career: "",
      });

      fetchPersons();

      setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err) {
      if (
        err.response?.data?.message?.toLowerCase().includes("registrad")
      ) {
        setError("⚠️ Esta persona ya está registrada.");
      } else {
        setError("❌ Error al registrar la persona.");
      }

      setTimeout(() => setError(null), 4000);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold text-red-700">
        Gestión de Personas
      </h2>

      {/* MENSAJES */}
      {error && (
        <div className="p-3 rounded bg-red-100 text-red-700 font-semibold border">
          {error}
        </div>
      )}

      {successMessage && (
        <div className="p-3 rounded bg-green-100 text-green-700 font-semibold border">
          {successMessage}
        </div>
      )}

      {/* ================= FORMULARIO ================= */}
      <form
        onSubmit={handleSubmit}
        className="bg-white p-6 rounded-lg shadow grid grid-cols-1 md:grid-cols-4 gap-4"
      >
        {/* NOMBRE */}
        <div>
          <label className="text-sm font-semibold mb-1 block">
            Nombre completo
          </label>
          <input
            className="border p-2 rounded w-full"
            value={form.full_name}
            onChange={(e) =>
              setForm({
                ...form,
                full_name: e.target.value.replace(
                  /[^A-Za-zÁÉÍÓÚáéíóúÑñ\s]/g,
                  ""
                ),
              })
            }
            required
          />
        </div>

        {/* CÉDULA */}
        <div>
          <label className="text-sm font-semibold mb-1 block">
            Cédula
          </label>
          <input
            className="border p-2 rounded w-full"
            value={form.ci}
            maxLength={10}
            onChange={(e) =>
              setForm({
                ...form,
                ci: e.target.value.replace(/\D/g, ""),
              })
            }
            required
          />
        </div>

        {/* TIPO */}
        <div>
          <label className="text-sm font-semibold mb-1 block">
            Tipo de persona
          </label>
          <select
            className="border p-2 rounded w-full"
            value={form.type}
            onChange={(e) =>
              setForm({
                ...form,
                type: e.target.value,
                career: "",
              })
            }
          >
            <option value="DOCENTE">Docente</option>
            <option value="ADMINISTRATIVO">Administrativo</option>
            <option value="VISITA">Visita externa</option>
          </select>
        </div>

        {/* CARRERA (solo DOCENTE) */}
        {form.type === "DOCENTE" && (
          <div>
            <label className="text-sm font-semibold mb-1 block">
              Carrera
            </label>
            <input
              className="border p-2 rounded w-full"
              value={form.career}
              onChange={(e) =>
                setForm({ ...form, career: e.target.value })
              }
              required
            />
          </div>
        )}

        {/* BOTÓN */}
        <div className="md:col-span-4">
          <button
            type="submit"
            disabled={!formValid || loading}
            className={`w-full py-2 rounded font-semibold text-white ${
              formValid
                ? "bg-green-600 hover:bg-green-700"
                : "bg-gray-400 cursor-not-allowed"
            }`}
          >
            {loading ? "Registrando..." : "Registrar persona"}
          </button>
        </div>
      </form>

      {/* ================= TABLA ================= */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="w-full border text-sm">
          <thead className="bg-gray-200">
            <tr>
              <th className="border px-2 py-2">Nombre</th>
              <th className="border px-2 py-2">Cédula</th>
              <th className="border px-2 py-2">Tipo</th>
              <th className="border px-2 py-2">Carrera</th>
            </tr>
          </thead>
          <tbody>
            {persons.length === 0 && (
              <tr>
                <td colSpan="4" className="text-center py-6 text-gray-500">
                  No hay personas registradas
                </td>
              </tr>
            )}

            {persons.map((p) => (
              <tr key={p.id}>
                <td className="border px-2 py-2">{p.full_name}</td>
                <td className="border px-2 py-2 font-mono">{p.ci}</td>
                <td className="border px-2 py-2 text-center">
                  {p.type}
                </td>
                <td className="border px-2 py-2">
                  {p.career || "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

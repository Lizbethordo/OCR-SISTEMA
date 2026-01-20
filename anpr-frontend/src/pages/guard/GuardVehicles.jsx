import { useEffect, useState } from "react";
import { api } from "../../api/api";

/* ===============================
   VALIDACIONES ECUADOR
================================ */
// Formato oficial ECUADOR: AAA-0123 / AAA-1234
const PLATE_REGEX = /^[A-Z]{3}-[0-9]{3,4}$/;

// Solo letras (incluye tildes y ñ)
const NAME_REGEX = /^[A-Za-zÁÉÍÓÚáéíóúÑñ ]+$/;

export default function GuardVehicles() {
  /* ===============================
     STATES
  ================================ */
  const [vehicles, setVehicles] = useState([]);
  const [persons, setPersons] = useState([]);
  const [error, setError] = useState(null);

  const [form, setForm] = useState({
    plate: "",
    owner_name: "",
    person_id: "",
  });

  /* ===============================
     LOAD DATA
  ================================ */
  useEffect(() => {
    fetchVehicles();
    fetchPersons();
  }, []);

  const fetchVehicles = async () => {
    try {
      setError(null);
      const res = await api.get("/vehicles");
      setVehicles(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      if (err.response?.status === 401) {
        setError("❌ No autorizado para ver vehículos.");
      } else {
        setError("❌ Error al cargar vehículos.");
      }
      setVehicles([]);
    }
  };

  const fetchPersons = async () => {
    try {
      const res = await api.get("/persons");
      setPersons(Array.isArray(res.data) ? res.data : []);
    } catch {
      setPersons([]); // 🔒 evita error en map
    }
  };

  /* ===============================
     INPUT HANDLERS
  ================================ */

  // 🔑 PLACA ECUADOR con guion automático
  const handlePlateChange = (e) => {
    let value = e.target.value
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "");

    if (value.length > 3) {
      value = value.slice(0, 3) + "-" + value.slice(3);
    }

    value = value.slice(0, 8);
    setForm({ ...form, plate: value });
  };

  // 🔑 NOMBRE: solo letras
  const handleOwnerChange = (e) => {
    const value = e.target.value.replace(
      /[^A-Za-zÁÉÍÓÚáéíóúÑñ ]/g,
      ""
    );
    setForm({ ...form, owner_name: value });
  };

  /* ===============================
     SUBMIT
  ================================ */
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!PLATE_REGEX.test(form.plate)) {
      setError("Placa inválida. Formato correcto: AEC-0123");
      return;
    }

    if (!NAME_REGEX.test(form.owner_name) || form.owner_name.length < 3) {
      setError("El nombre solo debe contener letras y espacios");
      return;
    }

    if (!form.person_id) {
      setError("Debe seleccionar un docente");
      return;
    }

    try {
      // 🔑 IMPORTANTE:
      // El backend deja is_authorized = false
      // → estado PENDIENTE_APROBACION
      await api.post("/vehicles", {
        plate: form.plate,
        owner_name: form.owner_name.trim(),
        person_id: Number(form.person_id),
      });

      setForm({ plate: "", owner_name: "", person_id: "" });
      fetchVehicles();
    } catch (err) {
      if (err.response?.status === 401) {
        setError("❌ No autorizado para registrar vehículos.");
      } else {
        setError(
          err.response?.data?.message ||
            "❌ Error al registrar vehículo"
        );
      }
    }
  };

  /* ===============================
     UI
  ================================ */
  return (
    <div className="space-y-6">

      {/* ================= FORM ================= */}
      <div className="bg-white p-6 rounded shadow">
        <h2 className="text-xl font-bold mb-4">🚗 Registrar vehículo</h2>

        {error && (
          <p className="text-red-600 mb-3 font-semibold">{error}</p>
        )}

        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 md:grid-cols-4 gap-4"
        >
          <input
            className="border p-2 rounded uppercase font-mono tracking-widest"
            placeholder="Placa (AEC-0123)"
            value={form.plate}
            onChange={handlePlateChange}
            required
          />

          <input
            className="border p-2 rounded"
            placeholder="Propietario (solo letras)"
            value={form.owner_name}
            onChange={handleOwnerChange}
            required
          />

          <select
            className="border p-2 rounded"
            value={form.person_id}
            onChange={(e) =>
              setForm({ ...form, person_id: e.target.value })
            }
            required
          >
            <option value="">Seleccionar docente</option>
            {Array.isArray(persons) &&
              persons.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.full_name}
                </option>
              ))}
          </select>

          <button className="bg-green-600 text-white rounded hover:bg-green-700 font-semibold">
            Registrar
          </button>
        </form>
      </div>

      {/* ================= TABLE ================= */}
      <div className="bg-white p-6 rounded shadow">
        <h2 className="text-xl font-bold mb-4">📋 Vehículos registrados</h2>

        <table className="w-full border text-sm">
          <thead className="bg-gray-200">
            <tr>
              <th className="border px-2 py-1">Placa</th>
              <th className="border px-2 py-1">Propietario</th>
              <th className="border px-2 py-1">Docente</th>
              <th className="border px-2 py-1">Estado</th>
            </tr>
          </thead>
          <tbody>
            {vehicles.length === 0 && (
              <tr>
                <td colSpan="4" className="text-center py-4 text-gray-500">
                  No hay vehículos registrados
                </td>
              </tr>
            )}

            {vehicles.map((v) => (
              <tr key={v.id}>
                <td className="border px-2 py-1 font-mono">
                  {v.plate}
                </td>
                <td className="border px-2 py-1">
                  {v.owner_name}
                </td>
                <td className="border px-2 py-1">
                  {v.person?.full_name || "—"}
                </td>
                <td className="border px-2 py-1 font-bold">
                  {v.is_authorized ? (
                    <span className="text-green-600">
                      AUTORIZADO
                    </span>
                  ) : (
                    <span className="text-yellow-600">
                      PENDIENTE
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

    </div>
  );
}

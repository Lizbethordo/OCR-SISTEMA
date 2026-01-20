import { useEffect, useState } from "react";
import { api } from "../../api/api";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import { CheckCircle, XCircle, AlertCircle, Download, Upload, Plus, Search, Filter, RefreshCw } from "lucide-react";

export default function AdminApprovals() {
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // filtros
  const [filterPlate, setFilterPlate] = useState("");
  const [filterStatus, setFilterStatus] = useState("ALL");

  // paginación
  const [page, setPage] = useState(1);
  const perPage = 5;

  // modal acciones
  const [modal, setModal] = useState(null);

  // registrar vehículo
  const [showRegister, setShowRegister] = useState(false);
  const [plate, setPlate] = useState("");
  const [owner, setOwner] = useState("");
  const [personId, setPersonId] = useState("");
  const [persons, setPersons] = useState([]);
  
  // toast notification
  const [toast, setToast] = useState({ show: false, message: "", type: "" });

  // errores de validación
  const [errors, setErrors] = useState({
    plate: "",
    owner: ""
  });

  // ===============================
  // VALIDACIONES MEJORADAS
  // ===============================
  
  // Validación específica para placas ecuatorianas
  const validateEcuadorianPlate = (plate) => {
    // Patrones válidos para placas ecuatorianas:
    // 1. Formato antiguo: AAA-000 (3 letras, guión, 3 números)
    // 2. Formato nuevo: AAA-0000 (3 letras, guión, 4 números)
    // 3. Sin guión: AAA000 o AAA0000
    const plateRegex = /^[A-Z]{3}[-]?[0-9]{3,4}$/;
    return plateRegex.test(plate);
  };

  // Validación de solo letras para nombres
  const validateLettersOnly = (value) => {
    // Permite letras (incluyendo acentos), espacios y apóstrofes para nombres
    const nameRegex = /^[A-Za-zÁÉÍÓÚáéíóúÑñÜü\s']+$/;
    return nameRegex.test(value);
  };

  // Validar y formatear placa
  const handlePlateChange = (value) => {
    // Convertir a mayúsculas y eliminar espacios
    let formatted = value.toUpperCase().replace(/\s/g, '');
    
    // Solo permite letras, números y guiones
    formatted = formatted.replace(/[^A-Z0-9-]/g, '');
    
    // Limitar longitud máxima
    if (formatted.length > 10) {
      formatted = formatted.substring(0, 10);
    }
    
    setPlate(formatted);
    
    // Validación en tiempo real
    if (formatted && !validateEcuadorianPlate(formatted)) {
      setErrors(prev => ({
        ...prev,
        plate: "Formato de placa inválido. Ejemplos válidos: ABC-123, ABC-1234"
      }));
    } else {
      setErrors(prev => ({ ...prev, plate: "" }));
    }
  };

  // Validar y formatear nombre
  const handleOwnerChange = (value) => {
    // Solo permite letras, espacios y apóstrofes
    let formatted = value;
    
    // Eliminar números y caracteres especiales excepto apóstrofes y espacios
    formatted = formatted.replace(/[^A-Za-zÁÉÍÓÚáéíóúÑñÜü\s']/g, '');
    
    // Limitar longitud máxima
    if (formatted.length > 50) {
      formatted = formatted.substring(0, 50);
    }
    
    setOwner(formatted);
    
    // Validación en tiempo real
    if (formatted && !validateLettersOnly(formatted)) {
      setErrors(prev => ({
        ...prev,
        owner: "Solo se permiten letras, espacios y apóstrofes"
      }));
    } else {
      setErrors(prev => ({ ...prev, owner: "" }));
    }
  };

  // Validar formato de nombre completo (al menos nombre y apellido)
  const validateFullName = (name) => {
    const trimmedName = name.trim();
    const parts = trimmedName.split(/\s+/);
    return parts.length >= 2 && parts.every(part => part.length >= 2);
  };

  // ===============================
  // Mostrar notificación toast
  // ===============================
  const showToast = (message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: "", type: "" }), 3000);
  };

  // ===============================
  // Cargar vehículos con intervalo de sincronización
  // ===============================
  const loadVehicles = async () => {
    try {
      setLoading(true);
      setError("");
      const res = await api.get("/vehicles");
      setVehicles(Array.isArray(res.data) ? res.data : []);
    } catch {
      setError("No se pudieron cargar los vehículos");
    } finally {
      setLoading(false);
    }
  };

  const loadPersons = async () => {
    const res = await api.get("/persons");
    setPersons(res.data || []);
  };

  useEffect(() => {
    // Cargar datos iniciales
    loadVehicles();
    loadPersons();

    // Configurar intervalo de sincronización cada 6 segundos
    const interval = setInterval(() => {
      loadVehicles();
    }, 6000);

    // Limpiar intervalo al desmontar el componente
    return () => clearInterval(interval);
  }, []);

  // ===============================
  // Acciones backend MEJORADAS
  // ===============================
  const approveVehicle = async (id) => {
    try {
      await api.patch(`/vehicles/${id}/approve`);
      loadVehicles();
      showToast("Vehículo aprobado exitosamente", "success");
    } catch {
      showToast("Error al aprobar el vehículo", "error");
    }
  };

  const rejectVehicle = async (id) => {
    try {
      await api.patch(`/vehicles/${id}/reject`);
      loadVehicles();
      showToast("Vehículo rechazado", "warning");
    } catch {
      showToast("Error al rechazar el vehículo", "error");
    }
  };

  const deleteVehicle = async (id) => {
    try {
      await api.delete(`/vehicles/${id}`);
      loadVehicles();
      showToast("Vehículo eliminado permanentemente", "info");
    } catch {
      showToast("Error al eliminar el vehículo", "error");
    }
  };

  // Cambiar estado del vehículo (toggle entre aprobado/rechazado)
  const toggleVehicleStatus = async (id, currentStatus) => {
    try {
      if (currentStatus === "APROBADO") {
        await api.patch(`/vehicles/${id}/reject`);
        showToast("Vehículo rechazado", "warning");
      } else {
        await api.patch(`/vehicles/${id}/approve`);
        showToast("Vehículo aprobado", "success");
      }
      loadVehicles();
    } catch {
      showToast("Error al cambiar el estado del vehículo", "error");
    }
  };

  const registerVehicle = async () => {
    // Resetear errores
    setErrors({ plate: "", owner: "" });
    
    // Validaciones
    const validationErrors = {};
    
    if (!plate.trim()) {
      validationErrors.plate = "La placa es obligatoria";
    } else if (!validateEcuadorianPlate(plate)) {
      validationErrors.plate = "Formato de placa inválido. Ej: ABC-123, ABC-1234";
    }
    
    if (!owner.trim()) {
      validationErrors.owner = "El nombre del propietario es obligatorio";
    } else if (!validateLettersOnly(owner)) {
      validationErrors.owner = "Solo se permiten letras, espacios y apóstrofes";
    } else if (!validateFullName(owner)) {
      validationErrors.owner = "Ingrese nombre completo (al menos nombre y apellido)";
    }
    
    if (!personId) {
      showToast("Debe seleccionar un docente asociado", "error");
      return;
    }
    
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      showToast("Corrija los errores en el formulario", "error");
      return;
    }
    
    // Validar longitud mínima de nombre
    if (owner.trim().split(/\s+/).some(part => part.length < 2)) {
      showToast("Cada parte del nombre debe tener al menos 2 letras", "error");
      return;
    }

    try {
      await api.post("/vehicles", {
        plate: plate.trim().toUpperCase(),
        owner_name: owner.trim(),
        person_id: personId,
      });

      // Limpiar formulario
      setPlate("");
      setOwner("");
      setPersonId("");
      setShowRegister(false);
      setErrors({ plate: "", owner: "" });
      
      // Recargar y mostrar mensaje
      loadVehicles();
      showToast("Vehículo registrado exitosamente", "success");
    } catch (error) {
      showToast(error.response?.data?.message || "Error al registrar vehículo", "error");
    }
  };

  const confirmAction = async () => {
    if (modal.type === "approve") await approveVehicle(modal.id);
    if (modal.type === "reject") await rejectVehicle(modal.id);
    if (modal.type === "delete") await deleteVehicle(modal.id);
    if (modal.type === "toggle") await toggleVehicleStatus(modal.id, modal.currentStatus);
    setModal(null);
  };

  // ===============================
  // Filtros + paginación
  // ===============================
  const filtered = vehicles.filter((v) => {
    const byPlate = v.plate
      .toLowerCase()
      .includes(filterPlate.toLowerCase());
    const byStatus =
      filterStatus === "ALL" || v.status === filterStatus;
    return byPlate && byStatus;
  });

  const totalPages = Math.ceil(filtered.length / perPage);
  const paginated = filtered.slice(
    (page - 1) * perPage,
    page * perPage
  );

  // ===============================
  // Exportaciones
  // ===============================
  const exportPDF = () => {
    const doc = new jsPDF();
    autoTable(doc, {
      head: [["Placa", "Propietario", "Estado"]],
      body: filtered.map((v) => [
        v.plate,
        v.owner_name,
        v.status,
      ]),
    });
    doc.save("vehiculos.pdf");
    showToast("PDF exportado exitosamente", "success");
  };

  const exportExcel = () => {
    const ws = XLSX.utils.json_to_sheet(
      filtered.map((v) => ({
        Placa: v.plate,
        Propietario: v.owner_name,
        Estado: v.status,
      }))
    );
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Vehiculos");
    XLSX.writeFile(wb, "vehiculos.xlsx");
    showToast("Excel exportado exitosamente", "success");
  };

  // ===============================
  // UI - Toast Notification
  // ===============================
  const Toast = () => {
    if (!toast.show) return null;

    const bgColor = {
      success: "bg-green-50 border-green-200 text-green-800",
      error: "bg-red-50 border-red-200 text-red-800",
      warning: "bg-yellow-50 border-yellow-200 text-yellow-800",
      info: "bg-blue-50 border-blue-200 text-blue-800"
    }[toast.type];

    const icon = {
      success: <CheckCircle className="w-5 h-5 text-green-600" />,
      error: <XCircle className="w-5 h-5 text-red-600" />,
      warning: <AlertCircle className="w-5 h-5 text-yellow-600" />,
      info: <AlertCircle className="w-5 h-5 text-blue-600" />
    }[toast.type];

    return (
      <div className={`fixed top-4 right-4 z-50 border rounded-lg shadow-lg p-4 flex items-center gap-3 ${bgColor} animate-fade-in`}>
        {icon}
        <span className="font-medium">{toast.message}</span>
      </div>
    );
  };

  // Limpiar formulario al cerrar modal
  const handleCloseRegister = () => {
    setPlate("");
    setOwner("");
    setPersonId("");
    setErrors({ plate: "", owner: "" });
    setShowRegister(false);
  };

  // Función para obtener texto del botón según estado
  const getToggleButtonText = (status) => {
    if (status === "PENDIENTE") return "Cambiar Estado";
    if (status === "APROBADO") return "Rechazar";
    if (status === "RECHAZADO") return "Aprobar";
    return "Cambiar Estado";
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
      <h2 className="text-2xl font-bold mb-6 text-green-800 flex items-center gap-2">
        <CheckCircle className="w-6 h-6" />
        Gestión de Vehículos
      </h2>

      {/* Header con botones y filtros */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <button
          onClick={() => setShowRegister(true)}
          className="bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white px-4 py-2.5 rounded-lg font-medium flex items-center gap-2 shadow-sm hover:shadow transition-all duration-200"
        >
          <Plus className="w-4 h-4" />
          Registrar Vehículo
        </button>

        <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              className="border border-gray-300 px-3 py-2 pl-10 rounded-lg text-sm w-full focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
              placeholder="Buscar por placa"
              value={filterPlate}
              onChange={(e) => setFilterPlate(e.target.value)}
            />
          </div>

          <div className="relative">
            <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <select
              className="border border-gray-300 px-3 py-2 pl-10 rounded-lg text-sm w-full focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
            >
              <option value="ALL">Todos los estados</option>
              <option value="PENDIENTE">Pendiente</option>
              <option value="APROBADO">Aprobado</option>
              <option value="RECHAZADO">Rechazado</option>
            </select>
          </div>

          <div className="flex gap-2">
            <button
              onClick={exportPDF}
              className="bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2 text-sm shadow-sm hover:shadow transition-all duration-200"
            >
              <Download className="w-4 h-4" />
              PDF
            </button>
            <button
              onClick={exportExcel}
              className="bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2 text-sm shadow-sm hover:shadow transition-all duration-200"
            >
              <Upload className="w-4 h-4" />
              Excel
            </button>
          </div>
        </div>
      </div>

      {/* Notificación de sincronización automática */}
      <div className="mb-4 flex items-center justify-center">
        <div className="flex items-center gap-2 px-3 py-1 bg-blue-50 border border-blue-200 text-blue-700 rounded-full text-xs">
          <RefreshCw className="w-3 h-3 animate-spin" />
          <span>Sincronizando automáticamente cada 6 segundos</span>
        </div>
      </div>

      {loading && (
        <div className="text-center py-8">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-green-700"></div>
          <p className="text-gray-500 mt-2">Cargando vehículos...</p>
        </div>
      )}
      
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4 flex items-center gap-2">
          <AlertCircle className="w-5 h-5" />
          {error}
        </div>
      )}

      {!loading && !error && (
        <div className="overflow-x-auto rounded-lg border border-gray-200">
          <table className="w-full">
            <thead className="bg-gradient-to-r from-green-50 to-emerald-50">
              <tr>
                <th className="p-4 border-b text-left font-semibold text-green-800">Placa</th>
                <th className="p-4 border-b text-left font-semibold text-green-800">Propietario</th>
                <th className="p-4 border-b text-left font-semibold text-green-800">Tipo</th>
                <th className="p-4 border-b text-left font-semibold text-green-800">Carrera</th>
                <th className="p-4 border-b text-left font-semibold text-green-800">Registrado por</th>
                <th className="p-4 border-b text-center font-semibold text-green-800">Estado</th>
                <th className="p-4 border-b text-center font-semibold text-green-800">Acciones</th>
              </tr>
            </thead>

            <tbody>
              {paginated.map((v) => (
                <tr key={v.id} className="hover:bg-gray-50 border-b last:border-b-0">
                  <td className="p-4 font-mono font-medium">{v.plate}</td>
                  <td className="p-4">{v.owner_name}</td>
                  <td className="p-4">
                    <span className="px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                      {v.person?.type || "—"}
                    </span>
                  </td>
                  <td className="p-4">{v.person?.career || "—"}</td>
                  <td className="p-4 text-sm">
                    {v.created_by?.name ??
                      v.created_by?.email ??
                      "—"}
                  </td>

                  <td className="p-4 text-center">
                    {v.status === "PENDIENTE" && (
                      <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                        <AlertCircle className="w-3 h-3 mr-1" />
                        PENDIENTE
                      </span>
                    )}
                    {v.status === "APROBADO" && (
                      <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                        <CheckCircle className="w-3 h-3 mr-1" />
                        APROBADO
                      </span>
                    )}
                    {v.status === "RECHAZADO" && (
                      <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                        <XCircle className="w-3 h-3 mr-1" />
                        RECHAZADO
                      </span>
                    )}
                  </td>

                  <td className="p-4">
                    <div className="flex justify-center gap-2">
                      {/* Botón para cambiar estado (toggle) */}
                      <button
                        onClick={() =>
                          setModal({ 
                            type: "toggle", 
                            id: v.id,
                            vehicle: v,
                            currentStatus: v.status
                          })
                        }
                        className={`px-4 py-2 rounded-lg font-medium text-sm flex items-center gap-2 transition-colors duration-200 ${
                          v.status === "APROBADO" 
                            ? "bg-red-600 hover:bg-red-700 text-white" 
                            : v.status === "RECHAZADO"
                            ? "bg-green-600 hover:bg-green-700 text-white"
                            : "bg-blue-600 hover:bg-blue-700 text-white"
                        }`}
                      >
                        {v.status === "APROBADO" && <XCircle className="w-4 h-4" />}
                        {v.status === "RECHAZADO" && <CheckCircle className="w-4 h-4" />}
                        {v.status === "PENDIENTE" && <RefreshCw className="w-4 h-4" />}
                        {getToggleButtonText(v.status)}
                      </button>

                      {/* Botón para eliminar permanentemente */}
                      <button
                        onClick={() =>
                          setModal({ 
                            type: "delete", 
                            id: v.id,
                            vehicle: v 
                          })
                        }
                        className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg font-medium text-sm flex items-center gap-2 transition-colors duration-200"
                      >
                        <XCircle className="w-4 h-4" />
                        Eliminar
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Paginación */}
      {totalPages > 1 && (
        <div className="mt-6 flex justify-center items-center gap-2">
          <button
            onClick={() => setPage(Math.max(1, page - 1))}
            disabled={page === 1}
            className="px-3 py-1 border rounded-lg text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
          >
            Anterior
          </button>
          
          {Array.from({ length: Math.min(5, totalPages) }).map((_, i) => {
            let pageNum;
            if (totalPages <= 5) {
              pageNum = i + 1;
            } else if (page <= 3) {
              pageNum = i + 1;
            } else if (page >= totalPages - 2) {
              pageNum = totalPages - 4 + i;
            } else {
              pageNum = page - 2 + i;
            }
            
            return (
              <button
                key={pageNum}
                onClick={() => setPage(pageNum)}
                className={`px-3 py-1 rounded-lg text-sm min-w-[40px] ${
                  page === pageNum
                    ? "bg-green-700 text-white"
                    : "border hover:bg-gray-50"
                }`}
              >
                {pageNum}
              </button>
            );
          })}
          
          <button
            onClick={() => setPage(Math.min(totalPages, page + 1))}
            disabled={page === totalPages}
            className="px-3 py-1 border rounded-lg text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
          >
            Siguiente
          </button>
        </div>
      )}

      {/* Modal de confirmación MEJORADO */}
      {modal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md transform transition-all">
            <div className="p-6">
              <div className="flex items-center justify-center w-12 h-12 rounded-full bg-red-100 mx-auto mb-4">
                {modal.type === "toggle" && modal.currentStatus === "APROBADO" && <XCircle className="w-6 h-6 text-red-600" />}
                {modal.type === "toggle" && modal.currentStatus === "RECHAZADO" && <CheckCircle className="w-6 h-6 text-green-600" />}
                {modal.type === "toggle" && modal.currentStatus === "PENDIENTE" && <RefreshCw className="w-6 h-6 text-blue-600" />}
                {modal.type === "delete" && <AlertCircle className="w-6 h-6 text-gray-600" />}
              </div>
              
              <h3 className="text-lg font-bold text-center mb-2">
                {modal.type === "toggle" && modal.currentStatus === "APROBADO" && "Rechazar Vehículo"}
                {modal.type === "toggle" && modal.currentStatus === "RECHAZADO" && "Aprobar Vehículo"}
                {modal.type === "toggle" && modal.currentStatus === "PENDIENTE" && "Cambiar Estado del Vehículo"}
                {modal.type === "delete" && "Eliminar Vehículo Permanentemente"}
              </h3>
              
              <p className="text-gray-600 text-center mb-6">
                {modal.type === "toggle" && modal.currentStatus === "APROBADO" && 
                  `¿Está seguro de cambiar el estado del vehículo ${modal.vehicle?.plate} a RECHAZADO?`}
                {modal.type === "toggle" && modal.currentStatus === "RECHAZADO" && 
                  `¿Está seguro de cambiar el estado del vehículo ${modal.vehicle?.plate} a APROBADO?`}
                {modal.type === "toggle" && modal.currentStatus === "PENDIENTE" && 
                  `¿Está seguro de aprobar el vehículo ${modal.vehicle?.plate}?`}
                {modal.type === "delete" && 
                  `¿Está seguro de eliminar PERMANENTEMENTE el vehículo ${modal.vehicle?.plate}? Esta acción no se puede deshacer.`}
              </p>

              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
                <p className="text-sm text-yellow-800 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>
                    {modal.type === "toggle" 
                      ? "El cambio de estado no es permanente. Puede revertirlo en cualquier momento."
                      : "¡ADVERTENCIA! Esta acción es permanente y no se puede deshacer."}
                  </span>
                </p>
              </div>
              
              <div className="flex justify-center gap-3">
                <button
                  onClick={() => setModal(null)}
                  className="px-6 py-2.5 border border-gray-300 rounded-lg font-medium hover:bg-gray-50 transition-colors duration-200"
                >
                  Cancelar
                </button>
                <button
                  onClick={confirmAction}
                  className={`px-6 py-2.5 rounded-lg font-medium text-white transition-colors duration-200 ${
                    modal.type === "delete" 
                      ? "bg-red-600 hover:bg-red-700"
                      : modal.type === "toggle" && modal.currentStatus === "APROBADO"
                      ? "bg-red-600 hover:bg-red-700"
                      : modal.type === "toggle" && modal.currentStatus === "RECHAZADO"
                      ? "bg-green-600 hover:bg-green-700"
                      : "bg-blue-600 hover:bg-blue-700"
                  }`}
                >
                  {modal.type === "delete" ? "Eliminar Permanentemente" : "Confirmar"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal de registro MEJORADO */}
      {showRegister && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl transform transition-all">
            <div className="flex justify-between items-center p-6 border-b">
              <h3 className="text-xl font-bold text-green-800">
                Registrar Nuevo Vehículo
              </h3>
              <button
                onClick={handleCloseRegister}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <XCircle className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Campo de Placa */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Placa del Vehículo *
                    <span className="text-xs text-gray-500 ml-2">(Formato ecuatoriano)</span>
                  </label>
                  <div className="relative">
                    <div className="flex items-center">
                      <input
                        className={`w-full border ${errors.plate ? 'border-red-500' : 'border-gray-300'} px-4 py-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-colors`}
                        placeholder="Ej: ABC-123, ABC-1234"
                        value={plate}
                        onChange={(e) => handlePlateChange(e.target.value)}
                        maxLength={10}
                        autoComplete="off"
                      />
                      {plate && validateEcuadorianPlate(plate) && (
                        <CheckCircle className="absolute right-3 w-5 h-5 text-green-600" />
                      )}
                    </div>
                    
                    {errors.plate && (
                      <div className="text-xs text-red-500 mt-1 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" />
                        {errors.plate}
                      </div>
                    )}
                    
                    <div className="text-xs text-gray-500 mt-1">
                      Formato: 3 letras + 3-4 números. Ej: <strong>ABC-123</strong> o <strong>ABC-1234</strong>
                    </div>
                  </div>
                </div>

                {/* Campo de Propietario */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Nombre del Propietario *
                    <span className="text-xs text-gray-500 ml-2">(Solo letras)</span>
                  </label>
                  <div className="relative">
                    <input
                      className={`w-full border ${errors.owner ? 'border-red-500' : 'border-gray-300'} px-4 py-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-colors`}
                      placeholder="Ej: Juan Pérez García"
                      value={owner}
                      onChange={(e) => handleOwnerChange(e.target.value)}
                      maxLength={50}
                      autoComplete="off"
                    />
                    {owner && validateLettersOnly(owner) && validateFullName(owner) && (
                      <CheckCircle className="absolute right-3 w-5 h-5 text-green-600" />
                    )}
                    
                    {errors.owner && (
                      <div className="text-xs text-red-500 mt-1 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" />
                        {errors.owner}
                      </div>
                    )}
                    
                    <div className="text-xs text-gray-500 mt-1">
                      Solo letras, espacios y apóstrofes. Mínimo nombre y apellido.
                    </div>
                  </div>
                </div>

                {/* Campo de Docente */}
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Docente Asociado *
                  </label>
                  <div className="relative">
                    <select
                      className="w-full border border-gray-300 px-4 py-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      value={personId}
                      onChange={(e) => setPersonId(e.target.value)}
                    >
                      <option value="">Seleccionar docente...</option>
                      {persons.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.full_name} - {p.type || "Sin tipo"}
                        </option>
                      ))}
                    </select>
                    {!personId && (
                      <div className="text-xs text-gray-500 mt-1">
                        Campo obligatorio para asociar el vehículo
                      </div>
                    )}
                  </div>
                </div>

                {/* Información de validación */}
                <div className="md:col-span-2">
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <h4 className="font-medium text-blue-800 mb-2 flex items-center gap-2">
                      <AlertCircle className="w-4 h-4" />
                      Información importante:
                    </h4>
                    <ul className="text-xs text-blue-700 space-y-1">
                      <li>• Las placas deben seguir el formato ecuatoriano (AAA-000 o AAA-0000)</li>
                      <li>• Los nombres solo pueden contener letras, espacios y apóstrofes</li>
                      <li>• Se requiere ingresar nombre completo (al menos nombre y apellido)</li>
                      <li>• Todos los campos marcados con (*) son obligatorios</li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* Botones de acción */}
              <div className="mt-8 flex justify-end gap-3 border-t pt-6">
                <button
                  onClick={handleCloseRegister}
                  className="px-6 py-3 border border-gray-300 rounded-lg font-medium hover:bg-gray-50 transition-colors duration-200"
                >
                  Cancelar
                </button>
                <button
                  onClick={registerVehicle}
                  disabled={!plate || !owner || !personId || errors.plate || errors.owner}
                  className="px-6 py-3 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white rounded-lg font-medium flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
                >
                  <CheckCircle className="w-5 h-5" />
                  Registrar Vehículo
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      <Toast />

      {/* Estilos para animaciones */}
      <style>{`
        @keyframes fade-in {
          from { opacity: 0; transform: translateY(-10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in {
          animation: fade-in 0.3s ease-out;
        }
        input:focus {
          box-shadow: 0 0 0 3px rgba(34, 197, 94, 0.1);
        }
        select:focus {
          box-shadow: 0 0 0 3px rgba(34, 197, 94, 0.1);
        }
      `}</style>
    </div>
  );
}
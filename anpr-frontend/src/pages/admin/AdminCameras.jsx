import { useEffect, useState } from "react";
import { api } from "../../api/api";
import { 
  CheckCircle, 
  XCircle, 
  AlertCircle, 
  Camera, 
  Edit, 
  Trash2, 
  Video,
  Search,
  Filter,
  Download,
  Upload,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Wifi,
  MapPin,
  Link
} from "lucide-react";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export default function AdminCameras() {
  const [cameras, setCameras] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingAction, setLoadingAction] = useState(false);

  // Estados para filtros y búsqueda
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("ALL");

  // Paginación
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  // Modal de formulario
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);

  // Modal de confirmación para eliminar
  const [confirmModal, setConfirmModal] = useState(null);
  
  // Toast notification
  const [toast, setToast] = useState({ show: false, message: "", type: "" });

  // Formulario
  const [form, setForm] = useState({
    name: "",
    ip_address: "",
    rtsp_url: "",
    location_description: "",
  });

  // Estados de validación en tiempo real
  const [validation, setValidation] = useState({
    ipValid: false,
    rtspValid: false,
    nameValid: false
  });

  // =========================
  // VALIDACIONES
  // =========================
  const validateIP = (ip) => {
    const ipPattern = /^(\d{1,3}\.){3}\d{1,3}$/;
    if (!ipPattern.test(ip)) return false;
    
    const parts = ip.split('.');
    return parts.every(part => {
      const num = parseInt(part, 10);
      return num >= 0 && num <= 255 && part === num.toString();
    });
  };

  const validateRTSP = (url) => {
    return url.startsWith("rtsp://");
  };

  const validateName = (name) => {
    return /^[A-Za-zÁÉÍÓÚáéíóúÑñÜü0-9\s-]+$/.test(name) && name.length >= 3;
  };

  // =========================
  // Mostrar notificación toast
  // =========================
  const showToast = (message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: "", type: "" }), 3000);
  };

  // =========================
  // LOAD CAMERAS
  // =========================
  const fetchCameras = async () => {
    try {
      setLoading(true);
      const res = await api.get("/cameras");
      setCameras(Array.isArray(res.data) ? res.data : []);
    } catch {
      setCameras([]);
      showToast("Error al cargar las cámaras", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCameras();
  }, []);

  // =========================
  // HANDLERS DE FORMULARIO
  // =========================
  const handleNameChange = (value) => {
    let formatted = value.replace(/[^A-Za-zÁÉÍÓÚáéíóúÑñÜü0-9\s-]/g, '');
    if (formatted.length > 50) {
      formatted = formatted.substring(0, 50);
    }
    setForm(prev => ({ 
      ...prev, 
      name: formatted 
    }));
    setValidation(prev => ({
      ...prev,
      nameValid: validateName(formatted)
    }));
  };

  const handleIPChange = (value) => {
    let formatted = value.replace(/[^0-9.]/g, '');
    if (formatted.length > 15) {
      formatted = formatted.substring(0, 15);
    }
    setForm(prev => ({ 
      ...prev, 
      ip_address: formatted 
    }));
    setValidation(prev => ({
      ...prev,
      ipValid: validateIP(formatted)
    }));
  };

  const handleRTSPChange = (value) => {
    setForm(prev => ({ 
      ...prev, 
      rtsp_url: value 
    }));
    setValidation(prev => ({
      ...prev,
      rtspValid: validateRTSP(value)
    }));
  };

  // =========================
  // ABRIR/CERRAR MODAL
  // =========================
  const openModal = () => {
    setEditingId(null);
    setForm({
      name: "",
      ip_address: "",
      rtsp_url: "",
      location_description: "",
    });
    setValidation({
      ipValid: false,
      rtspValid: false,
      nameValid: false
    });
    setShowModal(true);
  };

  const openEditModal = (camera) => {
    setEditingId(camera.id);
    setForm({
      name: camera.name,
      ip_address: camera.ip_address,
      rtsp_url: camera.rtsp_url,
      location_description: camera.location_description || "",
    });
    setValidation({
      ipValid: validateIP(camera.ip_address),
      rtspValid: validateRTSP(camera.rtsp_url),
      nameValid: validateName(camera.name)
    });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setForm({
      name: "",
      ip_address: "",
      rtsp_url: "",
      location_description: "",
    });
    setValidation({
      ipValid: false,
      rtspValid: false,
      nameValid: false
    });
    setEditingId(null);
  };

  // =========================
  // CREATE / UPDATE
  // =========================
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validaciones
    if (!form.name.trim()) {
      showToast("El nombre de la cámara es obligatorio", "error");
      return;
    }
    
    if (!validateName(form.name)) {
      showToast("El nombre debe contener al menos 3 caracteres válidos", "error");
      return;
    }
    
    if (!form.ip_address.trim()) {
      showToast("La dirección IP es obligatoria", "error");
      return;
    }
    
    if (!validateIP(form.ip_address)) {
      showToast("La dirección IP no es válida", "error");
      return;
    }
    
    if (!form.rtsp_url.trim()) {
      showToast("La URL RTSP es obligatoria", "error");
      return;
    }
    
    if (!validateRTSP(form.rtsp_url)) {
      showToast("La URL RTSP debe iniciar con rtsp://", "error");
      return;
    }

    setLoadingAction(true);

    try {
      if (editingId) {
        // ✏️ EDITAR
        await api.patch(`/cameras/${editingId}`, {
          name: form.name.trim(),
          ip_address: form.ip_address,
          rtsp_url: form.rtsp_url.trim(),
          location_description: form.location_description.trim(),
        });
        showToast("Cámara actualizada correctamente", "success");
      } else {
        // ➕ CREAR
        await api.post("/cameras", {
          name: form.name.trim(),
          ip_address: form.ip_address,
          rtsp_url: form.rtsp_url.trim(),
          location_description: form.location_description.trim(),
        });
        showToast("Cámara registrada correctamente", "success");
      }

      closeModal();
      fetchCameras();
    } catch (err) {
      showToast(
        err.response?.data?.message || "Error al guardar cámara",
        "error"
      );
    } finally {
      setLoadingAction(false);
    }
  };

  // =========================
  // DELETE
  // =========================
  const deleteCamera = async (id) => {
    try {
      await api.delete(`/cameras/${id}`);
      fetchCameras();
      showToast("Cámara eliminada correctamente", "info");
    } catch {
      showToast("Error al eliminar la cámara", "error");
    }
  };

  const confirmDelete = (camera) => {
    setConfirmModal({
      type: "delete",
      camera: camera
    });
  };

  const handleConfirmDelete = async () => {
    if (confirmModal.type === "delete" && confirmModal.camera) {
      await deleteCamera(confirmModal.camera.id);
    }
    setConfirmModal(null);
  };

  // =========================
  // FILTROS Y BÚSQUEDA
  // =========================
  const filteredCameras = cameras.filter(camera => {
    const matchesSearch = 
      camera.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      camera.ip_address.includes(searchTerm) ||
      (camera.location_description && 
       camera.location_description.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesStatus = 
      filterStatus === "ALL" || true; // Puedes agregar estado de cámara si lo necesitas
    
    return matchesSearch && matchesStatus;
  });

  // =========================
  // PAGINACIÓN
  // =========================
  const totalItems = filteredCameras.length;
  const totalPages = Math.ceil(totalItems / perPage);
  const startIndex = (page - 1) * perPage;
  const endIndex = Math.min(startIndex + perPage, totalItems);
  
  const paginatedCameras = filteredCameras.slice(startIndex, endIndex);

  // Cambiar página
  const goToPage = (pageNumber) => {
    setPage(Math.max(1, Math.min(pageNumber, totalPages)));
  };

  // Ir a primera página
  const goToFirstPage = () => {
    setPage(1);
  };

  // Ir a última página
  const goToLastPage = () => {
    setPage(totalPages);
  };

  // Ir a página anterior
  const goToPrevPage = () => {
    setPage(prev => Math.max(1, prev - 1));
  };

  // Ir a página siguiente
  const goToNextPage = () => {
    setPage(prev => Math.min(totalPages, prev + 1));
  };

  // Resetear página cuando se cambian filtros
  useEffect(() => {
    setPage(1);
  }, [searchTerm, filterStatus]);

  // =========================
  // EXPORTACIONES
  // =========================
  const exportPDF = () => {
    const doc = new jsPDF();
    autoTable(doc, {
      head: [["Nombre", "Dirección IP", "URL RTSP", "Ubicación"]],
      body: filteredCameras.map((c) => [
        c.name,
        c.ip_address,
        c.rtsp_url.length > 30 ? c.rtsp_url.substring(0, 27) + "..." : c.rtsp_url,
        c.location_description || "—"
      ]),
      styles: {
        fontSize: 10,
        cellPadding: 3,
      },
      headStyles: {
        fillColor: [34, 139, 34], // Verde
        textColor: 255,
        fontStyle: 'bold'
      },
      margin: { top: 20 },
      didDrawPage: function (data) {
        doc.setFontSize(16);
        doc.text("Lista de Cámaras ANPR", data.settings.margin.left, 15);
      }
    });
    doc.save("camaras_anpr.pdf");
    showToast("PDF exportado exitosamente", "success");
  };

  const exportExcel = () => {
    const ws = XLSX.utils.json_to_sheet(
      filteredCameras.map((c) => ({
        Nombre: c.name,
        "Dirección IP": c.ip_address,
        "URL RTSP": c.rtsp_url,
        Ubicación: c.location_description || "—"
      }))
    );
    
    // Ajustar el ancho de las columnas
    const wscols = [
      { wch: 25 }, // Nombre
      { wch: 15 }, // IP
      { wch: 40 }, // RTSP
      { wch: 30 }  // Ubicación
    ];
    ws['!cols'] = wscols;
    
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Cámaras");
    XLSX.writeFile(wb, "camaras_anpr.xlsx");
    showToast("Excel exportado exitosamente", "success");
  };

  // =========================
  // UI - Toast Notification
  // =========================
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

  return (
    <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
      <h2 className="text-2xl font-bold mb-6 text-green-800 flex items-center gap-2">
        <Camera className="w-6 h-6" />
        Gestión de Cámaras ANPR
      </h2>

      {/* Header con botones y filtros */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <button
          onClick={openModal}
          className="bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white px-4 py-2.5 rounded-lg font-medium flex items-center gap-2 shadow-sm hover:shadow transition-all duration-200"
        >
          <Camera className="w-4 h-4" />
          Registrar Cámara
        </button>

        <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              className="border border-gray-300 px-3 py-2 pl-10 rounded-lg text-sm w-full focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
              placeholder="Buscar por nombre, IP o ubicación"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="relative">
            <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <select
              className="border border-gray-300 px-3 py-2 pl-10 rounded-lg text-sm w-full focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
            >
              <option value="ALL">Todas las cámaras</option>
              <option value="ACTIVE">Activas</option>
              <option value="INACTIVE">Inactivas</option>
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

      {/* Información de resultados */}
      <div className="mb-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
        <div className="text-sm text-gray-600">
          Mostrando <span className="font-semibold">{startIndex + 1}-{endIndex}</span> de <span className="font-semibold">{totalItems}</span> cámaras
          {searchTerm && (
            <span className="ml-2">
              para "<span className="font-semibold">{searchTerm}</span>"
            </span>
          )}
        </div>
        
        {/* Selector de items por página */}
        <div className="flex items-center gap-2 text-sm">
          <span className="text-gray-600">Mostrar:</span>
          <select
            className="border border-gray-300 px-2 py-1 rounded text-sm"
            value={perPage}
            onChange={(e) => {
              setPerPage(Number(e.target.value));
              setPage(1);
            }}
          >
            <option value="5">5</option>
            <option value="10">10</option>
            <option value="20">20</option>
            <option value="50">50</option>
          </select>
          <span className="text-gray-600">por página</span>
        </div>
      </div>

      {/* Tabla de cámaras */}
      <div className="overflow-x-auto rounded-lg border border-gray-200 mb-6">
        <table className="w-full">
          <thead className="bg-gradient-to-r from-green-50 to-emerald-50">
            <tr>
              <th className="p-4 border-b text-left font-semibold text-green-800">Cámara</th>
              <th className="p-4 border-b text-left font-semibold text-green-800">Dirección IP</th>
              <th className="p-4 border-b text-left font-semibold text-green-800">URL RTSP</th>
              <th className="p-4 border-b text-left font-semibold text-green-800">Ubicación</th>
              <th className="p-4 border-b text-center font-semibold text-green-800">Acciones</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan="5" className="p-8 text-center">
                  <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-green-700"></div>
                  <p className="text-gray-500 mt-2">Cargando cámaras...</p>
                </td>
              </tr>
            ) : paginatedCameras.length === 0 ? (
              <tr>
                <td colSpan="5" className="p-8 text-center text-gray-500">
                  <Camera className="w-12 h-12 text-gray-300 mx-auto mb-2" />
                  <p>No se encontraron cámaras</p>
                  {searchTerm && (
                    <p className="text-sm mt-1">Intenta con otros términos de búsqueda</p>
                  )}
                </td>
              </tr>
            ) : (
              paginatedCameras.map((c) => (
                <tr key={c.id} className="hover:bg-gray-50 border-b last:border-b-0">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
                        <Video className="w-4 h-4 text-blue-700" />
                      </div>
                      <div>
                        <span className="font-medium">{c.name}</span>
                        <div className="flex items-center gap-1 mt-1">
                          <Wifi className="w-3 h-3 text-gray-400" />
                          <span className="text-xs text-gray-500">Conectada</span>
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="p-4">
                    <div className="font-mono bg-gray-100 px-3 py-1 rounded text-sm inline-block">
                      {c.ip_address}
                    </div>
                  </td>
                  <td className="p-4">
                    <div className="max-w-xs truncate" title={c.rtsp_url}>
                      <div className="flex items-center gap-1 text-sm">
                        <Link className="w-3 h-3 text-gray-400" />
                        <span className="text-gray-700 truncate">{c.rtsp_url}</span>
                      </div>
                    </div>
                  </td>
                  <td className="p-4">
                    {c.location_description ? (
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-gray-400" />
                        <span className="text-sm">{c.location_description}</span>
                      </div>
                    ) : (
                      <span className="text-gray-400">—</span>
                    )}
                  </td>

                  <td className="p-4">
                    <div className="flex justify-center gap-2">
                      <button
                        onClick={() => openEditModal(c)}
                        className="bg-yellow-600 hover:bg-yellow-700 text-white px-4 py-2 rounded-lg font-medium text-sm flex items-center gap-2 transition-colors duration-200"
                      >
                        <Edit className="w-4 h-4" />
                        Editar
                      </button>

                      <button
                        onClick={() => confirmDelete(c)}
                        className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg font-medium text-sm flex items-center gap-2 transition-colors duration-200"
                      >
                        <Trash2 className="w-4 h-4" />
                        Eliminar
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* PAGINACIÓN */}
      {totalPages > 0 && (
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="text-sm text-gray-600">
            Página <span className="font-semibold">{page}</span> de <span className="font-semibold">{totalPages}</span>
          </div>
          
          <div className="flex items-center gap-1">
            {/* Botón primera página */}
            <button
              onClick={goToFirstPage}
              disabled={page === 1}
              className="p-2 border rounded-lg text-sm disabled:opacity-30 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors"
              title="Primera página"
            >
              <ChevronsLeft className="w-4 h-4" />
            </button>
            
            {/* Botón página anterior */}
            <button
              onClick={goToPrevPage}
              disabled={page === 1}
              className="p-2 border rounded-lg text-sm disabled:opacity-30 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors"
              title="Página anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            
            {/* Números de página */}
            <div className="flex gap-1">
              {(() => {
                const pages = [];
                let startPage = Math.max(1, page - 2);
                let endPage = Math.min(totalPages, page + 2);
                
                if (endPage - startPage < 4) {
                  if (startPage === 1) {
                    endPage = Math.min(totalPages, startPage + 4);
                  } else if (endPage === totalPages) {
                    startPage = Math.max(1, endPage - 4);
                  }
                }
                
                for (let i = startPage; i <= endPage; i++) {
                  pages.push(
                    <button
                      key={i}
                      onClick={() => goToPage(i)}
                      className={`w-10 h-10 flex items-center justify-center rounded-lg text-sm font-medium transition-colors ${
                        page === i
                          ? "bg-green-700 text-white"
                          : "border hover:bg-gray-50"
                      }`}
                    >
                      {i}
                    </button>
                  );
                }
                return pages;
              })()}
            </div>
            
            {/* Botón página siguiente */}
            <button
              onClick={goToNextPage}
              disabled={page === totalPages}
              className="p-2 border rounded-lg text-sm disabled:opacity-30 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors"
              title="Página siguiente"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            
            {/* Botón última página */}
            <button
              onClick={goToLastPage}
              disabled={page === totalPages}
              className="p-2 border rounded-lg text-sm disabled:opacity-30 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors"
              title="Última página"
            >
              <ChevronsRight className="w-4 h-4" />
            </button>
          </div>
          
          {/* Input para ir a página específica */}
          <div className="flex items-center gap-2 text-sm">
            <span className="text-gray-600">Ir a página:</span>
            <input
              type="number"
              min="1"
              max={totalPages}
              value={page}
              onChange={(e) => {
                const value = parseInt(e.target.value);
                if (value >= 1 && value <= totalPages) {
                  goToPage(value);
                }
              }}
              className="w-16 border border-gray-300 px-2 py-1 rounded text-center text-sm"
            />
          </div>
        </div>
      )}

      {/* Modal de registro/edición */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl transform transition-all max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center p-6 border-b sticky top-0 bg-white">
              <h3 className="text-xl font-bold text-green-800">
                {editingId ? "Editar Cámara" : "Registrar Nueva Cámara"}
              </h3>
              <button
                onClick={closeModal}
                className="text-gray-400 hover:text-gray-600"
              >
                <XCircle className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Nombre de la Cámara */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Nombre de la Cámara *
                    <span className="text-xs text-gray-500 ml-2">(Solo letras, números y espacios)</span>
                  </label>
                  <div className="relative">
                    <input
                      className="w-full border border-gray-300 px-4 py-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      placeholder="Ej: Cámara Entrada Principal"
                      value={form.name}
                      onChange={(e) => handleNameChange(e.target.value)}
                      maxLength={50}
                      autoComplete="off"
                    />
                    {form.name && validation.nameValid && (
                      <CheckCircle className="absolute right-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-green-600" />
                    )}
                    <div className="text-xs text-gray-500 mt-1">
                      Mínimo 3 caracteres. Máx. 50 caracteres.
                    </div>
                  </div>
                </div>

                {/* Dirección IP */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Dirección IP *
                    <span className="text-xs text-gray-500 ml-2">(Formato: 192.168.1.1)</span>
                  </label>
                  <div className="relative">
                    <input
                      className="w-full border border-gray-300 px-4 py-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      placeholder="Ej: 192.168.1.100"
                      value={form.ip_address}
                      onChange={(e) => handleIPChange(e.target.value)}
                      maxLength={15}
                      autoComplete="off"
                    />
                    {form.ip_address && validation.ipValid && (
                      <CheckCircle className="absolute right-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-green-600" />
                    )}
                    <div className="text-xs text-gray-500 mt-1">
                      {form.ip_address.length}/15 caracteres
                    </div>
                  </div>
                </div>

                {/* URL RTSP */}
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    URL RTSP *
                    <span className="text-xs text-gray-500 ml-2">(Debe comenzar con rtsp://)</span>
                  </label>
                  <div className="relative">
                    <input
                      className="w-full border border-gray-300 px-4 py-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      placeholder="Ej: rtsp://usuario:contraseña@192.168.1.100:554/stream"
                      value={form.rtsp_url}
                      onChange={(e) => handleRTSPChange(e.target.value)}
                      autoComplete="off"
                    />
                    {form.rtsp_url && validation.rtspValid && (
                      <CheckCircle className="absolute right-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-green-600" />
                    )}
                    <div className="text-xs text-gray-500 mt-1">
                      URL completa de transmisión RTSP
                    </div>
                  </div>
                </div>

                {/* Ubicación */}
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Descripción de Ubicación
                    <span className="text-xs text-gray-500 ml-2">(Opcional)</span>
                  </label>
                  <textarea
                    className="w-full border border-gray-300 px-4 py-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    placeholder="Ej: Entrada principal del edificio A, primer piso"
                    value={form.location_description}
                    onChange={(e) => setForm(prev => ({ 
                      ...prev, 
                      location_description: e.target.value.substring(0, 100) 
                    }))}
                    rows="3"
                    maxLength={100}
                  />
                  <div className="text-xs text-gray-500 mt-1">
                    {form.location_description.length}/100 caracteres
                  </div>
                </div>
              </div>

              {/* Información de validación */}
              <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h4 className="font-medium text-blue-800 mb-2 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4" />
                  Información importante:
                </h4>
                <ul className="text-xs text-blue-700 space-y-1">
                  <li>• El nombre debe contener al menos 3 caracteres válidos</li>
                  <li>• La dirección IP debe seguir el formato correcto (ej: 192.168.1.100)</li>
                  <li>• La URL RTSP debe comenzar siempre con "rtsp://"</li>
                  <li>• Para conexión RTSP típica: rtsp://usuario:contraseña@ip:puerto/ruta</li>
                  <li>• Todos los campos marcados con (*) son obligatorios</li>
                </ul>
              </div>

              {/* Botones de acción */}
              <div className="mt-8 flex justify-end gap-3 border-t pt-6">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-6 py-3 border border-gray-300 rounded-lg font-medium hover:bg-gray-50 transition-colors duration-200"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={loadingAction || !form.name.trim() || !form.ip_address.trim() || !form.rtsp_url.trim()}
                  className="px-6 py-3 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white rounded-lg font-medium flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
                >
                  {loadingAction ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                      {editingId ? "Actualizando..." : "Registrando..."}
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-5 h-5" />
                      {editingId ? "Actualizar Cámara" : "Registrar Cámara"}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de confirmación para eliminar */}
      {confirmModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md transform transition-all">
            <div className="p-6">
              <div className="flex items-center justify-center w-12 h-12 rounded-full bg-red-100 mx-auto mb-4">
                <AlertCircle className="w-6 h-6 text-red-600" />
              </div>
              
              <h3 className="text-lg font-bold text-center mb-2">
                Eliminar Cámara
              </h3>
              
              <p className="text-gray-600 text-center mb-6">
                ¿Está seguro de eliminar permanentemente la cámara <strong>{confirmModal.camera?.name}</strong> (IP: {confirmModal.camera?.ip_address})?
              </p>

              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
                <p className="text-sm text-yellow-800 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>
                    ¡ADVERTENCIA! Esta acción es permanente y no se puede deshacer.
                  </span>
                </p>
              </div>
              
              <div className="flex justify-center gap-3">
                <button
                  onClick={() => setConfirmModal(null)}
                  className="px-6 py-2.5 border border-gray-300 rounded-lg font-medium hover:bg-gray-50 transition-colors duration-200"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleConfirmDelete}
                  className="px-6 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition-colors duration-200"
                >
                  Eliminar Permanentemente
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
        input:focus, select:focus, textarea:focus {
          box-shadow: 0 0 0 3px rgba(34, 197, 94, 0.1);
        }
      `}</style>
    </div>
  );
}
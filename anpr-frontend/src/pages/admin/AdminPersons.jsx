import { useEffect, useState } from "react";
import { api } from "../../api/api";
import { 
  CheckCircle, 
  XCircle, 
  AlertCircle, 
  UserPlus, 
  Edit, 
  Trash2, 
  User, 
  BookOpen,
  Users,
  GraduationCap,
  Search,
  Filter,
  Download,
  Upload,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight
} from "lucide-react";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export default function AdminPersons() {
  const [persons, setPersons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingAction, setLoadingAction] = useState(false);

  // Estados para filtros y búsqueda
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState("ALL");

  // Paginación
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10); // Cambia este valor para más/menos items por página

  // Modal de formulario
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);

  // Modal de confirmación para eliminar
  const [confirmModal, setConfirmModal] = useState(null);
  
  // Toast notification
  const [toast, setToast] = useState({ show: false, message: "", type: "" });

  // Formulario
  const [form, setForm] = useState({
    full_name: "",
    ci: "",
    type: "DOCENTE",
    career: "",
  });

  // Carreras predefinidas
  const CAREERS = [
    "Tecnologías de la Información",
    "Ambiental",
    "Zootecnia",
    "Agronomía",
    "Turismo"
  ];

  // =========================
  // VALIDACIONES
  // =========================
  const validateCI = (ci) => {
    return /^[0-9]{10}$/.test(ci);
  };

  const validateName = (name) => {
    return /^[A-Za-zÁÉÍÓÚáéíóúÑñÜü\s']+$/.test(name);
  };

  const validateFullName = (name) => {
    const trimmedName = name.trim();
    const parts = trimmedName.split(/\s+/);
    return parts.length >= 2 && parts.every(part => part.length >= 2);
  };

  // =========================
  // Mostrar notificación toast
  // =========================
  const showToast = (message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: "", type: "" }), 3000);
  };

  // =========================
  // LOAD PERSONS
  // =========================
  const fetchPersons = async () => {
    try {
      setLoading(true);
      const res = await api.get("/persons");
      setPersons(Array.isArray(res.data) ? res.data : []);
    } catch {
      setPersons([]);
      showToast("Error al cargar las personas", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPersons();
  }, []);

  // =========================
  // HANDLERS DE FORMULARIO
  // =========================
  const handleNameChange = (value) => {
    let formatted = value.replace(/[^A-Za-zÁÉÍÓÚáéíóúÑñÜü\s']/g, '');
    if (formatted.length > 50) {
      formatted = formatted.substring(0, 50);
    }
    setForm(prev => ({ ...prev, full_name: formatted }));
  };

  const handleCIChange = (value) => {
    let formatted = value.replace(/\D/g, '');
    if (formatted.length > 10) {
      formatted = formatted.substring(0, 10);
    }
    setForm(prev => ({ ...prev, ci: formatted }));
  };

  const handleTypeChange = (value) => {
    setForm(prev => ({ 
      ...prev, 
      type: value,
      career: value === "DOCENTE" ? prev.career : "" 
    }));
  };

  // =========================
  // ABRIR/CERRAR MODAL
  // =========================
  const openModal = () => {
    setEditingId(null);
    setForm({
      full_name: "",
      ci: "",
      type: "DOCENTE",
      career: "",
    });
    setShowModal(true);
  };

  const openEditModal = (person) => {
    setEditingId(person.id);
    setForm({
      full_name: person.full_name,
      ci: person.ci,
      type: person.type,
      career: person.career || "",
    });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setForm({
      full_name: "",
      ci: "",
      type: "DOCENTE",
      career: "",
    });
    setEditingId(null);
  };

  // =========================
  // CREATE / UPDATE
  // =========================
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validaciones
    if (!form.full_name.trim()) {
      showToast("El nombre completo es obligatorio", "error");
      return;
    }
    
    if (!validateName(form.full_name)) {
      showToast("El nombre solo puede contener letras, espacios y apóstrofes", "error");
      return;
    }
    
    if (!validateFullName(form.full_name)) {
      showToast("Ingrese nombre completo (al menos nombre y apellido)", "error");
      return;
    }
    
    if (!form.ci.trim()) {
      showToast("La cédula es obligatoria", "error");
      return;
    }
    
    if (!validateCI(form.ci)) {
      showToast("La cédula debe tener exactamente 10 dígitos", "error");
      return;
    }
    
    if (form.type === "DOCENTE" && !form.career) {
      showToast("Debe seleccionar una carrera para docentes", "error");
      return;
    }

    setLoadingAction(true);

    try {
      if (editingId) {
        // ✏️ EDITAR
        await api.patch(`/persons/${editingId}`, {
          full_name: form.full_name.trim(),
          type: form.type,
          career: form.type === "DOCENTE" ? form.career : null,
        });
        showToast("Persona actualizada correctamente", "success");
      } else {
        // ➕ CREAR
        await api.post("/persons", {
          full_name: form.full_name.trim(),
          ci: form.ci,
          type: form.type,
          career: form.type === "DOCENTE" ? form.career : null,
        });
        showToast("Persona registrada correctamente", "success");
      }

      closeModal();
      fetchPersons();
    } catch (err) {
      showToast(
        err.response?.data?.message || "Error al guardar persona",
        "error"
      );
    } finally {
      setLoadingAction(false);
    }
  };

  // =========================
  // DELETE
  // =========================
  const deletePerson = async (id) => {
    try {
      await api.delete(`/persons/${id}`);
      fetchPersons();
      showToast("Persona eliminada correctamente", "info");
    } catch {
      showToast("Error al eliminar la persona", "error");
    }
  };

  const confirmDelete = (person) => {
    setConfirmModal({
      type: "delete",
      person: person
    });
  };

  const handleConfirmDelete = async () => {
    if (confirmModal.type === "delete" && confirmModal.person) {
      await deletePerson(confirmModal.person.id);
    }
    setConfirmModal(null);
  };

  // =========================
  // FILTROS Y BÚSQUEDA
  // =========================
  const filteredPersons = persons.filter(person => {
    const matchesSearch = 
      person.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      person.ci.includes(searchTerm);
    
    const matchesType = 
      filterType === "ALL" || person.type === filterType;
    
    return matchesSearch && matchesType;
  });

  // =========================
  // PAGINACIÓN
  // =========================
  const totalItems = filteredPersons.length;
  const totalPages = Math.ceil(totalItems / perPage);
  const startIndex = (page - 1) * perPage;
  const endIndex = Math.min(startIndex + perPage, totalItems);
  
  const paginatedPersons = filteredPersons.slice(startIndex, endIndex);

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
  }, [searchTerm, filterType]);

  // =========================
  // EXPORTACIONES
  // =========================
  const exportPDF = () => {
    const doc = new jsPDF();
    autoTable(doc, {
      head: [["Nombre", "Cédula", "Tipo", "Carrera"]],
      body: filteredPersons.map((p) => [
        p.full_name,
        p.ci,
        p.type,
        p.career || "—"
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
        doc.text("Lista de Personas", data.settings.margin.left, 15);
      }
    });
    doc.save("personas.pdf");
    showToast("PDF exportado exitosamente", "success");
  };

  const exportExcel = () => {
    const ws = XLSX.utils.json_to_sheet(
      filteredPersons.map((p) => ({
        Nombre: p.full_name,
        Cédula: p.ci,
        Tipo: p.type,
        Carrera: p.career || "—"
      }))
    );
    
    // Ajustar el ancho de las columnas
    const wscols = [
      { wch: 30 }, // Nombre
      { wch: 15 }, // Cédula
      { wch: 15 }, // Tipo
      { wch: 25 }  // Carrera
    ];
    ws['!cols'] = wscols;
    
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Personas");
    XLSX.writeFile(wb, "personas.xlsx");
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

  // Función para obtener el color del badge según el tipo
  const getPersonBadgeColor = (type) => {
    switch(type) {
      case "DOCENTE": return "bg-blue-100 text-blue-800";
      case "ADMINISTRATIVO": return "bg-purple-100 text-purple-800";
      case "VISITA": return "bg-yellow-100 text-yellow-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
      <h2 className="text-2xl font-bold mb-6 text-green-800 flex items-center gap-2">
        <Users className="w-6 h-6" />
        Gestión de Personas
      </h2>

      {/* Header con botones y filtros */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <button
          onClick={openModal}
          className="bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white px-4 py-2.5 rounded-lg font-medium flex items-center gap-2 shadow-sm hover:shadow transition-all duration-200"
        >
          <UserPlus className="w-4 h-4" />
          Registrar Persona
        </button>

        <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              className="border border-gray-300 px-3 py-2 pl-10 rounded-lg text-sm w-full focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
              placeholder="Buscar por nombre o cédula"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="relative">
            <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <select
              className="border border-gray-300 px-3 py-2 pl-10 rounded-lg text-sm w-full focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
            >
              <option value="ALL">Todos los tipos</option>
              <option value="DOCENTE">Docente</option>
              <option value="ADMINISTRATIVO">Administrativo</option>
              <option value="VISITA">Visita</option>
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
          Mostrando <span className="font-semibold">{startIndex + 1}-{endIndex}</span> de <span className="font-semibold">{totalItems}</span> personas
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
              setPage(1); // Resetear a primera página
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

      {/* Tabla de personas */}
      <div className="overflow-x-auto rounded-lg border border-gray-200 mb-6">
        <table className="w-full">
          <thead className="bg-gradient-to-r from-green-50 to-emerald-50">
            <tr>
              <th className="p-4 border-b text-left font-semibold text-green-800">Nombre Completo</th>
              <th className="p-4 border-b text-left font-semibold text-green-800">Cédula</th>
              <th className="p-4 border-b text-left font-semibold text-green-800">Tipo</th>
              <th className="p-4 border-b text-left font-semibold text-green-800">Carrera</th>
              <th className="p-4 border-b text-center font-semibold text-green-800">Acciones</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan="5" className="p-8 text-center">
                  <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-green-700"></div>
                  <p className="text-gray-500 mt-2">Cargando personas...</p>
                </td>
              </tr>
            ) : paginatedPersons.length === 0 ? (
              <tr>
                <td colSpan="5" className="p-8 text-center text-gray-500">
                  <User className="w-12 h-12 text-gray-300 mx-auto mb-2" />
                  <p>No se encontraron personas</p>
                  {searchTerm && (
                    <p className="text-sm mt-1">Intenta con otros términos de búsqueda</p>
                  )}
                </td>
              </tr>
            ) : (
              paginatedPersons.map((p) => (
                <tr key={p.id} className="hover:bg-gray-50 border-b last:border-b-0">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center">
                        <User className="w-4 h-4 text-green-700" />
                      </div>
                      <span className="font-medium">{p.full_name}</span>
                    </div>
                  </td>
                  <td className="p-4 font-mono">{p.ci}</td>
                  <td className="p-4">
                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${getPersonBadgeColor(p.type)}`}>
                      {p.type === "DOCENTE" && <GraduationCap className="w-3 h-3 mr-1" />}
                      {p.type === "ADMINISTRATIVO" && <Users className="w-3 h-3 mr-1" />}
                      {p.type === "VISITA" && <User className="w-3 h-3 mr-1" />}
                      {p.type}
                    </span>
                  </td>
                  <td className="p-4">
                    {p.career ? (
                      <span className="px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                        {p.career}
                      </span>
                    ) : (
                      <span className="text-gray-400">—</span>
                    )}
                  </td>

                  <td className="p-4">
                    <div className="flex justify-center gap-2">
                      <button
                        onClick={() => openEditModal(p)}
                        className="bg-yellow-600 hover:bg-yellow-700 text-white px-4 py-2 rounded-lg font-medium text-sm flex items-center gap-2 transition-colors duration-200"
                      >
                        <Edit className="w-4 h-4" />
                        Editar
                      </button>

                      <button
                        onClick={() => confirmDelete(p)}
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
                
                // Ajustar para mostrar siempre 5 páginas si es posible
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
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl transform transition-all">
            <div className="flex justify-between items-center p-6 border-b">
              <h3 className="text-xl font-bold text-green-800">
                {editingId ? "Editar Persona" : "Registrar Nueva Persona"}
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
                {/* Nombre Completo */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Nombre Completo *
                    <span className="text-xs text-gray-500 ml-2">(Solo letras)</span>
                  </label>
                  <div className="relative">
                    <input
                      className="w-full border border-gray-300 px-4 py-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      placeholder="Ej: Juan Pérez García"
                      value={form.full_name}
                      onChange={(e) => handleNameChange(e.target.value)}
                      maxLength={50}
                      autoComplete="off"
                    />
                    {form.full_name && validateName(form.full_name) && validateFullName(form.full_name) && (
                      <CheckCircle className="absolute right-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-green-600" />
                    )}
                    <div className="text-xs text-gray-500 mt-1">
                      Mínimo nombre y apellido. Máx. 50 caracteres.
                    </div>
                  </div>
                </div>

                {/* Cédula */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Cédula *
                    <span className="text-xs text-gray-500 ml-2">(10 dígitos)</span>
                  </label>
                  <div className="relative">
                    <input
                      className="w-full border border-gray-300 px-4 py-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      placeholder="Ej: 1723456789"
                      value={form.ci}
                      onChange={(e) => handleCIChange(e.target.value)}
                      maxLength={10}
                      disabled={!!editingId}
                      autoComplete="off"
                    />
                    {form.ci && validateCI(form.ci) && (
                      <CheckCircle className="absolute right-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-green-600" />
                    )}
                    <div className="text-xs text-gray-500 mt-1">
                      {form.ci.length}/10 dígitos. {editingId && "(No editable)"}
                    </div>
                  </div>
                </div>

                {/* Tipo de Persona */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Tipo de Persona *
                  </label>
                  <select
                    className="w-full border border-gray-300 px-4 py-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    value={form.type}
                    onChange={(e) => handleTypeChange(e.target.value)}
                  >
                    <option value="DOCENTE">Docente</option>
                    <option value="ADMINISTRATIVO">Administrativo</option>
                    <option value="VISITA">Visita</option>
                  </select>
                </div>

                {/* Carrera (solo para docentes) */}
                {form.type === "DOCENTE" && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Carrera *
                      <span className="text-xs text-gray-500 ml-2">(Predefinida)</span>
                    </label>
                    <select
                      className="w-full border border-gray-300 px-4 py-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      value={form.career}
                      onChange={(e) => setForm(prev => ({ ...prev, career: e.target.value }))}
                      required={form.type === "DOCENTE"}
                    >
                      <option value="">Seleccionar carrera...</option>
                      {CAREERS.map((career, index) => (
                        <option key={index} value={career}>
                          {career}
                        </option>
                      ))}
                    </select>
                    <div className="text-xs text-gray-500 mt-1">
                      Carreras predefinidas del sistema
                    </div>
                  </div>
                )}
              </div>

              {/* Información de validación */}
              <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h4 className="font-medium text-blue-800 mb-2 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4" />
                  Información importante:
                </h4>
                <ul className="text-xs text-blue-700 space-y-1">
                  <li>• El nombre solo puede contener letras, espacios y apóstrofes</li>
                  <li>• Se requiere ingresar nombre completo (al menos nombre y apellido)</li>
                  <li>• La cédula debe tener exactamente 10 dígitos numéricos</li>
                  <li>• La cédula no se puede modificar después de crear la persona</li>
                  <li>• Para docentes, debe seleccionar una carrera predefinida</li>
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
                  disabled={loadingAction || !form.full_name.trim() || !form.ci.trim() || (form.type === "DOCENTE" && !form.career)}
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
                      {editingId ? "Actualizar Persona" : "Registrar Persona"}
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
                Eliminar Persona
              </h3>
              
              <p className="text-gray-600 text-center mb-6">
                ¿Está seguro de eliminar permanentemente a <strong>{confirmModal.person?.full_name}</strong> (CI: {confirmModal.person?.ci})?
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
        input:focus, select:focus {
          box-shadow: 0 0 0 3px rgba(34, 197, 94, 0.1);
        }
      `}</style>
    </div>
  );
}
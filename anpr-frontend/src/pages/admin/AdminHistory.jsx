import { useEffect, useMemo, useState } from "react";
import { api } from "../../api/api";
import { 
  Search, 
  Filter, 
  Download, 
  Upload, 
  ChevronLeft, 
  ChevronRight, 
  ChevronsLeft, 
  ChevronsRight,
  Calendar,
  CheckCircle,
  XCircle,
  RefreshCw,
  AlertCircle
} from "lucide-react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export default function AdminHistory() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filtros
  const [plate, setPlate] = useState("");
  const [result, setResult] = useState("");
  const [date, setDate] = useState("");

  // Paginación
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  // Exportación
  const [exportScope, setExportScope] = useState("ALL");

  // Toast notification
  const [toast, setToast] = useState({ show: false, message: "", type: "" });

  // =========================
  // Mostrar notificación toast
  // =========================
  const showToast = (message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: "", type: "" }), 3000);
  };

  // =========================
  // CARGAR HISTORIAL
  // =========================
  const loadLogs = async () => {
    try {
      setLoading(true);
      const res = await api.get("/access");
      setLogs(Array.isArray(res.data) ? res.data : []);
    } catch (error) {
      console.error("Error cargando historial:", error);
      showToast("Error al cargar el historial", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, []);

  // =========================
  // APLICAR FILTROS
  // =========================
  const filteredLogs = useMemo(() => {
    let data = [...logs];

    if (plate) {
      data = data.filter((l) =>
        l.plate_detected?.toUpperCase().includes(plate.toUpperCase())
      );
    }

    if (result) {
      data = data.filter((l) => l.access_result === result);
    }

    if (date) {
      data = data.filter((l) => l.timestamp.startsWith(date));
    }

    return data;
  }, [logs, plate, result, date]);

  // =========================
  // PAGINACIÓN
  // =========================
  const totalItems = filteredLogs.length;
  const totalPages = Math.ceil(totalItems / perPage);
  const startIndex = (page - 1) * perPage;
  const endIndex = Math.min(startIndex + perPage, totalItems);
  
  const paginatedData = filteredLogs.slice(startIndex, endIndex);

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
  }, [plate, result, date]);

  // =========================
  // LIMPIAR FILTROS
  // =========================
  const clearFilters = () => {
    setPlate("");
    setResult("");
    setDate("");
    setPage(1);
    showToast("Filtros limpiados", "info");
  };

  // =========================
  // EXPORTACIONES
  // =========================
  const getExportData = () =>
    exportScope === "PAGE" ? paginatedData : filteredLogs;

  const exportCSV = () => {
    const data = getExportData();
    if (!data.length) {
      showToast("No hay datos para exportar", "warning");
      return;
    }

    const headers = [
      "Fecha",
      "Placa",
      "Resultado",
      "Propietario",
      "Cámara",
    ];

    const rows = data.map((l) => [
      new Date(l.timestamp).toLocaleString(),
      l.plate_detected,
      l.access_result,
      l.vehicle?.owner_name ?? "",
      l.camera?.name ?? "",
    ]);

    const csv = [
      headers.join(","),
      ...rows.map((r) => r.map((v) => `"${v}"`).join(",")),
    ].join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = `historial_accesos_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();

    URL.revokeObjectURL(url);
    showToast("CSV exportado exitosamente", "success");
  };

  const exportPDF = () => {
    const data = getExportData();
    if (!data.length) {
      showToast("No hay datos para exportar", "warning");
      return;
    }

    const doc = new jsPDF("landscape");
    
    autoTable(doc, {
      head: [["Fecha", "Placa", "Resultado", "Propietario", "Cámara"]],
      body: data.map((l) => [
        new Date(l.timestamp).toLocaleString(),
        l.plate_detected,
        l.access_result,
        l.vehicle?.owner_name ?? "-",
        l.camera?.name ?? "-",
      ]),
      styles: {
        fontSize: 9,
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
        doc.text("Historial de Accesos Vehiculares", data.settings.margin.left, 15);
        doc.setFontSize(10);
        doc.text(`Exportado: ${new Date().toLocaleDateString()}`, data.settings.margin.left, 22);
      }
    });
    
    doc.save(`historial_accesos_${new Date().toISOString().split('T')[0]}.pdf`);
    showToast("PDF exportado exitosamente", "success");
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

  // Función para obtener el color del badge según el resultado
  const getResultBadgeColor = (result) => {
    switch(result) {
      case "APROBADO": return "bg-green-100 text-green-800";
      case "RECHAZADO": return "bg-red-100 text-red-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
      <h2 className="text-2xl font-bold mb-6 text-green-800 flex items-center gap-2">
        <Calendar className="w-6 h-6" />
        Historial de Accesos Vehiculares
      </h2>

      {/* Header con botones y filtros */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 rounded-full bg-green-500"></div>
            <span>APROBADO</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 rounded-full bg-red-500"></div>
            <span>RECHAZADO</span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
          {/* Selector de alcance de exportación */}
          <div className="relative">
            <select
              className="border border-gray-300 px-3 py-2.5 pl-10 rounded-lg text-sm w-full focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
              value={exportScope}
              onChange={(e) => setExportScope(e.target.value)}
            >
              <option value="ALL">Exportar todo filtrado</option>
              <option value="PAGE">Exportar página actual</option>
            </select>
            <Download className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
          </div>

          <div className="flex gap-2">
            <button
              onClick={exportCSV}
              className="bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white px-4 py-2.5 rounded-lg font-medium flex items-center gap-2 text-sm shadow-sm hover:shadow transition-all duration-200"
            >
              <Download className="w-4 h-4" />
              CSV
            </button>
            <button
              onClick={exportPDF}
              className="bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white px-4 py-2.5 rounded-lg font-medium flex items-center gap-2 text-sm shadow-sm hover:shadow transition-all duration-200"
            >
              <Upload className="w-4 h-4" />
              PDF
            </button>
          </div>
        </div>
      </div>

      {/* Filtros */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Buscar por placa"
            value={plate}
            onChange={(e) => setPlate(e.target.value)}
            className="w-full border border-gray-300 px-3 py-2.5 pl-10 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
          />
        </div>

        <div className="relative">
          <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
          <select
            value={result}
            onChange={(e) => setResult(e.target.value)}
            className="w-full border border-gray-300 px-3 py-2.5 pl-10 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
          >
            <option value="">Todos los resultados</option>
            <option value="APROBADO">APROBADO</option>
            <option value="RECHAZADO">RECHAZADO</option>
          </select>
        </div>

        <div className="relative">
          <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full border border-gray-300 px-3 py-2.5 pl-10 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
          />
        </div>

        <div className="relative">
          <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
          <select
            value={perPage}
            onChange={(e) => {
              setPerPage(Number(e.target.value));
              setPage(1);
            }}
            className="w-full border border-gray-300 px-3 py-2.5 pl-10 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
          >
            <option value="5">5 por página</option>
            <option value="10">10 por página</option>
            <option value="20">20 por página</option>
            <option value="50">50 por página</option>
          </select>
        </div>

        <button
          onClick={clearFilters}
          className="bg-gradient-to-r from-gray-500 to-gray-600 hover:from-gray-600 hover:to-gray-700 text-white px-4 py-2.5 rounded-lg font-medium flex items-center justify-center gap-2 shadow-sm hover:shadow transition-all duration-200"
        >
          <RefreshCw className="w-4 h-4" />
          Limpiar Filtros
        </button>
      </div>

      {/* Información de resultados */}
      <div className="mb-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
        <div className="text-sm text-gray-600">
          Mostrando <span className="font-semibold">{startIndex + 1}-{endIndex}</span> de <span className="font-semibold">{totalItems}</span> registros
          {(plate || result || date) && (
            <span className="ml-2 text-green-700">
              (filtrado)
            </span>
          )}
        </div>
        
        <div className="text-sm text-gray-500">
          Última actualización: {new Date().toLocaleTimeString()}
        </div>
      </div>

      {/* Tabla de historial */}
      <div className="overflow-x-auto rounded-lg border border-gray-200 mb-6">
        <table className="w-full">
          <thead className="bg-gradient-to-r from-green-50 to-emerald-50">
            <tr>
              <th className="p-4 border-b text-left font-semibold text-green-800">Fecha y Hora</th>
              <th className="p-4 border-b text-left font-semibold text-green-800">Placa Detectada</th>
              <th className="p-4 border-b text-left font-semibold text-green-800">Resultado</th>
              <th className="p-4 border-b text-left font-semibold text-green-800">Propietario</th>
              <th className="p-4 border-b text-left font-semibold text-green-800">Cámara</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan="5" className="p-8 text-center">
                  <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-green-700"></div>
                  <p className="text-gray-500 mt-2">Cargando historial...</p>
                </td>
              </tr>
            ) : paginatedData.length === 0 ? (
              <tr>
                <td colSpan="5" className="p-8 text-center text-gray-500">
                  <AlertCircle className="w-12 h-12 text-gray-300 mx-auto mb-2" />
                  <p>No se encontraron registros</p>
                  {(plate || result || date) && (
                    <p className="text-sm mt-1">Intenta con otros términos de búsqueda</p>
                  )}
                </td>
              </tr>
            ) : (
              paginatedData.map((log) => (
                <tr key={log.id} className="hover:bg-gray-50 border-b last:border-b-0">
                  <td className="p-4">
                    <div className="font-medium">
                      {new Date(log.timestamp).toLocaleDateString()}
                    </div>
                    <div className="text-sm text-gray-500">
                      {new Date(log.timestamp).toLocaleTimeString()}
                    </div>
                  </td>
                  <td className="p-4">
                    <span className="font-mono bg-gray-100 px-3 py-1.5 rounded-lg text-sm">
                      {log.plate_detected || "—"}
                    </span>
                  </td>
                  <td className="p-4">
                    <span className={`inline-flex items-center px-3 py-1.5 rounded-full text-xs font-medium ${getResultBadgeColor(log.access_result)}`}>
                      {log.access_result === "APROBADO" ? (
                        <CheckCircle className="w-3 h-3 mr-1" />
                      ) : (
                        <XCircle className="w-3 h-3 mr-1" />
                      )}
                      {log.access_result}
                    </span>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
                        <span className="text-blue-700 font-medium text-sm">
                          {log.vehicle?.owner_name?.charAt(0) || "—"}
                        </span>
                      </div>
                      <span className="font-medium">
                        {log.vehicle?.owner_name || "—"}
                      </span>
                    </div>
                  </td>
                  <td className="p-4">
                    {log.camera?.name ? (
                      <span className="px-3 py-1.5 rounded-lg text-sm font-medium bg-purple-100 text-purple-800">
                        {log.camera.name}
                      </span>
                    ) : (
                      <span className="text-gray-400">—</span>
                    )}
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
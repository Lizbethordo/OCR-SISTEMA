import { useEffect, useState, useMemo } from "react";
import { api } from "../../api/api";
import { 
  Search, 
  Filter, 
  Download, 
  RefreshCw, 
  CheckCircle, 
  XCircle,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  BarChart3
} from "lucide-react";

/* ===============================
   CONSTANTES Y UTILIDADES
================================ */
const ITEMS_PER_PAGE_OPTIONS = [5, 10, 20, 50];
const DEFAULT_ITEMS_PER_PAGE = 10;

// Formateador de fechas
const formatDateTime = (timestamp) => {
  const date = new Date(timestamp);
  return {
    date: date.toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    }),
    time: date.toLocaleTimeString('es-ES', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    }),
    full: date.toLocaleString('es-ES')
  };
};

// Formateador de placa ecuatoriana
const formatPlate = (plate) => {
  if (!plate) return "N/A";
  const cleaned = plate.replace(/[^A-Z0-9]/g, '');
  if (cleaned.length > 3) {
    return cleaned.slice(0, 3) + '-' + cleaned.slice(3, 7);
  }
  return cleaned;
};

// Componente de loading
const LoadingSpinner = () => (
  <div className="flex flex-col items-center justify-center p-12">
    <div className="relative">
      <div className="h-16 w-16 rounded-full border-4 border-gray-200"></div>
      <div className="absolute left-0 top-0 h-16 w-16 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
    </div>
    <p className="mt-4 text-gray-600">Cargando historial...</p>
  </div>
);

// Componente de tarjeta de estadísticas
const StatCard = ({ title, value, icon: Icon, color, bgColor, borderColor }) => (
  <div className={`bg-white rounded-xl shadow-sm p-5 border ${borderColor} transition-transform hover:scale-[1.02]`}>
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm text-gray-600">{title}</p>
        <p className={`text-2xl font-bold ${color}`}>{value}</p>
      </div>
      <div className={`w-12 h-12 ${bgColor} rounded-full flex items-center justify-center`}>
        <Icon className={`w-6 h-6 ${color.replace('text-', 'stroke-')}`} />
      </div>
    </div>
  </div>
);

// Componente de badge de resultado
const ResultBadge = ({ result }) => {
  if (result === "APROBADO") {
    return (
      <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
        <CheckCircle className="w-3 h-3 mr-1" />
        APROBADO
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
      <XCircle className="w-3 h-3 mr-1" />
      RECHAZADO
    </span>
  );
};

export default function GuardHistory() {
  /* ===============================
     STATES
  ================================ */
  const [history, setHistory] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(true);
  const [exporting, setExporting] = useState(false);

  // Estados para filtros
  const [filters, setFilters] = useState({
    plate: "",
    result: "TODOS",
    event: "TODOS",
    confidenceMin: "",
    confidenceMax: "",
    dateFrom: "",
    dateTo: "",
    search: ""
  });

  // Estados para paginación
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(DEFAULT_ITEMS_PER_PAGE);
  const [sortConfig, setSortConfig] = useState({
    key: 'timestamp',
    direction: 'desc'
  });

  /* ===============================
     MEMOIZED VALUES
  ================================ */
  const filteredHistory = useMemo(() => {
    let filtered = [...history];

    // Aplicar búsqueda general
    if (filters.search.trim() !== "") {
      const searchTerm = filters.search.toLowerCase();
      filtered = filtered.filter(item =>
        item.plate_detected?.toLowerCase().includes(searchTerm) ||
        item.event_type?.toLowerCase().includes(searchTerm) ||
        item.access_result?.toLowerCase().includes(searchTerm)
      );
    }

    // Filtrar por placa
    if (filters.plate.trim() !== "") {
      const plateTerm = filters.plate.toUpperCase().replace(/[^A-Z0-9]/g, '');
      filtered = filtered.filter(item => {
        const itemPlate = item.plate_detected?.toUpperCase().replace(/[^A-Z0-9]/g, '');
        return itemPlate?.includes(plateTerm);
      });
    }

    // Filtrar por resultado
    if (filters.result !== "TODOS") {
      filtered = filtered.filter(item => item.access_result === filters.result);
    }

    // Filtrar por tipo de evento
    if (filters.event !== "TODOS") {
      filtered = filtered.filter(item => item.event_type === filters.event);
    }

    // Filtrar por confianza
    if (filters.confidenceMin !== "") {
      const min = parseFloat(filters.confidenceMin);
      if (!isNaN(min)) {
        filtered = filtered.filter(item => item.confidence >= min);
      }
    }
    if (filters.confidenceMax !== "") {
      const max = parseFloat(filters.confidenceMax);
      if (!isNaN(max)) {
        filtered = filtered.filter(item => item.confidence <= max);
      }
    }

    // Filtrar por fecha
    if (filters.dateFrom) {
      const fromDate = new Date(filters.dateFrom);
      fromDate.setHours(0, 0, 0, 0);
      filtered = filtered.filter(item => new Date(item.timestamp) >= fromDate);
    }
    if (filters.dateTo) {
      const toDate = new Date(filters.dateTo);
      toDate.setHours(23, 59, 59, 999);
      filtered = filtered.filter(item => new Date(item.timestamp) <= toDate);
    }

    // Ordenar
    filtered.sort((a, b) => {
      const aValue = a[sortConfig.key];
      const bValue = b[sortConfig.key];
      
      if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });

    return filtered;
  }, [history, filters, sortConfig]);

  const displayedHistory = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return filteredHistory.slice(startIndex, endIndex);
  }, [filteredHistory, currentPage, itemsPerPage]);

  const totalPages = useMemo(() => {
    return Math.max(1, Math.ceil(filteredHistory.length / itemsPerPage));
  }, [filteredHistory, itemsPerPage]);

  const eventTypes = useMemo(() => {
    return ["TODOS", ...new Set(history.map(h => h.event_type).filter(Boolean))];
  }, [history]);

  // Estadísticas
  const stats = useMemo(() => {
    const approved = history.filter(h => h.access_result === "APROBADO").length;
    const rejected = history.filter(h => h.access_result === "RECHAZADO").length;
    const total = history.length;
    const filtered = filteredHistory.length;
    
    return { approved, rejected, total, filtered };
  }, [history, filteredHistory]);

  /* ===============================
     EFECTOS
  ================================ */
  useEffect(() => {
    fetchHistory();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [filters, itemsPerPage]);

  /* ===============================
     FUNCIONES DE DATOS
  ================================ */
  const fetchHistory = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const res = await api.get("/access");
      
      if (res.data && Array.isArray(res.data)) {
        setHistory(res.data);
      } else {
        setHistory([]);
      }
    } catch (err) {
      console.error("Error fetching history:", err);
      if (err.response?.status === 401) {
        setError("No autorizado para ver el historial. Por favor, inicie sesión nuevamente.");
      } else if (err.response?.status === 404) {
        setError("El endpoint de historial no fue encontrado.");
      } else {
        setError("Error al cargar el historial. Por favor, intente nuevamente.");
      }
      setHistory([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSort = (key) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  const handlePlateFilterChange = (e) => {
    let value = e.target.value
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "");

    if (value.length > 3) {
      value = value.slice(0, 3) + "-" + value.slice(3);
    }

    value = value.slice(0, 8);
    setFilters(prev => ({ ...prev, plate: value }));
  };

  const resetFilters = () => {
    setFilters({
      plate: "",
      result: "TODOS",
      event: "TODOS",
      confidenceMin: "",
      confidenceMax: "",
      dateFrom: "",
      dateTo: "",
      search: ""
    });
    setCurrentPage(1);
  };

  const exportToCSV = () => {
    setExporting(true);
    try {
      const headers = ["Placa", "Confianza", "Resultado", "Tipo de Evento", "Fecha", "Hora", "ID"];
      const csvContent = [
        headers.join(","),
        ...filteredHistory.map(item => [
          `"${item.plate_detected || ""}"`,
          item.confidence || "0",
          item.access_result || "",
          item.event_type || "",
          new Date(item.timestamp).toLocaleDateString(),
          new Date(item.timestamp).toLocaleTimeString(),
          item.id || ""
        ].join(","))
      ].join("\n");

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `historial_accesos_${new Date().toISOString().split('T')[0]}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error("Error exporting CSV:", error);
    } finally {
      setExporting(false);
    }
  };

  /* ===============================
     PAGINACIÓN
  ================================ */
  const goToPage = (page) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  const renderPaginationButtons = () => {
    const buttons = [];
    const maxVisible = 5;
    
    let start = Math.max(1, currentPage - Math.floor(maxVisible / 2));
    let end = Math.min(totalPages, start + maxVisible - 1);
    
    if (end - start + 1 < maxVisible) {
      start = Math.max(1, end - maxVisible + 1);
    }

    if (start > 1) {
      buttons.push(
        <button
          key="1"
          onClick={() => goToPage(1)}
          className="px-3 py-1.5 rounded-lg text-sm font-medium bg-gray-200 text-gray-700 hover:bg-gray-300"
        >
          1
        </button>
      );
      if (start > 2) {
        buttons.push(
          <span key="dots1" className="px-2 text-gray-500">
            ...
          </span>
        );
      }
    }

    for (let i = start; i <= end; i++) {
      buttons.push(
        <button
          key={i}
          onClick={() => goToPage(i)}
          className={`px-3 py-1.5 rounded-lg text-sm font-medium ${
            currentPage === i
              ? "bg-blue-600 text-white"
              : "bg-gray-200 text-gray-700 hover:bg-gray-300"
          }`}
        >
          {i}
        </button>
      );
    }

    if (end < totalPages) {
      if (end < totalPages - 1) {
        buttons.push(
          <span key="dots2" className="px-2 text-gray-500">
            ...
          </span>
        );
      }
      buttons.push(
        <button
          key={totalPages}
          onClick={() => goToPage(totalPages)}
          className="px-3 py-1.5 rounded-lg text-sm font-medium bg-gray-200 text-gray-700 hover:bg-gray-300"
        >
          {totalPages}
        </button>
      );
    }

    return buttons;
  };

  /* ===============================
     RENDER
  ================================ */
  if (loading && history.length === 0) {
    return <LoadingSpinner />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-4 md:p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-2xl shadow-xl p-6 mb-8 text-white">
          <div className="flex flex-col md:flex-row md:items-center justify-between">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <BarChart3 className="w-8 h-8" />
                <h1 className="text-3xl md:text-4xl font-bold">
                  Historial de Accesos
                </h1>
              </div>
              <p className="text-blue-100">
                Monitoreo y registro de todas las entradas y salidas del sistema
              </p>
            </div>
            <div className="flex flex-wrap gap-3 mt-4 md:mt-0">
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="px-5 py-2.5 bg-white/20 hover:bg-white/30 backdrop-blur-sm rounded-xl font-medium transition-all flex items-center justify-center gap-2"
              >
                <Filter className="w-4 h-4" />
                {showFilters ? "Ocultar Filtros" : "Mostrar Filtros"}
              </button>
              <button
                onClick={fetchHistory}
                className="px-5 py-2.5 bg-white/20 hover:bg-white/30 backdrop-blur-sm rounded-xl font-medium transition-all flex items-center justify-center gap-2"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                Actualizar
              </button>
              <button
                onClick={exportToCSV}
                disabled={exporting || filteredHistory.length === 0}
                className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl font-medium transition-all flex items-center justify-center gap-2"
              >
                <Download className={`w-4 h-4 ${exporting ? 'animate-bounce' : ''}`} />
                {exporting ? 'Exportando...' : 'Exportar CSV'}
              </button>
            </div>
          </div>
        </div>

        {/* Estadísticas */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <StatCard
            title="Accesos Aprobados"
            value={stats.approved}
            icon={CheckCircle}
            color="text-green-600"
            bgColor="bg-green-100"
            borderColor="border-green-200"
          />
          <StatCard
            title="Accesos Rechazados"
            value={stats.rejected}
            icon={XCircle}
            color="text-red-600"
            bgColor="bg-red-100"
            borderColor="border-red-200"
          />
          <StatCard
            title="Total Registros"
            value={stats.total}
            icon={BarChart3}
            color="text-blue-600"
            bgColor="bg-blue-100"
            borderColor="border-blue-200"
          />
          <StatCard
            title="Filtrados"
            value={stats.filtered}
            icon={Filter}
            color="text-purple-600"
            bgColor="bg-purple-100"
            borderColor="border-purple-200"
          />
        </div>

        {/* Panel de Filtros */}
        {showFilters && (
          <div className="bg-white rounded-2xl shadow-lg p-6 mb-8 border border-gray-200">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-gray-800 flex items-center gap-2">
                <Filter className="w-5 h-5" />
                Filtros de Búsqueda
              </h2>
              <div className="text-sm text-gray-600">
                <span className="font-bold">{stats.filtered}</span> de{" "}
                <span className="font-bold">{stats.total}</span> registros
              </div>
            </div>

            {error && (
              <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl flex items-start gap-3">
                <div className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0">⚠️</div>
                <div>
                  <p className="font-medium text-red-800">Error</p>
                  <p className="text-red-700 text-sm">{error}</p>
                </div>
              </div>
            )}

            {/* Búsqueda general */}
            <div className="mb-6">
              <div className="text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                <Search className="w-4 h-4" />
                Búsqueda General
              </div>
              <input
                type="text"
                name="search"
                value={filters.search}
                onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
                placeholder="Buscar por placa, evento o resultado..."
                className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              {/* Filtro por placa */}
              <div>
                <div className="text-sm font-medium text-gray-700 mb-2">
                  Placa del Vehículo
                </div>
                <input
                  type="text"
                  name="plate"
                  value={filters.plate}
                  onChange={handlePlateFilterChange}
                  placeholder="ABC-0123"
                  className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 uppercase font-mono tracking-widest"
                />
              </div>

              {/* Filtro por resultado */}
              <div>
                <div className="text-sm font-medium text-gray-700 mb-2">
                  Resultado
                </div>
                <select
                  name="result"
                  value={filters.result}
                  onChange={(e) => setFilters(prev => ({ ...prev, result: e.target.value }))}
                  className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="TODOS">Todos los resultados</option>
                  <option value="APROBADO">Aprobados</option>
                  <option value="RECHAZADO">Rechazados</option>
                </select>
              </div>

              {/* Filtro por tipo de evento */}
              <div>
                <div className="text-sm font-medium text-gray-700 mb-2">
                  Tipo de Evento
                </div>
                <select
                  name="event"
                  value={filters.event}
                  onChange={(e) => setFilters(prev => ({ ...prev, event: e.target.value }))}
                  className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  {eventTypes.map((event) => (
                    <option key={event} value={event}>
                      {event}
                    </option>
                  ))}
                </select>
              </div>

              {/* Items por página */}
              <div>
                <div className="text-sm font-medium text-gray-700 mb-2">
                  Registros por página
                </div>
                <select
                  value={itemsPerPage}
                  onChange={(e) => setItemsPerPage(Number(e.target.value))}
                  className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  {ITEMS_PER_PAGE_OPTIONS.map(option => (
                    <option key={option} value={option}>
                      {option} registros
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Filtros avanzados */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
              {/* Confianza */}
              <div>
                <div className="text-sm font-medium text-gray-700 mb-2">
                  Confianza Mínima (%)
                </div>
                <input
                  type="number"
                  name="confidenceMin"
                  value={filters.confidenceMin}
                  onChange={(e) => setFilters(prev => ({ ...prev, confidenceMin: e.target.value }))}
                  min="0"
                  max="100"
                  step="0.1"
                  placeholder="0"
                  className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              <div>
                <div className="text-sm font-medium text-gray-700 mb-2">
                  Confianza Máxima (%)
                </div>
                <input
                  type="number"
                  name="confidenceMax"
                  value={filters.confidenceMax}
                  onChange={(e) => setFilters(prev => ({ ...prev, confidenceMax: e.target.value }))}
                  min="0"
                  max="100"
                  step="0.1"
                  placeholder="100"
                  className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              {/* Fechas */}
              <div>
                <div className="text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  Fecha Desde
                </div>
                <input
                  type="date"
                  name="dateFrom"
                  value={filters.dateFrom}
                  onChange={(e) => setFilters(prev => ({ ...prev, dateFrom: e.target.value }))}
                  className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              <div>
                <div className="text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  Fecha Hasta
                </div>
                <input
                  type="date"
                  name="dateTo"
                  value={filters.dateTo}
                  onChange={(e) => setFilters(prev => ({ ...prev, dateTo: e.target.value }))}
                  className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            </div>

            {/* Controles de filtros */}
            <div className="flex flex-col sm:flex-row justify-between items-center pt-6 border-t border-gray-200">
              <div className="mb-4 sm:mb-0">
                <button
                  onClick={resetFilters}
                  className="px-5 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-xl font-medium transition-colors flex items-center gap-2"
                >
                  Limpiar Todos los Filtros
                </button>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowFilters(false)}
                  className="px-5 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-xl font-medium transition-colors"
                >
                  Ocultar Filtros
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Tabla de resultados */}
        <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 flex flex-col sm:flex-row justify-between items-center bg-gradient-to-r from-gray-50 to-gray-100">
            <h2 className="text-xl font-semibold text-gray-800 mb-3 sm:mb-0">
              Registros de Acceso
            </h2>
            <div className="flex items-center gap-4">
              <div className="text-sm text-gray-600">
                Página <span className="font-bold">{currentPage}</span> de{" "}
                <span className="font-bold">{totalPages}</span>
              </div>
              {!showFilters && (
                <button
                  onClick={() => setShowFilters(true)}
                  className="px-4 py-2 text-sm bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-lg font-medium transition-colors flex items-center gap-2"
                >
                  <Filter className="w-4 h-4" />
                  Mostrar Filtros
                </button>
              )}
            </div>
          </div>

          {loading ? (
            <LoadingSpinner />
          ) : displayedHistory.length === 0 ? (
            <div className="p-12 text-center">
              <div className="text-4xl text-gray-300 mb-4">🚗</div>
              <h3 className="text-xl font-medium text-gray-700 mb-2">
                No se encontraron registros
              </h3>
              <p className="text-gray-500 max-w-md mx-auto">
                {history.length === 0
                  ? "El historial de accesos está vacío. Los registros aparecerán aquí automáticamente."
                  : "Intenta ajustar los filtros o buscar con términos diferentes."}
              </p>
              {history.length === 0 && (
                <button
                  onClick={fetchHistory}
                  className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors"
                >
                  Reintentar Carga
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th 
                        className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                        onClick={() => handleSort('plate_detected')}
                      >
                        <div className="flex items-center gap-1">
                          Placa
                          {sortConfig.key === 'plate_detected' && (
                            <span>{sortConfig.direction === 'asc' ? '↑' : '↓'}</span>
                          )}
                        </div>
                      </th>
                      <th 
                        className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                        onClick={() => handleSort('confidence')}
                      >
                        <div className="flex items-center gap-1">
                          Confianza
                          {sortConfig.key === 'confidence' && (
                            <span>{sortConfig.direction === 'asc' ? '↑' : '↓'}</span>
                          )}
                        </div>
                      </th>
                      <th 
                        className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                        onClick={() => handleSort('access_result')}
                      >
                        <div className="flex items-center gap-1">
                          Resultado
                          {sortConfig.key === 'access_result' && (
                            <span>{sortConfig.direction === 'asc' ? '↑' : '↓'}</span>
                          )}
                        </div>
                      </th>
                      <th 
                        className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                        onClick={() => handleSort('event_type')}
                      >
                        <div className="flex items-center gap-1">
                          Tipo de Evento
                          {sortConfig.key === 'event_type' && (
                            <span>{sortConfig.direction === 'asc' ? '↑' : '↓'}</span>
                          )}
                        </div>
                      </th>
                      <th 
                        className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                        onClick={() => handleSort('timestamp')}
                      >
                        <div className="flex items-center gap-1">
                          Fecha y Hora
                          {sortConfig.key === 'timestamp' && (
                            <span>{sortConfig.direction === 'asc' ? '↑' : '↓'}</span>
                          )}
                        </div>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {displayedHistory.map((item) => {
                      const formattedDate = formatDateTime(item.timestamp);
                      return (
                        <tr 
                          key={item.id} 
                          className="hover:bg-gray-50 transition-colors"
                        >
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="font-mono font-bold text-gray-900 text-lg tracking-widest">
                              {formatPlate(item.plate_detected)}
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center gap-3">
                              <div className="w-24 bg-gray-200 rounded-full h-2">
                                <div
                                  className="bg-gradient-to-r from-blue-500 to-blue-600 h-2 rounded-full transition-all duration-300"
                                  style={{
                                    width: `${Math.min(100, item.confidence || 0)}%`,
                                  }}
                                ></div>
                              </div>
                              <span className="font-semibold text-gray-700">
                                {typeof item.confidence === "number"
                                  ? `${item.confidence.toFixed(1)}%`
                                  : "—"}
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <ResultBadge result={item.access_result} />
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className="text-gray-700 font-medium">
                              {item.event_type}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <div className="text-sm text-gray-900 font-medium">
                              {formattedDate.date}
                            </div>
                            <div className="text-xs text-gray-500">
                              {formattedDate.time}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Paginación mejorada */}
              <div className="px-6 py-4 border-t border-gray-200 bg-gradient-to-r from-gray-50 to-gray-100">
                <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
                  <div className="text-sm text-gray-600">
                    Mostrando <span className="font-bold">{displayedHistory.length}</span> de{" "}
                    <span className="font-bold">{filteredHistory.length}</span> registros
                  </div>
                  
                  <div className="flex items-center gap-2">
                    {/* Primera página */}
                    <button
                      onClick={() => goToPage(1)}
                      disabled={currentPage === 1}
                      className="p-2 rounded-lg disabled:opacity-30 disabled:cursor-not-allowed hover:bg-gray-200 transition-colors"
                    >
                      <ChevronsLeft className="w-5 h-5 text-gray-600" />
                    </button>
                    
                    {/* Página anterior */}
                    <button
                      onClick={() => goToPage(currentPage - 1)}
                      disabled={currentPage === 1}
                      className="p-2 rounded-lg disabled:opacity-30 disabled:cursor-not-allowed hover:bg-gray-200 transition-colors"
                    >
                      <ChevronLeft className="w-5 h-5 text-gray-600" />
                    </button>
                    
                    {/* Números de página */}
                    <div className="flex items-center gap-1">
                      {renderPaginationButtons()}
                    </div>
                    
                    {/* Página siguiente */}
                    <button
                      onClick={() => goToPage(currentPage + 1)}
                      disabled={currentPage === totalPages}
                      className="p-2 rounded-lg disabled:opacity-30 disabled:cursor-not-allowed hover:bg-gray-200 transition-colors"
                    >
                      <ChevronRight className="w-5 h-5 text-gray-600" />
                    </button>
                    
                    {/* Última página */}
                    <button
                      onClick={() => goToPage(totalPages)}
                      disabled={currentPage === totalPages}
                      className="p-2 rounded-lg disabled:opacity-30 disabled:cursor-not-allowed hover:bg-gray-200 transition-colors"
                    >
                      <ChevronsRight className="w-5 h-5 text-gray-600" />
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Pie de página */}
        <div className="mt-8 text-center text-gray-500 text-sm">
          <p className="flex items-center justify-center gap-2">
            <span className="w-2 h-2 bg-green-500 rounded-full"></span>
            Sistema de Control de Accesos • 
            <span className="font-medium mx-1">{itemsPerPage}</span> registros por página
          </p>
          <p className="mt-1 text-xs">
            Última actualización: {new Date().toLocaleTimeString('es-ES')}
          </p>
        </div>
      </div>
    </div>
  );
}
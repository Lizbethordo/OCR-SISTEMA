import { useEffect, useState, useMemo } from "react";
import { api } from "../../api/api";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend
} from "recharts";
import {
  Camera,
  Car,
  AlertCircle,
  CheckCircle,
  XCircle,
  Clock,
  TrendingUp,
  Activity,
  Shield,
  BarChart as BarChartIcon,
  LineChart as LineChartIcon,
  PieChart as PieChartIcon,
  Eye,
  Download,
  Calendar,
  Filter,
  MoreVertical
} from "lucide-react";

export default function AdminDashboard() {
  const [logs, setLogs] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState("today");
  const [systemMetrics, setSystemMetrics] = useState({
    uptime: "99.8%",
    responseTime: "142ms",
    errorRate: "0.2%",
    activeUsers: 3
  });

  const todayStr = new Date().toISOString().slice(0, 10);
  const yesterdayStr = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

  // ===============================
  // FUNCIONES HELPER
  // ===============================
  const getRandomColor = () => {
    const colors = ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#ef4444'];
    return colors[Math.floor(Math.random() * colors.length)];
  };

  const formatNumber = (num) => {
    return new Intl.NumberFormat('es-ES').format(num);
  };

  const getTimeRangeLabel = () => {
    switch(timeRange) {
      case 'today': return 'Hoy';
      case 'yesterday': return 'Ayer';
      case 'week': return 'Última semana';
      default: return 'Todo';
    }
  };

  // ===============================
  // CARGA DE DATOS CON INTERVALO DE 8 SEGUNDOS
  // ===============================
  const loadData = async () => {
    try {
      const [accessRes, vehiclesRes] = await Promise.all([
        api.get("/access"),
        api.get("/vehicles")
      ]);

      setLogs(accessRes.data || []);
      setVehicles(vehiclesRes.data || []);
    } catch (error) {
      console.error("Error cargando dashboard admin:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();

    const interval = setInterval(() => {
      loadData();
    }, 8000);

    return () => clearInterval(interval);
  }, []);

  // ===============================
  // KPIs CALCULADOS
  // ===============================
  const stats = useMemo(() => {
    const filteredLogs = logs.filter((l) => {
      if (timeRange === "today") {
        return l.timestamp?.startsWith(todayStr);
      } else if (timeRange === "yesterday") {
        return l.timestamp?.startsWith(yesterdayStr);
      } else if (timeRange === "week") {
        const logDate = new Date(l.timestamp);
        const weekAgo = new Date(Date.now() - 7 * 86400000);
        return logDate >= weekAgo;
      }
      return true;
    });

    const totalVehicles = vehicles.length;
    const authorizedVehicles = vehicles.filter((v) => v.is_authorized).length;
    const unauthorizedVehicles = totalVehicles - authorizedVehicles;

    return {
      totalAccess: filteredLogs.length,
      approved: filteredLogs.filter(
        (l) => l.access_result?.includes("APROBADO")
      ).length,
      rejected: filteredLogs.filter(
        (l) => l.access_result?.includes("RECHAZADO")
      ).length,
      noRegistrado: filteredLogs.filter(
        (l) => l.access_result === "NO_REGISTRADO"
      ).length,
      manualDecisions: filteredLogs.filter(
        (l) => l.type === "MANUAL"
      ).length,
      totalVehicles,
      authorizedVehicles,
      unauthorizedVehicles,
      approvalRate: filteredLogs.length > 0 
        ? Math.round((filteredLogs.filter(l => l.access_result?.includes("APROBADO")).length / filteredLogs.length) * 100)
        : 0
    };
  }, [logs, vehicles, timeRange]);

  // ===============================
  // DATOS PARA GRÁFICAS
  // ===============================
  const barData = [
    { name: "Aprobados", value: stats.approved, color: "#10b981" },
    { name: "Rechazados", value: stats.rejected, color: "#ef4444" },
    { name: "No Registrados", value: stats.noRegistrado, color: "#f59e0b" },
    { name: "Manuales", value: stats.manualDecisions, color: "#3b82f6" }
  ];

  const hourlyData = useMemo(() => {
    const hours = Array.from({ length: 24 }, (_, i) => ({
      hour: `${i}:00`,
      aprobados: 0,
      rechazados: 0,
      total: 0
    }));

    logs.forEach((l) => {
      const logDate = new Date(l.timestamp);
      const h = logDate.getHours();
      
      if (l.access_result?.includes("APROBADO")) {
        hours[h].aprobados++;
      } else if (l.access_result?.includes("RECHAZADO")) {
        hours[h].rechazados++;
      }
      hours[h].total++;
    });

    return hours;
  }, [logs]);

  const vehicleTypeData = useMemo(() => {
    const types = {};
    vehicles.forEach(v => {
      const type = v.vehicle_type || 'No especificado';
      types[type] = (types[type] || 0) + 1;
    });
    
    return Object.entries(types).map(([name, value]) => ({
      name,
      value,
      color: getRandomColor()
    }));
  }, [vehicles]);

  const pieData = [
    { name: 'Autorizados', value: stats.authorizedVehicles, color: '#10b981' },
    { name: 'No Autorizados', value: stats.unauthorizedVehicles, color: '#ef4444' }
  ];

  // ===============================
  // COMPONENTES DE CARGA
  // ===============================
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Cargando datos del sistema...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4">
      {/* ================= HEADER ================= */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
            <Shield className="w-8 h-8 text-green-600" />
            Panel de Control Administrativo
          </h1>
          <p className="text-gray-600 mt-2">
            Monitoreo completo del sistema ANPR en tiempo real
          </p>
        </div>
        
        <div className="flex flex-wrap gap-3">
          <div className="relative">
            <select
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value)}
              className="appearance-none bg-white border border-gray-300 rounded-lg px-4 py-2 pr-10 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
            >
              <option value="today">Hoy</option>
              <option value="yesterday">Ayer</option>
              <option value="week">Última semana</option>
              <option value="all">Todo el tiempo</option>
            </select>
            <Calendar className="absolute right-3 top-2.5 h-5 w-5 text-gray-400" />
          </div>
          
          <div className="flex items-center gap-2 text-sm text-green-600 bg-green-50 px-3 py-2 rounded-lg">
            <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
            <span>Actualizando cada 8 segundos</span>
          </div>
        </div>
      </div>

      {/* ================= SYSTEM METRICS ================= */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-gradient-to-br from-blue-50 to-white rounded-xl p-6 border border-blue-200 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Tiempo activo</p>
              <p className="text-2xl font-bold text-blue-700">{systemMetrics.uptime}</p>
            </div>
            <div className="p-3 bg-blue-100 rounded-full">
              <Activity className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </div>
        
        <div className="bg-gradient-to-br from-purple-50 to-white rounded-xl p-6 border border-purple-200 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Tiempo de respuesta</p>
              <p className="text-2xl font-bold text-purple-700">{systemMetrics.responseTime}</p>
            </div>
            <div className="p-3 bg-purple-100 rounded-full">
              <Clock className="w-6 h-6 text-purple-600" />
            </div>
          </div>
        </div>
        
        <div className="bg-gradient-to-br from-green-50 to-white rounded-xl p-6 border border-green-200 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Tasa de aprobación</p>
              <p className="text-2xl font-bold text-green-700">{stats.approvalRate}%</p>
            </div>
            <div className="p-3 bg-green-100 rounded-full">
              <TrendingUp className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </div>
        
        <div className="bg-gradient-to-br from-orange-50 to-white rounded-xl p-6 border border-orange-200 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Vehículos activos</p>
              <p className="text-2xl font-bold text-orange-700">{formatNumber(stats.totalVehicles)}</p>
            </div>
            <div className="p-3 bg-orange-100 rounded-full">
              <Car className="w-6 h-6 text-orange-600" />
            </div>
          </div>
        </div>
      </div>

      {/* ================= CÁMARA Y KPIs ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* CÁMARA */}
        <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <Camera className="w-6 h-6 text-green-700" />
              <h2 className="text-xl font-bold text-gray-800">Cámara ANPR - Vista Administrador</h2>
            </div>
            <span className="text-sm font-medium px-3 py-1 rounded-full bg-green-100 text-green-800">
              EN VIVO
            </span>
          </div>

          <div className="aspect-video border-2 border-gray-300 rounded-xl overflow-hidden shadow-inner bg-black">
            <iframe
              src="http://localhost:8889/camara1"
              title="Cámara ANPR Admin"
              className="w-full h-full"
              frameBorder="0"
              allow="camera"
            />
          </div>
          
          <div className="mt-4 flex items-center justify-between text-sm text-gray-500">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
              <span>Transmisión activa</span>
            </div>
            <button className="text-blue-600 hover:text-blue-800 flex items-center gap-1">
              <Eye className="w-4 h-4" />
              Ver en pantalla completa
            </button>
          </div>
        </div>

        {/* KPIs */}
        <div className="space-y-6">
          <div className="bg-gradient-to-br from-gray-800 to-gray-900 text-white rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-lg">Resumen {getTimeRangeLabel()}</h3>
              <Filter className="w-5 h-5 text-gray-400" />
            </div>
            
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 rounded-full bg-blue-500"></div>
                  <span className="text-gray-300">Total Accesos</span>
                </div>
                <span className="text-2xl font-bold">{formatNumber(stats.totalAccess)}</span>
              </div>
              
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 rounded-full bg-green-500"></div>
                  <span className="text-gray-300">Aprobados</span>
                </div>
                <span className="text-2xl font-bold text-green-400">{formatNumber(stats.approved)}</span>
              </div>
              
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 rounded-full bg-red-500"></div>
                  <span className="text-gray-300">Rechazados</span>
                </div>
                <span className="text-2xl font-bold text-red-400">{formatNumber(stats.rejected)}</span>
              </div>
              
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
                  <span className="text-gray-300">Manuales</span>
                </div>
                <span className="text-2xl font-bold text-yellow-400">{formatNumber(stats.manualDecisions)}</span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow p-6 border border-gray-200">
            <h3 className="font-bold text-gray-800 mb-4">Vehículos Registrados</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-gray-600">Total registrados</span>
                <span className="font-bold">{formatNumber(stats.totalVehicles)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-600">Autorizados</span>
                <span className="font-bold text-green-600">{formatNumber(stats.authorizedVehicles)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-600">No autorizados</span>
                <span className="font-bold text-red-600">{formatNumber(stats.unauthorizedVehicles)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ================= GRÁFICAS ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* GRÁFICA DE BARRAS */}
        <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <BarChartIcon className="w-6 h-6 text-blue-700" />
              <h2 className="text-xl font-bold text-gray-800">Distribución de Accesos</h2>
            </div>
            <button className="text-gray-500 hover:text-gray-700">
              <MoreVertical className="w-5 h-5" />
            </button>
          </div>

          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis 
                  dataKey="name" 
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis 
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip 
                  contentStyle={{ 
                    borderRadius: '8px',
                    border: '1px solid #e5e7eb',
                    boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                  }}
                />
                <Bar 
                  dataKey="value" 
                  radius={[8, 8, 0, 0]}
                >
                  {barData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* GRÁFICA DE LÍNEA */}
        <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <LineChartIcon className="w-6 h-6 text-purple-700" />
              <h2 className="text-xl font-bold text-gray-800">Accesos por Hora</h2>
            </div>
            <div className="flex items-center gap-4 text-sm">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-green-500"></div>
                <span className="text-gray-600">Aprobados</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-red-500"></div>
                <span className="text-gray-600">Rechazados</span>
              </div>
            </div>
          </div>

          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={hourlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis 
                  dataKey="hour" 
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis 
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip 
                  contentStyle={{ 
                    borderRadius: '8px',
                    border: '1px solid #e5e7eb',
                    boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="aprobados"
                  stroke="#10b981"
                  strokeWidth={3}
                  dot={{ r: 4 }}
                  activeDot={{ r: 6 }}
                />
                <Line
                  type="monotone"
                  dataKey="rechazados"
                  stroke="#ef4444"
                  strokeWidth={3}
                  dot={{ r: 4 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* ================= GRÁFICAS ADICIONALES ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* GRÁFICA DE TIPOS DE VEHÍCULOS */}
        <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <PieChartIcon className="w-6 h-6 text-orange-700" />
              <h2 className="text-xl font-bold text-gray-800">Tipos de Vehículos</h2>
            </div>
            <button className="text-gray-500 hover:text-gray-700">
              <Download className="w-5 h-5" />
            </button>
          </div>

          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={vehicleTypeData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {vehicleTypeData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                  formatter={(value) => [formatNumber(value), 'Vehículos']}
                  contentStyle={{ 
                    borderRadius: '8px',
                    border: '1px solid #e5e7eb',
                    boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                  }}
                />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* GRÁFICA DE AUTORIZACIONES */}
        <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <Shield className="w-6 h-6 text-green-700" />
              <h2 className="text-xl font-bold text-gray-800">Estado de Autorizaciones</h2>
            </div>
            <span className="text-sm font-medium px-3 py-1 rounded-full bg-gray-100 text-gray-800">
              {stats.totalVehicles} Total
            </span>
          </div>

          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                  formatter={(value) => [formatNumber(value), 'Vehículos']}
                  contentStyle={{ 
                    borderRadius: '8px',
                    border: '1px solid #e5e7eb',
                    boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                  }}
                />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* ================= ÚLTIMOS ACCESOS ================= */}
      <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <Activity className="w-6 h-6 text-blue-700" />
            <h2 className="text-xl font-bold text-gray-800">Últimos Accesos Registrados</h2>
          </div>
        </div>

        <div className="overflow-x-auto rounded-lg border border-gray-200">
          <table className="w-full">
            <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
              <tr>
                <th className="p-4 border-b text-left font-semibold text-gray-700">Placa</th>
                <th className="p-4 border-b text-left font-semibold text-gray-700">Hora</th>
                <th className="p-4 border-b text-left font-semibold text-gray-700">Estado</th>
                <th className="p-4 border-b text-left font-semibold text-gray-700">Tipo</th>
                <th className="p-4 border-b text-left font-semibold text-gray-700">Confianza</th>
              </tr>
            </thead>
            <tbody>
              {logs.slice(0, 5).map((log, index) => (
                <tr key={index} className="hover:bg-gray-50 border-b last:border-b-0">
                  <td className="p-4 font-mono font-medium">{log.plate}</td>
                  <td className="p-4">
                    {new Date(log.timestamp).toLocaleTimeString()}
                  </td>
                  <td className="p-4">
                    <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full ${
                      log.access_result?.includes("APROBADO") 
                        ? "bg-green-100 text-green-800" 
                        : log.access_result?.includes("RECHAZADO")
                        ? "bg-red-100 text-red-800"
                        : "bg-yellow-100 text-yellow-800"
                    }`}>
                      {log.access_result?.includes("APROBADO") 
                        ? <CheckCircle className="w-4 h-4" />
                        : log.access_result?.includes("RECHAZADO")
                        ? <XCircle className="w-4 h-4" />
                        : <AlertCircle className="w-4 h-4" />
                      }
                      <span className="text-sm font-medium">{log.access_result}</span>
                    </div>
                  </td>
                  <td className="p-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                      log.type === "MANUAL" 
                        ? "bg-blue-100 text-blue-800" 
                        : "bg-gray-100 text-gray-800"
                    }`}>
                      {log.type === "MANUAL" ? "Manual" : "Automático"}
                    </span>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <div className="w-20 bg-gray-200 rounded-full h-2">
                        <div 
                          className={`h-2 rounded-full ${
                            (log.confidence || 0) > 70 ? 'bg-green-500' : 
                            (log.confidence || 0) > 50 ? 'bg-yellow-500' : 'bg-red-500'
                          }`}
                          style={{ width: `${Math.min(100, log.confidence || 0)}%` }}
                        ></div>
                      </div>
                      <span className="text-sm font-medium">{log.confidence || 0}%</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ================= ESTILOS ADICIONALES ================= */}
      <style jsx>{`
        @keyframes fade-in {
          from { opacity: 0; transform: translateY(-10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in {
          animation: fade-in 0.3s ease-out;
        }
      `}</style>
    </div>
  );
}
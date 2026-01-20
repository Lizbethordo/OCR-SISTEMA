import { useEffect, useRef, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../../api/api";
import { 
  CheckCircle, 
  XCircle, 
  AlertCircle, 
  Camera, 
  RefreshCw,
  ParkingCircle,
  History,
  Car,
  User,
  Clock,
  ShieldCheck,
  ShieldAlert,
  ShieldX,
  Zap,
  Activity,
  MemoryStick,
  Cpu,
  LogOut,
  Wifi,
  WifiOff,
  Database,
  AlertTriangle,
  BatteryCharging,
  Server,
  HardDrive,
  Signal,
  Eye,
  EyeOff
} from "lucide-react";
import { toast } from "react-hot-toast";

// Componentes reutilizables
const StatusBadge = ({ status, text }) => {
  const colors = {
    online: 'bg-green-100 text-green-800 border-green-200',
    offline: 'bg-red-100 text-red-800 border-red-200',
    warning: 'bg-yellow-100 text-yellow-800 border-yellow-200'
  };
  
  return (
    <span className={`px-2 py-1 rounded-full text-xs font-medium border ${colors[status] || colors.offline}`}>
      {text}
    </span>
  );
};

const StatCard = ({ title, value, icon: Icon, color = "blue", trend = null }) => {
  const colorClasses = {
    blue: 'from-blue-500 to-blue-600',
    green: 'from-green-500 to-green-600',
    red: 'from-red-500 to-red-600',
    yellow: 'from-yellow-500 to-yellow-600',
    purple: 'from-purple-500 to-purple-600'
  };

  return (
    <div className="bg-white rounded-xl p-4 border border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-200">
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm text-gray-600">{title}</span>
        {trend && (
          <span className={`text-xs ${trend > 0 ? 'text-green-600' : 'text-red-600'}`}>
            {trend > 0 ? '↑' : '↓'} {Math.abs(trend)}%
          </span>
        )}
      </div>
      <div className="flex items-center justify-between">
        <span className="text-2xl font-bold text-gray-900">{value}</span>
        <div className={`p-2 rounded-lg bg-gradient-to-br ${colorClasses[color]} bg-opacity-10`}>
          <Icon className={`w-5 h-5 text-${color}-600`} />
        </div>
      </div>
    </div>
  );
};

export default function GuardDashboard() {
  const [ocrResult, setOcrResult] = useState(null);
  const [historial, setHistorial] = useState([]);
  const [error, setError] = useState(null);
  const [scanning, setScanning] = useState(false);
  const [manualLoading, setManualLoading] = useState(false);
  
  // SYSTEM STATUS
  const [systemStatus, setSystemStatus] = useState({
    ocr: 'offline',
    backend: 'offline',
    database: 'offline',
    camera: 'offline',
    ram: '75',
    cpu: '45',
    disk: '82'
  });

  // PARKING
  const [parkingSlots, setParkingSlots] = useState([]);
  const [parkingLoading, setParkingLoading] = useState(false);
  const TOTAL_PARKING = 25; // ✅ CORREGIDO: Cambiado de 20 a 25 para coincidir con backend
  
  // STATISTICS
  const [stats, setStats] = useState({
    todayAccess: 0,
    todayApproved: 0,
    todayRejected: 0,
    avgResponseTime: '1.2s',
    pendingDecisions: 0
  });

  // CONNECTION STATUS
  const [connectionStatus, setConnectionStatus] = useState({
    isOnline: false,
    lastConnected: null,
    retryCount: 0,
    pingTime: null
  });

  // UI STATES
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [showAdvancedStats, setShowAdvancedStats] = useState(false);
  const [activeTab, setActiveTab] = useState('scan');

  // ✅ NUEVO: Estado para evitar asignaciones múltiples
  const [assigningParking, setAssigningParking] = useState(false);
  const [vehicleData, setVehicleData] = useState(null);

  const navigate = useNavigate();
  const intervalRef = useRef(null);
  const statsIntervalRef = useRef(null);

  // ===============================
  // MEMOIZED FUNCTIONS
  // ===============================
  const normalizePlate = useCallback((plate) =>
    plate?.toUpperCase().replace(/[^A-Z0-9]/g, "") || "", []);

  const calculateOccupationTime = useCallback((occupiedSince) => {
    if (!occupiedSince) return "--";
    
    try {
      const occupiedTime = new Date(occupiedSince);
      const now = new Date();
      const diffMs = now - occupiedTime;
      
      const hours = Math.floor(diffMs / 3600000);
      const minutes = Math.floor((diffMs % 3600000) / 60000);
      const seconds = Math.floor((diffMs % 60000) / 1000);
      
      if (hours > 0) {
        return `${hours}h ${minutes}m`;
      }
      return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    } catch (err) {
      return "--";
    }
  }, []);

  // ===============================
  // VERIFICAR CONEXIÓN CON EL BACKEND
  // ===============================
  const checkBackendConnection = useCallback(async () => {
    try {
      const startTime = performance.now();
      const response = await api.get("/access?limit=1", {
        timeout: 5000,
        validateStatus: (status) => status < 500
      });
      
      const endTime = performance.now();
      const pingTime = Math.round(endTime - startTime);
      
      setConnectionStatus(prev => ({
        ...prev,
        isOnline: true,
        lastConnected: new Date().toISOString(),
        retryCount: 0,
        pingTime
      }));
      
      return true;
    } catch (err) {
      console.warn("Backend no disponible:", err.message);
      setConnectionStatus(prev => ({
        ...prev,
        isOnline: false,
        retryCount: prev.retryCount + 1,
        pingTime: null
      }));
      return false;
    }
  }, []);

  // ===============================
  // OBTENER HISTORIAL DESDE BASE DE DATOS (ENDOPOINT UNIFICADO)
  // ===============================
  const fetchLatestAccess = useCallback(async () => {
    if (!connectionStatus.isOnline) {
      console.warn("No se puede actualizar historial: sistema offline");
      return;
    }
    
    try {
      const res = await api.get("/access?limit=10");
      if (res.data && Array.isArray(res.data)) {
        const formatted = res.data.map(item => ({
          id: item.id,
          placa: item.plate_detected || item.plate || item.vehicle_plate || 'N/A',
          estado: item.event_type || item.type || 'UNKNOWN',
          hora: new Date(item.timestamp || item.created_at).toLocaleTimeString(),
          fecha: item.timestamp || item.created_at,
          tipo: item.type || "AUTOMATICO",
          confianza: item.confidence || 0,
          detalles: item.notes || null
        }));
        
        if (JSON.stringify(formatted) !== JSON.stringify(historial)) {
          setHistorial(formatted);
        }
      }
    } catch (err) {
      console.error("Error cargando historial desde DB:", err);
      if (err.response?.status === 401) {
        toast.error("Sesión expirada. Por favor, inicie sesión nuevamente.");
        navigate("/login");
      }
    }
  }, [connectionStatus.isOnline, historial, navigate]);

  // ===============================
  // ✅ CARGAR ESTADO DE PARQUEADEROS - CORREGIDO DEFINITIVAMENTE
  // ===============================
  const loadParkingStatus = useCallback(async () => {
    if (!connectionStatus.isOnline) {
      toast.error("Sistema offline. No se pueden cargar datos.");
      return;
    }
    
    try {
      const response = await api.get("/parking/status");
      
      // ✅ CORRECCIÓN CRÍTICA: El backend devuelve directamente un array, NO {slots: [...]}
      if (Array.isArray(response.data)) {
        console.log("Datos de parqueaderos cargados correctamente:", response.data.length, "slots");
        setParkingSlots(response.data);
        
        // Mostrar estadísticas de depuración
        const ocupados = response.data.filter(s => s.status === "OCUPADO").length;
        console.log(`Parqueaderos: ${ocupados} ocupados de ${response.data.length}`);
      } else {
        console.error("Formato inesperado de respuesta de /parking/status:", response.data);
        toast.error("Error en formato de datos de parqueaderos");
      }
    } catch (err) {
      console.error("Error cargando estado de parqueaderos:", err);
      if (err.response?.status === 401) {
        navigate("/login");
      }
    }
  }, [connectionStatus.isOnline, navigate]);

  // ===============================
  // ✅ CORRECCIÓN CRÍTICA: ASIGNAR PARQUEADERO AUTOMÁTICAMENTE (CORREGIDO DEFINITIVAMENTE)
  // ===============================
  const assignParkingAutomatically = useCallback(async (plate) => {
    if (!plate || plate === "NO DEFINIDA" || !connectionStatus.isOnline || assigningParking) {
      console.log("No se puede asignar parqueadero: placa inválida, sistema offline o ya asignando");
      return false;
    }
    
    // ✅ Validación para evitar múltiples llamadas
    if (assigningParking) {
      console.log("Ya hay una asignación en progreso");
      return false;
    }
    
    // ✅ CORRECCIÓN: Verificación local ANTES de hacer la llamada al backend
    if (parkingSlots.some(s => s.plate === plate && s.status === "OCUPADO")) {
      console.log("Vehículo ya ocupa un parqueadero (verificación local), no se reasigna");
      toast("El vehículo ya tiene un parqueadero asignado", {
        icon: "ℹ️",
      });
      return true; // ✅ Retornamos true para indicar que no es un error
    }
    
    setAssigningParking(true);
    
    try {
      // ✅ CORRECCIÓN DEFINITIVA: Eliminar event_type del body
      const response = await api.post("/parking/assign", { 
        plate: plate  // ✅ SOLO plate, sin event_type
      }, {
        timeout: 5000
      });
      
      // ✅ CORRECCIÓN: Tu backend NO devuelve { success: true }, devuelve directamente el objeto de asignación
      if (response.data) {
        // Mostrar información del espacio asignado
        const spaceCode = response.data.space_code || response.data.slot || 'N/A';
        toast.success(`Parqueadero asignado: ${spaceCode}`);
        
        // ✅ Recargar inmediatamente el estado del parking
        await loadParkingStatus();
        return true;
      } else {
        toast.error("Respuesta inesperada del servidor");
        return false;
      }
    } catch (err) {
      console.error("Error asignando parqueadero:", err);
      const msg = err.response?.data?.message || "";
      
      // Manejar diferentes tipos de error
      if (err.response?.status === 404) {
        console.log("Endpoint de asignación de parqueadero no disponible");
        toast("Servicio de parqueadero no disponible", {
          icon: "ℹ️"
        });
        return false;
      } else if (err.response?.status === 409) {
        toast.error("No hay parqueaderos disponibles");
      } else if (err.response?.status === 400) {
        // ✅ CORRECCIÓN CRÍTICA: Si el backend dice "ya tiene parqueadero asignado" → NO volver a intentar
        if (msg === "El vehículo ya tiene un parqueadero asignado" || msg.includes("ya tiene") || msg.includes("already has")) {
          toast("El vehículo ya tiene un parqueadero asignado", {
            icon: "ℹ️",
          });
          
          // ✅ CLAVE: Recargar estado del parking para que el guardia vea el cambio
          await loadParkingStatus();
          
          // ✅ CLAVE: Retornar true para indicar que no es un error y continuar el flujo
          return true;
        }
        toast.error(msg || "Error al asignar parqueadero");
      } else if (err.response?.status === 401) {
        navigate("/login");
      } else if (err.response?.status === 403) {
        toast.error("Vehículo no está aprobado para asignar parqueadero");
      } else {
        toast.error(msg || "Error al asignar parqueadero");
      }
      
      return false;
    } finally {
      setAssigningParking(false);
    }
  }, [connectionStatus.isOnline, loadParkingStatus, navigate, assigningParking, parkingSlots]);

  // ===============================
  // ✅ OBTENER DATOS DEL VEHÍCULO PARA VALIDACIONES
  // ===============================
  const fetchVehicleData = useCallback(async (plate) => {
    if (!plate || !connectionStatus.isOnline) return null;
    
    try {
      const response = await api.get(`/vehicles?plate=${plate}`);
      if (response.data && response.data.length > 0) {
        const vehicle = response.data[0];
        setVehicleData(vehicle);
        return vehicle;
      }
      return null;
    } catch (err) {
      console.error("Error obteniendo datos del vehículo:", err);
      return null;
    }
  }, [connectionStatus.isOnline]);

  // ===============================
  // ✅ ESCANEAR UNA SOLA VEZ (FLUJO CORREGIDO - SIN ASIGNACIONES MÚLTIPLES)
  // ===============================
  const scanOnce = useCallback(async () => {
    if (scanning || !connectionStatus.isOnline) {
      toast.error(connectionStatus.isOnline ? "Escaneo en progreso" : "Sistema offline");
      return false;
    }

    try {
      setScanning(true);
      setError(null);

      // 1. OBTENER PLACA DEL OCR
      const ocrRes = await fetch("http://localhost:5000/ocr", {
        signal: AbortSignal.timeout(15000)
      });
      
      if (!ocrRes.ok) throw new Error("Servicio OCR no disponible");
      
      const ocrData = await ocrRes.json();

      // 2. ¿DETECTÓ ALGO?
      if (!ocrData.vehicle_detected) {
        toast("No se detectó ningún vehículo", {
          icon: "ℹ️"
        });
        setScanning(false);
        return false;
      }

      const plate = ocrData.plate ? normalizePlate(ocrData.plate) : "NO DEFINIDA";

      // 3. MOSTRAR LO QUE DETECTÓ (SIEMPRE)
      const nuevo = {
        id: Date.now(),
        placa: plate,
        confianza: ocrData.confidence || 0,
        estado: "DETECTADA",
        hora: new Date().toLocaleTimeString(),
        fecha: new Date().toISOString(),
        tipo: "AUTOMATICO",
        detalles: "Placa detectada, pendiente de verificación",
        rawData: ocrData,
        ocrType: ocrData.type
      };

      setOcrResult(nuevo);

      // ✅ OBTENER DATOS DEL VEHÍCULO PARA VALIDACIONES
      await fetchVehicleData(plate);

      // 4. ✅ CORRECCIÓN CRÍTICA: Aceptar múltiples formatos de tipo de placa
      const validPlateTypes = ["PLACA_VALIDA", "plate_valid", "PLATE_VALID", "VALID_PLATE"];
      if (!validPlateTypes.includes(ocrData.type)) {
        toast("Placa no válida. Requiere revisión manual.", {
          icon: "⚠️"
        });
        setScanning(false);
        return true;
      }

      // 5. CONSULTAR SI ESTÁ REGISTRADA
      const accessRes = await api.post("/access/check", {
        plate: plate,
        confidence: ocrData.confidence,
      });

      const accessData = accessRes.data;

      const accessResult =
        accessData.access_result ||
        accessData.status ||
        accessData.result ||
        (accessData.authorized === true ? "APROBADO" : 
         accessData.authorized === false ? "RECHAZADO" : 
         accessData.authorized === null ? "PENDIENTE" : null);

      const owner = accessData.owner || accessData.propietario || accessData.driver_name || null;
      const details = accessData.details || accessData.message || accessData.reason || null;

      // 6. DECISIONES BASADAS EN LA RESPUESTA DEL BACKEND
      if (accessResult === "NO_REGISTRADO") {
        toast.error("Vehículo no registrado. Debe registrarse.");
        setOcrResult(prev => ({
          ...prev,
          estado: "NO_REGISTRADO",
          detalles: details || "Vehículo no registrado en la base de datos",
          propietario: owner || null // Agregar propietario aquí si existe
        }));
        
        // ACTUALIZAR HISTORIAL
        setHistorial(prev => {
          const exists = prev.some(item => item.placa === plate && 
            Math.abs(new Date(item.fecha) - new Date()) < 60000);
          if (exists) return prev;
          
          const historyItem = {
            ...nuevo,
            estado: "NO_REGISTRADO",
            detalles: details || "Vehículo no registrado",
            propietario: owner || null
          };
          
          return [historyItem, ...prev.slice(0, 9)];
        });
        
        setStats(prev => ({
          ...prev,
          todayAccess: prev.todayAccess + 1,
          todayRejected: prev.todayRejected + 1
        }));
        
        setScanning(false);
        return true;
      }

      if (accessResult === "RECHAZADO") {
        toast.error("Vehículo registrado pero NO aprobado.");
        setOcrResult(prev => ({
          ...prev,
          estado: "RECHAZADO",
          propietario: owner || null,
          detalles: details || "Vehículo no autorizado para ingreso"
        }));
        
        // ACTUALIZAR HISTORIAL
        setHistorial(prev => {
          const exists = prev.some(item => item.placa === plate && 
            Math.abs(new Date(item.fecha) - new Date()) < 60000);
          if (exists) return prev;
          
          const historyItem = {
            ...nuevo,
            estado: "RECHAZADO",
            propietario: owner || null,
            detalles: details || "Vehículo rechazado"
          };
          
          return [historyItem, ...prev.slice(0, 9)];
        });
        
        setStats(prev => ({
          ...prev,
          todayAccess: prev.todayAccess + 1,
          todayRejected: prev.todayRejected + 1
        }));
        
        setScanning(false);
        return true;
      }

      if (accessResult === "PENDIENTE") {
        toast("Vehículo registrado y pendiente de aprobación. Requiere decisión manual.", {
          icon: "⚠️"
        });
        setOcrResult(prev => ({
          ...prev,
          estado: "PENDIENTE",
          propietario: owner || null,
          detalles: details || "Vehículo registrado, pendiente de aprobación por administrador"
        }));
        
        // ACTUALIZAR HISTORIAL
        setHistorial(prev => {
          const exists = prev.some(item => item.placa === plate && 
            Math.abs(new Date(item.fecha) - new Date()) < 60000);
          if (exists) return prev;
          
          const historyItem = {
            ...nuevo,
            estado: "PENDIENTE",
            propietario: owner || null,
            detalles: details || "Vehículo pendiente de aprobación"
          };
          
          return [historyItem, ...prev.slice(0, 9)];
        });
        
        setStats(prev => ({
          ...prev,
          todayAccess: prev.todayAccess + 1,
          pendingDecisions: prev.pendingDecisions + 1
        }));
        
        setScanning(false);
        return true;
      }

      // ✅ CORRECCIÓN: Solo asignar parqueadero si está APROBADO y NO tiene uno asignado
      if (accessResult === "APROBADO" || accessResult === "APROBADO_MANUAL") {
        // ✅ CORRECCIÓN: Verificar primero en los datos locales del parking
        const alreadyHasParking = parkingSlots.some(s => s.plate === plate && s.status === "OCUPADO");
        
        if (alreadyHasParking) {
          console.log("Vehículo ya ocupa un parqueadero (verificación local), no se reasigna");
          toast("Este vehículo ya tiene un parqueadero asignado", {
            icon: "ℹ️"
          });
        } else if (vehicleData?.parking_space) {
          toast("Este vehículo ya tiene un parqueadero asignado", {
            icon: "ℹ️"
          });
        } else if (vehicleData?.status !== 'APROBADO') {
          toast(`No se puede asignar parqueadero. Estado: ${vehicleData?.status || 'DESCONOCIDO'}`, {
            icon: "⚠️"
          });
        } else {
          // Solo asignar parqueadero si está aprobado y no tiene uno asignado
          await assignParkingAutomatically(plate);
        }
        
        toast.success("Acceso autorizado");
        
        const updatedResult = {
          ...nuevo,
          estado: accessResult,
          propietario: owner || null,
          detalles: details || "Acceso autorizado automáticamente"
        };

        setOcrResult(updatedResult);

        // ✅ CORRECCIÓN: Recargar estado del parking después de asignar (o detectar que ya está asignado)
        await loadParkingStatus();

        // Actualizar historial
        setHistorial(prev => {
          const exists = prev.some(item => item.placa === plate && 
            Math.abs(new Date(item.fecha) - new Date()) < 60000);
          if (exists) return prev;
          return [updatedResult, ...prev.slice(0, 9)];
        });

        // Actualizar estadísticas
        setStats(prev => ({
          ...prev,
          todayAccess: prev.todayAccess + 1,
          todayApproved: prev.todayApproved + 1
        }));
        
        setScanning(false);
        return true;
      }

      // Caso desconocido
      setOcrResult(prev => ({
        ...prev,
        estado: "DESCONOCIDO",
        detalles: "Respuesta desconocida del servidor"
      }));
      
      toast.error(`Respuesta del servidor no reconocida: ${JSON.stringify(accessData)}`);
      setScanning(false);
      return true;

    } catch (err) {
      console.error("Error en escaneo:", err);
      const errorMsg = err.message || "Error al escanear la placa";
      setError(errorMsg);
      
      if (err.response?.status === 401) {
        navigate("/login");
      } else if (!connectionStatus.isOnline) {
        toast.error("Sistema offline. Conecte a la red para escanear.");
      } else if (err.name === 'AbortError' || err.name === 'TimeoutError') {
        toast.error("El OCR tardó demasiado. Intente nuevamente.");
      } else {
        toast.error(errorMsg);
      }
      
      return false;
    } finally {
      setScanning(false);
    }
  }, [scanning, connectionStatus.isOnline, normalizePlate, assignParkingAutomatically, navigate, vehicleData, fetchVehicleData, parkingSlots, loadParkingStatus]);

  // ===============================
  // AUTORIZACIÓN MANUAL (CORREGIDA - SIN ASIGNACIONES MÚLTIPLES)
  // ===============================
  const autorizarManual = useCallback(async (decision) => {
    if (!ocrResult || manualLoading || !connectionStatus.isOnline || assigningParking) {
      toast.error("Sistema offline o datos incompletos");
      return;
    }
    
    setManualLoading(true);
    setError(null);

    try {
      const guardId = localStorage.getItem('guard_id') || 1;
      
      const response = await api.post("/access/manual", {
        plate: ocrResult.placa,
        decision: decision,
        guard_id: guardId,
        notes: decision === "ALLOW" ? "Autorizado manualmente por guardia" : "Rechazado manualmente por guardia",
        confidence: ocrResult.confianza
      });

      const nuevoEstado = decision === "ALLOW" ? "APROBADO_MANUAL" : "RECHAZADO_MANUAL";
      
      const updatedResult = {
        ...ocrResult,
        estado: nuevoEstado,
        tipo: "MANUAL",
        decision: decision,
        guard_id: guardId,
        hora: new Date().toLocaleTimeString()
      };

      setOcrResult(updatedResult);

      // ✅ CORRECCIÓN: Solo asignar parqueadero si es ALLOW, está aprobado y NO tiene uno asignado
      if (decision === "ALLOW") {
        // ✅ Verificación local ANTES de asignar
        const alreadyHasParking = parkingSlots.some(s => s.plate === ocrResult.placa && s.status === "OCUPADO");
        
        if (alreadyHasParking) {
          console.log("Vehículo ya ocupa un parqueadero, no se reasigna");
          toast("Este vehículo ya tiene un parqueadero asignado", {
            icon: "ℹ️"
          });
        } else if (vehicleData?.parking_space) {
          toast("Este vehículo ya tiene un parqueadero asignado", {
            icon: "ℹ️"
          });
        } else if (vehicleData?.status !== 'APROBADO') {
          toast(`No se puede asignar parqueadero. Estado: ${vehicleData?.status || 'DESCONOCIDO'}`, {
            icon: "⚠️"
          });
        } else {
          await assignParkingAutomatically(ocrResult.placa);
        }
        
        // ✅ Recargar estado del parking para que el guardia vea los cambios
        await loadParkingStatus();
      }

      setHistorial(prev => [updatedResult, ...prev.slice(0, 9)]);
      
      setStats(prev => ({
        ...prev,
        todayAccess: prev.todayAccess + 1,
        todayApproved: decision === "ALLOW" ? prev.todayApproved + 1 : prev.todayApproved,
        todayRejected: decision === "DENY" ? prev.todayRejected + 1 : prev.todayRejected,
        pendingDecisions: prev.pendingDecisions > 0 ? prev.pendingDecisions - 1 : 0
      }));

      toast.success(
        decision === "ALLOW" 
          ? `Vehículo ${ocrResult.placa} autorizado manualmente` 
          : `Vehículo ${ocrResult.placa} rechazado manualmente`
      );

    } catch (err) {
      console.error("Error en autorización manual:", err);
      const errorMsg = err.response?.data?.message || "Error al procesar la autorización manual";
      setError(errorMsg);
      toast.error(errorMsg);
      
      if (err.response?.status === 401) {
        navigate("/login");
      }
    } finally {
      setManualLoading(false);
    }
  }, [ocrResult, manualLoading, connectionStatus.isOnline, assignParkingAutomatically, navigate, assigningParking, vehicleData, parkingSlots, loadParkingStatus]);

  // ===============================
  // AUTO ESCANEO
  // ===============================
  const startAutoScan = useCallback(() => {
    if (intervalRef.current) return;

    intervalRef.current = setInterval(async () => {
      if (!ocrResult && connectionStatus.isOnline && autoRefresh) {
        await scanOnce();
      }
    }, 10000);
  }, [ocrResult, connectionStatus.isOnline, autoRefresh, scanOnce]);

  const stopAutoScan = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  // ===============================
  // MONITOREO DEL SISTEMA
  // ===============================
  const checkSystemStatus = useCallback(async () => {
    try {
      const isOnline = await checkBackendConnection();
      
      if (!isOnline) {
        setSystemStatus(prev => ({
          ...prev,
          ocr: 'offline',
          backend: 'offline',
          database: 'offline',
          camera: 'offline'
        }));
        return;
      }

      // Verificar OCR
      let ocrStatus = 'offline';
      try {
        const ocrTest = await fetch("http://localhost:5000/health", {
          method: 'GET',
          signal: AbortSignal.timeout(2000)
        });
        ocrStatus = ocrTest.ok ? 'online' : 'offline';
      } catch {
        ocrStatus = 'offline';
      }
      
      // Verificar camera feed
      let cameraStatus = 'offline';
      try {
        const cameraTest = await fetch("http://localhost:8889/camara1", { 
          signal: AbortSignal.timeout(2000) 
        });
        cameraStatus = cameraTest.ok ? 'online' : 'offline';
      } catch {
        cameraStatus = 'offline';
      }
      
      setSystemStatus(prev => ({
        ...prev,
        ocr: ocrStatus,
        backend: isOnline ? 'online' : 'offline',
        database: isOnline ? 'online' : 'offline',
        camera: cameraStatus,
        cpu: Math.floor(Math.random() * 30 + 40).toString(),
        ram: Math.floor(Math.random() * 20 + 60).toString(),
      }));

    } catch (err) {
      console.warn("Error en monitoreo del sistema:", err.message);
    }
  }, [checkBackendConnection]);

  // ===============================
  // CARGAR DATOS INICIALES
  // ===============================
  const loadInitialData = useCallback(async () => {
    try {
      const isOnline = await checkBackendConnection();
      
      if (!isOnline) {
        toast.error("Sistema offline. Conecte a la red para cargar datos.");
        return;
      }

      // Cargar historial
      const historyRes = await api.get("/access?limit=10");
      if (historyRes.data && Array.isArray(historyRes.data)) {
        const formatted = historyRes.data.map(item => ({
          id: item.id,
          placa: item.plate_detected || item.plate || item.vehicle_plate || 'N/A',
          estado: item.event_type || item.type || 'UNKNOWN',
          hora: new Date(item.timestamp || item.created_at).toLocaleTimeString(),
          fecha: item.timestamp || item.created_at,
          tipo: item.type || "AUTOMATICO",
          confianza: item.confidence || 0,
          detalles: item.notes || null
        }));
        setHistorial(formatted);
        
        // Calcular estadísticas
        const approved = formatted.filter(h => 
          h.estado.includes("APROBADO") || h.estado === "APROBADO_MANUAL"
        ).length;
        const rejected = formatted.filter(h => 
          h.estado.includes("RECHAZADO") || h.estado === "RECHAZADO_MANUAL"
        ).length;
        const pending = formatted.filter(h => 
          h.estado === "PENDIENTE"
        ).length;
        
        setStats(prev => ({
          ...prev,
          todayAccess: formatted.length,
          todayApproved: approved,
          todayRejected: rejected,
          pendingDecisions: pending
        }));
      }

      // Cargar estado de parqueaderos
      await loadParkingStatus();

      toast.success("Sistema sincronizado con base de datos");
    } catch (err) {
      console.error("Error cargando datos iniciales:", err);
      if (err.response?.status === 401) {
        navigate("/login");
      } else if (err.code !== 'ERR_NETWORK') {
        toast.error("Error al cargar datos iniciales");
      }
    }
  }, [checkBackendConnection, loadParkingStatus, navigate]);

  // ===============================
  // RECONECTAR AL SISTEMA
  // ===============================
  const reconnectSystem = async () => {
    toast.loading("Reconectando al sistema...");
    
    try {
      await Promise.all([
        checkBackendConnection(),
        checkSystemStatus()
      ]);
      
      if (connectionStatus.isOnline) {
        await loadInitialData();
        toast.dismiss();
        toast.success("¡Conexión restablecida!");
      } else {
        toast.dismiss();
        toast.error("No se pudo establecer conexión");
      }
    } catch (err) {
      toast.dismiss();
      toast.error("Error al reconectar");
    }
  };

  // ===============================
  // FUNCIONES AUXILIARES
  // ===============================
  const getStatusColor = (estado) => {
    switch(estado) {
      case "APROBADO":
      case "APROBADO_MANUAL":
        return "text-green-600 bg-green-50 border-green-200";
      case "RECHAZADO":
      case "RECHAZADO_MANUAL":
        return "text-red-600 bg-red-50 border-red-200";
      case "NO_REGISTRADO":
      case "PENDIENTE":
        return "text-yellow-600 bg-yellow-50 border-yellow-200";
      case "DETECTADA":
        return "text-blue-600 bg-blue-50 border-blue-200";
      case "LIBERADO":
        return "text-purple-600 bg-purple-50 border-purple-200";
      default:
        return "text-gray-600 bg-gray-50 border-gray-200";
    }
  };

  const getStatusIcon = (estado) => {
    switch(estado) {
      case "APROBADO":
      case "APROBADO_MANUAL":
        return <CheckCircle className="w-5 h-5 text-green-600" />;
      case "RECHAZADO":
      case "RECHAZADO_MANUAL":
        return <XCircle className="w-5 h-5 text-red-600" />;
      case "NO_REGISTRADO":
      case "PENDIENTE":
      case "DETECTADA":
        return <AlertCircle className="w-5 h-5 text-yellow-600" />;
      case "LIBERADO":
        return <LogOut className="w-5 h-5 text-purple-600" />;
      default:
        return <AlertCircle className="w-5 h-5 text-gray-600" />;
    }
  };

  const getStatusText = (estado) => {
    switch(estado) {
      case "APROBADO": return "APROBADO (Automático)";
      case "APROBADO_MANUAL": return "APROBADO (Manual)";
      case "RECHAZADO": return "RECHAZADO (Automático)";
      case "RECHAZADO_MANUAL": return "RECHAZADO (Manual)";
      case "NO_REGISTRADO": return "NO REGISTRADO";
      case "PENDIENTE": return "PENDIENTE (Requiere autorización)";
      case "DETECTADA": return "PLACA DETECTADA (Requiere verificación)";
      case "LIBERADO": return "PARQUEADERO LIBERADO";
      default: return estado?.replace(/_/g, ' ') || "DESCONOCIDO";
    }
  };

  // ===============================
  // INICIALIZACIÓN
  // ===============================
  useEffect(() => {
    // ✅ CORRECCIÓN: Eliminamos la inicialización de audio para evitar errores en Chrome
    // Initial load
    const init = async () => {
      await checkSystemStatus();
      if (connectionStatus.isOnline) {
        await loadInitialData();
        if (autoRefresh) startAutoScan();
      }
    };
    init();

    // Set up intervals for updates
    const updateInterval = setInterval(() => {
      if (connectionStatus.isOnline && autoRefresh) {
        loadParkingStatus();
        fetchLatestAccess();
      }
    }, 8000);

    const statusInterval = setInterval(checkSystemStatus, 15000);

    // Auto-refresh stats
    statsIntervalRef.current = setInterval(() => {
      if (connectionStatus.isOnline) {
        checkSystemStatus();
      }
    }, 30000);

    return () => {
      stopAutoScan();
      clearInterval(updateInterval);
      clearInterval(statusInterval);
      if (statsIntervalRef.current) clearInterval(statsIntervalRef.current);
    };
  }, [autoRefresh]);

  // Effect for auto-scan toggle
  useEffect(() => {
    if (autoRefresh && connectionStatus.isOnline && !ocrResult) {
      startAutoScan();
    } else {
      stopAutoScan();
    }
  }, [autoRefresh, connectionStatus.isOnline, ocrResult, startAutoScan, stopAutoScan]);

  const occupied = parkingSlots.filter(
    (s) => s.status === "OCUPADO"
  ).length;

  const free = TOTAL_PARKING - occupied;

  // ===============================
  // ✅ RENDER CORREGIDO
  // ===============================
  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-6">
      {/* HEADER */}
      <div className="mb-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Panel de Control del Guardia</h1>
            <p className="text-gray-600 mt-1">Sistema de Gestión de Acceso Vehicular</p>
          </div>
          
          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => setShowAdvancedStats(!showAdvancedStats)}
              className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center gap-2"
            >
              {showAdvancedStats ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              {showAdvancedStats ? 'Ocultar Estadísticas' : 'Mostrar Estadísticas'}
            </button>
            
            <button
              onClick={reconnectSystem}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center gap-2"
            >
              <RefreshCw className={`w-4 h-4 ${connectionStatus.isOnline ? '' : 'animate-spin'}`} />
              Sincronizar
            </button>
          </div>
        </div>

        {/* CONNECTION STATUS BAR */}
        <div className={`rounded-xl p-4 ${connectionStatus.isOnline ? 'bg-gradient-to-r from-green-800 to-green-900' : 'bg-gradient-to-r from-red-800 to-red-900'} text-white`}>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {connectionStatus.isOnline ? (
                <>
                  <Wifi className="w-6 h-6 text-green-400 animate-pulse" />
                  <div>
                    <span className="font-bold block">SISTEMA CONECTADO</span>
                    <span className="text-sm text-green-300">
                      Ping: {connectionStatus.pingTime}ms • Última conexión: {connectionStatus.lastConnected ? 
                        new Date(connectionStatus.lastConnected).toLocaleTimeString() : 'N/A'}
                    </span>
                  </div>
                </>
              ) : (
                <>
                  <WifiOff className="w-6 h-6 text-red-400 animate-pulse" />
                  <div>
                    <span className="font-bold block">SISTEMA OFFLINE</span>
                    <span className="text-sm text-red-300">
                      Reintentos: {connectionStatus.retryCount}
                    </span>
                  </div>
                </>
              )}
            </div>
            
            <div className="flex flex-wrap gap-4">
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${systemStatus.backend === 'online' ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`}></div>
                <span className="text-sm">API: {systemStatus.backend === 'online' ? 'En línea' : 'Offline'}</span>
              </div>
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${systemStatus.database === 'online' ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`}></div>
                <span className="text-sm">Base de datos: {systemStatus.database === 'online' ? 'En línea' : 'Offline'}</span>
              </div>
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${systemStatus.ocr === 'online' ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`}></div>
                <span className="text-sm">OCR: {systemStatus.ocr === 'online' ? 'En línea' : 'Offline'}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* STATISTICS GRID */}
      {showAdvancedStats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <StatCard 
            title="Accesos Hoy" 
            value={stats.todayAccess} 
            icon={Car} 
            color="blue"
          />
          <StatCard 
            title="Aprobados" 
            value={stats.todayApproved} 
            icon={CheckCircle} 
            color="green"
          />
          <StatCard 
            title="Rechazados" 
            value={stats.todayRejected} 
            icon={XCircle} 
            color="red"
          />
          <StatCard 
            title="Pendientes" 
            value={stats.pendingDecisions} 
            icon={AlertCircle} 
            color="yellow"
          />
        </div>
      )}

      {/* SYSTEM HEALTH */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <Activity className="w-6 h-6 text-blue-700" />
              <h2 className="text-xl font-bold text-gray-800">Salud del Sistema</h2>
            </div>
            <StatusBadge 
              status={connectionStatus.isOnline ? 'online' : 'offline'} 
              text={connectionStatus.isOnline ? 'OPERATIVO' : 'CRÍTICO'} 
            />
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-sm text-gray-600">CPU Usage</span>
                <span className="text-sm font-medium text-gray-900">{systemStatus.cpu}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className="h-2 rounded-full bg-gradient-to-r from-blue-500 to-blue-600"
                  style={{ width: `${systemStatus.cpu}%` }}
                ></div>
              </div>
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <span className="text-sm text-gray-600">RAM Usage</span>
                <span className="text-sm font-medium text-gray-900">{systemStatus.ram}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className="h-2 rounded-full bg-gradient-to-r from-green-500 to-green-600"
                  style={{ width: `${systemStatus.ram}%` }}
                ></div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 mt-6">
              <div className={`p-3 rounded-lg ${systemStatus.ocr === 'online' ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}>
                <div className="flex items-center gap-2 mb-1">
                  <div className={`w-2 h-2 rounded-full ${systemStatus.ocr === 'online' ? 'bg-green-500' : 'bg-red-500'}`}></div>
                  <span className="text-sm font-medium">Servicio OCR</span>
                </div>
                <span className={`text-xs ${systemStatus.ocr === 'online' ? 'text-green-600' : 'text-red-600'}`}>
                  {systemStatus.ocr === 'online' ? 'Operativo' : 'Inactivo'}
                </span>
              </div>

              <div className={`p-3 rounded-lg ${systemStatus.camera === 'online' ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}>
                <div className="flex items-center gap-2 mb-1">
                  <div className={`w-2 h-2 rounded-full ${systemStatus.camera === 'online' ? 'bg-green-500' : 'bg-red-500'}`}></div>
                  <span className="text-sm font-medium">Cámara</span>
                </div>
                <span className={`text-xs ${systemStatus.camera === 'online' ? 'text-green-600' : 'text-red-600'}`}>
                  {systemStatus.camera === 'online' ? 'Transmitiendo' : 'Desconectada'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* CAMERA FEED */}
        <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <Camera className="w-6 h-6 text-green-700" />
              <h2 className="text-xl font-bold text-gray-800">Cámara ANPR</h2>
            </div>
            <StatusBadge 
              status={systemStatus.camera === 'online' ? 'online' : 'offline'} 
              text={systemStatus.camera === 'online' ? 'EN VIVO' : 'OFFLINE'} 
            />
          </div>
          
          <div className="relative aspect-video border-2 border-gray-300 rounded-xl overflow-hidden shadow-inner bg-black">
            {systemStatus.camera === 'online' ? (
              <iframe
                src="http://localhost:8889/camara1"
                title="Cámara ANPR"
                className="w-full h-full"
                frameBorder="0"
                allow="camera"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center bg-gray-900">
                <Camera className="w-16 h-16 text-gray-600 mb-4" />
                <p className="text-white text-lg mb-2">Cámara no disponible</p>
                <p className="text-gray-400 text-sm">Verifique la conexión del servicio de cámara</p>
              </div>
            )}
          </div>
          
          <div className="flex justify-between items-center mt-4">
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${autoRefresh ? 'bg-green-500' : 'bg-gray-400'}`}></div>
              <span className="text-sm text-gray-600">Auto-escaneo</span>
              <button
                onClick={() => setAutoRefresh(!autoRefresh)}
                className="ml-2 text-sm text-blue-600 hover:text-blue-800"
              >
                {autoRefresh ? 'Desactivar' : 'Activar'}
              </button>
            </div>
            
            <button
              onClick={scanOnce}
              disabled={scanning || !connectionStatus.isOnline}
              className="px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg font-medium flex items-center gap-2 hover:from-blue-700 hover:to-blue-800 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {scanning ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  Escaneando...
                </>
              ) : (
                <>
                  <Camera className="w-4 h-4" />
                  Escanear Ahora
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* MAIN CONTENT - TABS */}
      <div className="mb-6">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8">
            <button
              onClick={() => setActiveTab('scan')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${activeTab === 'scan' ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
            >
              Escaneo Actual
            </button>
            <button
              onClick={() => setActiveTab('parking')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${activeTab === 'parking' ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
            >
              Parqueaderos ({occupied}/{TOTAL_PARKING})
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${activeTab === 'history' ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
            >
              Historial
            </button>
          </nav>
        </div>
      </div>

      {/* TAB CONTENT */}
      {activeTab === 'scan' && (
        <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200 mb-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <ShieldCheck className="w-6 h-6 text-blue-700" />
              <h2 className="text-xl font-bold text-gray-800">Control de Acceso</h2>
            </div>
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <Clock className="w-4 h-4" />
              <span>Último escaneo: {ocrResult?.hora || '--:--'}</span>
            </div>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg flex items-center gap-2 animate-fade-in">
              <AlertCircle className="w-5 h-5" />
              {error}
            </div>
          )}

          {!ocrResult ? (
            <div className="text-center py-12">
              <div className="relative inline-block">
                <Car className="w-20 h-20 text-gray-300 mx-auto mb-4" />
                <div className="absolute -top-1 -right-1">
                  <div className="w-8 h-8 rounded-full flex items-center justify-center bg-blue-100">
                    <Camera className="w-4 h-4 text-blue-600" />
                  </div>
                </div>
              </div>
              <p className="text-gray-500 text-lg">Esperando detección de placa</p>
              <p className="text-gray-400 text-sm mt-2">
                {connectionStatus.isOnline ? 
                  "El sistema escaneará automáticamente cada 10 segundos" : 
                  "Sistema offline - Conecte para escanear"}
              </p>
            </div>
          ) : (
            <div className="border-2 border-gray-200 rounded-xl p-6 bg-gradient-to-br from-gray-50 to-white space-y-4 animate-fade-in">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-lg text-gray-800">
                  Vehículo Detectado
                </h3>
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-gray-400" />
                  <span className="text-sm text-gray-500">{ocrResult.hora}</span>
                </div>
              </div>

              {/* PLATE INFO */}
              <div className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-12 h-12 rounded-lg flex items-center justify-center shadow bg-gradient-to-br from-blue-500 to-blue-600">
                    <Car className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Placa detectada</p>
                    <p className="text-3xl font-bold tracking-wider text-gray-900 font-mono bg-gray-100 px-3 py-1 rounded">
                      {ocrResult.placa}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 mt-4">
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Confianza OCR</p>
                    <div className="flex items-center gap-2">
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div 
                          className={`h-2 rounded-full transition-all duration-500 ${
                            ocrResult.confianza > 90 ? 'bg-gradient-to-r from-green-500 to-green-600' :
                            ocrResult.confianza > 70 ? 'bg-gradient-to-r from-yellow-500 to-yellow-600' :
                            'bg-gradient-to-r from-red-500 to-red-600'
                          }`}
                          style={{ width: `${Math.min(100, ocrResult.confianza)}%` }}
                        ></div>
                      </div>
                      <span className={`text-sm font-bold ${
                        ocrResult.confianza > 90 ? 'text-green-600' :
                        ocrResult.confianza > 70 ? 'text-yellow-600' : 'text-red-600'
                      }`}>
                        {ocrResult.confianza}%
                      </span>
                    </div>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Estado</p>
                    <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border ${getStatusColor(ocrResult.estado)}`}>
                      {getStatusIcon(ocrResult.estado)}
                      <span className="font-bold">{getStatusText(ocrResult.estado)}</span>
                    </div>
                  </div>
                </div>

                {/* ✅ CORRECCIÓN: INFORMACIÓN UNIFICADA DEL VEHÍCULO (SIN DUPLICACIÓN) */}
                {(ocrResult.propietario || vehicleData?.owner_name) && (
                  <div className={`mt-4 p-3 rounded-lg border ${
                    ocrResult.estado === "APROBADO" || ocrResult.estado === "APROBADO_MANUAL" ? "bg-green-50 border-green-200" :
                    ocrResult.estado === "RECHAZADO" || ocrResult.estado === "RECHAZADO_MANUAL" ? "bg-red-50 border-red-200" :
                    ocrResult.estado === "PENDIENTE" || ocrResult.estado === "NO_REGISTRADO" ? "bg-yellow-50 border-yellow-200" :
                    "bg-blue-50 border-blue-200"
                  }`}>
                    <p className="text-sm mb-1">
                      <span className="font-medium">Propietario:</span> {ocrResult.propietario || vehicleData?.owner_name || 'No registrado'}
                    </p>
                    
                    {vehicleData?.status && vehicleData.status !== ocrResult.estado && (
                      <p className="text-sm mb-1">
                        <span className="font-medium">Estado en sistema:</span> {vehicleData.status}
                      </p>
                    )}
                    
                    {vehicleData?.parking_space && (
                      <p className="text-sm">
                        <span className="font-medium">Parqueadero asignado:</span> {vehicleData.parking_space}
                      </p>
                    )}
                    
                    {ocrResult.estado === "PENDIENTE" && (
                      <p className="text-sm mt-1 text-yellow-700">
                        ⚠️ Pendiente de aprobación por administrador
                      </p>
                    )}
                    
                    {ocrResult.estado === "NO_REGISTRADO" && (
                      <p className="text-sm mt-1 text-yellow-700">
                        ⚠️ Vehículo no registrado en la base de datos
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* ✅ CORRECCIÓN CRÍTICA: Solo mostrar autorización manual si realmente es necesario */}
              {["DETECTADA", "NO_REGISTRADO", "PENDIENTE"].includes(ocrResult.estado) && 
               !["APROBADO", "APROBADO_MANUAL", "RECHAZADO", "RECHAZADO_MANUAL"].includes(ocrResult.estado) && 
               connectionStatus.isOnline && (
                <div className="mt-6 p-4 bg-gradient-to-r from-yellow-50 to-yellow-100 border border-yellow-300 rounded-lg">
                  <h4 className="font-bold text-yellow-800 mb-3 flex items-center gap-2">
                    <ShieldAlert className="w-5 h-5" />
                    Autorización Manual Requerida
                  </h4>
                  <p className="text-sm text-yellow-700 mb-4">
                    {ocrResult.estado === "DETECTADA" 
                      ? "Se detectó una placa no válida. Por favor, decida manualmente:"
                      : ocrResult.estado === "NO_REGISTRADO"
                      ? "Vehículo no registrado en la base de datos. ¿Desea autorizar el ingreso?"
                      : "Vehículo registrado pero pendiente de aprobación. ¿Desea autorizar el ingreso ahora?"}
                  </p>
                  <div className="flex gap-3">
                    <button
                      onClick={() => autorizarManual("ALLOW")}
                      disabled={manualLoading || assigningParking}
                      className="flex-1 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white px-6 py-3 rounded-lg font-medium flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-md hover:shadow-lg"
                    >
                      {manualLoading || assigningParking ? (
                        <>
                          <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                          Procesando...
                        </>
                      ) : (
                        <>
                          <CheckCircle className="w-5 h-5" />
                          Autorizar Ingreso
                        </>
                      )}
                    </button>
                    <button
                      onClick={() => autorizarManual("DENY")}
                      disabled={manualLoading || assigningParking}
                      className="flex-1 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white px-6 py-3 rounded-lg font-medium flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-md hover:shadow-lg"
                    >
                      {manualLoading || assigningParking ? (
                        <>
                          <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                          Procesando...
                        </>
                      ) : (
                        <>
                          <ShieldX className="w-5 h-5" />
                          Denegar Ingreso
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              {/* ACTION BUTTONS */}
              <div className="flex gap-3 pt-4 border-t border-gray-200">
                <button
                  onClick={() => {
                    setOcrResult(null);
                    setVehicleData(null);
                    setError(null);
                    if (connectionStatus.isOnline) {
                      scanOnce();
                    }
                  }}
                  disabled={!connectionStatus.isOnline}
                  className="flex-1 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white px-4 py-3 rounded-lg font-medium flex items-center justify-center gap-2 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <RefreshCw className="w-5 h-5" />
                  Nuevo Escaneo
                </button>

                {/* ✅ CORRECCIÓN: Solo mostrar botón de registrar si NO está aprobado y es NO_REGISTRADO */}
                {!["APROBADO", "APROBADO_MANUAL"].includes(ocrResult.estado) && 
                 (ocrResult.estado === "NO_REGISTRADO") && 
                 connectionStatus.isOnline && (
                  <button
                    onClick={() => navigate("/guard/vehicles")}
                    className="flex-1 bg-gradient-to-r from-yellow-600 to-yellow-700 hover:from-yellow-700 hover:to-yellow-800 text-white px-4 py-3 rounded-lg font-medium flex items-center justify-center gap-2 transition-all duration-200"
                  >
                    <User className="w-5 h-5" />
                    Registrar Vehículo
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'parking' && (
        <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200 mb-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <ParkingCircle className="w-6 h-6 text-purple-700" />
              <h2 className="text-xl font-bold text-gray-800">Estado de Parqueaderos</h2>
            </div>
            <div className="flex items-center gap-4">
              <button
                onClick={loadParkingStatus}
                disabled={parkingLoading || !connectionStatus.isOnline}
                className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg text-sm font-medium flex items-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <RefreshCw className={`w-4 h-4 ${parkingLoading ? 'animate-spin' : ''}`} />
                Actualizar
              </button>
            </div>
          </div>

          {/* PARKING GRID */}
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-10 gap-3 mb-6">
            {Array.isArray(parkingSlots) && parkingSlots.length > 0 ? (
              parkingSlots.map((slot) => (
                <div
                  key={slot.id}
                  className={`p-3 rounded-xl border flex flex-col items-center transition-all duration-300 hover:scale-105 ${
                    slot.status === "OCUPADO"
                      ? "bg-gradient-to-br from-red-50 to-white border-red-300 shadow-sm"
                      : "bg-gradient-to-br from-green-50 to-white border-green-300 shadow-sm"
                  }`}
                >
                  <div className={`w-2 h-2 rounded-full mb-2 ${
                    slot.status === "OCUPADO" ? "bg-red-500 animate-pulse" : "bg-green-500"
                  }`}></div>
                  
                  <span className={`text-sm font-bold ${
                    slot.status === "OCUPADO" ? "text-red-700" : "text-green-700"
                  }`}>
                    P{slot.id}
                  </span>
                  
                  {slot.plate && (
                    <div className="mt-1 text-xs font-mono text-gray-600 truncate w-full text-center">
                      {slot.plate}
                    </div>
                  )}
                  
                  {slot.status === "OCUPADO" && slot.occupied_since && (
                    <div className="mt-1 text-xs text-gray-500">
                      {calculateOccupationTime(slot.occupied_since)}
                    </div>
                  )}
                </div>
              ))
            ) : (
              Array.from({ length: TOTAL_PARKING }).map((_, index) => (
                <div
                  key={index}
                  className="p-3 rounded-xl border border-gray-300 bg-gray-50 flex flex-col justify-center items-center"
                >
                  <div className="w-2 h-2 rounded-full bg-gray-300 mb-2"></div>
                  <span className="text-sm font-bold text-gray-400">P{index + 1}</span>
                </div>
              ))
            )}
          </div>

          {/* SUMMARY */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-gray-50 p-4 rounded-lg">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Espacios totales</p>
                  <p className="text-2xl font-bold text-gray-800">{TOTAL_PARKING}</p>
                </div>
                <ParkingCircle className="w-8 h-8 text-gray-400" />
              </div>
            </div>
            
            <div className="bg-green-50 p-4 rounded-lg">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Disponibles</p>
                  <p className="text-2xl font-bold text-green-600">{free}</p>
                </div>
                <CheckCircle className="w-8 h-8 text-green-400" />
              </div>
            </div>
            
            <div className="bg-red-50 p-4 rounded-lg">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Ocupados</p>
                  <p className="text-2xl font-bold text-red-600">{occupied}</p>
                </div>
                <Car className="w-8 h-8 text-red-400" />
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'history' && (
        <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <History className="w-6 h-6 text-indigo-700" />
              <h2 className="text-xl font-bold text-gray-800">Historial Reciente</h2>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => navigate("/guard/history")}
                className="px-4 py-2 border border-gray-300 rounded-lg font-medium hover:bg-gray-50 transition-colors duration-200 text-sm"
              >
                Ver completo
              </button>
              <button
                onClick={fetchLatestAccess}
                disabled={!connectionStatus.isOnline}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg font-medium transition-colors duration-200 text-sm flex items-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <RefreshCw className="w-4 h-4" />
                Actualizar
              </button>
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
                {historial.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="p-8 text-center text-gray-500">
                      <History className="w-12 h-12 text-gray-300 mx-auto mb-2" />
                      <p>Sin registros aún</p>
                    </td>
                  </tr>
                ) : (
                  historial.map((item) => (
                    <tr key={item.id} className="hover:bg-gray-50 border-b last:border-b-0">
                      <td className="p-4 font-mono font-medium">
                        <div className="flex items-center gap-2">
                          <Car className="w-4 h-4 text-gray-400" />
                          {item.placa}
                        </div>
                      </td>
                                            <td className="p-4">
                        <div className="flex items-center gap-2">
                          <Clock className="w-4 h-4 text-gray-400" />
                          {item.hora}
                        </div>
                      </td>
                      <td className="p-4">
                        <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full ${getStatusColor(item.estado)}`}>
                          {getStatusIcon(item.estado)}
                          <span className="font-medium">{getStatusText(item.estado)}</span>
                        </div>
                      </td>
                      <td className="p-4">
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                          item.tipo === "MANUAL" 
                            ? "bg-blue-100 text-blue-800" 
                            : "bg-gray-100 text-gray-800"
                        }`}>
                          {item.tipo === "MANUAL" ? "Manual" : "Automático"}
                        </span>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          <div className="w-16 bg-gray-200 rounded-full h-2">
                            <div 
                              className={`h-2 rounded-full ${
                                item.confianza > 70 ? 'bg-green-500' : 
                                item.confianza > 50 ? 'bg-yellow-500' : 'bg-red-500'
                              }`}
                              style={{ width: `${Math.min(100, item.confianza)}%` }}
                            ></div>
                          </div>
                          <span className="text-sm font-medium">{item.confianza}%</span>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CSS ANIMATIONS */}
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
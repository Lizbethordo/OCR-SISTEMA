import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api/api";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  // Efecto para desaparecer mensaje de éxito automáticamente
  useEffect(() => {
    if (success) {
      const timer = setTimeout(() => {
        setSuccess("");
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [success]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setIsLoading(true);

    try {
      const res = await api.post("/auth/login", { email, password });
      sessionStorage.setItem("token", res.data.access_token);

      const me = await api.get("/auth/me");

      // Mostrar mensaje de éxito antes de redirigir
      setSuccess("¡Ingreso exitoso! Redirigiendo...");
      
      // Pequeño delay para mostrar el mensaje antes de redirigir
      setTimeout(() => {
        if (me.data.role === "GUARDIA") navigate("/guard");
        else if (me.data.role === "ADMIN") navigate("/admin");
        else setError("Rol no autorizado");
      }, 1500);
    } catch (err) {
      setError("Credenciales incorrectas. Por favor, verifique sus datos.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 p-4">
      <div className="w-full max-w-6xl bg-white/5 backdrop-blur-xl rounded-3xl shadow-2xl overflow-hidden border border-white/10 grid grid-cols-1 lg:grid-cols-2">
        
        {/* LADO IZQUIERDO - HERO */}
        <div className="relative hidden lg:flex flex-col justify-center items-center bg-gradient-to-br from-red-600/20 via-green-600/20 to-blue-600/20 p-12">
          <div className="absolute top-0 left-0 w-32 h-32 bg-red-500/10 rounded-full -translate-x-16 -translate-y-16 blur-2xl"></div>
          <div className="absolute bottom-0 right-0 w-40 h-40 bg-green-500/10 rounded-full translate-x-20 translate-y-20 blur-2xl"></div>
          
          <div className="relative z-10 text-center">
            <div className="mb-8">
              <div className="text-6xl font-black bg-gradient-to-r from-red-600 to-green-500 bg-clip-text text-transparent mb-3">
                ANPR
              </div>
              <div className="text-xl font-semibold text-white/90 tracking-wider">
                SISTEMA DE CONTROL VEHICULAR
              </div>
            </div>

            <div className="space-y-6 mb-10">
              <div className="flex items-center justify-center space-x-3 text-white/80">
                <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                <span>Reconocimiento automático de placas</span>
              </div>
              <div className="flex items-center justify-center space-x-3 text-white/80">
                <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                <span>Control de acceso en tiempo real</span>
              </div>
              <div className="flex items-center justify-center space-x-3 text-white/80">
                <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                <span>Registro histórico de movimientos</span>
              </div>
            </div>

            <div className="mt-8 p-4 bg-white/5 rounded-2xl border border-white/10">
              <p className="text-sm text-white/70 italic">
                "Sistema implementado para el control eficiente y seguro del acceso vehicular institucional"
              </p>
            </div>
          </div>
        </div>

        {/* LADO DERECHO - FORMULARIO */}
        <div className="p-8 md:p-12 flex flex-col justify-center bg-white/95 backdrop-blur-sm">
          <div className="max-w-md mx-auto w-full">
            {/* Logo en móvil */}
            <div className="lg:hidden mb-8 text-center">
              <div className="text-4xl font-black bg-gradient-to-r from-red-600 to-green-500 bg-clip-text text-transparent mb-2">
                ANPR
              </div>
              <div className="text-sm font-medium text-gray-600">
                Control Vehicular
              </div>
            </div>

            <div className="mb-8">
              <h2 className="text-3xl font-bold text-gray-900 mb-2">
                Bienvenido
              </h2>
              <p className="text-gray-600">
                Ingrese sus credenciales para acceder al sistema
              </p>
            </div>

            {/* Mensaje de éxito con animación */}
            {success && (
              <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-xl flex items-start space-x-3 animate-fadeIn">
                <div className="flex-shrink-0">
                  <svg className="w-5 h-5 text-green-500 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                </div>
                <p className="text-sm text-green-700 font-medium">{success}</p>
              </div>
            )}

            {/* Mensaje de error */}
            {error && (
              <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl flex items-start space-x-3 animate-fadeIn">
                <div className="flex-shrink-0">
                  <svg className="w-5 h-5 text-red-500 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                </div>
                <p className="text-sm text-red-700">{error}</p>
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-6">
              {/* Campo Email */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Correo electrónico
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207" />
                    </svg>
                  </div>
                  <input
                    type="email"
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-red-500 focus:border-red-500 focus:outline-none transition duration-200"
                    placeholder="usuario@institucion.edu.ec"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              {/* Campo Contraseña con ojito */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Contraseña
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                  </div>
                  <input
                    type={showPassword ? "text" : "password"}
                    className="w-full pl-10 pr-12 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500 focus:outline-none transition duration-200"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  {/* Botón para mostrar/ocultar contraseña */}
                  <button
                    type="button"
                    className="absolute inset-y-0 right-0 pr-3 flex items-center"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? (
                      <svg className="h-5 w-5 text-gray-500 hover:text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.878 9.878L6.59 6.59m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                      </svg>
                    ) : (
                      <svg className="h-5 w-5 text-gray-500 hover:text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                      </svg>
                    )}
                  </button>
                </div>
                {showPassword && (
                  <p className="mt-1 text-xs text-amber-600">
                    La contraseña está visible
                  </p>
                )}
              </div>

              {/* Botón de submit */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-gradient-to-r from-red-600 to-green-600 hover:from-red-700 hover:to-green-700 text-white font-semibold py-3.5 px-4 rounded-xl shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
              >
                {isLoading ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Verificando...
                  </>
                ) : (
                  "INICIAR SESIÓN"
                )}
              </button>
            </form>

            {/* Información adicional */}
            <div className="mt-8 pt-6 border-t border-gray-200">
              <div className="text-center text-sm text-gray-500">
                <p className="mb-2">¿Problemas para acceder?</p>
                <p className="text-xs">
                  Contacte al departamento de sistemas al{" "}
                  <span className="font-semibold text-red-600">ext. 1234</span>
                </p>
              </div>
            </div>

            {/* Footer */}
            <div className="mt-10 text-center">
              <div className="text-xs text-gray-400 space-y-1">
                <p>© 2025 Sistema ANPR - ESPOCH</p>
                <p className="text-[10px]">v2.1.0 • Última actualización: Enero 2025</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


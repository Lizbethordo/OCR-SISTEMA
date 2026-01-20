export default function OcrStatus({ lastAccess }) {
  if (!lastAccess) {
    return (
      <div className="bg-gray-100 p-4 rounded-lg text-center">
        Esperando lectura OCR...
      </div>
    );
  }

  return (
    <div
      className={`p-4 rounded-lg text-center font-semibold ${
        lastAccess.access === "APROBADO"
          ? "bg-green-100 text-green-700"
          : "bg-red-100 text-red-700"
      }`}
    >
      <div className="text-xl">{lastAccess.plate}</div>
      <div className="text-sm">
        {lastAccess.access === "APROBADO"
          ? "Acceso permitido"
          : "Acceso rechazado"}
      </div>
      <div className="text-xs mt-1 text-gray-600">
        {lastAccess.time}
      </div>
    </div>
  );
}

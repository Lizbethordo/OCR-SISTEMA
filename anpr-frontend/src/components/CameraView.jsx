export default function CameraView() {
  return (
    <div className="bg-black rounded-lg overflow-hidden shadow-lg h-64 flex items-center justify-center">
      {/* Aquí luego puedes poner stream real */}
      <span className="text-white text-lg">
        📷 Cámara activa (tiempo real)
      </span>
    </div>
  );
}

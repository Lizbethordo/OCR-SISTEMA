export default function AccessList({ accesses }) {
  return (
    <div className="bg-white rounded-lg shadow p-4">
      <h3 className="font-bold mb-3 text-gray-700">
        Últimos accesos
      </h3>

      <ul className="space-y-2 max-h-48 overflow-y-auto">
        {accesses.map((a, i) => (
          <li
            key={i}
            className="flex justify-between text-sm border-b pb-1"
          >
            <span className="font-medium">{a.plate}</span>
            <span
              className={
                a.access === "APROBADO"
                  ? "text-green-600"
                  : "text-red-600"
              }
            >
              {a.access}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

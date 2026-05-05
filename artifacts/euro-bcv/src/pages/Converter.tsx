import { useState, useEffect, useRef } from "react";

type Status = "connecting" | "success" | "error";

export default function Converter() {
  const [rate, setRate] = useState<number | null>(null);
  const [status, setStatus] = useState<Status>("connecting");
  const [euros, setEuros] = useState("");
  const [bolivares, setBolivares] = useState("");
  const [lastUpdate, setLastUpdate] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const euroRef = useRef<HTMLInputElement>(null);

  async function fetchRate() {
    setIsRefreshing(true);
    const urlOriginal = "https://ve.dolarapi.com/v1/dolares/euro";
    const proxyUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(urlOriginal)}`;

    try {
      const resp = await fetch(proxyUrl);
      if (!resp.ok) throw new Error("Error en respuesta");
      const data = await resp.json();
      const promedio = parseFloat(data.promedio);
      setRate(promedio);
      setStatus("success");
      const now = new Date();
      setLastUpdate(
        now.toLocaleTimeString("es-VE", { hour: "2-digit", minute: "2-digit" })
      );
      // Recalculate open field
      setBolivares((prev) => {
        if (euros !== "" && promedio > 0) {
          return (parseFloat(euros) * promedio).toFixed(2);
        }
        return prev;
      });
    } catch {
      setStatus("error");
    } finally {
      setIsRefreshing(false);
    }
  }

  useEffect(() => {
    fetchRate();
  }, []);

  function handleEurosChange(val: string) {
    setEuros(val);
    if (rate && val !== "") {
      setBolivares((parseFloat(val) * rate).toFixed(2));
    } else {
      setBolivares("");
    }
  }

  function handleBolivaresChange(val: string) {
    setBolivares(val);
    if (rate && val !== "") {
      setEuros((parseFloat(val) / rate).toFixed(2));
    } else {
      setEuros("");
    }
  }

  const formattedRate =
    rate !== null
      ? rate.toLocaleString("es-VE", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })
      : null;

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-md p-8 rounded-[2.5rem] shadow-2xl text-center">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-black text-slate-800 tracking-tight">
            EURO BCV
          </h1>
          <div
            className={`text-[10px] font-bold uppercase mt-1 tracking-widest transition-colors duration-300 ${
              status === "connecting"
                ? "text-amber-500"
                : status === "success"
                ? "text-emerald-500"
                : "text-red-500"
            }`}
          >
            {status === "connecting" && "Conectando con el Banco Central..."}
            {status === "success" &&
              `Conexion Exitosa ${lastUpdate ? `- ${lastUpdate}` : ""}`}
            {status === "error" && "Error de conexion. Intenta de nuevo."}
          </div>
        </div>

        {/* Rate display */}
        <div className="bg-gradient-to-br from-blue-600 to-blue-700 p-6 rounded-3xl mb-8 shadow-xl">
          <span className="text-blue-100 block text-xs font-bold uppercase mb-1 opacity-80">
            Tasa Oficial de Hoy
          </span>
          <div className="flex items-center justify-center gap-2">
            <span
              className={`text-5xl font-black text-white italic transition-all duration-500 ${
                formattedRate ? "opacity-100" : "opacity-40"
              }`}
            >
              {formattedRate ?? "--.--"}
            </span>
            <span className="text-blue-200 text-xl font-bold">Bs</span>
          </div>
          {rate && (
            <p className="text-blue-200 text-[11px] mt-2 opacity-70">
              1 EUR = {formattedRate} VES
            </p>
          )}
        </div>

        {/* Inputs */}
        <div className="space-y-4">
          {/* EUR input */}
          <div className="relative">
            <input
              ref={euroRef}
              type="number"
              value={euros}
              onChange={(e) => handleEurosChange(e.target.value)}
              placeholder="0.00"
              className="w-full p-5 pr-20 bg-slate-50 rounded-2xl border-2 border-slate-100 focus:border-blue-500 focus:bg-white text-2xl font-bold outline-none transition-all text-slate-800 placeholder:text-slate-300"
            />
            <span className="absolute right-5 top-1/2 -translate-y-1/2 text-slate-400 font-black text-sm select-none">
              EUR €
            </span>
          </div>

          {/* Swap icon */}
          <div className="flex justify-center py-1">
            <div className="bg-slate-100 p-2 rounded-full">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-6 w-6 text-slate-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={3}
                  d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4"
                />
              </svg>
            </div>
          </div>

          {/* VES input */}
          <div className="relative">
            <input
              type="number"
              value={bolivares}
              onChange={(e) => handleBolivaresChange(e.target.value)}
              placeholder="0.00"
              className="w-full p-5 pr-20 bg-slate-50 rounded-2xl border-2 border-slate-100 focus:border-blue-500 focus:bg-white text-2xl font-bold outline-none transition-all text-slate-800 placeholder:text-slate-300"
            />
            <span className="absolute right-5 top-1/2 -translate-y-1/2 text-slate-400 font-black text-sm select-none">
              VES Bs
            </span>
          </div>
        </div>

        {/* Refresh button */}
        <button
          onClick={fetchRate}
          disabled={isRefreshing}
          className={`mt-8 text-[10px] font-black tracking-[0.2em] uppercase transition-colors ${
            isRefreshing
              ? "text-slate-300 cursor-not-allowed"
              : "text-slate-400 hover:text-blue-600"
          }`}
        >
          {isRefreshing ? "Actualizando..." : "Forzar Actualizacion"}
        </button>
      </div>
    </div>
  );
}

import { useState, useEffect, useCallback, useRef } from "react";

type Status = "syncing" | "connected" | "error";

export default function Converter() {
  const [rate, setRate] = useState<number | null>(null);
  const [status, setStatus] = useState<Status>("syncing");
  const [updateTime, setUpdateTime] = useState<string | null>(null);
  const [euros, setEuros] = useState("");
  const [bolivares, setBolivares] = useState("");
  const retryTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetchRate = useCallback(async () => {
    try {
      const resp = await fetch("/api/bcv/rates");
      if (!resp.ok) throw new Error("API error");
      const data = (await resp.json()) as { eur: number };
      setRate(data.eur);
      setStatus("connected");
      setUpdateTime(
        new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      );
      if (retryTimer.current) clearTimeout(retryTimer.current);
    } catch {
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    fetchRate();
    return () => {
      if (retryTimer.current) clearTimeout(retryTimer.current);
    };
  }, [fetchRate]);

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

  const formattedRate = rate !== null
    ? rate.toLocaleString("es-VE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : "0,00";

  const statusConfig = {
    syncing: {
      label: "⏳ Sincronizando...",
      className: "bg-amber-100 text-amber-600",
    },
    connected: {
      label: "● Conectado",
      className: "bg-emerald-100 text-emerald-600",
    },
    error: {
      label: "Sin conexión",
      className: "bg-red-100 text-red-600",
    },
  }[status];

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-md p-8 rounded-[2.5rem] shadow-2xl relative overflow-hidden">

        {/* Decorative circle */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-50 rounded-full -mr-16 -mt-16 z-0" />

        <div className="relative z-10">
          {/* Header */}
          <div className="text-center mb-6">
            <h1 className="text-2xl font-black tracking-tighter text-slate-800">
              CALCULADORA BCV
            </h1>
            <span
              className={`inline-block px-3 py-1 rounded-full text-[10px] font-bold uppercase mt-2 tracking-widest transition-colors duration-300 ${statusConfig.className}`}
            >
              {statusConfig.label}
            </span>
          </div>

          {/* Rate card */}
          <div className="bg-gradient-to-br from-blue-600 to-indigo-700 p-6 rounded-3xl mb-8 shadow-xl shadow-blue-200 text-center">
            <span className="text-blue-100 block text-xs font-bold uppercase mb-1 opacity-80">
              Euro Oficial (BCV)
            </span>
            <div className="flex items-center justify-center gap-2">
              <span
                className={`text-5xl font-black text-white italic transition-opacity duration-500 ${
                  rate ? "opacity-100" : "opacity-40"
                }`}
              >
                {formattedRate}
              </span>
              <span className="text-blue-200 text-xl font-bold">Bs</span>
            </div>
            {updateTime && (
              <p className="text-[9px] text-blue-200 mt-2 font-medium opacity-70 italic">
                Verificado hoy: {updateTime}
              </p>
            )}
          </div>

          {/* Inputs */}
          <div className="space-y-4">
            <div className="relative">
              <label className="text-[10px] font-black text-slate-400 ml-4 mb-1 block uppercase">
                Cantidad en Euros
              </label>
              <input
                type="number"
                value={euros}
                onChange={(e) => handleEurosChange(e.target.value)}
                placeholder="0.00"
                className="w-full p-5 pr-12 bg-slate-50 rounded-2xl border-2 border-slate-100 focus:border-blue-500 focus:bg-white text-2xl font-bold outline-none transition-all text-slate-800 placeholder:text-slate-300"
              />
              <span className="absolute right-5 top-10 text-slate-300 font-bold select-none">
                €
              </span>
            </div>

            <div className="relative">
              <label className="text-[10px] font-black text-slate-400 ml-4 mb-1 block uppercase">
                Resultado en Bolívares
              </label>
              <input
                type="number"
                value={bolivares}
                onChange={(e) => handleBolivaresChange(e.target.value)}
                placeholder="0.00"
                className="w-full p-5 pr-12 bg-slate-50 rounded-2xl border-2 border-slate-100 focus:border-emerald-500 focus:bg-white text-2xl font-bold outline-none transition-all text-slate-800 placeholder:text-slate-300"
              />
              <span className="absolute right-5 top-10 text-slate-300 font-bold select-none">
                Bs
              </span>
            </div>
          </div>

          {/* Footer note */}
          <p className="text-center text-[10px] text-slate-400 mt-8 font-medium">
            Los datos se actualizan automáticamente cada vez que abres la app.
          </p>
        </div>
      </div>
    </div>
  );
}

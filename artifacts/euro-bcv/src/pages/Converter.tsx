import { useState, useEffect, useCallback } from "react";

type Currency = "USD" | "EUR";
type Status = "syncing" | "ready" | "error";

interface Rates {
  usd: number;
  eur: number;
  paralelo: number | null;
}

function ChartLineIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-7 h-7 text-white"
    >
      <line x1="18" y1="20" x2="18" y2="10" />
      <line x1="12" y1="20" x2="12" y2="4" />
      <line x1="6" y1="20" x2="6" y2="14" />
      <line x1="2" y1="20" x2="22" y2="20" />
    </svg>
  );
}

function RetweetIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-3.5 h-3.5 text-white"
    >
      <path d="M17 1l4 4-4 4" />
      <path d="M3 11V9a4 4 0 0 1 4-4h14" />
      <path d="M7 23l-4-4 4-4" />
      <path d="M21 13v2a4 4 0 0 1-4 4H3" />
    </svg>
  );
}

export default function Converter() {
  const [rates, setRates] = useState<Rates | null>(null);
  const [status, setStatus] = useState<Status>("syncing");
  const [currency, setCurrencyState] = useState<Currency>("USD");
  const [divisa, setDivisa] = useState("");
  const [bolivares, setBolivares] = useState("");

  const activeRate = rates ? (currency === "USD" ? rates.usd : rates.eur) : 0;

  const fetchRates = useCallback(async () => {
    setStatus("syncing");
    try {
      const resp = await fetch("/api/bcv/rates");
      if (!resp.ok) throw new Error("API error");
      const data = (await resp.json()) as Rates;
      setRates(data);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    fetchRates();
  }, [fetchRates]);

  function handleDivisaChange(val: string) {
    setDivisa(val);
    if (activeRate > 0 && val !== "") {
      setBolivares((parseFloat(val) * activeRate).toFixed(2));
    } else {
      setBolivares("");
    }
  }

  function handleBolivaresChange(val: string) {
    setBolivares(val);
    if (activeRate > 0 && val !== "") {
      setDivisa((parseFloat(val) / activeRate).toFixed(2));
    } else {
      setDivisa("");
    }
  }

  function switchCurrency(c: Currency) {
    setCurrencyState(c);
    const newRate = rates ? (c === "USD" ? rates.usd : rates.eur) : 0;
    if (newRate > 0 && divisa !== "") {
      setBolivares((parseFloat(divisa) * newRate).toFixed(2));
    }
  }

  const formattedRate =
    activeRate > 0
      ? activeRate.toLocaleString("es-VE", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })
      : "0,00";

  const formattedParalelo =
    rates?.paralelo != null
      ? rates.paralelo.toLocaleString("es-VE", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        }) + " Bs"
      : "--.-- Bs";

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      <div className="bg-slate-900 w-full max-w-md p-6 rounded-[2.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.5)] border border-slate-800 relative overflow-hidden">

        {/* Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-600 rounded-2xl mb-3 shadow-lg shadow-blue-900">
            <ChartLineIcon />
          </div>
          <h1 className="text-xl font-black tracking-widest text-white uppercase">
            M&amp;MSTOCK
          </h1>
          <div
            className={`text-[9px] font-bold uppercase mt-1 tracking-widest transition-colors duration-300 ${
              status === "syncing"
                ? "text-blue-400"
                : status === "ready"
                ? "text-emerald-400"
                : "text-red-400"
            }`}
          >
            {status === "syncing" && "Sincronizando Mercado..."}
            {status === "ready" && "Mercado Actualizado ✓"}
            {status === "error" && "Error de Conexión"}
          </div>
        </div>

        {/* Currency toggle */}
        <div className="flex bg-slate-800 p-1 rounded-2xl mb-6">
          <button
            onClick={() => switchCurrency("USD")}
            className={`flex-1 py-2 rounded-xl font-bold text-sm transition-all ${
              currency === "USD"
                ? "bg-blue-600 text-white shadow-lg"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            USD $
          </button>
          <button
            onClick={() => switchCurrency("EUR")}
            className={`flex-1 py-2 rounded-xl font-bold text-sm transition-all ${
              currency === "EUR"
                ? "bg-blue-600 text-white shadow-lg"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            EUR €
          </button>
        </div>

        {/* Rate display */}
        <div className="bg-gradient-to-br from-slate-800 to-slate-950 p-6 rounded-3xl mb-6 border border-slate-700 text-center shadow-inner">
          <span className="text-slate-400 block text-[10px] font-bold uppercase mb-1">
            Tasa Oficial BCV ({currency === "USD" ? "$" : "€"})
          </span>
          <div className="flex items-center justify-center gap-2">
            <span
              className={`text-4xl font-black text-white italic transition-opacity duration-500 ${
                activeRate > 0 ? "opacity-100" : "opacity-30"
              }`}
            >
              {formattedRate}
            </span>
            <span className="text-blue-500 text-lg font-bold">Bs</span>
          </div>
        </div>

        {/* Inputs */}
        <div className="space-y-4">
          <div className="bg-slate-800/50 p-4 rounded-2xl border border-slate-700">
            <label className="text-[10px] font-black text-blue-400 mb-1 block uppercase">
              Divisa ({currency === "USD" ? "$" : "€"})
            </label>
            <input
              type="number"
              value={divisa}
              onChange={(e) => handleDivisaChange(e.target.value)}
              placeholder="0.00"
              className="w-full bg-transparent text-2xl font-bold outline-none text-white placeholder:text-slate-600"
            />
          </div>

          <div className="flex justify-center -my-2">
            <div className="bg-blue-600 rounded-full p-2 z-10 shadow-lg">
              <RetweetIcon />
            </div>
          </div>

          <div className="bg-slate-800/50 p-4 rounded-2xl border border-slate-700">
            <label className="text-[10px] font-black text-emerald-400 mb-1 block uppercase">
              Bolívares (Bs)
            </label>
            <input
              type="number"
              value={bolivares}
              onChange={(e) => handleBolivaresChange(e.target.value)}
              placeholder="0.00"
              className="w-full bg-transparent text-2xl font-bold outline-none text-white placeholder:text-slate-600"
            />
          </div>
        </div>

        {/* Parallel rate footer */}
        <div className="mt-6 p-3 bg-slate-800/30 rounded-xl border border-dashed border-slate-700 flex justify-between items-center">
          <span className="text-[10px] font-bold text-slate-500 uppercase">
            Intervención / Digital:
          </span>
          <span className="text-xs font-bold text-slate-300">
            {formattedParalelo}
          </span>
        </div>
      </div>
    </div>
  );
}

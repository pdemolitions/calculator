import { useState, useEffect, useCallback, useRef } from "react";

type Currency = "USD" | "EUR";

interface Rates {
  usd: number;
  eur: number;
  paralelo: number | null;
}

function CalculatorIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-6 h-6 text-white"
    >
      <rect x="4" y="2" width="16" height="20" rx="2" />
      <line x1="8" y1="6" x2="16" y2="6" />
      <line x1="8" y1="10" x2="8" y2="10" strokeWidth="2.5" />
      <line x1="12" y1="10" x2="12" y2="10" strokeWidth="2.5" />
      <line x1="16" y1="10" x2="16" y2="10" strokeWidth="2.5" />
      <line x1="8" y1="14" x2="8" y2="14" strokeWidth="2.5" />
      <line x1="12" y1="14" x2="12" y2="14" strokeWidth="2.5" />
      <line x1="16" y1="14" x2="16" y2="14" strokeWidth="2.5" />
      <line x1="8" y1="18" x2="8" y2="18" strokeWidth="2.5" />
      <line x1="12" y1="18" x2="12" y2="18" strokeWidth="2.5" />
      <line x1="16" y1="18" x2="16" y2="18" strokeWidth="2.5" />
    </svg>
  );
}

export default function Converter() {
  const [rates, setRates] = useState<Rates | null>(null);
  const [statusText, setStatusText] = useState("Conversión de Intervención Activa");
  const [statusColor, setStatusColor] = useState("text-blue-400");
  const [currency, setCurrencyState] = useState<Currency>("USD");
  const [divisa, setDivisa] = useState("");
  const [bolivares, setBolivares] = useState("");
  const retryTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const activeRate = rates ? (currency === "USD" ? rates.usd : rates.eur) : 0;

  const fetchRates = useCallback(async () => {
    try {
      const resp = await fetch("/api/bcv/rates");
      if (!resp.ok) throw new Error("API error");
      const data = (await resp.json()) as Rates;
      setRates(data);
      setStatusText("Conversión de Intervención Activa");
      setStatusColor("text-blue-400");
      if (retryTimer.current) clearTimeout(retryTimer.current);
    } catch {
      setStatusText("Error: Intentando reconectar...");
      setStatusColor("text-amber-400");
      retryTimer.current = setTimeout(fetchRates, 3000);
    }
  }, []);

  useEffect(() => {
    fetchRates();
    return () => {
      if (retryTimer.current) clearTimeout(retryTimer.current);
    };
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
      : "0,00 Bs";

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      <div className="bg-slate-900 w-full max-w-md p-6 rounded-[2.5rem] shadow-2xl border border-slate-800 relative">

        {/* Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-gradient-to-tr from-blue-600 to-indigo-500 rounded-2xl mb-3 shadow-lg shadow-blue-500/20">
            <CalculatorIcon />
          </div>
          <h1 className="text-xl font-black tracking-[0.2em] text-white uppercase">
            M&amp;MSTOCK
          </h1>
          <div className={`text-[9px] font-bold uppercase mt-1 tracking-widest italic transition-colors duration-300 ${statusColor}`}>
            {statusText}
          </div>
        </div>

        {/* Currency toggle */}
        <div className="flex bg-slate-800 p-1 rounded-2xl mb-6 border border-slate-700">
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
        <div className="bg-slate-800/50 p-6 rounded-3xl mb-6 border border-slate-700 text-center relative overflow-hidden">
          <span className="text-slate-500 block text-[10px] font-bold uppercase mb-1 tracking-widest font-mono">
            Tasa Oficial BCV ({currency})
          </span>
          <div className="flex items-center justify-center gap-2">
            <span
              className={`text-5xl font-black text-white italic tracking-tighter transition-opacity duration-500 ${
                activeRate > 0 ? "opacity-100" : "opacity-30"
              }`}
            >
              {formattedRate}
            </span>
            <span className="text-blue-500 text-xl font-bold uppercase italic">Bs</span>
          </div>
        </div>

        {/* Inputs */}
        <div className="space-y-4">
          <div className="bg-slate-800/80 p-5 rounded-2xl border border-slate-700 focus-within:border-blue-500 transition-all shadow-sm">
            <label className="text-[10px] font-black text-blue-400 mb-1 block uppercase italic tracking-tighter">
              Monto Divisa
            </label>
            <input
              type="number"
              value={divisa}
              onChange={(e) => handleDivisaChange(e.target.value)}
              placeholder="0.00"
              className="w-full bg-transparent text-3xl font-bold outline-none text-white placeholder:text-slate-600"
            />
          </div>

          <div className="bg-slate-800/80 p-5 rounded-2xl border border-slate-700 focus-within:border-emerald-500 transition-all shadow-sm">
            <label className="text-[10px] font-black text-emerald-400 mb-1 block uppercase italic tracking-tighter">
              Total en Bolívares
            </label>
            <input
              type="number"
              value={bolivares}
              onChange={(e) => handleBolivaresChange(e.target.value)}
              placeholder="0.00"
              className="w-full bg-transparent text-3xl font-bold outline-none text-white placeholder:text-slate-600"
            />
          </div>
        </div>

        {/* Parallel rate footer */}
        <div className="mt-6 p-4 bg-indigo-900/10 rounded-2xl border border-indigo-500/20 flex justify-between items-center">
          <div className="flex flex-col">
            <span className="text-[10px] font-bold text-slate-500 uppercase italic">
              Intervención Digital
            </span>
            <span className="text-[8px] text-indigo-400 font-bold uppercase tracking-widest">
              Derivada Euro/Dólar
            </span>
          </div>
          <span className="text-lg font-black text-indigo-300 tracking-wider font-mono">
            {formattedParalelo}
          </span>
        </div>
      </div>
    </div>
  );
}

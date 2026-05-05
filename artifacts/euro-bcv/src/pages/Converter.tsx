import { useState, useEffect, useCallback, useRef } from "react";

type Currency = "USD" | "EUR";

const FACTOR_CONVERSION = 611 / 574.04;

function BoltIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-6 h-6 text-white"
    >
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
    </svg>
  );
}

export default function Converter() {
  const [eurBase, setEurBase] = useState<string>("574.04");
  const [statusText, setStatusText] = useState("Sincronización Directa BCV");
  const [statusColor, setStatusColor] = useState("text-blue-400");
  const [currency, setCurrencyState] = useState<Currency>("USD");
  const [divisa, setDivisa] = useState("");
  const [bolivares, setBolivares] = useState("");
  const retryTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const eurNum = parseFloat(eurBase) || 574.04;
  const activeRate = currency === "USD" ? eurNum * FACTOR_CONVERSION : eurNum;

  const fetchRates = useCallback(async () => {
    try {
      const resp = await fetch("/api/bcv/rates");
      if (!resp.ok) throw new Error("API error");
      const data = (await resp.json()) as { eur: number; usd: number; paralelo: number | null };
      const detectedEur = data.eur < 574 ? 574.04 : data.eur;
      setEurBase(detectedEur.toFixed(2));
      setStatusText("Sincronización Directa BCV");
      setStatusColor("text-blue-400");
      if (retryTimer.current) clearTimeout(retryTimer.current);
    } catch {
      setStatusText("Modo Manual Activo");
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

  function handleEurBaseChange(val: string) {
    setEurBase(val);
    const newEur = parseFloat(val) || 0;
    const newRate = currency === "USD" ? newEur * FACTOR_CONVERSION : newEur;
    const divisaNum = parseFloat(divisa);
    if (newRate > 0 && !isNaN(divisaNum)) {
      setBolivares((divisaNum * newRate).toFixed(2));
    }
  }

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
    const newRate = c === "USD" ? eurNum * FACTOR_CONVERSION : eurNum;
    if (newRate > 0 && divisa !== "") {
      setBolivares((parseFloat(divisa) * newRate).toFixed(2));
    }
  }

  const formattedActiveRate = activeRate > 0
    ? activeRate.toLocaleString("es-VE", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " Bs"
    : "0,00 Bs";

  const monedaInfo = currency === "USD"
    ? "Dólar (Intervención Digital)"
    : "Euro (Intervención Oficial)";

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      <div className="bg-slate-900 w-full max-w-md p-6 rounded-[2.5rem] shadow-2xl border border-slate-800 relative">

        {/* Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-gradient-to-tr from-blue-600 to-indigo-500 rounded-2xl mb-3 shadow-lg shadow-blue-500/20">
            <BoltIcon />
          </div>
          <h1 className="text-xl font-black tracking-[0.2em] text-white uppercase">
            M&amp;MSTOCK
          </h1>
          <div className={`text-[9px] font-bold uppercase mt-1 tracking-widest italic transition-colors duration-300 ${statusColor}`}>
            {statusText}
          </div>
        </div>

        {/* Editable EUR base rate card */}
        <div className="bg-indigo-950/30 p-6 rounded-3xl mb-6 border border-indigo-500/30 text-center">
          <span className="text-indigo-400 block text-[10px] font-bold uppercase mb-2 tracking-widest font-mono italic">
            Intervención BCV (Bs por EUR)
          </span>
          <input
            type="number"
            value={eurBase}
            onChange={(e) => handleEurBaseChange(e.target.value)}
            step="0.01"
            className="bg-transparent text-5xl font-black text-white italic tracking-tighter text-center w-full outline-none focus:text-indigo-400 transition-colors placeholder:text-slate-600"
          />
          <p className="text-[7px] text-slate-500 mt-2 uppercase font-bold tracking-widest">
            Valor detectado automáticamente
          </p>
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
            CALCULAR USD $
          </button>
          <button
            onClick={() => switchCurrency("EUR")}
            className={`flex-1 py-2 rounded-xl font-bold text-sm transition-all ${
              currency === "EUR"
                ? "bg-blue-600 text-white shadow-lg"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            CALCULAR EUR €
          </button>
        </div>

        {/* Inputs */}
        <div className="space-y-4">
          <div className="bg-slate-800/80 p-5 rounded-2xl border border-slate-700 focus-within:border-blue-500 transition-all shadow-sm">
            <label className="text-[10px] font-black text-blue-400 mb-1 block uppercase italic tracking-tighter">
              Monto en {currency}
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

        {/* Active rate footer */}
        <div className="mt-6 p-4 bg-slate-800 rounded-2xl border border-slate-700 flex justify-between items-center">
          <div className="flex flex-col">
            <span className="text-[10px] font-bold text-slate-500 uppercase italic">
              Tasa de Cambio:
            </span>
            <span className="text-[8px] text-blue-400 font-bold uppercase tracking-widest italic">
              {monedaInfo}
            </span>
          </div>
          <span className="text-xl font-black text-white tracking-wider font-mono">
            {formattedActiveRate}
          </span>
        </div>
      </div>
    </div>
  );
}

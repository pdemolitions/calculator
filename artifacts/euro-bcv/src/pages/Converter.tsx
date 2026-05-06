import { useState, useEffect, useCallback, useRef } from "react";

type View = "user" | "login" | "admin";
type CalcMode = "USD_BCV" | "EUR_BCV" | "INTERVENCION";

interface AppConfig {
  iconUrl: string;
  intervencion: number;
  eur: number;
  usd: number;
}

const STORAGE_KEY = "mmstock_config";
const ADMIN_USER = "pdroguanchez";
const ADMIN_PASS = "candanga2021";

const DEFAULT_CONFIG: AppConfig = {
  iconUrl: "",
  intervencion: 611.0,
  eur: 574.04,
  usd: 490.04,
};

function loadConfig(): AppConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return { ...DEFAULT_CONFIG, ...JSON.parse(raw) };
  } catch {}
  return { ...DEFAULT_CONFIG };
}

function saveConfig(cfg: AppConfig) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
}

// ── Icons ──────────────────────────────────────────────────────────────────

function CalculatorIcon({ className = "w-7 h-7" }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.75" strokeLinecap="round"
      strokeLinejoin="round" className={className}>
      <rect x="4" y="2" width="16" height="20" rx="2" />
      <line x1="8" y1="6" x2="16" y2="6" />
      <circle cx="8"  cy="10" r="0.5" fill="currentColor" />
      <circle cx="12" cy="10" r="0.5" fill="currentColor" />
      <circle cx="16" cy="10" r="0.5" fill="currentColor" />
      <circle cx="8"  cy="14" r="0.5" fill="currentColor" />
      <circle cx="12" cy="14" r="0.5" fill="currentColor" />
      <circle cx="16" cy="14" r="0.5" fill="currentColor" />
      <circle cx="8"  cy="18" r="0.5" fill="currentColor" />
      <circle cx="12" cy="18" r="0.5" fill="currentColor" />
      <circle cx="16" cy="18" r="0.5" fill="currentColor" />
    </svg>
  );
}

function ShieldIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round"
      strokeLinejoin="round" className="w-5 h-5">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round"
      strokeLinejoin="round" className="w-8 h-8 text-blue-500">
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}

// ── Main component ─────────────────────────────────────────────────────────

export default function Converter() {
  const [view, setView] = useState<View>("user");
  const [config, setConfig] = useState<AppConfig>(loadConfig);
  const [liveUsd, setLiveUsd] = useState<number>(0);
  const [liveEur, setLiveEur] = useState<number>(0);
  const [statusText, setStatusText] = useState("Panel de Control Activo");
  const [calcMode, setCalcMode] = useState<CalcMode>("INTERVENCION");
  const [divisa, setDivisa] = useState("");
  const [bs, setBs] = useState("");

  // Login form
  const [loginUser, setLoginUser] = useState("");
  const [loginPass, setLoginPass] = useState("");
  const [loginError, setLoginError] = useState(false);

  // Admin draft
  const [draftIconUrl, setDraftIconUrl] = useState(config.iconUrl);
  const [draftInt, setDraftInt] = useState(String(config.intervencion));
  const [draftEur, setDraftEur] = useState(String(config.eur));
  const [draftUsd, setDraftUsd] = useState(String(config.usd));

  const retryTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const refreshTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  const activeRate =
    calcMode === "INTERVENCION"
      ? config.intervencion
      : calcMode === "USD_BCV"
      ? liveUsd
      : liveEur;

  const activeLabel =
    calcMode === "EUR_BCV" ? "EUR" : "USD";

  // ── API fetch ──────────────────────────────────────────────────────────
  const fetchRates = useCallback(async () => {
    try {
      const resp = await fetch("/api/bcv/rates");
      if (!resp.ok) throw new Error("API error");
      const data = (await resp.json()) as { usd: number; eur: number };
      setLiveUsd(data.usd);
      setLiveEur(data.eur);
      if (retryTimer.current) clearTimeout(retryTimer.current);
      const now = new Date();
      const hhmm = now.toLocaleTimeString("es-VE", { hour: "2-digit", minute: "2-digit" });
      setStatusText(`Actualizado ${hhmm}`);
    } catch {
      setStatusText("Reconectando...");
      retryTimer.current = setTimeout(fetchRates, 3000);
    }
  }, []);

  useEffect(() => {
    fetchRates();
    refreshTimer.current = setInterval(fetchRates, 5 * 60 * 1000);
    return () => {
      if (retryTimer.current) clearTimeout(retryTimer.current);
      if (refreshTimer.current) clearInterval(refreshTimer.current);
    };
  }, [fetchRates]);

  // ── Conversion ─────────────────────────────────────────────────────────
  function handleDivisaChange(val: string) {
    setDivisa(val);
    if (activeRate > 0 && val !== "") {
      setBs((parseFloat(val) * activeRate).toFixed(2));
    } else {
      setBs("");
    }
  }

  function handleBsChange(val: string) {
    setBs(val);
    if (activeRate > 0 && val !== "") {
      setDivisa((parseFloat(val) / activeRate).toFixed(2));
    } else {
      setDivisa("");
    }
  }

  function switchCalcMode(mode: CalcMode) {
    setCalcMode(mode);
    const newRate =
      mode === "INTERVENCION"
        ? config.intervencion
        : mode === "USD_BCV"
        ? liveUsd
        : liveEur;
    if (newRate > 0 && divisa !== "") {
      setBs((parseFloat(divisa) * newRate).toFixed(2));
    }
  }

  // ── Auth ───────────────────────────────────────────────────────────────
  function doLogin() {
    if (loginUser === ADMIN_USER && loginPass === ADMIN_PASS) {
      setDraftIconUrl(config.iconUrl);
      setDraftInt(String(config.intervencion));
      setDraftEur(String(config.eur));
      setDraftUsd(String(config.usd));
      setLoginError(false);
      setView("admin");
    } else {
      setLoginError(true);
    }
  }

  // ── Admin save ─────────────────────────────────────────────────────────
  function saveAdmin() {
    const next: AppConfig = {
      iconUrl: draftIconUrl.trim(),
      intervencion: parseFloat(draftInt) || DEFAULT_CONFIG.intervencion,
      eur: parseFloat(draftEur) || DEFAULT_CONFIG.eur,
      usd: parseFloat(draftUsd) || DEFAULT_CONFIG.usd,
    };
    saveConfig(next);
    setConfig(next);
    setView("user");
  }

  // ── Helpers ────────────────────────────────────────────────────────────
  function fmt(n: number) {
    return n > 0
      ? n.toLocaleString("es-VE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      : "0,00";
  }

  // ── Render ─────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">

      {/* ── USER VIEW ── */}
      {view === "user" && (
        <div className="bg-slate-900 w-full max-w-md p-6 rounded-[2.5rem] shadow-2xl border border-slate-800 relative overflow-hidden">

          {/* Shield button */}
          <button
            onClick={() => { setLoginUser(""); setLoginPass(""); setLoginError(false); setView("login"); }}
            className="absolute top-6 right-6 text-slate-700 hover:text-blue-500 transition-colors"
          >
            <ShieldIcon />
          </button>

          {/* Header */}
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-tr from-blue-600 to-indigo-500 rounded-2xl mb-3 shadow-lg shadow-blue-500/20 overflow-hidden">
              <img
                src={config.iconUrl || "/logo.jpg"}
                alt="icon"
                className="w-full h-full object-cover"
              />
            </div>
            <h1 className="text-xl font-black tracking-[0.2em] text-white uppercase">M&amp;MSTOCK</h1>
            <div className="text-[9px] font-bold text-blue-400 uppercase mt-1 tracking-widest italic">
              {statusText}
            </div>
          </div>

          {/* Live rates grid — click to select */}
          <div className="grid grid-cols-2 gap-3 mb-3">
            <button
              onClick={() => switchCalcMode("USD_BCV")}
              className={`p-4 rounded-2xl border text-center transition-all ${
                calcMode === "USD_BCV"
                  ? "bg-blue-600/20 border-blue-500 shadow-lg shadow-blue-900/30"
                  : "bg-slate-800/40 border-slate-700/50 hover:border-slate-600"
              }`}
            >
              <span className={`text-[9px] font-bold uppercase block mb-1 ${calcMode === "USD_BCV" ? "text-blue-400" : "text-slate-500"}`}>
                Dólar BCV
              </span>
              <span className="text-xl font-black text-white italic">{fmt(liveUsd)}</span>
              {calcMode === "USD_BCV" && (
                <span className="text-[7px] font-black text-blue-400 uppercase tracking-widest block mt-1">● Activo</span>
              )}
            </button>
            <button
              onClick={() => switchCalcMode("EUR_BCV")}
              className={`p-4 rounded-2xl border text-center transition-all ${
                calcMode === "EUR_BCV"
                  ? "bg-blue-600/20 border-blue-500 shadow-lg shadow-blue-900/30"
                  : "bg-slate-800/40 border-slate-700/50 hover:border-slate-600"
              }`}
            >
              <span className={`text-[9px] font-bold uppercase block mb-1 ${calcMode === "EUR_BCV" ? "text-blue-400" : "text-slate-500"}`}>
                Euro BCV
              </span>
              <span className="text-xl font-black text-white italic">{fmt(liveEur)}</span>
              {calcMode === "EUR_BCV" && (
                <span className="text-[7px] font-black text-blue-400 uppercase tracking-widest block mt-1">● Activo</span>
              )}
            </button>
          </div>

          {/* Intervención — click to select */}
          <button
            onClick={() => switchCalcMode("INTERVENCION")}
            className={`w-full p-6 rounded-3xl mb-6 border text-center transition-all ${
              calcMode === "INTERVENCION"
                ? "bg-gradient-to-b from-blue-600/20 to-transparent border-blue-500 shadow-lg shadow-blue-900/30"
                : "bg-gradient-to-b from-blue-600/10 to-transparent border-blue-500/20 hover:border-blue-500/50"
            }`}
          >
            <span className="text-blue-400 block text-[10px] font-bold uppercase mb-1 tracking-widest">
              Intervención Digital ($)
              {calcMode === "INTERVENCION" && <span className="ml-2">● Activo</span>}
            </span>
            <div className="flex items-center justify-center gap-1">
              <span className="text-5xl font-black text-white italic tracking-tighter">
                {fmt(config.intervencion)}
              </span>
              <span className="text-blue-500 font-bold ml-1">Bs</span>
            </div>
          </button>

          {/* Inputs */}
          <div className="space-y-3">
            <div className="relative">
              <input
                type="number"
                value={divisa}
                onChange={(e) => handleDivisaChange(e.target.value)}
                placeholder="0.00"
                className="w-full bg-slate-800/80 p-5 pr-16 rounded-2xl border border-slate-700 outline-none focus:border-blue-500 text-3xl font-bold text-white placeholder:text-slate-700"
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-600 font-black text-sm select-none">
                {activeLabel}
              </span>
            </div>
            <div className="relative">
              <input
                type="number"
                value={bs}
                onChange={(e) => handleBsChange(e.target.value)}
                placeholder="0.00"
                className="w-full bg-slate-800/80 p-5 pr-16 rounded-2xl border border-slate-700 outline-none focus:border-emerald-500 text-3xl font-bold text-white placeholder:text-slate-700"
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-600 font-black text-sm select-none">
                VES
              </span>
            </div>
          </div>

          {/* Hint */}
          <p className="mt-4 text-center text-[8px] text-slate-700 font-bold uppercase tracking-widest">
            Toca una tasa para usarla en el cálculo
          </p>
        </div>
      )}

      {/* ── LOGIN VIEW ── */}
      {view === "login" && (
        <div className="bg-slate-900 w-full max-w-sm p-8 rounded-[2.5rem] border border-slate-800 shadow-2xl">
          <div className="text-center mb-8">
            <div className="flex justify-center mb-4">
              <LockIcon />
            </div>
            <h2 className="text-xl font-black uppercase tracking-widest text-white">Seguridad</h2>
          </div>
          <div className="space-y-4">
            <input
              type="text"
              value={loginUser}
              onChange={(e) => setLoginUser(e.target.value)}
              placeholder="Usuario"
              className="w-full bg-slate-800 p-4 rounded-xl border border-slate-700 outline-none text-white font-bold placeholder:text-slate-600 focus:border-blue-500 transition-colors"
            />
            <input
              type="password"
              value={loginPass}
              onChange={(e) => setLoginPass(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && doLogin()}
              placeholder="Contraseña"
              className="w-full bg-slate-800 p-4 rounded-xl border border-slate-700 outline-none text-white font-bold placeholder:text-slate-600 focus:border-blue-500 transition-colors"
            />
            {loginError && (
              <p className="text-red-400 text-[10px] font-bold uppercase tracking-widest text-center">
                Credenciales incorrectas
              </p>
            )}
            <button
              onClick={doLogin}
              className="w-full p-4 bg-blue-600 rounded-xl font-black uppercase tracking-widest shadow-lg shadow-blue-600/20 text-white hover:bg-blue-500 transition-colors"
            >
              Acceder al Panel
            </button>
            <button
              onClick={() => setView("user")}
              className="w-full text-slate-500 text-xs font-bold uppercase tracking-widest hover:text-slate-300 transition-colors"
            >
              Volver
            </button>
          </div>
        </div>
      )}

      {/* ── ADMIN VIEW ── */}
      {view === "admin" && (
        <div className="bg-slate-900 w-full max-w-md p-6 rounded-[2.5rem] border-2 border-blue-600 shadow-2xl overflow-y-auto max-h-[90vh]">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-black uppercase text-blue-400">Configuración</h2>
            <button
              onClick={saveAdmin}
              className="bg-emerald-600 text-white px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-emerald-500 transition-colors"
            >
              Guardar
            </button>
          </div>

          <div className="space-y-6">
            {/* Icon URL */}
            <div className="bg-slate-800/50 p-4 rounded-2xl border border-slate-700">
              <label className="text-[10px] font-bold text-blue-400 uppercase tracking-widest block mb-3">
                Personalizar Icono App
              </label>
              <input
                type="text"
                value={draftIconUrl}
                onChange={(e) => setDraftIconUrl(e.target.value)}
                placeholder="Pegar URL de imagen (PNG/JPG)"
                className="w-full bg-slate-950 p-3 rounded-xl border border-slate-700 text-xs text-slate-300 outline-none focus:border-blue-500 transition-colors"
              />
              <p className="text-[9px] text-slate-500 italic mt-2">
                O deja vacío para usar el icono de calculadora por defecto.
              </p>
            </div>

            {/* Rate overrides */}
            <div className="space-y-4">
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase ml-2 block mb-1">
                  Intervención Digital ($)
                </label>
                <input
                  type="number"
                  step="0.0001"
                  value={draftInt}
                  onChange={(e) => setDraftInt(e.target.value)}
                  className="w-full bg-slate-950 p-4 rounded-2xl border border-slate-700 text-2xl font-black text-white outline-none focus:border-blue-500 transition-colors"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase ml-2 block mb-1">
                    Euro BCV
                  </label>
                  <input
                    type="number"
                    step="0.0001"
                    value={draftEur}
                    onChange={(e) => setDraftEur(e.target.value)}
                    className="w-full bg-slate-950 p-4 rounded-2xl border border-slate-700 text-xl font-bold text-white outline-none focus:border-blue-500 transition-colors"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase ml-2 block mb-1">
                    Dólar BCV
                  </label>
                  <input
                    type="number"
                    step="0.0001"
                    value={draftUsd}
                    onChange={(e) => setDraftUsd(e.target.value)}
                    className="w-full bg-slate-950 p-4 rounded-2xl border border-slate-700 text-xl font-bold text-white outline-none focus:border-blue-500 transition-colors"
                  />
                </div>
              </div>
            </div>

            <button
              onClick={() => setView("user")}
              className="w-full text-slate-500 text-xs font-bold uppercase tracking-widest hover:text-slate-300 transition-colors py-2"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

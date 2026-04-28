import { useState, useEffect, useRef } from "react";
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  AreaChart, Area, XAxis, YAxis, CartesianGrid
} from "recharts";
import {
  TrendingUp, TrendingDown, Wallet, AlertTriangle,
  CheckCircle, XCircle, Mic, MicOff, Send, Trash2, Loader2,
  Sun, Moon
} from "lucide-react";

const API = "http://localhost:8000";

const CATEGORY_COLORS = {
  stock: "#f59e0b", vente: "#10b981", salary: "#6366f1",
  transport: "#3b82f6", utilities: "#f97316", other: "#8b5cf6",
};
const CATEGORY_LABELS = {
  stock: "Stock", vente: "Ventes", salary: "Salaires",
  transport: "Transport", utilities: "Charges", other: "Autre",
};

const fontLink = document.createElement("link");
fontLink.rel = "stylesheet";
fontLink.href = "https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=DM+Mono:wght@300;400;500&family=Syne:wght@400;600;700;800&display=swap";
document.head.appendChild(fontLink);

export default function App() {
  const [input, setInput] = useState("");
  const [preview, setPreview] = useState(null);
  const [parsing, setParsing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [transactions, setTransactions] = useState([]);
  const [summary, setSummary] = useState(null);
  const [listening, setListening] = useState(false);
  const [toast, setToast] = useState(null);
  const [dark, setDark] = useState(true);
  const recognitionRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => { fetchAll(); }, []);

  async function fetchAll() {
    const [txRes, sumRes] = await Promise.all([
      fetch(`${API}/transactions?limit=30`),
      fetch(`${API}/summary`)
    ]);
    setTransactions(await txRes.json());
    setSummary(await sumRes.json());
  }

  function showToast(msg, type = "success") {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  }

  async function handleParse() {
    if (!input.trim()) return;
    setParsing(true); setPreview(null);
    try {
      const res = await fetch(`${API}/parse`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: input }),
      });
      if (!res.ok) throw new Error();
      setPreview(await res.json());
    } catch { showToast("Erreur lors de l'analyse. Réessayez.", "error"); }
    finally { setParsing(false); }
  }

  async function handleConfirm() {
    if (!preview) return;
    setSaving(true);
    try {
      await fetch(`${API}/transactions`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(preview),
      });
      setPreview(null); setInput(""); await fetchAll();
      showToast("Transaction enregistrée ✓");
    } catch { showToast("Erreur lors de l'enregistrement.", "error"); }
    finally { setSaving(false); }
  }

  async function handleDelete(id) {
    await fetch(`${API}/transactions/${id}`, { method: "DELETE" });
    await fetchAll(); showToast("Transaction supprimée.");
  }

  function toggleMic() {
    if (!("webkitSpeechRecognition" in window || "SpeechRecognition" in window)) {
      showToast("Micro non supporté sur ce navigateur.", "error"); return;
    }
    if (listening) { recognitionRef.current?.stop(); setListening(false); return; }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const rec = new SR();
    rec.lang = "fr-MA"; rec.continuous = false; rec.interimResults = false;
    rec.onresult = (e) => { setInput(e.results[0][0].transcript); setListening(false); };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recognitionRef.current = rec; rec.start(); setListening(true);
  }

  const pieData = summary?.by_category
    ?.filter(r => r.type === "expense")
    ?.map(r => ({ name: CATEGORY_LABELS[r.category] || r.category, value: r.total, color: CATEGORY_COLORS[r.category] || "#8b5cf6" })) || [];

  const dailyData = summary?.daily?.map(d => ({ date: d.date?.slice(5), income: d.income, expense: d.expense })) || [];

  const t = dark ? {
    bg: "#0d0f14", surface: "#161921", surface2: "#1e2330", border: "#2a2f3d",
    text: "#e8eaf0", muted: "#6b7280", tooltipBg: "#161921", tooltipBorder: "#2a2f3d",
    gridStroke: "#2a2f3d", tickFill: "#6b7280",
  } : {
    bg: "#f4f6f9", surface: "#ffffff", surface2: "#f0f2f5", border: "#dde1ea",
    text: "#1a1d27", muted: "#7a8099", tooltipBg: "#ffffff", tooltipBorder: "#dde1ea",
    gridStroke: "#e5e7ef", tickFill: "#9099b0",
  };

  return (
    <>
      <style>{`
        * { margin:0; padding:0; box-sizing:border-box; }
        body { background:${t.bg}; color:${t.text}; font-family:'Syne',sans-serif; min-height:100vh; transition:background 0.3s,color 0.3s; }
        .grain { position:fixed; inset:0; pointer-events:none; z-index:100; opacity:${dark?"0.03":"0.012"};
          background-image:url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E"); }
        .app { max-width:1400px; margin:0 auto; padding:32px 24px; }

        .header { margin-bottom:40px; display:flex; align-items:center; justify-content:space-between; }
        .header-title { font-family:'DM Serif Display',serif; font-size:2.8rem; line-height:1; color:${t.text}; display:flex; align-items:baseline; gap:3px; }
        .header-title .dot { color:#22c55e; }
        .header-sub { font-size:0.75rem; color:${t.muted}; letter-spacing:0.18em; text-transform:uppercase; margin-top:7px; font-family:'DM Mono',monospace; }

        .theme-toggle {
          background:${t.surface2}; border:1px solid ${t.border}; border-radius:50px;
          padding:8px 16px; display:flex; align-items:center; gap:8px;
          cursor:pointer; color:${t.muted}; font-family:'DM Mono',monospace; font-size:0.72rem;
          transition:all 0.2s; letter-spacing:0.1em; text-transform:uppercase;
        }
        .theme-toggle:hover { color:${t.text}; border-color:#22c55e; }

        .alert-bar {
          background:${dark?"linear-gradient(90deg,#7f1d1d,#991b1b)":"#fff1f2"};
          border:1px solid ${dark?"#dc2626":"#fca5a5"}; color:${dark?"#fca5a5":"#dc2626"};
          border-radius:10px; padding:12px 20px; display:flex; align-items:center; gap:10px;
          margin-bottom:28px; font-size:0.9rem; font-weight:600;
        }

        .grid { display:grid; grid-template-columns:420px 1fr; gap:24px; align-items:start; }
        @media(max-width:900px){ .grid { grid-template-columns:1fr; } }

        .card { background:${t.surface}; border:1px solid ${t.border}; border-radius:16px; padding:24px; transition:background 0.3s,border-color 0.3s; }
        .card-title { font-family:'DM Mono',monospace; font-size:0.7rem; letter-spacing:0.2em; text-transform:uppercase; color:${t.muted}; margin-bottom:20px; }

        .input-wrap { position:relative; margin-bottom:12px; }
        .tx-input {
          width:100%; background:${t.surface2}; border:1px solid ${t.border}; border-radius:12px;
          padding:16px 56px 16px 18px; color:${t.text}; font-family:'Syne',sans-serif; font-size:1rem;
          resize:none; outline:none; transition:border-color 0.2s,background 0.3s; min-height:90px;
        }
        .tx-input:focus { border-color:#22c55e; }
        .tx-input::placeholder { color:${t.muted}; }
        .mic-btn { position:absolute; right:12px; top:12px; background:none; border:none; cursor:pointer; color:${t.muted}; transition:color 0.2s; padding:4px; }
        .mic-btn:hover { color:${t.text}; }
        .mic-btn.active { color:#f43f5e; animation:blink 1s infinite; }
        @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0.4} }

        .parse-btn {
          width:100%;
          background:linear-gradient(135deg,#16a34a,#22c55e);
          color:#fff; border:none; border-radius:12px; padding:14px;
          font-family:'Syne',sans-serif; font-size:0.95rem; font-weight:700;
          cursor:pointer; display:flex; align-items:center; justify-content:center; gap:8px;
          transition:opacity 0.2s,transform 0.1s,box-shadow 0.2s;
          letter-spacing:0.05em;
          box-shadow:0 4px 20px rgba(34,197,94,0.3);
        }
        .parse-btn:hover:not(:disabled) { opacity:0.92; transform:translateY(-1px); box-shadow:0 6px 28px rgba(34,197,94,0.4); }
        .parse-btn:disabled { opacity:0.4; cursor:not-allowed; transform:none; box-shadow:none; }

        .preview { margin-top:20px; background:${t.surface2}; border:1px solid ${t.border}; border-radius:12px; padding:18px; animation:slideUp 0.25s ease; }
        @keyframes slideUp { from{opacity:0;transform:translateY(10px)} to{opacity:1;transform:translateY(0)} }
        .preview-header { display:flex; align-items:center; justify-content:space-between; margin-bottom:14px; }
        .preview-label { font-family:'DM Mono',monospace; font-size:0.7rem; letter-spacing:0.15em; text-transform:uppercase; color:${t.muted}; }
        .confidence { font-family:'DM Mono',monospace; font-size:0.75rem; }
        .confidence.high { color:#22c55e; }
        .confidence.low { color:#f43f5e; }
        .preview-type { display:inline-flex; align-items:center; gap:6px; padding:4px 12px; border-radius:20px; font-size:0.8rem; font-weight:700; font-family:'DM Mono',monospace; text-transform:uppercase; letter-spacing:0.1em; margin-bottom:14px; }
        .preview-type.income { background:${dark?"#064e3b":"#dcfce7"}; color:#10b981; }
        .preview-type.expense { background:${dark?"#4c0519":"#ffe4e6"}; color:#f43f5e; }
        .preview-row { display:flex; justify-content:space-between; align-items:center; padding:6px 0; border-bottom:1px solid ${t.border}; }
        .preview-row:last-of-type { border-bottom:none; }
        .preview-key { font-size:0.8rem; color:${t.muted}; font-family:'DM Mono',monospace; }
        .preview-val { font-size:0.9rem; font-weight:600; color:${t.text}; }
        .preview-amount { font-size:1.4rem; font-family:'DM Serif Display',serif; }
        .preview-actions { display:flex; gap:10px; margin-top:16px; }
        .btn-confirm { flex:1; background:#16a34a; color:#fff; border:none; border-radius:10px; padding:12px; font-family:'Syne',sans-serif; font-weight:700; cursor:pointer; display:flex; align-items:center; justify-content:center; gap:6px; transition:opacity 0.2s; }
        .btn-confirm:hover { opacity:0.85; }
        .btn-reject { flex:1; background:${t.surface}; color:${t.muted}; border:1px solid ${t.border}; border-radius:10px; padding:12px; font-family:'Syne',sans-serif; font-weight:600; cursor:pointer; display:flex; align-items:center; justify-content:center; gap:6px; transition:all 0.2s; }
        .btn-reject:hover { color:#f43f5e; border-color:#f43f5e; }

        .stats-row { display:grid; grid-template-columns:repeat(3,1fr); gap:14px; margin-bottom:24px; }
        .stat-card { background:${t.surface}; border:1px solid ${t.border}; border-radius:14px; padding:18px; transition:background 0.3s; }
        .stat-label { font-family:'DM Mono',monospace; font-size:0.65rem; letter-spacing:0.2em; text-transform:uppercase; color:${t.muted}; margin-bottom:8px; }
        .stat-value { font-family:'DM Serif Display',serif; font-size:1.7rem; line-height:1; }
        .stat-value.income { color:#10b981; }
        .stat-value.expense { color:#f43f5e; }
        .stat-value.net.positive { color:#22c55e; }
        .stat-value.net.negative { color:#f43f5e; }
        .stat-icon { float:right; margin-top:-4px; opacity:0.4; }

        .charts-row { display:grid; grid-template-columns:1fr 1.6fr; gap:14px; margin-bottom:24px; }
        @media(max-width:700px){ .charts-row{grid-template-columns:1fr} .stats-row{grid-template-columns:1fr 1fr} }

        .tx-list { display:flex; flex-direction:column; gap:8px; max-height:320px; overflow-y:auto; }
        .tx-list::-webkit-scrollbar { width:4px; }
        .tx-list::-webkit-scrollbar-track { background:${t.surface2}; }
        .tx-list::-webkit-scrollbar-thumb { background:${t.border}; border-radius:2px; }
        .tx-item { display:flex; align-items:center; gap:12px; background:${t.surface2}; border:1px solid ${t.border}; border-radius:10px; padding:12px 14px; transition:border-color 0.15s; }
        .tx-item:hover { border-color:#22c55e44; }
        .tx-dot { width:10px; height:10px; border-radius:50%; flex-shrink:0; }
        .tx-desc { flex:1; font-size:0.9rem; color:${t.text}; }
        .tx-cat { font-size:0.7rem; color:${t.muted}; font-family:'DM Mono',monospace; margin-top:2px; }
        .tx-amount { font-family:'DM Mono',monospace; font-weight:500; font-size:0.95rem; }
        .tx-amount.income { color:#10b981; }
        .tx-amount.expense { color:#f43f5e; }
        .tx-delete { background:none; border:none; cursor:pointer; color:${t.border}; transition:color 0.15s; padding:2px; }
        .tx-delete:hover { color:#f43f5e; }
        .pie-tooltip { background:${t.surface2}; border:1px solid ${t.border}; border-radius:8px; padding:8px 12px; font-family:'DM Mono',monospace; font-size:0.8rem; color:${t.text}; }
        .empty { text-align:center; color:${t.muted}; font-family:'DM Mono',monospace; font-size:0.8rem; padding:32px 0; }

        .toast { position:fixed; bottom:24px; right:24px; z-index:999; padding:12px 20px; border-radius:12px; font-size:0.85rem; font-weight:600; animation:toastIn 0.3s ease; display:flex; align-items:center; gap:8px; }
        .toast.success { background:${dark?"#064e3b":"#dcfce7"}; border:1px solid #22c55e; color:#16a34a; }
        .toast.error { background:${dark?"#4c0519":"#ffe4e6"}; border:1px solid #f43f5e; color:#f43f5e; }
        @keyframes toastIn { from{opacity:0;transform:translateY(10px)} to{opacity:1;transform:translateY(0)} }
        .spin { animation:spin 1s linear infinite; }
        @keyframes spin { to{transform:rotate(360deg)} }
      `}</style>

      <div className="grain" />
      <div className="app">

        <div className="header">
          <div>
            <div className="header-title">Hisabi<span className="dot">.</span></div>
            <div className="header-sub">Comptabilité intelligente · حسابي ديالك</div>
          </div>
          <button className="theme-toggle" onClick={() => setDark(!dark)}>
            {dark ? <Sun size={14} /> : <Moon size={14} />}
            {dark ? "Mode clair" : "Mode sombre"}
          </button>
        </div>

        {summary?.low_balance_alert && (
          <div className="alert-bar">
            <AlertTriangle size={18} />
            Solde net bas — moins de 1 000 DH. Vérifiez vos dépenses.
          </div>
        )}

        <div className="grid">
          {/* LEFT */}
          <div>
            <div className="card">
              <div className="card-title">📝 Nouvelle transaction</div>
              <div className="input-wrap">
                <textarea
                  ref={inputRef} className="tx-input"
                  placeholder={"Tapez en Darija ou français...\n\"bght 3 sardines b 230 DH\"\n\"vendu 10 kg tomates à 45 DH\""}
                  value={input} onChange={e => setInput(e.target.value)}
                  onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleParse(); } }}
                />
                <button className={`mic-btn ${listening ? "active" : ""}`} onClick={toggleMic}>
                  {listening ? <MicOff size={18} /> : <Mic size={18} />}
                </button>
              </div>
              <button className="parse-btn" onClick={handleParse} disabled={parsing || !input.trim()}>
                {parsing ? <><Loader2 size={16} className="spin" /> Analyse en cours...</> : <><Send size={16} /> Analyser</>}
              </button>

              {preview && (
                <div className="preview">
                  <div className="preview-header">
                    <span className="preview-label">Résultat IA</span>
                    <span className={`confidence ${preview.confidence >= 80 ? "high" : "low"}`}>Confiance: {preview.confidence}%</span>
                  </div>
                  <div className={`preview-type ${preview.type}`}>
                    {preview.type === "income" ? <><TrendingUp size={13} /> Revenu</> : <><TrendingDown size={13} /> Dépense</>}
                  </div>
                  <div className="preview-row">
                    <span className="preview-key">Montant</span>
                    <span className="preview-val preview-amount">{preview.amount.toLocaleString()} DH</span>
                  </div>
                  <div className="preview-row">
                    <span className="preview-key">Catégorie</span>
                    <span className="preview-val" style={{ color: CATEGORY_COLORS[preview.category] }}>{CATEGORY_LABELS[preview.category] || preview.category}</span>
                  </div>
                  <div className="preview-row">
                    <span className="preview-key">Description</span>
                    <span className="preview-val">{preview.description}</span>
                  </div>
                  <div className="preview-actions">
                    <button className="btn-confirm" onClick={handleConfirm} disabled={saving}>
                      {saving ? <Loader2 size={15} className="spin" /> : <CheckCircle size={15} />} Confirmer
                    </button>
                    <button className="btn-reject" onClick={() => { setPreview(null); setInput(""); }}>
                      <XCircle size={15} /> Annuler
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT */}
          <div>
            <div className="stats-row">
              <div className="stat-card">
                <div className="stat-label">Revenus</div>
                <TrendingUp size={16} className="stat-icon" color="#10b981" />
                <div className="stat-value income">{(summary?.total_income||0).toLocaleString()}<span style={{fontSize:"0.9rem",marginLeft:4}}>DH</span></div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Dépenses</div>
                <TrendingDown size={16} className="stat-icon" color="#f43f5e" />
                <div className="stat-value expense">{(summary?.total_expense||0).toLocaleString()}<span style={{fontSize:"0.9rem",marginLeft:4}}>DH</span></div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Solde net</div>
                <Wallet size={16} className="stat-icon" color="#22c55e" />
                <div className={`stat-value net ${(summary?.net||0)>=0?"positive":"negative"}`}>
                  {(summary?.net||0)>=0?"+":""}{(summary?.net||0).toLocaleString()}<span style={{fontSize:"0.9rem",marginLeft:4}}>DH</span>
                </div>
              </div>
            </div>

            <div className="charts-row">
              <div className="card">
                <div className="card-title">📊 Dépenses par catégorie</div>
                {pieData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={180}>
                    <PieChart>
                      <Pie data={pieData} cx="50%" cy="50%" innerRadius={45} outerRadius={75} paddingAngle={3} dataKey="value">
                        {pieData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                      </Pie>
                      <Tooltip content={({ active, payload }) =>
                        active && payload?.length ? (
                          <div className="pie-tooltip">
                            <div style={{ color: payload[0].payload.color }}>{payload[0].name}</div>
                            <div>{payload[0].value.toLocaleString()} DH</div>
                          </div>
                        ) : null} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : <div className="empty">Aucune donnée</div>}
                <div style={{ display:"flex", flexWrap:"wrap", gap:"8px", marginTop:8 }}>
                  {pieData.map(d => (
                    <div key={d.name} style={{ display:"flex", alignItems:"center", gap:5, fontSize:"0.72rem", color:t.muted, fontFamily:"DM Mono,monospace" }}>
                      <div style={{ width:8, height:8, borderRadius:"50%", background:d.color }} />{d.name}
                    </div>
                  ))}
                </div>
              </div>

              <div className="card">
                <div className="card-title">📈 Flux de trésorerie</div>
                {dailyData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={180}>
                    <AreaChart data={dailyData} margin={{ top:5, right:5, left:-20, bottom:0 }}>
                      <defs>
                        <linearGradient id="gIncome" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/><stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                        </linearGradient>
                        <linearGradient id="gExpense" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.3}/><stop offset="95%" stopColor="#f43f5e" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke={t.gridStroke} />
                      <XAxis dataKey="date" tick={{ fill:t.tickFill, fontSize:11, fontFamily:"DM Mono" }} />
                      <YAxis tick={{ fill:t.tickFill, fontSize:11, fontFamily:"DM Mono" }} />
                      <Tooltip contentStyle={{ background:t.tooltipBg, border:`1px solid ${t.tooltipBorder}`, borderRadius:8, fontFamily:"DM Mono", fontSize:12, color:t.text }} />
                      <Area type="monotone" dataKey="income" stroke="#10b981" fill="url(#gIncome)" strokeWidth={2} name="Revenus" />
                      <Area type="monotone" dataKey="expense" stroke="#f43f5e" fill="url(#gExpense)" strokeWidth={2} name="Dépenses" />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : <div className="empty">Ajoutez des transactions pour voir le graphique</div>}
              </div>
            </div>

            <div className="card">
              <div className="card-title">🧾 Transactions récentes</div>
              {transactions.length === 0 ? (
                <div className="empty">Aucune transaction enregistrée</div>
              ) : (
                <div className="tx-list">
                  {transactions.map(tx => (
                    <div key={tx.id} className="tx-item">
                      <div className="tx-dot" style={{ background: tx.type==="income"?"#10b981":"#f43f5e" }} />
                      <div style={{ flex:1 }}>
                        <div className="tx-desc">{tx.description}</div>
                        <div className="tx-cat">{CATEGORY_LABELS[tx.category]||tx.category} · {tx.created_at?.slice(0,10)}</div>
                      </div>
                      <div className={`tx-amount ${tx.type}`}>{tx.type==="income"?"+":"-"}{tx.amount.toLocaleString()} DH</div>
                      <button className="tx-delete" onClick={() => handleDelete(tx.id)}><Trash2 size={14} /></button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {toast && (
        <div className={`toast ${toast.type}`}>
          {toast.type==="success" ? <CheckCircle size={15}/> : <AlertTriangle size={15}/>}
          {toast.msg}
        </div>
      )}
    </>
  );
}

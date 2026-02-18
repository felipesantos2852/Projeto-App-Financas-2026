
import React, { useState, useMemo } from 'react';
import { 
  LayoutDashboard, 
  History, 
  BrainCircuit, 
  Settings as SettingsIcon, 
  Plus, 
  X,
  Clock,
  Trash2,
  TrendingDown,
  TrendingUp,
  Download,
  Upload,
  AlertTriangle,
  Edit2,
  Check,
  Users,
  User,
  Heart
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Cell, Tooltip } from 'recharts';
import { useFinance } from './hooks/useFinance';
import { AppTab, Transaction, TransactionType } from './types';
import { Card, Button } from './components/UI';
import { parseTransactionText, getCoachScolding } from './services/geminiService';

const App: React.FC = () => {
  const { 
    transactions, 
    settings, 
    addTransaction, 
    deleteTransaction, 
    updateSettings,
    addCategory,
    removeCategory,
    renameCategory,
    exportData, 
    importData 
  } = useFinance();
  
  const [activeTab, setActiveTab] = useState<AppTab>(AppTab.DASHBOARD);
  const [showInput, setShowInput] = useState(false);
  const [aiInput, setAiInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [scolding, setScolding] = useState<string | null>(null);
  const [newCatName, setNewCatName] = useState('');
  const [editingCat, setEditingCat] = useState<{old: string, new: string} | null>(null);
  const [isJointInput, setIsJointInput] = useState(false);

  // --- Calculations ---
  const currentMonth = new Date().getMonth();
  const monthTransactions = useMemo(() => 
    transactions.filter(t => new Date(t.date).getMonth() === currentMonth), 
  [transactions, currentMonth]);

  const stats = useMemo(() => {
    const totals = monthTransactions.reduce((acc, t) => {
      // Logic for couple mode: If joint, user is responsible for 50% of the cost impact in their personal stats?
      // For now, let's keep it simple: we track the total, but flag it.
      if (t.type === 'Essencial') acc.essential += t.amount;
      if (t.type === 'Supérfluo') acc.superfluous += t.amount;
      if (t.type === 'Renda') acc.income += t.amount;
      if (t.isJoint) acc.jointTotal += t.amount;
      return acc;
    }, { essential: 0, superfluous: 0, income: 0, jointTotal: 0 });

    const totalSpent = totals.essential + totals.superfluous;
    const hoursWasted = settings.hourlyRate > 0 ? totals.superfluous / settings.hourlyRate : 0;
    
    return { ...totals, totalSpent, hoursWasted };
  }, [monthTransactions, settings.hourlyRate]);

  const dailyChartData = useMemo(() => {
    const days = 7;
    const data = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      const dayTotal = transactions
        .filter(t => t.date.startsWith(dateStr) && t.type !== 'Renda')
        .reduce((sum, t) => sum + t.amount, 0);
      data.push({ name: d.getDate(), amount: dayTotal });
    }
    return data;
  }, [transactions]);

  // --- Handlers ---
  const handleAISubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiInput.trim()) return;
    setIsProcessing(true);
    try {
      const data = await parseTransactionText(aiInput, settings.categories);
      if (data.amount && data.description) {
        addTransaction({
          amount: data.amount,
          description: data.description,
          category: data.category || 'Outros',
          type: (data.type as TransactionType) || 'Supérfluo',
          // Prioritize manual toggle if couple mode is on, else use IA guess
          isJoint: settings.isCoupleMode ? (isJointInput || !!data.isJoint) : false
        });
        setAiInput('');
        setIsJointInput(false);
        setShowInput(false);
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const handleAskCoach = async () => {
    setIsProcessing(true);
    const msg = await getCoachScolding(monthTransactions, settings);
    setScolding(msg);
    setIsProcessing(false);
  };

  const handleAddCategory = () => {
    if (newCatName.trim()) {
      addCategory(newCatName);
      setNewCatName('');
    }
  };

  const handleRenameCategory = () => {
    if (editingCat && editingCat.new.trim()) {
      renameCategory(editingCat.old, editingCat.new);
      setEditingCat(null);
    }
  };

  // --- Views ---
  if (!settings.onboarded) {
    return (
      <div className="min-h-screen p-8 flex flex-col justify-center bg-slate-950">
        <div className="mb-10 text-center">
          <div className="w-20 h-20 bg-emerald-500/20 text-emerald-500 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-2xl border border-emerald-500/30">
            <BrainCircuit size={40} />
          </div>
          <h1 className="text-3xl font-bold tracking-tight">AI Guard <span className="text-emerald-500">2026</span></h1>
          <p className="text-slate-400 mt-2">Configurando seu protocolo de austeridade.</p>
        </div>
        
        <div className="space-y-6">
          <div className="space-y-4">
            <div>
              <label className="text-xs text-slate-500 uppercase font-bold block mb-2">Nome do Agente</label>
              <input 
                type="text" 
                className="w-full bg-slate-900 border border-slate-800 rounded-2xl p-4 text-white focus:ring-2 ring-emerald-500/20"
                placeholder="Ex: João"
                value={settings.name}
                onChange={e => updateSettings({...settings, name: e.target.value})}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-slate-500 uppercase font-bold block mb-2">Meta Poupança</label>
                <input 
                  type="number" 
                  className="w-full bg-slate-900 border border-slate-800 rounded-2xl p-4 text-white"
                  placeholder="R$ 1500"
                  onChange={e => updateSettings({...settings, savingsGoal: Number(e.target.value)})}
                />
              </div>
              <div>
                <label className="text-xs text-slate-500 uppercase font-bold block mb-2">Hora de Suor (R$)</label>
                <input 
                  type="number" 
                  className="w-full bg-slate-900 border border-slate-800 rounded-2xl p-4 text-white"
                  placeholder="R$ 50"
                  onChange={e => updateSettings({...settings, hourlyRate: Number(e.target.value)})}
                />
              </div>
            </div>
          </div>
          <Button full onClick={() => updateSettings({...settings, onboarded: true})}>
            Ativar Protocolo
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-32 pt-6 px-4 bg-slate-950 max-w-md mx-auto relative overflow-x-hidden">
      
      {/* Header */}
      <div className="flex justify-between items-center mb-8 px-2">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-emerald-500 rounded-xl flex items-center justify-center text-slate-950 font-bold shadow-lg shadow-emerald-500/20">
            {settings.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <h2 className="text-slate-500 text-[10px] uppercase font-bold tracking-widest">Protocolo 2026</h2>
            <h1 className="text-lg font-bold">Guardião {settings.name}</h1>
          </div>
        </div>
        <div className="flex items-center gap-2 bg-emerald-500/10 text-emerald-500 px-3 py-1.5 rounded-full text-[10px] font-black tracking-tighter border border-emerald-500/20">
          <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping" />
          IA ATIVA
        </div>
      </div>

      {activeTab === AppTab.DASHBOARD && (
        <div className="space-y-6 animate-in fade-in duration-500">
          <Card className="bg-gradient-to-br from-slate-900 to-slate-950 border-emerald-500/10 relative overflow-hidden">
            <div className="relative z-10">
              <span className="text-[10px] text-slate-500 uppercase font-black tracking-widest">Faturamento Esperado</span>
              <div className="text-4xl font-bold mt-1 text-slate-100">R$ {settings.monthlyIncome.toLocaleString('pt-BR')}</div>
              <div className="flex gap-6 mt-6">
                <div>
                  <div className="text-[10px] text-slate-500 uppercase font-bold mb-1">Essencial</div>
                  <div className="text-lg font-bold text-blue-400">R$ {stats.essential.toLocaleString('pt-BR')}</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500 uppercase font-bold mb-1">Supérfluo</div>
                  <div className="text-lg font-bold text-red-500">R$ {stats.superfluous.toLocaleString('pt-BR')}</div>
                </div>
              </div>
            </div>
            <div className="absolute -top-4 -right-4 text-slate-900/40">
              <TrendingUp size={120} strokeWidth={1} />
            </div>
          </Card>

          {/* Modo Casal Banner */}
          {settings.isCoupleMode && (
            <Card className="bg-emerald-500/5 border-emerald-500/20 py-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Heart size={16} className="text-emerald-500" fill="currentColor" />
                <span className="text-xs font-bold text-emerald-200 uppercase tracking-tighter">Gastos em Conjunto</span>
              </div>
              <span className="text-sm font-black text-white">R$ {stats.jointTotal.toLocaleString('pt-BR')}</span>
            </Card>
          )}

          {/* Choque de Realidade */}
          <Card className="border-red-500/20 bg-red-500/5 shadow-2xl shadow-red-500/5">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2.5 bg-red-500/20 text-red-500 rounded-2xl">
                <Clock size={22} strokeWidth={2.5} />
              </div>
              <div>
                <h3 className="font-black text-red-500 text-sm uppercase tracking-tighter">Termômetro de Desperdício</h3>
                <p className="text-[10px] text-slate-500 font-medium">Tempo de vida irreperável perdido em 2026.</p>
              </div>
            </div>
            <div className="flex justify-between items-end">
              <div>
                <div className="text-3xl font-black text-slate-100">R$ {stats.superfluous.toFixed(0)}</div>
                <div className="text-[10px] text-red-400 font-bold flex items-center gap-1 mt-1 uppercase tracking-tighter">
                  <AlertTriangle size={12} strokeWidth={3} />
                  - {stats.hoursWasted.toFixed(1)}h de suor jogadas fora
                </div>
              </div>
              <div className="text-right">
                <div className="text-[10px] text-slate-500 uppercase font-bold mb-1">Custo Diário</div>
                <div className="font-mono text-slate-300 font-bold">R$ {(stats.totalSpent / (new Date().getDate())).toFixed(0)}</div>
              </div>
            </div>
          </Card>

          {/* Gráfico Diário */}
          <Card>
            <div className="flex justify-between items-center mb-6">
              <h3 className="font-black text-[10px] text-slate-500 uppercase tracking-widest">Fluxo Semanal</h3>
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-emerald-500" />
                <span className="text-[10px] text-slate-500 font-bold">SAUDÁVEL</span>
              </div>
            </div>
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dailyChartData}>
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#475569', fontSize: 10, fontWeight: 700}} />
                  <Tooltip 
                    cursor={{fill: 'rgba(255,255,255,0.03)'}} 
                    contentStyle={{backgroundColor: '#020617', border: '1px solid #1e293b', borderRadius: '16px', fontSize: '12px'}}
                  />
                  <Bar dataKey="amount" radius={[6, 6, 0, 0]}>
                    {dailyChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.amount > (settings.monthlyIncome / 30) ? '#ef4444' : '#10b981'} fillOpacity={0.8} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      )}

      {activeTab === AppTab.HISTORY && (
        <div className="space-y-4 animate-in slide-in-from-right-10 duration-500">
          <div className="flex justify-between items-center mb-2">
            <h2 className="text-xl font-black uppercase tracking-tighter">Extrato 2026</h2>
            <span className="text-[10px] font-bold text-slate-500">{monthTransactions.length} LANÇAMENTOS</span>
          </div>
          
          {transactions.length === 0 && (
            <div className="text-center py-20 border-2 border-dashed border-slate-900 rounded-3xl">
              <p className="text-slate-600 font-bold uppercase tracking-widest text-xs">Vazio. Adicione um gasto.</p>
            </div>
          )}
          
          {transactions.map(t => (
            <div key={t.id} className="bg-slate-900/30 p-4 rounded-3xl border border-slate-800/50 flex items-center justify-between group active:bg-slate-900/60 transition-colors">
              <div className="flex items-center gap-4">
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-inner ${
                  t.type === 'Renda' ? 'bg-emerald-500/10 text-emerald-500' : 
                  t.type === 'Supérfluo' ? 'bg-red-500/10 text-red-500' : 'bg-blue-500/10 text-blue-500'
                }`}>
                  {t.type === 'Renda' ? <TrendingUp size={20} /> : <TrendingDown size={20} />}
                </div>
                <div>
                  <div className="font-bold text-slate-200 flex items-center gap-2">
                    {t.description}
                    {t.isJoint && <Heart size={12} className="text-emerald-500" fill="currentColor" />}
                  </div>
                  <div className="text-[10px] text-slate-500 font-bold flex items-center gap-2 uppercase tracking-tighter">
                    {t.category} • {new Date(t.date).toLocaleDateString('pt-BR', {day:'2-digit', month:'short'})}
                    <span className="bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded-lg flex items-center gap-1">
                      <Clock size={8} /> {Math.ceil(t.amount / settings.hourlyRate)}h de suor
                    </span>
                  </div>
                </div>
              </div>
              <div className="text-right flex items-center gap-3">
                <div className={`font-black text-lg ${t.type === 'Renda' ? 'text-emerald-500' : 'text-slate-100'}`}>
                  {t.type !== 'Renda' ? '-' : '+'} R$ {t.amount.toFixed(0)}
                </div>
                <button 
                  onClick={() => deleteTransaction(t.id)}
                  className="p-2 text-slate-700 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {activeTab === AppTab.COACH && (
        <div className="space-y-6 animate-in zoom-in-95 duration-500">
          <div className="text-center py-6">
            <div className="w-28 h-28 bg-slate-900 rounded-[2.5rem] mx-auto flex items-center justify-center border-2 border-emerald-500/50 ai-glow relative">
              <BrainCircuit size={54} className="text-emerald-500" />
              <div className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 rounded-full border-4 border-slate-950 flex items-center justify-center">
                <div className="w-1.5 h-1.5 bg-white rounded-full" />
              </div>
            </div>
            <h2 className="text-2xl font-black mt-6 tracking-tighter uppercase">AI COACH GUARD</h2>
            <p className="text-slate-500 text-xs font-bold uppercase tracking-widest mt-1">Análise Comportamental 2026</p>
          </div>

          <Card className="min-h-[160px] flex items-center justify-center text-center p-8 bg-slate-900/80 border-emerald-500/20 relative">
            {isProcessing ? (
              <div className="flex flex-col items-center gap-3">
                <div className="w-8 h-8 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin" />
                <span className="text-[10px] font-black uppercase tracking-widest text-emerald-500">Calculando dano...</span>
              </div>
            ) : scolding ? (
              <div className="space-y-3">
                <p className="text-slate-200 text-sm leading-relaxed italic font-medium">"{scolding}"</p>
                <div className="h-0.5 w-12 bg-emerald-500/30 mx-auto" />
              </div>
            ) : (
              <p className="text-slate-500 text-xs font-bold uppercase tracking-widest">O Coach está te observando. Peça a verdade.</p>
            )}
          </Card>

          <Button full onClick={handleAskCoach} disabled={isProcessing}>
            EXIGIR FEEDBACK REAL
          </Button>

          <div className="grid grid-cols-2 gap-4">
            <Card className="text-center py-4 border-slate-800/50">
              <div className="text-[10px] text-slate-500 font-black uppercase mb-1">Austeridade</div>
              <div className="text-2xl font-black text-emerald-500">8.4/10</div>
            </Card>
            <Card className="text-center py-4 border-slate-800/50">
              <div className="text-[10px] text-slate-500 font-black uppercase mb-1">Meta Acúmulo</div>
              <div className="text-2xl font-black text-blue-500">+12%</div>
            </Card>
          </div>
        </div>
      )}

      {activeTab === AppTab.SETTINGS && (
        <div className="space-y-6 animate-in fade-in duration-500">
          <h2 className="text-xl font-black uppercase tracking-tighter px-2">Configurações Base</h2>
          
          <div className="space-y-4">
            <Card className="p-0 border-none bg-transparent space-y-4">
              <div>
                <label className="text-[10px] text-slate-500 uppercase font-black tracking-widest block mb-2 px-1">Renda Fixa Mensal</label>
                <input 
                  type="number" 
                  className="w-full bg-slate-900 border border-slate-800 rounded-2xl p-4 text-white font-bold"
                  value={settings.monthlyIncome}
                  onChange={e => updateSettings({...settings, monthlyIncome: Number(e.target.value)})}
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-500 uppercase font-black tracking-widest block mb-2 px-1">Valor da Hora (Suor)</label>
                <input 
                  type="number" 
                  className="w-full bg-slate-900 border border-slate-800 rounded-2xl p-4 text-white font-bold"
                  value={settings.hourlyRate}
                  onChange={e => updateSettings({...settings, hourlyRate: Number(e.target.value)})}
                />
              </div>
              
              <div className="flex items-center justify-between bg-slate-900/50 p-5 rounded-3xl border border-slate-800">
                <div className="flex items-center gap-3">
                  <Heart size={20} className={settings.isCoupleMode ? 'text-emerald-500' : 'text-slate-600'} />
                  <div>
                    <div className="font-bold text-sm">Modo Casal</div>
                    <div className="text-[10px] text-slate-500 font-bold uppercase tracking-tighter">Gerenciar gastos em conjunto</div>
                  </div>
                </div>
                <button 
                  onClick={() => updateSettings({...settings, isCoupleMode: !settings.isCoupleMode})}
                  className={`w-14 h-7 rounded-full transition-all flex items-center px-1 ${settings.isCoupleMode ? 'bg-emerald-600' : 'bg-slate-800'}`}
                >
                  <div className={`w-5 h-5 bg-white rounded-full transition-transform shadow-lg ${settings.isCoupleMode ? 'translate-x-7' : 'translate-x-0'}`} />
                </button>
              </div>
            </Card>

            <div>
              <label className="text-[10px] text-slate-500 uppercase font-black tracking-widest block mb-2 px-1">Categorias do Agente</label>
              <div className="bg-slate-900/50 border border-slate-800 rounded-3xl p-5 space-y-4">
                <div className="flex gap-2">
                  <input 
                    type="text"
                    className="flex-1 bg-slate-800 border border-slate-700 rounded-2xl px-4 py-3 text-sm text-white focus:border-emerald-500 outline-none transition-colors"
                    placeholder="Nova..."
                    value={newCatName}
                    onChange={e => setNewCatName(e.target.value)}
                  />
                  <button onClick={handleAddCategory} className="p-3 bg-emerald-600 text-slate-950 rounded-2xl active:scale-95 shadow-lg shadow-emerald-500/10">
                    <Plus size={22} strokeWidth={3} />
                  </button>
                </div>
                
                <div className="flex flex-wrap gap-2">
                  {settings.categories.map(cat => (
                    <div key={cat} className="group relative flex items-center bg-slate-800/80 border border-slate-700 rounded-2xl px-3.5 py-2 text-[10px] font-bold uppercase tracking-tighter text-slate-300">
                      {editingCat?.old === cat ? (
                        <div className="flex items-center gap-2">
                          <input 
                            autoFocus
                            className="bg-transparent border-none text-white w-20 outline-none"
                            value={editingCat.new}
                            onChange={e => setEditingCat({...editingCat, new: e.target.value})}
                          />
                          <button onClick={handleRenameCategory} className="text-emerald-500"><Check size={14} strokeWidth={3} /></button>
                        </div>
                      ) : (
                        <>
                          <span className="mr-6">{cat}</span>
                          <div className="absolute right-1.5 flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button onClick={() => setEditingCat({old: cat, new: cat})} className="text-slate-400 hover:text-blue-400">
                              <Edit2 size={12} strokeWidth={2.5} />
                            </button>
                            <button onClick={() => removeCategory(cat)} className="text-slate-400 hover:text-red-400">
                              <Trash2 size={12} strokeWidth={2.5} />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="pt-6 grid grid-cols-2 gap-3">
            <Button variant="secondary" onClick={exportData}>
              <div className="flex flex-col items-center gap-1">
                <Download size={20} /> <span className="text-[10px] font-black uppercase">Exportar</span>
              </div>
            </Button>
            <label className="block">
              <div className="bg-slate-800 hover:bg-slate-700 text-slate-200 py-3.5 rounded-2xl font-black uppercase text-[10px] transition-all active:scale-95 text-center cursor-pointer flex flex-col items-center gap-1 border border-slate-700">
                <Upload size={20} /> Importar
              </div>
              <input type="file" className="hidden" accept=".json" onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    const reader = new FileReader();
                    reader.onload = (ev) => {
                      if (importData(ev.target?.result as string)) alert("Dados restaurados.");
                    };
                    reader.readAsText(file);
                  }
                }}
              />
            </label>
          </div>
        </div>
      )}

      {/* Floating Modal Input */}
      {showInput && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-slate-950/90 backdrop-blur-xl animate-in fade-in duration-300">
          <Card className="w-full max-w-md animate-in slide-in-from-bottom-12 duration-500 shadow-2xl border-emerald-500/20">
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <h3 className="text-lg font-black uppercase tracking-tighter">INPUT INTELIGENTE</h3>
              </div>
              <button onClick={() => { setShowInput(false); setIsJointInput(false); }} className="p-2 text-slate-600 hover:text-slate-300"><X size={28} /></button>
            </div>
            
            <form onSubmit={handleAISubmit} className="space-y-4">
              <div className="relative group">
                <textarea
                  autoFocus
                  className="w-full bg-slate-800/50 border-2 border-slate-700 focus:border-emerald-500/50 rounded-[2rem] p-6 h-40 resize-none transition-all outline-none font-medium text-slate-100"
                  placeholder='Ex: "Gastei 50 reais jantando com ela hoje no outback"'
                  value={aiInput}
                  onChange={e => setAiInput(e.target.value)}
                />
                <div className="absolute bottom-4 right-6 text-[8px] text-slate-600 uppercase font-black bg-slate-900 border border-slate-800 px-2 py-1 rounded-full group-focus-within:border-emerald-500/30">
                  IA ENGINE V3
                </div>
              </div>

              {/* Modo Casal Toggle in Input */}
              {settings.isCoupleMode && (
                <div 
                  onClick={() => setIsJointInput(!isJointInput)}
                  className={`flex items-center justify-between p-4 rounded-2xl border transition-all cursor-pointer ${
                    isJointInput ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-slate-900 border-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Heart size={18} className={isJointInput ? 'text-emerald-500' : 'text-slate-600'} fill={isJointInput ? 'currentColor' : 'none'} />
                    <span className={`text-xs font-black uppercase tracking-tighter ${isJointInput ? 'text-emerald-400' : 'text-slate-500'}`}>
                      Gasto em Conjunto?
                    </span>
                  </div>
                  <div className={`w-10 h-5 rounded-full flex items-center px-1 transition-colors ${isJointInput ? 'bg-emerald-600' : 'bg-slate-800'}`}>
                    <div className={`w-3 h-3 bg-white rounded-full transition-transform ${isJointInput ? 'translate-x-5' : 'translate-x-0'}`} />
                  </div>
                </div>
              )}
              
              <Button full disabled={isProcessing || !aiInput.trim()}>
                {isProcessing ? (
                  <div className="flex items-center justify-center gap-2">
                    <div className="w-4 h-4 border-2 border-slate-950/20 border-t-slate-950 rounded-full animate-spin" />
                    <span>PROCESSANDO...</span>
                  </div>
                ) : 'VALIDAR LANÇAMENTO'}
              </Button>
              <p className="text-[10px] text-center text-slate-600 font-bold uppercase tracking-widest">
                A IA detectará automaticamente o valor e a categoria.
              </p>
            </form>
          </Card>
        </div>
      )}

      {/* Navigation Tab Bar */}
      <nav className="fixed bottom-0 left-0 right-0 glass px-6 py-4 flex justify-between items-center z-40 max-w-md mx-auto rounded-t-[2.5rem]">
        <button 
          onClick={() => setActiveTab(AppTab.DASHBOARD)}
          className={`flex flex-col items-center gap-1.5 transition-all ${activeTab === AppTab.DASHBOARD ? 'text-emerald-500 scale-110' : 'text-slate-600 hover:text-slate-400'}`}
        >
          <LayoutDashboard size={20} strokeWidth={activeTab === AppTab.DASHBOARD ? 3 : 2} />
          <span className="text-[9px] font-black uppercase tracking-widest">Dash</span>
        </button>
        <button 
          onClick={() => setActiveTab(AppTab.HISTORY)}
          className={`flex flex-col items-center gap-1.5 transition-all ${activeTab === AppTab.HISTORY ? 'text-emerald-500 scale-110' : 'text-slate-600 hover:text-slate-400'}`}
        >
          <History size={20} strokeWidth={activeTab === AppTab.HISTORY ? 3 : 2} />
          <span className="text-[9px] font-black uppercase tracking-widest">Extrato</span>
        </button>

        {/* FAB */}
        <div className="relative -top-10 group">
          <div className="absolute -inset-2 bg-emerald-500/20 rounded-full blur-xl group-active:blur-md transition-all" />
          <button 
            onClick={() => { setIsJointInput(false); setShowInput(true); }}
            className="w-16 h-16 bg-emerald-500 text-slate-950 rounded-[1.75rem] flex items-center justify-center shadow-xl shadow-emerald-500/30 active:scale-90 active:rotate-90 transition-all border-4 border-slate-950 relative z-10"
          >
            <Plus size={32} strokeWidth={4} />
          </button>
        </div>

        <button 
          onClick={() => setActiveTab(AppTab.COACH)}
          className={`flex flex-col items-center gap-1.5 transition-all ${activeTab === AppTab.COACH ? 'text-emerald-500 scale-110' : 'text-slate-600 hover:text-slate-400'}`}
        >
          <BrainCircuit size={20} strokeWidth={activeTab === AppTab.COACH ? 3 : 2} />
          <span className="text-[9px] font-black uppercase tracking-widest">IA Coach</span>
        </button>
        <button 
          onClick={() => setActiveTab(AppTab.SETTINGS)}
          className={`flex flex-col items-center gap-1.5 transition-all ${activeTab === AppTab.SETTINGS ? 'text-emerald-500 scale-110' : 'text-slate-600 hover:text-slate-400'}`}
        >
          <SettingsIcon size={20} strokeWidth={activeTab === AppTab.SETTINGS ? 3 : 2} />
          <span className="text-[9px] font-black uppercase tracking-widest">Ajustes</span>
        </button>
      </nav>
    </div>
  );
};

export default App;

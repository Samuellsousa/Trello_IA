'use client';

import React, { useState } from 'react';
import { 
  Headphones, 
  X, 
  Loader2, 
  Check, 
  ShieldAlert, 
  Globe, 
  Layers, 
  User, 
  Clock, 
  CheckCircle2,
  AlertTriangle,
  Sparkles
} from 'lucide-react';
import { Column } from '@/core/domain/entities/column.entity';
import { CardEnvironment, CardLayer, CardType, PriorityLevel } from '@/core/domain/entities/card.entity';

interface TicketIngestionModalProps {
  isOpen: boolean;
  onClose: () => void;
  columns: Column[];
  onCardCreated: () => void;
  boardId?: string;
}

export function TicketIngestionModal({
  isOpen,
  onClose,
  columns,
  onCardCreated,
  boardId = 'board-default',
}: TicketIngestionModalProps) {
  const [prompt, setPrompt] = useState('');
  const [requester, setRequester] = useState('');
  const [targetColumnId, setTargetColumnId] = useState(columns[0]?.id || '');
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  // Campos editáveis no preview
  const [selectedEnv, setSelectedEnv] = useState<CardEnvironment>('PROD');
  const [selectedLayer, setSelectedLayer] = useState<CardLayer>('BACKEND');
  const [selectedPriority, setSelectedPriority] = useState<PriorityLevel>('urgent');

  if (!isOpen) return null;

  const handleProcessTicket = async () => {
    if (!prompt.trim()) return;
    setLoading(true);
    setError(null);

    const fullPrompt = requester.trim() 
      ? `Chamado de: ${requester.trim()}\n${prompt}`
      : prompt;

    try {
      const res = await fetch('/api/ai/prompt-to-card', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: fullPrompt,
          boardId,
          targetColumnId,
          autoCreate: false,
          isTicket: true,
        }),
      });

      if (!res.ok) {
        throw new Error('Falha ao processar o chamado com a IA');
      }

      const data = await res.json();
      setPreview(data.preview);
      if (data.preview) {
        setSelectedEnv(data.preview.environment || 'PROD');
        setSelectedLayer(data.preview.layer || 'BACKEND');
        setSelectedPriority(data.preview.priority || 'urgent');
      }
    } catch (err: any) {
      setError(err.message || 'Erro ao processar chamado');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmCreate = async () => {
    if (!preview) return;
    setLoading(true);
    try {
      const res = await fetch('/api/cards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          boardId,
          columnId: targetColumnId || columns[0]?.id,
          title: preview.title,
          description: preview.description,
          priority: selectedPriority,
          environment: selectedEnv,
          layer: selectedLayer,
          type: 'CHAMADO' as CardType,
          requester: requester.trim() || preview.requester || 'Cliente / Suporte',
          slaHours: preview.slaHours || (selectedEnv === 'PROD' ? 2 : 8),
          tags: Array.from(new Set([...(preview.tags || []), selectedEnv, selectedLayer, 'Chamado'])),
          estimatedHours: preview.estimatedHours || 4,
          storyPoints: preview.storyPoints || 3,
          checklists: preview.checklists || [],
        }),
      });

      if (!res.ok) {
        throw new Error('Erro ao salvar o chamado no quadro.');
      }

      onCardCreated();
      handleClose();
    } catch (err: any) {
      setError(err.message || 'Erro ao criar cartão');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setPrompt('');
    setRequester('');
    setPreview(null);
    setError(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-[#081a13] border border-rose-500/30 dark:border-rose-500/20 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-rose-500/20 bg-rose-500/5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-rose-600 text-white rounded-xl shadow-md">
              <Headphones className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                Triagem Inteligente de Chamados & Incidentes
                <span className="text-[10px] font-semibold bg-rose-500/20 text-rose-600 dark:text-rose-400 px-2 py-0.5 rounded-full border border-rose-500/30">
                  IA Offline
                </span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Cole a mensagem bruta do cliente, log ou WhatsApp. A IA identifica ambiente, camada e gera o card com checklists.
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body Content */}
        <div className="p-6 overflow-y-auto space-y-4">
          {error && (
            <div className="p-3 text-xs bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 rounded-lg flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {!preview ? (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Origem / Solicitante (Opcional):
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Ex: Suporte N2, João da Loja Matriz, Cliente CashFisco..."
                    value={requester}
                    onChange={(e) => setRequester(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-[#0c241b] border border-[#d2e4d8] dark:border-[#184232] rounded-xl pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-500 transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Descrição Bruta do Chamado ou Incidente:
                </label>
                <textarea
                  rows={6}
                  placeholder="Exemplo: O cliente ligou desesperado dizendo que na tela de login de produção os usuários não conseguem redefinir a senha porque a API retorna erro 500 no envio do e-mail de recuperação..."
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-[#0c241b] border border-[#d2e4d8] dark:border-[#184232] rounded-xl p-3 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-500 transition-all resize-none font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Coluna de Destino no Quadro:
                </label>
                <select
                  value={targetColumnId}
                  onChange={(e) => setTargetColumnId(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-[#0c241b] border border-[#d2e4d8] dark:border-[#184232] rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-rose-500 transition-all"
                >
                  {columns.map((col) => (
                    <option key={col.id} value={col.id}>
                      {col.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ) : (
            <div className="space-y-4 animate-in fade-in duration-200">
              {/* Alert de Triagem */}
              <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-xs text-emerald-800 dark:text-emerald-200 flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-medium">
                  <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  Chamado analisado e classificado pela IA!
                </span>
                <span className="text-[10px] bg-emerald-600 text-white font-bold px-2 py-0.5 rounded-full">
                  SLA: {preview.slaHours || 2}h
                </span>
              </div>

              {/* Título */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Título Sugerido:
                </label>
                <input
                  type="text"
                  value={preview.title}
                  onChange={(e) => setPreview({ ...preview, title: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-[#0c241b] border border-[#d2e4d8] dark:border-[#184232] rounded-lg px-3 py-1.5 text-xs font-bold text-slate-900 dark:text-slate-100"
                />
              </div>

              {/* Seletores rápidos: Ambiente, Camada e Prioridade */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1 flex items-center gap-1">
                    <Globe className="w-3 h-3" /> Ambiente:
                  </label>
                  <select
                    value={selectedEnv}
                    onChange={(e) => setSelectedEnv(e.target.value as CardEnvironment)}
                    className="w-full bg-slate-50 dark:bg-[#0c241b] border border-[#d2e4d8] dark:border-[#184232] rounded-lg px-2 py-1.5 text-xs font-bold text-rose-600 dark:text-rose-400"
                  >
                    <option value="PROD">PROD (Produção)</option>
                    <option value="HOMOLOG">HOMOLOG (Testes)</option>
                    <option value="DEV">DEV (Desenvolvimento)</option>
                    <option value="ALL">TODOS</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1 flex items-center gap-1">
                    <Layers className="w-3 h-3" /> Camada:
                  </label>
                  <select
                    value={selectedLayer}
                    onChange={(e) => setSelectedLayer(e.target.value as CardLayer)}
                    className="w-full bg-slate-50 dark:bg-[#0c241b] border border-[#d2e4d8] dark:border-[#184232] rounded-lg px-2 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200"
                  >
                    <option value="BACKEND">Backend / API</option>
                    <option value="FRONTEND">Frontend / Tela</option>
                    <option value="DEVOPS">DevOps / Deploy</option>
                    <option value="DATABASE">Banco de Dados</option>
                    <option value="FULLSTACK">Fullstack</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1 flex items-center gap-1">
                    <ShieldAlert className="w-3 h-3" /> Prioridade:
                  </label>
                  <select
                    value={selectedPriority}
                    onChange={(e) => setSelectedPriority(e.target.value as PriorityLevel)}
                    className="w-full bg-slate-50 dark:bg-[#0c241b] border border-[#d2e4d8] dark:border-[#184232] rounded-lg px-2 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200"
                  >
                    <option value="urgent">Urgente (Crítico)</option>
                    <option value="high">Alta</option>
                    <option value="medium">Média</option>
                    <option value="low">Baixa</option>
                  </select>
                </div>
              </div>

              {/* Subtarefas / Checklist */}
              {preview.checklists && preview.checklists.length > 0 && (
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                    Checklist de Ação Técnico Sugerido:
                  </label>
                  <div className="space-y-1.5 bg-slate-50 dark:bg-[#071712] p-3 rounded-xl border border-[#d2e4d8] dark:border-[#184232]">
                    {preview.checklists.map((item: any, idx: number) => (
                      <div key={idx} className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <span>{item.title}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-[#dce9e1] dark:border-[#14372b] bg-[#f8faf9] dark:bg-[#071712] flex items-center justify-between">
          <button
            type="button"
            onClick={handleClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
          >
            Cancelar
          </button>

          {!preview ? (
            <button
              type="button"
              onClick={handleProcessTicket}
              disabled={loading || !prompt.trim()}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-md transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Analisando Chamado com IA...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Processar Chamado com IA</span>
                </>
              )}
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPreview(null)}
                className="px-3 py-1.5 text-xs text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
              >
                Voltar e Editar
              </button>
              <button
                type="button"
                onClick={handleConfirmCreate}
                disabled={loading}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-md transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Check className="w-4 h-4" />
                )}
                <span>Cadastrar Chamado no Quadro</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

'use client';

import React, { useState, useRef, useEffect } from 'react';
import { 
  FileCode2, 
  Upload, 
  Sparkles, 
  X, 
  Loader2, 
  CheckCircle2, 
  Layers, 
  CheckSquare, 
  ArrowRight,
  Code2,
  FileText,
  FolderKanban,
  AlertCircle
} from 'lucide-react';
import { Column } from '@/core/domain/entities/column.entity';
import { ProjectDocument } from '@/core/domain/entities/document.entity';
import { ParsedProjectPlan, ParsedCardItem } from '@/core/domain/services/markdown-to-kanban-parser';

interface ImportMdModalProps {
  isOpen: boolean;
  onClose: () => void;
  boardId: string;
  boardName: string;
  columns: Column[];
  onCardsImported: () => void;
}

export function ImportMdModal({
  isOpen,
  onClose,
  boardId,
  boardName,
  columns,
  onCardsImported,
}: ImportMdModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [activeSource, setActiveSource] = useState<'upload' | 'existing'>('upload');
  const [existingDocs, setExistingDocs] = useState<ProjectDocument[]>([]);
  const [loadingDocs, setLoadingDocs] = useState(false);
  const [selectedDocId, setSelectedDocId] = useState<string>('');

  const [markdownContent, setMarkdownContent] = useState('');
  const [fileName, setFileName] = useState('');
  const [targetColumnOption, setTargetColumnOption] = useState<'auto' | string>('auto');

  const [isParsing, setIsParsing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [previewPlan, setPreviewPlan] = useState<ParsedProjectPlan | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState<'input' | 'preview'>('input');

  // Carregar documentos já existentes no projeto
  useEffect(() => {
    if (isOpen && boardId) {
      setLoadingDocs(true);
      fetch(`/api/docs?boardId=${boardId}`)
        .then((res) => (res.ok ? res.json() : []))
        .then((docs: ProjectDocument[]) => {
          setExistingDocs(docs);
          if (docs.length > 0) {
            setSelectedDocId(docs[0].id);
          }
        })
        .catch(console.error)
        .finally(() => setLoadingDocs(false));
    }
  }, [isOpen, boardId]);

  if (!isOpen) return null;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith('.md') && !file.name.endsWith('.markdown') && !file.name.endsWith('.txt')) {
      setError('Por favor, selecione um arquivo .md, .markdown ou .txt');
      return;
    }

    setFileName(file.name);
    setError(null);

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      setMarkdownContent(text);
      triggerParse(text, file.name);
    };
    reader.readAsText(file);
  };

  const handleSelectExistingDoc = (docId: string) => {
    setSelectedDocId(docId);
    const doc = existingDocs.find((d) => d.id === docId);
    if (doc) {
      setMarkdownContent(doc.content);
      setFileName(doc.fileName || doc.title);
      triggerParse(doc.content, doc.fileName || doc.title);
    }
  };

  const triggerParse = async (content: string, fName: string) => {
    if (!content.trim()) return;
    setIsParsing(true);
    setError(null);
    try {
      const res = await fetch('/api/ai/md-to-cards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          boardId,
          markdownContent: content,
          fileName: fName || 'etapas.md',
          autoCreate: false,
        }),
      });

      if (!res.ok) {
        const errJson = await res.json();
        throw new Error(errJson.error || 'Falha ao processar arquivo .md');
      }

      const data = await res.json();
      setPreviewPlan(data.preview);
      setStep('preview');
    } catch (err: any) {
      setError(err.message || 'Erro ao processar as etapas do arquivo .md');
    } finally {
      setIsParsing(false);
    }
  };

  const handleImportCards = async () => {
    if (!previewPlan || previewPlan.cards.length === 0) {
      setError('Nenhum cartão para importar.');
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/ai/md-to-cards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          boardId,
          markdownContent,
          fileName: fileName || 'etapas-projeto.md',
          targetColumnId: targetColumnOption === 'auto' ? undefined : targetColumnOption,
          customCards: previewPlan.cards,
          autoCreate: true,
        }),
      });

      if (!res.ok) {
        const errJson = await res.json();
        throw new Error(errJson.error || 'Erro ao salvar cartões no projeto');
      }

      onCardsImported();
      handleClose();
    } catch (err: any) {
      setError(err.message || 'Erro ao importar cartões para o projeto');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setMarkdownContent('');
    setFileName('');
    setPreviewPlan(null);
    setError(null);
    setStep('input');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white dark:bg-[#0c231b] border border-[#b8dbc8] dark:border-[#1a4736] rounded-2xl w-full max-w-3xl max-h-[90vh] shadow-2xl flex flex-col overflow-hidden animate-scale-up">
        {/* Header */}
        <div className="p-5 border-b border-[#d5e7dd] dark:border-[#14372b] bg-[#edf6f1] dark:bg-[#081a13] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-600 text-white flex items-center justify-center shadow-md">
              <FileCode2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                Alimentar Projeto com Arquivo .md
                <span className="text-[10px] font-semibold bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300 px-2 py-0.5 rounded-full border border-teal-300 dark:border-teal-700">
                  Etapas & Checklists
                </span>
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Lê um arquivo .md (Roadmap, Tarefas, PRD) e distribui os cartões com checklists no projeto <strong className="text-slate-900 dark:text-white">"{boardName}"</strong>.
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Abas de Navegação do Modal */}
        <div className="px-6 border-b border-[#d5e7dd] dark:border-[#14372b] bg-white/70 dark:bg-[#0c221a]/70 flex items-center justify-between text-xs font-semibold shrink-0">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setStep('input')}
              className={`py-3 border-b-2 transition-colors flex items-center gap-1.5 ${
                step === 'input'
                  ? 'border-teal-600 text-teal-700 dark:text-teal-400'
                  : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              <span>1. Escolher Arquivo .md</span>
            </button>

            <button
              onClick={() => {
                if (previewPlan) setStep('preview');
                else if (markdownContent) triggerParse(markdownContent, fileName);
              }}
              disabled={!markdownContent.trim() || isParsing}
              className={`py-3 border-b-2 transition-colors flex items-center gap-1.5 disabled:opacity-40 ${
                step === 'preview'
                  ? 'border-teal-600 text-teal-700 dark:text-teal-400'
                  : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
              }`}
            >
              {isParsing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-teal-600" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              <span>2. Visualizar Cartões & Etapas ({previewPlan?.cards.length || 0})</span>
            </button>
          </div>

          {previewPlan && (
            <span className="text-[11px] text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 px-2.5 py-1 rounded-full font-bold border border-teal-200 dark:border-teal-800">
              {previewPlan.cards.length} cartões encontrados
            </span>
          )}
        </div>

        {/* Erro */}
        {error && (
          <div className="mx-6 mt-4 p-3 rounded-xl bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 text-xs border border-rose-200 dark:border-rose-900 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Corpo do Modal */}
        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          {step === 'input' ? (
            <div className="space-y-4">
              {/* Opção: Fazer Upload vs Selecionar Documento Existente */}
              {existingDocs.length > 0 && (
                <div className="flex items-center gap-2 p-1 bg-[#edf5f0] dark:bg-[#071812] rounded-xl border border-[#d2e4d8] dark:border-[#153a2d] text-xs">
                  <button
                    type="button"
                    onClick={() => setActiveSource('upload')}
                    className={`flex-1 py-1.5 px-3 rounded-lg font-semibold transition-all ${
                      activeSource === 'upload'
                        ? 'bg-white dark:bg-[#0e271e] text-teal-900 dark:text-teal-200 shadow-2xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                    }`}
                  >
                    Fazer Upload de Novo .md
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSource('existing');
                      if (selectedDocId) handleSelectExistingDoc(selectedDocId);
                    }}
                    className={`flex-1 py-1.5 px-3 rounded-lg font-semibold transition-all ${
                      activeSource === 'existing'
                        ? 'bg-white dark:bg-[#0e271e] text-teal-900 dark:text-teal-200 shadow-2xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                    }`}
                  >
                    Usar Documento Já Anexado ({existingDocs.length})
                  </button>
                </div>
              )}

              {activeSource === 'upload' ? (
                <>
                  {/* Upload Drop Zone */}
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-[#b6dec9] dark:border-[#1b4334] hover:border-teal-500 rounded-2xl p-6 text-center cursor-pointer transition-all bg-[#edf6f1]/50 dark:bg-[#071912]/50 hover:bg-[#edf6f1] group"
                  >
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleFileUpload}
                      accept=".md,.markdown,.txt"
                      className="hidden"
                    />
                    <div className="w-12 h-12 mx-auto mb-2 rounded-xl bg-teal-100 dark:bg-teal-950 text-teal-700 dark:text-teal-300 flex items-center justify-center group-hover:scale-110 transition-transform">
                      <Upload className="w-6 h-6" />
                    </div>
                    <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                      {fileName ? fileName : 'Selecione ou solte o arquivo .md do seu projeto'}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      A IA lê as etapas (##), tarefas e checkboxes (- [ ]) para montar os cards
                    </p>
                  </div>

                  {/* Textarea para colar markdown */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-between">
                      <span>Ou cole as etapas em Markdown diretamente:</span>
                      {markdownContent && (
                        <span className="text-[11px] text-slate-500">
                          {markdownContent.split('\n').length} linhas
                        </span>
                      )}
                    </label>
                    <textarea
                      rows={6}
                      value={markdownContent}
                      onChange={(e) => setMarkdownContent(e.target.value)}
                      placeholder="## Fase 1: Backend&#10;- [ ] Criar rotas da API&#10;- [ ] Testar no Insomnia&#10;&#10;## Fase 2: Front-end&#10;- [ ] Construir layout do Kanban"
                      className="w-full text-xs font-mono p-3 rounded-xl border border-slate-300 dark:border-[#1a4435] bg-white dark:bg-[#071812] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-teal-600 focus:ring-1 focus:ring-teal-600"
                    />
                  </div>
                </>
              ) : (
                /* Selecionar documento já anexado */
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Selecione o documento deste projeto para transformar em cartões:
                  </label>
                  <div className="space-y-2 max-h-56 overflow-y-auto">
                    {existingDocs.map((doc) => (
                      <div
                        key={doc.id}
                        onClick={() => handleSelectExistingDoc(doc.id)}
                        className={`p-3.5 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${
                          selectedDocId === doc.id
                            ? 'border-teal-500 bg-teal-50/70 dark:bg-teal-950/40 ring-2 ring-teal-500/20'
                            : 'border-slate-200 dark:border-[#163c2f] hover:border-teal-300 bg-white dark:bg-[#091f17]'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <FileText className="w-5 h-5 text-teal-600 dark:text-teal-400 shrink-0" />
                          <div>
                            <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                              {doc.title || doc.fileName}
                            </h4>
                            <p className="text-[11px] text-slate-500">
                              Arquivo: {doc.fileName} • {doc.content.split('\n').length} linhas
                            </p>
                          </div>
                        </div>
                        {selectedDocId === doc.id && (
                          <CheckCircle2 className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Destino das Colunas */}
              <div className="p-3.5 rounded-xl bg-[#edf5f0] dark:bg-[#081a13] border border-[#d2e4d8] dark:border-[#153a2d] space-y-2">
                <label className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  Como distribuir os cartões no Kanban?
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <label className="flex items-center gap-2 p-2 rounded-lg bg-white dark:bg-[#0c241b] border border-slate-200 dark:border-[#163c2f] cursor-pointer">
                    <input
                      type="radio"
                      name="colOption"
                      checked={targetColumnOption === 'auto'}
                      onChange={() => setTargetColumnOption('auto')}
                      className="text-teal-600 focus:ring-teal-500"
                    />
                    <div>
                      <span className="font-semibold block text-slate-900 dark:text-slate-100">
                        Distribuição Inteligente por Etapa
                      </span>
                      <span className="text-[10px] text-slate-500">
                        Classifica em Backlog, A Fazer, Em Progresso ou Concluído
                      </span>
                    </div>
                  </label>

                  <label className="flex items-center gap-2 p-2 rounded-lg bg-white dark:bg-[#0c241b] border border-slate-200 dark:border-[#163c2f] cursor-pointer">
                    <input
                      type="radio"
                      name="colOption"
                      checked={targetColumnOption !== 'auto'}
                      onChange={() => setTargetColumnOption(columns[0]?.id || '')}
                      className="text-teal-600 focus:ring-teal-500"
                    />
                    <div className="flex-1">
                      <span className="font-semibold block text-slate-900 dark:text-slate-100">
                        Enviar Todos para uma Coluna:
                      </span>
                      {targetColumnOption !== 'auto' && (
                        <select
                          value={targetColumnOption}
                          onChange={(e) => setTargetColumnOption(e.target.value)}
                          className="mt-1 w-full text-[11px] p-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#071812]"
                        >
                          {columns.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.title}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  </label>
                </div>
              </div>
            </div>
          ) : (
            /* Visualização dos Cartões Extraídos */
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 text-xs flex items-center justify-between">
                <div>
                  <span className="font-bold text-teal-950 dark:text-teal-100">
                    {previewPlan?.cards.length} Cartões Identificados com Sucesso
                  </span>
                  <p className="text-[11px] text-teal-800 dark:text-teal-300">
                    Revise os cartões, camadas e checklists antes de confirmar a importação para o quadro.
                  </p>
                </div>
                <button
                  onClick={() => setStep('input')}
                  className="text-xs font-semibold text-teal-700 dark:text-teal-300 underline"
                >
                  Alterar Arquivo
                </button>
              </div>

              {/* Lista dos Cartões */}
              <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                {previewPlan?.cards.map((card, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl border border-slate-200 dark:border-[#1a4435] bg-white dark:bg-[#081a13] space-y-2 shadow-2xs"
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700">
                          {card.stageName}
                        </span>
                        <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                          {card.title}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] px-2 py-0.5 rounded font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                          {card.layer}
                        </span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded font-bold bg-cyan-50 dark:bg-cyan-950/60 text-cyan-700 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-800">
                          {card.environment}
                        </span>
                        <span className="text-[10px] font-semibold text-slate-500">
                          {card.storyPoints} SP • {card.estimatedHours}h
                        </span>
                      </div>
                    </div>

                    {/* Checklists */}
                    {card.checklists.length > 0 && (
                      <div className="pl-3 border-l-2 border-teal-500/50 space-y-1 pt-1">
                        <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                          <CheckSquare className="w-3 h-3 text-teal-600" />
                          <span>Checklist ({card.checklists.length} itens):</span>
                        </div>
                        <ul className="text-[11px] text-slate-600 dark:text-slate-300 space-y-0.5">
                          {card.checklists.map((chk, chkIdx) => (
                            <li key={chkIdx} className="flex items-center gap-1.5">
                              <span className={chk.isCompleted ? 'text-emerald-600 font-bold' : 'text-slate-400'}>
                                {chk.isCompleted ? '✓' : '○'}
                              </span>
                              <span className={chk.isCompleted ? 'line-through opacity-70' : ''}>
                                {chk.title}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-[#d5e7dd] dark:border-[#14372b] bg-[#f8faf9] dark:bg-[#091f17] flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={handleClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-[#123025] rounded-xl transition-colors"
          >
            Cancelar
          </button>

          <div className="flex items-center gap-3">
            {step === 'input' ? (
              <button
                type="button"
                onClick={() => triggerParse(markdownContent, fileName)}
                disabled={!markdownContent.trim() || isParsing}
                className="flex items-center gap-2 bg-teal-600 hover:bg-teal-700 text-white px-5 py-2 rounded-xl text-xs font-bold shadow-sm transition-all disabled:opacity-50"
              >
                {isParsing ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Lendo Arquivo .md...</span>
                  </>
                ) : (
                  <>
                    <span>Processar & Pré-visualizar</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleImportCards}
                disabled={isSubmitting}
                className="flex items-center gap-2 bg-teal-600 hover:bg-teal-700 text-white px-6 py-2 rounded-xl text-xs font-bold shadow-sm transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Importando Cartões...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5 text-teal-200" />
                    <span>Importar {previewPlan?.cards.length || 0} Cartões no Quadro</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Select } from 'antd';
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
  ListTodo,
  FileText
} from 'lucide-react';
import { ParsedProjectPlan, ParsedCardItem } from '@/core/domain/services/markdown-to-kanban-parser';
import { GroupSummary } from '@/core/domain/entities/group.entity';

interface CreateProjectFromMdModalProps {
  isOpen: boolean;
  onClose: () => void;
  onProjectCreated?: (newBoardId: string) => void;
  groups?: GroupSummary[];
  defaultGroupId?: string;
}

const COLOR_THEMES = [
  { id: 'emerald', label: 'Esmeralda', class: 'from-emerald-600 to-teal-800' },
  { id: 'blue', label: 'Azul', class: 'from-blue-600 to-indigo-800' },
  { id: 'purple', label: 'Púrpura', class: 'from-purple-600 to-indigo-900' },
  { id: 'amber', label: 'Âmbar', class: 'from-amber-600 to-rose-700' },
];

const SAMPLE_MD = `# Sistema de Catálogo de APIs & Microserviços
Guia de desenvolvimento e arquitetura para a plataforma de integração corporativa.

## Setup & Arquitetura Inicial
- [x] Configurar monorepo com TypeScript e Next.js 14
- [x] Modelar schemas no PostgreSQL e migrations
- [ ] Configurar pipeline de CI/CD com Docker e GitHub Actions

## Back-end Core & Autenticação
- [ ] Desenvolver serviço de autenticação JWT e RBAC
- [ ] Implementar rotas CRUD de catálogo de APIs
- [ ] Integrar cache em Redis para alta disponibilidade
- [ ] Escrever testes unitários e de integração (Jest)

## Interface Front-end & Design System
- [ ] Criar layout responsivo com Tailwind CSS
- [ ] Desenvolver modal de filtros por categoria e status
- [ ] Implementar integração com endpoints REST

## Homologação & Deploy em Produção
- [ ] Testes de carga e estresse em ambiente de Homologação
- [ ] Configurar alertas de monitoramento e logs centralizados
- [ ] Realizar deploy da versão 1.0 em Produção
`;

export function CreateProjectFromMdModal({
  isOpen,
  onClose,
  onProjectCreated,
  groups = [],
  defaultGroupId,
}: CreateProjectFromMdModalProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [markdownContent, setMarkdownContent] = useState('');
  const [fileName, setFileName] = useState('');
  const [selectedColor, setSelectedColor] = useState(COLOR_THEMES[0].class);
  const [selectedGroupId, setSelectedGroupId] = useState<string>(
    defaultGroupId || groups[0]?.id || ''
  );
  const [isParsing, setIsParsing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [previewPlan, setPreviewPlan] = useState<ParsedProjectPlan | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'upload' | 'preview'>('upload');

  useEffect(() => {
    if (defaultGroupId) {
      setSelectedGroupId(defaultGroupId);
    } else if (!selectedGroupId && groups.length > 0) {
      setSelectedGroupId(groups[0].id);
    }
  }, [defaultGroupId, groups, isOpen]);

  if (!isOpen) return null;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith('.md') && !file.name.endsWith('.markdown') && !file.name.endsWith('.txt')) {
      setError('Selecione um arquivo de extensão .md ou .markdown');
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

  const triggerParse = async (content: string, fName: string) => {
    if (!content.trim()) return;
    setIsParsing(true);
    setError(null);
    try {
      const res = await fetch('/api/ai/md-to-project', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          markdownContent: content,
          fileName: fName || 'projeto.md',
          autoCreate: false,
        }),
      });

      if (!res.ok) {
        const errJson = await res.json();
        throw new Error(errJson.error || 'Falha ao processar arquivo .md');
      }

      const data = await res.json();
      setPreviewPlan(data.preview);
      setActiveTab('preview');
    } catch (err: any) {
      setError(err.message || 'Erro ao estruturar projeto');
    } finally {
      setIsParsing(false);
    }
  };

  const handleLoadSample = () => {
    setMarkdownContent(SAMPLE_MD);
    setFileName('roadmap-exemplo.md');
    triggerParse(SAMPLE_MD, 'roadmap-exemplo.md');
  };

  const handleCreateProject = async () => {
    if (!markdownContent.trim()) {
      setError('Insira ou carregue um arquivo .md antes de criar o projeto.');
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/ai/md-to-project', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          markdownContent,
          fileName: fileName || 'especificacao.md',
          colorTheme: selectedColor,
          groupId: selectedGroupId || undefined,
          autoCreate: true,
        }),
      });

      if (!res.ok) {
        const errJson = await res.json();
        throw new Error(errJson.error || 'Erro ao criar projeto');
      }

      const data = await res.json();
      if (onProjectCreated) {
        onProjectCreated(data.boardId);
      }
      onClose();
      router.push(`/board/${data.boardId}`);
      router.refresh();
    } catch (err: any) {
      setError(err.message || 'Erro ao finalizar criação do projeto');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white dark:bg-[#0c231b] border border-[#bcdbc9] dark:border-[#1a4736] rounded-2xl w-full max-w-3xl max-h-[90vh] shadow-2xl flex flex-col overflow-hidden animate-scale-up">
        {/* Header */}
        <div className="p-5 border-b border-[#d5e7dd] dark:border-[#14372b] bg-[#edf6f1] dark:bg-[#081a13] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-md">
              <FileCode2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                Criar Projeto & Tarefas a partir de .md
                <span className="text-[10px] font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 px-2 py-0.5 rounded-full border border-emerald-300 dark:border-emerald-700">
                  RAG & Parser
                </span>
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                A IA lê seu arquivo Markdown (etapas, subtarefas e checklists) e monta o projeto com Kanban estruturado.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Abas */}
        <div className="px-6 border-b border-[#d5e7dd] dark:border-[#14372b] bg-white/70 dark:bg-[#0c221a]/70 flex items-center gap-4 text-xs font-semibold shrink-0">
          <button
            onClick={() => setActiveTab('upload')}
            className={`py-3 border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === 'upload'
                ? 'border-emerald-600 text-emerald-700 dark:text-emerald-400'
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>1. Arquivo .md / Conteúdo</span>
          </button>

          <button
            onClick={() => {
              if (previewPlan) setActiveTab('preview');
              else if (markdownContent) triggerParse(markdownContent, fileName);
            }}
            disabled={!markdownContent.trim() || isParsing}
            className={`py-3 border-b-2 transition-colors flex items-center gap-1.5 disabled:opacity-40 ${
              activeTab === 'preview'
                ? 'border-emerald-600 text-emerald-700 dark:text-emerald-400'
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            {isParsing ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            <span>2. Pré-visualização & Cartões ({previewPlan?.cards.length || 0})</span>
          </button>
        </div>

        {/* Erro */}
        {error && (
          <div className="mx-6 mt-4 p-3 rounded-xl bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 text-xs border border-rose-200 dark:border-rose-900">
            {error}
          </div>
        )}

        {/* Conteúdo */}
        <div className="p-6 overflow-y-auto flex-1 space-y-5">
          {activeTab === 'upload' ? (
            <div className="space-y-4">
              {/* Zona de Drop / Upload */}
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-[#b6dec9] dark:border-[#1b4334] hover:border-emerald-500 rounded-2xl p-6 text-center cursor-pointer transition-all bg-[#edf6f1]/50 dark:bg-[#071912]/50 hover:bg-[#edf6f1] group"
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  accept=".md,.markdown,.txt"
                  className="hidden"
                />
                <div className="w-12 h-12 mx-auto mb-2 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Upload className="w-6 h-6" />
                </div>
                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                  {fileName ? fileName : 'Clique ou arraste um arquivo .md aqui'}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Ex: ROADMAP.md, FUNCIONALIDADES.md, especificacao.md
                </p>
              </div>

              {/* Opção de Exemplo Rápido */}
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500 dark:text-slate-400">Quer testar com um modelo pronto?</span>
                <button
                  type="button"
                  onClick={handleLoadSample}
                  className="text-emerald-700 dark:text-emerald-400 font-semibold hover:underline flex items-center gap-1"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Carregar Exemplo de Roadmap
                </button>
              </div>

              {/* Editor de Texto Markdown */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-between">
                  <span>Ou cole o conteúdo Markdown diretamente:</span>
                  {markdownContent && (
                    <span className="text-[11px] text-slate-500">
                      {markdownContent.split('\n').length} linhas
                    </span>
                  )}
                </label>
                <textarea
                  rows={8}
                  value={markdownContent}
                  onChange={(e) => {
                    setMarkdownContent(e.target.value);
                  }}
                  placeholder="# Nome do Projeto&#10;&#10;## Etapa 1: Backend&#10;- [ ] Criar endpoints REST&#10;- [ ] Conectar banco de dados"
                  className="w-full text-xs font-mono p-3.5 rounded-xl border border-slate-300 dark:border-[#1a4435] bg-white dark:bg-[#071812] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
                />
              </div>

              {/* Grupo / Empresa de Destino */}
              {groups.length > 0 && (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                    Grupo / Empresa do Projeto:
                  </label>
                  <Select
                    value={selectedGroupId}
                    onChange={(val) => setSelectedGroupId(val)}
                    className="w-full"
                    options={groups.map((g) => ({ value: g.id, label: g.name }))}
                  />
                </div>
              )}

              {/* Tema de Cor do Projeto */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Tema Visual do Projeto:
                </label>
                <div className="flex items-center gap-3">
                  {COLOR_THEMES.map((theme) => (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => setSelectedColor(theme.class)}
                      className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-medium border transition-all ${
                        selectedColor === theme.class
                          ? 'border-emerald-600 ring-2 ring-emerald-500/30 font-bold'
                          : 'border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      <span className={`w-3.5 h-3.5 rounded-full bg-gradient-to-r ${theme.class}`} />
                      <span>{theme.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Resumo do Projeto Identificado */}
              {previewPlan && (
                <div className="p-4 rounded-xl bg-[#edf6f1] dark:bg-[#091f17] border border-[#b6dec9] dark:border-[#174433] space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                      {previewPlan.projectName}
                    </h3>
                    <span className="text-xs font-bold bg-emerald-600 text-white px-2.5 py-0.5 rounded-full">
                      {previewPlan.cards.length} Cartões Identificados
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {previewPlan.projectDescription}
                  </p>

                  {/* Tech stack tags */}
                  {previewPlan.techs.length > 0 && (
                    <div className="flex items-center gap-1.5 flex-wrap pt-1">
                      <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        Stack Detectada:
                      </span>
                      {previewPlan.techs.map((tech, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-white dark:bg-[#0c241b] text-emerald-800 dark:text-emerald-300 border border-emerald-300/80 dark:border-emerald-700/80"
                        >
                          <Code2 className="w-2.5 h-2.5 text-emerald-600 dark:text-emerald-400" />
                          {tech}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Lista dos Cartões que serão criados com Checklists */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider flex items-center justify-between">
                  <span>Cartões & Checklists por Etapa:</span>
                  <span className="text-[11px] font-normal text-slate-500">
                    Distribuídos automaticamente no Kanban
                  </span>
                </h4>

                <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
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

                      {/* Checklists do Cartão */}
                      {card.checklists.length > 0 && (
                        <div className="pl-3 border-l-2 border-emerald-500/50 space-y-1 pt-1">
                          <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                            <CheckSquare className="w-3 h-3 text-emerald-600" />
                            <span>Checklist ({card.checklists.length} itens):</span>
                          </div>
                          <ul className="text-[11px] text-slate-600 dark:text-slate-300 space-y-0.5">
                            {card.checklists.slice(0, 5).map((chk, chkIdx) => (
                              <li key={chkIdx} className="flex items-center gap-1.5">
                                <span className={chk.isCompleted ? 'text-emerald-600 font-bold' : 'text-slate-400'}>
                                  {chk.isCompleted ? '✓' : '○'}
                                </span>
                                <span className={chk.isCompleted ? 'line-through opacity-70' : ''}>
                                  {chk.title}
                                </span>
                              </li>
                            ))}
                            {card.checklists.length > 5 && (
                              <li className="text-[10px] text-slate-400 italic">
                                +{card.checklists.length - 5} outros itens de checklist...
                              </li>
                            )}
                          </ul>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-[#d5e7dd] dark:border-[#14372b] bg-[#f8faf9] dark:bg-[#091f17] flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-[#123025] rounded-xl transition-colors"
          >
            Cancelar
          </button>

          <div className="flex items-center gap-3">
            {activeTab === 'upload' ? (
              <button
                type="button"
                onClick={() => triggerParse(markdownContent, fileName)}
                disabled={!markdownContent.trim() || isParsing}
                className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2 rounded-xl text-xs font-bold shadow-sm transition-all disabled:opacity-50"
              >
                {isParsing ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Processando .md...</span>
                  </>
                ) : (
                  <>
                    <span>Avançar para Pré-visualização</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleCreateProject}
                disabled={isSubmitting}
                className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-2 rounded-xl text-xs font-bold shadow-sm transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Criando Projeto e Cartões...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5 text-emerald-200" />
                    <span>Criar Projeto & Gerar {previewPlan?.cards.length || 0} Tarefas</span>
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

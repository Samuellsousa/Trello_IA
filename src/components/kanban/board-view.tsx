'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  DndContext,
  DragOverlay,
  closestCorners,
  PointerSensor,
  useSensor,
  useSensors,
  DragStartEvent,
  DragEndEvent,
  DragOverEvent,
} from '@dnd-kit/core';
import { arrayMove } from '@dnd-kit/sortable';
import { Sparkles, Plus, Loader2, Filter, X, Trash2, AlertTriangle, Globe, Headphones, Layers, LayoutGrid } from 'lucide-react';
import confetti from 'canvas-confetti';
import { BoardAggregate } from '@/core/domain/entities/board.entity';
import { Card, CardEnvironment, CardType } from '@/core/domain/entities/card.entity';
import { Column } from '@/core/domain/entities/column.entity';
import { PREDEFINED_TASK_CATEGORIES, findCategoryMeta } from '@/core/domain/constants/task-categories';
import { ColumnContainer } from './column-container';
import { CardItem } from './card-item';
import { CardModal } from './card-modal';
import { PromptToCardModal } from './prompt-to-card-modal';
import { TicketIngestionModal } from './ticket-ingestion-modal';
import { ImportMdModal } from './import-md-modal';
import { Header } from '../layout/header';

interface BoardViewProps {
  initialBoard: BoardAggregate;
}

export function BoardView({ initialBoard }: BoardViewProps) {
  const [board, setBoard] = useState<BoardAggregate>(initialBoard);
  const [activeCard, setActiveCard] = useState<Card | null>(null);
  const [selectedCard, setSelectedCard] = useState<Card | null>(null);
  const [isPromptModalOpen, setIsPromptModalOpen] = useState(false);
  const [isTicketModalOpen, setIsTicketModalOpen] = useState(false);
  const [isImportMdModalOpen, setIsImportMdModalOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'fit' | 'standard' | 'expanded'>('fit');
  const [isNewManualCardOpen, setIsNewManualCardOpen] = useState(false);
  const [manualTargetColumnId, setManualTargetColumnId] = useState(board.columns[0]?.id || '');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedEnv, setSelectedEnv] = useState<CardEnvironment | null>(null);
  const [selectedType, setSelectedType] = useState<CardType | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [recentlyMovedCardId, setRecentlyMovedCardId] = useState<string | null>(null);
  const router = useRouter();
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeletingProject, setIsDeletingProject] = useState(false);
  const [deleteProjectError, setDeleteProjectError] = useState('');

  const handleDeleteProject = async () => {
    setIsDeletingProject(true);
    setDeleteProjectError('');
    try {
      const res = await fetch(`/api/boards?boardId=${encodeURIComponent(board.id)}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Erro ao excluir o projeto');
      }
      router.push('/');
      router.refresh();
    } catch (err: any) {
      setDeleteProjectError(err.message || 'Falha ao excluir o projeto');
    } finally {
      setIsDeletingProject(false);
    }
  };

  const sourceColumnIdRef = useRef<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 4,
      },
    })
  );

  const reloadBoard = async () => {
    try {
      const res = await fetch(`/api/board?boardId=${board.id}`);
      if (res.ok) {
        const data = await res.json();
        setBoard(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDragStart = (event: DragStartEvent) => {
    const { active } = event;
    const activeId = active.id as string;
    const card = findCard(activeId);
    if (card) {
      setActiveCard(card);
      sourceColumnIdRef.current = card.columnId;
    } else {
      const col = findColumnByCardId(activeId);
      sourceColumnIdRef.current = col ? col.id : null;
    }
  };

  const handleDragOver = (event: DragOverEvent) => {
    const { active, over } = event;
    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    const activeColumn = findColumnByCardId(activeId);
    const overColumn = findColumn(overId) || findColumnByCardId(overId);

    if (!activeColumn || !overColumn || activeColumn.id === overColumn.id) {
      return;
    }

    setBoard((prev) => {
      const activeCards = activeColumn.cards;
      const overCards = overColumn.cards;

      const activeIndex = activeCards.findIndex((c) => c.id === activeId);
      const movingCard = activeCards[activeIndex];
      if (!movingCard) return prev;

      return {
        ...prev,
        columns: prev.columns.map((col) => {
          if (col.id === activeColumn.id) {
            return {
              ...col,
              cards: col.cards.filter((c) => c.id !== activeId),
            };
          }
          if (col.id === overColumn.id) {
            return {
              ...col,
              cards: [...col.cards, { ...movingCard, columnId: overColumn.id }],
            };
          }
          return col;
        }),
      };
    });
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveCard(null);

    if (!over) {
      sourceColumnIdRef.current = null;
      return;
    }

    const activeId = active.id as string;
    const overId = over.id as string;
    const sourceColId = sourceColumnIdRef.current;
    sourceColumnIdRef.current = null;

    // Coluna final onde o card deve estar
    const overColumn = findColumn(overId) || findColumnByCardId(overId) || findColumnByCardId(activeId);
    if (!overColumn) return;

    // Calcular novo índice de destino
    const isOverAColumnDirectly = overId === overColumn.id;
    let targetIndex = 0;

    if (isOverAColumnDirectly) {
      const curIndex = overColumn.cards.findIndex((c) => c.id === activeId);
      targetIndex = curIndex !== -1 ? curIndex : overColumn.cards.length;
    } else {
      const activeCurrentIndex = overColumn.cards.findIndex((c) => c.id === activeId);
      const overCardIndex = overColumn.cards.findIndex((c) => c.id === overId);

      if (activeCurrentIndex !== -1 && overCardIndex !== -1 && activeCurrentIndex !== overCardIndex) {
        const reordered = arrayMove(overColumn.cards, activeCurrentIndex, overCardIndex);
        setBoard((prev) => ({
          ...prev,
          columns: prev.columns.map((col) =>
            col.id === overColumn.id ? { ...col, cards: reordered } : col
          ),
        }));
        targetIndex = overCardIndex;
      } else if (overCardIndex !== -1) {
        targetIndex = overCardIndex;
      } else {
        const curIndex = overColumn.cards.findIndex((c) => c.id === activeId);
        targetIndex = curIndex !== -1 ? curIndex : 0;
      }
    }

    if (targetIndex < 0) targetIndex = 0;

    const isTargetDone = /conclu[ií]d|done|finished/i.test(overColumn.title);
    let targetStatus: 'BACKLOG' | 'TODO' | 'IN_PROGRESS' | 'IN_REVIEW' | 'DONE' = 'TODO';
    if (isTargetDone) targetStatus = 'DONE';
    else if (/revis|review|test/i.test(overColumn.title)) targetStatus = 'IN_REVIEW';
    else if (/progress|fazendo|doing/i.test(overColumn.title)) targetStatus = 'IN_PROGRESS';
    else if (/backlog/i.test(overColumn.title)) targetStatus = 'BACKLOG';

    const nowIso = new Date().toISOString();

    // Atualizar status e timestamps do cartão no estado local imediatamente
    setBoard((prev) => ({
      ...prev,
      columns: prev.columns.map((col) => {
        if (col.id === overColumn.id) {
          return {
            ...col,
            cards: col.cards.map((c) => {
              if (c.id === activeId) {
                return {
                  ...c,
                  columnId: overColumn.id,
                  status: targetStatus,
                  completedAt: isTargetDone ? (c.completedAt || nowIso) : undefined,
                  checklists: isTargetDone ? c.checklists.map((ch) => ({ ...ch, isCompleted: true })) : c.checklists,
                };
              }
              return c;
            }),
          };
        }
        return col;
      }),
    }));

    // Disparar animação visual de transferência
    setRecentlyMovedCardId(activeId);
    setTimeout(() => {
      setRecentlyMovedCardId((curr) => (curr === activeId ? null : curr));
    }, 1200);

    // Comemorar conclusão se transferido para coluna 'Concluído'
    if (isTargetDone && sourceColId !== overColumn.id) {
      try {
        confetti({
          particleCount: 65,
          spread: 70,
          origin: { y: 0.75 },
          colors: ['#059669', '#10b981', '#34d399', '#6ee7b7'],
        });
      } catch (e) {
        // Canvas fallback silencioso
      }
    }

    // Persistir no backend SEMPRE (sem early returns que cancelem a chamada)
    try {
      const response = await fetch('/api/cards', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cardId: activeId,
          targetColumnId: overColumn.id,
          newOrder: targetIndex,
        }),
      });

      if (!response.ok) {
        console.error('Erro na resposta ao mover cartão');
        reloadBoard();
      }
    } catch (e) {
      console.error('Falha ao persistir movimentação na API:', e);
      reloadBoard();
    }
  };

  const findCard = (cardId: string): Card | undefined => {
    for (const col of board.columns) {
      const match = col.cards.find((c) => c.id === cardId);
      if (match) return match;
    }
    return undefined;
  };

  const findColumn = (columnId: string): (Column & { cards: Card[] }) | undefined => {
    return board.columns.find((c) => c.id === columnId);
  };

  const findColumnByCardId = (cardId: string): (Column & { cards: Card[] }) | undefined => {
    return board.columns.find((c) => c.cards.some((card) => card.id === cardId));
  };

  // Contagem de cards por categoria no quadro
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: 0 };
    for (const col of board.columns) {
      for (const c of col.cards) {
        counts.all++;
        for (const tag of c.tags) {
          const meta = findCategoryMeta(tag);
          if (meta) {
            counts[meta.name] = (counts[meta.name] || 0) + 1;
          }
        }
      }
    }
    return counts;
  }, [board]);

  // Filtragem combinada (busca textual + categoria selecionada)
  const filteredColumns = useMemo(() => {
    return board.columns.map((col) => {
      let filteredCards = col.cards;

      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        filteredCards = filteredCards.filter(
          (card) =>
            card.title.toLowerCase().includes(query) ||
            card.description.toLowerCase().includes(query) ||
            card.tags.some((t) => t.toLowerCase().includes(query))
        );
      }

      if (selectedCategory) {
        filteredCards = filteredCards.filter((card) =>
          card.tags.some((tag) => {
            const meta = findCategoryMeta(tag);
            return meta
              ? meta.name === selectedCategory
              : tag.toLowerCase() === selectedCategory.toLowerCase();
          })
        );
      }

      if (selectedEnv) {
        filteredCards = filteredCards.filter((card) => card.environment === selectedEnv);
      }

      if (selectedType) {
        filteredCards = filteredCards.filter((card) => (card.type || 'TAREFA') === selectedType);
      }

      return { ...col, cards: filteredCards };
    });
  }, [board.columns, searchQuery, selectedCategory, selectedEnv, selectedType]);

  return (
    <div className="flex-1 flex flex-col h-screen overflow-hidden bg-[#f8faf9] dark:bg-[#071712] transition-colors duration-200">
      {/* Header */}
      <Header
        title={board.name}
        subtitle={board.description}
        techStack={board.techStack}
        cards={board.columns.flatMap((c) => c.cards)}
        onOpenTicketModal={() => setIsTicketModalOpen(true)}
        onOpenImportMdModal={() => setIsImportMdModalOpen(true)}
        onOpenAiPromptModal={() => setIsPromptModalOpen(true)}
        onOpenNewCardModal={() => {
          setManualTargetColumnId(board.columns[0]?.id || '');
          setIsPromptModalOpen(true);
        }}
        onSelectCard={(c) => setSelectedCard(c)}
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        onDeleteProject={() => setIsDeleteModalOpen(true)}
      />

      {/* Barra de Filtro de Ambientes, Chamados e Categorias */}
      <div className="px-6 py-2 bg-white/80 dark:bg-[#091f17]/80 border-b border-[#dbe8e0] dark:border-[#14372b] flex items-center justify-between gap-4 overflow-x-auto shrink-0 backdrop-blur-sm">
        <div className="flex items-center gap-3 shrink-0 flex-wrap">
          {/* Filtro por Tipo */}
          <div className="flex items-center gap-1 bg-[#edf5f0] dark:bg-[#081a13] p-1 rounded-xl border border-[#d2e4d8] dark:border-[#153a2d]">
            <button
              onClick={() => setSelectedType(null)}
              className={`px-2 py-0.5 rounded-lg text-[11px] font-semibold transition-all ${
                selectedType === null
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              Todos
            </button>
            <button
              onClick={() => setSelectedType(selectedType === 'CHAMADO' ? null : 'CHAMADO')}
              className={`px-2 py-0.5 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all ${
                selectedType === 'CHAMADO'
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40'
              }`}
            >
              <Headphones className="w-3 h-3" />
              <span>Chamados</span>
            </button>
            <button
              onClick={() => setSelectedType(selectedType === 'TAREFA' ? null : 'TAREFA')}
              className={`px-2 py-0.5 rounded-lg text-[11px] font-semibold transition-all ${
                selectedType === 'TAREFA'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              Tarefas
            </button>
          </div>

          <div className="h-4 w-px bg-slate-300 dark:bg-slate-700 hidden sm:block" />

          {/* Filtro por Ambiente */}
          <div className="flex items-center gap-1 bg-[#edf5f0] dark:bg-[#081a13] p-1 rounded-xl border border-[#d2e4d8] dark:border-[#153a2d]">
            <span className="text-[10px] font-bold text-slate-500 uppercase px-1 flex items-center gap-0.5">
              <Globe className="w-2.5 h-2.5" /> Amb:
            </span>
            {(['PROD', 'HOMOLOG', 'DEV'] as CardEnvironment[]).map((env) => (
              <button
                key={env}
                onClick={() => setSelectedEnv(selectedEnv === env ? null : env)}
                className={`px-2 py-0.5 rounded-lg text-[10px] font-bold tracking-tight transition-all ${
                  selectedEnv === env
                    ? env === 'PROD'
                      ? 'bg-rose-600 text-white shadow-xs'
                      : env === 'HOMOLOG'
                      ? 'bg-amber-600 text-white shadow-xs'
                      : 'bg-cyan-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-white dark:hover:bg-[#123628]'
                }`}
              >
                {env}
              </button>
            ))}
          </div>

          <div className="h-4 w-px bg-slate-300 dark:bg-slate-700 hidden sm:block" />

          {/* Filtro por Categorias */}
          <div className="flex items-center gap-1.5 overflow-x-auto">
            <button
              onClick={() => setSelectedCategory(null)}
              className={`px-2 py-0.5 rounded-lg text-[11px] font-medium transition-all flex items-center gap-1 border ${
                selectedCategory === null
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                  : 'bg-white dark:bg-[#0c231b] text-slate-600 dark:text-slate-300 border-[#d2e4d8] dark:border-[#153a2d]'
              }`}
            >
              <span>Categorias</span>
            </button>

            {PREDEFINED_TASK_CATEGORIES.slice(0, 5).map((cat) => {
              const isSelected = selectedCategory === cat.name;
              return (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(isSelected ? null : cat.name)}
                  className={`px-2 py-0.5 rounded-lg text-[10px] font-medium transition-all flex items-center gap-1 border ${
                    isSelected
                      ? `${cat.activeBgColor} ${cat.activeTextColor} border-transparent shadow-xs`
                      : `${cat.bgColor} ${cat.color} ${cat.borderColor}`
                  }`}
                >
                  <span>{cat.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Lado Direito da Barra de Filtros: Enquadramento e Limpar Filtros */}
        <div className="flex items-center gap-3 shrink-0">
          {/* Seletor de Enquadramento de Tela */}
          <div className="flex items-center gap-1 bg-[#edf5f0] dark:bg-[#081a13] p-1 rounded-xl border border-[#d2e4d8] dark:border-[#153a2d]">
            <span className="text-[10px] font-bold text-slate-500 uppercase px-1 hidden md:flex items-center gap-1">
              <LayoutGrid className="w-2.5 h-2.5" /> Enquadramento:
            </span>
            <button
              onClick={() => setViewMode('fit')}
              title="Ajusta todas as colunas para caber na tela sem rolagem horizontal"
              className={`px-2.5 py-0.5 rounded-lg text-[10px] font-bold transition-all ${
                viewMode === 'fit'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Ajustar à Tela
            </button>
            <button
              onClick={() => setViewMode('standard')}
              title="Largura padrão das colunas (288px)"
              className={`px-2.5 py-0.5 rounded-lg text-[10px] font-bold transition-all ${
                viewMode === 'standard'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Padrão
            </button>
            <button
              onClick={() => setViewMode('expanded')}
              title="Colunas largas para maior espaço interno"
              className={`px-2.5 py-0.5 rounded-lg text-[10px] font-bold transition-all ${
                viewMode === 'expanded'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Expandido
            </button>
          </div>

          {(selectedCategory || selectedEnv || selectedType) && (
            <button
              onClick={() => {
                setSelectedCategory(null);
                setSelectedEnv(null);
                setSelectedType(null);
              }}
              className="flex items-center gap-1 text-[11px] text-rose-600 dark:text-rose-400 hover:underline shrink-0 font-medium"
            >
              <X className="w-3.5 h-3.5" />
              <span>Limpar filtros</span>
            </button>
          )}
        </div>
      </div>

      {/* Kanban Board Container: Altura 100% alinhada */}
      <main className="flex-1 p-4 sm:p-5 overflow-x-auto overflow-y-hidden select-none">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnd={handleDragEnd}
        >
          <div
            className={`flex items-stretch gap-4 h-full pb-2 ${
              viewMode === 'fit' ? 'w-full' : 'min-w-max'
            }`}
          >
            {filteredColumns.map((col) => (
              <ColumnContainer
                key={col.id}
                column={col}
                cards={col.cards}
                onCardClick={(c) => setSelectedCard(c)}
                onAddCardClick={(colId) => {
                  setManualTargetColumnId(colId);
                  setIsPromptModalOpen(true);
                }}
                recentlyMovedCardId={recentlyMovedCardId}
                viewMode={viewMode}
              />
            ))}
          </div>

          <DragOverlay>
            {activeCard ? <CardItem card={activeCard} onClick={() => {}} /> : null}
          </DragOverlay>
        </DndContext>
      </main>

      {/* Modais */}
      <CardModal
        card={selectedCard}
        isOpen={Boolean(selectedCard)}
        onClose={() => setSelectedCard(null)}
        onCardUpdated={reloadBoard}
        onCardDeleted={reloadBoard}
      />

      <PromptToCardModal
        isOpen={isPromptModalOpen}
        onClose={() => setIsPromptModalOpen(false)}
        columns={board.columns}
        onCardCreated={reloadBoard}
        boardId={board.id}
      />

      <TicketIngestionModal
        isOpen={isTicketModalOpen}
        onClose={() => setIsTicketModalOpen(false)}
        columns={board.columns}
        onCardCreated={reloadBoard}
        boardId={board.id}
      />

      <ImportMdModal
        isOpen={isImportMdModalOpen}
        onClose={() => setIsImportMdModalOpen(false)}
        boardId={board.id}
        boardName={board.name}
        columns={board.columns}
        onCardsImported={reloadBoard}
      />

      {/* Modal Popup de Confirmação para Excluir Projeto */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-[#0c231b] border border-rose-200/80 dark:border-rose-900/60 w-full max-w-md rounded-2xl shadow-2xl overflow-hidden animate-scale-up">
            {/* Header com Alerta */}
            <div className="p-5 border-b border-[#f0dede] dark:border-[#2d1717] bg-rose-50/70 dark:bg-[#201010]/60 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-100 dark:bg-rose-950/80 text-rose-600 dark:text-rose-400 flex items-center justify-center border border-rose-200 dark:border-rose-900/80 shadow-xs">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-rose-950 dark:text-rose-100">
                    Excluir Projeto
                  </h3>
                  <p className="text-[11px] text-rose-700/80 dark:text-rose-300/70">
                    Ação permanente e irreversível
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  if (!isDeletingProject) {
                    setIsDeleteModalOpen(false);
                    setDeleteProjectError('');
                  }
                }}
                disabled={isDeletingProject}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Conteúdo Explicativo */}
            <div className="p-6 space-y-4">
              {deleteProjectError && (
                <div className="p-3 rounded-xl bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200 text-xs border border-rose-300 dark:border-rose-900">
                  {deleteProjectError}
                </div>
              )}

              <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                Tem certeza de que deseja excluir o projeto atual{' '}
                <strong className="text-slate-900 dark:text-white font-bold underline decoration-rose-400 decoration-2">
                  "{board.name}"
                </strong>
                ?
              </p>

              <div className="p-3.5 rounded-xl bg-[#fbf5f5] dark:bg-[#180e0e] border border-rose-200/70 dark:border-rose-900/50 space-y-2 text-xs">
                <div className="flex items-center gap-2 text-rose-700 dark:text-rose-300 font-semibold text-[11px]">
                  <span>O que será removido definitivamente:</span>
                </div>
                <ul className="text-[11px] text-slate-600 dark:text-slate-300 space-y-1 list-disc list-inside">
                  <li>Todas as colunas e cartões deste quadro Kanban</li>
                  <li>Todas as métricas analíticas e histórico</li>
                  <li>Documentos .md vinculados a este projeto</li>
                </ul>
              </div>
            </div>

            {/* Ações */}
            <div className="px-6 py-4 border-t border-[#dbe8e0] dark:border-[#153a2d] bg-[#f8faf9] dark:bg-[#091f17] flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setIsDeleteModalOpen(false);
                  setDeleteProjectError('');
                }}
                disabled={isDeletingProject}
                className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#123025] rounded-xl transition-colors disabled:opacity-50"
              >
                Cancelar
              </button>

              <button
                type="button"
                onClick={handleDeleteProject}
                disabled={isDeletingProject}
                className="flex items-center gap-2 bg-rose-600 hover:bg-rose-700 text-white px-5 py-2 rounded-xl text-xs font-semibold shadow-sm transition-all disabled:opacity-50 hover:scale-[1.02] active:scale-[0.98]"
              >
                {isDeletingProject ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Excluindo...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Sim, Excluir Projeto</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

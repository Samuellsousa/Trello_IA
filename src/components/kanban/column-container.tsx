'use client';

import React from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Plus, AlertTriangle, Layers } from 'lucide-react';
import { Column } from '@/core/domain/entities/column.entity';
import { Card } from '@/core/domain/entities/card.entity';
import { CardItem } from './card-item';

interface ColumnContainerProps {
  column: Column;
  cards: Card[];
  onCardClick: (card: Card) => void;
  onAddCardClick: (columnId: string) => void;
  recentlyMovedCardId?: string | null;
  viewMode?: 'fit' | 'standard' | 'expanded';
}

interface ColumnStageTheme {
  topBarColor: string;
  dotColor: string;
  badgeBg: string;
  badgeText: string;
  headerBorder: string;
  containerBg: string;
  containerBorder: string;
}

function getColumnStageTheme(title: string): ColumnStageTheme {
  const t = title.toLowerCase();
  if (t.includes('conclu') || t.includes('done') || t.includes('finaliz')) {
    return {
      topBarColor: 'bg-emerald-500',
      dotColor: 'bg-emerald-500',
      badgeBg: 'bg-emerald-100 dark:bg-emerald-950/80',
      badgeText: 'text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700/80',
      headerBorder: 'border-emerald-200/80 dark:border-emerald-900/60',
      containerBg: 'bg-[#edf6f1] dark:bg-[#0c241b]',
      containerBorder: 'border-[#b6dec9] dark:border-[#1d503b]',
    };
  }
  if (t.includes('revis') || t.includes('test') || t.includes('review') || t.includes('qa')) {
    return {
      topBarColor: 'bg-purple-500',
      dotColor: 'bg-purple-500',
      badgeBg: 'bg-purple-100 dark:bg-purple-950/80',
      badgeText: 'text-purple-800 dark:text-purple-300 border-purple-300 dark:border-purple-700/80',
      headerBorder: 'border-purple-200/80 dark:border-purple-900/60',
      containerBg: 'bg-[#f4f0f8] dark:bg-[#161224]',
      containerBorder: 'border-[#d4c3e8] dark:border-[#382654]',
    };
  }
  if (t.includes('progresso') || t.includes('progress') || t.includes('andamento') || t.includes('fazendo')) {
    return {
      topBarColor: 'bg-sky-500',
      dotColor: 'bg-sky-500',
      badgeBg: 'bg-sky-100 dark:bg-sky-950/80',
      badgeText: 'text-sky-800 dark:text-sky-300 border-sky-300 dark:border-sky-700/80',
      headerBorder: 'border-blue-200/80 dark:border-blue-900/60',
      containerBg: 'bg-[#eef4fa] dark:bg-[#0d1d2b]',
      containerBorder: 'border-[#bed4ed] dark:border-[#1e3c5a]',
    };
  }
  if (t.includes('fazer') || t.includes('todo') || t.includes('to do')) {
    return {
      topBarColor: 'bg-amber-500',
      dotColor: 'bg-amber-500',
      badgeBg: 'bg-amber-100 dark:bg-amber-950/80',
      badgeText: 'text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-700/80',
      headerBorder: 'border-amber-200/80 dark:border-amber-900/60',
      containerBg: 'bg-[#faf5eb] dark:bg-[#201b10]',
      containerBorder: 'border-[#ecd8b5] dark:border-[#4d3c1d]',
    };
  }
  // Default / Backlog
  return {
    topBarColor: 'bg-slate-500',
    dotColor: 'bg-slate-500',
    badgeBg: 'bg-slate-200/80 dark:bg-slate-800',
    badgeText: 'text-slate-800 dark:text-slate-200 border-slate-300 dark:border-slate-700',
    headerBorder: 'border-slate-200 dark:border-slate-800',
    containerBg: 'bg-[#edf2f0] dark:bg-[#0c1f19]',
    containerBorder: 'border-[#cbdad2] dark:border-[#1d4335]',
  };
}

export function ColumnContainer({
  column,
  cards,
  onCardClick,
  onAddCardClick,
  recentlyMovedCardId,
  viewMode = 'fit',
}: ColumnContainerProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: column.id,
    data: {
      type: 'Column',
      column,
    },
  });

  const isWipExceeded = column.wipLimit ? cards.length > column.wipLimit : false;
  const stageTheme = getColumnStageTheme(column.title);

  // Sizing adaptativo de acordo com o modo de enquadramento
  const sizingClasses =
    viewMode === 'fit'
      ? 'flex-1 min-w-[210px] max-w-[340px]'
      : viewMode === 'standard'
      ? 'w-72 shrink-0'
      : 'w-88 shrink-0';

  return (
    <div
      ref={setNodeRef}
      className={`${sizingClasses} flex flex-col rounded-2xl ${stageTheme.containerBg} border ${stageTheme.containerBorder} transition-all h-full min-h-[460px] shadow-2xs relative overflow-hidden ${
        isOver
          ? 'ring-2 ring-emerald-500/80 shadow-lg shadow-emerald-500/15 scale-[1.01]'
          : ''
      }`}
    >
      {/* Faixa Colorida Superior por Etapa */}
      <div className={`h-1.5 w-full ${stageTheme.topBarColor} shrink-0`} />

      {/* Header da Coluna */}
      <div className={`p-3.5 flex items-center justify-between border-b ${stageTheme.headerBorder}`}>
        <div className="flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full ${stageTheme.dotColor} shrink-0`} />
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            {column.title}
          </h2>
          <span
            className={`text-xs font-bold px-2 py-0.5 rounded-full border ${
              isWipExceeded
                ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30'
                : `${stageTheme.badgeBg} ${stageTheme.badgeText} shadow-2xs`
            }`}
          >
            {cards.length}
            {column.wipLimit ? ` / ${column.wipLimit}` : ''}
          </span>
        </div>

        {/* WIP limit alert */}
        {isWipExceeded && (
          <span
            title={`Limite de trabalho em progresso excedido (${cards.length}/${column.wipLimit})`}
            className="flex items-center gap-1 text-[11px] text-rose-600 dark:text-rose-400 font-semibold"
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">WIP</span>
          </span>
        )}
      </div>

      {/* Lista de Cartões Sortable */}
      <div className="p-3 space-y-2.5 flex-1 overflow-y-auto">
        <SortableContext items={cards.map((c) => c.id)} strategy={verticalListSortingStrategy}>
          {cards.map((card) => (
            <CardItem
              key={card.id}
              card={card}
              onClick={onCardClick}
              isRecentlyMoved={card.id === recentlyMovedCardId}
            />
          ))}
        </SortableContext>

        {cards.length === 0 && (
          <div className="py-9 px-4 text-center border-2 border-dashed border-slate-300/80 dark:border-[#1d4c38] rounded-xl text-xs text-slate-500 dark:text-slate-400 font-medium bg-white/40 dark:bg-[#071712]/30">
            <Layers className="w-5 h-5 mx-auto mb-1.5 opacity-40 text-slate-500 dark:text-slate-400" />
            Arraste ou crie uma tarefa aqui
          </div>
        )}
      </div>

      {/* Botão Inferior de Adicionar Tarefa */}
      <div className={`p-2.5 border-t ${stageTheme.headerBorder}`}>
        <button
          onClick={() => onAddCardClick(column.id)}
          className="w-full py-2 px-3 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-emerald-950 dark:hover:text-white bg-white/60 dark:bg-[#0f291f]/60 hover:bg-white dark:hover:bg-[#133729] border border-slate-200/80 dark:border-[#194635] hover:border-emerald-300 dark:hover:border-emerald-600 shadow-2xs flex items-center justify-center gap-1.5 transition-all"
        >
          <Plus className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
          <span>Adicionar cartão</span>
        </button>
      </div>
    </div>
  );
}

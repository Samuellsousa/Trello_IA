'use client';

import React from 'react';
import { Button, Input, Tag, Tooltip } from 'antd';
import { Sparkles, Plus, Code2, Search, Trash2, Headphones, FileCode2 } from 'lucide-react';
import { ProjectTechStack } from '@/core/domain/entities/tech-stack.entity';
import { Card } from '@/core/domain/entities/card.entity';
import { NotificationsBell } from './notifications-bell';

interface HeaderProps {
  title: string;
  subtitle?: string;
  techStack?: ProjectTechStack;
  cards?: Card[];
  onOpenAiPromptModal?: () => void;
  onOpenTicketModal?: () => void;
  onOpenImportMdModal?: () => void;
  onOpenNewCardModal?: () => void;
  onSearchChange?: (val: string) => void;
  onSelectCard?: (card: Card) => void;
  searchValue?: string;
  onDeleteProject?: () => void;
}

export function Header({
  title,
  subtitle,
  techStack,
  cards = [],
  onOpenAiPromptModal,
  onOpenTicketModal,
  onOpenImportMdModal,
  onOpenNewCardModal,
  onSearchChange,
  onSelectCard,
  searchValue = '',
  onDeleteProject,
}: HeaderProps) {
  const allTechs = [
    ...(techStack?.frameworks || []),
    ...(techStack?.languages || []),
    ...(techStack?.databases || []),
    ...(techStack?.devops || []),
  ].slice(0, 5);

  return (
    <header className="border-b border-[#dce9e1] dark:border-[#14372b] bg-white/85 dark:bg-[#071712]/90 backdrop-blur-md px-6 py-3.5 sticky top-0 z-20 transition-colors duration-200">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Title & Tech Badges */}
        <div className="min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-lg font-bold text-emerald-950 dark:text-emerald-50 tracking-tight truncate">
              {title}
            </h1>
            {techStack && allTechs.length > 0 && (
              <div className="hidden xl:flex items-center gap-1 ml-1">
                {allTechs.map((tech) => (
                  <Tag
                    key={tech.id}
                    color="green"
                    className="m-0 inline-flex items-center gap-1 text-[11px] font-medium"
                  >
                    <Code2 className="w-2.5 h-2.5" />
                    {tech.name}
                  </Tag>
                ))}
              </div>
            )}
          </div>
          {subtitle && (
            <p className="text-xs text-emerald-800/70 dark:text-emerald-300/60 mt-0.5 truncate">
              {subtitle}
            </p>
          )}
        </div>

        {/* Actions & Search (Ant Design Controls) */}
        <div className="flex items-center gap-2 flex-wrap">
          {onSearchChange && (
            <Input
              prefix={<Search className="w-3.5 h-3.5 text-slate-400" />}
              placeholder="Filtrar tarefas..."
              value={searchValue}
              onChange={(e) => onSearchChange(e.target.value)}
              allowClear
              className="w-40 sm:w-52"
            />
          )}

          {onOpenTicketModal && (
            <Tooltip title="Cadastrar Chamado ou Incidente com IA">
              <Button
                danger
                type="primary"
                icon={<Headphones className="w-3.5 h-3.5" />}
                onClick={onOpenTicketModal}
              >
                Novo Chamado IA
              </Button>
            </Tooltip>
          )}

          {onOpenImportMdModal && (
            <Tooltip title="Alimentar projeto com etapas e tarefas de um arquivo .md">
              <Button
                icon={<FileCode2 className="w-3.5 h-3.5" />}
                onClick={onOpenImportMdModal}
                className="!border-teal-600 !text-teal-700 dark:!text-teal-300 hover:!bg-teal-50 dark:hover:!bg-teal-950/40"
              >
                Importar .md
              </Button>
            </Tooltip>
          )}

          {onOpenAiPromptModal && (
            <Button
              type="primary"
              icon={<Sparkles className="w-3.5 h-3.5" />}
              onClick={onOpenAiPromptModal}
            >
              Criar com IA
            </Button>
          )}

          {onOpenNewCardModal && (
            <Button
              icon={<Plus className="w-3.5 h-3.5" />}
              onClick={onOpenNewCardModal}
            >
              Nova Tarefa
            </Button>
          )}

          <NotificationsBell cards={cards} onSelectCard={onSelectCard} />

          {onDeleteProject && (
            <Tooltip title="Excluir este Projeto">
              <Button
                type="text"
                danger
                icon={<Trash2 className="w-4 h-4" />}
                onClick={onDeleteProject}
              />
            </Tooltip>
          )}
        </div>
      </div>
    </header>
  );
}

'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Select, Tooltip, Tag, type SelectProps } from 'antd';
import {
  Kanban,
  BarChart3,
  FileCode2,
  Cpu,
  Layers,
  Compass,
  Building2,
  ArrowLeft,
  FolderKanban,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { ThemeToggle } from '../theme/theme-toggle';

interface ProjectOption {
  id: string;
  name: string;
  groupId?: string;
}

interface GroupOption {
  id: string;
  name: string;
}

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [groups, setGroups] = useState<GroupOption[]>([]);
  const [isCollapsed, setIsCollapsed] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const fetchData = async () => {
      try {
        const [pRes, gRes] = await Promise.all([fetch('/api/boards'), fetch('/api/groups')]);
        if (pRes.ok && isMounted) {
          const pData = await pRes.json();
          setProjects(pData.map((p: any) => ({ id: p.id, name: p.name, groupId: p.groupId })));
        }
        if (gRes.ok && isMounted) {
          const gData = await gRes.json();
          setGroups(gData.map((g: any) => ({ id: g.id, name: g.name })));
        }
      } catch (e) {
        // Fallback silencioso
      }
    };
    fetchData();
    return () => {
      isMounted = false;
    };
  }, [pathname]);

  let activeBoardId = 'board-default';
  if (pathname.startsWith('/board/')) {
    activeBoardId = pathname.split('/board/')[1]?.split('/')[0] || 'board-default';
  } else if (searchParams.get('boardId')) {
    activeBoardId = searchParams.get('boardId')!;
  } else if (projects.length > 0) {
    activeBoardId = projects[0].id;
  }

  const isHubActive = pathname === '/';
  const isKanbanActive = pathname.startsWith('/board/');
  const isDashboardActive = pathname === '/dashboard';
  const isDocsActive = pathname === '/docs';

  const currentProject = projects.find((p) => p.id === activeBoardId);
  const currentProjectName = currentProject?.name || 'Projeto Atual';
  const currentGroup = groups.find((g) => g.id === currentProject?.groupId);

  // Opções agrupadas por Empresa / Grupo para o Select do Ant Design
  const groupedProjectOptions = useMemo<SelectProps['options']>(() => {
    if (groups.length === 0) {
      return projects.map((p) => ({ label: p.name, value: p.id }));
    }
    return groups
      .map((g) => {
        const gProjects = projects.filter((p) => p.groupId === g.id);
        if (gProjects.length === 0) return null;
        return {
          label: g.name,
          options: gProjects.map((p) => ({ label: p.name, value: p.id })),
        };
      })
      .filter((item): item is { label: string; options: Array<{ label: string; value: string }> } =>
        Boolean(item)
      );
  }, [groups, projects]);

  const handleProjectSwitch = (newId: string) => {
    if (pathname.startsWith('/board/')) {
      router.push(`/board/${newId}`);
    } else if (pathname === '/dashboard') {
      router.push(`/dashboard?boardId=${newId}`);
    } else if (pathname === '/docs') {
      router.push(`/docs?boardId=${newId}`);
    } else {
      router.push(`/board/${newId}`);
    }
  };

  return (
    <aside
      className={`${
        isCollapsed ? 'w-16' : 'w-64'
      } bg-[#eef6f2] dark:bg-[#0c221a] border-r border-[#d5e7dd] dark:border-[#14372b] flex flex-col h-screen shrink-0 sticky top-0 backdrop-blur-md z-30 transition-all duration-300 select-none`}
    >
      {/* Brand Header */}
      {isCollapsed ? (
        <div className="p-3 border-b border-[#d5e7dd] dark:border-[#14372b] flex flex-col items-center gap-2.5">
          <Tooltip title="Kanban Open Source — Grupos & Projetos" placement="right">
            <Link
              href="/"
              className="w-9 h-9 rounded-xl bg-emerald-600 dark:bg-emerald-500 flex items-center justify-center text-white shadow-sm hover:scale-105 transition-transform"
            >
              <Compass className="w-5 h-5" />
            </Link>
          </Tooltip>
          <Tooltip title="Expandir menu lateral" placement="right">
            <button
              onClick={() => setIsCollapsed(false)}
              className="p-1.5 rounded-lg text-emerald-800 dark:text-emerald-300 hover:bg-[#dfeee5] dark:hover:bg-[#123025] transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </Tooltip>
          <ThemeToggle />
        </div>
      ) : (
        <div className="p-4 border-b border-[#d5e7dd] dark:border-[#14372b] flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 group min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 dark:bg-emerald-500 flex items-center justify-center text-white font-semibold shadow-sm group-hover:scale-105 transition-transform shrink-0">
              <Compass className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="font-bold text-emerald-950 dark:text-emerald-100 tracking-tight text-[13px] flex items-center gap-1.5 truncate">
                <span className="truncate">Kanban Open Source</span>
              </h1>
              <p className="text-[10px] text-emerald-800/70 dark:text-emerald-300/60 flex items-center gap-1">
                <span>Ant Design • Clean Code</span>
              </p>
            </div>
          </Link>
          <div className="flex items-center gap-1 shrink-0">
            <ThemeToggle />
            <Tooltip title="Recolher menu">
              <button
                onClick={() => setIsCollapsed(true)}
                className="p-1 rounded-lg text-emerald-800/70 hover:text-emerald-950 dark:text-emerald-300/70 dark:hover:text-emerald-100 hover:bg-[#dfeee5] dark:hover:bg-[#123025] transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </Tooltip>
          </div>
        </div>
      )}

      {/* Navigation */}
      <nav className={`space-y-4 flex-1 overflow-y-auto ${isCollapsed ? 'p-2' : 'p-3.5'}`}>
        {/* Hub Principal (Grupos & Empresas) */}
        <div className="space-y-1">
          <Tooltip title={isCollapsed ? 'Grupos & Projetos' : ''} placement="right">
            <Link
              href="/"
              className={`flex items-center ${
                isCollapsed ? 'justify-center p-2.5' : 'justify-between px-3 py-2'
              } rounded-xl text-xs font-semibold transition-all ${
                isHubActive
                  ? 'bg-emerald-700 dark:bg-emerald-600 text-white shadow-sm'
                  : 'text-emerald-950 dark:text-emerald-100 hover:bg-[#dfeee5] dark:hover:bg-[#123025]'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Building2
                  className={`w-4 h-4 ${
                    isHubActive ? 'text-white' : 'text-emerald-700 dark:text-emerald-400'
                  }`}
                />
                {!isCollapsed && <span>Grupos & Projetos</span>}
              </div>
              {!isCollapsed && groups.length > 0 && (
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                    isHubActive
                      ? 'bg-emerald-800 text-white'
                      : 'bg-emerald-200/70 dark:bg-[#153a2d] text-emerald-800 dark:text-emerald-300'
                  }`}
                >
                  {groups.length}
                </span>
              )}
            </Link>
          </Tooltip>

          {/* Atalhos Rápidos dos Grupos */}
          {!isCollapsed && groups.length > 0 && (
            <div className="pl-2 pt-1 space-y-0.5">
              {groups.map((g) => {
                const isGroupActive = isHubActive && searchParams.get('groupId') === g.id;
                const count = projects.filter((p) => p.groupId === g.id).length;
                return (
                  <Link
                    key={g.id}
                    href={`/?groupId=${encodeURIComponent(g.id)}`}
                    className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-colors ${
                      isGroupActive
                        ? 'bg-emerald-600/15 text-emerald-900 dark:text-emerald-200 font-semibold'
                        : 'text-emerald-900/75 dark:text-emerald-200/70 hover:bg-[#dfeee5] dark:hover:bg-[#123025]'
                    }`}
                  >
                    <span className="truncate">{g.name}</span>
                    <span className="text-[10px] text-emerald-800/60 dark:text-emerald-300/60 font-mono">
                      {count}
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Contexto do Projeto Ativo */}
        <div className="pt-2 border-t border-[#d8eade] dark:border-[#14372b]/70 space-y-2">
          {!isCollapsed && (
            <div className="px-2 flex items-center justify-between">
              <span className="text-[10px] font-bold tracking-wider text-emerald-800/60 dark:text-emerald-400/50 uppercase">
                Projeto Ativo
              </span>
              {!isHubActive && (
                <Link
                  href={currentGroup ? `/?groupId=${encodeURIComponent(currentGroup.id)}` : '/'}
                  className="text-[10px] text-emerald-700 dark:text-emerald-400 hover:underline flex items-center gap-0.5 font-medium"
                >
                  <ArrowLeft className="w-2.5 h-2.5" />
                  <span>{currentGroup ? currentGroup.name : 'Trocar'}</span>
                </Link>
              )}
            </div>
          )}

          {/* Card Seletor do Projeto Agrupado por Empresa */}
          {!isCollapsed ? (
            <div className="p-2.5 rounded-xl bg-white/85 dark:bg-[#0e271e] border border-[#d5e7dd] dark:border-[#184233] space-y-2 shadow-2xs">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-lg bg-emerald-100 dark:bg-[#153a2d] text-emerald-800 dark:text-emerald-300 flex items-center justify-center shrink-0">
                  <FolderKanban className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <span className="text-xs font-semibold text-emerald-950 dark:text-emerald-100 truncate block">
                    {currentProjectName}
                  </span>
                  {currentGroup && (
                    <span className="text-[10px] text-emerald-700/80 dark:text-emerald-400/80 truncate block">
                      {currentGroup.name}
                    </span>
                  )}
                </div>
              </div>

              {projects.length > 1 && (
                <Select
                  size="small"
                  value={activeBoardId}
                  onChange={handleProjectSwitch}
                  className="w-full text-[11px]"
                  options={groupedProjectOptions}
                />
              )}
            </div>
          ) : (
            <Tooltip title={`Projeto Ativo: ${currentProjectName}`} placement="right">
              <div className="flex justify-center p-2 rounded-xl bg-white/70 dark:bg-[#0e271e] text-emerald-700 dark:text-emerald-300 border border-[#d5e7dd] dark:border-[#184233]">
                <FolderKanban className="w-4 h-4" />
              </div>
            </Tooltip>
          )}

          {/* Links do Projeto Específico */}
          <div className="space-y-1 pt-1">
            <Tooltip title={isCollapsed ? 'Quadro Kanban' : ''} placement="right">
              <Link
                href={`/board/${activeBoardId}`}
                className={`flex items-center ${
                  isCollapsed ? 'justify-center p-2.5' : 'justify-between px-3 py-2'
                } rounded-xl text-xs font-medium transition-all ${
                  isKanbanActive
                    ? 'bg-emerald-700 dark:bg-emerald-600/40 text-white dark:text-emerald-100 shadow-sm font-semibold'
                    : 'text-emerald-900/80 dark:text-emerald-200/70 hover:bg-[#dfeee5] dark:hover:bg-[#123025]'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Kanban
                    className={`w-4 h-4 ${
                      isKanbanActive ? 'text-white' : 'text-emerald-700/80 dark:text-emerald-400/70'
                    }`}
                  />
                  {!isCollapsed && <span>Quadro Kanban</span>}
                </div>
              </Link>
            </Tooltip>

            <Tooltip title={isCollapsed ? 'Dashboard & Métricas' : ''} placement="right">
              <Link
                href={`/dashboard?boardId=${activeBoardId}`}
                className={`flex items-center ${
                  isCollapsed ? 'justify-center p-2.5' : 'justify-between px-3 py-2'
                } rounded-xl text-xs font-medium transition-all ${
                  isDashboardActive
                    ? 'bg-emerald-700 dark:bg-emerald-600/40 text-white dark:text-emerald-100 shadow-sm font-semibold'
                    : 'text-emerald-900/80 dark:text-emerald-200/70 hover:bg-[#dfeee5] dark:hover:bg-[#123025]'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <BarChart3
                    className={`w-4 h-4 ${
                      isDashboardActive
                        ? 'text-white'
                        : 'text-emerald-700/80 dark:text-emerald-400/70'
                    }`}
                  />
                  {!isCollapsed && <span>Dashboard & Métricas</span>}
                </div>
              </Link>
            </Tooltip>

            <Tooltip title={isCollapsed ? 'Documentos & IA (.md)' : ''} placement="right">
              <Link
                href={`/docs?boardId=${activeBoardId}`}
                className={`flex items-center ${
                  isCollapsed ? 'justify-center p-2.5' : 'justify-between px-3 py-2'
                } rounded-xl text-xs font-medium transition-all ${
                  isDocsActive
                    ? 'bg-emerald-700 dark:bg-emerald-600/40 text-white dark:text-emerald-100 shadow-sm font-semibold'
                    : 'text-emerald-900/80 dark:text-emerald-200/70 hover:bg-[#dfeee5] dark:hover:bg-[#123025]'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <FileCode2
                    className={`w-4 h-4 ${
                      isDocsActive ? 'text-white' : 'text-emerald-700/80 dark:text-emerald-400/70'
                    }`}
                  />
                  {!isCollapsed && <span>Documentos & IA (.md)</span>}
                </div>
                {!isCollapsed && (
                  <Tag color={isDocsActive ? 'success' : 'green'} className="m-0 text-[10px] leading-tight px-1.5">
                    RAG
                  </Tag>
                )}
              </Link>
            </Tooltip>
          </div>
        </div>

        {/* Assistente Ativo Info */}
        {!isCollapsed && (
          <div className="pt-2">
            <div className="p-3 rounded-xl bg-white/75 dark:bg-[#0f291f] border border-[#d5e7dd] dark:border-[#1a4435] space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-emerald-800 dark:text-emerald-300 font-semibold text-[11px]">
                  <Cpu className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>RAG & Parser .md</span>
                </div>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              </div>
              <p className="text-[11px] text-emerald-900/70 dark:text-emerald-200/60 leading-relaxed">
                Leitura de especificações .md e apoio cognitivo contextual.
              </p>
            </div>
          </div>
        )}
      </nav>

      {/* Footer Info */}
      <div
        className={`border-t border-[#d5e7dd] dark:border-[#14372b] text-[11px] text-emerald-800/75 dark:text-emerald-300/70 flex flex-col gap-1 ${
          isCollapsed ? 'items-center p-2.5' : 'px-3.5 py-3'
        }`}
      >
        {!isCollapsed ? (
          <>
            <div className="flex items-center justify-between w-full">
              <div className="flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span className="font-medium">Ant Design + Clean</span>
              </div>
              <span className="text-[10px] bg-emerald-200/60 dark:bg-emerald-900/40 text-emerald-900 dark:text-emerald-200 px-1.5 py-0.5 rounded font-mono">
                OSS v2.1
              </span>
            </div>
            <div className="text-[10px] text-emerald-900/65 dark:text-emerald-200/60 pt-0.5">
              Desenvolvido por <strong className="text-emerald-950 dark:text-emerald-100 font-semibold">Samuel Sousa</strong>
            </div>
          </>
        ) : (
          <Tooltip title="Desenvolvido por Samuel Sousa — OSS v2.1" placement="right">
            <span className="text-[10px] font-mono font-bold text-emerald-700 dark:text-emerald-400 cursor-default">
              SS
            </span>
          </Tooltip>
        )}
      </div>
    </aside>
  );
}

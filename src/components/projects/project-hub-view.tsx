'use client';

import React, { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Card,
  Button,
  Input,
  Modal,
  Tag,
  Progress,
  Segmented,
  Statistic,
  Breadcrumb,
  Select,
  Tooltip,
  Empty,
  Space,
  Typography,
  Alert,
  App as AntdApp,
} from 'antd';
import {
  FolderKanban,
  Plus,
  Search,
  CheckCircle2,
  Clock,
  FileCode2,
  ArrowRight,
  ArrowLeft,
  Boxes,
  TrendingUp,
  Compass,
  Trash2,
  AlertTriangle,
  Headphones,
  Pencil,
  Building2,
  FolderInput,
  Layers,
} from 'lucide-react';
import { ProjectSummary } from '@/core/domain/entities/board.entity';
import { GroupSummary } from '@/core/domain/entities/group.entity';
import { findCategoryMeta } from '@/core/domain/constants/task-categories';
import { getGroupAccentHex } from '@/core/domain/constants/group-themes';
import { ThemeToggle } from '../theme/theme-toggle';
import { TicketIngestionModal } from '../kanban/ticket-ingestion-modal';
import { CreateProjectFromMdModal } from './create-project-from-md-modal';
import { GroupFormModal, GROUP_ICON_COMPONENTS } from './group-form-modal';

const { Text, Paragraph } = Typography;
const { TextArea } = Input;

interface ProjectHubViewProps {
  initialGroups: GroupSummary[];
  initialProjects: ProjectSummary[];
}

const DEFAULT_STACK_OPTIONS = [
  'Next.js 14',
  'React',
  'TypeScript',
  'Node.js',
  'Ant Design',
  'Tailwind CSS',
  'PostgreSQL',
  'MongoDB',
  'Docker',
  'Python',
  'FastAPI',
  'Redis',
];

export function ProjectHubView({ initialGroups, initialProjects }: ProjectHubViewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { message } = AntdApp.useApp();

  const [groups, setGroups] = useState<GroupSummary[]>(initialGroups);
  const [projects, setProjects] = useState<ProjectSummary[]>(initialProjects);

  // Navegação de 2 níveis: null = tela de Grupos, string = dentro de um Grupo específico
  const initialGroupParam = searchParams.get('groupId');
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(initialGroupParam);
  const [viewScope, setViewScope] = useState<'groups' | 'all_projects'>(
    initialGroupParam ? 'groups' : 'groups'
  );
  const [searchQuery, setSearchQuery] = useState('');

  // Modais de Grupo
  const [isGroupModalOpen, setIsGroupModalOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<GroupSummary | null>(null);
  const [groupToDelete, setGroupToDelete] = useState<GroupSummary | null>(null);
  const [isDeletingGroup, setIsDeletingGroup] = useState(false);

  // Modais de Projeto / IA / Chamado
  const [isCreateProjectOpen, setIsCreateProjectOpen] = useState(false);
  const [isCreateFromMdOpen, setIsCreateFromMdOpen] = useState(false);
  const [isTicketModalOpen, setIsTicketModalOpen] = useState(false);

  // Formulário Novo Projeto
  const [projectName, setProjectName] = useState('');
  const [projectDescription, setProjectDescription] = useState('');
  const [projectGroupId, setProjectGroupId] = useState<string>(
    initialGroupParam || initialGroups[0]?.id || ''
  );
  const [selectedTechs, setSelectedTechs] = useState<string[]>([
    'TypeScript',
    'Next.js 14',
    'Ant Design',
  ]);
  const [customTechInput, setCustomTechInput] = useState('');
  const [isSubmittingProject, setIsSubmittingProject] = useState(false);
  const [projectFormError, setProjectFormError] = useState('');

  // Modal Excluir Projeto
  const [projectToDelete, setProjectToDelete] = useState<ProjectSummary | null>(null);
  const [isDeletingProject, setIsDeletingProject] = useState(false);
  const [deleteProjectError, setDeleteProjectError] = useState('');

  // Sincronizar URL param
  useEffect(() => {
    const param = searchParams.get('groupId');
    setSelectedGroupId(param);
    if (param) {
      setProjectGroupId(param);
    }
  }, [searchParams]);

  const reloadHubData = async () => {
    try {
      const [gRes, pRes] = await Promise.all([fetch('/api/groups'), fetch('/api/boards')]);
      if (gRes.ok) setGroups(await gRes.json());
      if (pRes.ok) setProjects(await pRes.json());
      router.refresh();
    } catch (e) {
      console.error('Erro ao recarregar dados do Hub:', e);
    }
  };

  const activeGroup = useMemo(
    () => groups.find((g) => g.id === selectedGroupId) || null,
    [groups, selectedGroupId]
  );

  const handleSelectGroup = (groupId: string | null) => {
    setSelectedGroupId(groupId);
    setSearchQuery('');
    if (groupId) {
      setProjectGroupId(groupId);
      router.push(`/?groupId=${encodeURIComponent(groupId)}`, { scroll: false });
    } else {
      router.push('/', { scroll: false });
    }
  };

  // Projetos no escopo atual (do grupo selecionado ou de todos)
  const scopedProjects = useMemo(() => {
    if (selectedGroupId) {
      return projects.filter((p) => p.groupId === selectedGroupId);
    }
    return projects;
  }, [projects, selectedGroupId]);

  // Busca filtrada para Projetos
  const filteredProjects = useMemo(() => {
    if (!searchQuery.trim()) return scopedProjects;
    const query = searchQuery.toLowerCase();
    return scopedProjects.filter((p) => {
      const matchName = p.name.toLowerCase().includes(query);
      const matchDesc = p.description.toLowerCase().includes(query);
      const matchCategory = p.categories?.some((c) => c.toLowerCase().includes(query));
      const matchTech = Object.values(p.techStack || {}).some((list) =>
        list?.some((item: any) => item.name.toLowerCase().includes(query))
      );
      return matchName || matchDesc || matchCategory || matchTech;
    });
  }, [scopedProjects, searchQuery]);

  // Busca filtrada para Grupos
  const filteredGroups = useMemo(() => {
    if (!searchQuery.trim()) return groups;
    const query = searchQuery.toLowerCase();
    return groups.filter(
      (g) =>
        g.name.toLowerCase().includes(query) ||
        g.description.toLowerCase().includes(query) ||
        g.projectNames.some((pn) => pn.toLowerCase().includes(query))
    );
  }, [groups, searchQuery]);

  // Estatísticas do escopo atual
  const stats = useMemo(() => {
    const source = selectedGroupId ? scopedProjects : projects;
    const totalProjects = source.length;
    const totalCards = source.reduce((acc, p) => acc + (p.totalCards || 0), 0);
    const completedCards = source.reduce((acc, p) => acc + (p.completedCards || 0), 0);
    const totalHours = source.reduce((acc, p) => acc + (p.totalEstimatedHours || 0), 0);
    const totalDocs = source.reduce((acc, p) => acc + (p.docsCount || 0), 0);
    const avgCompletion = totalCards > 0 ? Math.round((completedCards / totalCards) * 100) : 0;
    return {
      totalGroups: groups.length,
      totalProjects,
      totalCards,
      completedCards,
      totalHours,
      totalDocs,
      avgCompletion,
    };
  }, [groups.length, projects, scopedProjects, selectedGroupId]);

  const handleCreateProject = async () => {
    if (!projectName.trim()) {
      setProjectFormError('Informe o nome do projeto.');
      return;
    }

    setIsSubmittingProject(true);
    setProjectFormError('');

    try {
      const targetGroup = projectGroupId || selectedGroupId || groups[0]?.id;
      const res = await fetch('/api/boards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          groupId: targetGroup,
          name: projectName.trim(),
          description: projectDescription.trim(),
          colorTheme: 'from-emerald-600 to-teal-800',
          initialTechs: selectedTechs,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Erro ao criar projeto');
      }

      const createdBoard = await res.json();
      setIsCreateProjectOpen(false);
      setProjectName('');
      setProjectDescription('');
      message.success(`Projeto "${createdBoard.name}" criado!`);
      router.push(`/board/${createdBoard.id}`);
      router.refresh();
    } catch (err: any) {
      setProjectFormError(err.message || 'Falha na comunicação com o servidor');
    } finally {
      setIsSubmittingProject(false);
    }
  };

  const handleMoveProjectGroup = async (boardId: string, newGroupId: string) => {
    try {
      const res = await fetch('/api/boards', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ boardId, groupId: newGroupId }),
      });
      if (!res.ok) throw new Error('Falha ao mover projeto');
      const targetGroupName = groups.find((g) => g.id === newGroupId)?.name || 'novo grupo';
      message.success(`Projeto movido para "${targetGroupName}"`);
      await reloadHubData();
    } catch (err: any) {
      message.error(err.message || 'Erro ao mover projeto de grupo');
    }
  };

  const handleConfirmDeleteProject = async () => {
    if (!projectToDelete) return;
    setIsDeletingProject(true);
    setDeleteProjectError('');

    try {
      const res = await fetch(`/api/boards?boardId=${encodeURIComponent(projectToDelete.id)}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Erro ao excluir projeto');
      }
      message.success(`Projeto "${projectToDelete.name}" excluído.`);
      setProjectToDelete(null);
      await reloadHubData();
    } catch (err: any) {
      setDeleteProjectError(err.message || 'Falha ao excluir projeto');
    } finally {
      setIsDeletingProject(false);
    }
  };

  const handleConfirmDeleteGroup = async () => {
    if (!groupToDelete) return;
    setIsDeletingGroup(true);
    try {
      const res = await fetch(`/api/groups?groupId=${encodeURIComponent(groupToDelete.id)}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Erro ao excluir grupo');
      }
      message.success(`Grupo "${groupToDelete.name}" removido.`);
      if (selectedGroupId === groupToDelete.id) {
        handleSelectGroup(null);
      }
      setGroupToDelete(null);
      await reloadHubData();
    } catch (err: any) {
      message.error(err.message || 'Não foi possível excluir o grupo.');
    } finally {
      setIsDeletingGroup(false);
    }
  };

  const handleAddCustomTech = () => {
    const clean = customTechInput.trim();
    if (clean && !selectedTechs.includes(clean)) {
      setSelectedTechs([...selectedTechs, clean]);
    }
    setCustomTechInput('');
  };

  const isInsideGroup = Boolean(activeGroup);
  const showingGroupsGrid = !isInsideGroup && viewScope === 'groups';

  return (
    <div className="flex-1 flex flex-col h-screen overflow-y-auto bg-[#f4f8f5] dark:bg-[#071712] transition-colors duration-200">
      {/* Enterprise Top Header */}
      <header className="px-6 sm:px-8 py-4 border-b border-[#dce9e1] dark:border-[#14372b] bg-white/85 dark:bg-[#091f17]/90 backdrop-blur-md sticky top-0 z-20 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-emerald-600 dark:bg-emerald-500 flex items-center justify-center text-white shadow-sm shrink-0">
            {isInsideGroup ? <Building2 className="w-5 h-5" /> : <Compass className="w-5 h-5" />}
          </div>
          <div className="min-w-0">
            {isInsideGroup && activeGroup ? (
              <div className="space-y-0.5">
                <Breadcrumb
                  className="text-[11px]"
                  items={[
                    {
                      title: (
                        <button
                          onClick={() => handleSelectGroup(null)}
                          className="text-emerald-700 dark:text-emerald-400 hover:underline font-medium"
                        >
                          Grupos & Empresas
                        </button>
                      ),
                    },
                    { title: activeGroup.name },
                  ]}
                />
                <div className="flex items-center gap-2">
                  <h1 className="text-lg font-bold text-emerald-950 dark:text-emerald-50 tracking-tight truncate">
                    {activeGroup.name}
                  </h1>
                  <Tag color="green" className="m-0 font-semibold">
                    {scopedProjects.length}{' '}
                    {scopedProjects.length === 1 ? 'projeto' : 'projetos'}
                  </Tag>
                </div>
              </div>
            ) : (
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-lg font-bold text-emerald-950 dark:text-emerald-50 tracking-tight">
                    Kanban Open Source
                  </h1>
                  <Tag color="green" className="m-0 font-semibold">
                    {groups.length} {groups.length === 1 ? 'grupo' : 'grupos'}
                  </Tag>
                </div>
                <p className="text-xs text-emerald-900/65 dark:text-emerald-200/60">
                  Escolha a frente de trabalho ou empresa para gerenciar seus projetos e quadros Kanban
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Barra de Ações Ant Design */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <Input
            prefix={<Search className="w-3.5 h-3.5 text-slate-400" />}
            placeholder={
              showingGroupsGrid
                ? 'Buscar empresa, grupo ou projeto...'
                : 'Buscar projeto, tecnologia ou categoria...'
            }
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            allowClear
            className="w-56 sm:w-64"
          />

          <ThemeToggle />

          <Button
            danger
            type="primary"
            icon={<Headphones className="w-3.5 h-3.5" />}
            onClick={() => setIsTicketModalOpen(true)}
          >
            Novo Chamado IA
          </Button>

          <Button
            icon={<FileCode2 className="w-3.5 h-3.5" />}
            onClick={() => setIsCreateFromMdOpen(true)}
            className="!border-teal-600 !text-teal-700 dark:!text-teal-300 hover:!bg-teal-50 dark:hover:!bg-teal-950/40"
          >
            Criar via .md
          </Button>

          {showingGroupsGrid ? (
            <Button
              type="primary"
              icon={<Plus className="w-4 h-4" />}
              onClick={() => {
                setEditingGroup(null);
                setIsGroupModalOpen(true);
              }}
            >
              Novo Grupo
            </Button>
          ) : (
            <Button
              type="primary"
              icon={<Plus className="w-4 h-4" />}
              onClick={() => {
                setProjectGroupId(selectedGroupId || groups[0]?.id || '');
                setIsCreateProjectOpen(true);
              }}
            >
              Novo Projeto
            </Button>
          )}
        </div>
      </header>

      {/* Conteúdo Principal */}
      <main className="p-6 sm:p-8 max-w-7xl mx-auto w-full space-y-6">
        {/* Barra de Contexto / Alternador de Visualização */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          {isInsideGroup ? (
            <div className="flex items-center gap-3">
              <Button
                icon={<ArrowLeft className="w-3.5 h-3.5" />}
                onClick={() => handleSelectGroup(null)}
              >
                Voltar aos Grupos
              </Button>
              {activeGroup?.description && (
                <Text type="secondary" className="text-xs hidden md:inline">
                  {activeGroup.description}
                </Text>
              )}
            </div>
          ) : (
            <Segmented
              value={viewScope}
              onChange={(val) => setViewScope(val as 'groups' | 'all_projects')}
              options={[
                {
                  label: (
                    <span className="inline-flex items-center gap-1.5 px-1 font-semibold text-xs">
                      <Building2 className="w-3.5 h-3.5" />
                      Grupos / Empresas ({groups.length})
                    </span>
                  ),
                  value: 'groups',
                },
                {
                  label: (
                    <span className="inline-flex items-center gap-1.5 px-1 font-semibold text-xs">
                      <Boxes className="w-3.5 h-3.5" />
                      Todos os Projetos ({projects.length})
                    </span>
                  ),
                  value: 'all_projects',
                },
              ]}
            />
          )}

          {isInsideGroup && activeGroup && (
            <Space>
              <Button
                size="small"
                icon={<Pencil className="w-3 h-3" />}
                onClick={() => {
                  setEditingGroup(activeGroup);
                  setIsGroupModalOpen(true);
                }}
              >
                Editar Grupo
              </Button>
            </Space>
          )}
        </div>

        {/* KPI Strip (Ant Design Cards + Statistic) */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card size="small" className="shadow-2xs">
            <Statistic
              title={
                <span className="text-xs font-medium text-emerald-900/70 dark:text-emerald-200/70 flex items-center justify-between">
                  <span>{showingGroupsGrid ? 'Frentes / Grupos' : 'Projetos no Escopo'}</span>
                  <Boxes className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                </span>
              }
              value={showingGroupsGrid ? stats.totalGroups : stats.totalProjects}
              valueStyle={{ fontWeight: 700, fontSize: 24 }}
              suffix={
                <span className="text-[11px] font-normal text-slate-400 ml-1">
                  {showingGroupsGrid ? `(${stats.totalProjects} proj.)` : 'ativos'}
                </span>
              }
            />
          </Card>

          <Card size="small" className="shadow-2xs">
            <Statistic
              title={
                <span className="text-xs font-medium text-emerald-900/70 dark:text-emerald-200/70 flex items-center justify-between">
                  <span>Atividades Totais</span>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                </span>
              }
              value={stats.totalCards}
              valueStyle={{ fontWeight: 700, fontSize: 24 }}
              suffix={
                <span className="text-[11px] font-normal text-emerald-600 dark:text-emerald-400 ml-1">
                  ({stats.completedCards} feitas)
                </span>
              }
            />
          </Card>

          <Card size="small" className="shadow-2xs">
            <Statistic
              title={
                <span className="text-xs font-medium text-emerald-900/70 dark:text-emerald-200/70 flex items-center justify-between">
                  <span>Conclusão Média</span>
                  <TrendingUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                </span>
              }
              value={stats.avgCompletion}
              suffix="%"
              valueStyle={{ fontWeight: 700, fontSize: 24 }}
            />
            <Progress
              percent={stats.avgCompletion}
              showInfo={false}
              size="small"
              strokeColor="#059669"
              className="mt-1 mb-0"
            />
          </Card>

          <Card size="small" className="shadow-2xs">
            <Statistic
              title={
                <span className="text-xs font-medium text-emerald-900/70 dark:text-emerald-200/70 flex items-center justify-between">
                  <span>Base RAG (.md)</span>
                  <FileCode2 className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                </span>
              }
              value={stats.totalDocs}
              valueStyle={{ fontWeight: 700, fontSize: 24 }}
              suffix={
                <span className="text-[11px] font-normal text-slate-400 ml-1">
                  • {stats.totalHours}h est.
                </span>
              }
            />
          </Card>
        </section>

        {/* NÍVEL 1: GRADE PRINCIPAL DE GRUPOS / EMPRESAS */}
        {showingGroupsGrid ? (
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-emerald-950 dark:text-emerald-50 flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>Selecione um Grupo / Empresa</span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Clique em uma frente de trabalho para abrir exclusivamente os projetos dela
                </p>
              </div>
              <Button
                size="small"
                icon={<Plus className="w-3.5 h-3.5" />}
                onClick={() => {
                  setEditingGroup(null);
                  setIsGroupModalOpen(true);
                }}
              >
                Adicionar Grupo
              </Button>
            </div>

            {filteredGroups.length === 0 ? (
              <Card>
                <Empty description="Nenhum grupo encontrado com esse filtro." />
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredGroups.map((group) => {
                  const IconComp = GROUP_ICON_COMPONENTS[group.icon] || Building2;
                  const accentHex = getGroupAccentHex(group.colorTheme);

                  return (
                    <Card
                      key={group.id}
                      hoverable
                      onClick={() => handleSelectGroup(group.id)}
                      className="overflow-hidden border-[#cde2d6] dark:border-[#194534] transition-all hover:shadow-lg group"
                      styles={{ body: { padding: 0 } }}
                    >
                      {/* Barra Superior Identificadora da Frente */}
                      <div
                        className={`h-2 w-full bg-gradient-to-r ${group.colorTheme || 'from-emerald-600 to-teal-700'}`}
                      />

                      <div className="p-5 space-y-4">
                        {/* Cabeçalho do Grupo */}
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className={`w-11 h-11 rounded-xl bg-gradient-to-br ${group.colorTheme || 'from-emerald-600 to-teal-700'} text-white flex items-center justify-center shadow-sm shrink-0`}
                            >
                              <IconComp className="w-5 h-5" />
                            </div>
                            <div className="min-w-0">
                              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 truncate group-hover:text-emerald-700 dark:group-hover:text-emerald-300 transition-colors">
                                {group.name}
                              </h3>
                              <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                                {group.projectsCount}{' '}
                                {group.projectsCount === 1 ? 'projeto ativo' : 'projetos ativos'}
                              </span>
                            </div>
                          </div>

                          {/* Ações Editar / Excluir Grupo */}
                          <div
                            className="flex items-center gap-1 shrink-0"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <Tooltip title="Renomear ou editar grupo">
                              <Button
                                type="text"
                                size="small"
                                icon={<Pencil className="w-3.5 h-3.5 text-slate-400 hover:text-emerald-600" />}
                                onClick={() => {
                                  setEditingGroup(group);
                                  setIsGroupModalOpen(true);
                                }}
                              />
                            </Tooltip>
                            {groups.length > 1 && (
                              <Tooltip title="Excluir grupo">
                                <Button
                                  type="text"
                                  size="small"
                                  danger
                                  icon={<Trash2 className="w-3.5 h-3.5" />}
                                  onClick={() => setGroupToDelete(group)}
                                />
                              </Tooltip>
                            )}
                          </div>
                        </div>

                        <Paragraph
                          ellipsis={{ rows: 2 }}
                          className="!mb-0 text-xs text-slate-600 dark:text-slate-300 min-h-[34px]"
                        >
                          {group.description || 'Workspace dedicado para organização de projetos e quadros Kanban.'}
                        </Paragraph>

                        {/* Progresso Consolidado do Grupo */}
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-semibold text-slate-600 dark:text-slate-300">
                              Progresso das Entregas
                            </span>
                            <span className="font-bold text-emerald-700 dark:text-emerald-400">
                              {group.completedCards}/{group.totalCards} tarefas ({group.completionPercentage}%)
                            </span>
                          </div>
                          <Progress
                            percent={group.completionPercentage}
                            showInfo={false}
                            size="small"
                            strokeColor={accentHex}
                            className="mb-0"
                          />
                        </div>

                        {/* Preview dos Projetos neste Grupo */}
                        <div className="pt-1 min-h-[28px]">
                          {group.projectNames.length > 0 ? (
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {group.projectNames.slice(0, 3).map((pName, idx) => (
                                <Tag key={idx} className="m-0 text-[11px] font-medium">
                                  {pName}
                                </Tag>
                              ))}
                              {group.projectNames.length > 3 && (
                                <Tag color="green" className="m-0 text-[10px]">
                                  +{group.projectNames.length - 3}
                                </Tag>
                              )}
                            </div>
                          ) : (
                            <span className="text-[11px] text-slate-400 italic">
                              Nenhum projeto ainda — clique para criar
                            </span>
                          )}
                        </div>

                        {/* Rodapé do Card de Grupo */}
                        <div className="pt-3 border-t border-[#e2efe7] dark:border-[#14372b] flex items-center justify-between text-xs">
                          <div className="flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {group.totalEstimatedHours}h
                            </span>
                            <span className="flex items-center gap-1">
                              <FileCode2 className="w-3 h-3" />
                              {group.docsCount} docs
                            </span>
                          </div>
                          <span className="inline-flex items-center gap-1 font-bold text-emerald-700 dark:text-emerald-400 group-hover:translate-x-0.5 transition-transform">
                            <span>Ver Projetos</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </span>
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </section>
        ) : (
          /* NÍVEL 2: PROJETOS DO GRUPO SELECIONADO (OU TODOS OS PROJETOS) */
          <section className="space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <h2 className="text-sm font-bold text-emerald-950 dark:text-emerald-50 flex items-center gap-2">
                  <FolderKanban className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>
                    {isInsideGroup
                      ? `Projetos — ${activeGroup?.name}`
                      : 'Todos os Projetos (Todas as Frentes)'}
                  </span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Clique em um projeto para abrir o quadro Kanban ou mova-o entre grupos
                </p>
              </div>
            </div>

            {filteredProjects.length === 0 ? (
              <Card className="py-8">
                <Empty
                  description={
                    <span className="text-xs text-slate-500">
                      Nenhum projeto cadastrado {isInsideGroup ? `em "${activeGroup?.name}"` : 'ainda'}.
                    </span>
                  }
                >
                  <Space>
                    <Button
                      icon={<FileCode2 className="w-3.5 h-3.5" />}
                      onClick={() => setIsCreateFromMdOpen(true)}
                    >
                      Criar a partir de .md
                    </Button>
                    <Button
                      type="primary"
                      icon={<Plus className="w-3.5 h-3.5" />}
                      onClick={() => {
                        setProjectGroupId(selectedGroupId || groups[0]?.id || '');
                        setIsCreateProjectOpen(true);
                      }}
                    >
                      Criar Novo Projeto
                    </Button>
                  </Space>
                </Empty>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredProjects.map((project) => {
                  const projectGroup = groups.find((g) => g.id === project.groupId);
                  const allTechs = [
                    ...(project.techStack?.languages || []),
                    ...(project.techStack?.frameworks || []),
                    ...(project.techStack?.databases || []),
                    ...(project.techStack?.devops || []),
                  ];

                  return (
                    <Card
                      key={project.id}
                      hoverable
                      className="overflow-hidden border-[#cde2d6] dark:border-[#194534] flex flex-col justify-between transition-all hover:shadow-lg"
                      styles={{ body: { padding: 0, display: 'flex', flexDirection: 'column', height: '100%' } }}
                    >
                      {/* Faixa de cor do projeto */}
                      <div
                        className={`h-1.5 w-full bg-gradient-to-r ${project.colorTheme || 'from-emerald-600 to-teal-800'}`}
                      />

                      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                        <div className="space-y-3">
                          {/* Topo: Ícone, Nome e Ações */}
                          <div className="flex items-start justify-between gap-2">
                            <Link href={`/board/${project.id}`} className="flex items-center gap-2.5 min-w-0 group">
                              <div className="w-9 h-9 rounded-lg bg-emerald-50 dark:bg-[#123326] border border-emerald-200 dark:border-[#1d4c3a] text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                                <FolderKanban className="w-4 h-4" />
                              </div>
                              <div className="min-w-0">
                                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate group-hover:text-emerald-700 dark:group-hover:text-emerald-300 transition-colors">
                                  {project.name}
                                </h3>
                                <span className="text-[11px] text-slate-400">
                                  Criado em {new Date(project.createdAt).toLocaleDateString('pt-BR')}
                                </span>
                              </div>
                            </Link>

                            <Tooltip title="Excluir projeto">
                              <Button
                                type="text"
                                size="small"
                                danger
                                icon={<Trash2 className="w-3.5 h-3.5" />}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setProjectToDelete(project);
                                }}
                              />
                            </Tooltip>
                          </div>

                          {/* Badge do Grupo (quando na visão Todos os Projetos) */}
                          {!isInsideGroup && projectGroup && (
                            <div>
                              <Tag color="green" className="text-[10px] font-semibold">
                                {projectGroup.name}
                              </Tag>
                            </div>
                          )}

                          <Paragraph
                            ellipsis={{ rows: 2 }}
                            className="!mb-0 text-xs text-slate-600 dark:text-slate-300 min-h-[34px]"
                          >
                            {project.description || 'Sem descrição cadastrada.'}
                          </Paragraph>

                          {/* Progresso */}
                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="text-slate-500 font-medium">Progresso Geral</span>
                              <span className="font-bold text-emerald-700 dark:text-emerald-400">
                                {project.completedCards} / {project.totalCards} ({project.completionPercentage}%)
                              </span>
                            </div>
                            <Progress
                              percent={project.completionPercentage}
                              showInfo={false}
                              size="small"
                              strokeColor="#059669"
                              className="mb-0"
                            />
                          </div>

                          {/* Categorias / Tags */}
                          {project.categories && project.categories.length > 0 && (
                            <div className="flex items-center gap-1 flex-wrap">
                              {project.categories.slice(0, 4).map((cat, idx) => {
                                const meta = findCategoryMeta(cat);
                                return (
                                  <Tag key={idx} color={meta ? 'cyan' : 'default'} className="m-0 text-[10px]">
                                    {meta ? meta.name : `#${cat}`}
                                  </Tag>
                                );
                              })}
                              {project.categories.length > 4 && (
                                <Tag className="m-0 text-[10px]">+{project.categories.length - 4}</Tag>
                              )}
                            </div>
                          )}

                          {/* Stack */}
                          {allTechs.length > 0 && (
                            <div className="flex items-center gap-1 flex-wrap">
                              {allTechs.slice(0, 4).map((t) => (
                                <Tag key={t.id} color="green" bordered={false} className="m-0 text-[10px]">
                                  {t.name}
                                </Tag>
                              ))}
                              {allTechs.length > 4 && (
                                <span className="text-[10px] text-slate-400">+{allTechs.length - 4}</span>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Rodapé: Mover de Grupo + Abrir Kanban */}
                        <div className="pt-3 border-t border-[#e2efe7] dark:border-[#14372b] space-y-2.5">
                          {/* Seletor rápido para mover entre Empresa A, Empresa B, Pessoal */}
                          {groups.length > 1 && (
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] text-slate-500 flex items-center gap-1 shrink-0">
                                <FolderInput className="w-3 h-3" />
                                Grupo:
                              </span>
                              <Select
                                size="small"
                                value={project.groupId}
                                onChange={(newGroupId) => handleMoveProjectGroup(project.id, newGroupId)}
                                className="w-40 text-xs"
                                options={groups.map((g) => ({ value: g.id, label: g.name }))}
                              />
                            </div>
                          )}

                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3 text-[11px] text-slate-500">
                              <span className="flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {project.totalEstimatedHours}h
                              </span>
                              <span className="flex items-center gap-1">
                                <FileCode2 className="w-3 h-3" />
                                {project.docsCount} docs
                              </span>
                            </div>

                            <Link href={`/board/${project.id}`}>
                              <Button
                                type="primary"
                                size="small"
                                icon={<ArrowRight className="w-3.5 h-3.5" />}
                                iconPosition="end"
                              >
                                Abrir Kanban
                              </Button>
                            </Link>
                          </div>
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </main>

      {/* Rodapé Institucional */}
      <footer className="mt-auto px-6 sm:px-8 py-3.5 border-t border-[#dce9e1] dark:border-[#14372b] bg-white/60 dark:bg-[#091f17]/60 text-center text-[11px] text-emerald-900/65 dark:text-emerald-200/60">
        Kanban Open Source • Desenvolvido por{' '}
        <strong className="text-emerald-950 dark:text-emerald-100 font-semibold">
          Samuel Sousa
        </strong>
      </footer>

      {/* Modal Criar / Editar Grupo */}
      <GroupFormModal
        isOpen={isGroupModalOpen}
        editingGroup={editingGroup}
        onClose={() => {
          setIsGroupModalOpen(false);
          setEditingGroup(null);
        }}
        onSaved={reloadHubData}
      />

      {/* Modal Confirmar Exclusão de Grupo */}
      <Modal
        open={Boolean(groupToDelete)}
        onCancel={() => setGroupToDelete(null)}
        title={
          <span className="flex items-center gap-2 text-rose-600">
            <AlertTriangle className="w-4 h-4" />
            Excluir Grupo
          </span>
        }
        footer={
          <Space>
            <Button onClick={() => setGroupToDelete(null)} disabled={isDeletingGroup}>
              Cancelar
            </Button>
            <Button danger type="primary" loading={isDeletingGroup} onClick={handleConfirmDeleteGroup}>
              Confirmar Exclusão
            </Button>
          </Space>
        }
      >
        {groupToDelete && (
          <div className="space-y-3 pt-2">
            <p className="text-xs text-slate-700 dark:text-slate-200">
              Tem certeza que deseja excluir o grupo <strong>"{groupToDelete.name}"</strong>?
            </p>
            <Alert
              type="info"
              showIcon
              message="Seus projetos estão seguros"
              description={
                groupToDelete.projectsCount > 0
                  ? `Os ${groupToDelete.projectsCount} projeto(s) dentro deste grupo não serão apagados — serão movidos automaticamente para outro grupo ativo.`
                  : 'Este grupo não possui projetos vinculados.'
              }
            />
          </div>
        )}
      </Modal>

      {/* Modal Criar Novo Projeto (Ant Design) */}
      <Modal
        open={isCreateProjectOpen}
        onCancel={() => {
          setIsCreateProjectOpen(false);
          setProjectFormError('');
        }}
        title={
          <span className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-emerald-600" />
            Cadastrar Novo Projeto
          </span>
        }
        width={560}
        footer={
          <Space>
            <Button onClick={() => setIsCreateProjectOpen(false)} disabled={isSubmittingProject}>
              Cancelar
            </Button>
            <Button type="primary" loading={isSubmittingProject} onClick={handleCreateProject}>
              Criar Projeto e Abrir Kanban
            </Button>
          </Space>
        }
      >
        <div className="space-y-4 pt-3">
          {projectFormError && <Alert type="error" message={projectFormError} showIcon />}

          <div className="space-y-1.5">
            <Text strong className="text-xs block">
              Grupo / Empresa *
            </Text>
            <Select
              value={projectGroupId || groups[0]?.id}
              onChange={(val) => setProjectGroupId(val)}
              className="w-full"
              options={groups.map((g) => ({ value: g.id, label: g.name }))}
            />
          </div>

          <div className="space-y-1.5">
            <Text strong className="text-xs block">
              Nome do Projeto *
            </Text>
            <Input
              placeholder="Ex: Portal Financeiro, API de Pagamentos, App Mobile..."
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              onPressEnter={handleCreateProject}
              autoFocus
            />
          </div>

          <div className="space-y-1.5">
            <Text strong className="text-xs block">
              Descrição / Escopo
            </Text>
            <TextArea
              rows={2}
              placeholder="Resumo do objetivo deste projeto..."
              value={projectDescription}
              onChange={(e) => setProjectDescription(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Text strong className="text-xs block">
              Tecnologias do Projeto
            </Text>
            <div className="flex items-center gap-1.5 flex-wrap">
              {DEFAULT_STACK_OPTIONS.map((tech) => {
                const active = selectedTechs.includes(tech);
                return (
                  <Tag.CheckableTag
                    key={tech}
                    checked={active}
                    onChange={(checked) => {
                      if (checked) setSelectedTechs([...selectedTechs, tech]);
                      else setSelectedTechs(selectedTechs.filter((t) => t !== tech));
                    }}
                    className="border border-[#cde2d6] dark:border-[#1a4435] rounded-md px-2 py-0.5 text-xs"
                  >
                    {tech}
                  </Tag.CheckableTag>
                );
              })}
            </div>
            <Space.Compact className="w-full mt-1">
              <Input
                size="small"
                placeholder="Adicionar outra tecnologia (ex: Go, Vue, AWS)..."
                value={customTechInput}
                onChange={(e) => setCustomTechInput(e.target.value)}
                onPressEnter={handleAddCustomTech}
              />
              <Button size="small" onClick={handleAddCustomTech}>
                Adicionar
              </Button>
            </Space.Compact>
          </div>
        </div>
      </Modal>

      {/* Modal Confirmar Exclusão de Projeto */}
      <Modal
        open={Boolean(projectToDelete)}
        onCancel={() => {
          setProjectToDelete(null);
          setDeleteProjectError('');
        }}
        title={
          <span className="flex items-center gap-2 text-rose-600">
            <AlertTriangle className="w-4 h-4" />
            Excluir Projeto Permanentemente
          </span>
        }
        footer={
          <Space>
            <Button onClick={() => setProjectToDelete(null)} disabled={isDeletingProject}>
              Cancelar
            </Button>
            <Button
              danger
              type="primary"
              loading={isDeletingProject}
              onClick={handleConfirmDeleteProject}
            >
              Sim, Excluir Projeto
            </Button>
          </Space>
        }
      >
        {projectToDelete && (
          <div className="space-y-3 pt-2">
            {deleteProjectError && <Alert type="error" message={deleteProjectError} showIcon />}
            <p className="text-xs text-slate-700 dark:text-slate-200">
              Tem certeza de que deseja excluir definitivamente o projeto{' '}
              <strong>"{projectToDelete.name}"</strong>? Todas as colunas, cartões, checklists e
              documentos vinculados a ele serão removidos.
            </p>
          </div>
        )}
      </Modal>

      {/* Modal de Triagem de Chamado IA */}
      <TicketIngestionModal
        isOpen={isTicketModalOpen}
        onClose={() => setIsTicketModalOpen(false)}
        columns={[
          {
            id: 'col-backlog',
            boardId: scopedProjects[0]?.id || projects[0]?.id || 'board-default',
            title: 'Backlog',
            order: 0,
          },
          {
            id: 'col-todo',
            boardId: scopedProjects[0]?.id || projects[0]?.id || 'board-default',
            title: 'A Fazer',
            order: 1,
          },
        ]}
        onCardCreated={() => {
          const targetId = scopedProjects[0]?.id || projects[0]?.id;
          if (targetId) router.push(`/board/${targetId}`);
          router.refresh();
        }}
        boardId={scopedProjects[0]?.id || projects[0]?.id || 'board-default'}
      />

      {/* Modal Criar Projeto via .md (já pré-vinculado ao Grupo aberto) */}
      <CreateProjectFromMdModal
        isOpen={isCreateFromMdOpen}
        onClose={() => setIsCreateFromMdOpen(false)}
        groups={groups}
        defaultGroupId={selectedGroupId || groups[0]?.id}
        onProjectCreated={(newBoardId) => {
          router.push(`/board/${newBoardId}`);
          router.refresh();
        }}
      />
    </div>
  );
}

import { Suspense } from 'react';
import { listBoardsSummaryUseCase, store } from '@/infrastructure/container';
import { ProjectHubView } from '@/components/projects/project-hub-view';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

export const metadata = {
  title: 'Grupos & Projetos — Kanban Open Source',
  description: 'Gestão visual por grupos de trabalho, empresas, quadros Kanban e IA com documentação .md.',
};

export default async function HomePage() {
  const [groups, projects] = await Promise.all([
    store.listGroupsSummary(),
    listBoardsSummaryUseCase.execute(),
  ]);

  return (
    <Suspense
      fallback={
        <div className="flex-1 flex items-center justify-center p-8 text-emerald-800 dark:text-emerald-300">
          Carregando grupos e projetos...
        </div>
      }
    >
      <ProjectHubView initialGroups={groups} initialProjects={projects} />
    </Suspense>
  );
}

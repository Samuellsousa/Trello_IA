export type GroupIconType = 'building' | 'briefcase' | 'user' | 'rocket' | 'globe' | 'code';

export interface ProjectGroup {
  id: string;
  name: string;
  description: string;
  colorTheme: string;
  icon: GroupIconType;
  createdAt: string;
  updatedAt: string;
}

export interface CreateGroupDTO {
  name: string;
  description?: string;
  colorTheme?: string;
  icon?: GroupIconType;
}

export interface UpdateGroupDTO {
  name?: string;
  description?: string;
  colorTheme?: string;
  icon?: GroupIconType;
}

export interface GroupSummary extends ProjectGroup {
  projectsCount: number;
  projectNames: string[];
  totalCards: number;
  completedCards: number;
  inProgressCards: number;
  completionPercentage: number;
  totalEstimatedHours: number;
  docsCount: number;
}

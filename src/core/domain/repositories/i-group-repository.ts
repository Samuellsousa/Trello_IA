import { ProjectGroup, CreateGroupDTO, UpdateGroupDTO, GroupSummary } from '../entities/group.entity';

export interface IGroupRepository {
  listGroups(): Promise<ProjectGroup[]>;
  listGroupsSummary(): Promise<GroupSummary[]>;
  createGroup(dto: CreateGroupDTO): Promise<ProjectGroup>;
  updateGroup(groupId: string, dto: UpdateGroupDTO): Promise<ProjectGroup>;
  deleteGroup(groupId: string): Promise<boolean>;
}

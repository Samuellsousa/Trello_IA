import { GroupIconType } from '../entities/group.entity';

export interface GroupColorOption {
  id: string;
  label: string;
  gradient: string;
  hex: string;
  badgeBg: string;
}

export const GROUP_COLOR_OPTIONS: GroupColorOption[] = [
  {
    id: 'emerald',
    label: 'Esmeralda (Padrão)',
    gradient: 'from-emerald-600 to-teal-700',
    hex: '#059669',
    badgeBg: '#ecfdf5',
  },
  {
    id: 'sky',
    label: 'Azul Corporativo',
    gradient: 'from-sky-600 to-indigo-700',
    hex: '#0284c7',
    badgeBg: '#f0f9ff',
  },
  {
    id: 'amber',
    label: 'Âmbar / Pessoal',
    gradient: 'from-amber-500 to-orange-600',
    hex: '#d97706',
    badgeBg: '#fffbeb',
  },
  {
    id: 'violet',
    label: 'Índigo / Tech',
    gradient: 'from-violet-600 to-purple-700',
    hex: '#7c3aed',
    badgeBg: '#f5f3ff',
  },
  {
    id: 'teal',
    label: 'Verde-Água / Produto',
    gradient: 'from-teal-600 to-cyan-700',
    hex: '#0d9488',
    badgeBg: '#f0fdfa',
  },
  {
    id: 'slate',
    label: 'Ardósia / Operações',
    gradient: 'from-slate-600 to-slate-800',
    hex: '#475569',
    badgeBg: '#f8fafc',
  },
];

export const GROUP_ICON_OPTIONS: Array<{ value: GroupIconType; label: string }> = [
  { value: 'building', label: 'Empresa / Corporativo' },
  { value: 'briefcase', label: 'Trabalho / Consultoria' },
  { value: 'user', label: 'Pessoal / Autônomo' },
  { value: 'rocket', label: 'Startup / Produto' },
  { value: 'globe', label: 'Cliente Externo' },
  { value: 'code', label: 'Engenharia / Lab' },
];

export function getGroupAccentHex(colorTheme?: string): string {
  const match = GROUP_COLOR_OPTIONS.find((c) => c.gradient === colorTheme);
  return match ? match.hex : '#059669';
}

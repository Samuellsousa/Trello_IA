import { CardEnvironment, CardLayer, PriorityLevel } from '../entities/card.entity';
import { PREDEFINED_TASK_CATEGORIES } from '../constants/task-categories';

export interface ParsedChecklistItem {
  title: string;
  isCompleted: boolean;
}

export interface ParsedCardItem {
  id?: string;
  title: string;
  description: string;
  stageName: string;
  targetColumnKey: 'backlog' | 'todo' | 'inprogress' | 'review' | 'done';
  priority: PriorityLevel;
  tags: string[];
  layer: CardLayer;
  environment: CardEnvironment;
  storyPoints: number;
  estimatedHours: number;
  checklists: ParsedChecklistItem[];
}

export interface ParsedProjectPlan {
  projectName: string;
  projectDescription: string;
  techs: string[];
  cards: ParsedCardItem[];
  stageCount: Record<string, number>;
}

const COMMON_TECHS = [
  'TypeScript', 'JavaScript', 'Node.js', 'React', 'Next.js', 'Vue', 'Angular',
  'Python', 'FastAPI', 'Django', 'Flask', 'Java', 'Spring Boot', 'C#', '.NET',
  'PostgreSQL', 'MySQL', 'MongoDB', 'Redis', 'SQLite', 'Prisma', 'TypeORM',
  'Docker', 'Kubernetes', 'AWS', 'GCP', 'Azure', 'CI/CD', 'GitHub Actions',
  'Tailwind CSS', 'GraphQL', 'REST API', 'Kafka', 'RabbitMQ', 'Linux'
];

/**
 * Detecta a camada técnica predominante a partir do texto
 */
function detectLayer(text: string): CardLayer {
  const lower = text.toLowerCase();
  if (/database|postgres|mysql|sqlite|mongo|redis|sql|tabela|schema|migration|prisma|banco de dados/i.test(lower)) {
    return 'DATABASE';
  }
  if (/docker|kubernetes|k8s|devops|deploy|ci\/cd|pipeline|aws|cloud|infra|servidor|nginx/i.test(lower)) {
    return 'DEVOPS';
  }
  if (/frontend|front-end|ui|ux|componente|tela|design|tailwind|css|layout|responsivo|view|react|html/i.test(lower)) {
    return 'FRONTEND';
  }
  if (/backend|back-end|api|endpoint|controller|service|servi[çc]o|auth|jwt|token|rota|crud/i.test(lower)) {
    return 'BACKEND';
  }
  return 'FULLSTACK';
}

/**
 * Detecta o ambiente apropriado
 */
function detectEnvironment(text: string): CardEnvironment {
  const lower = text.toLowerCase();
  if (/\b(prod|produ[çc][ãa]o|live|release)\b/i.test(lower)) return 'PROD';
  if (/\b(homolog|hml|staging|teste|qa)\b/i.test(lower)) return 'HOMOLOG';
  return 'DEV';
}

/**
 * Mapeia o nome da etapa para a chave da coluna Kanban padrão
 */
function mapStageToColumnKey(stageTitle: string, allCompleted: boolean): 'backlog' | 'todo' | 'inprogress' | 'review' | 'done' {
  if (allCompleted) return 'done';
  const lower = stageTitle.toLowerCase();
  if (/conclu[ií]d|done|finaliz|entreg/i.test(lower)) return 'done';
  if (/revis|test|qa|review|valida/i.test(lower)) return 'review';
  if (/progress|andamento|desenvolv|execu[çc][ãa]o|fazendo|doing/i.test(lower)) return 'inprogress';
  if (/a fazer|todo|to do|fase|etapa|sprint|pr[óo]xim/i.test(lower)) return 'todo';
  if (/backlog|ideia|futuro|roadmap/i.test(lower)) return 'backlog';
  return 'todo';
}

/**
 * Extrai tags e categorias relevantes
 */
function extractTags(text: string, layer: CardLayer): string[] {
  const tagsSet = new Set<string>();
  const lower = text.toLowerCase();

  // Adicionar tag de camada
  if (layer === 'BACKEND') tagsSet.add('Back-end');
  else if (layer === 'FRONTEND') tagsSet.add('Front-end');
  else if (layer === 'DATABASE') tagsSet.add('Banco de Dados');
  else if (layer === 'DEVOPS') tagsSet.add('Deploy');

  // Categorias conhecidas
  for (const cat of PREDEFINED_TASK_CATEGORIES) {
    if (lower.includes(cat.name.toLowerCase())) {
      tagsSet.add(cat.name);
    }
  }

  // Tags técnicas comuns
  if (lower.includes('api')) tagsSet.add('API');
  if (lower.includes('auth') || lower.includes('login')) tagsSet.add('Auth');
  if (lower.includes('docker')) tagsSet.add('Docker');
  if (lower.includes('ui') || lower.includes('ux')) tagsSet.add('UI/UX');
  if (lower.includes('ia') || lower.includes('ai')) tagsSet.add('AI');
  if (lower.includes('teste') || lower.includes('test')) tagsSet.add('Testes / QA');

  return Array.from(tagsSet).slice(0, 5);
}

/**
 * Parser principal de Markdown para Projeto e Cartões com Checklists por Etapa
 */
export function parseMarkdownToProject(content: string, fileName: string = 'documento.md'): ParsedProjectPlan {
  const lines = content.split(/\r?\n/);
  
  // 1. Extração do título do projeto
  let projectName = '';
  let projectDescription = '';
  const firstH1Index = lines.findIndex((l) => l.trim().startsWith('# '));
  if (firstH1Index !== -1) {
    projectName = lines[firstH1Index].replace(/^#\s+/, '').trim();
    // Procurar descrição nas linhas subsequentes antes do próximo heading
    for (let i = firstH1Index + 1; i < Math.min(firstH1Index + 15, lines.length); i++) {
      const line = lines[i].trim();
      if (line.startsWith('#')) break;
      if (line && !line.startsWith('---') && !line.startsWith('```') && !line.startsWith('>')) {
        projectDescription = line;
        break;
      }
    }
  }

  if (!projectName) {
    projectName = fileName.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
    // Capitalizar
    projectName = projectName.charAt(0).toUpperCase() + projectName.slice(1);
  }

  // 2. Extração de tecnologias mencionadas
  const detectedTechsSet = new Set<string>();
  const fullTextLower = content.toLowerCase();
  for (const tech of COMMON_TECHS) {
    const escaped = tech.toLowerCase().replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&');
    const regex = new RegExp(`\\b${escaped}\\b`, 'i');
    if (regex.test(fullTextLower)) {
      detectedTechsSet.add(tech);
    }
  }
  const techs = Array.from(detectedTechsSet).slice(0, 8);

  // 3. Segmentação em Seções / Etapas (## ou ###)
  interface SectionBlock {
    title: string;
    level: number;
    lines: string[];
  }

  const sections: SectionBlock[] = [];
  let currentSection: SectionBlock | null = null;

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    const headingMatch = trimmed.match(/^(#{2,3})\s+(.+)$/);

    if (headingMatch) {
      if (currentSection) {
        sections.push(currentSection);
      }
      currentSection = {
        title: headingMatch[2].trim(),
        level: headingMatch[1].length,
        lines: [],
      };
    } else if (currentSection) {
      currentSection.lines.push(rawLine);
    }
  }
  if (currentSection) {
    sections.push(currentSection);
  }

  // 4. Transformação das Seções em Cards com Checklists
  const cards: ParsedCardItem[] = [];

  for (let sIdx = 0; sIdx < sections.length; sIdx++) {
    const sec = sections[sIdx];
    
    // Ignorar seções irrelevantes como sumário, licença ou agradecimentos
    if (/^(índice|sum[áa]rio|table of contents|licen[çc]a|license|autores|contributors|vis[ãa]o geral das fases)$/i.test(sec.title)) {
      continue;
    }

    const checklists: ParsedChecklistItem[] = [];
    const descLines: string[] = [];

    // Analisar linhas da seção
    for (const line of sec.lines) {
      const trimmed = line.trim();

      // Checklists explícitos: - [ ] ou - [x]
      const checkMatch = trimmed.match(/^[-*]\s+\[([ xX])\]\s+(.+)$/);
      if (checkMatch) {
        const isDone = checkMatch[1].toLowerCase() === 'x';
        const cleanTitle = checkMatch[2].replace(/\*\*/g, '').trim();
        checklists.push({
          title: cleanTitle,
          isCompleted: isDone,
        });
        continue;
      }

      // Bullets normais que podem ser checklists se não houver [ ]
      const bulletMatch = trimmed.match(/^[-*]\s+(.+)$/);
      if (bulletMatch && !trimmed.startsWith('---')) {
        const cleanBullet = bulletMatch[1].replace(/\*\*/g, '').trim();
        if (cleanBullet.length > 3) {
          checklists.push({
            title: cleanBullet,
            isCompleted: false,
          });
        }
        continue;
      }

      // Texto de descrição
      if (trimmed && !trimmed.startsWith('```') && !trimmed.startsWith('---')) {
        descLines.push(trimmed);
      }
    }

    // Se a seção não gerou checklists, criar um checklist padrão com o próprio objetivo
    if (checklists.length === 0) {
      checklists.push({
        title: `Implementar especificações de ${sec.title}`,
        isCompleted: false,
      });
    }

    const cardTextForAnalysis = `${sec.title} ${descLines.join(' ')} ${checklists.map((c) => c.title).join(' ')}`;
    const layer = detectLayer(cardTextForAnalysis);
    const environment = detectEnvironment(cardTextForAnalysis);
    const allCompleted = checklists.length > 0 && checklists.every((c) => c.isCompleted);
    const targetColumnKey = mapStageToColumnKey(sec.title, allCompleted);

    // Prioridade
    let priority: PriorityLevel = 'medium';
    if (environment === 'PROD' || /cr[íi]tico|urgente|fundamental|core/i.test(cardTextForAnalysis)) {
      priority = 'urgent';
    } else if (/alta|importante|fase 1|setup/i.test(cardTextForAnalysis)) {
      priority = 'high';
    }

    // Story Points & Horas proporcionais ao checklist
    const countChecks = checklists.length;
    const storyPoints = countChecks <= 2 ? 2 : countChecks <= 4 ? 3 : countChecks <= 7 ? 5 : 8;
    const estimatedHours = Math.max(2, Math.round(countChecks * 1.5));

    // Tags
    const tags = extractTags(cardTextForAnalysis, layer);

    // Título limpo do cartão
    const cleanCardTitle = sec.title.replace(/^\d+[\.\)]\s*/, '').replace(/^fase\s+\d+[:\s-]*/i, '').trim() || sec.title;

    cards.push({
      id: `parsed-card-${sIdx + 1}`,
      title: cleanCardTitle,
      description: descLines.slice(0, 3).join('\n') || `Atividades planejadas conforme documento ${fileName}`,
      stageName: sec.title,
      targetColumnKey,
      priority,
      tags,
      layer,
      environment,
      storyPoints,
      estimatedHours,
      checklists,
    });
  }

  // 5. Fallback se o markdown for uma lista simples sem headings ##
  if (cards.length === 0) {
    const rawChecklists: ParsedChecklistItem[] = [];
    for (const line of lines) {
      const match = line.trim().match(/^[-*]\s+(\[[ xX]\]\s+)?(.+)$/);
      if (match) {
        const isDone = match[1] ? match[1].toLowerCase().includes('x') : false;
        rawChecklists.push({
          title: match[2].replace(/\*\*/g, '').trim(),
          isCompleted: isDone,
        });
      }
    }

    if (rawChecklists.length > 0) {
      // Agrupar de 3 em 3 em cartões
      const chunkSize = 4;
      for (let i = 0; i < rawChecklists.length; i += chunkSize) {
        const chunk = rawChecklists.slice(i, i + chunkSize);
        const cardTitle = chunk[0].title.split(/[:\.\-]/)[0] || `Etapa ${Math.floor(i / chunkSize) + 1}`;
        const layer = detectLayer(cardTitle);
        cards.push({
          id: `parsed-card-${Math.floor(i / chunkSize) + 1}`,
          title: cardTitle,
          description: `Tarefas importadas do arquivo ${fileName}`,
          stageName: `Etapa ${Math.floor(i / chunkSize) + 1}`,
          targetColumnKey: 'todo',
          priority: 'medium',
          tags: extractTags(cardTitle, layer),
          layer,
          environment: 'DEV',
          storyPoints: 3,
          estimatedHours: 4,
          checklists: chunk,
        });
      }
    }
  }

  // Contagem por estágio
  const stageCount: Record<string, number> = {
    backlog: 0,
    todo: 0,
    inprogress: 0,
    review: 0,
    done: 0,
  };
  for (const c of cards) {
    stageCount[c.targetColumnKey] = (stageCount[c.targetColumnKey] || 0) + 1;
  }

  return {
    projectName,
    projectDescription: projectDescription || `Projeto estruturado a partir do arquivo ${fileName}`,
    techs,
    cards,
    stageCount,
  };
}

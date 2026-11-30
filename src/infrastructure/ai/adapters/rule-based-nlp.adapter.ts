import { IAiService, AiGeneratedCardResult, AiDocQueryResponse } from '../../../core/domain/repositories/i-ai-service';
import { TechItem, TechCategory } from '../../../core/domain/entities/tech-stack.entity';
import { ProjectDocument } from '../../../core/domain/entities/document.entity';
import { BoardAggregate } from '../../../core/domain/entities/board.entity';
import { BottleneckAlert } from '../../../core/domain/entities/metrics.entity';

const TECH_CATALOG: { name: string; category: TechCategory; aliases: string[] }[] = [
  // Linguagens
  { name: 'TypeScript', category: 'languages', aliases: ['typescript', 'ts'] },
  { name: 'JavaScript', category: 'languages', aliases: ['javascript', 'js', 'es6', 'ecmascript'] },
  { name: 'Python', category: 'languages', aliases: ['python', 'py', 'python3'] },
  { name: 'Go', category: 'languages', aliases: ['golang', 'go lang'] },
  { name: 'Rust', category: 'languages', aliases: ['rust', 'cargo'] },
  { name: 'Java', category: 'languages', aliases: ['java', 'jvm', 'openjdk'] },
  { name: 'C#', category: 'languages', aliases: ['c#', 'csharp', '.net', 'dotnet'] },
  { name: 'C++', category: 'languages', aliases: ['c++', 'cpp'] },
  { name: 'PHP', category: 'languages', aliases: ['php', 'laravel'] },
  { name: 'Ruby', category: 'languages', aliases: ['ruby', 'rails'] },
  { name: 'SQL', category: 'languages', aliases: ['sql', 't-sql', 'pl/sql'] },

  // Frameworks
  { name: 'Next.js', category: 'frameworks', aliases: ['next.js', 'nextjs', 'next 14', 'next 15'] },
  { name: 'React', category: 'frameworks', aliases: ['react', 'react.js', 'reactjs'] },
  { name: 'Vue.js', category: 'frameworks', aliases: ['vue', 'vue.js', 'vuejs', 'nuxt'] },
  { name: 'Angular', category: 'frameworks', aliases: ['angular', 'angularjs'] },
  { name: 'Svelte', category: 'frameworks', aliases: ['svelte', 'sveltekit'] },
  { name: 'Tailwind CSS', category: 'frameworks', aliases: ['tailwind', 'tailwindcss'] },
  { name: 'FastAPI', category: 'frameworks', aliases: ['fastapi', 'fast-api'] },
  { name: 'NestJS', category: 'frameworks', aliases: ['nestjs', 'nest.js'] },
  { name: 'Express', category: 'frameworks', aliases: ['express', 'express.js', 'expressjs'] },
  { name: 'Django', category: 'frameworks', aliases: ['django'] },
  { name: 'Spring Boot', category: 'frameworks', aliases: ['spring boot', 'spring-boot', 'spring'] },

  // Bancos de Dados
  { name: 'PostgreSQL', category: 'databases', aliases: ['postgresql', 'postgres', 'psql'] },
  { name: 'MySQL', category: 'databases', aliases: ['mysql', 'mariadb'] },
  { name: 'MongoDB', category: 'databases', aliases: ['mongodb', 'mongo'] },
  { name: 'Redis', category: 'databases', aliases: ['redis', 'redis-cache'] },
  { name: 'SQLite', category: 'databases', aliases: ['sqlite', 'sqlite3'] },
  { name: 'pgvector', category: 'databases', aliases: ['pgvector', 'vector db'] },
  { name: 'ChromaDB', category: 'databases', aliases: ['chromadb', 'chroma'] },
  { name: 'Qdrant', category: 'databases', aliases: ['qdrant'] },
  { name: 'Pinecone', category: 'databases', aliases: ['pinecone'] },

  // DevOps & Cloud
  { name: 'Docker', category: 'devops', aliases: ['docker', 'dockerfile', 'docker-compose'] },
  { name: 'Kubernetes', category: 'devops', aliases: ['kubernetes', 'k8s'] },
  { name: 'GitHub Actions', category: 'devops', aliases: ['github actions', 'gh actions', 'ci/cd'] },
  { name: 'AWS', category: 'devops', aliases: ['aws', 'amazon web services', 's3', 'ec2'] },
  { name: 'Vercel', category: 'devops', aliases: ['vercel'] },
  { name: 'Linux', category: 'devops', aliases: ['linux', 'ubuntu', 'debian'] },
  { name: 'Nginx', category: 'devops', aliases: ['nginx'] },

  // Bibliotecas & Ferramentas
  { name: '@dnd-kit', category: 'libraries', aliases: ['@dnd-kit', 'dnd-kit', 'drag and drop'] },
  { name: 'Lucide', category: 'libraries', aliases: ['lucide', 'lucide-react'] },
  { name: 'Prisma', category: 'libraries', aliases: ['prisma', 'prisma orm'] },
  { name: 'Drizzle ORM', category: 'libraries', aliases: ['drizzle', 'drizzle-orm'] },
  { name: 'LangChain', category: 'libraries', aliases: ['langchain', 'langchainjs'] },
  { name: 'LlamaIndex', category: 'libraries', aliases: ['llamaindex'] },
  { name: 'Zustand', category: 'libraries', aliases: ['zustand'] },
  { name: 'Recharts', category: 'libraries', aliases: ['recharts', 'chart.js'] },
  { name: 'Git', category: 'tools', aliases: ['git', 'github', 'gitlab'] },
  { name: 'Ollama', category: 'tools', aliases: ['ollama'] },
];

export class RuleBasedNlpAdapter implements IAiService {
  async generateCardFromPrompt(
    prompt: string,
    context?: { boardName?: string; existingTags?: string[]; techStack?: string[]; isTicket?: boolean }
  ): Promise<AiGeneratedCardResult> {
    const clean = prompt.trim();

    // 0. Detecção de Tipo
    let type: 'CHAMADO' | 'TAREFA' | 'BUG' | 'FEATURE' = context?.isTicket ? 'CHAMADO' : 'TAREFA';
    if (/chamado|ticket|incidente|suporte|cliente|reclama[cç][aã]o|socorro|abrir chamado/i.test(clean)) {
      type = 'CHAMADO';
    } else if (/bug|erro|falha|crash|quebrou|travou|n[aã]o funciona|500|exception|timeout/i.test(clean)) {
      type = 'BUG';
    } else if (/feature|funcionalidade|nova tela|adicionar|novo m[oó]dulo/i.test(clean)) {
      type = 'FEATURE';
    }

    // 1. Detecção de Ambiente
    let environment: 'DEV' | 'HOMOLOG' | 'PROD' | 'ALL' = 'DEV';
    if (/prod|produ[cç][aã]o|no ar|servidor oficial|cliente final|live|oficial/i.test(clean)) {
      environment = 'PROD';
    } else if (/homolog|homologa[cç][aã]o|staging|teste|hml|qa|stage/i.test(clean)) {
      environment = 'HOMOLOG';
    } else if (/dev|desenvolvimento|local|branch|sprint/i.test(clean)) {
      environment = 'DEV';
    } else if (type === 'CHAMADO') {
      // Chamados de clientes sem ambiente explícito geralmente são em Produção
      environment = 'PROD';
    }

    // 2. Detecção de Camada Técnica (Layer)
    let layer: 'BACKEND' | 'FRONTEND' | 'DEVOPS' | 'DATABASE' | 'FULLSTACK' | 'INFRA' = 'FULLSTACK';
    const isBackend = /back|api|endpoint|servidor|node|fastapi|nest|express|django|spring|controller|service|jwt|smtp|email|webhook/i.test(clean);
    const isFrontend = /front|tela|ui|css|layout|design|interface|modal|bot[aã]o|p[aá]gina|componente|responsiv|view|react|tailwind/i.test(clean);
    const isDevops = /devops|deploy|docker|k8s|kubernetes|ingress|traefik|pipeline|ci\/cd|cluster|vps|ssl|cloudflared|portainer/i.test(clean);
    const isDb = /banco|database|postgres|mongodb|redis|sql|tabela|coluna|migration|prisma|query|persist[eê]ncia/i.test(clean);

    if (isDevops) layer = 'DEVOPS';
    else if (isDb) layer = 'DATABASE';
    else if (isBackend && isFrontend) layer = 'FULLSTACK';
    else if (isBackend) layer = 'BACKEND';
    else if (isFrontend) layer = 'FRONTEND';

    // 3. Prioridade e SLA
    let priority: 'low' | 'medium' | 'high' | 'urgent' = 'medium';
    let slaHours = 24;

    if (environment === 'PROD' && (type === 'CHAMADO' || type === 'BUG')) {
      priority = 'urgent';
      slaHours = 2; // SLA Crítico de Produção: 2 horas
    } else if (/urgente|critico|crítico|imediat|bloqueante|p0|urg[eê]ncia/i.test(clean)) {
      priority = 'urgent';
      slaHours = 4;
    } else if (environment === 'PROD' || /alta|importante|priorit[aá]ri|p1/i.test(clean)) {
      priority = 'high';
      slaHours = 8;
    } else if (/baixa|depois|opcional|melhoria futura|p3/i.test(clean)) {
      priority = 'low';
      slaHours = 72;
    }

    // 4. Horas estimadas
    let estimatedHours = priority === 'urgent' ? 2 : priority === 'high' ? 4 : 8;
    const hoursMatch = clean.match(/(\d+)\s*(h|horas|hrs)/i);
    if (hoursMatch) {
      estimatedHours = parseInt(hoursMatch[1], 10);
    }

    // 5. Story points proporcional às horas
    const storyPoints = Math.max(1, Math.round(estimatedHours * 0.8));

    // 6. Solicitante / Requester
    let requester = 'Equipe Interna';
    const reqMatch = clean.match(/(solicitante|solicitado por|cliente|aberto por|de):\s*([a-zA-ZÀ-ÿ0-9\s]+?)(?:[-,\n]|$)/i);
    if (reqMatch) {
      requester = reqMatch[2].trim();
    } else if (type === 'CHAMADO') {
      requester = 'Suporte / Cliente';
    }

    // 7. Extração de tags correspondentes
    const tags: string[] = [];
    tags.push(type === 'CHAMADO' ? 'Chamado' : type === 'BUG' ? 'Bug' : 'Tarefa');
    tags.push(environment);
    tags.push(layer);

    if (context?.techStack) {
      context.techStack.forEach((t) => {
        if (new RegExp(`\\b${t}\\b`, 'i').test(clean) && !tags.includes(t)) {
          tags.push(t);
        }
      });
    }

    // 8. Checklists contextuais detalhadas
    const checklists: { title: string; isCompleted: boolean }[] = [];
    if (type === 'CHAMADO' || type === 'BUG') {
      checklists.push({ title: `[${environment}] Investigar logs de erro e rastrear payload/origem`, isCompleted: false });
      checklists.push({ title: `Reproduzir falha em ambiente local/DEV`, isCompleted: false });
      checklists.push({ title: `Aplicar correção de código na camada ${layer}`, isCompleted: false });
      checklists.push({ title: `Validar em HOMOLOG antes do deploy oficial`, isCompleted: false });
      if (environment === 'PROD') {
        checklists.push({ title: `Deploy em PRODUÇÃO e comunicação ao solicitante (${requester})`, isCompleted: false });
      }
    } else if (layer === 'FRONTEND') {
      checklists.push({ title: 'Desenvolver layout responsivo com Tailwind e acessibilidade', isCompleted: false });
      checklists.push({ title: 'Vincular estados, dados reativos e validações de input', isCompleted: false });
      checklists.push({ title: 'Validar estados de loading, feedback de erro e sucesso', isCompleted: false });
    } else if (layer === 'BACKEND' || layer === 'DATABASE') {
      checklists.push({ title: 'Definir contratos de rota, DTOs e regras de validação', isCompleted: false });
      checklists.push({ title: 'Implementar camada de UseCase e repositório tipado', isCompleted: false });
      checklists.push({ title: 'Testes de integração e tratamento de exceções', isCompleted: false });
    } else {
      checklists.push({ title: 'Planejamento e especificação dos requisitos', isCompleted: true });
      checklists.push({ title: 'Implementação da funcionalidade principal', isCompleted: false });
      checklists.push({ title: `Validação e deploy no ambiente ${environment}`, isCompleted: false });
    }

    // 9. Título estruturado
    let title = clean.split('\n')[0].replace(/^(criar|fazer|implementar|tarefa:?|chamado:?|ticket:?|bug:?)\s*/i, '');
    if (title.length > 70) {
      title = title.substring(0, 67) + '...';
    }
    title = title.charAt(0).toUpperCase() + title.slice(1);

    if (type === 'CHAMADO') {
      title = `[CHAMADO/${environment}] ${title}`;
    }

    const suggestedColumn = type === 'CHAMADO' ? 'Triagem' : priority === 'urgent' ? 'A Fazer' : 'Backlog';

    return {
      title,
      description: `### 📋 Especificação do Registro\n**Tipo:** ${type} | **Ambiente:** ${environment} | **Camada:** ${layer}\n**Solicitante:** ${requester} | **SLA Alvo:** ${slaHours}h\n\n**Descrição Detalhada:**\n${clean}\n\n*Triagem e análise automatizada via Motor Inteligente.*`,
      priority,
      tags,
      estimatedHours,
      storyPoints,
      checklists,
      environment,
      layer,
      type,
      requester,
      slaHours,
      suggestedColumnTitle: suggestedColumn,
      rationale: `Classificado como ${type} em ambiente ${environment} (${layer}). Prioridade ${priority.toUpperCase()} com SLA de ${slaHours}h e ${checklists.length} etapas sugeridas.`,
    };
  }

  async extractTechStackFromMarkdown(
    markdownContent: string,
    fileName?: string
  ): Promise<TechItem[]> {
    const contentLower = markdownContent.toLowerCase();
    const detected: TechItem[] = [];

    TECH_CATALOG.forEach((item) => {
      const match = item.aliases.some((alias) => {
        const regex = new RegExp(`\\b${alias.replace('.', '\\.')}\\b`, 'i');
        return regex.test(contentLower);
      });

      if (match) {
        detected.push({
          id: `tech-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          name: item.name,
          category: item.category,
          confidence: 0.95,
        });
      }
    });

    return detected;
  }

  async queryDocumentAssistant(
    question: string,
    docs: ProjectDocument[],
    boardContext?: BoardAggregate
  ): Promise<AiDocQueryResponse> {
    const qLower = question.toLowerCase();
    const citedSections: string[] = [];

    // Busca contextual nos docs
    const matchingDocs = docs.filter((doc) => {
      const docLower = doc.content.toLowerCase();
      const tokens = qLower.split(/\s+/).filter((t) => t.length > 3);
      const score = tokens.reduce((acc, t) => (docLower.includes(t) ? acc + 1 : acc), 0);
      return score > 0;
    });

    let answer = '';

    if (matchingDocs.length > 0) {
      const firstDoc = matchingDocs[0];
      citedSections.push(`${firstDoc.fileName} (${firstDoc.title})`);

      // Encontrar trechos relevantes
      const lines = firstDoc.content.split('\n');
      const relevantLines = lines.filter((line) => {
        const lineLower = line.toLowerCase();
        return qLower.split(/\s+/).some((t) => t.length > 3 && lineLower.includes(t));
      }).slice(0, 5);

      answer = `Com base no documento **${firstDoc.fileName}**:\n\n` +
        (relevantLines.length > 0
          ? relevantLines.map((l) => `> ${l.trim()}`).join('\n>\n')
          : `O documento aborda as diretrizes do projeto relacionadas a "${question}".`) +
        `\n\n**Resumo Estruturado:** A especificação técnica define alinhamento direto com o quadro Kanban do projeto.`;
    } else {
      answer = `Analisei os ${docs.length} documentos carregados no projeto. Não foi localizada uma seção com menção direta exata a "${question}". Verifique se o termo consta no arquivo ou adicione uma especificação em .md para que a IA possa indexar.`;
    }

    if (boardContext) {
      const totalCards = boardContext.columns.flatMap((c) => c.cards).length;
      answer += `\n\n*Status atual do quadro:* **${boardContext.name}** possui ${boardContext.columns.length} colunas e ${totalCards} tarefas ativas.`;
    }

    return {
      answer,
      citedSections,
    };
  }

  async analyzeBoardHealth(board: BoardAggregate): Promise<BottleneckAlert[]> {
    const alerts: BottleneckAlert[] = [];
    const allCards = board.columns.flatMap((c) => c.cards);

    // 1. Cartões parados ou sem descrição detalhada
    allCards.forEach((c) => {
      if (!c.description || c.description.trim().length < 15) {
        alerts.push({
          id: `desc-${c.id}`,
          cardId: c.id,
          cardTitle: c.title,
          severity: 'low',
          message: `Tarefa sem descrição detalhada ou critérios de aceitação.`,
          suggestion: 'Utilize o assistente de IA para enriquecer o escopo e checklists.',
        });
      }
    });

    // 2. Concentração excessiva em uma coluna
    board.columns.forEach((col) => {
      if (col.cards.length > 5 && !/conclu[ií]d/i.test(col.title)) {
        alerts.push({
          id: `load-${col.id}`,
          columnId: col.id,
          columnTitle: col.title,
          severity: 'medium',
          message: `Coluna "${col.title}" acumula ${col.cards.length} tarefas. Potencial retenção de fluxo.`,
          suggestion: 'Considere dividir as atividades ou rebalancear prioridades entre a equipe.',
        });
      }
    });

    return alerts;
  }
}

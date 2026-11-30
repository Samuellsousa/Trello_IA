import { IAiService, AiGeneratedCardResult, AiDocQueryResponse } from '../../core/domain/repositories/i-ai-service';
import { TechItem } from '../../core/domain/entities/tech-stack.entity';
import { ProjectDocument } from '../../core/domain/entities/document.entity';
import { BoardAggregate } from '../../core/domain/entities/board.entity';
import { BottleneckAlert } from '../../core/domain/entities/metrics.entity';
import { RuleBasedNlpAdapter } from './adapters/rule-based-nlp.adapter';

export class AiServiceFacade implements IAiService {
  private fallbackAdapter: RuleBasedNlpAdapter;
  private ollamaUrl?: string;
  private apiKey?: string;

  constructor() {
    this.fallbackAdapter = new RuleBasedNlpAdapter();
    this.ollamaUrl = process.env.OLLAMA_URL || 'http://localhost:11434';
    this.apiKey = process.env.OPENAI_API_KEY || process.env.GEMINI_API_KEY;
  }

  async generateCardFromPrompt(
    prompt: string,
    context?: { boardName?: string; existingTags?: string[]; techStack?: string[]; isTicket?: boolean }
  ): Promise<AiGeneratedCardResult> {
    // Tenta usar Ollama se disponível
    if (process.env.ENABLE_OLLAMA === 'true') {
      try {
        const res = await fetch(`${this.ollamaUrl}/api/generate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: process.env.OLLAMA_MODEL || 'qwen2.5:14b',
            prompt: `Você é um analista de engenharia e gerente de projetos ágil. Analise esta solicitação/chamado e retorne APENAS um JSON válido com o seguinte formato:
{
  "title": "título curto e objetivo, se for chamado use [CHAMADO/AMB]",
  "description": "descrição técnica detalhada e escopo em markdown",
  "priority": "low" | "medium" | "high" | "urgent",
  "environment": "DEV" | "HOMOLOG" | "PROD" | "ALL",
  "layer": "BACKEND" | "FRONTEND" | "DEVOPS" | "DATABASE" | "FULLSTACK",
  "type": "CHAMADO" | "TAREFA" | "BUG" | "FEATURE",
  "requester": "nome do solicitante ou equipe",
  "slaHours": 2 | 8 | 24 | 48,
  "tags": ["tag1", "tag2"],
  "estimatedHours": 4,
  "storyPoints": 3,
  "checklists": [{"title": "subtarefa 1", "isCompleted": false}]
}
Texto: ${prompt}`,
            stream: false,
            format: 'json',
          }),
        });
        if (res.ok) {
          const data = await res.json();
          const parsed = JSON.parse(data.response);
          return {
            title: parsed.title,
            description: parsed.description,
            priority: parsed.priority || 'medium',
            environment: parsed.environment || 'DEV',
            layer: parsed.layer || 'FULLSTACK',
            type: parsed.type || 'TAREFA',
            requester: parsed.requester || 'Equipe Interna',
            slaHours: parsed.slaHours || 24,
            tags: parsed.tags || [],
            estimatedHours: parsed.estimatedHours || 4,
            storyPoints: parsed.storyPoints || 3,
            checklists: parsed.checklists || [],
            rationale: 'Processado via modelo local de IA Ollama (100% Offline).',
          };
        }
      } catch (e) {
        // Fallback silencioso
      }
    }

    // Processamento nativo de alto desempenho
    return this.fallbackAdapter.generateCardFromPrompt(prompt, context);
  }

  async extractTechStackFromMarkdown(
    markdownContent: string,
    fileName?: string
  ): Promise<TechItem[]> {
    return this.fallbackAdapter.extractTechStackFromMarkdown(markdownContent, fileName);
  }

  async queryDocumentAssistant(
    question: string,
    docs: ProjectDocument[],
    boardContext?: BoardAggregate
  ): Promise<AiDocQueryResponse> {
    return this.fallbackAdapter.queryDocumentAssistant(question, docs, boardContext);
  }

  async analyzeBoardHealth(board: BoardAggregate): Promise<BottleneckAlert[]> {
    return this.fallbackAdapter.analyzeBoardHealth(board);
  }
}

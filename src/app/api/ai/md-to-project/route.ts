import { NextResponse } from 'next/server';
import { 
  createBoardUseCase, 
  createCardUseCase, 
  uploadProjectDocUseCase,
  getBoardDetailsUseCase 
} from '@/infrastructure/container';
import { Column } from '@/core/domain/entities/column.entity';
import { parseMarkdownToProject } from '@/core/domain/services/markdown-to-kanban-parser';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { 
      markdownContent, 
      fileName = 'especificacao.md', 
      autoCreate = false,
      colorTheme = 'from-emerald-600 to-teal-800',
      groupId,
    } = body;

    if (!markdownContent || typeof markdownContent !== 'string' || !markdownContent.trim()) {
      return NextResponse.json(
        { error: 'Conteúdo Markdown não informado ou vazio.' },
        { status: 400 }
      );
    }

    // 1. Processar e estruturar o Markdown
    const plan = parseMarkdownToProject(markdownContent, fileName);

    // Se for apenas modo preview, retornar os dados estruturados
    if (!autoCreate) {
      return NextResponse.json({
        preview: plan,
        totalCards: plan.cards.length,
      });
    }

    // 2. Criar novo Projeto/Quadro
    const board = await createBoardUseCase.execute({
      groupId,
      name: plan.projectName,
      description: plan.projectDescription,
      colorTheme,
      initialTechs: plan.techs,
    });

    // 3. Obter colunas geradas para o novo quadro
    const boardAggregate = await getBoardDetailsUseCase.execute(board.id);
    if (!boardAggregate) {
      throw new Error('Falha ao instanciar colunas para o novo projeto.');
    }

    const columns: Column[] = boardAggregate.columns;

    // Helper para achar a coluna adequada
    const findColId = (key: 'backlog' | 'todo' | 'inprogress' | 'review' | 'done'): string => {
      if (key === 'done') {
        const match = columns.find((c: Column) => /conclu|done|finaliz/i.test(c.title));
        if (match) return match.id;
      }
      if (key === 'review') {
        const match = columns.find((c: Column) => /revis|test|qa|review/i.test(c.title));
        if (match) return match.id;
      }
      if (key === 'inprogress') {
        const match = columns.find((c: Column) => /progress|andamento/i.test(c.title));
        if (match) return match.id;
      }
      if (key === 'todo') {
        const match = columns.find((c: Column) => /fazer|todo/i.test(c.title));
        if (match) return match.id;
      }
      // default / backlog
      const backlogMatch = columns.find((c: Column) => /backlog/i.test(c.title));
      if (backlogMatch) return backlogMatch.id;
      return columns[0]?.id || '';
    };

    // 4. Criar todos os cartões com seus checklists
    let createdCount = 0;
    for (const cardData of plan.cards) {
      const targetColumnId = findColId(cardData.targetColumnKey);
      await createCardUseCase.execute({
        boardId: board.id,
        columnId: targetColumnId,
        title: cardData.title,
        description: cardData.description,
        priority: cardData.priority,
        environment: cardData.environment,
        layer: cardData.layer,
        storyPoints: cardData.storyPoints,
        estimatedHours: cardData.estimatedHours,
        tags: cardData.tags,
        checklists: cardData.checklists.map((ch) => ({
          title: ch.title,
          isCompleted: ch.isCompleted,
        })),
      });
      createdCount++;
    }

    // 5. Armazenar o arquivo Markdown original no repositório de Documentos do projeto
    try {
      await uploadProjectDocUseCase.execute(
        {
          boardId: board.id,
          title: plan.projectName,
          fileName,
          content: markdownContent,
        },
        false
      );
    } catch (docErr) {
      console.warn('Documento original não pode ser salvo no acervo:', docErr);
    }

    return NextResponse.json({
      success: true,
      boardId: board.id,
      boardName: board.name,
      totalCardsCreated: createdCount,
      preview: plan,
    }, { status: 201 });
  } catch (error: any) {
    console.error('Erro na rota md-to-project:', error);
    return NextResponse.json(
      { error: error.message || 'Erro ao criar projeto a partir do arquivo .md' },
      { status: 500 }
    );
  }
}

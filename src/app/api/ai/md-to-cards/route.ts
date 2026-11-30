import { NextResponse } from 'next/server';
import { 
  createCardUseCase, 
  getBoardDetailsUseCase, 
  uploadProjectDocUseCase 
} from '@/infrastructure/container';
import { Column } from '@/core/domain/entities/column.entity';
import { parseMarkdownToProject, ParsedCardItem } from '@/core/domain/services/markdown-to-kanban-parser';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { 
      boardId, 
      markdownContent, 
      fileName = 'etapas.md', 
      autoCreate = false,
      targetColumnId,
      customCards,
    } = body;

    if (!boardId) {
      return NextResponse.json({ error: 'boardId é obrigatório' }, { status: 400 });
    }

    // Obter colunas do quadro
    const board = await getBoardDetailsUseCase.execute(boardId);
    if (!board) {
      return NextResponse.json({ error: 'Quadro não encontrado' }, { status: 404 });
    }

    const columns: Column[] = board.columns;

    // Se receber cards já aprovados no preview
    let cardsToCreate: ParsedCardItem[] = customCards;

    if (!cardsToCreate && markdownContent) {
      const plan = parseMarkdownToProject(markdownContent, fileName);
      cardsToCreate = plan.cards;

      // Se for apenas preview, retornar os cards parseados
      if (!autoCreate) {
        return NextResponse.json({
          preview: plan,
          totalCards: plan.cards.length,
        });
      }
    }

    if (!cardsToCreate || cardsToCreate.length === 0) {
      return NextResponse.json({ error: 'Nenhum cartão identificado no Markdown' }, { status: 400 });
    }

    // Helper para mapear coluna
    const resolveColId = (key: 'backlog' | 'todo' | 'inprogress' | 'review' | 'done'): string => {
      if (targetColumnId) return targetColumnId;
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
      const backlogMatch = columns.find((c: Column) => /backlog/i.test(c.title));
      if (backlogMatch) return backlogMatch.id;
      return columns[0]?.id || '';
    };

    // Criar os cartões
    let createdCount = 0;
    for (const cardData of cardsToCreate) {
      const colId = resolveColId(cardData.targetColumnKey);
      await createCardUseCase.execute({
        boardId,
        columnId: colId,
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

    // Anexar aos docs se markdownContent foi fornecido
    if (markdownContent) {
      try {
        await uploadProjectDocUseCase.execute(
          {
            boardId,
            title: fileName.replace(/\.md$/i, ''),
            fileName,
            content: markdownContent,
          },
          false
        );
      } catch (e) {
        // Fallback silencioso
      }
    }

    return NextResponse.json({
      success: true,
      totalCardsCreated: createdCount,
    }, { status: 201 });
  } catch (error: any) {
    console.error('Erro na rota md-to-cards:', error);
    return NextResponse.json(
      { error: error.message || 'Erro ao alimentar projeto com cartões do .md' },
      { status: 500 }
    );
  }
}

import { NextResponse } from 'next/server';
import { listBoardsSummaryUseCase, createBoardUseCase, deleteBoardUseCase, store } from '@/infrastructure/container';

export async function GET() {
  try {
    const projects = await listBoardsSummaryUseCase.execute();
    return NextResponse.json(projects);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Erro ao listar projetos' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const dto = {
      groupId: body.groupId,
      name: body.name,
      description: body.description,
      colorTheme: body.colorTheme,
      initialTechs: body.initialTechs || body.techStackNames || [],
    };
    const board = await createBoardUseCase.execute(dto);
    return NextResponse.json(board, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Erro ao criar projeto' }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const { boardId, groupId, name, description, colorTheme } = body;
    if (!boardId) {
      return NextResponse.json({ error: 'boardId é obrigatório' }, { status: 400 });
    }
    const updated = await store.updateBoard(boardId, { groupId, name, description, colorTheme });
    return NextResponse.json(updated);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Erro ao atualizar projeto' }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    let boardId = searchParams.get('boardId');

    if (!boardId) {
      try {
        const body = await request.json();
        boardId = body.boardId;
      } catch (_) {}
    }

    if (!boardId) {
      return NextResponse.json({ error: 'Identificador do projeto é obrigatório' }, { status: 400 });
    }

    const success = await deleteBoardUseCase.execute(boardId);
    if (!success) {
      return NextResponse.json({ error: 'Projeto não encontrado' }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: 'Projeto excluído com sucesso' });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Erro ao excluir projeto' }, { status: 500 });
  }
}

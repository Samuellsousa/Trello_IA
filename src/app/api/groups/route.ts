import { NextResponse } from 'next/server';
import { store } from '@/infrastructure/container';

export async function GET() {
  try {
    const groups = await store.listGroupsSummary();
    return NextResponse.json(groups);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Erro ao listar grupos' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (!body.name || !body.name.trim()) {
      return NextResponse.json({ error: 'O nome do grupo é obrigatório.' }, { status: 400 });
    }
    const created = await store.createGroup({
      name: body.name,
      description: body.description,
      colorTheme: body.colorTheme,
      icon: body.icon,
    });
    return NextResponse.json(created, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Erro ao criar grupo' }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const { groupId, name, description, colorTheme, icon } = body;
    if (!groupId) {
      return NextResponse.json({ error: 'groupId é obrigatório.' }, { status: 400 });
    }
    const updated = await store.updateGroup(groupId, { name, description, colorTheme, icon });
    return NextResponse.json(updated);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Erro ao atualizar grupo' }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    let groupId = searchParams.get('groupId');
    if (!groupId) {
      try {
        const body = await request.json();
        groupId = body.groupId;
      } catch (_) {}
    }

    if (!groupId) {
      return NextResponse.json({ error: 'groupId é obrigatório.' }, { status: 400 });
    }

    const ok = await store.deleteGroup(groupId);
    if (!ok) {
      return NextResponse.json({ error: 'Grupo não encontrado.' }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Erro ao excluir grupo' }, { status: 400 });
  }
}

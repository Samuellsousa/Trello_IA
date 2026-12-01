'use client';

import React, { useState, useEffect } from 'react';
import { Modal, Input, Select, Button, Space, Typography, Alert } from 'antd';
import { Building2, Briefcase, User, Rocket, Globe, Code2 } from 'lucide-react';
import { GroupIconType, GroupSummary } from '@/core/domain/entities/group.entity';
import { GROUP_COLOR_OPTIONS, GROUP_ICON_OPTIONS } from '@/core/domain/constants/group-themes';

const { Text } = Typography;
const { TextArea } = Input;

export const GROUP_ICON_COMPONENTS: Record<GroupIconType, React.ComponentType<{ className?: string }>> = {
  building: Building2,
  briefcase: Briefcase,
  user: User,
  rocket: Rocket,
  globe: Globe,
  code: Code2,
};

interface GroupFormModalProps {
  isOpen: boolean;
  editingGroup?: GroupSummary | null;
  onClose: () => void;
  onSaved: () => void;
}

export function GroupFormModal({
  isOpen,
  editingGroup,
  onClose,
  onSaved,
}: GroupFormModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [colorTheme, setColorTheme] = useState(GROUP_COLOR_OPTIONS[0].gradient);
  const [icon, setIcon] = useState<GroupIconType>('building');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      if (editingGroup) {
        setName(editingGroup.name);
        setDescription(editingGroup.description || '');
        setColorTheme(editingGroup.colorTheme || GROUP_COLOR_OPTIONS[0].gradient);
        setIcon(editingGroup.icon || 'building');
      } else {
        setName('');
        setDescription('');
        setColorTheme(GROUP_COLOR_OPTIONS[0].gradient);
        setIcon('building');
      }
      setError('');
    }
  }, [isOpen, editingGroup]);

  const handleSubmit = async () => {
    if (!name.trim()) {
      setError('Informe o nome do grupo ou empresa.');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const isEdit = Boolean(editingGroup);
      const res = await fetch('/api/groups', {
        method: isEdit ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(isEdit ? { groupId: editingGroup!.id } : {}),
          name: name.trim(),
          description: description.trim(),
          colorTheme,
          icon,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Erro ao salvar grupo.');
      }

      onSaved();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Falha na comunicação com o servidor.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={isOpen}
      onCancel={onClose}
      title={editingGroup ? `Editar Grupo — ${editingGroup.name}` : 'Novo Grupo / Empresa'}
      destroyOnClose
      width={520}
      footer={
        <Space>
          <Button onClick={onClose} disabled={submitting}>
            Cancelar
          </Button>
          <Button type="primary" loading={submitting} onClick={handleSubmit}>
            {editingGroup ? 'Salvar Alterações' : 'Criar Grupo'}
          </Button>
        </Space>
      }
    >
      <div className="space-y-4 pt-3">
        {error && <Alert type="error" message={error} showIcon />}

        <div className="space-y-1.5">
          <Text strong className="text-xs block">
            Nome do Grupo / Empresa *
          </Text>
          <Input
            placeholder="Ex: Empresa A, Cliente XYZ, Projetos Pessoais..."
            value={name}
            onChange={(e) => setName(e.target.value)}
            onPressEnter={handleSubmit}
            size="middle"
            autoFocus
          />
        </div>

        <div className="space-y-1.5">
          <Text strong className="text-xs block">
            Descrição da Frente de Trabalho
          </Text>
          <TextArea
            rows={2}
            placeholder="Ex: Sistemas internos, APIs e suporte de produção desta empresa."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Text strong className="text-xs block">
              Ícone Identificador
            </Text>
            <Select
              value={icon}
              onChange={(val) => setIcon(val)}
              className="w-full"
              options={GROUP_ICON_OPTIONS}
            />
          </div>

          <div className="space-y-1.5">
            <Text strong className="text-xs block">
              Identidade Visual
            </Text>
            <Select
              value={colorTheme}
              onChange={(val) => setColorTheme(val)}
              className="w-full"
              options={GROUP_COLOR_OPTIONS.map((c) => ({
                value: c.gradient,
                label: (
                  <span className="flex items-center gap-2">
                    <span
                      className="w-3 h-3 rounded-full inline-block"
                      style={{ backgroundColor: c.hex }}
                    />
                    <span>{c.label}</span>
                  </span>
                ),
              }))}
            />
          </div>
        </div>
      </div>
    </Modal>
  );
}

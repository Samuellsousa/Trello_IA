'use client';

import React, { useState, useEffect, useRef } from 'react';
import { 
  Bell, 
  AlertTriangle, 
  Calendar, 
  Headphones, 
  CheckCircle2, 
  ExternalLink,
  Volume2
} from 'lucide-react';
import { Card } from '@/core/domain/entities/card.entity';

interface NotificationsBellProps {
  cards: Card[];
  onSelectCard?: (card: Card) => void;
}

export function NotificationsBell({ cards, onSelectCard }: NotificationsBellProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [hasPermission, setHasPermission] = useState<boolean>(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      setHasPermission(Notification.permission === 'granted');
    }
  }, []);

  // Fechar dropdown ao clicar fora
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Calcular alertas
  const now = Date.now();
  const alerts: Array<{
    id: string;
    card: Card;
    type: 'PROD_CHAMADO' | 'OVERDUE' | 'DUE_TODAY';
    title: string;
    subtitle: string;
    urgency: 'high' | 'urgent';
  }> = [];

  cards.forEach((c) => {
    if (c.status === 'DONE') return;

    // 1. Chamados em Produção
    if (c.type === 'CHAMADO' && c.environment === 'PROD') {
      alerts.push({
        id: `alert-prod-${c.id}`,
        card: c,
        type: 'PROD_CHAMADO',
        title: `🚨 Chamado Crítico em Produção`,
        subtitle: `${c.title} (SLA: ${c.slaHours || 2}h)`,
        urgency: 'urgent',
      });
    }

    // 2. Tarefas Vencidas
    if (c.dueDate) {
      const dueTime = new Date(c.dueDate).getTime();
      if (dueTime < now) {
        alerts.push({
          id: `alert-overdue-${c.id}`,
          card: c,
          type: 'OVERDUE',
          title: `⚠️ Prazo Vencido`,
          subtitle: `${c.title} (${new Date(c.dueDate).toLocaleDateString('pt-BR')})`,
          urgency: 'high',
        });
      } else if (dueTime - now < 24 * 60 * 60 * 1000) {
        // Vence nas próximas 24h
        alerts.push({
          id: `alert-today-${c.id}`,
          card: c,
          type: 'DUE_TODAY',
          title: `⏰ Vencimento Hoje`,
          subtitle: `${c.title}`,
          urgency: 'high',
        });
      }
    }
  });

  const requestNotificationPermission = async () => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        setHasPermission(true);
        new Notification('Kanban Open Source — Notificações Ativadas', {
          body: 'Você será alertado sobre chamados e prazos de tarefas mesmo em segundo plano.',
          icon: '/favicon.ico',
        });
      }
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        title="Lembretes & Notificações de Chamados"
        className="relative p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#0e2c20] border border-transparent hover:border-[#d2e4d8] dark:hover:border-[#184232] transition-all"
      >
        <Bell className="w-4 h-4" />
        {alerts.length > 0 && (
          <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-600 text-[9px] font-bold text-white shadow-xs animate-pulse">
            {alerts.length > 9 ? '9+' : alerts.length}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white dark:bg-[#071712] border border-[#d2e4d8] dark:border-[#184232] shadow-2xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-150">
          <div className="p-3.5 bg-slate-50 dark:bg-[#0c241b] border-b border-[#d2e4d8] dark:border-[#184232] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="font-bold text-xs text-slate-900 dark:text-slate-100">
                Notificações & Lembretes
              </span>
              <span className="bg-rose-500/20 text-rose-600 dark:text-rose-400 text-[10px] font-bold px-2 py-0.5 rounded-full">
                {alerts.length} pendentes
              </span>
            </div>

            {!hasPermission && (
              <button
                onClick={requestNotificationPermission}
                className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1"
                title="Ativar alertas no Windows / Navegador"
              >
                <Volume2 className="w-3 h-3" />
                Ativar Desktop
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-[#123628]">
            {alerts.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2 opacity-80" />
                Nenhum chamado crítico ou tarefa atrasada no momento. Tudo em dia!
              </div>
            ) : (
              alerts.map((alert) => (
                <div
                  key={alert.id}
                  onClick={() => {
                    if (onSelectCard) onSelectCard(alert.card);
                    setIsOpen(false);
                  }}
                  className={`p-3 text-xs hover:bg-slate-50 dark:hover:bg-[#0d271e] cursor-pointer transition-colors ${
                    alert.urgency === 'urgent' ? 'bg-rose-500/5' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={`font-bold flex items-center gap-1.5 ${
                        alert.urgency === 'urgent'
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {alert.title}
                    </span>
                    <span className="text-[10px] bg-slate-100 dark:bg-[#14372b] px-1.5 py-0.5 rounded font-mono text-slate-600 dark:text-slate-300">
                      {alert.card.environment || 'DEV'}
                    </span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 text-[11px] line-clamp-2 mt-0.5">
                    {alert.subtitle}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

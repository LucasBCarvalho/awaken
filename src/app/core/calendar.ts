import { DayRecord, GameState } from './models';
import { addDays } from './rules';

export type DayStatus = 'empty' | 'today' | 'rest' | 'missed' | 'partial' | 'done' | 'extra' | 'triple';

export const DAY_STATUS: Record<DayStatus, { label: string; color: string }> = {
  empty: { label: 'Sem registro', color: 'rgba(138, 155, 184, .12)' },
  today: { label: 'Dia em andamento', color: 'rgba(138, 155, 184, .12)' },
  rest: { label: 'Descanso ou férias', color: '#52617d' },
  missed: { label: 'Nada feito', color: '#ff3b5c' },
  partial: { label: 'Fez parte', color: '#f5c451' },
  done: { label: 'Diárias completas', color: '#3ddc97' },
  extra: { label: 'Fez além do pedido', color: '#2f8bff' },
  triple: { label: 'Diário, semanal e mensal', color: '#a45cff' },
};

/** Ordem da legenda. */
export const DAY_LEGEND: DayStatus[] = ['missed', 'partial', 'done', 'extra', 'triple', 'rest'];

export interface CalendarDay {
  date: string;
  status: DayStatus;
  record: DayRecord | null;
  future: boolean;
}

/** Resumo do dia; usado ao fechar o dia e para mostrar o dia atual ao vivo. */
export function summarizeDay(s: GameState, date: string, base: DayRecord | null): DayRecord {
  const wd = new Date(date + 'T12:00:00').getDay();
  const required = s.quests.filter((q) => q.type === 'daily' && q.weekdays.includes(wd) && q.period === date);
  const allDone = (type: 'weekly' | 'monthly') => {
    const list = s.quests.filter((q) => q.type === type);
    return list.length > 0 && list.every((q) => q.status === 'done');
  };
  return {
    date,
    done: required.filter((q) => q.status === 'done').length,
    total: required.length,
    xp: base?.xp ?? 0,
    missed: required.filter((q) => q.status === 'pending').length,
    extra: base?.extra ?? 0,
    exempt: isExempt(s, date),
    periodsDone: allDone('weekly') && allDone('monthly'),
  };
}

/** Dia de descanso ou modo férias: nada é cobrado. */
export function isExempt(s: GameState, date: string): boolean {
  const { restDay, vacationUntil } = s.settings;
  return restDay === new Date(date + 'T12:00:00').getDay() || (!!vacationUntil && vacationUntil >= date);
}

export function dayStatus(r: DayRecord): DayStatus {
  if (r.absent) return r.exempt ? 'rest' : 'missed';
  const missed = r.missed ?? r.total - r.done;
  const extra = r.extra ?? 0;
  const complete = r.done > 0 && missed <= 0;
  if (complete && r.periodsDone) return 'triple';
  if (complete) return extra > 0 ? 'extra' : 'done';
  if (r.exempt || r.total === 0) return r.done + extra > 0 ? 'extra' : r.exempt ? 'rest' : 'empty';
  return r.done + extra > 0 || missed <= 0 ? 'partial' : 'missed';
}

/** Dias em sequência a partir de `start`. */
export function buildCalendar(s: GameState, today: string, start: string, days: number): CalendarDay[] {
  const map = new Map(s.history.map((h) => [h.date, h]));
  const first = s.history.reduce((min, h) => (h.date < min ? h.date : min), today);
  return Array.from({ length: days }, (_, i) => {
    const date = addDays(start, i);
    if (date > today) return { date, status: 'empty', record: null, future: true };
    if (date === today) {
      const record = summarizeDay(s, date, map.get(date) ?? null);
      const status = dayStatus(record);
      return { date, status: status === 'missed' ? 'today' : status, record, future: false };
    }
    const record = map.get(date) ?? null;
    if (record) return { date, status: dayStatus(record), record, future: false };
    // Buraco no histórico depois do primeiro dia: o app não foi aberto.
    const status: DayStatus = date < first ? 'empty' : s.settings.restDay === new Date(date + 'T12:00:00').getDay() ? 'rest' : 'missed';
    return { date, status, record: null, future: false };
  });
}

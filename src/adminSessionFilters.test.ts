import { describe, expect, it } from 'vitest';
import {
  filterSessionsByStatus,
  isAdminSessionStatusFilter,
  resolveSessionChipFromFocus,
} from './adminSessionFilters';

describe('adminSessionFilters', () => {
  it.each(['all', 'Scheduled', 'Completed', 'Missed', 'Excused', 'Cancelled'] as const)(
    'accepts filter %s',
    (status) => {
      expect(isAdminSessionStatusFilter(status)).toBe(true);
    }
  );

  it('rejects invalid filters', () => {
    expect(isAdminSessionStatusFilter('Weird')).toBe(false);
    expect(isAdminSessionStatusFilter('')).toBe(false);
    expect(isAdminSessionStatusFilter(null)).toBe(false);
  });

  it('filterSessionsByStatus keeps only matching rows', () => {
    const rows = [
      { id: '1', status: 'Scheduled' },
      { id: '2', status: 'Missed' },
      { id: '3', status: 'Missed' },
      { id: '4', status: 'Completed' },
    ];
    expect(filterSessionsByStatus(rows, 'Missed').map((r) => r.id)).toEqual(['2', '3']);
    expect(filterSessionsByStatus(rows, 'all')).toHaveLength(4);
    expect(filterSessionsByStatus(rows, 'Scheduled')).toEqual([{ id: '1', status: 'Scheduled' }]);
  });

  it('resolveSessionChipFromFocus prefers real focused status', () => {
    const rows = [
      { id: 'sess-miss', status: 'Missed' },
      { id: 'other', status: 'Scheduled' },
    ];
    expect(resolveSessionChipFromFocus(rows, 'sess-miss', 'Scheduled')).toBe('Missed');
    expect(resolveSessionChipFromFocus(rows, 'missing', 'Scheduled')).toBe('Scheduled');
    expect(resolveSessionChipFromFocus(rows, null, 'Completed')).toBe('Completed');
    expect(resolveSessionChipFromFocus(rows, 'x', 'Weird')).toBe('all');
  });

  it('never leaves a mismatched row visible under a status chip', () => {
    const polluted = [
      { id: 'a', status: 'Missed' },
      { id: 'b', status: 'Scheduled' },
    ];
    const visible = filterSessionsByStatus(polluted, 'Scheduled');
    expect(visible.every((r) => r.status === 'Scheduled')).toBe(true);
    expect(visible).toHaveLength(1);
  });
});

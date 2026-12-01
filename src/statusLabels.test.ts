import { describe, expect, it } from 'vitest';
import {
  bookOrderStatusLabel,
  bookStatusLabel,
  changeRequestStatusLabel,
  classSessionStatusLabel,
  freeSessionStatusLabel,
  paymentStatusLabel,
  paymentMethodLabel,
  subscriptionStatusLabel,
  teacherApprovalLabel,
  userActiveLabel,
  BOOK_ORDER_STATUS_LABELS,
  BOOK_STATUS_LABELS,
  CHANGE_REQUEST_STATUS_LABELS,
  CLASS_SESSION_STATUS_LABELS,
  FREE_SESSION_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  SUBSCRIPTION_STATUS_LABELS,
} from './statusLabels';

describe('statusLabels', () => {
  it.each(Object.entries(PAYMENT_STATUS_LABELS))('payment %s', (status, label) => {
    expect(paymentStatusLabel(status)).toBe(label);
  });

  it.each(Object.entries(PAYMENT_METHOD_LABELS))('payment method %s', (method, label) => {
    expect(paymentMethodLabel(method)).toBe(label);
  });

  it('paymentMethodLabel defaults blank to InstaPay', () => {
    expect(paymentMethodLabel(null)).toBe('إنستاباي');
    expect(paymentMethodLabel(undefined)).toBe('إنستاباي');
    expect(paymentMethodLabel('')).toBe('إنستاباي');
    expect(paymentMethodLabel('   ')).toBe('إنستاباي');
  });

  it.each(Object.entries(SUBSCRIPTION_STATUS_LABELS))('subscription %s', (status, label) => {
    expect(subscriptionStatusLabel(status)).toBe(label);
  });

  it.each(Object.entries(CHANGE_REQUEST_STATUS_LABELS))('change %s', (status, label) => {
    expect(changeRequestStatusLabel(status)).toBe(label);
  });

  it.each(Object.entries(FREE_SESSION_STATUS_LABELS))('free session %s', (status, label) => {
    expect(freeSessionStatusLabel(status)).toBe(label);
  });

  it.each(Object.entries(BOOK_STATUS_LABELS))('book %s', (status, label) => {
    expect(bookStatusLabel(status)).toBe(label);
  });

  it.each(Object.entries(BOOK_ORDER_STATUS_LABELS))('book order %s', (status, label) => {
    expect(bookOrderStatusLabel(status)).toBe(label);
  });

  it.each(Object.entries(CLASS_SESSION_STATUS_LABELS))('class session %s', (status, label) => {
    expect(classSessionStatusLabel(status)).toBe(label);
  });

  it.each([
    [true, 'منشور'],
    [false, 'قيد المراجعة'],
  ] as const)('teacherApprovalLabel(%s)', (v, label) => {
    expect(teacherApprovalLabel(v)).toBe(label);
  });

  it.each([
    [true, undefined, 'نشط'],
    [false, undefined, 'معطّل'],
    [false, true, 'محذوف'],
    [true, true, 'محذوف'],
  ] as const)('userActiveLabel(%s, deleted=%s)', (active, deleted, label) => {
    expect(userActiveLabel(active, deleted)).toBe(label);
  });

  it('falls back to raw status or dash', () => {
    expect(paymentStatusLabel('Weird')).toBe('Weird');
    expect(paymentStatusLabel(null)).toBe('—');
    expect(paymentStatusLabel(undefined)).toBe('—');
    expect(subscriptionStatusLabel('')).toBe('—');
  });
});

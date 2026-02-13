import type { TransactionStatus, TransactionType } from '../api/transactions';

export function formatDateTime(value: string | null | undefined) {
  if (!value) {
    return '-';
  }

  return new Date(value).toLocaleString('zh-CN', {
    hour12: false
  });
}

export function formatSigned(value: number) {
  return value > 0 ? `+${value}` : `${value}`;
}

export function statusLabel(status: TransactionStatus) {
  if (status === 'pending') {
    return '待确认';
  }

  if (status === 'confirmed') {
    return '已确认';
  }

  return '已拒绝';
}

export function typeLabel(type: TransactionType) {
  return type === 'pay' ? '支付' : '索取';
}

export function initials(text: string) {
  if (!text) {
    return '?';
  }

  return text.slice(0, 1).toUpperCase();
}


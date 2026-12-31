import type { Order } from '../types';

const labels: Record<Order['status'], string> = {
  pending_payment: 'Waiting for payment', placed: 'Placed', packed: 'Packed', shipped: 'On the way',
  delivered: 'Delivered', cancelled: 'Cancelled', expired: 'Not paid in time', returned: 'Returned',
};
const payment: Record<Order['paymentStatus'], string> = {
  unpaid: 'Not paid yet', paid: 'Paid', refund_pending: 'Refund started', refunded: 'Refunded',
};
export const statusLabel = (order: Order) => labels[order.status];
export const paymentLabel = (order: Order) =>
  order.paymentMethod === 'cod' && order.paymentStatus === 'unpaid' ? 'Cash on delivery' : payment[order.paymentStatus];
export const day = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

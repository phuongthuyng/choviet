const number = new Intl.NumberFormat('vi-VN');

export function formatMoney(amount: number): string {
  return `₫${number.format(amount)}`;
}

export const rupees = (paise: number) => `₹${(paise / 100).toLocaleString('en-IN')}`;
export const discount = (price: number, mrp: number) => (mrp > price ? Math.round((1 - price / mrp) * 100) : 0);

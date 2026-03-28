export type Product = {
  id: string;
  name: string;
  priceCents: number;
  imageEmoji: string;
};

export type CartLine = {
  productId: string;
  quantity: number;
};

export type OrderConfirmedPayload = {
  orderId: string;
  items: CartLine[];
  paidAt: string;
  paymentId: string;
};

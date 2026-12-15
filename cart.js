export const MIN_QTY = 1;
export const MAX_QTY = 99;

export function isValidQuantity(qty) {
  return Number.isInteger(qty) && qty >= MIN_QTY && qty <= MAX_QTY;
}

export function addItem(cart, productId, qty = 1) {
  if (!isValidQuantity(qty)) {
    throw new RangeError(`허용되지 않는 수량: ${qty}`);
  }

  const existingIndex = cart.findIndex((item) => item.productId === productId);
  if (existingIndex === -1) {
    return [...cart, { productId, quantity: qty }];
  }

  const quantity = cart[existingIndex].quantity + qty;
  if (!isValidQuantity(quantity)) {
    throw new RangeError(`허용되지 않는 수량: ${quantity}`);
  }

  return cart.map((item, index) => (
    index === existingIndex ? { ...item, quantity } : item
  ));
}

export function setQuantity(cart, productId, qty) {
  if (!isValidQuantity(qty)) {
    throw new RangeError(`허용되지 않는 수량: ${qty}`);
  }

  const itemIndex = cart.findIndex((item) => item.productId === productId);
  return cart.map((item, index) => (
    index === itemIndex ? { ...item, quantity: qty } : item
  ));
}

export function removeItem(cart, productId) {
  return cart.filter((item) => item.productId !== productId);
}

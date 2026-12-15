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

export const FREE_SHIPPING_MIN = 30000;
export const SHIPPING_FEE = 3000;

export function toLines(cart, products) {
  return cart.map((item) => {
    const product = products.find((candidate) => candidate.id === item.productId);
    if (!product) {
      throw new Error(`상품을 찾을 수 없습니다: ${item.productId}`);
    }

    return {
      productId: item.productId,
      name: product.name,
      price: product.price,
      qty: item.quantity,
    };
  });
}

export function total(lines) {
  return lines.reduce((subtotal, line) => {
    if (!isValidQuantity(line.qty)) {
      throw new RangeError(`허용되지 않는 수량: ${line.qty}`);
    }

    return subtotal + line.price * line.qty;
  }, 0);
}

export function shippingFee(subtotal) {
  return subtotal === 0 || subtotal >= FREE_SHIPPING_MIN ? 0 : SHIPPING_FEE;
}

export function summarize(cart, products) {
  const subtotal = total(toLines(cart, products));
  const discount = 0;
  const shipping = shippingFee(subtotal);

  return {
    subtotal,
    discount,
    shipping,
    payable: subtotal - discount + shipping,
  };
}

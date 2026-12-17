import { filterProducts } from "./search.js";
import { addItem, removeItem, summarize } from "./cart.js";
import { loadCart, saveCart } from "./storage.js";

const productsList = document.querySelector("#products");
const message = document.querySelector("#message");
const productsCount = document.querySelector("#count");
const searchInput = document.querySelector("#search");
const resetButton = document.querySelector("#reset");
const cartList = document.querySelector("#cart");
const summary = document.querySelector("#summary");
const cartCount = document.querySelector(".cart-count");
const cartLink = document.querySelector(".cart-link");
const priceFormatter = new Intl.NumberFormat("ko-KR");

const productPhotos = {
  P01: "./images/mug_photo.png",
  P02: "./images/pouch_photo.png",
  P03: "./images/desk_scene.png",
};

function createProductCard(product, addToCart) {
  const card = document.createElement("li");
  card.className = "product-card";

  const visual = document.createElement("div");
  visual.className = `product-visual product-visual--${product.id}`;
  const photo = document.createElement("img");
  photo.className = "product-photo";
  photo.src = productPhotos[product.id];
  photo.alt = `${product.name} 상품 사진`;
  photo.loading = "lazy";
  visual.append(photo);

  const info = document.createElement("div");
  info.className = "product-info";

  const meta = document.createElement("div");
  meta.className = "product-meta";

  const category = document.createElement("span");
  category.textContent = "BARAM PICK";

  const id = document.createElement("span");
  id.textContent = product.id;

  const name = document.createElement("h3");
  name.className = "product-name";
  name.textContent = product.name;

  const bottom = document.createElement("div");
  bottom.className = "product-bottom";

  const price = document.createElement("p");
  price.className = "product-price";
  price.textContent = `${priceFormatter.format(product.price)}원`;

  const addButton = document.createElement("button");
  addButton.className = "add-button";
  addButton.type = "button";
  addButton.textContent = `${product.name} 담기`;
  addButton.setAttribute("aria-label", `${product.name} 장바구니에 담기`);
  addButton.addEventListener("click", () => {
    addToCart(product);
  });

  meta.append(category, id);
  bottom.append(price, addButton);
  info.append(meta, name, bottom);
  card.append(visual, info);
  return card;
}

async function loadProducts() {
  try {
    const response = await fetch("./products.json");
    if (!response.ok) {
      message.textContent = `상품 데이터를 불러오지 못했습니다. (HTTP ${response.status})`;
      message.className = "error-message";
      productsList.setAttribute("aria-busy", "false");
      return;
    }

    const products = await response.json();
    if (!Array.isArray(products)) {
      message.textContent = "상품 데이터 형식이 올바르지 않습니다.";
      message.className = "error-message";
      productsList.setAttribute("aria-busy", "false");
      return;
    }

    const originalProducts = products.filter(
      (product) => product !== null
        && typeof product === "object"
        && Number.isInteger(product.price)
        && product.price >= 0,
    );
    const restoredCart = loadCart(localStorage, originalProducts);
    const state = { cart: restoredCart.cart };

    const renderCart = () => {
      const cartRows = state.cart.map((item) => {
        const product = originalProducts.find(({ id }) => id === item.productId);
        if (!product) {
          throw new Error(`장바구니 상품을 찾을 수 없습니다: ${item.productId}`);
        }

        const row = document.createElement("li");
        const name = document.createElement("span");
        name.textContent = product.name;

        const price = document.createElement("span");
        price.textContent = `${priceFormatter.format(product.price)}원`;

        const quantityLabel = document.createElement("label");
        const quantityInput = document.createElement("input");
        quantityInput.id = `cart-quantity-${product.id}`;
        quantityInput.type = "number";
        quantityInput.min = "1";
        quantityInput.max = "99";
        quantityInput.value = String(item.quantity);
        quantityLabel.htmlFor = quantityInput.id;
        quantityLabel.textContent = `${product.name} 수량`;
        quantityInput.addEventListener("change", () => {
          update(() => state.cart.map((cartItem) => (
            cartItem.productId === item.productId
              ? { ...cartItem, quantity: parseInt(quantityInput.value, 10) }
              : cartItem
          )));
        });

        const removeButton = document.createElement("button");
        removeButton.type = "button";
        removeButton.textContent = `${product.name} 삭제`;
        removeButton.addEventListener("click", () => {
          update(() => removeItem(state.cart, item.productId));
        });

        row.append(name, price, quantityLabel, quantityInput, removeButton);
        return row;
      });

      if (state.cart.length === 0) {
        const emptyRow = document.createElement("li");
        emptyRow.textContent = "장바구니가 비어 있습니다.";
        cartRows.push(emptyRow);
      }
      cartList.replaceChildren(...cartRows);

      const totals = summarize(state.cart, originalProducts);
      summary.textContent = `소계 ${priceFormatter.format(totals.subtotal)}원 · 배송비 ${priceFormatter.format(totals.shipping)}원 · 합계 ${priceFormatter.format(totals.payable)}원`;
      cartCount.textContent = String(state.cart.length);
      cartLink.setAttribute("aria-label", `장바구니, ${state.cart.length}종`);
    };

    const update = (change) => {
      try {
        state.cart = change();
      } catch (error) {
        if (!(error instanceof RangeError)) {
          throw error;
        }
        renderCart();
        message.textContent = `${error.message} (1~99 사이의 정수만 입력할 수 있습니다)`;
        return;
      }

      saveCart(localStorage, state.cart);
      message.textContent = "";
      renderCart();
    };

    const renderProducts = (items) => {
      productsList.replaceChildren(...items.map((product) => createProductCard(
        product,
        (selectedProduct) => update(() => addItem(state.cart, selectedProduct.id, 1)),
      )));
      productsCount.textContent = `상품 ${items.length}개`;
    };

    const renderSearchResults = (text) => {
      const results = filterProducts(originalProducts, text);
      renderProducts(results);

      if (results.length === 0) {
        message.textContent = text.trim()
          ? "검색 결과가 없습니다. 검색 초기화를 눌러 전체 상품을 보세요."
          : "등록된 상품이 없습니다.";
      } else {
        message.textContent = "";
      }
      message.className = "";
    };

    searchInput.addEventListener("input", () => {
      renderSearchResults(searchInput.value);
    });
    resetButton.addEventListener("click", () => {
      searchInput.value = "";
      message.textContent = "";
      message.className = "";
      renderProducts(originalProducts);
    });

    renderCart();
    renderSearchResults(searchInput.value);
    if (restoredCart.warning) {
      message.textContent = restoredCart.warning;
    }
    productsList.setAttribute("aria-busy", "false");
  } catch (error) {
    console.error("상품 데이터를 불러오는 중 오류가 발생했습니다.", error);
    message.textContent = "상품 데이터를 불러오지 못했습니다.";
    message.className = "error-message";
    productsList.setAttribute("aria-busy", "false");
  }
}

loadProducts();

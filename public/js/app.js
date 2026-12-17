import { filterProducts } from "./search.js";
import { addItem, removeItem, setQuantity, summarize } from "./cart.js";
import { loadCart, saveCart } from "./storage.js";

const productsList = document.querySelector("#products");
const message = document.querySelector("#message");
const productsCount = document.querySelector("#count");
const searchForm = document.querySelector("#product-search-form");
const searchInput = document.querySelector("#search");
const resetButton = document.querySelector("#reset");
const cartList = document.querySelector("#cart");
const cartEmpty = document.querySelector("#cart-empty");
const cartCheckout = document.querySelector("#cart-checkout");
const cartSubtotal = document.querySelector("#cart-subtotal");
const cartShipping = document.querySelector("#cart-shipping");
const cartTotal = document.querySelector("#cart-total");
const purchaseButton = document.querySelector("#purchase-button");
const loginLink = document.querySelector("#login-link");
const accountSession = document.querySelector("#account-session");
const accountName = document.querySelector("#account-name");
const logoutButton = document.querySelector("#logout-button");
const cartCount = document.querySelector(".cart-count");
const cartLink = document.querySelector(".cart-link");
const storeToast = document.querySelector("#store-toast");
const storeToastTitle = document.querySelector("#store-toast-title");
const storeToastDescription = document.querySelector("#store-toast-description");
const storeToastClose = document.querySelector("#store-toast-close");
const priceFormatter = new Intl.NumberFormat("ko-KR");
const PENDING_LOGIN_TOAST_KEY = "baram:pending-login-toast";

let authenticationStatus = "unknown";
let storeToastTimeoutId;

function getAuthenticationStatus() {
  return authenticationStatus;
}

function renderLoggedOutMenu() {
  authenticationStatus = "unauthenticated";
  loginLink.hidden = false;
  accountSession.hidden = true;
  accountName.textContent = "";
  logoutButton.disabled = false;
}

function renderLoggedInMenu(name) {
  authenticationStatus = "authenticated";
  loginLink.hidden = true;
  accountSession.hidden = false;
  accountName.textContent = `${name}님`;
  accountName.title = accountName.textContent;
  logoutButton.disabled = false;
}

function hideStoreToast() {
  window.clearTimeout(storeToastTimeoutId);
  storeToastTimeoutId = undefined;
  storeToast.hidden = true;
}

function showStoreToast(title, description) {
  window.clearTimeout(storeToastTimeoutId);
  storeToastTitle.textContent = title;
  storeToastDescription.textContent = description;
  storeToast.hidden = false;
  storeToastTimeoutId = window.setTimeout(hideStoreToast, 4000);
}

function consumePendingLoginToast() {
  try {
    if (sessionStorage.getItem(PENDING_LOGIN_TOAST_KEY) !== "pending") {
      return false;
    }

    sessionStorage.removeItem(PENDING_LOGIN_TOAST_KEY);
    return true;
  } catch (error) {
    console.error("로그인 환영 알림 상태를 처리하지 못했습니다.", { name: error.name });
    return false;
  }
}

storeToastClose.addEventListener("click", hideStoreToast);

async function checkSession() {
  const response = await fetch("/api/me", {
    credentials: "same-origin",
    cache: "no-store",
  });
  if (response.status === 401) {
    renderLoggedOutMenu();
    return null;
  }
  if (!response.ok) {
    throw new Error(`Session check failed (${response.status}).`);
  }

  const result = await response.json();
  if (!result.user || typeof result.user.name !== "string") {
    throw new Error("Session response is invalid.");
  }

  renderLoggedInMenu(result.user.name);
  return result.user;
}

async function loadSession() {
  try {
    const user = await checkSession();
    const shouldShowLoginToast = consumePendingLoginToast();
    if (user && shouldShowLoginToast) {
      showStoreToast(
        `${user.name}님, 다시 만나 반가워요!`,
        "오늘도 바람상점에서 작은 기쁨을 발견해 보세요.",
      );
    }
  } catch (error) {
    console.error("로그인 상태를 확인하지 못했습니다.", { name: error.name });
  }
}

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
        row.className = "cart-item";
        const details = document.createElement("div");
        details.className = "cart-item-details";

        const name = document.createElement("p");
        name.className = "cart-item-name";
        name.textContent = product.name;

        const price = document.createElement("span");
        price.className = "cart-item-unit-price";
        price.textContent = `단가 ${priceFormatter.format(product.price)}원`;

        const controls = document.createElement("div");
        controls.className = "cart-item-controls";

        const quantityLabel = document.createElement("label");
        quantityLabel.className = "cart-quantity-label";
        quantityLabel.textContent = "수량";
        const quantityInput = document.createElement("input");
        quantityInput.className = "cart-quantity-input";
        quantityInput.id = `cart-quantity-${product.id}`;
        quantityInput.type = "number";
        quantityInput.min = "1";
        quantityInput.max = "99";
        quantityInput.value = String(item.quantity);
        quantityInput.setAttribute("aria-label", `${product.name} 수량`);
        quantityLabel.append(quantityInput);
        quantityInput.addEventListener("change", () => {
          update(() => setQuantity(state.cart, item.productId, Number(quantityInput.value)));
        });

        const itemTotal = document.createElement("strong");
        itemTotal.className = "cart-item-total";
        itemTotal.textContent = `${priceFormatter.format(product.price * item.quantity)}원`;

        const removeButton = document.createElement("button");
        removeButton.className = "cart-remove-button";
        removeButton.type = "button";
        removeButton.textContent = "삭제";
        removeButton.setAttribute("aria-label", `${product.name} 삭제`);
        removeButton.addEventListener("click", () => {
          update(() => removeItem(state.cart, item.productId));
        });

        details.append(name, price);
        controls.append(quantityLabel, itemTotal, removeButton);
        row.append(details, controls);
        return row;
      });

      cartList.replaceChildren(...cartRows);

      const totals = summarize(state.cart, originalProducts);
      const hasItems = state.cart.some((item) => item.quantity > 0);
      cartEmpty.hidden = hasItems;
      cartList.hidden = !hasItems;
      cartCheckout.hidden = !hasItems;
      cartSubtotal.textContent = `${priceFormatter.format(totals.subtotal)}원`;
      cartShipping.textContent = `${priceFormatter.format(totals.shipping)}원`;
      cartTotal.textContent = `${priceFormatter.format(totals.payable)}원`;
      cartCount.textContent = String(state.cart.length);
      cartLink.setAttribute("aria-label", `장바구니, ${state.cart.length}종`);
      purchaseButton.disabled = !hasItems;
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

    purchaseButton.addEventListener("click", async () => {
      if (getAuthenticationStatus() === "unknown") {
        try {
          await checkSession();
        } catch (error) {
          console.error("로그인 상태를 확인하지 못했습니다.", { name: error.name });
          message.textContent = "로그인 상태를 확인할 수 없습니다. 잠시 후 다시 시도해 주세요.";
          return;
        }
      }

      if (getAuthenticationStatus() === "authenticated") {
        message.textContent = "실제 결제와 주문 기능은 아직 제공되지 않습니다.";
        return;
      }

      try {
        const response = await fetch("./login.html");
        if (!response.ok) {
          message.textContent = `로그인 페이지를 찾을 수 없습니다. (HTTP ${response.status})`;
          return;
        }

        window.location.assign("./login.html");
      } catch (error) {
        console.error("로그인 페이지를 확인하는 중 오류가 발생했습니다.", error);
        message.textContent = "로그인 페이지를 확인할 수 없습니다.";
      }
    });

    logoutButton.addEventListener("click", async () => {
      if (logoutButton.disabled) {
        return;
      }

      logoutButton.disabled = true;
      try {
        const response = await fetch("/api/logout", {
          method: "POST",
          credentials: "same-origin",
        });
        if (!response.ok) {
          throw new Error(`Logout failed (${response.status}).`);
        }

        renderLoggedOutMenu();
        showStoreToast("로그아웃되었습니다.", "다음에 또 만나요!");
      } catch (error) {
        console.error("로그아웃 요청을 완료하지 못했습니다.", { name: error.name });
        message.textContent = "로그아웃에 실패했습니다. 다시 시도해 주세요.";
        logoutButton.disabled = false;
      }
    });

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
    searchForm.addEventListener("submit", (event) => {
      event.preventDefault();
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

void loadSession();
loadProducts();

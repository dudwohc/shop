const productGrid = document.querySelector(".product-grid");
const cartCount = document.querySelector(".cart-count");
const cartLink = document.querySelector(".cart-link");
const priceFormatter = new Intl.NumberFormat("ko-KR");

const productPhotos = {
  P01: "./images/mug_photo.png",
  P02: "./images/pouch_photo.png",
  P03: "./images/desk_scene.png",
};

function createProductCard(product) {
  const card = document.createElement("article");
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
  addButton.textContent = "장바구니 담기";
  addButton.setAttribute("aria-label", `${product.name} 장바구니에 담기`);
  addButton.addEventListener("click", () => {
    const newCount = Number(cartCount.textContent) + 1;
    cartCount.textContent = String(newCount);
    cartLink.setAttribute("aria-label", `장바구니, ${newCount}개`);
    addButton.textContent = "담았어요 ✓";
    window.setTimeout(() => {
      addButton.textContent = "장바구니 담기";
    }, 1400);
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
      throw new Error(`상품 목록을 불러오지 못했습니다. (${response.status})`);
    }

    const products = await response.json();
    if (!Array.isArray(products)) {
      throw new Error("상품 목록 형식이 올바르지 않습니다.");
    }

    productGrid.replaceChildren(...products.map(createProductCard));
    productGrid.setAttribute("aria-busy", "false");
  } catch (error) {
    console.error("상품 목록을 불러오는 중 오류가 발생했습니다.", error);
    const message = document.createElement("p");
    message.className = "error-message";
    message.setAttribute("role", "alert");
    message.textContent = "상품을 불러오지 못했어요. 잠시 후 다시 확인해 주세요.";
    productGrid.replaceChildren(message);
    productGrid.setAttribute("aria-busy", "false");
  }
}

loadProducts();

const state = {
  products: [],
  categories: [],
  selectedProduct: null,
  stats: null
};

const els = {
  dbStatus: document.querySelector("#dbStatus"),
  seedBtn: document.querySelector("#seedBtn"),
  search: document.querySelector("#search"),
  category: document.querySelector("#category"),
  sort: document.querySelector("#sort"),
  direction: document.querySelector("#direction"),
  limit: document.querySelector("#limit"),
  missingWarranty: document.querySelector("#missingWarranty"),
  metrics: document.querySelector("#metrics"),
  productCount: document.querySelector("#productCount"),
  productGrid: document.querySelector("#productGrid"),
  productForm: document.querySelector("#productForm"),
  sellForm: document.querySelector("#sellForm"),
  reviewForm: document.querySelector("#reviewForm"),
  productId: document.querySelector("#productId"),
  name: document.querySelector("#name"),
  brand: document.querySelector("#brand"),
  productCategory: document.querySelector("#productCategory"),
  price: document.querySelector("#price"),
  stock: document.querySelector("#stock"),
  warrantyMonths: document.querySelector("#warrantyMonths"),
  attributes: document.querySelector("#attributes"),
  resetForm: document.querySelector("#resetForm"),
  deleteProduct: document.querySelector("#deleteProduct"),
  selectedSellHint: document.querySelector("#selectedSellHint"),
  sellQuantity: document.querySelector("#sellQuantity"),
  selectedProductHint: document.querySelector("#selectedProductHint"),
  reviewUser: document.querySelector("#reviewUser"),
  rating: document.querySelector("#rating"),
  comment: document.querySelector("#comment"),
  analytics: document.querySelector("#analytics"),
  toast: document.querySelector("#toast")
};

async function api(path, options = {}) {
  const response = await fetch(path, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options
  });

  if (response.status === 204) return null;
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Request failed");
  return data;
}

function money(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(value || 0);
}

function shortDate(value) {
  if (!value) return "unknown";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(value));
}

function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.add("show");
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => els.toast.classList.remove("show"), 2600);
}

function attrTags(attributes = {}) {
  return Object.entries(attributes)
    .slice(0, 5)
    .map(([key, value]) => {
      const display = Array.isArray(value) ? value.join(", ") : String(value);
      return `<span class="tag">${key}: ${display}</span>`;
    })
    .join("");
}

function renderProducts() {
  els.productCount.textContent = `${state.products.length} shown`;

  if (!state.products.length) {
    els.productGrid.innerHTML = `<p class="empty">No products found. Seed the database or create a product.</p>`;
    return;
  }

  els.productGrid.innerHTML = state.products.map((product) => {
    const selected = state.selectedProduct?._id === product._id ? " is-selected" : "";
    const reviewCount = product.reviews?.length || 0;
    const warranty = product.warrantyMonths === null || product.warrantyMonths === undefined
      ? `<span class="tag warn">warranty: NULL / missing</span>`
      : `<span class="tag">warranty: ${product.warrantyMonths} months</span>`;

    return `
      <article class="product-card${selected}" data-id="${product._id}">
        <div class="product-main">
          <div>
            <div class="product-title">${product.name}</div>
            <div class="product-meta">${product.brand || "Generic"} · ${product.category}</div>
          </div>
          <div class="price">${money(product.price)}</div>
        </div>
        <div class="tag-row">
          <span class="tag">stock: ${product.stock}</span>
          ${warranty}
          ${attrTags(product.attributes)}
        </div>
        <div class="review-row">
          <span>${reviewCount} review${reviewCount === 1 ? "" : "s"}</span>
          <span>Added ${shortDate(product.createdAt)}</span>
        </div>
      </article>
    `;
  }).join("");
}

function renderCategories() {
  const selected = els.category.value;
  els.category.innerHTML = `<option value="">All</option>${state.categories
    .map((category) => `<option value="${category}">${category}</option>`)
    .join("")}`;
  els.category.value = state.categories.includes(selected) ? selected : "";
}

function renderStats() {
  const counts = state.stats?.counts || {};
  const totalSales = state.stats?.topProducts?.reduce((sum, product) => sum + product.totalSales, 0) || 0;
  const topProduct = state.stats?.topProducts?.[0]?.name || "No sales yet";
  const nullCount = state.stats?.missingAttributeProducts?.length || 0;

  els.metrics.innerHTML = [
    ["Products", counts.products || 0],
    ["Users", counts.users || 0],
    ["Orders", counts.orders || 0],
    ["Sales in orders", money(totalSales)]
  ].map(([label, value]) => `
    <div class="metric">
      <span>${label}</span>
      <strong>${value}</strong>
    </div>
  `).join("");

  els.analytics.innerHTML = `
    <div class="analytics-list">
      <div class="analytics-item"><span>Top product</span><strong>${topProduct}</strong></div>
      <div class="analytics-item"><span>Products with NULL / missing warranty</span><strong>${nullCount}</strong></div>
      <div>
        <h3>Top Products</h3>
        ${listRows(state.stats?.topProducts || [], "name", "totalSales")}
      </div>
      <div>
        <h3>Sales By Category</h3>
        ${listRows(state.stats?.salesByCategory || [], "_id", "totalSales")}
      </div>
    </div>
  `;
}

function listRows(rows, labelKey, valueKey) {
  if (!rows.length) return `<p class="hint">No aggregation results yet.</p>`;
  return rows.map((row) => `
    <div class="analytics-item">
      <span>${row[labelKey]}</span>
      <strong>${money(row[valueKey])} · ${row.unitsSold} units</strong>
    </div>
  `).join("");
}

function fillForm(product) {
  state.selectedProduct = product;
  els.productId.value = product?._id || "";
  els.name.value = product?.name || "";
  els.brand.value = product?.brand || "";
  els.productCategory.value = product?.category || "";
  els.price.value = product?.price ?? "";
  els.stock.value = product?.stock ?? "";
  els.warrantyMonths.value = product?.warrantyMonths ?? "";
  els.attributes.value = JSON.stringify(product?.attributes || { ram: "8 GB", battery: "5000 mAh" }, null, 2);
  els.deleteProduct.disabled = !product;
  els.selectedProductHint.textContent = product
    ? `Adding review to ${product.name}`
    : "Select a product to add a review.";
  els.selectedSellHint.textContent = product
    ? `Selling ${product.name} at ${money(product.price)} each. Stock: ${product.stock}`
    : "Select a product to sell it.";
  renderProducts();
}

function queryString() {
  const params = new URLSearchParams({
    search: els.search.value.trim(),
    category: els.category.value,
    sort: els.sort.value,
    direction: els.direction.value,
    limit: els.limit.value,
    missingWarranty: String(els.missingWarranty.checked)
  });
  return params.toString();
}

async function loadAll() {
  const [productData, stats, categories] = await Promise.all([
    api(`/api/products?${queryString()}`),
    api("/api/stats"),
    api("/api/categories")
  ]);
  state.products = productData.products;
  state.stats = stats;
  state.categories = categories;
  renderCategories();
  renderProducts();
  renderStats();
}

async function checkHealth() {
  try {
    const health = await api("/api/health");
    els.dbStatus.textContent = `Connected: ${health.database}`;
    els.dbStatus.className = "status-pill ok";
  } catch (error) {
    els.dbStatus.textContent = "Database not connected";
    els.dbStatus.className = "status-pill bad";
    showToast(error.message);
  }
}

function parseAttributes() {
  try {
    const parsed = JSON.parse(els.attributes.value || "{}");
    if (!parsed || Array.isArray(parsed) || typeof parsed !== "object") {
      throw new Error("Attributes must be a JSON object");
    }
    return parsed;
  } catch (error) {
    throw new Error(`Invalid attributes JSON: ${error.message}`);
  }
}

function productPayload() {
  return {
    name: els.name.value,
    brand: els.brand.value,
    category: els.productCategory.value,
    price: Number(els.price.value),
    stock: Number(els.stock.value),
    warrantyMonths: els.warrantyMonths.value,
    attributes: parseAttributes()
  };
}

function showNewestProducts() {
  els.search.value = "";
  els.category.value = "";
  els.sort.value = "createdAt";
  els.direction.value = "desc";
  els.missingWarranty.checked = false;
}

document.querySelectorAll(".tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((item) => item.classList.remove("is-active"));
    document.querySelectorAll(".tab-panel").forEach((item) => item.classList.remove("is-active"));
    tab.classList.add("is-active");
    const panelId = tab.dataset.tab === "product"
      ? "productForm"
      : tab.dataset.tab === "sell"
        ? "sellForm"
        : tab.dataset.tab === "review"
          ? "reviewForm"
          : "analyticsPanel";
    document.querySelector(`#${panelId}`).classList.add("is-active");
  });
});

els.productGrid.addEventListener("click", (event) => {
  const card = event.target.closest(".product-card");
  if (!card) return;
  const product = state.products.find((item) => item._id === card.dataset.id);
  if (product) fillForm(product);
});

[els.search, els.category, els.sort, els.direction, els.limit, els.missingWarranty].forEach((control) => {
  control.addEventListener("input", () => {
    window.clearTimeout(loadAll.timer);
    loadAll.timer = window.setTimeout(() => loadAll().catch((error) => showToast(error.message)), 180);
  });
});

els.seedBtn.addEventListener("click", async () => {
  try {
    const result = await api("/api/seed", { method: "POST" });
    fillForm(null);
    await loadAll();
    showToast(`Seeded ${result.products} products, ${result.users} users, ${result.orders} orders`);
  } catch (error) {
    showToast(error.message);
  }
});

els.productForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    const id = els.productId.value;
    const saved = await api(id ? `/api/products/${id}` : "/api/products", {
      method: id ? "PUT" : "POST",
      body: JSON.stringify(productPayload())
    });
    if (!id) showNewestProducts();
    await loadAll();
    fillForm(saved);
    showToast(id ? "Product updated" : "Product created");
  } catch (error) {
    showToast(error.message);
  }
});

els.resetForm.addEventListener("click", () => fillForm(null));

els.deleteProduct.addEventListener("click", async () => {
  if (!els.productId.value) return;
  try {
    await api(`/api/products/${els.productId.value}`, { method: "DELETE" });
    fillForm(null);
    await loadAll();
    showToast("Product deleted");
  } catch (error) {
    showToast(error.message);
  }
});

els.sellForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!state.selectedProduct) {
    showToast("Select a product first");
    return;
  }

  try {
    const order = await api("/api/orders", {
      method: "POST",
      body: JSON.stringify({
        productId: state.selectedProduct._id,
        quantity: Number(els.sellQuantity.value)
      })
    });
    await loadAll();
    const refreshedProduct = state.products.find((product) => product._id === state.selectedProduct._id) || order.product;
    fillForm(refreshedProduct);
    showToast(`Sold ${order.items[0].quantity} unit(s). Order saved.`);
  } catch (error) {
    showToast(error.message);
  }
});

els.reviewForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!state.selectedProduct) {
    showToast("Select a product first");
    return;
  }

  try {
    const updated = await api(`/api/products/${state.selectedProduct._id}/reviews`, {
      method: "POST",
      body: JSON.stringify({
        userName: els.reviewUser.value,
        rating: Number(els.rating.value),
        comment: els.comment.value
      })
    });
    els.comment.value = "";
    await loadAll();
    fillForm(updated);
    showToast("Review added with $push");
  } catch (error) {
    showToast(error.message);
  }
});

checkHealth();
loadAll().catch((error) => showToast(error.message));

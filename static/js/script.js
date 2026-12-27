const productsBody = document.querySelector("#products-body");
const salesBody = document.querySelector("#sales-history-body");
const productDialog = document.querySelector("#product-dialog");
const productForm = document.querySelector("#product-form");
const appMessage = document.querySelector("#app-message");

let products = [];
let sales = [];
let editingProduct = null;
let messageTimer;

const statusLabels = {
  normal: "Normal",
  attention: "Attention",
  critical: "Critique",
  rupture: "Rupture",
};

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

async function apiRequest(url, options = {}) {
  let response;
  try {
    response = await fetch(url, {
      ...options,
      headers: {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...options.headers,
      },
    });
  } catch (_error) {
    throw new Error("Impossible de joindre le serveur. Vérifiez que Flask est lancé.");
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch (_error) {
    // A server or proxy can return an HTML error page instead of JSON.
  }

  if (!response.ok) {
    throw new Error(payload?.error || `Erreur serveur (${response.status}). Réessayez.`);
  }
  if (payload === null) {
    throw new Error("Le serveur a renvoyé une réponse illisible.");
  }
  return payload;
}

function showMessage(message, isError = false) {
  window.clearTimeout(messageTimer);
  appMessage.textContent = message;
  appMessage.classList.toggle("app-message--error", isError);
  appMessage.hidden = false;
  messageTimer = window.setTimeout(() => {
    appMessage.hidden = true;
  }, 5000);
}

function setFormMessage(element, message = "") {
  element.textContent = message;
  element.hidden = !message;
}

function formatAutonomy(value) {
  if (value === null || value === undefined) return "—";
  if (Number(value) === 0) return "0 jour";
  const rounded = Math.ceil(Number(value));
  return `${rounded} ${rounded > 1 ? "jours" : "jour"}`;
}

function formatPrice(value) {
  const price = Number(value);
  if (!Number.isFinite(price)) return "—";
  return `${price.toLocaleString("fr-FR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} DH`;
}

function renderCurrentDate() {
  const dateElement = document.querySelector("#current-date");
  const now = new Date();
  const formattedDate = now.toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  dateElement.dateTime = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, "0"), String(now.getDate()).padStart(2, "0")].join("-");
  dateElement.textContent = formattedDate.charAt(0).toLocaleUpperCase("fr-FR") + formattedDate.slice(1);
}

function renderProducts() {
  const search = document.querySelector("#product-search").value.trim().toLocaleLowerCase("fr");
  const statusFilter = document.querySelector("#status-filter").value;
  const visibleProducts = products.filter((product) => {
    const matchesSearch = `${product.name} ${product.category}`.toLocaleLowerCase("fr").includes(search);
    return matchesSearch && (statusFilter === "all" || product.status === statusFilter);
  });

  if (visibleProducts.length === 0) {
    productsBody.innerHTML = '<tr><td class="empty-row" colspan="8">Aucun produit ne correspond à ces critères.</td></tr>';
  } else {
    productsBody.innerHTML = visibleProducts.map((product) => {
      const name = escapeHtml(product.name);
      const category = escapeHtml(product.category);
      const status = product.status || "normal";
      return `
        <tr>
          <th scope="row" data-label="Produit">
            <span class="product-name">
              <span class="product-name__icon" aria-hidden="true">▦</span>
              <span><strong>${name}</strong><small>${category}</small></span>
            </span>
          </th>
          <td data-label="Prix unitaire (DH)">${formatPrice(product.unit_price)}</td>
          <td data-label="Stock">${Number(product.current_stock)}</td>
          <td data-label="Seuil">${Number(product.alert_threshold)}</td>
          <td data-label="Ventes / jour">${Number(product.sales_per_day || 0).toLocaleString("fr-FR", { maximumFractionDigits: 2 })}</td>
          <td data-label="Autonomie"><strong>${formatAutonomy(product.autonomy_days)}</strong></td>
          <td data-label="État"><span class="badge badge--${status}">${statusLabels[status] || "Normal"}</span></td>
          <td data-label="Actions">
            <div class="row-actions">
              <button type="button" data-action="edit" data-product-id="${product.id}" aria-label="Modifier ${name}" title="Modifier">✎</button>
              <button type="button" data-action="sale" data-product-id="${product.id}" aria-label="Vendre ${name}" title="Enregistrer une vente">−</button>
              <button type="button" data-action="restock" data-product-id="${product.id}" aria-label="Réapprovisionner ${name}" title="Réapprovisionner">+</button>
              <button type="button" data-action="delete" data-product-id="${product.id}" aria-label="Supprimer ${name}" title="Supprimer">×</button>
            </div>
          </td>
        </tr>`;
    }).join("");
  }

  document.querySelector("#product-count").textContent = `${products.length} ${products.length > 1 ? "produits" : "produit"}`;
  document.querySelector("#product-summary").textContent = `${visibleProducts.length} produit${visibleProducts.length > 1 ? "s" : ""} affiché${visibleProducts.length > 1 ? "s" : ""} sur ${products.length}`;
  renderProductSelectors();
}

function renderProductSelectors() {
  ["#sale-product", "#restock-product"].forEach((selector) => {
    const select = document.querySelector(selector);
    const previousValue = select.value;
    select.innerHTML = '<option value="">Choisir un produit</option>' + products.map((product) =>
      `<option value="${product.id}">${escapeHtml(product.name)} — ${Number(product.current_stock)} en stock</option>`
    ).join("");
    if (products.some((product) => String(product.id) === previousValue)) select.value = previousValue;
    select.disabled = products.length === 0;
  });
  document.querySelector('#sale-form button[type="submit"]').disabled = products.length === 0;
  document.querySelector('#restock-form button[type="submit"]').disabled = products.length === 0;
}

function renderDashboard() {
  const criticalCount = products.filter((product) => product.status === "critical").length;
  const outCount = products.filter((product) => product.status === "rupture").length;
  const attentionCount = products.filter((product) => product.status === "attention").length;
  document.querySelector("#kpi-total").value = products.length;
  document.querySelector("#kpi-total").textContent = products.length;
  document.querySelector("#kpi-critical").value = criticalCount;
  document.querySelector("#kpi-critical").textContent = criticalCount;
  document.querySelector("#kpi-out").value = outCount;
  document.querySelector("#kpi-out").textContent = outCount;
  document.querySelector("#kpi-attention").value = attentionCount;
  document.querySelector("#kpi-attention").textContent = attentionCount;

  const hasValidStockValues = products.every((product) =>
    Number.isFinite(Number(product.unit_price)) && Number.isFinite(Number(product.current_stock))
  );
  const stockValue = products.reduce((total, product) =>
    total + Number(product.unit_price) * Number(product.current_stock), 0
  );
  const stockValueElement = document.querySelector("#kpi-stock-value");
  stockValueElement.value = hasValidStockValues ? stockValue.toFixed(2) : "";
  stockValueElement.textContent = hasValidStockValues ? formatPrice(stockValue) : "—";

  const priorityProducts = products
    .filter((product) => product.status === "rupture" || product.status === "critical")
    .sort((first, second) => (first.status === "rupture" ? -1 : 0) - (second.status === "rupture" ? -1 : 0))
    .slice(0, 4);
  const alertList = document.querySelector("#alert-list");
  alertList.innerHTML = priorityProducts.length
    ? priorityProducts.map((product) => {
      const status = product.status;
      return `<li class="alert-item">
        <span class="alert-item__icon" aria-hidden="true">!</span>
        <div class="alert-item__copy"><h3>${escapeHtml(product.name)}</h3>
          <p>${Number(product.current_stock)} en stock · ${formatAutonomy(product.autonomy_days)}</p>
        </div><span class="badge badge--${status}">${statusLabels[status]}</span>
      </li>`;
    }).join("")
    : '<li class="alert-empty">Aucune alerte prioritaire.</li>';
}

function renderSales() {
  if (sales.length === 0) {
    salesBody.innerHTML = '<tr><td class="empty-row" colspan="3">Aucune vente enregistrée.</td></tr>';
    return;
  }
  salesBody.innerHTML = sales.map((sale) => {
    const date = new Date(`${String(sale.sale_date).replace(" ", "T")}Z`);
    const formattedDate = Number.isNaN(date.getTime())
      ? escapeHtml(sale.sale_date)
      : date.toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" });
    return `<tr><td>${formattedDate}</td><td>${escapeHtml(sale.product_name)}</td><td>${Number(sale.quantity)}</td></tr>`;
  }).join("");
}

async function loadDashboard() {
  renderCurrentDate();
  try {
    const [productData, salesData] = await Promise.all([
      apiRequest("/api/products"),
      apiRequest("/api/sales"),
    ]);
    if (!Array.isArray(productData) || !Array.isArray(salesData)) {
      throw new Error("Le serveur a renvoyé des données inattendues.");
    }
    products = productData;
    sales = salesData;
    renderDashboard();
    renderProducts();
    renderSales();
  } catch (error) {
    showMessage(error.message || "Le tableau de bord n’a pas pu être chargé.", true);
    document.querySelector("#product-summary").textContent = "Chargement impossible.";
    productsBody.innerHTML = '<tr><td class="empty-row" colspan="8">Impossible de charger les produits. Rechargez la page après avoir vérifié le serveur.</td></tr>';
    salesBody.innerHTML = '<tr><td class="empty-row" colspan="3">Impossible de charger l’historique.</td></tr>';
  }
}

function openProductDialog(product = null) {
  editingProduct = product;
  productForm.reset();
  setFormMessage(document.querySelector("#product-form-error"));
  document.querySelector("#product-dialog-title").textContent = product ? "Modifier le produit" : "Ajouter un produit";
  document.querySelector("#product-name").value = product?.name || "";
  document.querySelector("#product-category").value = product?.category || "";
  document.querySelector("#product-price").value = product?.unit_price ?? "";
  document.querySelector("#product-initial-stock").value = product?.initial_stock ?? "";
  document.querySelector("#product-initial-stock").disabled = Boolean(product);
  document.querySelector("#product-stock-hint").hidden = !product;
  document.querySelector("#product-threshold").value = product?.alert_threshold ?? "";
  productDialog.showModal();
  document.querySelector("#product-name").focus();
}

function focusManagementForm(form, productId) {
  const select = form.querySelector("select");
  if (products.some((product) => String(product.id) === String(productId))) select.value = String(productId);
  form.scrollIntoView({ behavior: "smooth", block: "center" });
  select.focus({ preventScroll: true });
  form.querySelector("input[type=number]").focus({ preventScroll: true });
}

document.querySelector("#add-product-button").addEventListener("click", () => openProductDialog());
document.querySelectorAll("[data-close-dialog]").forEach((button) => button.addEventListener("click", () => productDialog.close()));
productDialog.addEventListener("click", (event) => {
  if (event.target === productDialog) productDialog.close();
});

productForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const formData = new FormData(productForm);
  const payload = {
    name: String(formData.get("name")).trim(),
    category: String(formData.get("category")).trim(),
    unit_price: Number(formData.get("unit_price")),
    initial_stock: editingProduct ? Number(editingProduct.initial_stock) : Number(formData.get("initial_stock")),
    alert_threshold: Number(formData.get("alert_threshold")),
  };
  if (!productForm.reportValidity() || !payload.name || !payload.category || payload.unit_price <= 0 ||
      !Number.isInteger(payload.initial_stock) || payload.initial_stock < 0 ||
      !Number.isInteger(payload.alert_threshold) || payload.alert_threshold < 0) {
    setFormMessage(document.querySelector("#product-form-error"), "Vérifiez les champs : prix positif, stocks entiers et champs obligatoires.");
    return;
  }

  const submitButton = productForm.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  try {
    if (editingProduct) {
      await apiRequest(`/api/products/${editingProduct.id}`, { method: "PUT", body: JSON.stringify(payload) });
      showMessage("Produit modifié.");
    } else {
      await apiRequest("/api/products", { method: "POST", body: JSON.stringify(payload) });
      showMessage("Produit ajouté.");
    }
    productDialog.close();
    await loadDashboard();
  } catch (error) {
    setFormMessage(document.querySelector("#product-form-error"), error.message || "Le produit n’a pas pu être enregistré.");
  } finally {
    submitButton.disabled = false;
  }
});

productsBody.addEventListener("click", async (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const product = products.find((item) => String(item.id) === button.dataset.productId);
  if (!product) return;

  if (button.dataset.action === "edit") {
    openProductDialog(product);
  } else if (button.dataset.action === "sale") {
    focusManagementForm(document.querySelector("#sale-form"), product.id);
  } else if (button.dataset.action === "restock") {
    focusManagementForm(document.querySelector("#restock-form"), product.id);
  } else if (button.dataset.action === "delete") {
    if (!window.confirm(`Supprimer « ${product.name} » ? Cette action ne peut pas être annulée.`)) return;
    try {
      await apiRequest(`/api/products/${product.id}`, { method: "DELETE" });
      showMessage("Produit supprimé.");
      await loadDashboard();
    } catch (error) {
      showMessage(error.message || "Le produit n’a pas pu être supprimé.", true);
    }
  }
});

document.querySelector("#sale-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const message = document.querySelector("#sale-error");
  setFormMessage(message);
  if (!form.reportValidity()) return;
  const productId = Number(form.elements.product_id.value);
  const quantity = Number(form.elements.quantity.value);
  if (!Number.isInteger(productId) || productId < 1 || !Number.isInteger(quantity) || quantity < 1) {
    setFormMessage(message, "Choisissez un produit et saisissez une quantité entière positive.");
    return;
  }
  try {
    await apiRequest("/api/sales", { method: "POST", body: JSON.stringify({ product_id: productId, quantity }) });
    form.reset();
    showMessage("Vente enregistrée et stock mis à jour.");
    await loadDashboard();
  } catch (error) {
    setFormMessage(message, error.message || "La vente n’a pas pu être enregistrée.");
  }
});

document.querySelector("#restock-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const message = document.querySelector("#restock-error");
  setFormMessage(message);
  if (!form.reportValidity()) return;
  const productId = Number(form.elements.product_id.value);
  const quantity = Number(form.elements.quantity.value);
  if (!Number.isInteger(productId) || productId < 1 || !Number.isInteger(quantity) || quantity < 1) {
    setFormMessage(message, "Choisissez un produit et saisissez une quantité entière positive.");
    return;
  }
  try {
    await apiRequest(`/api/products/${productId}/restock`, { method: "POST", body: JSON.stringify({ quantity }) });
    form.reset();
    showMessage("Réapprovisionnement enregistré.");
    await loadDashboard();
  } catch (error) {
    setFormMessage(message, error.message || "Le réapprovisionnement a échoué.");
  }
});

document.querySelector("#product-search").addEventListener("input", renderProducts);
document.querySelector("#status-filter").addEventListener("change", renderProducts);

loadDashboard();

// Import Firebase modules
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import {
  getFirestore,
  collection,
  onSnapshot,
  addDoc,
  deleteDoc,
  doc,
  serverTimestamp,
  query,
  orderBy,
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

// Firebase Config
const firebaseConfig = {
  apiKey: "AIzaSyBvnDrHgiKmxdk6Cja6q0Wj9KqDKbUbUOc",
  authDomain: "biggys-premium-fashion.firebaseapp.com",
  projectId: "biggys-premium-fashion",
  storageBucket: "biggys-premium-fashion.firebasestorage.app",
  messagingSenderId: "1046832305312",
  appId: "1:1046832305312:web:9c7e6e7242eac0f32ba5c5",
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

// State
let cart = JSON.parse(localStorage.getItem("biggys_cart")) || [];
let products = [];
let isAdminLoggedIn = false;
let isAdminMode = false;
const ADMIN_PASSWORD = "biggy2025";

// DOM Elements cache
let elements = {};

// ==========================================
// INITIALIZATION
// ==========================================

document.addEventListener("DOMContentLoaded", function () {
  console.log("🛍️ Biggy's Fashion Store - Starting...");

  cacheElements();
  initTheme();
  initCart();
  initMobileMenu();
  initCartSidebar();
  initAdminPanel();
  loadProducts();

  console.log("✅ All systems ready!");
});

function cacheElements() {
  elements = {
    themeToggle: document.getElementById("themeToggle"),
    mobileMenu: document.getElementById("mobileMenu"),
    navLinks: document.getElementById("navLinks"),
    cartBtn: document.getElementById("cartBtn"),
    cartSidebar: document.getElementById("cartSidebar"),
    cartOverlay: document.getElementById("cartOverlay"),
    closeCart: document.getElementById("closeCart"),
    cartItems: document.getElementById("cartItems"),
    cartTotal: document.getElementById("cartTotal"),
    cartCount: document.getElementById("cartCount"),
    checkoutBtn: document.getElementById("checkoutBtn"),
    productsGrid: document.getElementById("productsGrid"),
    quickViewModal: document.getElementById("quickViewModal"),
    modalImage: document.getElementById("modalImage"),
    modalTitle: document.getElementById("modalTitle"),
    modalPrice: document.getElementById("modalPrice"),
    modalDescription: document.getElementById("modalDescription"),
    modalAddToCart: document.getElementById("modalAddToCart"),
    modalWhatsApp: document.getElementById("modalWhatsApp"),
    modalClose: document.querySelector(".modal-close"),
    toastContainer: document.getElementById("toastContainer"),
  };

  console.log(
    "Elements cached:",
    Object.keys(elements).filter((k) => elements[k]).length,
    "found",
  );
}

// ==========================================
// THEME TOGGLE - WORKING VERSION
// ==========================================

function initTheme() {
  const themeToggle = elements.themeToggle;
  if (!themeToggle) {
    console.error("Theme toggle not found");
    return;
  }

  // Get saved theme
  const savedTheme = localStorage.getItem("biggys_theme") || "light";

  // Apply theme to HTML element (CRITICAL for CSS to work)
  document.documentElement.setAttribute("data-theme", savedTheme);

  // Update icon
  updateThemeIcon(savedTheme);

  // Add click event
  themeToggle.addEventListener("click", function (e) {
    e.preventDefault();
    e.stopPropagation();

    const currentTheme =
      document.documentElement.getAttribute("data-theme") || "light";
    const newTheme = currentTheme === "light" ? "dark" : "light";

    // Apply to HTML element
    document.documentElement.setAttribute("data-theme", newTheme);
    localStorage.setItem("biggys_theme", newTheme);

    updateThemeIcon(newTheme);
    showToast(
      newTheme === "dark" ? "🌙 Dark mode" : "☀️ Light mode",
      "success",
    );

    console.log("Theme changed to:", newTheme);
  });

  console.log("Theme initialized:", savedTheme);
}

function updateThemeIcon(theme) {
  const themeToggle = elements.themeToggle;
  if (!themeToggle) return;

  let icon = themeToggle.querySelector("i");

  // Create icon if missing
  if (!icon) {
    icon = document.createElement("i");
    themeToggle.appendChild(icon);
  }

  // Set correct icon class
  icon.className = theme === "light" ? "fas fa-moon" : "fas fa-sun";

  console.log("Icon updated to:", theme === "light" ? "moon" : "sun");
}

// ==========================================
// MOBILE MENU - WORKING VERSION
// ==========================================

function initMobileMenu() {
  const menuToggle = elements.mobileMenu;
  const navLinks = elements.navLinks;

  if (!menuToggle || !navLinks) {
    console.error("Mobile menu elements not found:", { menuToggle, navLinks });
    return;
  }

  // Toggle menu on click
  menuToggle.addEventListener("click", function (e) {
    e.preventDefault();
    e.stopPropagation();

    const isActive = this.classList.contains("active");

    if (isActive) {
      this.classList.remove("active");
      navLinks.classList.remove("active");
      console.log("Menu closed");
    } else {
      this.classList.add("active");
      navLinks.classList.add("active");
      console.log("Menu opened");
    }
  });

  // Close menu when clicking links
  navLinks.querySelectorAll("a").forEach(function (link) {
    link.addEventListener("click", function () {
      menuToggle.classList.remove("active");
      navLinks.classList.remove("active");
    });
  });

  // Close when clicking outside
  document.addEventListener("click", function (e) {
    if (!menuToggle.contains(e.target) && !navLinks.contains(e.target)) {
      menuToggle.classList.remove("active");
      navLinks.classList.remove("active");
    }
  });

  // Close on resize to desktop
  window.addEventListener("resize", function () {
    if (window.innerWidth > 768) {
      menuToggle.classList.remove("active");
      navLinks.classList.remove("active");
    }
  });

  console.log("Mobile menu initialized");
}

// ==========================================
// CART SIDEBAR - WORKING VERSION
// ==========================================

function initCartSidebar() {
  const cartBtn = elements.cartBtn;
  const cartSidebar = elements.cartSidebar;
  const cartOverlay = elements.cartOverlay;
  const closeCart = elements.closeCart;
  const checkoutBtn = elements.checkoutBtn;

  if (!cartBtn || !cartSidebar || !cartOverlay) {
    console.error("Cart elements not found");
    return;
  }

  // Open cart
  cartBtn.addEventListener("click", function (e) {
    e.preventDefault();
    e.stopPropagation();
    openCart();
  });

  // Close cart button
  if (closeCart) {
    closeCart.addEventListener("click", closeCartSidebar);
  }

  // Close on overlay click
  cartOverlay.addEventListener("click", closeCartSidebar);

  // Checkout button
  if (checkoutBtn) {
    checkoutBtn.addEventListener("click", checkoutViaWhatsApp);
  }

  // Close on Escape key
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      closeCartSidebar();
    }
  });

  console.log("Cart sidebar initialized");
}

function openCart() {
  const cartSidebar = elements.cartSidebar;
  const cartOverlay = elements.cartOverlay;

  if (cartSidebar && cartOverlay) {
    cartSidebar.classList.add("active");
    cartOverlay.classList.add("active");
    document.body.style.overflow = "hidden";
    console.log("Cart opened");
  }
}

window.openCart = openCart;

function closeCartSidebar() {
  const cartSidebar = elements.cartSidebar;
  const cartOverlay = elements.cartOverlay;

  if (cartSidebar && cartOverlay) {
    cartSidebar.classList.remove("active");
    cartOverlay.classList.remove("active");
    document.body.style.overflow = "";
    console.log("Cart closed");
  }
}

window.closeCartSidebar = closeCartSidebar;

// ==========================================
// CART FUNCTIONALITY
// ==========================================

function initCart() {
  updateCartUI();
}

window.addToCart = function (productId, name, price, image) {
  const existingItem = cart.find((item) => item.id === productId);

  if (existingItem) {
    existingItem.quantity += 1;
    showToast(name + " quantity updated!", "success");
  } else {
    cart.push({ id: productId, name, price, image, quantity: 1 });
    showToast(name + " added to cart!", "success");
  }

  saveCart();
  updateCartUI();
  openCart();
};

window.removeFromCart = function (productId) {
  const item = cart.find((item) => item.id === productId);
  const itemName = item ? item.name : "Item";

  cart = cart.filter((item) => item.id !== productId);
  saveCart();
  updateCartUI();
  showToast(itemName + " removed", "success");
};

window.updateQuantity = function (productId, change) {
  const item = cart.find((item) => item.id === productId);
  if (!item) return;

  item.quantity += change;
  if (item.quantity <= 0) {
    removeFromCart(productId);
  } else {
    saveCart();
    updateCartUI();
  }
};

function saveCart() {
  localStorage.setItem("biggys_cart", JSON.stringify(cart));
}

function updateCartUI() {
  const cartCount = elements.cartCount;
  const cartItems = elements.cartItems;
  const cartTotal = elements.cartTotal;

  if (!cartCount || !cartItems || !cartTotal) return;

  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  cartCount.textContent = totalItems;
  cartCount.style.display = totalItems > 0 ? "flex" : "none";

  if (cart.length === 0) {
    cartItems.innerHTML = `
      <div class="cart-empty">
        <i class="fas fa-shopping-bag" style="font-size: 3rem; margin-bottom: 1rem; opacity: 0.3"></i>
        <p>Your cart is empty</p>
        <p style="font-size: 0.9rem; margin-top: 0.5rem">Add some luxury items!</p>
      </div>
    `;
  } else {
    cartItems.innerHTML = cart
      .map(
        (item) => `
      <div class="cart-item">
        <img src="${item.image}" alt="${item.name}" class="cart-item-image" onerror="this.src='https://via.placeholder.com/80x80/8b5a2b/ffffff?text=Product'">
        <div class="cart-item-details">
          <div class="cart-item-name">${item.name}</div>
          <div class="cart-item-price">₦${item.price.toLocaleString()}</div>
          <div class="cart-item-controls">
            <button class="qty-btn" onclick="updateQuantity('${item.id}', -1)">-</button>
            <span>${item.quantity}</span>
            <button class="qty-btn" onclick="updateQuantity('${item.id}', 1)">+</button>
          </div>
        </div>
        <button class="remove-item" onclick="removeFromCart('${item.id}')" title="Remove">
          <i class="fas fa-times"></i>
        </button>
      </div>
    `,
      )
      .join("");
  }

  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  cartTotal.textContent = "₦" + total.toLocaleString();
}

// ==========================================
// FIREBASE PRODUCTS
// ==========================================

function loadProducts() {
  const q = query(collection(db, "products"), orderBy("createdAt", "desc"));

  onSnapshot(
    q,
    (snapshot) => {
      products = [];
      snapshot.forEach((doc) => {
        products.push({ id: doc.id, ...doc.data() });
      });
      renderProducts();
      updateAdminStats();
    },
    (error) => {
      console.error("Error loading products:", error);
      showToast("Failed to load products", "error");
    },
  );
}

function renderProducts() {
  const grid = elements.productsGrid;
  if (!grid) return;

  if (products.length === 0) {
    grid.innerHTML = `
      <div class="loading" style="grid-column: 1/-1; text-align: center; padding: 60px;">
        <div class="spinner"></div>
        <p>No products available yet.</p>
      </div>
    `;
    return;
  }

  grid.innerHTML = products
    .map(
      (product) => `
    <article class="product-card" data-product-id="${product.id}">
      <div class="product-image-wrapper">
        <img src="${product.image || "https://via.placeholder.com/400x500/8b5a2b/ffffff?text=No+Image"}" 
             alt="${product.name}" 
             class="product-image"
             onerror="this.src='https://via.placeholder.com/400x500/8b5a2b/ffffff?text=No+Image'">
        <span class="stock-badge ${product.stockStatus || "in-stock"}">${getStockLabel(product.stockStatus)}</span>
        <div class="product-overlay">
          <button class="btn btn-primary btn-small" onclick="quickView('${product.id}')">
            <i class="fas fa-eye"></i> Quick View
          </button>
        </div>
        <button class="delete-btn" onclick="deleteProduct('${product.id}')" title="Delete">
          <i class="fas fa-trash"></i>
        </button>
      </div>
      <div class="product-info">
        <h3 class="product-name">${product.name}</h3>
        <p class="product-price">₦${(product.price || 0).toLocaleString()}</p>
        <p class="product-description">${product.description || ""}</p>
        <div class="product-actions">
          <button class="btn-add-cart" onclick="addToCart('${product.id}', '${escapeString(product.name)}', ${product.price || 0}, '${product.image || ""}')" ${product.stockStatus === "out-of-stock" ? "disabled" : ""}>
            <i class="fas fa-shopping-bag"></i> ${product.stockStatus === "out-of-stock" ? "Out of Stock" : "Add to Cart"}
          </button>
          <button class="btn-whatsapp" onclick="orderViaWhatsApp('${escapeString(product.name)}', '₦${(product.price || 0).toLocaleString()}')">
            <i class="fab fa-whatsapp"></i> Order
          </button>
        </div>
      </div>
    </article>
  `,
    )
    .join("");
}

function getStockLabel(status) {
  const labels = {
    "in-stock": "In Stock",
    "low-stock": "Low Stock",
    "out-of-stock": "Out of Stock",
  };
  return labels[status] || "In Stock";
}

function escapeString(str) {
  return str ? str.replace(/'/g, "\\'") : "";
}

// ==========================================
// QUICK VIEW MODAL
// ==========================================

window.quickView = function (productId) {
  const product = products.find((p) => p.id === productId);
  if (!product) return;

  const modal = elements.quickViewModal;
  if (!modal) return;

  elements.modalImage.src =
    product.image ||
    "https://via.placeholder.com/400x500/8b5a2b/ffffff?text=No+Image";
  elements.modalTitle.textContent = product.name;
  elements.modalPrice.textContent = "₦" + (product.price || 0).toLocaleString();
  elements.modalDescription.textContent =
    product.description || "No description available.";

  elements.modalAddToCart.onclick = () => {
    if (product.stockStatus !== "out-of-stock") {
      addToCart(product.id, product.name, product.price, product.image);
      closeQuickView();
    } else {
      showToast("Out of stock", "error");
    }
  };

  elements.modalWhatsApp.onclick = () => {
    orderViaWhatsApp(product.name, "₦" + (product.price || 0).toLocaleString());
  };

  modal.classList.add("active");
  document.body.style.overflow = "hidden";
};

window.closeQuickView = function () {
  const modal = elements.quickViewModal;
  if (modal) {
    modal.classList.remove("active");
    document.body.style.overflow = "";
  }
};

// ==========================================
// ADMIN PANEL - FIXED VERSION
// ==========================================

function initAdminPanel() {
  if (document.querySelector(".admin-panel")) return;

  const panel = document.createElement("div");
  panel.className = "admin-panel";
  panel.innerHTML = `
    <button class="admin-btn-floating" id="adminToggle" title="Admin Panel">
      <i class="fas fa-cog"></i>
    </button>
    <div class="admin-controls" id="adminControls">
      <div id="adminLoginSection">
        <h4 style="margin: 0 0 15px; color: #8b5a2b;">🔐 Admin Access</h4>
        <input type="password" id="adminPasswordInput" placeholder="Enter password" style="width: 100%; padding: 10px; margin-bottom: 10px; border: 1px solid #ddd; border-radius: 8px;">
        <button class="admin-btn" onclick="adminLogin()">
          <i class="fas fa-sign-in-alt"></i> Login
        </button>
      </div>
      <div id="adminDashboard" style="display: none;">
        <div class="admin-header" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px;">
          <h4 style="margin: 0; color: #8b5a2b;">⚙️ Admin Panel</h4>
          <button class="close-admin" onclick="adminLogout()" style="background: none; border: none; cursor: pointer; font-size: 1.2rem; color: #dc3545;">
            <i class="fas fa-sign-out-alt"></i>
          </button>
        </div>
        <div class="admin-stats" style="display: flex; gap: 15px; margin-bottom: 15px; font-size: 0.9rem;">
          <div>Products: <strong id="adminProductCount">0</strong></div>
          <div>Edit: <strong id="adminModeStatus" style="color: #dc3545;">OFF</strong></div>
        </div>
        <button class="admin-btn" onclick="toggleAdminMode()">
          <i class="fas fa-edit"></i> Edit Mode
        </button>
        <button class="admin-btn success" onclick="toggleAddProductForm()" style="margin-top: 8px;">
          <i class="fas fa-plus"></i> Add Product
        </button>
        <button class="admin-btn secondary" onclick="refreshProducts()" style="margin-top: 8px;">
          <i class="fas fa-sync"></i> Refresh
        </button>
        <div class="add-product-form" id="addProductForm" style="display: none; margin-top: 15px; padding-top: 15px; border-top: 1px solid #eee;">
          <h4 style="margin: 0 0 10px; color: #8b5a2b; font-size: 1rem;">Add Product</h4>
          <input type="text" id="newProductName" placeholder="Product Name" style="width: 100%; padding: 8px; margin-bottom: 8px; border: 1px solid #ddd; border-radius: 6px;">
          <input type="number" id="newProductPrice" placeholder="Price (₦)" style="width: 100%; padding: 8px; margin-bottom: 8px; border: 1px solid #ddd; border-radius: 6px;">
          <textarea id="newProductDesc" rows="2" placeholder="Description" style="width: 100%; padding: 8px; margin-bottom: 8px; border: 1px solid #ddd; border-radius: 6px; resize: vertical;"></textarea>
          <input type="text" id="newProductImage" placeholder="Image URL" style="width: 100%; padding: 8px; margin-bottom: 8px; border: 1px solid #ddd; border-radius: 6px;">
          <select id="newProductStock" style="width: 100%; padding: 8px; margin-bottom: 10px; border: 1px solid #ddd; border-radius: 6px;">
            <option value="in-stock">In Stock</option>
            <option value="low-stock">Low Stock</option>
            <option value="out-of-stock">Out of Stock</option>
          </select>
          <button class="admin-btn success" onclick="addNewProduct()" style="width: 100%;">
            <i class="fas fa-save"></i> Save Product
          </button>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(panel);

  // Event listeners
  document.getElementById("adminToggle").addEventListener("click", function () {
    document.getElementById("adminControls").classList.toggle("active");
  });

  // Keyboard shortcut: Ctrl+Shift+A
  document.addEventListener("keydown", function (e) {
    if (e.ctrlKey && e.shiftKey && e.key === "A") {
      e.preventDefault();
      const controls = document.getElementById("adminControls");
      if (controls) controls.classList.toggle("active");
    }
  });

  console.log("Admin panel initialized");
}

window.adminLogin = function () {
  const input = document.getElementById("adminPasswordInput").value;
  if (input === ADMIN_PASSWORD) {
    isAdminLoggedIn = true;
    document.getElementById("adminLoginSection").style.display = "none";
    document.getElementById("adminDashboard").style.display = "block";
    updateAdminStats();
    showToast("✅ Admin access granted!", "success");
  } else {
    showToast("❌ Wrong password!", "error");
  }
};

window.adminLogout = function () {
  isAdminLoggedIn = false;
  if (isAdminMode) toggleAdminMode();
  document.getElementById("adminLoginSection").style.display = "block";
  document.getElementById("adminDashboard").style.display = "none";
  document.getElementById("adminPasswordInput").value = "";
  document.getElementById("adminControls").classList.remove("active");
};

window.toggleAdminMode = function () {
  if (!isAdminLoggedIn) {
    showToast("Login first!", "error");
    return;
  }
  isAdminMode = !isAdminMode;
  document.body.classList.toggle("admin-mode", isAdminMode);
  const statusEl = document.getElementById("adminModeStatus");
  statusEl.textContent = isAdminMode ? "ON" : "OFF";
  statusEl.style.color = isAdminMode ? "#28a745" : "#dc3545";
  showToast(isAdminMode ? "Edit mode ON" : "Edit mode OFF", "success");
};

window.deleteProduct = async function (productId) {
  if (!isAdminLoggedIn) {
    showToast("Login to delete", "error");
    return;
  }
  if (!confirm("Delete this product?")) return;
  try {
    await deleteDoc(doc(db, "products", productId));
    showToast("🗑️ Deleted!", "success");
  } catch (error) {
    console.error(error);
    showToast("❌ Failed to delete", "error");
  }
};

window.toggleAddProductForm = function () {
  if (!isAdminLoggedIn) {
    showToast("Login first!", "error");
    return;
  }
  const form = document.getElementById("addProductForm");
  if (form) {
    form.style.display = form.style.display === "none" ? "block" : "none";
  }
};

window.addNewProduct = async function () {
  const name = document.getElementById("newProductName").value.trim();
  const price = parseInt(document.getElementById("newProductPrice").value);
  const description = document.getElementById("newProductDesc").value.trim();
  const image = document.getElementById("newProductImage").value.trim();
  const stock = document.getElementById("newProductStock").value;

  if (!name || !price) {
    showToast("❌ Fill name and price!", "error");
    return;
  }

  try {
    await addDoc(collection(db, "products"), {
      name,
      price,
      description: description || "Premium product",
      image:
        image ||
        "https://via.placeholder.com/400x500/8b5a2b/ffffff?text=" +
          encodeURIComponent(name),
      stockStatus: stock,
      createdAt: serverTimestamp(),
    });

    document.getElementById("newProductName").value = "";
    document.getElementById("newProductPrice").value = "";
    document.getElementById("newProductDesc").value = "";
    document.getElementById("newProductImage").value = "";
    document.getElementById("newProductStock").value = "in-stock";
    document.getElementById("addProductForm").style.display = "none";

    showToast(`✅ "${name}" added!`, "success");
  } catch (error) {
    console.error(error);
    showToast("❌ Failed to add", "error");
  }
};

window.refreshProducts = function () {
  loadProducts();
  showToast("🔄 Refreshed!", "success");
};

function updateAdminStats() {
  const countEl = document.getElementById("adminProductCount");
  if (countEl) countEl.textContent = products.length;
}

// ==========================================
// WHATSAPP INTEGRATION
// ==========================================

window.orderViaWhatsApp = function (productName, productPrice) {
  const message = `Hello Biggy's! I'm interested in ordering:

*Product:* ${productName}
*Price:* ${productPrice}
*Quantity:* 1

Please confirm availability. Thank you!`;

  window.open(
    "https://wa.me/2349164394477?text=" + encodeURIComponent(message),
    "_blank",
  );
};

function checkoutViaWhatsApp() {
  if (cart.length === 0) {
    showToast("Cart is empty!", "error");
    return;
  }

  let message = "Hello Biggy's! I'd like to order the following items:";
  let total = 0;

  cart.forEach((item, index) => {
    const itemTotal = item.price * item.quantity;
    total += itemTotal;
    message += `${index + 1}. *${item.name}*
`;
    message += `   ₦${item.price.toLocaleString()} x ${item.quantity} = ₦${itemTotal.toLocaleString()}

`;
  });

  message += `*Total: ₦${total.toLocaleString()}*

`;
  message += "Please confirm. Thank you!";

  window.open(
    "https://wa.me/2349164394477?text=" + encodeURIComponent(message),
    "_blank",
  );
}

// ==========================================
// TOAST NOTIFICATIONS
// ==========================================

function showToast(message, type = "info") {
  let container = elements.toastContainer;

  if (!container) {
    container = document.createElement("div");
    container.className = "toast-container";
    container.id = "toastContainer";
    document.body.appendChild(container);
    elements.toastContainer = container;
  }

  const toast = document.createElement("div");
  toast.className = "toast " + type;

  const icons = {
    success: "fa-check-circle",
    error: "fa-exclamation-circle",
    info: "fa-info-circle",
  };
  toast.innerHTML = `<i class="fas ${icons[type]}"></i><span>${message}</span>`;

  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateX(100%)";
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

// ==========================================
// SCROLL ANIMATIONS
// ==========================================

(function initScrollAnimations() {
  const revealElements = document.querySelectorAll(".reveal");

  function revealOnScroll() {
    revealElements.forEach((element) => {
      const elementTop = element.getBoundingClientRect().top;
      const windowHeight = window.innerHeight;
      if (elementTop < windowHeight - 100) {
        element.classList.add("active");
      }
    });
  }

  window.addEventListener("scroll", revealOnScroll);
  revealOnScroll();
})();

// ==========================================
// SMOOTH SCROLL FOR ANCHOR LINKS
// ==========================================

document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
  anchor.addEventListener("click", function (e) {
    e.preventDefault();
    const target = document.querySelector(this.getAttribute("href"));
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  });
});

console.log("🛍️ Biggy's Fashion Store - Fully Loaded");

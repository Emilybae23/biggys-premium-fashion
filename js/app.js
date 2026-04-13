// Import Firebase modules (using CDN imports)
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import {
  getFirestore,
  collection,
  onSnapshot,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  serverTimestamp,
  query,
  orderBy,
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import {
  getAuth,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

// YOUR FIREBASE CONFIG
const firebaseConfig = {
  apiKey: "AIzaSyBvnDrHgiKmxdk6Cja6q0Wj9KqDKbUbUOc",
  authDomain: "biggys-premium-fashion.firebaseapp.com",
  projectId: "biggys-premium-fashion",
  storageBucket: "biggys-premium-fashion.firebasestorage.app",
  messagingSenderId: "1046832305312",
  appId: "1:1046832305312:web:9c7e6e7242eac0f32ba5c5",
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

// ==========================================
// STATE MANAGEMENT
// ==========================================

let cart = JSON.parse(localStorage.getItem("biggys_cart")) || [];
let products = [];
let unsubscribe = null;
let currentQuickViewProduct = null;

// Admin State
let isAdminMode = false;
let isAdminLoggedIn = false;
const ADMIN_PASSWORD = "biggy2025";

// ==========================================
// DOM ELEMENTS
// ==========================================

let toastContainer, themeToggle, cartBtn, cartSidebar, cartOverlay, closeCart;
let cartItems, cartTotal, cartCount, checkoutBtn, mobileMenu, navLinks;
let quickViewModal, modalImage, modalTitle, modalPrice, modalDescription;
let modalAddToCart, modalWhatsApp, modalClose;

// ==========================================
// INITIALIZATION
// ==========================================

document.addEventListener("DOMContentLoaded", function () {
  console.log("DOM loaded - Initializing app...");

  assignDOMElements();
  initTheme();
  initCart();
  setupEventListeners();
  setupMobileMenu();
  setupScrollAnimations();
  loadProductsFromFirestore();
  setupQuickViewListeners();
  setupAdminPanel();
});

function assignDOMElements() {
  toastContainer = document.getElementById("toastContainer");
  themeToggle = document.getElementById("themeToggle");
  cartBtn = document.getElementById("cartBtn");
  cartSidebar = document.getElementById("cartSidebar");
  cartOverlay = document.getElementById("cartOverlay");
  closeCart = document.getElementById("closeCart");
  cartItems = document.getElementById("cartItems");
  cartTotal = document.getElementById("cartTotal");
  cartCount = document.getElementById("cartCount");
  checkoutBtn = document.getElementById("checkoutBtn");
  mobileMenu = document.getElementById("mobileMenu");
  navLinks = document.getElementById("navLinks");

  // Quick View Modal Elements
  quickViewModal = document.getElementById("quickViewModal");
  modalImage = document.getElementById("modalImage");
  modalTitle = document.getElementById("modalTitle");
  modalPrice = document.getElementById("modalPrice");
  modalDescription = document.getElementById("modalDescription");
  modalAddToCart = document.getElementById("modalAddToCart");
  modalWhatsApp = document.getElementById("modalWhatsApp");
  modalClose = document.querySelector(".modal-close");

  console.log("DOM elements assigned");
}

// ==========================================
// THEME MANAGEMENT
// ==========================================

function initTheme() {
  const savedTheme = localStorage.getItem("biggys_theme") || "light";
  document.documentElement.setAttribute("data-theme", savedTheme);
  updateThemeIcon(savedTheme);
}

function toggleTheme() {
  const currentTheme = document.documentElement.getAttribute("data-theme");
  const newTheme = currentTheme === "light" ? "dark" : "light";
  document.documentElement.setAttribute("data-theme", newTheme);
  localStorage.setItem("biggys_theme", newTheme);
  updateThemeIcon(newTheme);
  showToast(
    newTheme === "dark" ? "Dark mode enabled" : "Light mode enabled",
    "success",
  );
}

function updateThemeIcon(theme) {
  if (!themeToggle) return;
  const icon = themeToggle.querySelector("i");
  if (icon) {
    icon.className = theme === "light" ? "fas fa-moon" : "fas fa-sun";
  }
}

// ==========================================
// FIREBASE - PRODUCTS
// ==========================================

function loadProductsFromFirestore() {
  console.log("Loading products from Firestore...");

  const q = query(collection(db, "products"), orderBy("createdAt", "desc"));

  unsubscribe = onSnapshot(
    q,
    (snapshot) => {
      products = [];
      snapshot.forEach((doc) => {
        products.push({ id: doc.id, ...doc.data() });
      });
      console.log("Products loaded:", products.length);
      renderProductsOnPage();
    },
    (error) => {
      console.error("Error loading products:", error);
      extractProductsFromDOM();
    },
  );
}

function renderProductsOnPage() {
  const grid = document.getElementById("productsGrid");
  if (!grid || products.length === 0) {
    if (grid) {
      grid.innerHTML = `
        <div class="loading" style="grid-column: 1/-1; text-align: center; padding: 60px;">
          <div class="spinner" style="width: 40px; height: 40px; border: 3px solid #e0e0e0; border-top-color: #8b5a2b; border-radius: 50%; animation: spin 1s linear infinite; margin: 0 auto 20px;"></div>
          <p>No products available yet.</p>
        </div>
      `;
    }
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
        <span class="stock-badge in-stock">In Stock</span>
        <div class="product-overlay">
          <button class="btn btn-primary btn-small" onclick="window.quickView('${product.id}')">
            <i class="fas fa-eye"></i> Quick View
          </button>
        </div>
      </div>
      <div class="product-info">
        <h3 class="product-name">${product.name}</h3>
        <p class="product-price">₦${(product.price || 0).toLocaleString()}</p>
        <p class="product-description">${product.description || ""}</p>
        <div class="product-actions">
          <button class="btn-add-cart" onclick="window.addToCart('${product.id}', '${product.name.replace(/'/g, "\\'")}', ${product.price || 0}, '${product.image || ""}')">
            <i class="fas fa-shopping-bag"></i> Add to Cart
          </button>
          <button class="btn-whatsapp" onclick="window.orderViaWhatsApp('${product.name.replace(/'/g, "\\'")}', '₦${(product.price || 0).toLocaleString()}')">
            <i class="fab fa-whatsapp"></i> Order
          </button>
        </div>
      </div>
    </article>
  `,
    )
    .join("");
}

function extractProductsFromDOM() {
  const productCards = document.querySelectorAll(".product-card");
  products = Array.from(productCards).map((card) => {
    const id = card.dataset.productId;
    const nameEl = card.querySelector(".product-name");
    const priceEl = card.querySelector(".product-price");
    const imageEl = card.querySelector(".product-image");
    const descEl = card.querySelector(".product-description");

    const priceText = priceEl ? priceEl.textContent : "₦0";
    const price = parseInt(priceText.replace(/[^0-9]/g, "")) || 0;

    return {
      id: id,
      name: nameEl ? nameEl.textContent : "Unknown",
      price: price,
      image: imageEl ? imageEl.src : "",
      description: descEl ? descEl.textContent : "",
    };
  });
  console.log("Products extracted from DOM:", products.length);
}

// ==========================================
// ADMIN PANEL FUNCTIONS
// ==========================================

function setupAdminPanel() {
  createAdminStyles();
  createAdminButton();
  setupAdminKeyboardShortcut();
}

function createAdminStyles() {
  const styles = document.createElement("style");
  styles.textContent = `
    .admin-panel {
      position: fixed;
      bottom: 100px;
      right: 20px;
      z-index: 9999;
      font-family: 'Poppins', sans-serif;
    }
    .admin-btn-floating {
      width: 60px;
      height: 60px;
      border-radius: 50%;
      background: #8b5a2b;
      color: white;
      border: none;
      cursor: pointer;
      box-shadow: 0 4px 15px rgba(0,0,0,0.3);
      font-size: 1.5rem;
      transition: all 0.3s ease;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .admin-btn-floating:hover {
      transform: scale(1.1);
      background: #6b4423;
    }
    .admin-controls {
      display: none;
      position: absolute;
      bottom: 70px;
      right: 0;
      background: white;
      padding: 20px;
      border-radius: 15px;
      box-shadow: 0 10px 30px rgba(0,0,0,0.2);
      width: 320px;
      max-height: 80vh;
      overflow-y: auto;
    }
    .admin-controls.active {
      display: block;
    }
    .admin-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 15px;
      padding-bottom: 10px;
      border-bottom: 2px solid #8b5a2b;
    }
    .admin-header h3 {
      margin: 0;
      color: #8b5a2b;
      font-family: 'Playfair Display', serif;
    }
    .admin-btn {
      background: #8b5a2b;
      color: white;
      border: none;
      padding: 10px 15px;
      border-radius: 8px;
      cursor: pointer;
      width: 100%;
      margin: 5px 0;
      font-size: 0.9rem;
      transition: all 0.3s;
      font-family: 'Poppins', sans-serif;
    }
    .admin-btn:hover {
      background: #6b4423;
    }
    .admin-btn.danger {
      background: #dc3545;
    }
    .admin-btn.danger:hover {
      background: #c82333;
    }
    .admin-btn.success {
      background: #28a745;
    }
    .admin-btn.success:hover {
      background: #218838;
    }
    .admin-btn.secondary {
      background: #6c757d;
    }
    .admin-btn.secondary:hover {
      background: #5a6268;
    }
    .add-product-form {
      display: none;
      margin-top: 15px;
      padding-top: 15px;
      border-top: 1px solid #ddd;
    }
    .add-product-form.active {
      display: block;
    }
    .add-product-form input,
    .add-product-form textarea,
    .add-product-form select {
      width: 100%;
      padding: 8px;
      margin: 5px 0;
      border: 1px solid #ddd;
      border-radius: 5px;
      font-family: 'Poppins', sans-serif;
      font-size: 0.9rem;
    }
    .add-product-form label {
      font-size: 0.85rem;
      color: #555;
      font-weight: 500;
    }
    .delete-btn {
      display: none;
      position: absolute;
      top: 10px;
      right: 10px;
      background: #dc3545;
      color: white;
      border: none;
      width: 35px;
      height: 35px;
      border-radius: 50%;
      cursor: pointer;
      z-index: 10;
      font-size: 1rem;
      align-items: center;
      justify-content: center;
    }
    .delete-btn:hover {
      background: #c82333;
      transform: scale(1.1);
    }
    .admin-mode .delete-btn {
      display: flex;
    }
    .admin-mode .product-card {
      position: relative;
      border: 2px dashed #8b5a2b;
    }
    .login-form {
      text-align: center;
    }
    .login-form input {
      width: 100%;
      padding: 10px;
      margin: 10px 0;
      border: 1px solid #ddd;
      border-radius: 5px;
      font-family: 'Poppins', sans-serif;
    }
    .admin-stats {
      background: #f8f9fa;
      padding: 10px;
      border-radius: 8px;
      margin: 10px 0;
      font-size: 0.9rem;
    }
    .admin-stats strong {
      color: #8b5a2b;
    }
    .close-admin {
      background: none;
      border: none;
      cursor: pointer;
      font-size: 1.2rem;
      color: #dc3545;
    }
  `;
  document.head.appendChild(styles);
}

function createAdminButton() {
  const panel = document.createElement("div");
  panel.className = "admin-panel";
  panel.innerHTML = `
    
    
      
      <div id="adminDashboard" style="display: none;">
        <div class="admin-header">
          <h3>⚙️ Admin Panel</h3>
          <button class="close-admin" onclick="window.adminLogout()" title="Logout">
            <i class="fas fa-sign-out-alt"></i>
          </button>
        </div>
        
        <div class="admin-stats">
          <div>Total Products: <strong id="adminProductCount">0</strong></div>
          <div>Edit Mode: <strong id="adminModeStatus" style="color: #dc3545;">OFF</strong></div>
        </div>
        
        <button class="admin-btn" onclick="window.toggleAdminMode()">
          <i class="fas fa-edit"></i> Toggle Edit Mode
        </button>
        
        <button class="admin-btn success" onclick="window.toggleAddProductForm()">
          <i class="fas fa-plus"></i> Add New Product
        </button>
        
        <button class="admin-btn secondary" onclick="window.refreshProducts()">
          <i class="fas fa-sync"></i> Refresh from Firebase
        </button>
        
        <div class="add-product-form" id="addProductForm">
          <h4 style="margin: 10px 0; color: #8b5a2b; font-family: 'Playfair Display', serif;">Add New Product</h4>
          
          <label>Product Name:</label>
          <input type="text" id="newProductName" placeholder="e.g., Luxury Leather Bag">
          
          <label>Price (₦):</label>
          <input type="number" id="newProductPrice" placeholder="25000">
          
          <label>Description:</label>
          <textarea id="newProductDesc" rows="2" placeholder="Short description..."></textarea>
          
          <label>Image URL:</label>
          <input type="text" id="newProductImage" placeholder="https://... or item 25.jpg">
          
          <label>Stock Status:</label>
          <select id="newProductStock">
            <option value="in-stock">In Stock</option>
            <option value="low-stock">Low Stock</option>
            <option value="out-of-stock">Out of Stock</option>
          </select>
          
          <button class="admin-btn success" onclick="window.addNewProduct()" style="margin-top: 10px;">
            <i class="fas fa-save"></i> Save to Firebase
          </button>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(panel);

  // Toggle panel
  document.getElementById("adminToggle").addEventListener("click", function () {
    document.getElementById("adminControls").classList.toggle("active");
  });
}

function setupAdminKeyboardShortcut() {
  document.addEventListener("keydown", function (e) {
    if (e.ctrlKey && e.shiftKey && e.key === "A") {
      e.preventDefault();
      document.getElementById("adminControls").classList.toggle("active");
    }
  });
}

// Admin Login
window.adminLogin = function () {
  const input = document.getElementById("adminPasswordInput").value;
  if (input === ADMIN_PASSWORD) {
    isAdminLoggedIn = true;
    document.getElementById("adminLoginSection").style.display = "none";
    document.getElementById("adminDashboard").style.display = "block";
    updateAdminStats();
    showToast("✅ Admin access granted!", "success");
  } else {
    showToast("❌ Incorrect password!", "error");
  }
};

// Admin Logout
window.adminLogout = function () {
  isAdminLoggedIn = false;
  if (isAdminMode) window.toggleAdminMode();
  document.getElementById("adminLoginSection").style.display = "block";
  document.getElementById("adminDashboard").style.display = "none";
  document.getElementById("adminPasswordInput").value = "";
  document.getElementById("adminControls").classList.remove("active");
};

// Toggle Edit Mode (Delete buttons)
window.toggleAdminMode = function () {
  if (!isAdminLoggedIn) {
    showToast("Please login first!", "error");
    return;
  }

  isAdminMode = !isAdminMode;
  document.body.classList.toggle("admin-mode", isAdminMode);

  const statusEl = document.getElementById("adminModeStatus");
  statusEl.textContent = isAdminMode ? "ON" : "OFF";
  statusEl.style.color = isAdminMode ? "#28a745" : "#dc3545";

  if (isAdminMode) {
    addDeleteButtonsToProducts();
    showToast("📝 Edit mode enabled. Click ❌ to delete products.", "success");
  } else {
    removeDeleteButtonsFromProducts();
  }
};

function addDeleteButtonsToProducts() {
  document.querySelectorAll(".product-card").forEach((card) => {
    if (!card.querySelector(".delete-btn")) {
      const btn = document.createElement("button");
      btn.className = "delete-btn";
      btn.innerHTML = '<i class="fas fa-trash"></i>';
      btn.title = "Delete this product";
      btn.onclick = function () {
        deleteProduct(card.dataset.productId, card);
      };
      card.appendChild(btn);
    }
  });
}

function removeDeleteButtonsFromProducts() {
  document.querySelectorAll(".delete-btn").forEach((btn) => btn.remove());
}

// Delete Product from Firebase
async function deleteProduct(productId, cardElement) {
  if (!confirm("Are you sure you want to delete this product?")) return;

  try {
    await deleteDoc(doc(db, "products", productId));
    cardElement.style.transform = "scale(0.8)";
    cardElement.style.opacity = "0";
    setTimeout(() => {
      cardElement.remove();
      updateAdminStats();
    }, 300);
    showToast("🗑️ Product deleted from Firebase!", "success");
  } catch (error) {
    console.error("Error deleting product:", error);
    showToast("❌ Failed to delete product", "error");
  }
}

// Toggle Add Product Form
window.toggleAddProductForm = function () {
  if (!isAdminLoggedIn) {
    showToast("Please login first!", "error");
    return;
  }
  document.getElementById("addProductForm").classList.toggle("active");
};

// Add New Product to Firebase
window.addNewProduct = async function () {
  const name = document.getElementById("newProductName").value.trim();
  const price = parseInt(document.getElementById("newProductPrice").value);
  const description = document.getElementById("newProductDesc").value.trim();
  const image = document.getElementById("newProductImage").value.trim();
  const stock = document.getElementById("newProductStock").value;

  if (!name || !price) {
    showToast("❌ Please fill in name and price!", "error");
    return;
  }

  try {
    const newProduct = {
      name: name,
      price: price,
      description: description || "Premium quality product",
      image:
        image ||
        "https://via.placeholder.com/400x500/8b5a2b/ffffff?text=" +
          encodeURIComponent(name),
      stockStatus: stock,
      createdAt: serverTimestamp(),
    };

    await addDoc(collection(db, "products"), newProduct);

    // Clear form
    document.getElementById("newProductName").value = "";
    document.getElementById("newProductPrice").value = "";
    document.getElementById("newProductDesc").value = "";
    document.getElementById("newProductImage").value = "";
    document.getElementById("newProductStock").value = "in-stock";
    document.getElementById("addProductForm").classList.remove("active");

    showToast(`✅ "${name}" added to Firebase!`, "success");
    updateAdminStats();
  } catch (error) {
    console.error("Error adding product:", error);
    showToast("❌ Failed to add product", "error");
  }
};

// Refresh Products
window.refreshProducts = function () {
  loadProductsFromFirestore();
  showToast("🔄 Products refreshed!", "success");
};

function updateAdminStats() {
  const count = document.querySelectorAll(".product-card").length;
  const countEl = document.getElementById("adminProductCount");
  if (countEl) countEl.textContent = count;
}

// ==========================================
// QUICK VIEW MODAL
// ==========================================

function quickView(productId) {
  console.log("Quick view for product:", productId);

  const product = products.find((p) => p.id === productId);
  if (!product) {
    showToast("Product not found", "error");
    return;
  }

  currentQuickViewProduct = product;

  // Populate modal
  modalImage.src =
    product.image ||
    "https://via.placeholder.com/400x500/8b5a2b/ffffff?text=No+Image";
  modalTitle.textContent = product.name;
  modalPrice.textContent = "₦" + (product.price || 0).toLocaleString();
  modalDescription.textContent =
    product.description || "No description available.";

  // Setup button actions
  modalAddToCart.onclick = () => {
    addToCart(product.id, product.name, product.price, product.image);
    closeQuickView();
  };

  modalWhatsApp.onclick = () => {
    orderViaWhatsApp(product.name, "₦" + (product.price || 0).toLocaleString());
  };

  // Show modal
  quickViewModal.classList.add("active");
  document.body.style.overflow = "hidden";
}

function closeQuickView() {
  quickViewModal.classList.remove("active");
  document.body.style.overflow = "";
  currentQuickViewProduct = null;
}

function setupQuickViewListeners() {
  // Close on overlay click
  quickViewModal.addEventListener("click", (e) => {
    if (e.target === quickViewModal) {
      closeQuickView();
    }
  });

  // Close on X button
  if (modalClose) {
    modalClose.addEventListener("click", closeQuickView);
  }

  // Close on Escape key
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && quickViewModal.classList.contains("active")) {
      closeQuickView();
    }
  });
}

// ==========================================
// CART FUNCTIONALITY
// ==========================================

function initCart() {
  updateCartUI();
}

function addToCart(productId, name, price, image) {
  console.log("Adding to cart:", { productId, name, price });

  const existingItem = cart.find((item) => item.id === productId);

  if (existingItem) {
    existingItem.quantity += 1;
    showToast(name + " quantity updated!", "success");
  } else {
    cart.push({
      id: productId,
      name: name,
      price: price,
      image: image,
      quantity: 1,
    });
    showToast(name + " added to cart!", "success");
  }

  saveCart();
  updateCartUI();
  openCart();
}

function removeFromCart(productId) {
  const item = cart.find((item) => item.id === productId);
  const itemName = item ? item.name : "Item";

  cart = cart.filter((item) => item.id !== productId);
  saveCart();
  updateCartUI();
  showToast(itemName + " removed from cart", "success");
}

function updateQuantity(productId, change) {
  const item = cart.find((item) => item.id === productId);
  if (!item) return;

  item.quantity += change;
  if (item.quantity <= 0) {
    removeFromCart(productId);
  } else {
    saveCart();
    updateCartUI();
  }
}

function saveCart() {
  localStorage.setItem("biggys_cart", JSON.stringify(cart));
}

function updateCartUI() {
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
            <button class="qty-btn" onclick="window.updateQuantity('${item.id}', -1)">-</button>
            <span>${item.quantity}</span>
            <button class="qty-btn" onclick="window.updateQuantity('${item.id}', 1)">+</button>
          </div>
        </div>
        <button class="remove-item" onclick="window.removeFromCart('${item.id}')" title="Remove from cart">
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

function openCart() {
  if (!cartSidebar || !cartOverlay) return;
  cartSidebar.classList.add("active");
  cartOverlay.classList.add("active");
  document.body.style.overflow = "hidden";
}

function closeCartSidebar() {
  if (!cartSidebar || !cartOverlay) return;
  cartSidebar.classList.remove("active");
  cartOverlay.classList.remove("active");
  document.body.style.overflow = "";
}

// ==========================================
// WHATSAPP INTEGRATION
// ==========================================

function orderViaWhatsApp(productName, productPrice) {
  console.log("Ordering via WhatsApp:", { productName, productPrice });

  const message =
    "Hello Biggy's! I'm interested in ordering:\n\n" +
    "*Product:* " +
    productName +
    "\n" +
    "*Price:* " +
    productPrice +
    "\n" +
    "*Quantity:* 1\n\n" +
    "Please confirm availability. Thank you!";

  const encodedMessage = encodeURIComponent(message);
  window.open("https://wa.me/2349164394477?text=" + encodedMessage, "_blank");
}

function checkoutViaWhatsApp() {
  if (cart.length === 0) {
    showToast("Your cart is empty!", "error");
    return;
  }

  let message = "Hello Biggy's! I'd like to place an order:\n\n";
  let total = 0;

  cart.forEach((item, index) => {
    const itemTotal = item.price * item.quantity;
    total += itemTotal;
    message += index + 1 + ". *" + item.name + "*\n";
    message += "   Price: ₦" + item.price.toLocaleString() + "\n";
    message += "   Qty: " + item.quantity + "\n";
    message += "   Subtotal: ₦" + itemTotal.toLocaleString() + "\n\n";
  });

  message += "*Total: ₦" + total.toLocaleString() + "*\n\n";
  message += "Please confirm my order. Thank you!";

  const encodedMessage = encodeURIComponent(message);
  window.open("https://wa.me/2349164394477?text=" + encodedMessage, "_blank");
}

// ==========================================
// TOAST NOTIFICATIONS
// ==========================================

function showToast(message, type) {
  if (!toastContainer) {
    toastContainer = document.createElement("div");
    toastContainer.className = "toast-container";
    toastContainer.id = "toastContainer";
    document.body.appendChild(toastContainer);
  }

  const toast = document.createElement("div");
  toast.className = "toast " + type;

  let icon = "fa-info-circle";
  if (type === "success") icon = "fa-check-circle";
  if (type === "error") icon = "fa-exclamation-circle";

  toast.innerHTML =
    '<i class="fas ' + icon + '"></i><span>' + message + "</span>";
  toastContainer.appendChild(toast);

  setTimeout(function () {
    toast.style.opacity = "0";
    toast.style.transform = "translateX(100%)";
    setTimeout(function () {
      if (toast.parentNode) toast.remove();
    }, 300);
  }, 3000);
}

// ==========================================
// MOBILE MENU - FIXED VERSION
// ==========================================

function setupMobileMenu() {
  if (!mobileMenu || !navLinks) {
    console.warn("Mobile menu elements not found");
    return;
  }

  // Toggle menu on hamburger click
  mobileMenu.addEventListener("click", function (e) {
    e.stopPropagation();
    mobileMenu.classList.toggle("active");
    navLinks.classList.toggle("active");
  });

  // Close menu when clicking a link
  navLinks.querySelectorAll("a").forEach(function (link) {
    link.addEventListener("click", function () {
      mobileMenu.classList.remove("active");
      navLinks.classList.remove("active");
    });
  });

  // Close menu when clicking outside
  document.addEventListener("click", function (e) {
    if (!mobileMenu.contains(e.target) && !navLinks.contains(e.target)) {
      mobileMenu.classList.remove("active");
      navLinks.classList.remove("active");
    }
  });

  // Close menu on window resize (when going to desktop)
  window.addEventListener("resize", function () {
    if (window.innerWidth > 768) {
      mobileMenu.classList.remove("active");
      navLinks.classList.remove("active");
    }
  });

  // Close menu on Escape key
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      mobileMenu.classList.remove("active");
      navLinks.classList.remove("active");
    }
  });
}

// ==========================================
// SCROLL ANIMATIONS
// ==========================================

function setupScrollAnimations() {
  const revealElements = document.querySelectorAll(".reveal");

  function revealOnScroll() {
    revealElements.forEach(function (element) {
      const elementTop = element.getBoundingClientRect().top;
      const windowHeight = window.innerHeight;

      if (elementTop < windowHeight - 100) {
        element.classList.add("active");
      }
    });
  }

  window.addEventListener("scroll", revealOnScroll);
  revealOnScroll();
}

// ==========================================
// EVENT LISTENERS
// ==========================================

function setupEventListeners() {
  if (themeToggle) {
    themeToggle.addEventListener("click", toggleTheme);
  }

  if (cartBtn) {
    cartBtn.addEventListener("click", openCart);
  }

  if (closeCart) {
    closeCart.addEventListener("click", closeCartSidebar);
  }

  if (cartOverlay) {
    cartOverlay.addEventListener("click", closeCartSidebar);
  }

  if (checkoutBtn) {
    checkoutBtn.addEventListener("click", checkoutViaWhatsApp);
  }

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      closeCartSidebar();
      closeQuickView();
    }
  });

  document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
    anchor.addEventListener("click", function (e) {
      e.preventDefault();
      const target = document.querySelector(this.getAttribute("href"));
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  });
}

// ==========================================
// EXPOSE FUNCTIONS GLOBALLY
// ==========================================

window.addToCart = addToCart;
window.removeFromCart = removeFromCart;
window.updateQuantity = updateQuantity;
window.orderViaWhatsApp = orderViaWhatsApp;
window.quickView = quickView;
window.closeQuickView = closeQuickView;
window.toggleTheme = toggleTheme;

console.log("App.js loaded with Firebase v9+, Quick View, and Admin Controls");

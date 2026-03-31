const INSTAGRAM_URL = 'https://www.instagram.com/_petulina__/';
const ADMIN_HASHES = new Set(['#manage', '#admin']);

const productGrid = document.getElementById('product-grid');
const adminPanel = document.getElementById('manage-products');
const productForm = document.getElementById('product-form');
const resetProductsButton = document.getElementById('reset-products');
const adminMessage = document.getElementById('admin-message');
const adminKeyInput = document.getElementById('admin-key');

let products = [];

function setAdminMessage(message, isError = false) {
  adminMessage.textContent = message;
  adminMessage.className = `mt-3 text-xs ${isError ? 'text-rose-600' : 'text-slate-600'}`;
}

function isAdminMode() {
  const hash = window.location.hash.toLowerCase();
  const params = new URLSearchParams(window.location.search);
  return ADMIN_HASHES.has(hash) || params.get('manage') === '1';
}

function getAdminKey() {
  return adminKeyInput?.value?.trim() || '';
}

function renderProducts() {
  productGrid.innerHTML = '';
  const adminModeActive = isAdminMode();

  products.forEach((product) => {
    const card = document.createElement('article');
    card.className = 'rounded-2xl bg-white/80 p-3 shadow-soft transition duration-300 hover:-translate-y-1 hover:shadow-lg';
    card.innerHTML = `
      <img src="${encodeURI(product.image)}" alt="${product.name}" class="h-44 w-full rounded-xl object-cover" loading="lazy" decoding="async" />
      <div class="mt-3">
        <h3 class="text-sm font-semibold text-slate-900">${product.name}</h3>
        <p class="mt-1 text-sm font-bold text-plum">Rs ${Number(product.price || 0)}</p>
        <p class="mt-1 text-xs text-slate-600">${product.description || ''}</p>
        <a href="${INSTAGRAM_URL}" target="_blank" rel="noopener" class="mt-3 inline-block w-full rounded-full bg-plum px-3 py-2 text-center text-xs font-semibold text-white transition hover:bg-violet-700">View on Instagram</a>
        ${adminModeActive ? `<button data-product-id="${product.id}" type="button" class="remove-product-btn mt-2 inline-block w-full rounded-full border border-rose-200 bg-rose-50 px-3 py-2 text-center text-xs font-semibold text-rose-700 transition hover:bg-rose-100">Remove Product</button>` : ''}
      </div>
    `;
    productGrid.appendChild(card);
  });

  if (adminModeActive) {
    document.querySelectorAll('.remove-product-btn').forEach((button) => {
      button.addEventListener('click', async () => {
        const productId = button.getAttribute('data-product-id');
        const adminKey = getAdminKey();
        if (!adminKey) {
          setAdminMessage('Enter admin passcode to remove a product.', true);
          return;
        }
        const confirmed = window.confirm('Remove this product?');
        if (!confirmed) return;

        try {
          const response = await fetch(`/api/products?id=${encodeURIComponent(productId)}`, {
            method: 'DELETE',
            headers: { 'x-admin-key': adminKey }
          });
          if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to remove product.');
          }
          await loadProducts();
          setAdminMessage('Product removed successfully.');
        } catch (error) {
          setAdminMessage(error.message || 'Could not remove product.', true);
        }
      });
    });
  }
}

async function loadProducts() {
  const response = await fetch('/api/products');
  if (!response.ok) {
    throw new Error('Could not load products from server.');
  }
  const data = await response.json();
  products = data.products || [];
  renderProducts();
}

async function handleProductAdd(event) {
  event.preventDefault();

  const imageInput = document.getElementById('product-image');
  const nameInput = document.getElementById('product-name');
  const priceInput = document.getElementById('product-price');
  const descriptionInput = document.getElementById('product-description');
  const adminKey = getAdminKey();

  if (!adminKey) {
    setAdminMessage('Enter admin passcode to add products.', true);
    return;
  }
  if (!imageInput.files || !imageInput.files[0]) {
    setAdminMessage('Please choose an image file.', true);
    return;
  }

  const formData = new FormData();
  formData.append('image', imageInput.files[0]);
  formData.append('name', nameInput.value.trim());
  formData.append('price', priceInput.value.trim());
  formData.append('description', descriptionInput.value.trim());
  formData.append('adminKey', adminKey);

  try {
    setAdminMessage('Uploading product...');
    const response = await fetch('/api/products', {
      method: 'POST',
      body: formData
    });
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to add product.');
    }
    await loadProducts();
    productForm.reset();
    setAdminMessage('Product added and published successfully.');
  } catch (error) {
    setAdminMessage(error.message || 'Could not upload product.', true);
  }
}

async function handleReset() {
  const adminKey = getAdminKey();
  if (!adminKey) {
    setAdminMessage('Enter admin passcode to reset.', true);
    return;
  }
  const confirmed = window.confirm('Reset product list to default products?');
  if (!confirmed) return;

  try {
    const response = await fetch('/api/products/reset', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-key': adminKey
      }
    });
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Reset failed.');
    }
    await loadProducts();
    setAdminMessage('Product list reset to defaults.');
  } catch (error) {
    setAdminMessage(error.message || 'Could not reset products.', true);
  }
}

async function init() {
  if (isAdminMode()) {
    adminPanel.classList.remove('hidden');
    setTimeout(() => {
      adminPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 120);
  }

  productForm.addEventListener('submit', handleProductAdd);
  resetProductsButton.addEventListener('click', handleReset);

  try {
    await loadProducts();
    setAdminMessage('Connected to server products.');
  } catch (error) {
    setAdminMessage('Could not connect to server APIs. Deploy on Vercel and configure env vars.', true);
  }
}

init();

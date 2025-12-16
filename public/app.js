const VND = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' });

const els = {
  q: document.getElementById('q'),
  category: document.getElementById('category'),
  sort: document.getElementById('sort'),
  grid: document.getElementById('grid'),
  resultInfo: document.getElementById('resultInfo'),
  kpiProducts: document.getElementById('kpiProducts'),

  btnCart: document.getElementById('btnCart'),
  cartCount: document.getElementById('cartCount'),

  drawer: document.getElementById('drawer'),
  btnClose: document.getElementById('btnClose'),
  backdrop: document.getElementById('backdrop'),

  cartItems: document.getElementById('cartItems'),
  drawerSubtitle: document.getElementById('drawerSubtitle'),
  subtotal: document.getElementById('subtotal'),
  shipping: document.getElementById('shipping'),
  total: document.getElementById('total'),
  btnCheckout: document.getElementById('btnCheckout'),
  btnClear: document.getElementById('btnClear'),

  checkoutDialog: document.getElementById('checkoutDialog'),
  checkoutForm: document.getElementById('checkoutForm'),
  btnCancelCheckout: document.getElementById('btnCancelCheckout'),
  orderResult: document.getElementById('orderResult'),
  btnSubmitCheckout: document.getElementById('btnSubmitCheckout')
};

const state = {
  products: [],
  byId: new Map(),
  cart: loadCart(),
  q: '',
  category: '',
  sort: 'pop'
};

function loadCart() {
  try {
    const raw = localStorage.getItem('cart:v1');
    const parsed = raw ? JSON.parse(raw) : {};
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed;
  } catch {
    return {};
  }
}

function saveCart() {
  localStorage.setItem('cart:v1', JSON.stringify(state.cart));
}

function cartCount() {
  return Object.values(state.cart).reduce((sum, qty) => sum + (Number(qty) || 0), 0);
}

function cartLines() {
  const lines = [];
  for (const [productId, qtyRaw] of Object.entries(state.cart)) {
    const qty = Number(qtyRaw) || 0;
    if (qty <= 0) continue;
    const p = state.byId.get(productId);
    if (!p) continue;
    lines.push({ p, qty, lineTotal: p.price * qty });
  }
  return lines;
}

function pricing() {
  const subtotal = cartLines().reduce((sum, l) => sum + l.lineTotal, 0);
  const shipping = subtotal === 0 ? 0 : subtotal >= 500000 ? 0 : 30000;
  return { subtotal, shipping, total: subtotal + shipping };
}

function openDrawer() {
  els.drawer.classList.add('open');
  els.drawer.setAttribute('aria-hidden', 'false');
  els.backdrop.hidden = false;
}

function closeDrawer() {
  els.drawer.classList.remove('open');
  els.drawer.setAttribute('aria-hidden', 'true');
  els.backdrop.hidden = true;
}

function setQty(productId, qty) {
  const q = Math.max(0, Math.min(999, Number(qty) || 0));
  if (q <= 0) delete state.cart[productId];
  else state.cart[productId] = q;
  saveCart();
  renderCart();
}

function addToCart(productId) {
  const cur = Number(state.cart[productId] || 0);
  setQty(productId, cur + 1);
  openDrawer();
}

function uniqueCategories(products) {
  return [...new Set(products.map((p) => p.category))].sort((a, b) => a.localeCompare(b, 'vi'));
}

function sortProducts(items) {
  const sorted = [...items];
  switch (state.sort) {
    case 'price_asc':
      sorted.sort((a, b) => a.price - b.price);
      break;
    case 'price_desc':
      sorted.sort((a, b) => b.price - a.price);
      break;
    case 'rating_desc':
      sorted.sort((a, b) => (b.rating || 0) - (a.rating || 0));
      break;
    case 'pop':
    default:
      // Demo: prefer rating then stock
      sorted.sort((a, b) => (b.rating || 0) - (a.rating || 0) || (b.stock || 0) - (a.stock || 0));
      break;
  }
  return sorted;
}

function filterProducts() {
  const q = state.q.trim().toLowerCase();
  const category = state.category.trim().toLowerCase();

  let items = state.products;

  if (category) {
    items = items.filter((p) => String(p.category).toLowerCase() === category);
  }
  if (q) {
    items = items.filter((p) => {
      const hay = `${p.name} ${p.category} ${p.description}`.toLowerCase();
      return hay.includes(q);
    });
  }

  return sortProducts(items);
}

function productCard(p) {
  const el = document.createElement('article');
  el.className = 'card';

  const initials = p.name
    .split(' ')
    .slice(0, 2)
    .map((s) => s[0] || '')
    .join('')
    .toUpperCase();

  el.innerHTML = `
    <div class="img" role="img" aria-label="${escapeHtml(p.name)}">
      ${escapeHtml(initials)}
    </div>
    <div class="body">
      <div class="meta">
        <div class="pill">${escapeHtml(p.category)}</div>
        <div class="pill">★ ${Number(p.rating || 0).toFixed(1)}</div>
      </div>
      <h3 class="title">${escapeHtml(p.name)}</h3>
      <p class="desc">${escapeHtml(p.description || '')}</p>
      <div class="row" style="justify-content:space-between">
        <div class="price">${VND.format(p.price)}</div>
        <button class="btn btn-primary" data-add="${escapeAttr(p.id)}" type="button">Thêm</button>
      </div>
    </div>
  `;

  el.querySelector('[data-add]')?.addEventListener('click', () => addToCart(p.id));
  return el;
}

function renderProducts() {
  const items = filterProducts();

  els.grid.innerHTML = '';
  for (const p of items) {
    els.grid.appendChild(productCard(p));
  }

  els.resultInfo.textContent = `Hiển thị ${items.length}/${state.products.length} sản phẩm`;
}

function renderCart() {
  const lines = cartLines();
  const { subtotal, shipping, total } = pricing();

  els.cartCount.textContent = String(cartCount());
  els.drawerSubtitle.textContent = `${lines.length} sản phẩm`;

  els.cartItems.innerHTML = '';

  if (lines.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'muted';
    empty.style.padding = '10px 6px';
    empty.textContent = 'Giỏ hàng đang trống. Hãy thêm vài sản phẩm nhé.';
    els.cartItems.appendChild(empty);
  } else {
    for (const l of lines) {
      const item = document.createElement('div');
      item.className = 'cart-item';
      item.innerHTML = `
        <div class="thumb">${escapeHtml(l.p.id.toUpperCase())}</div>
        <div class="info">
          <div class="name">${escapeHtml(l.p.name)}</div>
          <div class="line"><span>${VND.format(l.p.price)} × ${l.qty}</span><span>${VND.format(l.lineTotal)}</span></div>
          <div class="qty">
            <button type="button" data-dec="${escapeAttr(l.p.id)}">−</button>
            <input type="number" inputmode="numeric" min="1" max="999" value="${l.qty}" data-qty="${escapeAttr(l.p.id)}" />
            <button type="button" data-inc="${escapeAttr(l.p.id)}">+</button>
            <button type="button" class="icon-btn" style="width:34px;height:34px" data-del="${escapeAttr(l.p.id)}" aria-label="Xoá">🗑</button>
          </div>
        </div>
      `;

      item.querySelector(`[data-dec="${cssEscape(l.p.id)}"]`)?.addEventListener('click', () => setQty(l.p.id, l.qty - 1));
      item.querySelector(`[data-inc="${cssEscape(l.p.id)}"]`)?.addEventListener('click', () => setQty(l.p.id, l.qty + 1));
      item.querySelector(`[data-del="${cssEscape(l.p.id)}"]`)?.addEventListener('click', () => setQty(l.p.id, 0));

      const qtyInput = item.querySelector(`[data-qty="${cssEscape(l.p.id)}"]`);
      qtyInput?.addEventListener('change', (e) => {
        const v = Number(e.target.value || 0);
        setQty(l.p.id, v);
      });

      els.cartItems.appendChild(item);
    }
  }

  els.subtotal.textContent = VND.format(subtotal);
  els.shipping.textContent = VND.format(shipping);
  els.total.textContent = VND.format(total);

  els.btnCheckout.disabled = lines.length === 0;
  els.btnClear.disabled = lines.length === 0;
}

function fillCategories() {
  const cats = uniqueCategories(state.products);
  for (const c of cats) {
    const opt = document.createElement('option');
    opt.value = c;
    opt.textContent = c;
    els.category.appendChild(opt);
  }
}

async function loadProducts() {
  els.resultInfo.textContent = 'Đang tải sản phẩm...';

  const res = await fetch('/api/products');
  if (!res.ok) throw new Error('Failed to load products');
  const data = await res.json();
  const items = Array.isArray(data?.items) ? data.items : [];

  state.products = items;
  state.byId = new Map(items.map((p) => [p.id, p]));

  els.kpiProducts.textContent = String(items.length);
  fillCategories();

  renderProducts();
  renderCart();
}

function bindUI() {
  els.q.addEventListener('input', () => {
    state.q = els.q.value;
    renderProducts();
  });

  els.category.addEventListener('change', () => {
    state.category = els.category.value;
    renderProducts();
  });

  els.sort.addEventListener('change', () => {
    state.sort = els.sort.value;
    renderProducts();
  });

  els.btnCart.addEventListener('click', () => openDrawer());
  els.btnClose.addEventListener('click', () => closeDrawer());
  els.backdrop.addEventListener('click', () => closeDrawer());
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeDrawer();
  });

  els.btnClear.addEventListener('click', () => {
    state.cart = {};
    saveCart();
    renderCart();
  });

  els.btnCheckout.addEventListener('click', () => {
    els.orderResult.hidden = true;
    els.orderResult.textContent = '';
    els.checkoutForm.reset();
    els.checkoutDialog.showModal();
  });

  els.btnCancelCheckout.addEventListener('click', () => {
    els.checkoutDialog.close();
  });

  els.checkoutForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const lines = cartLines();
    if (lines.length === 0) return;

    const fd = new FormData(els.checkoutForm);
    const payload = {
      customer: {
        name: String(fd.get('name') || '').trim(),
        phone: String(fd.get('phone') || '').trim(),
        address: String(fd.get('address') || '').trim()
      },
      items: lines.map((l) => ({ productId: l.p.id, qty: l.qty }))
    };

    els.btnSubmitCheckout.disabled = true;
    els.btnSubmitCheckout.textContent = 'Đang tạo đơn...';

    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(String(data?.error || 'Checkout failed'));

      const { pricing: p } = data;

      els.orderResult.hidden = false;
      els.orderResult.innerHTML = `
        <div style="font-weight:800; margin-bottom:6px">Tạo đơn hàng thành công</div>
        <div class="muted">Mã đơn: <b>${escapeHtml(data.orderId)}</b></div>
        <div class="muted">Tổng: <b>${VND.format(p.total)}</b> (tạm tính ${VND.format(p.subtotal)} + ship ${VND.format(p.shipping)})</div>
      `;

      // Clear cart after successful demo checkout
      state.cart = {};
      saveCart();
      renderCart();

      setTimeout(() => {
        try {
          els.checkoutDialog.close();
          closeDrawer();
        } catch {
          // ignore
        }
      }, 850);
    } catch (err) {
      els.orderResult.hidden = false;
      els.orderResult.textContent = `Lỗi: ${err?.message || 'Không xác định'}`;
    } finally {
      els.btnSubmitCheckout.disabled = false;
      els.btnSubmitCheckout.textContent = 'Tạo đơn hàng';
    }
  });
}

function escapeHtml(s) {
  return String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function escapeAttr(s) {
  return escapeHtml(s);
}

function cssEscape(s) {
  // Minimal escape for attribute selector values
  return String(s).replaceAll('\\', '\\\\').replaceAll('"', '\\"');
}

(async function main() {
  bindUI();
  try {
    await loadProducts();
  } catch (e) {
    els.resultInfo.textContent = 'Không tải được sản phẩm. Vui lòng thử lại.';
    // eslint-disable-next-line no-console
    console.error(e);
  }
})();

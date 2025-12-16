const path = require('path');
const express = require('express');

const products = require('./data/products');

function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  // Static frontend
  app.use(express.static(path.join(__dirname, '..', 'public')));

  // Health
  app.get('/api/health', (req, res) => {
    res.json({ ok: true });
  });

  // Products
  app.get('/api/products', (req, res) => {
    const q = String(req.query.q ?? '').trim().toLowerCase();
    const category = String(req.query.category ?? '').trim().toLowerCase();

    let result = products;

    if (category) {
      result = result.filter((p) => String(p.category).toLowerCase() === category);
    }

    if (q) {
      result = result.filter((p) => {
        const hay = `${p.name} ${p.category} ${p.description}`.toLowerCase();
        return hay.includes(q);
      });
    }

    res.json({ items: result });
  });

  // Checkout (demo)
  app.post('/api/checkout', (req, res) => {
    const { customer, items } = req.body ?? {};

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Cart is empty.' });
    }

    const normalizedItems = items
      .map((it) => ({
        productId: String(it.productId ?? ''),
        qty: Number(it.qty ?? 0)
      }))
      .filter((it) => it.productId && Number.isFinite(it.qty) && it.qty > 0);

    if (normalizedItems.length === 0) {
      return res.status(400).json({ error: 'Invalid items.' });
    }

    // Price lookup from product catalog (server-authoritative)
    let subtotal = 0;
    const lines = [];

    for (const it of normalizedItems) {
      const p = products.find((x) => x.id === it.productId);
      if (!p) continue;
      const lineTotal = p.price * it.qty;
      subtotal += lineTotal;
      lines.push({
        productId: p.id,
        name: p.name,
        unitPrice: p.price,
        qty: it.qty,
        lineTotal
      });
    }

    if (lines.length === 0) {
      return res.status(400).json({ error: 'No valid products found.' });
    }

    const shipping = subtotal >= 500000 ? 0 : 30000;
    const total = subtotal + shipping;

    // Fake order id
    const orderId = `DH${Date.now().toString(36).toUpperCase()}`;

    res.json({
      orderId,
      customer: {
        name: String(customer?.name ?? ''),
        phone: String(customer?.phone ?? ''),
        address: String(customer?.address ?? '')
      },
      pricing: { subtotal, shipping, total },
      lines
    });
  });

  // SPA fallback (for refresh)
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
  });

  return app;
}

module.exports = { createApp };

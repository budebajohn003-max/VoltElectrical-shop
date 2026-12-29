/**
 * B-TECH ELECTRONICS
 * Premium guided shopping experience
 * - Branching flow: category -> need -> products -> detail/cart -> checkout
 * - Progressive disclosure checkout
 * - Local cart persistence
 * - Simple, friendly language
 */

/* ============================================
   DATA
   ============================================ */
const CATEGORIES = [
  {
    id: 'phones',
    name: 'Phones & Tablets',
    description: 'Calls, WhatsApp & photos',
    icon: 'phone',
    needQuestion: 'What do you mainly need a phone or tablet for?',
    needLead: 'Pick the closest one.',
    needs: [
      { id: 'everyday', label: 'Everyday calls & WhatsApp', desc: 'Simple, reliable, easy to use.', icon: 'chat' },
      { id: 'work', label: 'Work & business', desc: 'Good battery, storage, and speed.', icon: 'briefcase' },
      { id: 'photos', label: 'Photos & social media', desc: 'A nice camera for memories and sharing.', icon: 'camera' },
      { id: 'all', label: 'Show me all options', desc: 'I want to browse everything.', icon: 'grid' }
    ]
  },
  {
    id: 'computers',
    name: 'Computers & Laptops',
    description: 'Study, work & home',
    icon: 'laptop',
    needQuestion: 'What will you use the computer for?',
    needLead: 'Pick your use.',
    needs: [
      { id: 'school', label: 'School or home use', desc: 'For learning, browsing, and everyday tasks.', icon: 'book' },
      { id: 'work', label: 'Office & business', desc: 'For documents, email, and reliable work.', icon: 'briefcase' },
      { id: 'all', label: 'Show me all options', desc: 'I want to see everything available.', icon: 'grid' }
    ]
  },
  {
    id: 'tv',
    name: 'TVs & Audio',
    description: 'Movies & family time',
    icon: 'tv',
    needQuestion: 'What are you looking for?',
    needLead: 'Pick one.',
    needs: [
      { id: 'tv', label: 'A television', desc: 'For movies, news, and family time.', icon: 'tv' },
      { id: 'audio', label: 'Speakers or sound', desc: 'For music and better sound at home.', icon: 'speaker' },
      { id: 'all', label: 'Show me all options', desc: 'I want to browse everything.', icon: 'grid' }
    ]
  },
  {
    id: 'appliances',
    name: 'Home Appliances',
    description: 'Kitchen & cooling',
    icon: 'fridge',
    needQuestion: 'What do you need for your home?',
    needLead: 'Pick your need.',
    needs: [
      { id: 'kitchen', label: 'Kitchen appliances', desc: 'Fridges, microwaves, kettles, cookers.', icon: 'kitchen' },
      { id: 'cooling', label: 'Cooling & comfort', desc: 'Fans and air comfort for your space.', icon: 'fan' },
      { id: 'all', label: 'Show me all options', desc: 'I want to browse everything.', icon: 'grid' }
    ]
  },
  {
    id: 'accessories',
    name: 'Accessories',
    description: 'Power, audio & cables',
    icon: 'plug',
    needQuestion: 'What kind of accessory do you need?',
    needLead: 'Pick your type.',
    needs: [
      { id: 'charging', label: 'Charging & power', desc: 'Chargers, cables, power banks.', icon: 'bolt' },
      { id: 'audio', label: 'Headphones & audio', desc: 'For music, calls, and listening.', icon: 'headphones' },
      { id: 'all', label: 'Show me all options', desc: 'I want to browse everything.', icon: 'grid' }
    ]
  }
];

const PRODUCTS = [
  {
    id: 'p-sam-a15',
    name: 'Samsung Galaxy A15',
    category: 'phones',
    subcategory: 'everyday',
    brand: 'Samsung',
    price: 450000,
    image: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=900&q=80&auto=format&fit=crop',
    badge: 'Popular',
    badgeClass: 'badge-teal',
    note: 'Easy to use, great battery, perfect for everyday.',
    description: 'A reliable smartphone that\'s easy to use every day. Great for calls, WhatsApp, photos, and browsing. The battery lasts long so you don\'t have to worry about charging all the time.',
    features: ['Clear 6.5" screen that\'s easy to read', 'Long-lasting battery', 'Good camera for everyday photos', 'Works well with WhatsApp, M-Pesa, and social apps', '1 year warranty'],
    bestFor: ['Everyday use', 'WhatsApp & calls', 'Good value'],
    inStock: true
  },
  {
    id: 'p-iphone-13',
    name: 'iPhone 13 (Certified)',
    category: 'phones',
    subcategory: 'photos',
    brand: 'Apple',
    price: 1250000,
    image: 'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=900&q=80&auto=format&fit=crop',
    badge: 'Top quality',
    badgeClass: 'badge-amber',
    note: 'Amazing camera and smooth performance. A favourite.',
    description: 'A premium phone loved for its excellent camera and smooth, simple experience. Great for photos, videos, and staying connected. Certified and checked for quality.',
    features: ['Excellent camera for photos and videos', 'Fast and smooth performance', 'Bright, beautiful display', 'Strong build quality', 'Warranty included'],
    bestFor: ['Photos & video', 'Social media', 'Premium feel'],
    inStock: true
  },
  {
    id: 'p-tecno-spark',
    name: 'Tecno Spark 20',
    category: 'phones',
    subcategory: 'everyday',
    brand: 'Tecno',
    price: 320000,
    image: 'https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=900&q=80&auto=format&fit=crop',
    badge: 'Great value',
    badgeClass: '',
    note: 'Affordable and dependable. A smart everyday choice.',
    description: 'A budget-friendly smartphone that does the essentials well. Perfect if you want a good phone for calls, messages, and social media without spending too much.',
    features: ['Big screen for easy reading', 'Good battery life', 'Dual SIM support', 'Great for WhatsApp and calls', '1 year warranty'],
    bestFor: ['Budget-friendly', 'First smartphone', 'Everyday use'],
    inStock: true
  },
  {
    id: 'p-sam-tab',
    name: 'Samsung Galaxy Tab A9',
    category: 'phones',
    subcategory: 'work',
    brand: 'Samsung',
    price: 520000,
    image: 'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=900&q=80&auto=format&fit=crop',
    badge: 'Good for family',
    badgeClass: '',
    note: 'A nice big screen for videos, reading, and work.',
    description: 'A handy tablet with a comfortable screen for watching videos, reading, video calls, and light work. Easy to carry and easy to use.',
    features: ['8.7" screen that\'s comfortable to hold', 'Good for YouTube, reading, and browsing', 'Long battery life', 'Expandable storage', '1 year warranty'],
    bestFor: ['Family use', 'Videos & reading', 'Light work'],
    inStock: true
  },
  {
    id: 'p-redmi-note',
    name: 'Redmi Note 13',
    category: 'phones',
    subcategory: 'work',
    brand: 'Xiaomi',
    price: 480000,
    image: 'https://images.unsplash.com/photo-1592899677977-9c10ca588bbd?w=900&q=80&auto=format&fit=crop',
    badge: 'Smart pick',
    badgeClass: 'badge-teal',
    note: 'Fast, reliable, and great for busy days.',
    description: 'A strong all-round phone with plenty of speed and storage for work and daily life. Handles multiple apps smoothly and takes nice photos too.',
    features: ['Fast performance for apps and multitasking', 'Sharp, bright display', '128GB storage for your files and photos', 'Solid battery with fast charging', '1 year warranty'],
    bestFor: ['Work & business', 'Multitasking', 'Value for money'],
    inStock: true
  },

  // Computers
  {
    id: 'p-hp-15',
    name: 'HP 15.6" Laptop',
    category: 'computers',
    subcategory: 'school',
    brand: 'HP',
    price: 950000,
    image: 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=900&q=80&auto=format&fit=crop',
    badge: 'Best for students',
    badgeClass: 'badge-teal',
    note: 'A dependable laptop for school, home, and everyday tasks.',
    description: 'A solid, easy-to-use laptop for schoolwork, browsing, and watching videos. Big screen, comfortable keyboard, and ready for everyday tasks.',
    features: ['15.6" screen for comfortable viewing', '8GB RAM for smooth everyday use', '256GB SSD - fast start-up', 'Windows 11 included', '1 year warranty'],
    bestFor: ['Students', 'Home use', 'Everyday tasks'],
    inStock: true
  },
  {
    id: 'p-lenovo-idea',
    name: 'Lenovo IdeaPad Slim 3',
    category: 'computers',
    subcategory: 'work',
    brand: 'Lenovo',
    price: 1150000,
    image: 'https://images.unsplash.com/photo-1525547719571-a2d4ac8945e2?w=900&q=80&auto=format&fit=crop',
    badge: 'Great for work',
    badgeClass: '',
    note: 'Slim, fast, and ready for business.',
    description: 'A sleek laptop that handles office work with ease. Good for documents, spreadsheets, email, and video meetings. Light enough to carry around.',
    features: ['Fast performance for office work', 'Slim and lightweight design', '8GB RAM + 512GB SSD', 'Clear webcam for meetings', '1 year warranty'],
    bestFor: ['Office work', 'Business', 'Portability'],
    inStock: true
  },
  {
    id: 'p-dell-inspiron',
    name: 'Dell Inspiron 14',
    category: 'computers',
    subcategory: 'school',
    brand: 'Dell',
    price: 1350000,
    image: 'https://images.unsplash.com/photo-1593642632823-8f785ba67e45?w=900&q=80&auto=format&fit=crop',
    badge: 'Reliable',
    badgeClass: '',
    note: 'Strong build and smooth performance for daily use.',
    description: 'A well-built laptop you can count on. Comfortable for long study or work sessions, with a sharp screen and dependable speed.',
    features: ['14" Full HD display', 'Fast SSD storage', 'Comfortable keyboard', 'Strong, durable build', '1 year warranty'],
    bestFor: ['Study & work', 'Durability', 'Daily use'],
    inStock: true
  },

  // TVs & Audio
  {
    id: 'p-sam-tv-43',
    name: 'Samsung 43" Smart TV',
    category: 'tv',
    subcategory: 'tv',
    brand: 'Samsung',
    price: 850000,
    image: 'https://images.unsplash.com/photo-1593359677879-a4bb92f829d1?w=900&q=80&auto=format&fit=crop',
    badge: 'Family favourite',
    badgeClass: 'badge-teal',
    note: 'Clear picture, easy to use. Perfect for the living room.',
    description: 'A beautiful smart TV with a clear picture and simple controls. Watch YouTube, Netflix, and local channels with ease. A great size for most living rooms.',
    features: ['43" Full HD screen', 'Smart TV - YouTube & Netflix ready', 'Clear sound quality', 'Easy remote control', '1 year warranty'],
    bestFor: ['Living room', 'Family', 'Streaming'],
    inStock: true
  },
  {
    id: 'p-lg-tv-55',
    name: 'LG 55" 4K Smart TV',
    category: 'tv',
    subcategory: 'tv',
    brand: 'LG',
    price: 1650000,
    image: 'https://images.unsplash.com/photo-1601944179066-29786cb9d32a?w=900&q=80&auto=format&fit=crop',
    badge: 'Big screen',
    badgeClass: 'badge-amber',
    note: 'Big, bright, and beautiful for movies and sports.',
    description: 'A large 4K TV that makes movies, sports, and shows look amazing. Simple smart features let you enjoy your favourite apps without extra devices.',
    features: ['55" 4K Ultra HD picture', 'Smart TV with popular apps', 'Rich colour and sharp detail', 'Slim modern design', '1 year warranty'],
    bestFor: ['Movies & sports', 'Big living room', 'Premium picture'],
    inStock: true
  },
  {
    id: 'p-hisense-32',
    name: 'Hisense 32" LED TV',
    category: 'tv',
    subcategory: 'tv',
    brand: 'Hisense',
    price: 420000,
    image: 'https://images.unsplash.com/photo-1461151304267-38535e780c79?w=900&q=80&auto=format&fit=crop',
    badge: 'Budget friendly',
    badgeClass: '',
    note: 'A good, affordable TV for bedroom or small room.',
    description: 'A compact and affordable TV that fits perfectly in a bedroom or small living space. Clear picture and simple to set up.',
    features: ['32" HD screen', 'HDMI and USB ports', 'Low power use', 'Easy setup', '1 year warranty'],
    bestFor: ['Bedroom', 'Small spaces', 'Budget'],
    inStock: true
  },
  {
    id: 'p-jbl-speaker',
    name: 'JBL Portable Speaker',
    category: 'tv',
    subcategory: 'audio',
    brand: 'JBL',
    price: 180000,
    image: 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=900&q=80&auto=format&fit=crop',
    badge: 'Popular',
    badgeClass: '',
    note: 'Great sound you can carry anywhere.',
    description: 'A portable speaker with powerful, clear sound. Take it to gatherings, use it at home, or bring it along on trips. Connects easily with Bluetooth.',
    features: ['Clear, powerful sound', 'Bluetooth wireless connection', 'Rechargeable battery', 'Portable and durable', '6 months warranty'],
    bestFor: ['Music lovers', 'Portability', 'Gatherings'],
    inStock: true
  },
  {
    id: 'p-sony-soundbar',
    name: 'Sony Soundbar',
    category: 'tv',
    subcategory: 'audio',
    brand: 'Sony',
    price: 380000,
    image: 'https://images.unsplash.com/photo-1545454675-3531b543be5d?w=900&q=80&auto=format&fit=crop',
    badge: 'Better TV sound',
    badgeClass: '',
    note: 'Make your TV sound much clearer and richer.',
    description: 'A simple soundbar that makes your TV sound fuller and clearer. Easy to connect and a big upgrade for movies, music, and news.',
    features: ['Clear, rich sound for TV', 'Easy to connect', 'Bluetooth for music', 'Slim design fits any room', '1 year warranty'],
    bestFor: ['TV sound upgrade', 'Movies', 'Easy setup'],
    inStock: true
  },

  // Home appliances
  {
    id: 'p-ramtons-fridge',
    name: 'Ramtons Double Door Fridge',
    category: 'appliances',
    subcategory: 'kitchen',
    brand: 'Ramtons',
    price: 780000,
    image: 'https://images.unsplash.com/photo-1571175443880-49e1d25b2bc5?w=900&q=80&auto=format&fit=crop',
    badge: 'Home essential',
    badgeClass: 'badge-teal',
    note: 'Spacious and energy-saving. Great for families.',
    description: 'A roomy double-door fridge that keeps your food fresh and organized. Designed to save power, which helps keep your electricity bill down.',
    features: ['Spacious double-door design', 'Energy-saving', 'Separate freezer section', 'Quiet operation', '1 year warranty'],
    bestFor: ['Families', 'Kitchen', 'Energy saving'],
    inStock: true
  },
  {
    id: 'p-microwave',
    name: 'Hisense 20L Microwave',
    category: 'appliances',
    subcategory: 'kitchen',
    brand: 'Hisense',
    price: 210000,
    image: 'https://images.unsplash.com/photo-1585659722983-3a675dabf23d?w=900&q=80&auto=format&fit=crop',
    badge: 'Handy',
    badgeClass: '',
    note: 'Quick heating and easy controls for everyday meals.',
    description: 'A simple, reliable microwave for warming food quickly. Easy-to-use controls make it perfect for any home or office kitchen.',
    features: ['20 litre capacity', 'Simple dial controls', 'Quick and even heating', 'Easy to clean', '1 year warranty'],
    bestFor: ['Quick meals', 'Office or home', 'Easy use'],
    inStock: true
  },
  {
    id: 'p-kettle',
    name: 'Ramtons Electric Kettle',
    category: 'appliances',
    subcategory: 'kitchen',
    brand: 'Ramtons',
    price: 55000,
    image: 'https://images.unsplash.com/photo-1571934811356-5cc061b6821f?w=900&q=80&auto=format&fit=crop',
    badge: 'Affordable',
    badgeClass: '',
    note: 'Boil water fast for tea, coffee, and cooking.',
    description: 'A fast-boiling electric kettle that makes mornings easier. Safe, simple, and useful in every kitchen.',
    features: ['Fast boiling', 'Auto shut-off for safety', '1.7 litre capacity', 'Easy to pour and clean', '6 months warranty'],
    bestFor: ['Tea & coffee', 'Every kitchen', 'Quick boiling'],
    inStock: true
  },
  {
    id: 'p-fan',
    name: 'Binatone Standing Fan',
    category: 'appliances',
    subcategory: 'cooling',
    brand: 'Binatone',
    price: 95000,
    image: 'https://images.unsplash.com/photo-1618941716939-553df3c6c278?w=900&q=80&auto=format&fit=crop',
    badge: 'Stay cool',
    badgeClass: '',
    note: 'Strong airflow to keep your room comfortable.',
    description: 'A powerful standing fan to keep your room cool and comfortable. Adjustable height and speed settings make it easy to get the airflow you want.',
    features: ['Adjustable height', '3 speed settings', 'Wide oscillation for better airflow', 'Sturdy base', '1 year warranty'],
    bestFor: ['Home comfort', 'Bedrooms', 'Hot days'],
    inStock: true
  },

  // Accessories
  {
    id: 'p-charger',
    name: 'Fast USB-C Charger',
    category: 'accessories',
    subcategory: 'charging',
    brand: 'Oraimo',
    price: 35000,
    image: 'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?w=900&q=80&auto=format&fit=crop',
    badge: 'Everyday essential',
    badgeClass: '',
    note: 'Charge your phone quickly and safely.',
    description: 'A reliable fast charger that works with most modern phones. Compact and safe, perfect for home or travel.',
    features: ['Fast charging support', 'Works with most USB-C phones', 'Compact and durable', 'Built-in safety protection', '6 months warranty'],
    bestFor: ['Fast charging', 'Travel', 'Daily use'],
    inStock: true
  },
  {
    id: 'p-powerbank',
    name: 'Oraimo 20,000mAh Power Bank',
    category: 'accessories',
    subcategory: 'charging',
    brand: 'Oraimo',
    price: 75000,
    image: 'https://images.unsplash.com/photo-1550985543-49bee3167284?auto=format&fit=crop&w=650&q=80',
    badge: 'Very useful',
    badgeClass: 'badge-teal',
    note: 'Keep your phone charged when power is out.',
    description: 'A high-capacity power bank that can charge your phone multiple times. A lifesaver during power cuts or when you\'re on the move.',
    features: ['20,000mAh - multiple charges', 'Dual output ports', 'Strong and portable', 'LED charge indicator', '6 months warranty'],
    bestFor: ['Power cuts', 'Travel', 'Busy days'],
    inStock: true
  },
  {
    id: 'p-headphones',
    name: 'JBL Wireless Headphones',
    category: 'accessories',
    subcategory: 'audio',
    brand: 'JBL',
    price: 120000,
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=900&q=80&auto=format&fit=crop',
    badge: 'Great sound',
    badgeClass: '',
    note: 'Comfortable, wireless, and clear sound for music and calls.',
    description: 'Comfortable wireless headphones with clear sound. Great for music, calls, and watching videos without disturbing others.',
    features: ['Wireless Bluetooth connection', 'Comfortable fit', 'Clear sound for music and calls', 'Rechargeable battery', '6 months warranty'],
    bestFor: ['Music & calls', 'Wireless freedom', 'Daily use'],
    inStock: true
  },
  {
    id: 'p-earbuds',
    name: 'Oraimo Wireless Earbuds',
    category: 'accessories',
    subcategory: 'audio',
    brand: 'Oraimo',
    price: 65000,
    image: 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=900&q=80&auto=format&fit=crop',
    badge: 'Compact',
    badgeClass: '',
    note: 'Small, light, and easy to carry everywhere.',
    description: 'Lightweight wireless earbuds that fit in your pocket. Good for calls, music, and everyday listening on the go.',
    features: ['Compact and lightweight', 'Wireless Bluetooth', 'Charging case included', 'Good for calls and music', '6 months warranty'],
    bestFor: ['On the go', 'Calls', 'Compact size'],
    inStock: true
  }
];

/* ============================================
   STATE & HELPERS
   ============================================ */
const STORE_WHATSAPP = '255755263185';
const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1550985543-49bee3167284?auto=format&fit=crop&w=650&q=80';
const BROKEN_IMAGE_URLS = new Set([
  'https://images.unsplash.com/photo-1609592806596-b43bada2f4c2?w=900&q=80&auto=format&fit=crop'
]);

const state = {
  catalog: loadLocalCatalog(),
  view: 'home',
  activeCategory: 'all',
  productId: null,
  productQty: 1,
  popupId: null,
  popupQty: 1,
  checkout: { name: '', phone: '', delivery: 'delivery', address: '' },
  lastOrder: null,
  cartKey: cartStorageKey(),
  cart: loadCart()
};

const $ = (id) => document.getElementById(id);
const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

function currentCustomerEmail() {
  try {
    const u = JSON.parse(localStorage.getItem('btech_user') || 'null');
    return u && u.email ? String(u.email).toLowerCase() : '';
  } catch { return ''; }
}
function cartStorageKey() {
  const email = currentCustomerEmail();
  return email ? `btech_cart_${email}` : 'btech_cart_guest';
}
function readCartKey(key) {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter(isValidCartItem) : [];
  } catch { return []; }
}
function mergeCartItems(a, b) {
  const out = [];
  [...a, ...b].forEach(item => {
    const existing = out.find(x => x.id === item.id);
    if (existing) existing.qty = Math.min(10, existing.qty + item.qty);
    else out.push({ id: item.id, qty: Math.min(10, item.qty) });
  });
  return out;
}
function loadCart() {
  const key = cartStorageKey();
  const items = readCartKey(key);
  if (items.length || key !== 'btech_cart_guest') return items;
  const legacy = readCartKey('btech_cart');
  if (legacy.length) {
    try { localStorage.setItem(key, JSON.stringify(legacy)); } catch { /* ignore */ }
    return legacy;
  }
  return [];
}
function handleAuthChange() {
  const key = cartStorageKey();
  const prevKey = state.cartKey || 'btech_cart_guest';
  if (key === prevKey) { renderCart(); updateCartCount(); return; }
  const prevItems = state.cart;
  const targetItems = readCartKey(key);
  const mergingGuest = prevKey === 'btech_cart_guest' && key !== 'btech_cart_guest';
  state.cart = mergingGuest ? mergeCartItems(prevItems, targetItems) : targetItems;
  state.cartKey = key;
  saveCart();
  if (mergingGuest) {
    try { localStorage.removeItem('btech_cart_guest'); } catch { /* ignore */ }
  }
  renderCart();
  updateCartCount();
  if (state.view === 'checkout') {
    if (!state.cart.length) goHome();
    else renderCheckoutSummary();
  }
}
function stockOf(p) {
  if (!p) return 0;
  const raw = Number(p.stock);
  if (p.stock != null && p.stock !== '' && Number.isFinite(raw)) return Math.max(0, Math.floor(raw));
  return p.inStock === false ? 0 : 10;
}
function normalizeProduct(p) {
  const stock = stockOf(p);
  const rawImage = (p && typeof p.image === 'string') ? p.image.trim() : '';
  const image = (rawImage && !BROKEN_IMAGE_URLS.has(rawImage)) ? rawImage : FALLBACK_IMAGE;
  return { ...p, image, stock, inStock: p.inStock === false ? false : stock > 0 };
}
function loadLocalCatalog() {
  try {
    const raw = localStorage.getItem('btech_catalog');
    const parsed = raw ? JSON.parse(raw) : null;
    const items = Array.isArray(parsed) && parsed.length ? parsed : PRODUCTS;
    return items.map(normalizeProduct);
  } catch { return PRODUCTS.map(normalizeProduct); }
}
function getCatalog() { return state.catalog; }
function applyStockChanges(changes) {
  if (!Array.isArray(changes) || !changes.length) return;
  const deltas = new Map();
  changes.forEach(c => {
    if (!c || c.id == null) return;
    const id = String(c.id);
    deltas.set(id, (deltas.get(id) || 0) + (Number(c.delta) || 0));
  });
  if (!deltas.size) return;
  const catalog = getCatalog().map(p => {
    if (!deltas.has(String(p.id))) return p;
    const next = Math.max(0, stockOf(p) + deltas.get(String(p.id)));
    return { ...p, stock: next, inStock: next > 0 };
  });
  setCatalog(catalog, true);
}
function setCatalog(items, persist = false) {
  if (!Array.isArray(items)) return false;
  const normalized = items.map(normalizeProduct);
  let persisted = true;
  if (persist) {
    try { localStorage.setItem('btech_catalog', JSON.stringify(normalized)); }
    catch { persisted = false; }
  }
  if (persist && !persisted) return false;
  state.catalog = normalized;
  const validIds = new Set(state.catalog.map(p => p.id));
  const nextCart = state.cart.filter(i => validIds.has(i.id));
  if (nextCart.length !== state.cart.length) {
    state.cart = nextCart;
    saveCart();
  }
  if (state.view === 'home') renderHome();
  if (state.view === 'product' && state.productId) {
    const activeProduct = getProductById(state.productId);
    if (activeProduct) renderProductDetail(activeProduct);
    else goHome();
  }
  if (state.view === 'checkout') {
    if (!state.cart.length) goHome();
    else renderCheckoutSummary();
  }
  renderCart();
  updateCartCount();
  const searchInput = $('global-search');
  if (searchInput && searchInput.value.trim()) handleSearch(searchInput.value);
  return true;
}
function loadLocalOrders() {
  try {
    const parsed = JSON.parse(localStorage.getItem('btech_orders') || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch { return []; }
}
function isValidCartItem(item) {
  return item && typeof item.id === 'string' && typeof item.qty === 'number' && item.qty > 0;
}
function saveCart() {
  const key = state.cartKey || cartStorageKey();
  try { localStorage.setItem(key, JSON.stringify(state.cart)); } catch { /* ignore */ }
}
function formatPrice(amount) {
  return 'TSh ' + Number(amount).toLocaleString('en-US');
}
function getProductById(id) { return getCatalog().find(p => p.id === id); }
function getCategoryById(id) { return CATEGORIES.find(c => c.id === id); }
function categoryLabel(id) { const c = getCategoryById(id); return c ? c.name : id; }
function cartCount() {
  return state.cart.reduce((sum, i) => sum + (getProductById(i.id) ? i.qty : 0), 0);
}
function cartSubtotal() {
  return state.cart.reduce((sum, item) => {
    const p = getProductById(item.id);
    return sum + (p ? p.price * item.qty : 0);
  }, 0);
}
function deliveryFee() {
  return state.checkout.delivery === 'delivery' ? 10000 : 0;
}
function syncBodyScroll() {
  const anyOpen = !!document.querySelector('.modal.open, .product-popup.open, .cart-drawer.open, .nav-drawer.open');
  document.body.classList.toggle('no-scroll', anyOpen);
}
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/* ============================================
   TOAST
   ============================================ */
function showToast(title, message) {
  const wrap = $('toast-wrap');
  if (!wrap) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `
    <span class="toast-icon" aria-hidden="true">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.6"/><path d="M8 12l3 3 5-6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
    </span>
    <div>
      <strong>${escapeHtml(title)}</strong>
      ${message ? `<p>${escapeHtml(message)}</p>` : ''}
    </div>
  `;
  wrap.appendChild(el);
  setTimeout(() => { el.remove(); }, 3400);
}

/* ============================================
   VIEWS / NAVIGATION
   ============================================ */
function showView(viewName, options = {}) {
  state.view = viewName;
  $$('.view').forEach(v => {
    const isActive = v.dataset.view === viewName;
    v.classList.toggle('view-active', isActive);
    v.toggleAttribute('aria-hidden', !isActive);
  });
  closeMobileMenu();
  closeSearch(false);
  if (viewName === 'home') renderHome();
  if (viewName === 'checkout') renderCheckout();
  if (options.scroll !== false) {
    window.scrollTo({ top: 0, behavior: options.instant ? 'auto' : 'smooth' });
  }
}
function goHome() { showView('home'); }

function goToProduct(id) {
  const p = getProductById(id);
  if (!p) return;
  state.productId = id;
  state.productQty = 1;
  renderProductDetail(p);
  showView('product');
}

/* ============================================
   HOME: category chips + simple product cards
   ============================================ */
function renderHomeCategories() {
  const wrap = $('home-category-grid');
  if (!wrap) return;
  const chips = [{ id: 'all', name: 'All' }, ...CATEGORIES];
  wrap.innerHTML = chips.map(c => `
    <button class="cat-chip ${state.activeCategory === c.id ? 'active' : ''}" data-category="${c.id}" type="button" role="tab" aria-selected="${state.activeCategory === c.id}">
      ${escapeHtml(c.name)}
    </button>
  `).join('');
  wrap.querySelectorAll('[data-category]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.activeCategory = btn.dataset.category;
      renderHome();
    });
  });
}

function renderHome() {
  renderHomeCategories();
  const grid = $('home-featured-grid');
  if (!grid) return;
  const all = getCatalog();
  const items = state.activeCategory === 'all'
    ? all
    : all.filter(p => p.category === state.activeCategory);
  const title = $('home-products-title');
  if (title) title.textContent = state.activeCategory === 'all' ? 'All products' : categoryLabel(state.activeCategory);
  const count = $('home-products-count');
  if (count) count.textContent = `${items.length} item${items.length === 1 ? '' : 's'}`;

  if (!items.length) {
    grid.innerHTML = '<p class="shop-empty">No products here yet.</p>';
    return;
  }
  const cardHtml = (p) => {
    const out = p.inStock === false || stockOf(p) <= 0;
    return `
    <article class="p-card" data-open-product="${p.id}" role="button" tabindex="0" aria-label="View ${escapeHtml(p.name)}">
      <div class="p-card-media">
        <img src="${escapeHtml(p.image || FALLBACK_IMAGE)}" alt="${escapeHtml(p.name)}" loading="lazy" onerror="this.onerror=null;this.src='${FALLBACK_IMAGE}'">
      </div>
      <div class="p-card-body">
        <p class="p-card-cat">${escapeHtml(categoryLabel(p.category))}</p>
        <h3 class="p-card-name">${escapeHtml(p.name)}</h3>
        ${(p.note || p.description) ? `<p class="p-card-desc">${escapeHtml(p.note || p.description)}</p>` : ''}
        <div class="p-card-row">
          <span class="p-card-price">${formatPrice(p.price)}</span>
          <button class="btn btn-primary btn-sm" data-add-cart="${p.id}" type="button" ${out ? 'disabled' : ''}>${out ? 'Out of stock' : 'Add to bag'}</button>
        </div>
      </div>
    </article>
  `;
  };
  const rows = [];
  for (let i = 0; i < items.length; i += 10) rows.push(items.slice(i, i + 10));
  grid.innerHTML = rows.map(row => `<div class="product-row">${row.map(cardHtml).join('')}</div>`).join('');

  grid.querySelectorAll('[data-open-product]').forEach(card => {
    card.addEventListener('click', (e) => {
      if (e.target.closest('[data-add-cart]')) return;
      openProductPopup(card.dataset.openProduct);
    });
    card.addEventListener('keydown', (e) => {
      if (e.target.closest('[data-add-cart]')) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openProductPopup(card.dataset.openProduct);
      }
    });
  });
  grid.querySelectorAll('[data-add-cart]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      addToCart(btn.dataset.addCart, 1);
    });
  });
}

/* ============================================
   PRODUCT DETAIL (simple)
   ============================================ */
function renderProductDetail(p) {
  const wrap = $('product-detail');
  if (!wrap || !p) return;
  const available = stockOf(p);
  const out = p.inStock === false || available <= 0;
  const maxQty = Math.max(1, Math.min(10, available));
  wrap.innerHTML = `
    <div class="pd-simple">
      <div class="pd-simple-media">
        <img src="${escapeHtml(p.image || FALLBACK_IMAGE)}" alt="${escapeHtml(p.name)}" onerror="this.onerror=null;this.src='${FALLBACK_IMAGE}'">
      </div>
      <div class="pd-simple-info">
        <p class="pd-simple-cat">${escapeHtml(categoryLabel(p.category))}</p>
        <h1 class="pd-simple-name">${escapeHtml(p.name)}</h1>
        <p class="pd-simple-price">${formatPrice(p.price)}</p>
        ${p.note ? `<p class="pd-simple-note">${escapeHtml(p.note)}</p>` : ''}
        ${out ? '<p class="pd-simple-out">Out of stock right now. Call us to check.</p>' : ''}
        <div class="pd-simple-buy">
          <div class="qty-stepper" aria-label="Quantity">
            <button class="qty-btn" id="pd-qty-minus" type="button" aria-label="Decrease quantity" ${out ? 'disabled' : ''}>−</button>
            <span class="qty-val" id="pd-qty-value">${state.productQty}</span>
            <button class="qty-btn" id="pd-qty-plus" type="button" aria-label="Increase quantity" ${out ? 'disabled' : ''}>+</button>
          </div>
          <button class="btn btn-primary btn-lg" id="pd-add-cart" type="button" ${out ? 'disabled' : ''}>${out ? 'Out of stock' : 'Add to bag'}</button>
        </div>
        <button class="btn btn-whatsapp" id="pd-share-whatsapp" type="button">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2a9.9 9.9 0 00-8.5 15l-1.1 4.1 4.2-1.1A9.9 9.9 0 1012.04 2zm0 18a8.1 8.1 0 01-4.1-1.1l-.3-.2-2.5.7.7-2.4-.2-.3a8.1 8.1 0 1114.6-4.8 8.1 8.1 0 01-8.2 8.1zm4.5-6c-.2-.1-1.4-.7-1.6-.8-.2-.1-.4-.1-.5.1l-.7.9c-.1.1-.3.2-.5.1-1.2-.5-2.2-1.5-2.7-2.7-.1-.2 0-.3.1-.4l.6-.8c.1-.2.1-.3 0-.5l-.7-1.6c-.2-.4-.4-.4-.5-.4h-.5c-.2 0-.5.1-.7.3-.6.6-.9 1.4-.6 2.3.4 1.5 1.3 2.8 2.3 3.8 1.1 1 2.4 1.7 3.8 2.1.8.2 1.6-.1 2.2-.7.2-.2.3-.5.3-.7v-.5c0-.2-.1-.3-.3-.4z"/></svg>
          Share on WhatsApp
        </button>
        <p class="pd-simple-trust">Genuine product &middot; Pay on delivery or pickup</p>
      </div>
    </div>
  `;

  const qtyVal = $('pd-qty-value');
  const setQty = (n) => {
    state.productQty = Math.max(1, Math.min(maxQty, n));
    qtyVal.textContent = String(state.productQty);
  };
  setQty(state.productQty);
  $('pd-qty-minus').addEventListener('click', () => setQty(state.productQty - 1));
  $('pd-qty-plus').addEventListener('click', () => setQty(state.productQty + 1));
  $('pd-add-cart').addEventListener('click', () => addToCart(p.id, state.productQty));
  $('pd-share-whatsapp').addEventListener('click', () => {
    const link = `${window.location.origin}${window.location.pathname}`;
    const text = `*${p.name}* — ${formatPrice(p.price)}\nFrom B-Tech Electronics: ${link}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  });
}

/* ============================================
   BAG
   ============================================ */
function addToCart(productId, qty = 1) {
  const p = getProductById(productId);
  if (!p) return;
  const available = stockOf(p);
  if (p.inStock === false || available <= 0) { showToast('Out of stock', `${p.name} is not available right now.`); return; }
  const wanted = Math.max(1, Math.floor(Number(qty) || 1));
  const maxQty = Math.min(10, available);
  const existing = state.cart.find(i => i.id === productId);
  const before = existing ? existing.qty : 0;
  const next = Math.min(maxQty, before + wanted);
  if (existing) existing.qty = next;
  else state.cart.push({ id: productId, qty: next });
  saveCart();
  updateCartCount();
  renderCart();
  if (before + wanted > maxQty) showToast('Stock limit', `Only ${maxQty} of ${p.name} available.`);
  else showToast('Added to bag', `${p.name} saved in your bag.`);
  openCart();
}
function updateCartQty(id, delta) {
  const item = state.cart.find(i => i.id === id);
  if (!item) return;
  const p = getProductById(id);
  const available = p ? stockOf(p) : 0;
  const maxQty = Math.max(0, Math.min(10, available));
  if (delta > 0 && item.qty >= maxQty) {
    showToast('Stock limit', p ? `Only ${maxQty} of ${p.name} available.` : 'No more stock available.');
    return;
  }
  item.qty += delta;
  if (item.qty <= 0 || maxQty <= 0) state.cart = state.cart.filter(i => i.id !== id);
  else item.qty = Math.min(maxQty, item.qty);
  saveCart();
  updateCartCount();
  renderCart();
  if (state.view === 'checkout') {
    if (!state.cart.length) goHome();
    else renderCheckoutSummary();
  }
}
function removeFromCart(id) {
  state.cart = state.cart.filter(i => i.id !== id);
  saveCart();
  updateCartCount();
  renderCart();
  if (state.view === 'checkout') {
    if (!state.cart.length) goHome();
    else renderCheckoutSummary();
  }
}
function updateCartCount() {
  const el = $('cart-count');
  if (!el) return;
  const n = cartCount();
  el.textContent = String(n);
  el.style.display = n > 0 ? '' : 'none';
}
function renderCart() {
  const container = $('cart-items');
  const footer = $('cart-footer');
  const totalEl = $('cart-total');
  if (!container || !footer) return;

  if (state.cart.length === 0) {
    container.innerHTML = `
      <div class="cart-empty">
        <h3 class="cart-empty-title">Your bag is empty</h3>
        <p class="cart-empty-text">Add products to save them here.</p>
        <button class="btn btn-primary" id="cart-empty-shop" type="button">Start shopping</button>
      </div>
    `;
    footer.style.display = 'none';
    const emptyBtn = container.querySelector('#cart-empty-shop');
    if (emptyBtn) emptyBtn.addEventListener('click', () => { closeCart(); goHome(); });
    return;
  }

  footer.style.display = '';
  container.innerHTML = state.cart.map(item => {
    const p = getProductById(item.id);
    if (!p) return '';
    return `
      <div class="cart-item">
        <img class="cart-item-img" src="${escapeHtml(p.image || FALLBACK_IMAGE)}" alt="${escapeHtml(p.name)}" onerror="this.onerror=null;this.src='${FALLBACK_IMAGE}'">
        <div class="cart-item-body">
          <p class="cart-item-name">${escapeHtml(p.name)}</p>
          <p class="cart-item-meta">${formatPrice(p.price)} each</p>
          <div class="cart-item-bottom">
            <div class="cart-qty" aria-label="Quantity for ${escapeHtml(p.name)}">
              <button class="cart-qty-btn" data-cart-dec="${p.id}" type="button" aria-label="Decrease quantity">−</button>
              <span class="cart-qty-val">${item.qty}</span>
              <button class="cart-qty-btn" data-cart-inc="${p.id}" type="button" aria-label="Increase quantity">+</button>
            </div>
            <span class="cart-item-price">${formatPrice(p.price * item.qty)}</span>
          </div>
          <button class="cart-item-remove" data-cart-remove="${p.id}" type="button">Remove</button>
        </div>
      </div>
    `;
  }).join('');

  if (totalEl) totalEl.textContent = formatPrice(cartSubtotal());
  container.querySelectorAll('[data-cart-dec]').forEach(btn => btn.addEventListener('click', () => updateCartQty(btn.dataset.cartDec, -1)));
  container.querySelectorAll('[data-cart-inc]').forEach(btn => btn.addEventListener('click', () => updateCartQty(btn.dataset.cartInc, 1)));
  container.querySelectorAll('[data-cart-remove]').forEach(btn => btn.addEventListener('click', () => removeFromCart(btn.dataset.cartRemove)));
}
function openCart() {
  renderCart();
  $('cart-drawer').classList.add('open');
  $('cart-drawer').setAttribute('aria-hidden', 'false');
  syncBodyScroll();
}
function closeCart() {
  $('cart-drawer').classList.remove('open');
  $('cart-drawer').setAttribute('aria-hidden', 'true');
  syncBodyScroll();
}

/* ============================================
   CHECKOUT (single simple page)
   ============================================ */
function renderCheckout() {
  if (!state.cart.length) { showToast('Your bag is empty', 'Add a product before checkout.'); goHome(); return; }
  const nameEl = $('ck-name');
  const phoneEl = $('ck-phone');
  const addrEl = $('ck-address');
  if (nameEl) { nameEl.value = state.checkout.name; nameEl.classList.remove('has-error'); }
  if (phoneEl) { phoneEl.value = state.checkout.phone; phoneEl.classList.remove('has-error'); }
  if (addrEl) { addrEl.value = state.checkout.address; addrEl.classList.remove('has-error'); }
  const radio = document.querySelector(`input[name="delivery"][value="${state.checkout.delivery}"]`);
  if (radio) radio.checked = true;
  syncDeliveryUI();
  renderCheckoutSummary();
}
function syncDeliveryUI() {
  const checked = document.querySelector('input[name="delivery"]:checked');
  state.checkout.delivery = checked && checked.value === 'pickup' ? 'pickup' : 'delivery';
  const wrap = $('delivery-address-wrap');
  if (wrap) wrap.hidden = state.checkout.delivery === 'pickup';
  renderCheckoutSummary();
}
function renderCheckoutSummary() {
  const itemsEl = $('checkout-summary-items');
  if (itemsEl) {
    itemsEl.innerHTML = state.cart.map(item => {
      const p = getProductById(item.id);
      if (!p) return '';
      return `
        <div class="summary-item">
          <span>${escapeHtml(p.name)} × ${item.qty}</span>
          <strong>${formatPrice(p.price * item.qty)}</strong>
        </div>
      `;
    }).join('');
  }
  const sub = $('summary-subtotal');
  const del = $('summary-delivery');
  const tot = $('summary-total');
  if (sub) sub.textContent = formatPrice(cartSubtotal());
  if (del) del.textContent = state.checkout.delivery === 'pickup' ? 'Free' : formatPrice(10000);
  if (tot) tot.textContent = formatPrice(cartSubtotal() + deliveryFee());
}
function handlePlaceOrder(e) {
  if (e) e.preventDefault();
  const nameEl = $('ck-name');
  const phoneEl = $('ck-phone');
  const addrEl = $('ck-address');
  const name = nameEl.value.trim();
  const phone = phoneEl.value.trim();
  const digits = phone.replace(/\D/g, '');
  const delivery = state.checkout.delivery;
  const address = delivery === 'delivery' ? addrEl.value.trim() : '';

  let firstBad = null;
  nameEl.classList.toggle('has-error', name.length < 2);
  if (name.length < 2) firstBad = firstBad || nameEl;
  const phoneBad = digits.length < 9;
  phoneEl.classList.toggle('has-error', phoneBad);
  if (phoneBad) firstBad = firstBad || phoneEl;
  const addrBad = delivery === 'delivery' && address.length < 3;
  addrEl.classList.toggle('has-error', addrBad);
  if (addrBad) firstBad = firstBad || addrEl;

  if (firstBad) {
    firstBad.focus();
    showToast('Check your details', 'Please fill in your name, phone' + (delivery === 'delivery' ? ', and delivery area.' : '.'));
    return;
  }
  if (!state.cart.length) {
    showToast('Your bag is empty', 'Add a product before placing an order.');
    goHome();
    return;
  }

  // Re-check live stock before confirming the order.
  let stockNotice = '';
  state.cart.forEach(item => {
    const p = getProductById(item.id);
    const available = p ? stockOf(p) : 0;
    if (!p || p.inStock === false || available <= 0) {
      stockNotice = stockNotice || `${p ? p.name : 'A product'} is out of stock and was removed from your bag.`;
      item.qty = 0;
    } else if (item.qty > available) {
      stockNotice = stockNotice || `Only ${available} of ${p.name} left — quantity updated.`;
      item.qty = available;
    }
  });
  if (stockNotice) {
    state.cart = state.cart.filter(i => i.qty > 0);
    saveCart();
    updateCartCount();
    renderCart();
    if (state.view === 'checkout') renderCheckoutSummary();
    showToast('Stock updated', stockNotice);
    if (!state.cart.length) goHome();
    return;
  }

  state.checkout.name = name;
  state.checkout.phone = phone;
  state.checkout.address = address;

  const items = state.cart.map(item => {
    const p = getProductById(item.id);
    return {
      productId: item.id,
      name: p ? p.name : 'Product',
      category: p ? p.category : '',
      qty: item.qty,
      price: p ? p.price : 0,
      lineTotal: p ? p.price * item.qty : 0
    };
  });
  const order = {
    id: 'BT' + Date.now().toString().slice(-7),
    name,
    phone,
    delivery,
    address,
    payment: 'cod',
    items,
    subtotal: cartSubtotal(),
    deliveryFee: deliveryFee(),
    total: cartSubtotal() + deliveryFee(),
    createdAt: new Date().toISOString()
  };
  state.lastOrder = order;

  try {
    localStorage.setItem('btech_last_order', JSON.stringify(order));
    const orders = loadLocalOrders();
    orders.unshift(order);
    localStorage.setItem('btech_orders', JSON.stringify(orders.slice(0, 100)));
  } catch { /* ignore */ }
  if (window.BTechAdmin && typeof window.BTechAdmin.refreshOrders === 'function') {
    window.BTechAdmin.refreshOrders();
  }

  state.cart = [];
  saveCart();
  updateCartCount();
  renderCart();
  applyStockChanges(items.map(it => ({ id: it.productId, delta: -it.qty })));
  renderOrderSuccess(order);
  showView('success');
}
function buildWhatsAppOrderLink(order) {
  const lines = [
    `*New order ${order.id}* — B-Tech Electronics`,
    '',
    ...order.items.map(it => `• ${it.name} × ${it.qty} — ${formatPrice(it.lineTotal)}`),
    '',
    `Total: ${formatPrice(order.total)}`,
    '',
    `Name: ${order.name}`,
    `Phone: ${order.phone}`,
    `Delivery: ${order.delivery === 'pickup' ? 'Pick up at shop' : order.address}`
  ];
  return `https://wa.me/${STORE_WHATSAPP}?text=${encodeURIComponent(lines.join('\n'))}`;
}
function renderOrderSuccess(order) {
  const recap = $('success-recap');
  if (recap) {
    recap.innerHTML = `
      <p class="success-recap-title">Order ${escapeHtml(order.id)}</p>
      ${order.items.map(it => `
        <div class="success-recap-item">
          <span>${escapeHtml(it.name)} × ${it.qty}</span>
          <strong>${formatPrice(it.lineTotal)}</strong>
        </div>
      `).join('')}
      <div class="success-recap-row"><span>Total</span><span>${formatPrice(order.total)}</span></div>
    `;
  }
  const lead = $('success-lead');
  if (lead) {
    lead.textContent = order.delivery === 'pickup'
      ? `Thank you, ${order.name.split(' ')[0]}. We'll call you on ${order.phone} when it's ready.`
      : `Thank you, ${order.name.split(' ')[0]}. We'll call you on ${order.phone} to confirm delivery.`;
  }
  const waBtn = $('success-whatsapp');
  if (waBtn) waBtn.href = buildWhatsAppOrderLink(order);
}

/* ============================================
   PRODUCT POPUP CARD (quick view, Lomi-style)
   ============================================ */
function openProductPopup(id) {
  const p = getProductById(id);
  if (!p) return;
  state.popupId = id;
  state.popupQty = 1;
  renderProductPopup(p);
  const modal = $('product-popup');
  if (!modal) return;
  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');
  syncBodyScroll();
  setTimeout(() => {
    const panel = document.querySelector('.product-popup-panel');
    if (panel) panel.focus({ preventScroll: true });
  }, 30);
}
function closeProductPopup() {
  const modal = $('product-popup');
  if (!modal) return;
  modal.classList.remove('open');
  modal.setAttribute('aria-hidden', 'true');
  state.popupId = null;
  syncBodyScroll();
}
function renderProductPopup(p) {
  const wrap = $('product-popup-body');
  if (!wrap || !p) return;
  const available = stockOf(p);
  const out = p.inStock === false || available <= 0;
  const maxQty = Math.max(1, Math.min(10, available));
  const description = p.description || p.note || '';
  wrap.innerHTML = `
    <div class="product-popup-media">
      <img src="${escapeHtml(p.image || FALLBACK_IMAGE)}" alt="${escapeHtml(p.name)}" onerror="this.onerror=null;this.src='${FALLBACK_IMAGE}'">
    </div>
    <div class="product-popup-info">
      <div class="product-popup-meta">
        <span class="product-popup-cat">${escapeHtml(categoryLabel(p.category))}</span>
        ${p.brand ? `<span class="product-popup-brand">${escapeHtml(p.brand)}</span>` : ''}
      </div>
      <h2 class="product-popup-title" id="product-popup-title">${escapeHtml(p.name)}</h2>
      <p class="product-popup-price">${formatPrice(p.price)}</p>
      ${out ? '<p class="product-popup-out">Out of stock right now. Call us to check.</p>' : ''}
      ${description ? `<p class="product-popup-desc">${escapeHtml(description)}</p>` : ''}
      <div class="product-popup-buy">
        <div class="qty-stepper" aria-label="Quantity">
          <button class="qty-btn" id="popup-qty-minus" type="button" aria-label="Decrease quantity" ${out ? 'disabled' : ''}>−</button>
          <span class="qty-val" id="popup-qty-value">${state.popupQty}</span>
          <button class="qty-btn" id="popup-qty-plus" type="button" aria-label="Increase quantity" ${out ? 'disabled' : ''}>+</button>
        </div>
        <button class="btn btn-primary btn-lg" id="popup-add-cart" type="button" ${out ? 'disabled' : ''}>${out ? 'Out of stock' : 'Add to bag'}</button>
      </div>
      <button class="btn btn-whatsapp product-popup-share" id="popup-share-whatsapp" type="button">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2a9.9 9.9 0 00-8.5 15l-1.1 4.1 4.2-1.1A9.9 9.9 0 1012.04 2zm0 18a8.1 8.1 0 01-4.1-1.1l-.3-.2-2.5.7.7-2.4-.2-.3a8.1 8.1 0 1114.6-4.8 8.1 8.1 0 01-8.2 8.1zm4.5-6c-.2-.1-1.4-.7-1.6-.8-.2-.1-.4-.1-.5.1l-.7.9c-.1.1-.3.2-.5.1-1.2-.5-2.2-1.5-2.7-2.7-.1-.2 0-.3.1-.4l.6-.8c.1-.2.1-.3 0-.5l-.7-1.6c-.2-.4-.4-.4-.5-.4h-.5c-.2 0-.5.1-.7.3-.6.6-.9 1.4-.6 2.3.4 1.5 1.3 2.8 2.3 3.8 1.1 1 2.4 1.7 3.8 2.1.8.2 1.6-.1 2.2-.7.2-.2.3-.5.3-.7v-.5c0-.2-.1-.3-.3-.4z"/></svg>
        Share on WhatsApp
      </button>
    </div>
  `;

  const qtyVal = $('popup-qty-value');
  const setQty = (n) => {
    state.popupQty = Math.max(1, Math.min(maxQty, n));
    qtyVal.textContent = String(state.popupQty);
  };
  setQty(state.popupQty);
  $('popup-qty-minus').addEventListener('click', () => setQty(state.popupQty - 1));
  $('popup-qty-plus').addEventListener('click', () => setQty(state.popupQty + 1));
  $('popup-add-cart').addEventListener('click', () => {
    const qty = state.popupQty;
    closeProductPopup();
    addToCart(p.id, qty);
  });
  $('popup-share-whatsapp').addEventListener('click', () => {
    const link = `${window.location.origin}${window.location.pathname}`;
    const text = `*${p.name}* — ${formatPrice(p.price)}\nFrom B-Tech Electronics: ${link}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  });
}

/* ============================================
   SEARCH
   ============================================ */
function openSearch() {
  $('search-panel').classList.add('open');
  $('search-panel').setAttribute('aria-hidden', 'false');
  $('search-toggle').setAttribute('aria-expanded', 'true');
  setTimeout(() => $('global-search').focus(), 50);
  handleSearch($('global-search').value);
}
function closeSearch(clear = true) {
  const panel = $('search-panel');
  if (!panel) return;
  panel.classList.remove('open');
  panel.setAttribute('aria-hidden', 'true');
  $('search-toggle').setAttribute('aria-expanded', 'false');
  if (clear) {
    $('global-search').value = '';
    $('search-results').innerHTML = '';
  }
}
function handleSearch(query) {
  const q = query.trim().toLowerCase();
  const container = $('search-results');
  if (!container) return;
  if (!q) { container.innerHTML = ''; return; }
  const matches = getCatalog().filter(p => {
    const hay = `${p.name} ${p.brand || ''} ${p.note || ''} ${categoryLabel(p.category)}`.toLowerCase();
    return hay.includes(q);
  }).slice(0, 8);
  if (!matches.length) {
    container.innerHTML = `<div class="search-empty"><strong>No results for "${escapeHtml(query)}"</strong>Try "TV", "phone", or "fridge".</div>`;
    return;
  }
  container.innerHTML = matches.map(p => `
    <button class="search-result-item" data-search-product="${p.id}" type="button">
      <img class="search-result-thumb" src="${escapeHtml(p.image || FALLBACK_IMAGE)}" alt="" onerror="this.onerror=null;this.src='${FALLBACK_IMAGE}'">
      <span style="min-width:0;">
        <span class="search-result-name">${escapeHtml(p.name)}</span>
        <span class="search-result-meta">${escapeHtml(categoryLabel(p.category))}</span>
      </span>
      <span class="search-result-price">${formatPrice(p.price)}</span>
    </button>
  `).join('');
  container.querySelectorAll('[data-search-product]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.searchProduct;
      closeSearch();
      openProductPopup(id);
    });
  });
}

/* ============================================
   MOBILE MENU
   ============================================ */
function openMobileMenu() {
  $('nav-drawer').classList.add('open');
  $('nav-drawer').setAttribute('aria-hidden', 'false');
  $('nav-drawer-backdrop').classList.add('open');
  $('menu-toggle').setAttribute('aria-expanded', 'true');
  syncBodyScroll();
}
function closeMobileMenu() {
  const drawer = $('nav-drawer');
  if (!drawer) return;
  drawer.classList.remove('open');
  drawer.setAttribute('aria-hidden', 'true');
  $('nav-drawer-backdrop').classList.remove('open');
  $('menu-toggle').setAttribute('aria-expanded', 'false');
  syncBodyScroll();
}
function toggleMobileMenu() {
  if ($('nav-drawer').classList.contains('open')) closeMobileMenu(); else openMobileMenu();
}

/* ============================================
   THEME
   ============================================ */
function applyTheme(theme) {
  const next = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', next);
  const btn = $('theme-toggle');
  if (btn) {
    const isDark = next === 'dark';
    btn.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
    btn.setAttribute('title', isDark ? 'Switch to light mode' : 'Switch to dark mode');
    btn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
  }
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', next === 'dark' ? '#0d1a17' : '#c45444');
}
function loadTheme() {
  try {
    const saved = localStorage.getItem('btech_theme');
    if (saved === 'dark' || saved === 'light') return saved;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  } catch { return 'light'; }
}
function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  const next = current === 'dark' ? 'light' : 'dark';
  applyTheme(next);
  try { localStorage.setItem('btech_theme', next); } catch { /* ignore */ }
}

/* ============================================
   EVENTS
   ============================================ */
function bindEvents() {
  // Header
  $$('.brand[data-route]').forEach(el => {
    el.addEventListener('click', (e) => { e.preventDefault(); goHome(); });
  });
  const heroShopAll = $('hero-shop-all');
  if (heroShopAll) {
    heroShopAll.addEventListener('click', () => {
      state.activeCategory = 'all';
      renderHome();
      const target = document.querySelector('.products-head');
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }
  $('search-toggle').addEventListener('click', () => {
    if ($('search-panel').classList.contains('open')) closeSearch(); else openSearch();
  });
  $('search-close').addEventListener('click', () => closeSearch());
  $('global-search').addEventListener('input', (e) => handleSearch(e.target.value));
  $('cart-trigger').addEventListener('click', openCart);
  $('menu-toggle').addEventListener('click', toggleMobileMenu);

  // Drawer
  $('nav-drawer-close').addEventListener('click', closeMobileMenu);
  $('nav-drawer-backdrop').addEventListener('click', closeMobileMenu);
  $$('.nav-drawer-link').forEach(btn => {
    btn.addEventListener('click', () => {
      closeMobileMenu();
      handleRoute(btn.dataset.route);
    });
  });
  $('nav-drawer-admin').addEventListener('click', () => {
    closeMobileMenu();
    if (window.BTechAdmin) window.BTechAdmin.openLogin();
  });

  // Product popup
  $('product-popup-close').addEventListener('click', closeProductPopup);
  $('product-popup-overlay').addEventListener('click', closeProductPopup);

  // Bag drawer
  $('cart-close').addEventListener('click', closeCart);
  $('cart-overlay').addEventListener('click', closeCart);
  $('cart-continue-btn').addEventListener('click', () => { closeCart(); goHome(); });
  $('cart-checkout-btn').addEventListener('click', () => {
    if (!state.cart.length) { showToast('Your bag is empty', 'Add a product first.'); return; }
    closeCart();
    showView('checkout');
  });

  // Product
  $('product-back-btn').addEventListener('click', goHome);

  // Checkout
  $('checkout-back-btn').addEventListener('click', () => {
    showView('home');
    if (state.cart.length) openCart();
  });
  $('checkout-form').addEventListener('submit', handlePlaceOrder);
  document.querySelectorAll('input[name="delivery"]').forEach(r => r.addEventListener('change', syncDeliveryUI));
  $('ck-name').addEventListener('input', (e) => e.target.classList.remove('has-error'));
  $('ck-phone').addEventListener('input', (e) => e.target.classList.remove('has-error'));
  $('ck-address').addEventListener('input', (e) => e.target.classList.remove('has-error'));

  // Success
  $('success-continue').addEventListener('click', goHome);

  // Keyboard
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if ($('product-popup').classList.contains('open')) closeProductPopup();
    else if ($('cart-drawer').classList.contains('open')) closeCart();
    else if ($('nav-drawer').classList.contains('open')) closeMobileMenu();
    else if ($('search-panel').classList.contains('open')) closeSearch();
  });
}

function handleRoute(route) {
  if (route === 'support') showView('support');
  else if (route === 'about') showView('support');
  else goHome();
}

/* ============================================
   KEYBOARD / VISUAL VIEWPORT UX
   ============================================ */
function initKeyboardViewport() {
  const root = document.documentElement;
  const vv = window.visualViewport;
  let maxH = window.innerHeight || 0;
  let scrollTimer = null;

  const isTextField = (el) => {
    if (!el || el.disabled || el.readOnly) return false;
    const tag = String(el.tagName || '').toLowerCase();
    if (tag === 'textarea' || tag === 'select') return true;
    if (tag !== 'input') return false;
    const type = String(el.type || 'text').toLowerCase();
    return !['checkbox', 'radio', 'button', 'submit', 'reset', 'file', 'hidden', 'range', 'color'].includes(type);
  };

  const update = () => {
    const height = vv ? vv.height : (window.innerHeight || 0);
    const offsetTop = vv ? vv.offsetTop : 0;
    if (height > maxH) maxH = height;
    const kbLikelyOpen = vv
      ? ((window.innerHeight - height) > 120 || (maxH - height) > 140)
      : false;
    root.style.setProperty('--vvh', `${Math.round(height)}px`);
    root.style.setProperty('--vv-top', `${Math.round(offsetTop)}px`);
    root.classList.toggle('kb-open', kbLikelyOpen && isTextField(document.activeElement));
  };

  const alignFocused = (target) => {
    if (!isTextField(target)) return;
    if (scrollTimer) clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => {
      update();
      const id = target.id || '';
      if (id === 'global-search') {
        const panel = $('search-panel');
        if (panel && panel.scrollIntoView) panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        return;
      }
      if (id === 'as-product-search') {
        const modalPanel = target.closest && target.closest('.modal-panel');
        if (modalPanel) modalPanel.scrollTop = 0;
        return;
      }
      if (target.scrollIntoView) {
        try { target.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' }); }
        catch { target.scrollIntoView(false); }
      }
    }, 180);
  };

  update();
  if (vv) {
    vv.addEventListener('resize', () => {
      update();
      if (isTextField(document.activeElement)) alignFocused(document.activeElement);
    });
    vv.addEventListener('scroll', update);
  }
  window.addEventListener('resize', () => {
    if (!vv || !root.classList.contains('kb-open')) maxH = window.innerHeight || maxH;
    update();
  });
  window.addEventListener('orientationchange', () => {
    setTimeout(() => { maxH = window.innerHeight || 0; update(); }, 250);
  });
  document.addEventListener('focusin', (e) => alignFocused(e.target));
  document.addEventListener('focusout', () => {
    setTimeout(update, 120);
  });
}

/* ============================================
   INIT
   ============================================ */
function init() {
  const yearEl = $('footer-year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  applyTheme(loadTheme());
  $('theme-toggle').addEventListener('click', toggleTheme);

  renderHome();
  renderCart();
  updateCartCount();
  bindEvents();
  initKeyboardViewport();
  showView('home', { instant: true, scroll: false });
}

window.BTechStore = {
  getCatalog,
  setCatalog,
  adjustStock: applyStockChanges,
  stockOf,
  getCategories: () => CATEGORIES,
  getOrders: loadLocalOrders,
  showToast,
  formatPrice,
  escapeHtml,
  showView: (view) => showView(view),
  closeMobileMenu,
  renderGuide: () => {},
  handleAuthChange,
  getCart: () => state.cart.map(i => ({ ...i })),
  currentUser: () => {
    try {
      const u = JSON.parse(localStorage.getItem('btech_user') || 'null');
      return u && u.email ? u : null;
    } catch { return null; }
  }
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

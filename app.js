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
    description: 'Smartphones, tablets, and mobile devices for everyday life.',
    icon: 'phone',
    needQuestion: 'What do you mainly need a phone or tablet for?',
    needLead: 'Pick the option that sounds closest. This helps us show the right choices.',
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
    description: 'Laptops and computers for home, school, and office.',
    icon: 'laptop',
    needQuestion: 'What will you use the computer for?',
    needLead: "We'll narrow it down so you don't have to compare too many.",
    needs: [
      { id: 'school', label: 'School or home use', desc: 'For learning, browsing, and everyday tasks.', icon: 'book' },
      { id: 'work', label: 'Office & business', desc: 'For documents, email, and reliable work.', icon: 'briefcase' },
      { id: 'all', label: 'Show me all options', desc: 'I want to see everything available.', icon: 'grid' }
    ]
  },
  {
    id: 'tv',
    name: 'TVs & Audio',
    description: 'Televisions, speakers, and sound systems for your home.',
    icon: 'tv',
    needQuestion: 'What are you looking for?',
    needLead: 'Choose one option and we\'ll show you the best matches.',
    needs: [
      { id: 'tv', label: 'A television', desc: 'For movies, news, and family time.', icon: 'tv' },
      { id: 'audio', label: 'Speakers or sound', desc: 'For music and better sound at home.', icon: 'speaker' },
      { id: 'all', label: 'Show me all options', desc: 'I want to browse everything.', icon: 'grid' }
    ]
  },
  {
    id: 'appliances',
    name: 'Home Appliances',
    description: 'Fridges, cookers, fans, and other home essentials.',
    icon: 'fridge',
    needQuestion: 'What do you need for your home?',
    needLead: 'Pick a type of appliance to see suitable options.',
    needs: [
      { id: 'kitchen', label: 'Kitchen appliances', desc: 'Fridges, microwaves, kettles, cookers.', icon: 'kitchen' },
      { id: 'cooling', label: 'Cooling & comfort', desc: 'Fans and air comfort for your space.', icon: 'fan' },
      { id: 'all', label: 'Show me all options', desc: 'I want to browse everything.', icon: 'grid' }
    ]
  },
  {
    id: 'accessories',
    name: 'Accessories',
    description: 'Chargers, cables, headphones, and useful extras.',
    icon: 'plug',
    needQuestion: 'What kind of accessory do you need?',
    needLead: 'Small things that make a big difference.',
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
    image: 'https://images.unsplash.com/photo-1609592806596-b43bada2f4c2?w=900&q=80&auto=format&fit=crop',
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
   STATE
   ============================================ */
const state = {
  catalog: loadLocalCatalog(),
  view: 'home',
  guide: {
    step: 'category', // category | need | products
    categoryId: null,
    needId: null,
    filters: {
      price: 'any',
      brand: 'any'
    },
    sort: 'recommended',
    visible: 24
  },
  density: loadDensity(),
  product: {
    id: null,
    qty: 1
  },
  checkout: {
    step: 1,
    name: '',
    phone: '',
    delivery: 'delivery',
    address: '',
    payment: 'cod'
  },
  lastOrder: null,
  cart: loadCart()
};

const $ = (id) => document.getElementById(id);
const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

const PRODUCT_PAGE = 24;

function loadCart() {
  try {
    const raw = localStorage.getItem('btech_cart');
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter(isValidCartItem) : [];
  } catch {
    return [];
  }
}
function loadLocalCatalog() {
  try {
    const raw = localStorage.getItem('btech_catalog');
    const parsed = raw ? JSON.parse(raw) : null;
    return Array.isArray(parsed) && parsed.length ? parsed : PRODUCTS;
  } catch {
    return PRODUCTS;
  }
}
function getCatalog() { return state.catalog; }
function setCatalog(items, persist = false) {
  if (!Array.isArray(items)) return;
  state.catalog = items;
  if (persist) {
    try { localStorage.setItem('btech_catalog', JSON.stringify(items)); } catch { /* ignore */ }
  }
  renderHome();
  renderCart();
  updateCartCount();
  if (state.view === 'guide') renderGuide();
  if (state.view === 'product' && state.product.id) renderProductDetail(getProductById(state.product.id));
  if (state.view === 'search') handleSearch($('global-search').value);
}
function loadLocalOrders() {
  try {
    const parsed = JSON.parse(localStorage.getItem('btech_orders') || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
function loadDensity() {
  try {
    return localStorage.getItem('btech_density') === 'comfortable' ? 'comfortable' : 'compact';
  } catch {
    return 'compact';
  }
}
function applyDensity() {
  document.body.dataset.density = state.density;
  const label = $('density-label');
  if (label) label.textContent = state.density === 'compact' ? 'Compact' : 'Comfort';
  const btn = $('density-toggle');
  if (btn) btn.setAttribute('aria-label', state.density === 'compact' ? 'Switch to comfort view' : 'Switch to compact view');
}
function openFilters() {
  $('filters-panel').classList.add('open');
  $('filters-backdrop').classList.add('open');
  $('filters-toggle').setAttribute('aria-expanded', 'true');
  document.body.classList.add('no-scroll');
}
function closeFilters() {
  $('filters-panel').classList.remove('open');
  $('filters-backdrop').classList.remove('open');
  $('filters-toggle').setAttribute('aria-expanded', 'false');
  document.body.classList.remove('no-scroll');
}
function isValidCartItem(item) {
  return item && typeof item.id === 'string' && typeof item.qty === 'number' && item.qty > 0;
}
function saveCart() {
  try { localStorage.setItem('btech_cart', JSON.stringify(state.cart)); } catch { /* ignore */ }
}
function formatPrice(amount) {
  return 'TSh ' + Number(amount).toLocaleString('en-US');
}
function getProductById(id) { return getCatalog().find(p => p.id === id); }
function getCategoryById(id) { return CATEGORIES.find(c => c.id === id); }
function cartCount() { return state.cart.reduce((sum, i) => sum + i.qty, 0); }
function cartSubtotal() {
  return state.cart.reduce((sum, item) => {
    const p = getProductById(item.id);
    return sum + (p ? p.price * item.qty : 0);
  }, 0);
}
function deliveryFee() {
  return state.checkout.delivery === 'delivery' ? 10000 : 0;
}
function cartTotal() { return cartSubtotal() + (state.view === 'checkout' || state.view === 'success' ? deliveryFee() : 0); }
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/* ============================================
   ICONS (inline SVG snippets)
   ============================================ */
const ICONS = {
  phone: '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="7" y="3" width="10" height="18" rx="2.2" stroke="currentColor" stroke-width="1.7"/><path d="M10 17h4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
  laptop: '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="4" y="5" width="16" height="11" rx="1.8" stroke="currentColor" stroke-width="1.7"/><path d="M2 19h20" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
  tv: '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3" y="5" width="18" height="12" rx="2" stroke="currentColor" stroke-width="1.7"/><path d="M8 20h8" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
  fridge: '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="6" y="3" width="12" height="18" rx="2" stroke="currentColor" stroke-width="1.7"/><path d="M6 10h12M10 7v1m0 5v2" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
  plug: '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M9 3v4m6-4v4M8 7h8v3a4 4 0 01-4 4h0a4 4 0 01-4-4V7zm4 7v4m-3 3h6" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
  chat: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
  briefcase: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3" y="7" width="18" height="13" rx="2" stroke="currentColor" stroke-width="1.7"/><path d="M8 7V5h8v2M3 12h18" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
  camera: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z" stroke="currentColor" stroke-width="1.7"/><circle cx="12" cy="13" r="4" stroke="currentColor" stroke-width="1.7"/></svg>',
  grid: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>',
  book: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 016.5 17H20" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z" stroke="currentColor" stroke-width="1.7"/></svg>',
  speaker: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="6" y="3" width="12" height="18" rx="2.5" stroke="currentColor" stroke-width="1.7"/><circle cx="12" cy="14" r="3" stroke="currentColor" stroke-width="1.7"/><circle cx="12" cy="7.5" r="1" fill="currentColor"/></svg>',
  kitchen: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 3h12v7a6 6 0 01-12 0V3zM9 21h6M12 16v5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
  fan: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 12c2-3 6-4 7-2s-2 5-5 5c-3 2-4 6-6 5s-1-5 2-7c-2-3-2-7 0-8s4 2 2 7z" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/></svg>',
  bolt: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M13 2L4 14h7l-1 8 10-12h-7z" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  headphones: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 13v5a2 2 0 002 2h1v-7H6a2 2 0 00-2 2zm16 0v5a2 2 0 01-2 2h-1v-7h1a2 2 0 012 2zM4 13a8 8 0 0116 0" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
  arrow: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 12h14m-6-5 5 5-5 5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  check: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M20 6L9 17l-5-5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  eye: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="12" r="3" stroke="currentColor" stroke-width="1.6"/></svg>'
};
function icon(name) { return ICONS[name] || ICONS.grid; }

/* ============================================
   ROUTING / VIEWS
   ============================================ */
function showView(viewName, options = {}) {
  state.view = viewName;
  $$('.view').forEach(v => {
    const isActive = v.dataset.view === viewName;
    v.classList.toggle('view-active', isActive);
    v.toggleAttribute('aria-hidden', !isActive);
  });

  // Update nav active state
  $$('.nav-link').forEach(btn => {
    const route = btn.dataset.route;
    const isGuide = viewName === 'guide' || viewName === 'product';
    const active = route === viewName || (route === 'guide' && isGuide);
    btn.classList.toggle('active', active);
  });

  closeMobileMenu();
  closeSearch(false);
  if (options.scroll !== false) {
    window.scrollTo({ top: 0, behavior: options.instant ? 'auto' : 'smooth' });
  }
}

function goHome() {
  showView('home');
}

function goToGuide(categoryId = null, needId = null) {
  state.guide.categoryId = categoryId;
  state.guide.needId = needId;
  state.guide.filters = { price: 'any', brand: 'any' };
  state.guide.sort = 'recommended';
  const sortSel = $('sort-select');
  if (sortSel) sortSel.value = 'recommended';
  resetPriceRadios();

  if (!categoryId) {
    state.guide.step = 'category';
  } else if (!needId) {
    state.guide.step = 'need';
  } else {
    state.guide.step = 'products';
  }
  renderGuide();
  showView('guide');
}

function goToProduct(productId, options = {}) {
  const product = getProductById(productId);
  if (!product) return;
  state.product.id = productId;
  state.product.qty = 1;
  // Keep guide context aligned so "Back to products" feels natural.
  if (product.category) {
    if (state.guide.categoryId !== product.category) {
      state.guide.categoryId = product.category;
      state.guide.needId = null;
    }
  }
  renderProductDetail(product);
  showView('product', options);
}

function goToCheckout() {
  if (state.cart.length === 0) {
    showToast('Your cart is empty', 'Add a product first, then come back to checkout.');
    openCart();
    return;
  }
  state.checkout.step = 1;
  renderCheckout();
  showView('checkout');
  closeCart();
}

function goToSupport() { showView('support'); }
function goToAbout() { showView('about'); }

/* ============================================
   RENDER: HOME
   ============================================ */
function renderHome() {
  renderHomeCategories();
  renderHomeFeatured();
}

function renderHomeCategories() {
  const grid = $('home-category-grid');
  grid.innerHTML = CATEGORIES.map(cat => `
    <button class="category-card" data-category="${cat.id}" aria-label="Browse ${escapeHtml(cat.name)}">
      <div class="category-icon">${icon(cat.icon)}</div>
      <div class="category-name">${escapeHtml(cat.name)}</div>
      <p class="category-desc">${escapeHtml(cat.description)}</p>
      <span class="category-cta">
        <span>Shop now</span>
        ${ICONS.arrow}
      </span>
    </button>
  `).join('');

  grid.querySelectorAll('[data-category]').forEach(btn => {
    btn.addEventListener('click', () => {
      goToGuide(btn.dataset.category, null);
    });
  });
}

function renderHomeFeatured() {
  const grid = $('home-featured-grid');
  const featuredIds = ['p-sam-tv-43', 'p-sam-a15', 'p-hp-15', 'p-powerbank'];
  const items = featuredIds.map(getProductById).filter(Boolean);
  grid.innerHTML = items.map(productCardHTML).join('');
  bindProductCardEvents(grid);
}

/* ============================================
   RENDER: GUIDE (branching flow)
   ============================================ */
function renderGuide() {
  const { step, categoryId, needId } = state.guide;
  const cat = getCategoryById(categoryId);

  // Show/hide steps
  $('guide-step-category').hidden = step !== 'category';
  $('guide-step-need').hidden = step !== 'need';
  $('guide-step-products').hidden = step !== 'products';

  // Progress
  const stepNum = step === 'category' ? 1 : step === 'need' ? 2 : 3;
  const stepNames = { category: 'What do you need?', need: 'Narrow it down', products: 'Pick a product' };
  $('guide-step-label').textContent = `Step ${stepNum} of 3`;
  $('guide-step-name').textContent = stepNames[step];
  $('guide-progress-bar').style.width = stepNum === 1 ? '33%' : stepNum === 2 ? '66%' : '100%';

  // Back label
  $('guide-back-label').textContent = step === 'category' ? 'Back to home' : 'Back';

  if (step === 'category') {
    renderGuideCategories();
  } else if (step === 'need') {
    renderGuideNeeds(cat);
  } else if (step === 'products') {
    renderGuideProducts(cat);
  }
}

function renderGuideCategories() {
  const grid = $('guide-category-grid');
  grid.innerHTML = CATEGORIES.map(cat => `
    <button class="category-card" data-category="${cat.id}" aria-label="Choose ${escapeHtml(cat.name)}">
      <div class="category-icon">${icon(cat.icon)}</div>
      <div style="min-width:0; flex:1;">
        <div class="category-name">${escapeHtml(cat.name)}</div>
        <p class="category-desc">${escapeHtml(cat.description)}</p>
      </div>
      <span class="category-cta">
        <span>Choose</span>
        ${ICONS.arrow}
      </span>
    </button>
  `).join('');

  grid.querySelectorAll('[data-category]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.guide.categoryId = btn.dataset.category;
      state.guide.needId = null;
      state.guide.step = 'need';
      renderGuide();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });
}

function renderGuideNeeds(cat) {
  if (!cat) { goToGuide(null); return; }
  $('need-title').textContent = cat.needQuestion || 'What do you need?';
  $('need-lead').textContent = cat.needLead || 'Pick the closest option.';

  const grid = $('guide-need-grid');
  grid.innerHTML = cat.needs.map(need => `
    <button class="need-card" data-need="${need.id}">
      <div class="need-icon">${icon(need.icon)}</div>
      <div style="min-width:0; flex:1;">
        <div class="need-title">${escapeHtml(need.label)}</div>
        <div class="need-desc">${escapeHtml(need.desc)}</div>
      </div>
      <span class="need-arrow">${ICONS.arrow}</span>
    </button>
  `).join('');

  grid.querySelectorAll('[data-need]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.guide.needId = btn.dataset.need;
      state.guide.step = 'products';
      state.guide.filters = { price: 'any', brand: 'any' };
      resetPriceRadios();
      renderGuide();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });
}

function renderGuideProducts(cat) {
  if (!cat) { goToGuide(null); return; }

  // Selection pill
  const need = cat.needs.find(n => n.id === state.guide.needId);
  $('guide-selection-text').textContent = `${cat.name}${need && need.id !== 'all' ? ' · ' + need.label : ''}`;
  $('products-title').textContent = need && need.id !== 'all'
    ? `Good options for ${need.label.toLowerCase()}`
    : `${cat.name}`;
  $('products-lead').textContent = 'Step 3 of 4 · Tap one to view.';

  // Build brand options from available products in this branch
  renderBrandFilters(cat);

  // Apply and render
  applyProductFilters();
}

function renderBrandFilters(cat) {
  const needId = state.guide.needId;
  let pool = getCatalog().filter(p => p.category === cat.id);
  if (needId && needId !== 'all') {
    pool = pool.filter(p => p.subcategory === needId || p.subcategory === 'all');
  }
  const brands = Array.from(new Set(pool.map(p => p.brand))).sort();
  const container = $('filter-brand-options');
  const current = state.guide.filters.brand;

  let html = `
    <label class="filter-option">
      <input type="radio" name="brand" value="any" ${current === 'any' ? 'checked' : ''}>
      <span class="filter-radio"></span>
      <span class="filter-option-label">Any brand</span>
    </label>
  `;
  html += brands.map(b => `
    <label class="filter-option">
      <input type="radio" name="brand" value="${escapeHtml(b)}" ${current === b ? 'checked' : ''}>
      <span class="filter-radio"></span>
      <span class="filter-option-label">${escapeHtml(b)}</span>
    </label>
  `).join('');
  container.innerHTML = html;

  container.querySelectorAll('input[name="brand"]').forEach(input => {
    input.addEventListener('change', () => {
      state.guide.filters.brand = input.value;
      applyProductFilters();
    });
  });
}

function getFilteredProducts() {
  const { categoryId, needId, filters, sort } = state.guide;
  let items = getCatalog().filter(p => p.category === categoryId);

  if (needId && needId !== 'all') {
    items = items.filter(p => p.subcategory === needId || p.subcategory === 'all');
  }

  // price filter
  switch (filters.price) {
    case 'under-200': items = items.filter(p => p.price < 200000); break;
    case '200-500': items = items.filter(p => p.price >= 200000 && p.price <= 500000); break;
    case '500-1000': items = items.filter(p => p.price > 500000 && p.price <= 1000000); break;
    case 'over-1000': items = items.filter(p => p.price > 1000000); break;
  }

  // brand filter
  if (filters.brand && filters.brand !== 'any') {
    items = items.filter(p => p.brand === filters.brand);
  }

  // sort
  switch (sort) {
    case 'price-low': items.sort((a, b) => a.price - b.price); break;
    case 'price-high': items.sort((a, b) => b.price - a.price); break;
    case 'name': items.sort((a, b) => a.name.localeCompare(b.name)); break;
    default:
      // recommended: in-stock first, then by badge presence, then price mid
      items.sort((a, b) => (b.badge ? 1 : 0) - (a.badge ? 1 : 0));
  }

  return items;
}

function applyProductFilters() {
  state.guide.visible = PRODUCT_PAGE;
  renderProductGrid(getFilteredProducts());
  renderActiveFilterChips();
}

function renderProductGrid(items, append = false) {
  const grid = $('product-grid');
  const empty = $('empty-state');
  const more = $('products-more');
  const count = $('products-count');

  count.textContent = items.length === 1 ? '1 product' : `${items.length} products`;

  if (items.length === 0) {
    grid.innerHTML = '';
    empty.hidden = false;
    more.hidden = true;
    more.innerHTML = '';
    return;
  }

  empty.hidden = true;
  const start = append ? Math.max(0, state.guide.visible - PRODUCT_PAGE) : 0;
  const shownCount = Math.min(items.length, state.guide.visible);
  const chunk = items.slice(start, shownCount);

  if (append) {
    const temp = document.createElement('div');
    temp.innerHTML = chunk.map(productCardHTML).join('');
    bindProductCardEvents(temp);
    while (temp.firstChild) grid.appendChild(temp.firstChild);
  } else {
    grid.innerHTML = chunk.map(productCardHTML).join('');
    bindProductCardEvents(grid);
  }

  const remaining = items.length - shownCount;
  if (remaining > 0) {
    more.hidden = false;
    more.innerHTML = `
      <button class="products-more-btn" id="products-more-btn" type="button">Show more products</button>
      <p class="products-more-meta">Showing ${shownCount} of ${items.length} · ${remaining} more available</p>
    `;
    $('products-more-btn').addEventListener('click', () => {
      state.guide.visible += PRODUCT_PAGE;
      renderProductGrid(items, true);
    });
  } else {
    more.hidden = true;
    more.innerHTML = '';
  }
}

function renderActiveFilterChips() {
  const container = $('active-filters');
  const chips = [];
  const { price, brand } = state.guide.filters;

  const priceLabels = {
    'under-200': 'Under TSh 200,000',
    '200-500': 'TSh 200,000 - 500,000',
    '500-1000': 'TSh 500,000 - 1,000,000',
    'over-1000': 'Above TSh 1,000,000'
  };

  if (price && price !== 'any') {
    chips.push(`<span class="filter-chip">Price: ${escapeHtml(priceLabels[price] || price)} <button type="button" data-clear-filter="price" aria-label="Remove price filter">&times;</button></span>`);
  }
  if (brand && brand !== 'any') {
    chips.push(`<span class="filter-chip">Brand: ${escapeHtml(brand)} <button type="button" data-clear-filter="brand" aria-label="Remove brand filter">&times;</button></span>`);
  }

  container.innerHTML = chips.join('');
  container.querySelectorAll('[data-clear-filter]').forEach(btn => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.clearFilter;
      if (key === 'price') {
        state.guide.filters.price = 'any';
        resetPriceRadios();
      } else if (key === 'brand') {
        state.guide.filters.brand = 'any';
      }
      renderGuideProducts(getCategoryById(state.guide.categoryId));
    });
  });
}

function resetPriceRadios() {
  $$('input[name="price"]').forEach(r => { r.checked = r.value === 'any'; });
}

function clearAllFilters() {
  state.guide.filters = { price: 'any', brand: 'any' };
  resetPriceRadios();
  renderGuideProducts(getCategoryById(state.guide.categoryId));
}

/* ============================================
   PRODUCT CARD
   ============================================ */
function productCardHTML(p) {
  const badge = p.badge
    ? `<span class="product-badge ${p.badgeClass || ''}">${escapeHtml(p.badge)}</span>`
    : '';
  return `
    <article class="product-card" data-product-id="${p.id}" tabindex="0" role="button" aria-label="View ${escapeHtml(p.name)}">
      <div class="product-media">
        ${badge}
        <img src="${p.image}" alt="${escapeHtml(p.name)}" loading="lazy">
      </div>
      <div class="product-body">
        <p class="product-category">${escapeHtml(categoryLabel(p.category))}</p>
        <h3 class="product-name">${escapeHtml(p.name)}</h3>
        <p class="product-note">${escapeHtml(p.note)}</p>
        <div class="product-meta-row">
          <span class="product-price">${formatPrice(p.price)}</span>
          <span class="product-stock">${p.inStock === false || (typeof p.stock === 'number' && p.stock <= 0) ? 'Out of stock' : 'In stock'}</span>
        </div>
        <div class="product-actions">
          <button class="btn btn-primary btn-add-cart" data-add-cart="${p.id}">Add to cart</button>
          <button class="btn-quick" data-quick-view="${p.id}" aria-label="Quick view ${escapeHtml(p.name)}">${ICONS.eye}</button>
        </div>
      </div>
    </article>
  `;
}

function categoryLabel(id) {
  const c = getCategoryById(id);
  return c ? c.name : id;
}

function bindProductCardEvents(container) {
  // Card click (open detail) - but ignore clicks on buttons
  container.querySelectorAll('[data-product-id]').forEach(card => {
    const open = () => goToProduct(card.dataset.productId);
    card.addEventListener('click', (e) => {
      if (e.target.closest('[data-add-cart]') || e.target.closest('[data-quick-view]')) return;
      open();
    });
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        if (e.target.closest('[data-add-cart]') || e.target.closest('[data-quick-view]')) return;
        e.preventDefault();
        open();
      }
    });
  });

  container.querySelectorAll('[data-add-cart]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      addToCart(btn.dataset.addCart, 1);
    });
  });

  container.querySelectorAll('[data-quick-view]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      openQuickView(btn.dataset.quickView);
    });
  });
}

/* ============================================
   PRODUCT DETAIL
   ============================================ */
function renderProductDetail(p) {
  const container = $('product-detail');
  container.innerHTML = `
    <div class="product-detail-media">
      <img src="${p.image}" alt="${escapeHtml(p.name)}">
    </div>
    <div class="product-detail-body">
      <p class="product-detail-category">${escapeHtml(categoryLabel(p.category))}</p>
      <h1 class="product-detail-name">${escapeHtml(p.name)}</h1>
      <div class="product-detail-price-row">
        <span class="product-detail-price">${formatPrice(p.price)}</span>
        <span class="product-detail-stock">${p.inStock === false || (typeof p.stock === 'number' && p.stock <= 0) ? 'Currently out of stock' : 'In stock'}</span>
      </div>
      <p class="product-detail-desc">${escapeHtml(p.description)}</p>

      <div class="product-detail-features">
        <p class="product-detail-features-title">Why people like it</p>
        <ul class="feature-list">
          ${p.features.map(f => `
            <li>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M20 6L9 17l-5-5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>
              <span>${escapeHtml(f)}</span>
            </li>
          `).join('')}
        </ul>
      </div>

      <div class="product-detail-actions">
        <div class="qty-control" aria-label="Quantity">
          <button class="qty-btn" id="pd-qty-minus" aria-label="Decrease quantity" type="button">−</button>
          <span class="qty-value" id="pd-qty-value">1</span>
          <button class="qty-btn" id="pd-qty-plus" aria-label="Increase quantity" type="button">+</button>
        </div>
        <button class="btn btn-primary btn-lg" id="pd-add-cart">
          Add to cart
        </button>
      </div>

      <div class="product-detail-trust">
        <div class="pd-trust-item">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 22s8-4 8-10V7l-8-4-8 4v5c0 6 8 10 8 10z" stroke="currentColor" stroke-width="1.6"/><path d="M9 12l2 2 4-5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>
          <span>Genuine product with warranty</span>
        </div>
        <div class="pd-trust-item">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M3 7h11v8H3zM14 10h4l3 3v2h-7v-5z" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><circle cx="7.5" cy="18" r="1.5" stroke="currentColor" stroke-width="1.6"/><circle cx="18.5" cy="18" r="1.5" stroke="currentColor" stroke-width="1.6"/></svg>
          <span>Delivery around Dar es Salaam available</span>
        </div>
        <div class="pd-trust-item">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>
          <span>Need help? <a href="tel:+255700000000" style="color:var(--teal); font-weight:600; text-decoration:underline; text-underline-offset:3px;">Call us</a> and we'll guide you</span>
        </div>
      </div>
    </div>
  `;

  // wire qty
  const qtyVal = $('pd-qty-value');
  $('pd-qty-minus').addEventListener('click', () => {
    state.product.qty = Math.max(1, state.product.qty - 1);
    qtyVal.textContent = String(state.product.qty);
  });
  $('pd-qty-plus').addEventListener('click', () => {
    state.product.qty = Math.min(10, state.product.qty + 1);
    qtyVal.textContent = String(state.product.qty);
  });
  $('pd-add-cart').addEventListener('click', () => {
    addToCart(p.id, state.product.qty);
  });

  // Related
  renderRelatedProducts(p);
}

function renderRelatedProducts(product) {
  const grid = $('related-grid');
  const related = getCatalog()
    .filter(p => p.category === product.category && p.id !== product.id)
    .slice(0, 4);
  const items = related.length > 0 ? related : getCatalog().filter(p => p.id !== product.id).slice(0, 4);
  grid.innerHTML = items.map(productCardHTML).join('');
  bindProductCardEvents(grid);
}

/* ============================================
   QUICK VIEW MODAL
   ============================================ */
function openQuickView(productId) {
  const p = getProductById(productId);
  if (!p) return;
  const modal = $('product-modal');
  const body = $('modal-body');
  body.innerHTML = `
    <div class="modal-product">
      <div class="modal-media">
        <img src="${p.image}" alt="${escapeHtml(p.name)}">
      </div>
      <div class="modal-info">
        <p class="modal-category">${escapeHtml(categoryLabel(p.category))}</p>
        <h2 class="modal-name">${escapeHtml(p.name)}</h2>
        <p class="modal-price">${formatPrice(p.price)}</p>
        <p class="modal-desc">${escapeHtml(p.description)}</p>
        <ul class="modal-features">
          ${p.features.slice(0, 4).map(f => `
            <li>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M20 6L9 17l-5-5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>
              <span>${escapeHtml(f)}</span>
            </li>
          `).join('')}
        </ul>
        <div class="modal-actions">
          <button class="btn btn-primary" id="modal-add-cart">Add to cart</button>
          <button class="btn btn-secondary" id="modal-view-details">View full details</button>
        </div>
      </div>
    </div>
  `;

  body.querySelector('#modal-add-cart').addEventListener('click', () => {
    addToCart(p.id, 1);
    closeQuickView();
  });
  body.querySelector('#modal-view-details').addEventListener('click', () => {
    closeQuickView();
    goToProduct(p.id);
  });

  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');
  document.body.classList.add('no-scroll');
}

function closeQuickView() {
  const modal = $('product-modal');
  modal.classList.remove('open');
  modal.setAttribute('aria-hidden', 'true');
  if (!$('cart-drawer').classList.contains('open')) document.body.classList.remove('no-scroll');
}

/* ============================================
   CART
   ============================================ */
function addToCart(productId, qty = 1) {
  const product = getProductById(productId);
  if (!product) return;
  const existing = state.cart.find(i => i.id === productId);
  if (existing) {
    existing.qty = Math.min(10, existing.qty + qty);
  } else {
    state.cart.push({ id: productId, qty: Math.min(10, qty) });
  }
  saveCart();
  renderCart();
  updateCartCount();
  showToast('Added to cart', `${product.name} was added to your cart.`);
  openCart();
}

function updateCartQty(productId, delta) {
  const item = state.cart.find(i => i.id === productId);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) {
    state.cart = state.cart.filter(i => i.id !== productId);
  } else if (item.qty > 10) {
    item.qty = 10;
  }
  saveCart();
  renderCart();
  updateCartCount();
  // also refresh checkout summary if visible
  if (state.view === 'checkout') renderCheckoutSummary();
}

function removeFromCart(productId) {
  state.cart = state.cart.filter(i => i.id !== productId);
  saveCart();
  renderCart();
  updateCartCount();
  if (state.view === 'checkout') {
    if (state.cart.length === 0) {
      showToast('Your cart is empty', 'Add a product to continue checkout.');
      goHome();
    } else {
      renderCheckoutSummary();
      renderCheckoutConfirm();
    }
  }
}

function updateCartCount() {
  const count = cartCount();
  $('cart-count').textContent = String(count);
  $('cart-count').style.display = count > 0 ? '' : 'none';
}

function renderCart() {
  const container = $('cart-items');
  const footer = $('cart-footer');
  const totalEl = $('cart-total');

  if (state.cart.length === 0) {
    container.innerHTML = `
      <div class="cart-empty">
        <div class="cart-empty-icon">
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M3 5h2l2.1 9.2a2 2 0 002 1.6h7.9a2 2 0 001.9-1.4L21 8H7" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="10" cy="19" r="1.5" fill="currentColor"/><circle cx="17" cy="19" r="1.5" fill="currentColor"/></svg>
        </div>
        <h3 class="cart-empty-title">Your cart is empty</h3>
        <p class="cart-empty-text">Add a product to get started.</p>
        <button class="btn btn-primary" id="cart-empty-shop">Start shopping</button>
      </div>
    `;
    footer.style.display = 'none';
    const emptyBtn = container.querySelector('#cart-empty-shop');
    if (emptyBtn) emptyBtn.addEventListener('click', () => { closeCart(); goToGuide(null); });
    return;
  }

  footer.style.display = '';
  container.innerHTML = state.cart.map(item => {
    const p = getProductById(item.id);
    if (!p) return '';
    return `
      <div class="cart-item">
        <img class="cart-item-img" src="${p.image}" alt="${escapeHtml(p.name)}">
        <div class="cart-item-body">
          <p class="cart-item-name">${escapeHtml(p.name)}</p>
          <p class="cart-item-meta">${formatPrice(p.price)} each</p>
          <div class="cart-item-bottom">
            <div class="cart-qty" aria-label="Quantity for ${escapeHtml(p.name)}">
              <button class="cart-qty-btn" data-cart-dec="${p.id}" aria-label="Decrease quantity">−</button>
              <span class="cart-qty-val">${item.qty}</span>
              <button class="cart-qty-btn" data-cart-inc="${p.id}" aria-label="Increase quantity">+</button>
            </div>
            <span class="cart-item-price">${formatPrice(p.price * item.qty)}</span>
          </div>
          <button class="cart-item-remove" data-cart-remove="${p.id}">Remove</button>
        </div>
      </div>
    `;
  }).join('');

  totalEl.textContent = formatPrice(cartSubtotal());

  container.querySelectorAll('[data-cart-dec]').forEach(btn => btn.addEventListener('click', () => updateCartQty(btn.dataset.cartDec, -1)));
  container.querySelectorAll('[data-cart-inc]').forEach(btn => btn.addEventListener('click', () => updateCartQty(btn.dataset.cartInc, 1)));
  container.querySelectorAll('[data-cart-remove]').forEach(btn => btn.addEventListener('click', () => removeFromCart(btn.dataset.cartRemove)));
}

function openCart() {
  renderCart();
  $('cart-drawer').classList.add('open');
  $('cart-drawer').setAttribute('aria-hidden', 'false');
  document.body.classList.add('no-scroll');
}
function closeCart() {
  $('cart-drawer').classList.remove('open');
  $('cart-drawer').setAttribute('aria-hidden', 'true');
  if (!$('product-modal').classList.contains('open')) document.body.classList.remove('no-scroll');
}

/* ============================================
   CHECKOUT (progressive disclosure)
   ============================================ */
function renderCheckout() {
  if (state.cart.length === 0) {
    goHome();
    return;
  }
  renderCheckoutStep();
  renderCheckoutSummary();
  renderCheckoutConfirm();
}

function renderCheckoutStep() {
  const step = state.checkout.step;
  $('checkout-step-contact').hidden = step !== 1;
  $('checkout-step-delivery').hidden = step !== 2;
  $('checkout-step-payment').hidden = step !== 3;

  const labels = { 1: 'Your contact details', 2: 'Delivery option', 3: 'Payment & confirm' };
  $('checkout-step-label').textContent = `Step ${step} of 3`;
  $('checkout-step-name').textContent = labels[step];
  $('checkout-progress-bar').style.width = step === 1 ? '33%' : step === 2 ? '66%' : '100%';

  // Sync delivery address visibility
  syncDeliveryAddressVisibility();
  renderCheckoutSummary();
  renderCheckoutConfirm();
}

function syncDeliveryAddressVisibility() {
  const wrap = $('delivery-address-wrap');
  const isDelivery = state.checkout.delivery === 'delivery';
  wrap.classList.toggle('hidden', !isDelivery);
}

function renderCheckoutSummary() {
  const container = $('checkout-summary-items');
  container.innerHTML = state.cart.map(item => {
    const p = getProductById(item.id);
    if (!p) return '';
    return `
      <div class="summary-item">
        <img class="summary-item-img" src="${p.image}" alt="${escapeHtml(p.name)}">
        <div style="min-width:0;">
          <p class="summary-item-name">${escapeHtml(p.name)}</p>
          <p class="summary-item-meta">Qty: ${item.qty}</p>
        </div>
        <span class="summary-item-price">${formatPrice(p.price * item.qty)}</span>
      </div>
    `;
  }).join('');

  const subtotal = cartSubtotal();
  const fee = deliveryFee();
  $('summary-subtotal').textContent = formatPrice(subtotal);
  $('summary-delivery').textContent = state.checkout.delivery === 'pickup' ? 'Free' : formatPrice(fee);
  $('summary-total').textContent = formatPrice(subtotal + fee);
  $('summary-note').textContent = state.checkout.delivery === 'pickup'
    ? 'You chose pickup. No delivery fee.'
    : 'Delivery fee applies within Dar es Salaam. We confirm before dispatch.';
}

function renderCheckoutConfirm() {
  const rows = $('confirm-rows');
  const name = state.checkout.name || '—';
  const phone = state.checkout.phone || '—';
  const delivery = state.checkout.delivery === 'pickup' ? 'Pick up at shop (Free)' : 'Delivery in Dar es Salaam (TSh 10,000)';
  const address = state.checkout.delivery === 'pickup' ? 'Pick up at B-Tech shop' : (state.checkout.address || '—');
  const payment = state.checkout.payment === 'mobile' ? 'Mobile money (M-Pesa / Tigo Pesa / Airtel Money)' : 'Pay on delivery / pickup';

  const itemCount = cartCount();
  const itemLabel = itemCount === 1 ? '1 item' : `${itemCount} items`;

  rows.innerHTML = `
    <div class="confirm-row"><span class="confirm-label">Name</span><span class="confirm-value">${escapeHtml(name)}</span></div>
    <div class="confirm-row"><span class="confirm-label">Phone</span><span class="confirm-value">${escapeHtml(phone)}</span></div>
    <div class="confirm-row"><span class="confirm-label">Delivery</span><span class="confirm-value">${escapeHtml(delivery)}</span></div>
    <div class="confirm-row"><span class="confirm-label">${state.checkout.delivery === 'pickup' ? 'Pickup' : 'Address'}</span><span class="confirm-value">${escapeHtml(address)}</span></div>
    <div class="confirm-row"><span class="confirm-label">Payment</span><span class="confirm-value">${escapeHtml(payment)}</span></div>
    <div class="confirm-row"><span class="confirm-label">Items</span><span class="confirm-value">${escapeHtml(itemLabel)}</span></div>
  `;
}

function validateContactStep() {
  const nameEl = $('ck-name');
  const phoneEl = $('ck-phone');
  const errName = $('err-name');
  const errPhone = $('err-phone');
  let ok = true;

  const name = nameEl.value.trim();
  const phone = phoneEl.value.trim();

  errName.textContent = '';
  errPhone.textContent = '';
  nameEl.classList.remove('has-error');
  phoneEl.classList.remove('has-error');

  if (name.length < 2) {
    errName.textContent = 'Please enter your name so we know who to contact.';
    nameEl.classList.add('has-error');
    ok = false;
  }
  const phoneDigits = phone.replace(/\D/g, '');
  if (phoneDigits.length < 9) {
    errPhone.textContent = 'Please enter a valid phone number (e.g. 0712 345 678).';
    phoneEl.classList.add('has-error');
    ok = false;
  }

  if (ok) {
    state.checkout.name = name;
    state.checkout.phone = phone;
  }
  return ok;
}

function validateDeliveryStep() {
  const addressEl = $('ck-address');
  const errAddress = $('err-address');
  errAddress.textContent = '';
  addressEl.classList.remove('has-error');

  if (state.checkout.delivery === 'delivery') {
    const address = addressEl.value.trim();
    if (address.length < 4) {
      errAddress.textContent = 'Please add your area or a landmark so we can find you.';
      addressEl.classList.add('has-error');
      return false;
    }
    state.checkout.address = address;
  } else {
    state.checkout.address = '';
  }
  return true;
}

function handlePlaceOrder() {
  // Final guard
  if (!state.checkout.name || !state.checkout.phone) {
    state.checkout.step = 1;
    renderCheckoutStep();
    showToast('Almost there', 'Please add your contact details first.');
    return;
  }
  if (state.checkout.delivery === 'delivery' && !state.checkout.address) {
    state.checkout.step = 2;
    renderCheckoutStep();
    showToast('Delivery details needed', 'Please add your delivery area or landmark.');
    return;
  }
  if (state.cart.length === 0) {
    showToast('Your cart is empty', 'Add a product before placing an order.');
    goHome();
    return;
  }

  // Build order snapshot
  const items = state.cart.map(item => {
    const p = getProductById(item.id);
    return { name: p ? p.name : 'Product', qty: item.qty, price: p ? p.price : 0, lineTotal: p ? p.price * item.qty : 0 };
  });
  const order = {
    id: 'BT' + Date.now().toString().slice(-7),
    name: state.checkout.name,
    phone: state.checkout.phone,
    delivery: state.checkout.delivery,
    address: state.checkout.address,
    payment: state.checkout.payment,
    items,
    subtotal: cartSubtotal(),
    deliveryFee: deliveryFee(),
    total: cartSubtotal() + deliveryFee(),
    createdAt: new Date().toISOString()
  };
  state.lastOrder = order;

  // Persist orders locally for the admin dashboard and clear cart
  try {
    localStorage.setItem('btech_last_order', JSON.stringify(order));
    const orders = loadLocalOrders();
    orders.unshift(order);
    localStorage.setItem('btech_orders', JSON.stringify(orders.slice(0, 100)));
  } catch {}
  if (window.BTechAdmin && typeof window.BTechAdmin.refreshOrders === 'function') {
    window.BTechAdmin.refreshOrders();
  }
  state.cart = [];
  saveCart();
  updateCartCount();
  renderCart();

  renderOrderSuccess(order);
  showView('success');
}

function renderOrderSuccess(order) {
  const recap = $('success-recap');
  const deliveryLabel = order.delivery === 'pickup' ? 'Pick up at shop' : 'Delivery in Dar es Salaam';
  const paymentLabel = order.payment === 'mobile' ? 'Mobile money' : 'Pay on delivery / pickup';
  const addressLabel = order.delivery === 'pickup' ? 'Pick up at B-Tech shop' : order.address;

  recap.innerHTML = `
    <p class="success-recap-title">Order summary (${escapeHtml(order.id)})</p>
    <div class="success-recap-row"><span>Name</span><span>${escapeHtml(order.name)}</span></div>
    <div class="success-recap-row"><span>Phone</span><span>${escapeHtml(order.phone)}</span></div>
    <div class="success-recap-row"><span>Delivery</span><span>${escapeHtml(deliveryLabel)}</span></div>
    <div class="success-recap-row"><span>${order.delivery === 'pickup' ? 'Pickup' : 'Address'}</span><span>${escapeHtml(addressLabel)}</span></div>
    <div class="success-recap-row"><span>Payment</span><span>${escapeHtml(paymentLabel)}</span></div>
    <div class="success-recap-row"><span>Total</span><span>${formatPrice(order.total)}</span></div>
    <div class="success-recap-items">
      ${order.items.map(it => `
        <div class="success-recap-item">
          <span>${escapeHtml(it.name)} × ${it.qty}</span>
          <strong>${formatPrice(it.lineTotal)}</strong>
        </div>
      `).join('')}
    </div>
  `;

  const msg = order.delivery === 'pickup'
    ? `Thank you, ${order.name.split(' ')[0]}. We'll call you on ${order.phone} to confirm when your order is ready for pickup.`
    : `Thank you, ${order.name.split(' ')[0]}. We'll call you on ${order.phone} to confirm delivery to ${order.address}.`;
  $('success-lead').textContent = msg;
}

/* ============================================
   SEARCH
   ============================================ */
function openSearch() {
  const panel = $('search-panel');
  panel.classList.add('open');
  panel.setAttribute('aria-hidden', 'false');
  $('search-toggle').setAttribute('aria-expanded', 'true');
  setTimeout(() => $('global-search').focus(), 50);
}
function closeSearch(clear = true) {
  const panel = $('search-panel');
  panel.classList.remove('open');
  panel.setAttribute('aria-hidden', 'true');
  $('search-toggle').setAttribute('aria-expanded', 'false');
  if (clear) {
    $('global-search').value = '';
    $('search-results').innerHTML = '';
  }
}
function toggleSearch() {
  const isOpen = $('search-panel').classList.contains('open');
  if (isOpen) closeSearch(); else openSearch();
}

function handleSearch(query) {
  const q = query.trim().toLowerCase();
  const container = $('search-results');
  if (!q) { container.innerHTML = ''; return; }

  const matches = getCatalog().filter(p => {
    const hay = `${p.name} ${p.category} ${p.brand} ${p.note} ${p.description} ${categoryLabel(p.category)}`.toLowerCase();
    return hay.includes(q);
  }).slice(0, 6);

  if (matches.length === 0) {
    container.innerHTML = `
      <div class="search-empty">
        <strong>No results for "${escapeHtml(query)}"</strong>
        Try a simple word like "TV", "phone", or "fridge". Or <button class="footer-link" id="search-go-guide" style="display:inline; color:var(--teal); font-weight:600; text-decoration:underline;">browse categories</button>.
      </div>
    `;
    const link = container.querySelector('#search-go-guide');
    if (link) link.addEventListener('click', () => { closeSearch(); goToGuide(null); });
    return;
  }

  container.innerHTML = matches.map(p => `
    <button class="search-result-item" data-search-product="${p.id}">
      <img class="search-result-thumb" src="${p.image}" alt="${escapeHtml(p.name)}">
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
      goToProduct(id);
    });
  });
}

/* ============================================
   SIDEBAR DRAWER (hamburger menu)
   ============================================ */
function openMobileMenu() {
  $('nav-drawer').classList.add('open');
  $('nav-drawer').setAttribute('aria-hidden', 'false');
  $('nav-drawer-backdrop').classList.add('open');
  $('menu-toggle').setAttribute('aria-expanded', 'true');
  document.body.classList.add('no-scroll');
}
function closeMobileMenu() {
  $('nav-drawer').classList.remove('open');
  $('nav-drawer').setAttribute('aria-hidden', 'true');
  $('nav-drawer-backdrop').classList.remove('open');
  $('menu-toggle').setAttribute('aria-expanded', 'false');
  document.body.classList.remove('no-scroll');
}
function toggleMobileMenu() {
  if ($('nav-drawer').classList.contains('open')) closeMobileMenu(); else openMobileMenu();
}

/* ============================================
   TOAST
   ============================================ */
function showToast(title, message) {
  const wrap = $('toast-wrap');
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
   EVENTS / WIRING
   ============================================ */
function bindEvents() {
  // Header navigation
  $$('.nav-link-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const route = btn.dataset.route;
      handleRoute(route);
    });
  });

  // Sidebar drawer nav
  $$('.nav-drawer-link').forEach(btn => {
    btn.addEventListener('click', () => {
      closeMobileMenu();
      handleRoute(btn.dataset.route);
    });
  });
  $('nav-drawer-close').addEventListener('click', closeMobileMenu);
  $('nav-drawer-backdrop').addEventListener('click', closeMobileMenu);
  $('nav-drawer-admin').addEventListener('click', () => {
    closeMobileMenu();
    if (window.BTechAdmin) window.BTechAdmin.openLogin();
  });

  // Footer links with data-route
  $$('.footer-link[data-route]').forEach(btn => {
    btn.addEventListener('click', () => {
      const route = btn.dataset.route;
      const cat = btn.dataset.category || null;
      if (route === 'guide' && cat) {
        goToGuide(cat, null);
      } else {
        handleRoute(route);
      }
    });
  });

  // Brand click
  $$('.brand[data-route]').forEach(el => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      goHome();
    });
  });

  // Hero CTAs
  $('hero-start-guide').addEventListener('click', () => goToGuide(null));
  $('hero-browse-all').addEventListener('click', () => goToGuide(null));
  $('home-see-all').addEventListener('click', () => goToGuide(null));
  $('home-cta-guide').addEventListener('click', () => goToGuide(null));
  $('about-shop-btn').addEventListener('click', () => goToGuide(null));

  // Guide back button
  $('guide-back-btn').addEventListener('click', () => {
    const { step, categoryId } = state.guide;
    if (step === 'products') {
      state.guide.step = 'need';
      renderGuide();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (step === 'need') {
      state.guide.step = 'category';
      state.guide.categoryId = null;
      renderGuide();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      goHome();
    }
  });

  // Guide change selection
  $('guide-change-selection').addEventListener('click', () => {
    state.guide.step = 'category';
    state.guide.categoryId = null;
    state.guide.needId = null;
    renderGuide();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // Filters
  $('sort-select').addEventListener('change', (e) => {
    state.guide.sort = e.target.value;
    applyProductFilters();
  });
  $$('input[name="price"]').forEach(input => {
    input.addEventListener('change', () => {
      state.guide.filters.price = input.value;
      applyProductFilters();
    });
  });
  $('filters-clear').addEventListener('click', clearAllFilters);
  $('empty-clear-filters').addEventListener('click', clearAllFilters);
  $('filters-toggle').addEventListener('click', openFilters);
  $('filters-close').addEventListener('click', closeFilters);
  $('filters-apply').addEventListener('click', closeFilters);
  $('filters-backdrop').addEventListener('click', closeFilters);
  $('density-toggle').addEventListener('click', () => {
    state.density = state.density === 'compact' ? 'comfortable' : 'compact';
    try { localStorage.setItem('btech_density', state.density); } catch { /* ignore */ }
    applyDensity();
  });

  // Product detail back
  $('product-back-btn').addEventListener('click', () => {
    // Return to guide products if we have context, else build context from the product.
    if (!state.guide.categoryId && state.product.id) {
      const p = getProductById(state.product.id);
      if (p) state.guide.categoryId = p.category;
    }
    if (state.guide.categoryId) {
      state.guide.step = 'products';
      if (!state.guide.needId) state.guide.needId = 'all';
      renderGuide();
      showView('guide');
    } else {
      goToGuide(null);
    }
  });

  // Search
  $('search-toggle').addEventListener('click', toggleSearch);
  $('search-close').addEventListener('click', () => closeSearch());
  $('global-search').addEventListener('input', (e) => handleSearch(e.target.value));
  $('global-search').addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeSearch();
  });

  // Mobile menu
  $('menu-toggle').addEventListener('click', toggleMobileMenu);

  // Cart
  $('cart-trigger').addEventListener('click', openCart);
  $('cart-close').addEventListener('click', closeCart);
  $('cart-overlay').addEventListener('click', closeCart);
  $('cart-continue-btn').addEventListener('click', closeCart);
  $('cart-checkout-btn').addEventListener('click', goToCheckout);

  // Modal
  $('modal-overlay').addEventListener('click', closeQuickView);
  $('modal-close').addEventListener('click', closeQuickView);

  // Checkout nav
  $('checkout-back-btn').addEventListener('click', () => {
    if (state.checkout.step > 1) {
      state.checkout.step -= 1;
      renderCheckoutStep();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      // Go back to shopping context; reopen cart so user can edit items.
      if (state.guide.categoryId) {
        state.guide.step = 'products';
        renderGuide();
        showView('guide', { scroll: false });
      } else {
        showView('home', { scroll: false });
      }
      openCart();
    }
  });
  $('ck-to-delivery').addEventListener('click', () => {
    if (!validateContactStep()) return;
    state.checkout.step = 2;
    renderCheckoutStep();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  $('ck-back-contact').addEventListener('click', () => {
    state.checkout.step = 1;
    renderCheckoutStep();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  $('ck-to-payment').addEventListener('click', () => {
    // capture address value
    state.checkout.address = $('ck-address').value.trim();
    // capture delivery selection
    const selectedDelivery = document.querySelector('input[name="delivery"]:checked');
    if (selectedDelivery) state.checkout.delivery = selectedDelivery.value;
    if (!validateDeliveryStep()) return;
    state.checkout.step = 3;
    renderCheckoutStep();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  $('ck-back-delivery').addEventListener('click', () => {
    state.checkout.step = 2;
    renderCheckoutStep();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  $('ck-place-order').addEventListener('click', handlePlaceOrder);

  // Delivery/payment radio changes
  $$('input[name="delivery"]').forEach(input => {
    input.addEventListener('change', () => {
      state.checkout.delivery = input.value;
      syncDeliveryAddressVisibility();
      renderCheckoutSummary();
      renderCheckoutConfirm();
    });
  });
  $$('input[name="payment"]').forEach(input => {
    input.addEventListener('change', () => {
      state.checkout.payment = input.value;
      renderCheckoutConfirm();
    });
  });

  // Keep confirm in sync when fields change
  ['ck-name', 'ck-phone', 'ck-address'].forEach(id => {
    const el = $(id);
    el.addEventListener('input', () => {
      if (id === 'ck-name') state.checkout.name = el.value.trim();
      if (id === 'ck-phone') state.checkout.phone = el.value.trim();
      if (id === 'ck-address') state.checkout.address = el.value.trim();
      renderCheckoutConfirm();
    });
  });

  // Success
  $('success-continue').addEventListener('click', () => {
    goHome();
  });

  // Global escape handler
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if ($('product-modal').classList.contains('open')) { closeQuickView(); return; }
      if ($('cart-drawer').classList.contains('open')) { closeCart(); return; }
      if ($('search-panel').classList.contains('open')) { closeSearch(); return; }
      if ($('nav-drawer').classList.contains('open')) { closeMobileMenu(); return; }
      if ($('filters-panel').classList.contains('open')) { closeFilters(); return; }
    }
  });

  // Sticky header shadow on scroll (subtle)
  const header = $('site-header');
  const onScroll = () => {
    header.style.boxShadow = window.scrollY > 10 ? '0 4px 20px rgba(24,35,33,0.06)' : 'none';
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

function handleRoute(route) {
  switch (route) {
    case 'home': goHome(); break;
    case 'guide': goToGuide(null); break;
    case 'about': goToAbout(); break;
    case 'support': goToSupport(); break;
    default: goHome();
  }
}

/* ============================================
   INIT
   ============================================ */
function init() {
  // Footer year
  const yearEl = document.getElementById('footer-year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // Initial renders
  applyDensity();
  renderHome();
  renderCart();
  updateCartCount();
  bindEvents();

  // Hero card click -> open that product
  const heroCard = document.querySelector('.hero-card-main');
  if (heroCard) {
    heroCard.style.cursor = 'pointer';
    heroCard.addEventListener('click', () => goToProduct('p-sam-tv-43'));
    heroCard.setAttribute('role', 'button');
    heroCard.setAttribute('tabindex', '0');
    heroCard.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); goToProduct('p-sam-tv-43'); }
    });
  }

  // Restore checkout name/phone from memory within session (no persistence needed)
  // but keep fields in sync if user returns
  const nameEl = $('ck-name');
  const phoneEl = $('ck-phone');
  const addrEl = $('ck-address');
  if (nameEl) nameEl.value = state.checkout.name;
  if (phoneEl) phoneEl.value = state.checkout.phone;
  if (addrEl) addrEl.value = state.checkout.address;

  // Default view
  showView('home', { instant: true, scroll: false });
}

window.BTechStore = {
  getCatalog,
  setCatalog,
  getCategories: () => CATEGORIES,
  getOrders: loadLocalOrders,
  showToast,
  formatPrice,
  escapeHtml,
  showView: (view) => showView(view),
  closeMobileMenu,
  renderGuide: () => { if (state.view === 'guide') renderGuide(); }
};

// Start
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

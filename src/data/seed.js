// Generates realistic SAMPLE data for the demo. Nothing here is real business data.
import { createRng, pick, randInt, weighted } from '../utils/random'
import { addDays, startOfDay, DAY_MS } from '../utils/dates'
import { visitorsOn } from '../utils/analytics'
import { CHANNELS, PRODUCT_CATALOG } from './catalog'

const FIRST = ['Olivia', 'Liam', 'Amara', 'Noah', 'Sofia', 'Mateo', 'Aisha', 'Ethan', 'Mei', 'Lucas', 'Zara', 'Daniel', 'Priya', 'James', 'Hana', 'Omar', 'Chloe', 'Ravi', 'Isabella', 'Kenji', 'Fatima', 'Leo', 'Nora', 'Samuel', 'Elena', 'Yusuf', 'Grace', 'Adrian', 'Leila', 'Marcus', 'Ingrid', 'Diego', 'Ava', 'Tomás', 'Sana', 'Henry', 'Camila', 'Arjun', 'Freya', 'Kofi']
const LAST = ['Bennett', 'Okafor', 'Nakamura', 'Fischer', 'Rossi', 'Haddad', 'Patel', 'Martins', 'Kowalski', 'Chen', 'Andersen', 'Moreau', 'Silva', 'Khan', 'Murphy', 'Larsen', 'García', 'Ibrahim', 'Novak', 'Dubois', 'Walker', 'Tanaka', 'Mensah', 'Costa', 'Reyes', 'Schmidt', 'Hughes', 'Ali', 'Park', 'Lindqvist']
const DOMAINS = ['gmail.com', 'outlook.com', 'proton.me', 'icloud.com', 'company.io', 'studio.co']
const LOCATIONS = ['New York, USA', 'London, UK', 'Berlin, Germany', 'Toronto, Canada', 'Sydney, Australia', 'Dubai, UAE', 'Singapore', 'Paris, France', 'Lahore, Pakistan', 'Tokyo, Japan', 'Amsterdam, Netherlands', 'Austin, USA', 'Stockholm, Sweden', 'São Paulo, Brazil', 'Cape Town, South Africa']

const CATEGORY_WEIGHTS = [['Electronics', 30], ['Software', 25], ['Accessories', 22], ['Home Office', 13], ['Wearables', 10]]
const CUSTOMER_COUNT = 160
const HISTORY_DAYS = 760

const slug = (s) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z]/g, '')

function buildCustomers(rng, now) {
  const used = new Set()
  const list = []
  for (let i = 0; i < CUSTOMER_COUNT; i++) {
    let name
    do {
      name = `${pick(rng, FIRST)} ${pick(rng, LAST)}`
    } while (used.has(name))
    used.add(name)
    const [first, last] = name.split(' ')
    // Early customers first, then growth that accelerates towards today.
    const daysAgo = i < 10 ? randInt(rng, HISTORY_DAYS - 15, HISTORY_DAYS + 5) : Math.floor((HISTORY_DAYS - 20) * (1 - Math.pow(rng(), 1 / 1.6)))
    const joined = new Date(startOfDay(addDays(now, -daysAgo)).getTime() + randInt(rng, 8, 20) * 3600000 + randInt(rng, 0, 59) * 60000)
    const status = daysAgo < 7 ? weighted(rng, [['Pending', 50], ['Active', 50]]) : weighted(rng, [['Active', 78], ['Inactive', 22]])
    list.push({
      name,
      email: `${slug(first)}.${slug(last)}@${pick(rng, DOMAINS)}`,
      phone: `+1 (${randInt(rng, 200, 989)}) ${randInt(rng, 200, 989)}-${String(randInt(rng, 0, 9999)).padStart(4, '0')}`,
      location: pick(rng, LOCATIONS),
      channel: weighted(rng, [[CHANNELS[0], 34], [CHANNELS[1], 24], [CHANNELS[2], 16], [CHANNELS[3], 16], [CHANNELS[4], 10]]),
      status,
      joined: joined.toISOString(),
    })
  }
  list.sort((a, b) => new Date(a.joined) - new Date(b.joined))
  return list.map((c, i) => ({ id: `CUS-${1001 + i}`, ...c }))
}

function buildProducts(rng, now) {
  return PRODUCT_CATALOG.map((p, i) => {
    const roll = rng()
    const stock = roll < 0.08 ? 0 : roll < 0.22 ? randInt(rng, 3, 15) : randInt(rng, 24, 320)
    const status = i === 9 || i === 23 ? 'Draft' : i === 19 ? 'Archived' : 'Active'
    return {
      id: `PRD-${2001 + i}`,
      sku: `NX-${p.category.slice(0, 3).toUpperCase()}-${String(100 + i * 7)}`,
      name: p.name,
      category: p.category,
      price: p.price,
      stock,
      status,
      image: '',
      description: `${p.name} — sample catalogue item in the ${p.category} category.`,
      createdAt: addDays(now, -randInt(rng, 120, 420)).toISOString(),
    }
  })
}

function orderStatusFor(rng, age) {
  if (age <= 1) return weighted(rng, [['Pending', 45], ['Processing', 45], ['Cancelled', 10]])
  if (age <= 4) return weighted(rng, [['Processing', 35], ['Shipped', 50], ['Pending', 5], ['Cancelled', 5], ['Delivered', 5]])
  if (age <= 10) return weighted(rng, [['Shipped', 30], ['Delivered', 62], ['Cancelled', 6], ['Processing', 2]])
  return weighted(rng, [['Delivered', 93], ['Cancelled', 7]])
}

function paymentStatusFor(rng, status) {
  if (status === 'Cancelled') return weighted(rng, [['Refunded', 60], ['Failed', 40]])
  if (status === 'Pending') return weighted(rng, [['Pending', 70], ['Paid', 30]])
  return weighted(rng, [['Paid', 97], ['Refunded', 3]])
}

function buildOrders(rng, now, customers, products) {
  const byCategory = {}
  products.forEach((p) => {
    ;(byCategory[p.category] ||= []).push(p)
  })
  const orders = []
  let seq = 10001
  let eligibleCount = 0
  const today = startOfDay(now)
  for (let age = HISTORY_DAYS; age >= 0; age--) {
    const day = addDays(today, -age)
    const dayEnd = day.getTime() + DAY_MS - 1
    while (eligibleCount < customers.length && new Date(customers[eligibleCount].joined).getTime() <= dayEnd) eligibleCount++
    if (eligibleCount === 0) continue
    const progress = 1 - age / HISTORY_DAYS
    const conversion = 0.026 + 0.011 * progress
    const expected = visitorsOn(day) * conversion * (0.75 + rng() * 0.5)
    let count = Math.floor(expected) + (rng() < expected % 1 ? 1 : 0)
    if (age === 0) count = Math.max(1, Math.round(count * Math.min(1, now.getHours() / 20 + 0.2)))
    for (let k = 0; k < count; k++) {
      const customer = customers[Math.floor(rng() * eligibleCount)]
      const lines = weighted(rng, [[1, 62], [2, 28], [3, 10]])
      const items = []
      for (let l = 0; l < lines; l++) {
        const category = weighted(rng, CATEGORY_WEIGHTS)
        const product = pick(rng, byCategory[category])
        if (items.some((it) => it.productId === product.id)) continue
        const qty = category === 'Software' ? weighted(rng, [[1, 50], [2, 25], [5, 15], [10, 10]]) : weighted(rng, [[1, 75], [2, 20], [3, 5]])
        items.push({ productId: product.id, name: product.name, category: product.category, price: product.price, qty })
      }
      const subtotal = items.reduce((s, it) => s + it.price * it.qty, 0)
      const shipping = subtotal >= 150 ? 0 : 9.99
      const tax = Math.round(subtotal * 0.08 * 100) / 100
      const status = orderStatusFor(rng, age)
      const hour = randInt(rng, 7, 22)
      let date = new Date(day.getTime() + hour * 3600000 + randInt(rng, 0, 59) * 60000)
      if (date > now) date = new Date(now.getTime() - randInt(rng, 5, 240) * 60000)
      if (date < new Date(customer.joined)) date = new Date(customer.joined)
      orders.push({
        id: `ORD-${seq++}`,
        customerId: customer.id,
        customerName: customer.name,
        customerEmail: customer.email,
        date: date.toISOString(),
        items,
        subtotal,
        shipping,
        tax,
        amount: Math.round((subtotal + shipping + tax) * 100) / 100,
        status,
        paymentStatus: paymentStatusFor(rng, status),
        paymentMethod: weighted(rng, [['Credit Card', 48], ['PayPal', 22], ['Apple Pay', 15], ['Bank Transfer', 15]]),
        shippingAddress: customer.location,
      })
    }
  }
  orders.sort((a, b) => new Date(b.date) - new Date(a.date))
  return orders
}

function buildNotifications(now, customers, orders, products) {
  const at = (minutes) => new Date(now.getTime() - minutes * 60000).toISOString()
  const latestCustomer = customers[customers.length - 1]
  const lowStock = products.find((p) => p.stock > 0 && p.stock <= 15)
  return [
    { id: 'N-1', type: 'order', title: 'New order received', message: `${orders[0].id} from ${orders[0].customerName}`, time: at(4), read: false },
    { id: 'N-2', type: 'customer', title: 'New customer signed up', message: `${latestCustomer.name} created an account`, time: at(38), read: false },
    { id: 'N-3', type: 'order', title: 'New order received', message: `${orders[1].id} from ${orders[1].customerName}`, time: at(95), read: false },
    { id: 'N-4', type: 'system', title: 'Low stock alert', message: `${lowStock ? lowStock.name : 'A product'} is running low`, time: at(180), read: true },
    { id: 'N-5', type: 'system', title: 'Weekly report is ready', message: 'Your sample performance report has been generated', time: at(60 * 20), read: true },
    { id: 'N-6', type: 'system', title: 'Scheduled maintenance', message: 'Sunday 02:00–03:00 UTC. No downtime expected.', time: at(60 * 30), read: true },
  ]
}

function buildConversations(now) {
  const at = (minutes) => new Date(now.getTime() - minutes * 60000).toISOString()
  const thread = (id, name, role, unread, msgs) => ({
    id,
    name,
    role,
    unread,
    online: unread > 0,
    messages: msgs.map(([from, text, minutesAgo], i) => ({ id: `${id}-${i}`, from, text, time: at(minutesAgo) })),
  })
  return [
    thread('C-1', 'Sofia Rossi', 'Customer · Enterprise plan', 2, [
      ['them', 'Hi! We are planning to add 25 more seats next month.', 190],
      ['me', 'Great news, Sofia. I can prepare a volume quote for you.', 170],
      ['them', 'Perfect. Could you include annual billing options too?', 12],
      ['them', 'Also, is SSO included in the enterprise tier?', 9],
    ]),
    thread('C-2', 'Kenji Nakamura', 'Head of Operations', 1, [
      ['me', 'The Q3 sample report has been shared with your team.', 300],
      ['them', 'Thanks — the category breakdown is really helpful.', 65],
    ]),
    thread('C-3', 'Amara Okafor', 'Customer · Pro plan', 0, [
      ['them', 'My order ORD-10422 shows as shipped. Any tracking link?', 1500],
      ['me', 'Hi Amara, I just emailed you the tracking details.', 1460],
      ['them', 'Got it, thank you!', 1440],
    ]),
    thread('C-4', 'Marcus Haddad', 'Finance Team', 0, [
      ['them', 'Can you confirm the refund for the failed transaction?', 2900],
      ['me', 'Confirmed. It was processed this morning.', 2850],
    ]),
    thread('C-5', 'Priya Patel', 'Product Designer', 0, [
      ['me', 'New dashboard widgets are live in staging.', 4400],
      ['them', 'Looks fantastic. Dark mode is beautiful!', 4300],
    ]),
    thread('C-6', 'Lucas Martins', 'Customer · Starter plan', 0, [
      ['them', 'How do I export my invoices as CSV?', 8000],
      ['me', 'Go to Reports and use the Export CSV button on any report.', 7900],
    ]),
  ]
}

export function generateSeedData(now = new Date()) {
  const rng = createRng(20261109)
  const customers = buildCustomers(rng, now)
  const products = buildProducts(rng, now)
  const orders = buildOrders(rng, now, customers, products)
  return {
    customers,
    products,
    orders,
    notifications: buildNotifications(now, customers, orders, products),
    conversations: buildConversations(now),
    seededAt: now.toISOString(),
  }
}

// Generate once per page load and share between contexts.
let cachedSeed = null
export function getSeed() {
  if (!cachedSeed) cachedSeed = generateSeedData(new Date())
  return cachedSeed
}
export function regenerateSeed() {
  cachedSeed = generateSeedData(new Date())
  return cachedSeed
}

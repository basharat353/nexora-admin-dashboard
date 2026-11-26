export const CATEGORIES = ['Electronics', 'Software', 'Accessories', 'Home Office', 'Wearables']

export const CATEGORY_COLORS = {
  Electronics: '#4f6bff',
  Software: '#8b5cf6',
  Accessories: '#06b6d4',
  'Home Office': '#f59e0b',
  Wearables: '#10b981',
}

export const CHANNELS = ['Organic Search', 'Paid Ads', 'Referral', 'Social Media', 'Email']

export const CHANNEL_COLORS = {
  'Organic Search': '#4f6bff',
  'Paid Ads': '#8b5cf6',
  Referral: '#06b6d4',
  'Social Media': '#f59e0b',
  Email: '#10b981',
}

export const CUSTOMER_STATUSES = ['Active', 'Inactive', 'Pending']
export const PRODUCT_STATUSES = ['Active', 'Draft', 'Archived']
export const ORDER_STATUSES = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled']
export const PAYMENT_STATUSES = ['Paid', 'Pending', 'Refunded', 'Failed']
export const PAYMENT_METHODS = ['Credit Card', 'PayPal', 'Apple Pay', 'Bank Transfer']
export const STOCK_STATUSES = ['In Stock', 'Low Stock', 'Out of Stock']

export const LOW_STOCK_LIMIT = 15

export const stockStatus = (stock) => {
  const n = Number(stock) || 0
  if (n <= 0) return 'Out of Stock'
  if (n <= LOW_STOCK_LIMIT) return 'Low Stock'
  return 'In Stock'
}

// Payment status of an order -> transaction status
export const transactionStatus = (paymentStatus) =>
  ({ Paid: 'Completed', Pending: 'Pending', Refunded: 'Refunded', Failed: 'Failed' })[paymentStatus] || 'Pending'

export const PRODUCT_CATALOG = [
  { name: 'Aurora Pro Laptop 14"', category: 'Electronics', price: 1299 },
  { name: 'Nimbus Wireless Earbuds', category: 'Electronics', price: 149 },
  { name: 'Vertex 4K Monitor 27"', category: 'Electronics', price: 429 },
  { name: 'Pulse Smart Speaker', category: 'Electronics', price: 99 },
  { name: 'Orbit Portable SSD 1TB', category: 'Electronics', price: 119 },
  { name: 'Nexora Cloud Suite (Annual)', category: 'Software', price: 588 },
  { name: 'SecureVault Pro License', category: 'Software', price: 79 },
  { name: 'DataFlow Analytics Seat', category: 'Software', price: 240 },
  { name: 'DesignKit Studio', category: 'Software', price: 199 },
  { name: 'TaskPilot Team Plan', category: 'Software', price: 360 },
  { name: 'Carbon Mechanical Keyboard', category: 'Accessories', price: 159 },
  { name: 'Glide Ergonomic Mouse', category: 'Accessories', price: 69 },
  { name: 'USB-C Pro Dock', category: 'Accessories', price: 189 },
  { name: 'Leather Laptop Sleeve', category: 'Accessories', price: 59 },
  { name: 'MagCharge 3-in-1 Stand', category: 'Accessories', price: 89 },
  { name: 'Summit Standing Desk', category: 'Home Office', price: 649 },
  { name: 'Ergo Mesh Chair', category: 'Home Office', price: 449 },
  { name: 'Halo LED Desk Lamp', category: 'Home Office', price: 79 },
  { name: 'Acoustic Panel Set', category: 'Home Office', price: 129 },
  { name: 'Cable Management Kit', category: 'Home Office', price: 29 },
  { name: 'Stride Fitness Band', category: 'Wearables', price: 89 },
  { name: 'Chrono Smartwatch S2', category: 'Wearables', price: 299 },
  { name: 'Echo Sleep Tracker', category: 'Wearables', price: 129 },
  { name: 'Vista AR Glasses', category: 'Wearables', price: 549 },
]

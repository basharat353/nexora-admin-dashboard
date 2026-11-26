import { createContext, useContext, useMemo } from 'react'
import { useLocalStorage } from '../hooks/useLocalStorage'
import { getSeed, regenerateSeed } from '../data/seed'
import { stockStatus, transactionStatus } from '../data/catalog'
import { useNotifications } from './NotificationContext'

const DataContext = createContext(null)

const nextId = (list, prefix, start) => {
  const max = list.reduce((m, item) => Math.max(m, Number(String(item.id).split('-')[1]) || 0), start - 1)
  return `${prefix}-${max + 1}`
}

export function DataProvider({ children }) {
  const [customers, setCustomers] = useLocalStorage('customers', () => getSeed().customers)
  const [products, setProducts] = useLocalStorage('products', () => getSeed().products)
  const [orders, setOrders] = useLocalStorage('orders', () => getSeed().orders)
  const [conversations, setConversations] = useLocalStorage('conversations', () => getSeed().conversations)
  const { notify, resetNotifications } = useNotifications()

  // Order totals per customer, computed from the orders list.
  const customerStats = useMemo(() => {
    const stats = {}
    orders.forEach((o) => {
      const s = stats[o.customerId] || (stats[o.customerId] = { orders: 0, spent: 0, lastOrder: null })
      s.orders += 1
      if (o.paymentStatus === 'Paid') s.spent += o.amount
      if (!s.lastOrder || o.date > s.lastOrder) s.lastOrder = o.date
    })
    return stats
  }, [orders])

  const customersWithStats = useMemo(
    () =>
      customers.map((c) => ({
        ...c,
        totalOrders: customerStats[c.id]?.orders ?? 0,
        totalSpent: Math.round((customerStats[c.id]?.spent ?? 0) * 100) / 100,
        lastOrder: customerStats[c.id]?.lastOrder ?? null,
      })),
    [customers, customerStats],
  )

  const productsWithStock = useMemo(
    () => products.map((p) => ({ ...p, stockStatus: stockStatus(p.stock) })),
    [products],
  )

  // Each order produces one payment transaction.
  const transactions = useMemo(
    () =>
      orders.map((o) => ({
        id: `TXN-${o.id.split('-')[1]}`,
        orderId: o.id,
        customerName: o.customerName,
        customerEmail: o.customerEmail,
        date: o.date,
        method: o.paymentMethod,
        amount: o.amount,
        status: transactionStatus(o.paymentStatus),
      })),
    [orders],
  )

  const value = useMemo(
    () => ({
      customers: customersWithStats,
      products: productsWithStock,
      orders,
      transactions,
      conversations,

      addCustomer: (data) => {
        const customer = { ...data, id: nextId(customers, 'CUS', 1001), joined: new Date().toISOString() }
        setCustomers((list) => [...list, customer])
        notify('customer', 'New customer added', `${customer.name} was added to your customers`)
        return customer
      },
      updateCustomer: (id, patch) => setCustomers((list) => list.map((c) => (c.id === id ? { ...c, ...patch } : c))),
      deleteCustomer: (id) => setCustomers((list) => list.filter((c) => c.id !== id)),

      addProduct: (data) => {
        const product = { ...data, id: nextId(products, 'PRD', 2001), createdAt: new Date().toISOString() }
        setProducts((list) => [product, ...list])
        notify('system', 'Product created', `${product.name} is now in your catalogue`)
        return product
      },
      updateProduct: (id, patch) => setProducts((list) => list.map((p) => (p.id === id ? { ...p, ...patch } : p))),
      deleteProduct: (id) => setProducts((list) => list.filter((p) => p.id !== id)),

      updateOrder: (id, patch) => {
        setOrders((list) =>
          list.map((o) => {
            if (o.id !== id) return o
            const next = { ...o, ...patch }
            // Keep payment status sensible when an order is cancelled.
            if (patch.status === 'Cancelled' && o.paymentStatus === 'Paid') next.paymentStatus = 'Refunded'
            return next
          }),
        )
        if (patch.status) notify('order', 'Order updated', `${id} marked as ${patch.status}`)
      },

      sendMessage: (conversationId, text, from = 'me') =>
        setConversations((list) =>
          list.map((c) =>
            c.id === conversationId
              ? {
                  ...c,
                  unread: from === 'them' ? c.unread + 1 : c.unread,
                  messages: [...c.messages, { id: `${c.id}-${Date.now()}`, from, text, time: new Date().toISOString() }],
                }
              : c,
          ),
        ),
      markConversationRead: (conversationId) =>
        setConversations((list) => list.map((c) => (c.id === conversationId && c.unread ? { ...c, unread: 0 } : c))),

      resetDemoData: () => {
        const seed = regenerateSeed()
        setCustomers(seed.customers)
        setProducts(seed.products)
        setOrders(seed.orders)
        setConversations(seed.conversations)
        resetNotifications(seed.notifications)
      },
    }),
    [customersWithStats, productsWithStock, orders, transactions, conversations, customers, products, notify, resetNotifications, setCustomers, setProducts, setOrders, setConversations],
  )

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

export const useData = () => useContext(DataContext)

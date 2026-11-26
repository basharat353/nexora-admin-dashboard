# Nexora Analytics â€” SaaS Admin Dashboard

A professional SaaS admin dashboard built with **React + Vite**. It runs entirely in the browser: all figures are **generated sample data**, stored in LocalStorage. There is no backend, and sign-in is a **demo only** (not real or secure authentication).

## Features

- **Dashboard** â€” KPI cards with sparklines, revenue overview (current vs previous period), monthly sales, sales by category, customer growth, recent orders, top products, CSV export
- **Analytics** â€” revenue trends, customer acquisition by channel, sales performance, conversion performance, category performance, year-over-year monthly comparison
- **Customers** â€” search, filter, sort, paginate, add / edit / delete with confirmation, CSV export
- **Products** â€” image upload, category and stock filters, add / edit / delete, inventory stats
- **Orders** â€” status tabs, search, payment/date filters, inline status updates, order details modal, pagination
- **Transactions** â€” payment history with status, method and date filters, CSV export
- **Reports** â€” sales, customer and revenue reports, downloadable as CSV
- **Messages** â€” conversation list and chat with simulated replies
- **Notifications** â€” mark as read, mark all as read, delete, clear all, filter by type
- **Settings & Profile** â€” light/dark/system theme, notification preferences, language preference (UI only), account settings, profile editing with avatar upload
- Toasts, confirmation dialogs, form validation and a responsive layout (desktop down to 375px)

## Demo sign-in

| Email | Password |
| --- | --- |
| `admin@nexora.io` | `demo1234` |

## Run locally (Windows PowerShell)

```powershell
cd C:\Users\PC\Desktop\portfolio projects\saas-admin-dashboard
npm install        # only needed the first time, or after cloning
npm run dev        # then open http://localhost:5173
```

Other scripts:

```powershell
npm run build      # production build into /dist
npm run preview    # serve the production build locally
npm run lint       # run the linter
```

## Project structure

```
src/
  assets/      static assets
  components/  reusable UI (sidebar, topbar, modal, charts, tablesâ€¦)
  context/     Theme, Toast, Auth, Settings, Notification and Data providers
  data/        catalogue constants + sample data generator
  hooks/       useLocalStorage, useSort/usePagination, useClickOutside
  layouts/     DashboardLayout (sidebar + topbar + page outlet)
  pages/       Dashboard, Analytics, Customers, Products, Orders, â€¦
  styles/      design tokens, base, layout, components, pages CSS
  utils/       analytics calculations, dates, formatting, CSV export
  App.jsx      routes and providers
  main.jsx     entry point
```

## Resetting data

Go to **Settings â†’ Data & privacy â†’ Reset demo data** to regenerate fresh sample data for today's date.

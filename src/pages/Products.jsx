import { useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Plus, Pencil, Trash2, Package, TriangleAlert, PackageX, Wallet, Upload, X } from 'lucide-react'
import { useData } from '../context/DataContext'
import { useToast } from '../context/ToastContext'
import { useSort, usePagination } from '../hooks/useTable'
import Modal from '../components/Modal'
import ConfirmDialog from '../components/ConfirmDialog'
import ProductThumb from '../components/ProductThumb'
import { Badge, Card, EmptyState, Field, MiniStat, PageHeader, Pagination, SampleTag, SearchInput, SelectFilter, SortHeader } from '../components/ui'
import { formatCurrency, formatNumber } from '../utils/format'
import { CATEGORIES, PRODUCT_STATUSES, STOCK_STATUSES, LOW_STOCK_LIMIT, stockStatus } from '../data/catalog'

const EMPTY = { name: '', sku: '', category: 'Electronics', price: '', stock: '', status: 'Active', image: '', description: '' }
const MAX_IMAGE_BYTES = 400 * 1024

function ProductForm({ initial, onClose, onSave, existingSkus }) {
  const [form, setForm] = useState(initial ? { ...EMPTY, ...initial, price: String(initial.price), stock: String(initial.stock) } : EMPTY)
  const [errors, setErrors] = useState({})
  const fileRef = useRef(null)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const onFile = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) return setErrors({ ...errors, image: 'Please choose an image file.' })
    if (file.size > MAX_IMAGE_BYTES) return setErrors({ ...errors, image: 'Image must be smaller than 400 KB (it is stored in your browser).' })
    const reader = new FileReader()
    reader.onload = () => {
      setForm((f) => ({ ...f, image: reader.result }))
      setErrors((er) => ({ ...er, image: undefined }))
    }
    reader.readAsDataURL(file)
  }

  const submit = (e) => {
    e.preventDefault()
    const next = {}
    const price = Number(form.price)
    const stock = Number(form.stock)
    if (form.name.trim().length < 2) next.name = 'Product name must be at least 2 characters.'
    if (!form.price || !Number.isFinite(price) || price <= 0) next.price = 'Enter a price greater than 0.'
    if (form.stock === '' || !Number.isInteger(stock) || stock < 0) next.stock = 'Stock must be a whole number (0 or more).'
    const sku = form.sku.trim().toUpperCase()
    if (sku && existingSkus.includes(sku)) next.sku = 'This SKU is already used by another product.'
    setErrors(next)
    if (Object.keys(next).length) return
    onSave({
      ...form,
      name: form.name.trim(),
      sku: sku || `NX-${form.category.slice(0, 3).toUpperCase()}-${Math.floor(Math.random() * 900 + 100)}`,
      price: Math.round(price * 100) / 100,
      stock,
      description: form.description.trim(),
    })
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title={initial ? 'Edit product' : 'Add product'}
      subtitle={initial ? `Update ${initial.name}` : 'Add a new item to your catalogue'}
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" type="submit" form="product-form">{initial ? 'Save changes' : 'Add product'}</button>
        </>
      }
    >
      <form id="product-form" className="form-grid" onSubmit={submit} noValidate>
        <div className="field span-full image-field">
          <label>Product image</label>
          <div className="image-picker">
            <ProductThumb product={form} size={72} />
            <div className="image-picker-actions">
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => fileRef.current?.click()}>
                <Upload size={15} /> Upload image
              </button>
              {form.image && (
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setForm({ ...form, image: '' })}>
                  <X size={15} /> Remove
                </button>
              )}
              <input ref={fileRef} type="file" accept="image/*" hidden onChange={onFile} />
              <span className={errors.image ? 'field-error' : 'field-hint'}>{errors.image || 'PNG or JPG up to 400 KB, or paste an image URL below.'}</span>
            </div>
          </div>
          <input className="input" value={form.image.startsWith('data:') ? '' : form.image} onChange={set('image')} placeholder="https://… (optional image URL)" aria-label="Image URL" />
        </div>
        <Field label="Product name *" error={errors.name} htmlFor="p-name">
          <input id="p-name" className="input" value={form.name} onChange={set('name')} placeholder="e.g. Aurora Pro Laptop" />
        </Field>
        <Field label="SKU" error={errors.sku} hint="Leave empty to auto-generate" htmlFor="p-sku">
          <input id="p-sku" className="input" value={form.sku} onChange={set('sku')} placeholder="NX-ELE-100" />
        </Field>
        <Field label="Category" htmlFor="p-category">
          <select id="p-category" className="select" value={form.category} onChange={set('category')}>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </Field>
        <Field label="Status" htmlFor="p-status">
          <select id="p-status" className="select" value={form.status} onChange={set('status')}>
            {PRODUCT_STATUSES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </Field>
        <Field label="Price (USD) *" error={errors.price} htmlFor="p-price">
          <input id="p-price" className="input" type="number" min="0" step="0.01" value={form.price} onChange={set('price')} placeholder="0.00" />
        </Field>
        <Field label="Stock quantity *" error={errors.stock} hint={`${LOW_STOCK_LIMIT} or fewer counts as low stock`} htmlFor="p-stock">
          <input id="p-stock" className="input" type="number" min="0" step="1" value={form.stock} onChange={set('stock')} placeholder="0" />
        </Field>
        <Field label="Description" htmlFor="p-desc">
          <textarea id="p-desc" className="input textarea" rows={3} value={form.description} onChange={set('description')} placeholder="Short product description" />
        </Field>
      </form>
    </Modal>
  )
}

export default function Products() {
  const { products, addProduct, updateProduct, deleteProduct } = useData()
  const toast = useToast()
  const [params] = useSearchParams()
  const [query, setQuery] = useState(params.get('q') || '')
  const [category, setCategory] = useState('all')
  const [stock, setStock] = useState('all')
  const [status, setStatus] = useState('all')
  const [editing, setEditing] = useState(null)
  const [toDelete, setToDelete] = useState(null)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return products.filter(
      (p) =>
        (category === 'all' || p.category === category) &&
        (stock === 'all' || p.stockStatus === stock) &&
        (status === 'all' || p.status === status) &&
        (!q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)),
    )
  }, [products, query, category, stock, status])

  const { sorted, sortKey, sortDir, toggleSort } = useSort(filtered, 'name', 'asc')
  const pager = usePagination(sorted, 8)

  const stats = {
    total: products.length,
    low: products.filter((p) => p.stockStatus === 'Low Stock').length,
    out: products.filter((p) => p.stockStatus === 'Out of Stock').length,
    value: products.reduce((s, p) => s + p.price * p.stock, 0),
  }

  const resetPage = (fn) => (v) => {
    fn(v)
    pager.setPage(1)
  }

  const save = (data) => {
    if (editing === 'new') {
      addProduct(data)
      toast.success('Product added', `${data.name} is now in your catalogue.`)
    } else {
      updateProduct(editing.id, data)
      toast.success('Product updated', `${data.name} was saved.`)
    }
    setEditing(null)
  }

  const skus = products.filter((p) => editing === 'new' || p.id !== editing?.id).map((p) => p.sku.toUpperCase())
  const maxStock = Math.max(100, ...products.map((p) => p.stock))

  return (
    <div className="page">
      <PageHeader
        title="Products"
        subtitle={<>Catalogue, pricing and inventory <SampleTag /></>}
        actions={<button className="btn btn-primary" onClick={() => setEditing('new')}><Plus size={16} /> Add product</button>}
      />

      <div className="grid grid-4">
        <MiniStat icon={Package} tone="blue" label="Total products" value={formatNumber(stats.total)} />
        <MiniStat icon={TriangleAlert} tone="amber" label="Low stock" value={formatNumber(stats.low)} />
        <MiniStat icon={PackageX} tone="rose" label="Out of stock" value={formatNumber(stats.out)} />
        <MiniStat icon={Wallet} tone="violet" label="Inventory value" value={formatCurrency(stats.value, { compact: true })} />
      </div>

      <Card bodyClass="flush">
        <div className="toolbar">
          <SearchInput value={query} onChange={resetPage(setQuery)} placeholder="Search name, SKU or category…" label="Search products" />
          <div className="toolbar-filters">
            <SelectFilter label="Filter by category" value={category} onChange={resetPage(setCategory)} options={[{ value: 'all', label: 'All categories' }, ...CATEGORIES]} />
            <SelectFilter label="Filter by stock status" value={stock} onChange={resetPage(setStock)} options={[{ value: 'all', label: 'All stock levels' }, ...STOCK_STATUSES]} />
            <SelectFilter label="Filter by product status" value={status} onChange={resetPage(setStatus)} options={[{ value: 'all', label: 'All statuses' }, ...PRODUCT_STATUSES]} />
          </div>
        </div>

        {pager.total === 0 ? (
          <EmptyState icon={Package} title="No products found" message="Adjust your search or filters." action={<button className="btn btn-secondary" onClick={() => { setQuery(''); setCategory('all'); setStock('all'); setStatus('all') }}>Clear filters</button>} />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <SortHeader label="Product" sortKey="name" current={sortKey} dir={sortDir} onSort={toggleSort} />
                  <SortHeader label="Category" sortKey="category" current={sortKey} dir={sortDir} onSort={toggleSort} />
                  <SortHeader label="Price" sortKey="price" current={sortKey} dir={sortDir} onSort={toggleSort} align="right" />
                  <SortHeader label="Stock" sortKey="stock" current={sortKey} dir={sortDir} onSort={toggleSort} />
                  <th>Stock status</th>
                  <SortHeader label="Status" sortKey="status" current={sortKey} dir={sortDir} onSort={toggleSort} />
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {pager.pageRows.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div className="cell-user">
                        <ProductThumb product={p} size={42} />
                        <div>
                          <strong>{p.name}</strong>
                          <small className="mono">{p.sku}</small>
                        </div>
                      </div>
                    </td>
                    <td className="muted nowrap">{p.category}</td>
                    <td className="text-right strong">{formatCurrency(p.price, { cents: p.price % 1 !== 0 })}</td>
                    <td>
                      <div className="stock-cell">
                        <span>{formatNumber(p.stock)}</span>
                        <span className="progress"><span className={`stock-${stockStatus(p.stock).split(' ')[0].toLowerCase()}`} style={{ width: `${Math.min(100, (p.stock / maxStock) * 100)}%` }} /></span>
                      </div>
                    </td>
                    <td><Badge>{p.stockStatus}</Badge></td>
                    <td><Badge>{p.status}</Badge></td>
                    <td className="text-right">
                      <div className="row-actions">
                        <button className="icon-btn icon-btn-sm" onClick={() => setEditing(p)} aria-label={`Edit ${p.name}`} title="Edit"><Pencil size={15} /></button>
                        <button className="icon-btn icon-btn-sm danger" onClick={() => setToDelete(p)} aria-label={`Delete ${p.name}`} title="Delete"><Trash2 size={15} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={pager.page} totalPages={pager.totalPages} onChange={pager.setPage} total={pager.total} pageSize={pager.pageSize} />
      </Card>

      {editing && <ProductForm initial={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSave={save} existingSkus={skus} />}
      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete product?"
        message={toDelete ? `“${toDelete.name}” will be removed from your catalogue. Existing orders are not affected.` : ''}
        confirmLabel="Delete product"
        onConfirm={() => {
          deleteProduct(toDelete.id)
          toast.success('Product deleted', `${toDelete.name} was removed.`)
          setToDelete(null)
        }}
        onCancel={() => setToDelete(null)}
      />
    </div>
  )
}

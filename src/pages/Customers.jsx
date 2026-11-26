import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Plus, Pencil, Trash2, Users, UserCheck, UserPlus, Download, UserX } from 'lucide-react'
import { useData } from '../context/DataContext'
import { useToast } from '../context/ToastContext'
import { useSort, usePagination } from '../hooks/useTable'
import Modal from '../components/Modal'
import ConfirmDialog from '../components/ConfirmDialog'
import { Avatar, Badge, Card, EmptyState, Field, MiniStat, PageHeader, Pagination, SampleTag, SearchInput, SelectFilter, SortHeader } from '../components/ui'
import { formatCurrency, formatDate, formatNumber, isValidEmail } from '../utils/format'
import { downloadCSV, fileStamp } from '../utils/csv'
import { CHANNELS, CUSTOMER_STATUSES } from '../data/catalog'

const EMPTY = { name: '', email: '', phone: '', location: '', status: 'Active', channel: 'Organic Search' }

function CustomerForm({ open, initial, onClose, onSave, existingEmails }) {
  const [form, setForm] = useState(initial || EMPTY)
  const [errors, setErrors] = useState({})
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = (e) => {
    e.preventDefault()
    const next = {}
    if (form.name.trim().length < 2) next.name = 'Name must be at least 2 characters.'
    if (!isValidEmail(form.email)) next.email = 'Enter a valid email address.'
    else if (existingEmails.includes(form.email.trim().toLowerCase())) next.email = 'A customer with this email already exists.'
    if (form.phone && !/^[+\d\s()-]{7,20}$/.test(form.phone)) next.phone = 'Use digits, spaces, +, ( ) or - only.'
    setErrors(next)
    if (Object.keys(next).length) return
    onSave({ ...form, name: form.name.trim(), email: form.email.trim().toLowerCase(), location: form.location.trim() || 'Unknown' })
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? 'Edit customer' : 'Add customer'}
      subtitle={initial ? `Update details for ${initial.name}` : 'Create a new customer record'}
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" type="submit" form="customer-form">{initial ? 'Save changes' : 'Add customer'}</button>
        </>
      }
    >
      <form id="customer-form" className="form-grid" onSubmit={submit} noValidate>
        <Field label="Full name *" error={errors.name} htmlFor="c-name">
          <input id="c-name" className="input" value={form.name} onChange={set('name')} placeholder="e.g. Jordan Lee" />
        </Field>
        <Field label="Email *" error={errors.email} htmlFor="c-email">
          <input id="c-email" className="input" type="email" value={form.email} onChange={set('email')} placeholder="name@company.com" />
        </Field>
        <Field label="Phone" error={errors.phone} htmlFor="c-phone">
          <input id="c-phone" className="input" value={form.phone} onChange={set('phone')} placeholder="+1 (555) 000-0000" />
        </Field>
        <Field label="Location" htmlFor="c-location">
          <input id="c-location" className="input" value={form.location} onChange={set('location')} placeholder="City, Country" />
        </Field>
        <Field label="Status" htmlFor="c-status">
          <select id="c-status" className="select" value={form.status} onChange={set('status')}>
            {CUSTOMER_STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </Field>
        <Field label="Acquisition channel" htmlFor="c-channel">
          <select id="c-channel" className="select" value={form.channel} onChange={set('channel')}>
            {CHANNELS.map((s) => <option key={s}>{s}</option>)}
          </select>
        </Field>
      </form>
    </Modal>
  )
}

export default function Customers() {
  const { customers, addCustomer, updateCustomer, deleteCustomer } = useData()
  const toast = useToast()
  const [params] = useSearchParams()
  const [query, setQuery] = useState(params.get('q') || '')
  const [status, setStatus] = useState('all')
  const [channel, setChannel] = useState('all')
  const [editing, setEditing] = useState(null) // null | 'new' | customer
  const [toDelete, setToDelete] = useState(null)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return customers.filter(
      (c) =>
        (status === 'all' || c.status === status) &&
        (channel === 'all' || c.channel === channel) &&
        (!q || c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q) || c.id.toLowerCase().includes(q) || c.location.toLowerCase().includes(q)),
    )
  }, [customers, query, status, channel])

  const { sorted, sortKey, sortDir, toggleSort } = useSort(filtered, 'joined', 'desc')
  const pager = usePagination(sorted, 10)

  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
  const stats = {
    total: customers.length,
    active: customers.filter((c) => c.status === 'Active').length,
    inactive: customers.filter((c) => c.status === 'Inactive').length,
    newThisMonth: customers.filter((c) => new Date(c.joined) >= monthStart).length,
  }

  const resetPage = (fn) => (v) => {
    fn(v)
    pager.setPage(1)
  }

  const save = (data) => {
    if (editing === 'new') {
      const c = addCustomer(data)
      toast.success('Customer added', `${c.name} has been created.`)
    } else {
      updateCustomer(editing.id, data)
      toast.success('Customer updated', `${data.name}'s details were saved.`)
    }
    setEditing(null)
  }

  const confirmDelete = () => {
    deleteCustomer(toDelete.id)
    toast.success('Customer deleted', `${toDelete.name} was removed.`)
    setToDelete(null)
  }

  const exportCsv = () => {
    downloadCSV(`nexora-customers-${fileStamp()}`, sorted, [
      { key: 'id', label: 'Customer ID' },
      { key: 'name', label: 'Name' },
      { key: 'email', label: 'Email' },
      { key: 'phone', label: 'Phone' },
      { key: 'location', label: 'Location' },
      { key: 'status', label: 'Status' },
      { key: 'channel', label: 'Channel' },
      { label: 'Registered', value: (r) => formatDate(r.joined) },
      { key: 'totalOrders', label: 'Total orders' },
      { key: 'totalSpent', label: 'Total spent (USD)' },
    ])
    toast.success('Export complete', `${sorted.length} customers downloaded as CSV.`)
  }

  const emails = customers.filter((c) => editing === 'new' || c.id !== editing?.id).map((c) => c.email.toLowerCase())

  return (
    <div className="page">
      <PageHeader
        title="Customers"
        subtitle={<>Manage your customer base <SampleTag /></>}
        actions={
          <>
            <button className="btn btn-secondary" onClick={exportCsv}><Download size={16} /> Export</button>
            <button className="btn btn-primary" onClick={() => setEditing('new')}><Plus size={16} /> Add customer</button>
          </>
        }
      />

      <div className="grid grid-4">
        <MiniStat icon={Users} tone="blue" label="Total customers" value={formatNumber(stats.total)} />
        <MiniStat icon={UserCheck} tone="emerald" label="Active" value={formatNumber(stats.active)} />
        <MiniStat icon={UserX} tone="rose" label="Inactive" value={formatNumber(stats.inactive)} />
        <MiniStat icon={UserPlus} tone="violet" label="New this month" value={formatNumber(stats.newThisMonth)} />
      </div>

      <Card bodyClass="flush">
        <div className="toolbar">
          <SearchInput value={query} onChange={resetPage(setQuery)} placeholder="Search name, email, ID or location…" label="Search customers" />
          <div className="toolbar-filters">
            <SelectFilter label="Filter by status" value={status} onChange={resetPage(setStatus)} options={[{ value: 'all', label: 'All statuses' }, ...CUSTOMER_STATUSES]} />
            <SelectFilter label="Filter by channel" value={channel} onChange={resetPage(setChannel)} options={[{ value: 'all', label: 'All channels' }, ...CHANNELS]} />
          </div>
        </div>

        {pager.total === 0 ? (
          <EmptyState icon={Users} title="No customers found" message="Try a different search or clear the filters." action={<button className="btn btn-secondary" onClick={() => { setQuery(''); setStatus('all'); setChannel('all') }}>Clear filters</button>} />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <SortHeader label="Customer" sortKey="name" current={sortKey} dir={sortDir} onSort={toggleSort} />
                  <SortHeader label="Status" sortKey="status" current={sortKey} dir={sortDir} onSort={toggleSort} />
                  <th>Location</th>
                  <SortHeader label="Registered" sortKey="joined" current={sortKey} dir={sortDir} onSort={toggleSort} />
                  <SortHeader label="Orders" sortKey="totalOrders" current={sortKey} dir={sortDir} onSort={toggleSort} align="right" />
                  <SortHeader label="Total spent" sortKey="totalSpent" current={sortKey} dir={sortDir} onSort={toggleSort} align="right" />
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {pager.pageRows.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <div className="cell-user">
                        <Avatar name={c.name} size={36} />
                        <div>
                          <strong>{c.name}</strong>
                          <small>{c.email}</small>
                        </div>
                      </div>
                    </td>
                    <td><Badge>{c.status}</Badge></td>
                    <td className="muted nowrap">{c.location}</td>
                    <td className="muted nowrap">{formatDate(c.joined)}</td>
                    <td className="text-right">{formatNumber(c.totalOrders)}</td>
                    <td className="text-right strong">{formatCurrency(c.totalSpent)}</td>
                    <td className="text-right">
                      <div className="row-actions">
                        <button className="icon-btn icon-btn-sm" onClick={() => setEditing(c)} aria-label={`Edit ${c.name}`} title="Edit"><Pencil size={15} /></button>
                        <button className="icon-btn icon-btn-sm danger" onClick={() => setToDelete(c)} aria-label={`Delete ${c.name}`} title="Delete"><Trash2 size={15} /></button>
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

      {editing && (
        <CustomerForm
          open
          initial={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSave={save}
          existingEmails={emails}
        />
      )}
      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete customer?"
        message={toDelete ? `“${toDelete.name}” will be permanently removed. Their past orders stay in your order history.` : ''}
        confirmLabel="Delete customer"
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  )
}

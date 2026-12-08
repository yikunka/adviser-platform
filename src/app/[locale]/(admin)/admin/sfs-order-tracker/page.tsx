'use client'

import { useEffect, useMemo, useState } from 'react'
import { Link } from '@/i18n/navigation'
import { ListChecks, Search } from 'lucide-react'
import { SfsProductionTracker } from '@/components/sfs/SfsProductionTracker'
import type { ProjectCollectionStatus, ProjectInvoicingStatus } from '@/lib/adviser/project-labels'
import { SFS_TRACKER_STAGES, type SfsTrackerStage } from '@/lib/sfs/order-tracker'

const STATUS_VALUES = ['PENDING', 'QUOTED', 'CONFIRMED', 'COMPLETED'] as const

const STATUS_STYLE: Record<string, { bg: string; color: string; label: string }> = {
  PENDING:   { bg: 'rgba(201,169,110,0.12)', color: '#C9A96E', label: 'Pending' },
  QUOTED:    { bg: 'rgba(59,130,246,0.12)',  color: '#3b82f6', label: 'Quoted' },
  CONFIRMED: { bg: 'rgba(16,185,129,0.12)',  color: '#10b981', label: 'Confirm' },
  COMPLETED: { bg: 'rgba(120,113,108,0.15)', color: '#7A7060', label: 'Complete' },
}

type TrackingRow = {
  id: string
  sampleCode: string | null
  memorialName: string
  clientName: string
  customerInternalOrderCode?: string | null
  customerId?: string | null
  customerLabel?: string
  status: string
  stages: SfsTrackerStage[]
  stageKey: string
  stageLabel: string
  stageNumber: number
  stageState: 'done' | 'current' | 'upcoming'
  invoicingStatus: ProjectInvoicingStatus
  collectionStatus: ProjectCollectionStatus
}

type CustomerOption = {
  key: string
  label: string
}

export default function AdminSfsOrderTrackerPage() {
  const [orders, setOrders] = useState<TrackingRow[]>([])
  const [customers, setCustomers] = useState<CustomerOption[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [stageKey, setStageKey] = useState('')
  const [status, setStatus] = useState('')
  const [customerKey, setCustomerKey] = useState('')

  useEffect(() => {
    let cancelled = false
    fetch('/api/sfsdiamond/admin/orders/tracker')
      .then(async res => {
        const json = await res.json().catch(() => ({}))
        if (!res.ok) throw new Error(json.error || 'Failed to load orders')
        return json
      })
      .then(json => {
        if (!cancelled) {
          setOrders(Array.isArray(json.orders) ? json.orders : [])
          setCustomers(Array.isArray(json.customers) ? json.customers : [])
        }
      })
      .catch(() => {
        if (!cancelled) {
          setOrders([])
          setCustomers([])
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return orders.filter(order => {
      if (status && order.status !== status) return false
      if (stageKey && order.stageKey !== stageKey) return false
      if (customerKey) {
        const key = order.customerId ?? `client:${order.clientName}`
        if (key !== customerKey) return false
      }
      if (!q) return true
      const haystack = [
        order.sampleCode,
        order.memorialName,
        order.clientName,
        order.customerLabel,
        order.customerInternalOrderCode,
      ].filter(Boolean).join(' ').toLowerCase()
      return haystack.includes(q)
    })
  }, [orders, search, stageKey, status, customerKey])

  const hasFilter = Boolean(search.trim() || stageKey || status || customerKey)

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: 'var(--foreground)' }}>
          Order tracking
        </h1>
        <p className="text-sm mt-1" style={{ color: 'var(--muted-foreground)' }}>
          {loading ? 'Loading…' : `${filtered.length} open order${filtered.length === 1 ? '' : 's'}`}
        </p>
      </div>

      <div className="rounded-xl p-4 space-y-3" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
        <div className="flex flex-wrap gap-3 items-center">
          <div className="relative max-w-sm flex-1 min-w-[14rem]">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--muted-foreground)' }} />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search name, client, sample code, customer order…"
              className="w-full pl-8 pr-3 py-2 rounded-lg text-sm outline-none"
              style={{ background: 'var(--surface-input)', border: '1px solid var(--border-subtle)', color: 'var(--foreground)' }}
              onFocus={e => (e.currentTarget.style.borderColor = '#C9A96E')}
              onBlur={e => (e.currentTarget.style.borderColor = 'var(--border-subtle)')}
            />
          </div>
          <select
            value={customerKey}
            onChange={e => setCustomerKey(e.target.value)}
            className="max-w-xs rounded-lg px-3 py-2 text-sm outline-none"
            style={{
              background: 'var(--surface-input)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--foreground)',
              minWidth: '12rem',
            }}
            aria-label="Filter by customer"
          >
            <option value="">All customers</option>
            {customers.map(customer => (
              <option key={customer.key} value={customer.key}>
                {customer.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by order status">
          <button
            type="button"
            onClick={() => setStatus('')}
            className="px-2.5 py-1 rounded-full text-xs font-semibold"
            style={{
              background: !status ? 'rgba(201,169,110,0.2)' : 'rgba(201,169,110,0.06)',
              color: !status ? '#C9A96E' : 'var(--muted-foreground)',
              border: !status ? '1px solid #C9A96E' : '1px solid transparent',
            }}
          >
            All statuses
          </button>
          {STATUS_VALUES.map(value => {
            const style = STATUS_STYLE[value]
            const active = status === value
            return (
              <button
                key={value}
                type="button"
                onClick={() => setStatus(value)}
                className="px-2.5 py-1 rounded-full text-xs font-semibold"
                style={{
                  background: style.bg,
                  color: style.color,
                  border: active ? `1px solid ${style.color}` : '1px solid transparent',
                  opacity: active || !status ? 1 : 0.5,
                }}
              >
                {style.label}
              </button>
            )
          })}
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by production stage">
          <button
            type="button"
            onClick={() => setStageKey('')}
            className="px-2.5 py-1 rounded-full text-xs font-semibold"
            style={{
              background: !stageKey ? 'rgba(201,169,110,0.2)' : 'rgba(201,169,110,0.06)',
              color: !stageKey ? '#C9A96E' : 'var(--muted-foreground)',
              border: !stageKey ? '1px solid #C9A96E' : '1px solid transparent',
            }}
          >
            All stages
          </button>
          {SFS_TRACKER_STAGES.map((stage, index) => {
            const active = stageKey === stage.key
            return (
              <button
                key={stage.key}
                type="button"
                onClick={() => setStageKey(stage.key)}
                className="px-2.5 py-1 rounded-full text-xs font-semibold"
                style={{
                  background: active ? 'rgba(201,169,110,0.2)' : 'rgba(201,169,110,0.06)',
                  color: active ? '#C9A96E' : 'var(--muted-foreground)',
                  border: active ? '1px solid #C9A96E' : '1px solid transparent',
                  opacity: active || !stageKey ? 1 : 0.55,
                }}
              >
                {index + 1}. {stage.label}
              </button>
            )
          })}
        </div>
      </div>

      {loading || filtered.length === 0 ? (
        <div className="rounded-xl overflow-hidden" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
          {loading ? (
            <div className="py-16 text-center text-sm" style={{ color: 'var(--muted-foreground)' }}>Loading…</div>
          ) : (
            <div className="flex flex-col items-center justify-center py-16 gap-3">
              <ListChecks size={32} style={{ color: '#C9A96E', opacity: 0.4 }} />
              <p className="text-sm" style={{ color: 'var(--muted-foreground)' }}>
                {orders.length === 0
                  ? 'No open orders.'
                  : hasFilter
                    ? 'No orders match your filters.'
                    : 'No open orders.'}
              </p>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map(order => {
            const delivery = order.stages?.find(stage => stage.key === 'delivery')
            const deliveryWarning = delivery && delivery.state !== 'upcoming' && order.collectionStatus !== 'PAID'
              ? 'Delivery is not blocked, but payment has not been received in full.'
              : null
            const statusStyle = STATUS_STYLE[order.status]
            return (
              <Link key={order.id} href={`/admin/sfs-orders/${order.id}`} className="block space-y-2">
                <div className="flex flex-wrap items-baseline justify-between gap-2 px-1">
                  <p className="text-sm font-medium" style={{ color: 'var(--foreground)' }}>
                    {order.sampleCode ? (
                      <span className="mr-2 font-mono text-xs" style={{ color: '#C9A96E' }}>{order.sampleCode}</span>
                    ) : null}
                    {order.memorialName}
                    {order.customerInternalOrderCode?.trim() ? (
                      <span className="ml-2 text-xs font-normal" style={{ color: 'var(--muted-foreground)' }}>
                        Ref: {order.customerInternalOrderCode.trim()}
                      </span>
                    ) : null}
                    {statusStyle ? (
                      <span
                        className="ml-2 px-2 py-0.5 rounded-full text-[10px] font-semibold align-middle"
                        style={{ background: statusStyle.bg, color: statusStyle.color }}
                      >
                        {statusStyle.label}
                      </span>
                    ) : null}
                  </p>
                  <p className="text-xs" style={{ color: 'var(--muted-foreground)' }}>
                    {order.customerLabel || order.clientName}
                  </p>
                </div>
                <SfsProductionTracker
                  stages={order.stages ?? []}
                  invoicingStatus={order.invoicingStatus}
                  collectionStatus={order.collectionStatus}
                  deliveryWarning={deliveryWarning}
                />
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}

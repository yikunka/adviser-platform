import { NextResponse } from 'next/server'
import { requireRole } from '@/lib/auth/rbac'
import { prisma } from '@/lib/db/prisma'
import { summarizeProjectBilling } from '@/lib/adviser/project-labels'
import { buildSfsOrderTracker } from '@/lib/sfs/order-tracker'

export async function GET() {
  const { error } = await requireRole('STAFF', { adminMenu: 'sfsOrders' })
  if (error) return error

  const orders = await prisma.sfsOrder.findMany({
    where: { status: { not: 'CANCELLED' } },
    orderBy: { createdAt: 'asc' },
    select: {
      id: true,
      sampleCode: true,
      memorialName: true,
      clientName: true,
      customerInternalOrderCode: true,
      customerId: true,
      status: true,
      createdAt: true,
      packageArrivedHkAt: true,
      sampleReceivedAt: true,
      chemTransformStartAt: true,
      chemTransformEndAt: true,
      cvdStartAt: true,
      cvdEndAt: true,
      craftingStartAt: true,
      craftingEndAt: true,
      igiCertificationAt: true,
      jewelrySettingEndAt: true,
      deliveryAt: true,
      stepPlan: true,
      steps: {
        select: { id: true, phase: true, stepNumber: true, particular: true, planStepId: true, recordedAt: true },
      },
      invoices: { select: { status: true } },
      customer: { select: { id: true, name: true, company: true } },
    },
  })

  const rows = orders.map(order => {
    const stages = buildSfsOrderTracker(order)
    const current = stages.find(stage => stage.state === 'current') ?? stages[stages.length - 1]
    const billing = summarizeProjectBilling(order.invoices.map(invoice => invoice.status))
    const customerLabel = order.customer
      ? [order.customer.company?.trim(), order.customer.name.trim()].filter(Boolean).join(' · ') || order.clientName
      : order.clientName
    return {
      id: order.id,
      sampleCode: order.sampleCode,
      memorialName: order.memorialName,
      clientName: order.clientName,
      customerInternalOrderCode: order.customerInternalOrderCode,
      customerId: order.customerId,
      customerLabel,
      status: order.status,
      stages,
      stageKey: current.key,
      stageLabel: current.label,
      stageNumber: stages.findIndex(stage => stage.key === current.key) + 1,
      stageState: current.state,
      invoicingStatus: billing.invoicingStatus,
      collectionStatus: billing.collectionStatus,
    }
  })

  rows.sort((a, b) => a.stageNumber - b.stageNumber || a.memorialName.localeCompare(b.memorialName))

  const customers = Array.from(
    new Map(
      rows.map(row => {
        const key = row.customerId ?? `client:${row.clientName}`
        return [key, { key, label: row.customerLabel || row.clientName }] as const
      }),
    ).values(),
  ).sort((a, b) => a.label.localeCompare(b.label))

  return NextResponse.json({ orders: rows, customers })
}

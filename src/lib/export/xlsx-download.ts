/** Client-side helpers for downloading Excel (.xlsx) via the `xlsx` package. */

export type XlsxCell = string | number | boolean | null | undefined

export async function downloadJsonAsXlsx(
  rows: Record<string, XlsxCell>[],
  options: { sheetName: string; filename: string },
) {
  if (rows.length === 0) {
    throw new Error('No rows to export')
  }

  const XLSX = await import('xlsx')
  const sheet = XLSX.utils.json_to_sheet(rows)
  const workbook = XLSX.utils.book_new()
  const sheetName = options.sheetName.slice(0, 31) || 'Sheet1'
  XLSX.utils.book_append_sheet(workbook, sheet, sheetName)

  const output = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' })
  const blob = new Blob([output], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = options.filename.endsWith('.xlsx') ? options.filename : `${options.filename}.xlsx`
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export function exportFilename(prefix: string, suffix?: string) {
  const date = new Date().toISOString().slice(0, 10)
  const safePrefix = prefix.replace(/[^\w.-]+/g, '_').replace(/_+/g, '_')
  const safeSuffix = suffix ? `_${suffix.replace(/[^\w.-]+/g, '_')}` : ''
  return `${safePrefix}${safeSuffix}_${date}.xlsx`
}

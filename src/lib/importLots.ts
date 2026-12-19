/** Parsing helpers for bulk-adding register items (e.g. bicycle lots). */

export interface ParsedLabels {
  /** Unique labels, in file order, upper-cased. */
  labels: string[]
  /** Labels that appeared more than once in the input. */
  duplicates: string[]
  /** Blank rows/cells skipped. */
  blanks: number
}

const HEADER_WORDS = [
  'lot',
  'label',
  'id',
  'name',
  'no',
  'number',
  'item',
  'bicycle',
  'carpark',
]

function clean(values: string[]): ParsedLabels {
  const seen = new Set<string>()
  const labels: string[] = []
  const duplicates: string[] = []
  let blanks = 0
  for (const raw of values) {
    const label = String(raw ?? '').trim().toUpperCase()
    if (!label) {
      blanks += 1
      continue
    }
    if (seen.has(label)) {
      if (!duplicates.includes(label)) duplicates.push(label)
      continue
    }
    seen.add(label)
    labels.push(label)
  }
  return { labels, duplicates, blanks }
}

/** Typed list: one lot per line, commas/semicolons/tabs also accepted. */
export function parseTypedList(text: string): ParsedLabels {
  return clean(text.split(/[\n,;\t]+/))
}

/**
 * Rows from a spreadsheet (array of arrays). If a header row names a
 * lot/label/id column, that column is used; otherwise the first column.
 * A header-like first row is skipped either way.
 */
export function rowsToLabels(rows: unknown[][]): ParsedLabels {
  const asText = rows.map((r) => (Array.isArray(r) ? r.map((c) => String(c ?? '')) : []))
  let col = 0
  let start = 0
  const first = asText[0] ?? []
  const headerIdx = first.findIndex((c) =>
    HEADER_WORDS.some((w) => c.trim().toLowerCase().includes(w)),
  )
  if (headerIdx >= 0) {
    col = headerIdx
    start = 1
  } else if (
    first.length &&
    HEADER_WORDS.some((w) => (first[0] ?? '').trim().toLowerCase() === w)
  ) {
    start = 1
  }
  return clean(asText.slice(start).map((r) => r[col] ?? ''))
}

/** Parse an uploaded .xlsx/.xls/.csv file in the browser (SheetJS). */
export async function parseSpreadsheetFile(file: File): Promise<ParsedLabels> {
  const XLSX = await import('xlsx')
  const buf = await file.arrayBuffer()
  const wb = XLSX.read(buf, { type: 'array' })
  const sheetName = wb.SheetNames[0]
  if (!sheetName) throw new Error('That file has no sheets.')
  const rows = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[sheetName], {
    header: 1,
    blankrows: false,
  })
  return rowsToLabels(rows)
}

export function sampleCsv(itemNoun: string): string {
  const noun = itemNoun || 'lot'
  return `${noun}\nB-25\nB-26\nB-27\n`
}

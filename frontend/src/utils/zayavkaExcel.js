const TEMPLATE_HEADERS = [
  'Nomi',
  'Model',
  'Soni',
  "Og'irligi (kg)",
  'Hajmi (m3)',
  "O'lchov birligi",
  'Izoh',
]

export async function downloadCargoTemplate(units = []) {
  const { default: ExcelJS } = await import('exceljs')
  const workbook = new ExcelJS.Workbook()
  const worksheet = workbook.addWorksheet('Yuklar')
  const lookupSheet = workbook.addWorksheet('Lookup')

  const unitValues = units
    .map((unit) => String(unit.short_name || unit.name || '').trim())
    .filter(Boolean)

  const dropdownValues = unitValues.length > 0 ? unitValues : ['dona']

  worksheet.addRow(TEMPLATE_HEADERS)
  worksheet.addRow(['Mahsulot nomi', 'Model-1', 10, 25.5, 0.12, dropdownValues[0], 'B-001'])

  worksheet.columns = [
    { width: 26 },
    { width: 20 },
    { width: 12 },
    { width: 16 },
    { width: 14 },
    { width: 22 },
    { width: 16 },
  ]

  dropdownValues.forEach((value) => {
    lookupSheet.addRow([value])
  })
  lookupSheet.state = 'veryHidden'

  const formula = `=Lookup!$A$1:$A$${dropdownValues.length}`
  for (let row = 2; row <= 500; row += 1) {
    worksheet.getCell(`F${row}`).dataValidation = {
      type: 'list',
      allowBlank: false,
      formulae: [formula],
      showErrorMessage: true,
      errorStyle: 'error',
      errorTitle: "Noto'g'ri qiymat",
      error: "O'lchov birligini ro'yxatdan tanlang",
    }
  }

  const buffer = await workbook.xlsx.writeBuffer()
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'ortiladigan_yuk_shablon.xlsx'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

function normalizeHeader(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[''`]/g, "'")
}

function findUnitId(units, rawValue) {
  const value = String(rawValue || '').trim().toLowerCase()
  if (!value) {
    return null
  }

  const match = units.find(
    (unit) =>
      unit.short_name.toLowerCase() === value || unit.name.toLowerCase() === value,
  )
  return match?.id ?? null
}

function getCellValue(value) {
  if (value == null) return ''
  if (typeof value !== 'object') return value
  if ('result' in value) return value.result ?? ''
  if (Array.isArray(value.richText)) {
    return value.richText.map((item) => item.text || '').join('')
  }
  if ('text' in value) return value.text || ''
  return String(value)
}

function findHeaderIndex(headerRow, candidates) {
  return headerRow.findIndex((cell) => candidates.includes(cell))
}

export function parseCargoExcel(file, units) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()

    reader.onload = async (event) => {
      try {
        const { default: ExcelJS } = await import('exceljs')
        const workbook = new ExcelJS.Workbook()
        await workbook.xlsx.load(event.target.result)
        const worksheet = workbook.worksheets[0]
        const rows = []
        worksheet?.eachRow({ includeEmpty: true }, (row, rowNumber) => {
          rows[rowNumber - 1] = Array.from(row.values)
            .slice(1)
            .map(getCellValue)
        })

        if (rows.length < 2) {
          reject(new Error("Excel fayl bo'sh"))
          return
        }

        const headerRow = rows[0].map(normalizeHeader)
        const indexByHeader = {
          name: findHeaderIndex(headerRow, ['nomi']),
          model: findHeaderIndex(headerRow, ['model']),
          quantity: findHeaderIndex(headerRow, ['soni']),
          weight: findHeaderIndex(headerRow, [
            "og'irligi (kg)",
            "og'irligi",
            'ogirligi (kg)',
            'ogirligi',
            'weight',
          ]),
          volume: findHeaderIndex(headerRow, [
            'hajmi (m3)',
            'hajmi (m³)',
            'hajmi',
            'volume',
            'volume_m3',
          ]),
          unit: findHeaderIndex(headerRow, ["o'lchov birligi", 'olchov birligi']),
          batch: findHeaderIndex(headerRow, ['izoh', 'batch']),
        }

        if (
          indexByHeader.name === -1 ||
          indexByHeader.quantity === -1 ||
          indexByHeader.unit === -1
        ) {
          reject(new Error("Excel shablon ustunlari noto'g'ri"))
          return
        }

        const items = []
        const errors = []

        for (let rowIndex = 1; rowIndex < rows.length; rowIndex += 1) {
          const row = rows[rowIndex]
          const name = String(row[indexByHeader.name] || '').trim()
          const model =
            indexByHeader.model === -1 ? '' : String(row[indexByHeader.model] || '').trim()
          const quantityRaw = row[indexByHeader.quantity]
          const quantity = Number(quantityRaw)
          const weightRaw = indexByHeader.weight === -1 ? '' : row[indexByHeader.weight]
          const weight = weightRaw === '' || weightRaw == null ? 0 : Number(weightRaw)
          const volumeRaw = indexByHeader.volume === -1 ? '' : row[indexByHeader.volume]
          const volume = volumeRaw === '' || volumeRaw == null ? 0 : Number(volumeRaw)
          const unitRaw = row[indexByHeader.unit]
          const batch =
            indexByHeader.batch === -1 ? '' : String(row[indexByHeader.batch] || '').trim()

          const rowEmpty =
            !name &&
            !model &&
            quantityRaw === '' &&
            weightRaw === '' &&
            volumeRaw === '' &&
            !unitRaw &&
            !batch
          if (rowEmpty) {
            continue
          }

          if (!name) {
            errors.push(`${rowIndex + 1}-qator: Nomi kiritilmagan`)
            continue
          }
          if (!Number.isFinite(quantity) || quantity <= 0) {
            errors.push(`${rowIndex + 1}-qator: Soni noto'g'ri`)
            continue
          }
          if (!Number.isFinite(weight) || weight < 0) {
            errors.push(`${rowIndex + 1}-qator: Og'irligi noto'g'ri`)
            continue
          }
          if (!Number.isFinite(volume) || volume < 0) {
            errors.push(`${rowIndex + 1}-qator: Hajmi noto'g'ri`)
            continue
          }

          const measurementUnitId = findUnitId(units, unitRaw)
          if (!measurementUnitId) {
            errors.push(`${rowIndex + 1}-qator: O'lchov birligi topilmadi (${unitRaw})`)
            continue
          }

          items.push({
            name,
            model,
            quantity: String(quantity),
            weight: String(weight),
            volume_m3: String(volume),
            measurement_unit_id: String(measurementUnitId),
            batch,
          })
        }

        if (errors.length > 0) {
          reject(new Error(errors.join('; ')))
          return
        }

        if (items.length === 0) {
          reject(new Error('Excel faylda yuklar topilmadi'))
          return
        }

        resolve(items)
      } catch {
        reject(new Error("Excel faylni o'qib bo'lmadi"))
      }
    }

    reader.onerror = () => reject(new Error("Excel faylni o'qib bo'lmadi"))
    reader.readAsArrayBuffer(file)
  })
}

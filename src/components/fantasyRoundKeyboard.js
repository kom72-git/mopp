export function handleFantasyRoundKeyDown(event) {
  const field = event.target
  const column = field.dataset?.roundColumn
  if (!column || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return

  if (event.key === 'Enter' && field.type === 'checkbox') {
    event.preventDefault()
    if (!event.repeat) field.click()
    return
  }

  if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) return
  const row = field.closest('[data-round-player]')
  if (!row) return
  const rows = [...event.currentTarget.querySelectorAll('[data-round-player]')]
  const rowIndex = rows.indexOf(row)
  if (rowIndex < 0) return

  event.preventDefault()
  if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
    const nextRow = rows[rowIndex + (event.key === 'ArrowDown' ? 1 : -1)]
    nextRow?.querySelector(`[data-round-column="${column}"]`)?.focus()
    return
  }

  const fields = [...row.querySelectorAll('[data-round-column]')]
  const fieldIndex = fields.indexOf(field)
  if (fieldIndex < 0) return
  const forward = event.key === 'ArrowRight'
  const nextField = fields[fieldIndex + (forward ? 1 : -1)]
  if (nextField) {
    nextField.focus()
  } else {
    const nextRow = rows[rowIndex + (forward ? 1 : -1)]
    const nextFields = nextRow ? [...nextRow.querySelectorAll('[data-round-column]')] : []
    nextFields[forward ? 0 : nextFields.length - 1]?.focus()
  }
}

export function handleFantasyHockeyKeyDown(event) {
  const column = event.target.dataset?.roundColumn
  const match = column?.match(/^(best|worst)(Name|Points|Position[ÚOB]|Captain)(?::(\d+))?$/)
  if (!match || !['ArrowUp', 'ArrowDown'].includes(event.key) || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
    handleFantasyRoundKeyDown(event)
    return
  }

  const row = event.target.closest('[data-round-player]')
  if (!row) return
  const rows = [...event.currentTarget.querySelectorAll('[data-round-player]')]
  const rowIndex = rows.indexOf(row)
  if (rowIndex < 0) return

  const [, kind, field, indexText] = match
  const index = Number(indexText || 0)
  const suffix = index ? `:${index}` : ''
  const nextSuffix = `:${index + 1}`
  const previousSuffix = index > 1 ? `:${index - 1}` : ''
  const down = event.key === 'ArrowDown'
  if (field === 'Name' || field.startsWith('Position')) {
    let target
    if (field === 'Name') {
      target = down ? row.querySelector(`[data-round-column="${kind}PositionÚ${suffix}"]`)
        : index ? row.querySelector(`[data-round-column="${kind}PositionÚ${previousSuffix}"]`)
          : rows[rowIndex - 1]?.querySelector(`[data-round-column="${kind}PositionÚ"]`)
    } else {
      target = down ? row.querySelector(`[data-round-column="${kind}Name${nextSuffix}"]`) || rows[rowIndex + 1]?.querySelector(`[data-round-column="${kind}Name"]`)
        : row.querySelector(`[data-round-column="${kind}Name${suffix}"]`)
    }
    event.preventDefault()
    target?.focus()
    return
  }
  const isUpper = field === 'Name' || field === 'Points'
  const targetField = field === 'Points' ? 'Captain' : 'Points'
  const targetRow = isUpper === down ? row : rows[rowIndex + (down ? 1 : -1)]
  event.preventDefault()
  targetRow?.querySelector(`[data-round-column="${kind}${targetField}"]`)?.focus()
}

import test from 'node:test'
import assert from 'node:assert/strict'
import { handleFantasyHockeyKeyDown, handleFantasyRoundKeyDown } from './fantasyRoundKeyboard.js'

function createTable() {
  const rows = Array.from({ length: 3 }, () => {
    const row = { fields: {} }
    for (const [column, type] of [['bestName', 'text'], ['bestPoints', 'number'], ['bestPositionÚ', 'checkbox'], ['bestCaptain', 'checkbox'], ['worstPoints', 'number']]) {
      row.fields[column] = {
        dataset: { roundColumn: column },
        type,
        closest: () => row,
        focus() { this.focused = true },
        click() { this.checked = !this.checked },
      }
    }
    row.querySelector = (selector) => row.fields[selector.match(/"([^"]+)"/)[1]]
    row.querySelectorAll = () => Object.values(row.fields)
    return row
  })
  const table = { querySelectorAll: () => rows }
  const event = (row, column, key, extra = {}) => ({
    target: rows[row].fields[column],
    currentTarget: table,
    key,
    preventDefault() { this.prevented = true },
    ...extra,
  })
  return { rows, event }
}

test('arrow keys move to the same field on adjacent players without changing the value', () => {
  const { rows, event } = createTable()
  rows[1].fields.bestPoints.value = '12'
  const down = event(1, 'bestPoints', 'ArrowDown')
  handleFantasyRoundKeyDown(down)
  assert.equal(down.prevented, true)
  assert.equal(rows[2].fields.bestPoints.focused, true)
  assert.equal(rows[1].fields.bestPoints.value, '12')
  assert.equal(rows[2].fields.worstPoints.focused, undefined)

  const up = event(1, 'worstPoints', 'ArrowUp')
  handleFantasyRoundKeyDown(up)
  assert.equal(rows[0].fields.worstPoints.focused, true)
  const last = event(2, 'bestPoints', 'ArrowDown')
  handleFantasyRoundKeyDown(last)
  assert.equal(last.prevented, true)
})

test('checkboxes support Enter and vertical navigation without overriding Space or modifiers', () => {
  const { rows, event } = createTable()
  const enter = event(0, 'bestCaptain', 'Enter')
  handleFantasyRoundKeyDown(enter)
  assert.equal(enter.prevented, true)
  assert.equal(rows[0].fields.bestCaptain.checked, true)
  handleFantasyRoundKeyDown(event(0, 'bestCaptain', 'Enter', { repeat: true }))
  assert.equal(rows[0].fields.bestCaptain.checked, true)
  const down = event(0, 'bestCaptain', 'ArrowDown')
  handleFantasyRoundKeyDown(down)
  assert.equal(rows[1].fields.bestCaptain.focused, true)
  const space = event(0, 'bestCaptain', ' ')
  handleFantasyRoundKeyDown(space)
  assert.equal(space.prevented, undefined)
  const modified = event(0, 'bestPoints', 'ArrowDown', { altKey: true })
  handleFantasyRoundKeyDown(modified)
  assert.equal(modified.prevented, undefined)
})

test('horizontal arrows move between fields and continue to adjacent rows', () => {
  const { rows, event } = createTable()
  const right = event(0, 'bestPoints', 'ArrowRight')
  handleFantasyRoundKeyDown(right)
  assert.equal(right.prevented, true)
  assert.equal(rows[0].fields.bestPositionÚ.focused, true)

  handleFantasyRoundKeyDown(event(0, 'bestCaptain', 'ArrowRight'))
  assert.equal(rows[0].fields.worstPoints.focused, true)
  handleFantasyRoundKeyDown(event(0, 'worstPoints', 'ArrowRight'))
  assert.equal(rows[1].fields.bestName.focused, true)
  handleFantasyRoundKeyDown(event(1, 'bestName', 'ArrowLeft'))
  assert.equal(rows[0].fields.worstPoints.focused, true)
  const last = event(2, 'worstPoints', 'ArrowRight')
  handleFantasyRoundKeyDown(last)
  assert.equal(last.prevented, true)
})

test('name fields navigate horizontally and vertically like the other fields', () => {
  const { rows, event } = createTable()
  const right = event(0, 'bestName', 'ArrowRight')
  handleFantasyRoundKeyDown(right)
  assert.equal(right.prevented, true)
  assert.equal(rows[0].fields.bestPoints.focused, true)
  const down = event(0, 'bestName', 'ArrowDown')
  handleFantasyRoundKeyDown(down)
  assert.equal(down.prevented, true)
  assert.equal(rows[1].fields.bestName.focused, true)
})

test('hockey arrows move between the name, position and adjacent players', () => {
  const { rows, event } = createTable()
  handleFantasyHockeyKeyDown(event(1, 'bestName', 'ArrowDown'))
  assert.equal(rows[1].fields.bestPositionÚ.focused, true)
  handleFantasyHockeyKeyDown(event(1, 'bestPositionÚ', 'ArrowUp'))
  assert.equal(rows[1].fields.bestName.focused, true)
  handleFantasyHockeyKeyDown(event(1, 'bestPositionÚ', 'ArrowDown'))
  assert.equal(rows[2].fields.bestName.focused, true)
  handleFantasyHockeyKeyDown(event(1, 'bestName', 'ArrowUp'))
  assert.equal(rows[0].fields.bestPositionÚ.focused, true)
})

test('hockey arrows connect points and captain and retain horizontal and Enter handling', () => {
  const { rows, event } = createTable()
  handleFantasyHockeyKeyDown(event(0, 'bestPoints', 'ArrowDown'))
  assert.equal(rows[0].fields.bestCaptain.focused, true)
  handleFantasyHockeyKeyDown(event(0, 'bestCaptain', 'ArrowUp'))
  assert.equal(rows[0].fields.bestPoints.focused, true)
  handleFantasyHockeyKeyDown(event(0, 'bestCaptain', 'ArrowDown'))
  assert.equal(rows[1].fields.bestPoints.focused, true)
  handleFantasyHockeyKeyDown(event(0, 'bestName', 'ArrowRight'))
  assert.equal(rows[0].fields.bestPoints.focused, true)
  handleFantasyHockeyKeyDown(event(0, 'bestPositionÚ', 'Enter'))
  assert.equal(rows[0].fields.bestPositionÚ.checked, true)
})

test('hockey arrows navigate through additional tied players', () => {
  const { rows, event } = createTable()
  for (const column of ['bestName:1', 'bestPositionÚ:1', 'bestCaptain:1']) {
    rows[0].fields[column] = {
      dataset: { roundColumn: column },
      type: column.includes('Name') ? 'text' : 'checkbox',
      closest: () => rows[0],
      focus() { this.focused = true },
    }
  }
  handleFantasyHockeyKeyDown(event(0, 'bestPositionÚ', 'ArrowDown'))
  assert.equal(rows[0].fields['bestName:1'].focused, true)
  handleFantasyHockeyKeyDown(event(0, 'bestName:1', 'ArrowDown'))
  assert.equal(rows[0].fields['bestPositionÚ:1'].focused, true)
  handleFantasyHockeyKeyDown(event(0, 'bestName:1', 'ArrowUp'))
  assert.equal(rows[0].fields.bestPositionÚ.focused, true)
  handleFantasyHockeyKeyDown(event(0, 'bestPositionÚ:1', 'ArrowDown'))
  assert.equal(rows[1].fields.bestName.focused, true)
})

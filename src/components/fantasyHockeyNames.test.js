import test from 'node:test'
import assert from 'node:assert/strict'
import { getHockeyNameSuggestion, getSavedHockeyNames } from './fantasyHockeyNames.js'

test('suggests a saved name by prefix without replacing exact or unrelated input', () => {
  const names = ['J. Flek', 'J. Kovář', 'Š. Novák']
  assert.equal(getHockeyNameSuggestion('j. k', names), 'J. Kovář')
  assert.equal(getHockeyNameSuggestion('š', names), 'Š. Novák')
  assert.equal(getHockeyNameSuggestion('J. Flek', [...names, 'J. Flek ml.']), null)
  assert.equal(getHockeyNameSuggestion('X', names), null)
  assert.equal(getHockeyNameSuggestion('', names), null)
})

test('finds names by surname or another part, including without diacritics', () => {
  const names = ['J. Flek', 'J. Kovář', 'Š. Novák']
  assert.equal(getHockeyNameSuggestion('fl', names), 'J. Flek')
  assert.equal(getHockeyNameSuggestion('KOV', names), 'J. Kovář')
  assert.equal(getHockeyNameSuggestion('novak', names), 'Š. Novák')
  assert.equal(getHockeyNameSuggestion('J. Kovar', names), 'J. Kovář')
  assert.equal(getHockeyNameSuggestion(' ', names), null)
  assert.equal(getHockeyNameSuggestion('Fl', ['J. Flek', 'Florian']), 'Florian')
})

test('finds previously saved positions for primary and tied players without guessing conflicts', () => {
  const saved = getSavedHockeyNames([
    { hockeyPlayers: { one: {
      bestName: ' J. Flek ', bestPosition: 'Ú',
      bestAdditionalPlayers: [{ name: 'J. Kovář', position: 'O' }],
      worstName: 'P. Novák', worstPosition: null,
    } } },
    { hockeyPlayers: { two: {
      worstName: 'j. flek', worstPosition: 'Ú',
      worstAdditionalPlayers: [{ name: 'J. Kovář', position: 'B' }, { name: 'P. Novák', position: 'B' }],
      bestName: 'Jiný', bestPosition: null,
    } } },
    {},
  ])
  assert.deepEqual(saved.names, ['J. Flek', 'J. Kovář', 'Jiný', 'P. Novák'])
  assert.equal(saved.positions.get('j. flek'), 'Ú')
  assert.equal(saved.positions.get('p. novák'), 'B')
  assert.equal(saved.positions.has('j. kovář'), false)
  assert.equal(saved.positions.has('jiný'), false)
})

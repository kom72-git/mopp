function normalizeHockeyName(value) {
  return value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('cs-CZ')
}

export function getSavedHockeyNames(rounds) {
  const saved = new Map()
  for (const round of rounds) {
    for (const entry of Object.values(round.hockeyPlayers || {})) {
      for (const kind of ['best', 'worst']) {
        const players = [
          { name: entry?.[`${kind}Name`], position: entry?.[`${kind}Position`] },
          ...(entry?.[`${kind}AdditionalPlayers`] || []),
        ]
        for (const player of players) {
          if (typeof player.name !== 'string' || !player.name.trim()) continue
          const name = player.name.trim()
          const key = name.toLocaleLowerCase('cs-CZ')
          if (!saved.has(key)) saved.set(key, { name, positions: new Set() })
          if (['Ú', 'O', 'B'].includes(player.position)) saved.get(key).positions.add(player.position)
        }
      }
    }
  }
  return {
    names: [...saved.values()].map(({ name }) => name).sort((a, b) => a.localeCompare(b, 'cs-CZ')),
    positions: new Map([...saved].filter(([, value]) => value.positions.size === 1).map(([key, value]) => [key, [...value.positions][0]])),
  }
}

export function getHockeyNameSuggestion(value, names) {
  if (!value.trim()) return null
  if (names.some((name) => name.toLocaleLowerCase('cs-CZ') === value.toLocaleLowerCase('cs-CZ'))) return null
  const query = normalizeHockeyName(value)
  return names.find((name) => normalizeHockeyName(name).startsWith(query))
    ?? names.find((name) => normalizeHockeyName(name).includes(query))
    ?? null
}

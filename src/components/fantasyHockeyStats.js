export function formatHockeyPoints(value, isAverage) {
  return value.toLocaleString('cs-CZ', { maximumFractionDigits: isAverage ? 0 : 2 })
}

export function formatHockeyShare(value) {
  return `${value.toLocaleString('cs-CZ', { maximumFractionDigits: 1 })} %`
}

function getHockeyPlayers(entry, kind) {
  return [
    { name: entry[`${kind}Name`], position: entry[`${kind}Position`] },
    ...(entry[`${kind}AdditionalPlayers`] || []),
  ].filter((player) => player && typeof player.name === 'string' && player.name.trim())
}

function formatHockeyPlayerName(player) {
  const name = player.name.trim()
  return `${name}${['Ú', 'O', 'B'].includes(player.position) ? ` (${player.position})` : ''}`
}

function getExtremeHockeyPlayer(entries, kind, extreme) {
  const matches = entries.filter((entry) => entry[`${kind}Points`] === extreme)
  const namedIndex = matches.findIndex((entry) => getHockeyPlayers(entry, kind).length > 0)
  const named = matches[namedIndex]
  if (!named) return { name: null, names: [] }
  const additional = named[`${kind}AdditionalPlayers`] || []
  const namesByPlayer = new Map()
  for (const player of matches.flatMap((entry) => getHockeyPlayers(entry, kind))) {
    const key = player.name.trim().toLocaleLowerCase('cs-CZ')
    if (!namesByPlayer.has(key)) namesByPlayer.set(key, formatHockeyPlayerName(player))
  }
  const names = [...namesByPlayer.values()]
  const count = Math.max(names.length, getHockeyPlayers(named, kind).length, additional.length + 1)
  return {
    name: count > 1 ? `${count} ${count < 5 ? 'hráči' : 'hráčů'}` : names[0] ?? null,
    names,
  }
}

function hasExtremeCaptain(entries, kind, extreme) {
  return entries.some((entry) => entry[`${kind}Points`] === extreme && (
    entry[`${kind}Captain`] === true || entry[`${kind}AdditionalPlayers`]?.some((player) => player.captain === true)
  ))
}

function getCaptainExtreme(entries, kind, captain) {
  const matching = entries.flatMap((entry) => {
    const players = [
      { name: entry[`${kind}Name`], position: entry[`${kind}Position`], captain: entry[`${kind}Captain`] === true },
      ...(entry[`${kind}AdditionalPlayers`] || []),
    ].filter((player) => (player.captain === true) === captain)
    return players.length ? [{
      ...entry,
      [`${kind}Name`]: players[0].name,
      [`${kind}Position`]: players[0].position,
      [`${kind}AdditionalPlayers`]: players.slice(1),
    }] : []
  })
  const points = matching.map((entry) => entry[`${kind}Points`])
  const value = points.length ? (kind === 'best' ? Math.max(...points) : Math.min(...points)) : null
  return { value, ...getExtremeHockeyPlayer(matching, kind, value) }
}

export function getHockeyStats(rounds, nick, playerIndex) {
  const entries = rounds.map((round) => round[5]?.[nick]).filter(Boolean)
  const best = entries.filter((entry) => Number.isFinite(entry.bestPoints))
  const worst = entries.filter((entry) => Number.isFinite(entry.worstPoints))
  const bestMax = best.length ? Math.max(...best.map((entry) => entry.bestPoints)) : null
  const worstMin = worst.length ? Math.min(...worst.map((entry) => entry.worstPoints)) : null
  const bestPlayer = getExtremeHockeyPlayer(best, 'best', bestMax)
  const worstPlayer = getExtremeHockeyPlayer(worst, 'worst', worstMin)
  const bestCaptain = getCaptainExtreme(best, 'best', true)
  const bestNonCaptain = getCaptainExtreme(best, 'best', false)
  const worstCaptain = getCaptainExtreme(worst, 'worst', true)
  const worstNonCaptain = getCaptainExtreme(worst, 'worst', false)
  const shares = rounds.map((round) => {
    const points = round[5]?.[nick]?.bestPoints
    const total = round[1]?.[playerIndex]
    return Number.isFinite(points) && Number.isFinite(total) && total !== 0 ? { value: points / total * 100, total } : null
  }).filter((share) => share && Number.isFinite(share.value))
  const eligibleShares = shares.filter(({ value, total }) => total > 0 && value >= 0 && value <= 100)

  return {
    hockeyBestMax: bestMax,
    hockeyBestAverage: best.length ? best.reduce((sum, entry) => sum + entry.bestPoints, 0) / best.length : null,
    hockeyBestCaptain: hasExtremeCaptain(best, 'best', bestMax),
    hockeyBestName: bestPlayer.name,
    hockeyBestNameList: bestPlayer.names,
    hockeyBestCaptainMax: bestCaptain.value,
    hockeyBestCaptainName: bestCaptain.name,
    hockeyBestCaptainNameList: bestCaptain.names,
    hockeyBestNonCaptainMax: bestNonCaptain.value,
    hockeyBestNonCaptainName: bestNonCaptain.name,
    hockeyBestNonCaptainNameList: bestNonCaptain.names,
    hockeyBestShare: shares.length ? shares.reduce((sum, share) => sum + share.value, 0) / shares.length : null,
    hockeyBestShareMax: eligibleShares.length ? Math.max(...eligibleShares.map((share) => share.value)) : null,
    hockeyWorstMin: worstMin,
    hockeyWorstAverage: worst.length ? worst.reduce((sum, entry) => sum + entry.worstPoints, 0) / worst.length : null,
    hockeyWorstCaptain: hasExtremeCaptain(worst, 'worst', worstMin),
    hockeyWorstName: worstPlayer.name,
    hockeyWorstNameList: worstPlayer.names,
    hockeyWorstCaptainMin: worstCaptain.value,
    hockeyWorstCaptainName: worstCaptain.name,
    hockeyWorstCaptainNameList: worstCaptain.names,
    hockeyWorstNonCaptainMin: worstNonCaptain.value,
    hockeyWorstNonCaptainName: worstNonCaptain.name,
    hockeyWorstNonCaptainNameList: worstNonCaptain.names,
  }
}

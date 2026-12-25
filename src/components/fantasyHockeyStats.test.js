import test from 'node:test'
import assert from 'node:assert/strict'
import { formatHockeyPoints, formatHockeyShare, getHockeyStats } from './fantasyHockeyStats.js'

const round = (players, scores = []) => ['1.1', scores, {}, {}, {}, players]

test('rounds displayed averages to whole points while retaining decimal scores', () => {
  assert.equal(formatHockeyPoints(1.75, true), '2')
  assert.equal(formatHockeyPoints(-1.5, true), '-2')
  assert.equal(formatHockeyPoints(3.5, false), '3,5')
  assert.equal(formatHockeyShare(12.56), '12,6 %')
})

test('missing values do not count as zero and older rounds are supported', () => {
  const stats = getHockeyStats([['1.1', []], round({ other: { bestPoints: 5 } }), round({ player: { bestPoints: null } })], 'player')
  assert.deepEqual(stats, {
    hockeyBestMax: null,
    hockeyBestAverage: null,
    hockeyBestCaptain: false,
    hockeyBestName: null,
    hockeyBestNameList: [],
    hockeyBestCaptainMax: null,
    hockeyBestCaptainName: null,
    hockeyBestCaptainNameList: [],
    hockeyBestNonCaptainMax: null,
    hockeyBestNonCaptainName: null,
    hockeyBestNonCaptainNameList: [],
    hockeyBestShare: null,
    hockeyBestShareMax: null,
    hockeyWorstMin: null,
    hockeyWorstAverage: null,
    hockeyWorstCaptain: false,
    hockeyWorstName: null,
    hockeyWorstNameList: [],
    hockeyWorstCaptainMin: null,
    hockeyWorstCaptainName: null,
    hockeyWorstCaptainNameList: [],
    hockeyWorstNonCaptainMin: null,
    hockeyWorstNonCaptainName: null,
    hockeyWorstNonCaptainNameList: [],
  })
})

test('marks repeated point extremes across rounds and lists each distinct hockey player', () => {
  const rounds = [
    round({ player: { bestPoints: 10, bestName: 'J. Novák', bestPosition: 'O', worstPoints: -2, worstName: 'P. Svoboda', worstPosition: 'Ú' } }),
    round({ player: { bestPoints: 10, bestName: 'J. Dvořák', bestPosition: 'B', worstPoints: -1, worstName: 'Jiný' } }),
    round({ player: { bestPoints: 2, bestName: 'Jiný', worstPoints: 0 } }),
    round({ player: { bestPoints: 10, bestName: 'J. Novák', bestPosition: 'O', worstPoints: 0 } }),
  ]
  const stats = getHockeyStats(rounds, 'player')
  assert.equal(stats.hockeyBestName, '2 hráči')
  assert.deepEqual(stats.hockeyBestNameList, ['J. Novák (O)', 'J. Dvořák (B)'])
  assert.equal(stats.hockeyWorstName, 'P. Svoboda (Ú)')
  assert.equal(getHockeyStats([rounds[1]], 'player').hockeyBestName, 'J. Dvořák (B)')
  assert.deepEqual(getHockeyStats(rounds.slice(0, 2), 'player').hockeyBestNameList, ['J. Novák (O)', 'J. Dvořák (B)'])
  const missingFirst = getHockeyStats([round({ player: { bestPoints: 10 } }), rounds[1]], 'player')
  assert.equal(missingFirst.hockeyBestName, 'J. Dvořák (B)')
  assert.deepEqual(missingFirst.hockeyBestNameList, ['J. Dvořák (B)'])
})

test('displays the count of tied hockey players and recognises their captain without counting points twice', () => {
  const tied = round({ player: {
    bestPoints: 10, bestName: 'J. Flek', bestCaptain: false,
    bestAdditionalPlayers: [{ name: 'J. Kovář', position: 'Ú', captain: true }, { name: 'P. Novák', position: 'B', captain: false }],
    worstPoints: -2, worstName: 'Jiný', worstAdditionalPlayers: [{ name: 'Další', position: 'O', captain: false }],
  } }, [20])
  const stats = getHockeyStats([tied], 'player', 0)
  assert.equal(stats.hockeyBestName, '3 hráči')
  assert.deepEqual(stats.hockeyBestNameList, ['J. Flek', 'J. Kovář (Ú)', 'P. Novák (B)'])
  assert.equal(stats.hockeyWorstName, '2 hráči')
  assert.deepEqual(stats.hockeyWorstNameList, ['Jiný', 'Další (O)'])
  assert.equal(stats.hockeyBestCaptain, true)
  assert.equal(stats.hockeyWorstCaptain, false)
  assert.equal(stats.hockeyBestAverage, 10)
  assert.equal(stats.hockeyBestShare, 50)
  const repeated = getHockeyStats([tied, tied], 'player', 0)
  assert.deepEqual(repeated.hockeyBestNameList, ['J. Flek', 'J. Kovář (Ú)', 'P. Novák (B)'])
})

test('finds the highest recorded best player without a captain, including tied players', () => {
  const rounds = [
    round({ player: { bestPoints: 30, bestName: 'Kapitán', bestCaptain: true } }),
    round({ player: { bestPoints: 20, bestName: 'J. Flek', bestPosition: 'Ú', bestCaptain: false } }),
    round({ player: { bestPoints: 24, bestName: 'Kapitán', bestCaptain: true, bestAdditionalPlayers: [
      { name: 'J. Kovář', position: 'O', captain: false },
      { name: 'P. Novák', position: 'B', captain: false },
    ] } }),
  ]
  const stats = getHockeyStats(rounds, 'player')
  assert.equal(stats.hockeyBestMax, 30)
  assert.equal(stats.hockeyBestCaptainMax, 30)
  assert.equal(stats.hockeyBestCaptainName, 'Kapitán')
  assert.equal(stats.hockeyBestNonCaptainMax, 24)
  assert.equal(stats.hockeyBestNonCaptainName, '2 hráči')
  assert.equal(getHockeyStats([rounds[0]], 'player').hockeyBestNonCaptainMax, null)
  const tied = getHockeyStats([...rounds, round({ player: { bestPoints: 24, bestName: 'J. Kovář', bestPosition: 'O', bestCaptain: false } })], 'player')
  assert.equal(tied.hockeyBestNonCaptainName, '2 hráči')
  assert.deepEqual(tied.hockeyBestNonCaptainNameList, ['J. Kovář (O)', 'P. Novák (B)'])
})

test('separates captain and non-captain worst results, including ties in one round', () => {
  const rounds = [
    round({ player: { worstPoints: -10, worstName: 'Kapitán', worstPosition: 'O', worstCaptain: true, worstAdditionalPlayers: [
      { name: 'J. Flek', position: 'Ú', captain: false },
    ] } }),
    round({ player: { worstPoints: -15, worstName: 'P. Novák', worstPosition: 'B', worstCaptain: false } }),
    round({ player: { worstPoints: -10, worstName: 'Kapitán', worstPosition: 'O', worstCaptain: true } }),
  ]
  const stats = getHockeyStats(rounds, 'player')
  assert.equal(stats.hockeyWorstCaptainMin, -10)
  assert.equal(stats.hockeyWorstCaptainName, 'Kapitán (O)')
  assert.equal(stats.hockeyWorstNonCaptainMin, -15)
  assert.equal(stats.hockeyWorstNonCaptainName, 'P. Novák (B)')
  const shared = getHockeyStats([rounds[0]], 'player')
  assert.equal(shared.hockeyWorstNonCaptainMin, -10)
  assert.equal(shared.hockeyWorstNonCaptainName, 'J. Flek (Ú)')
  assert.equal(getHockeyStats([rounds[1]], 'player').hockeyWorstCaptainMin, null)
})

test('calculates the share using the correct player and averages individual rounds', () => {
  const stats = getHockeyStats([
    round({ player: { bestPoints: 10, bestCaptain: true } }, [999, 20]),
    round({ player: { bestPoints: 20 } }, [999, 100]),
    round({ player: { bestPoints: 0 } }, [999, 10]),
    round({ player: { bestPoints: 5 } }, [999, 0]),
    round({ player: { bestPoints: null } }, [999, 10]),
    round({ player: { bestPoints: 10 } }, [999, 'N']),
    ['1.1', [999, 10]],
  ], 'player', 1)
  assert.equal(stats.hockeyBestShare, (50 + 20 + 0) / 3)
  assert.equal(stats.hockeyBestShareMax, 50)
})

test('reports no share when no round has both a value and a nonzero total', () => {
  const stats = getHockeyStats([
    round({ player: { bestPoints: 10 } }, [0]),
    round({ player: { bestPoints: 5 } }, ['N']),
    round({ player: { bestPoints: null } }, [20]),
  ], 'player', 0)
  assert.equal(stats.hockeyBestShare, null)
  assert.equal(stats.hockeyBestShareMax, null)
})

test('retains negative and over-100 percent shares', () => {
  assert.equal(getHockeyStats([round({ player: { bestPoints: -5 } }, [10])], 'player', 0).hockeyBestShare, -50)
  assert.equal(getHockeyStats([round({ player: { bestPoints: 15 } }, [10])], 'player', 0).hockeyBestShare, 150)
  assert.equal(getHockeyStats([round({ player: { bestPoints: -5 } }, [10]), round({ player: { bestPoints: -2 } }, [10])], 'player', 0).hockeyBestShareMax, null)
})

test('excludes extreme shares and nonpositive totals only from the summary maximum', () => {
  const rounds = [
    round({ player: { bestPoints: 18 } }, [4]),
    round({ player: { bestPoints: 12 } }, [-4]),
    round({ player: { bestPoints: -2 } }, [-4]),
    round({ player: { bestPoints: -1 } }, [10]),
    round({ player: { bestPoints: 8 } }, [10]),
  ]
  assert.equal(getHockeyStats(rounds, 'player', 0).hockeyBestShareMax, 80)
  assert.equal(getHockeyStats([rounds[0]], 'player', 0).hockeyBestShare, 450)
  assert.equal(getHockeyStats([rounds[1]], 'player', 0).hockeyBestShare, -300)
  assert.equal(getHockeyStats(rounds.slice(0, 4), 'player', 0).hockeyBestShareMax, null)
  assert.equal(getHockeyStats([round({ player: { bestPoints: 0 } }, [10])], 'player', 0).hockeyBestShareMax, 0)
  assert.equal(getHockeyStats([round({ player: { bestPoints: 10 } }, [10])], 'player', 0).hockeyBestShareMax, 100)
})

test('averages only filled values and preserves zero, negatives and decimals', () => {
  const stats = getHockeyStats([
    round({ player: { bestPoints: 0, worstPoints: -2.5 } }),
    round({ player: { bestPoints: 3.5, worstPoints: 0 } }),
    round({ player: { worstPoints: null } }),
  ], 'player')
  assert.equal(stats.hockeyBestMax, 3.5)
  assert.equal(stats.hockeyBestAverage, 1.75)
  assert.equal(stats.hockeyWorstMin, -2.5)
  assert.equal(stats.hockeyWorstAverage, -1.25)
})

test('captain marks belong to the extreme, including ties', () => {
  const stats = getHockeyStats([
    round({ player: { bestPoints: 10, worstPoints: -1, bestCaptain: false, worstCaptain: true } }),
    round({ player: { bestPoints: 10, worstPoints: -3, bestCaptain: true, worstCaptain: false } }),
    round({ player: { bestPoints: 2, worstPoints: -3, bestCaptain: true, worstCaptain: true } }),
  ], 'player')
  assert.equal(stats.hockeyBestMax, 10)
  assert.equal(stats.hockeyBestCaptain, true)
  assert.equal(stats.hockeyWorstMin, -3)
  assert.equal(stats.hockeyWorstCaptain, true)
})

test('captain in another round does not mark a non-captain extreme', () => {
  const stats = getHockeyStats([
    round({ player: { bestPoints: 15, worstPoints: -4 } }),
    round({ player: { bestPoints: 12, worstPoints: 0, bestCaptain: true, worstCaptain: true } }),
  ], 'player')
  assert.equal(stats.hockeyBestCaptain, false)
  assert.equal(stats.hockeyWorstCaptain, false)
})

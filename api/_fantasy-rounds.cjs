function fantasyDateKey(value, startMonth) {
  const match = String(value ?? "").trim().match(/^(\d{1,2})\s*\.\s*(\d{1,2})\.?$/);
  if (!match) return null;
  const day = Number(match[1]);
  const month = Number(match[2]);
  const date = new Date(Date.UTC(2000, month - 1, day));
  if (date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return ((month - startMonth + 12) % 12) * 31 + day;
}

function sortFantasyRounds(rounds, startDate) {
  const startMatch = String(startDate ?? "").match(/^\d{4}-(\d{2})-\d{2}$/);
  const startMonth = Number(startMatch?.[1]);
  const firstMonth = startMonth >= 1 && startMonth <= 12 ? startMonth : 7;
  const datedRounds = rounds
    .map((round) => ({ round, key: fantasyDateKey(round.date, firstMonth) }))
    .filter(({ key }) => key !== null)
    .sort((a, b) => a.key - b.key);
  let index = 0;
  return rounds.map((round) => fantasyDateKey(round.date, firstMonth) === null ? round : datedRounds[index++].round);
}

module.exports = { sortFantasyRounds };

const test = require("node:test");
const assert = require("node:assert/strict");
const { ObjectId } = require("mongodb");
const { sortFantasyRounds } = require("../_fantasy-rounds.cjs");
const { registerSharedRoutes } = require("../_shared-routes");

test("sorts dates across the new year and leaves unrecognised dates in place", () => {
  const rounds = ["2.1.", "20.12", "unknown", "17.12", "19.12", "18.12", "1.1"]
    .map((date) => ({ date }));
  assert.deepEqual(
    sortFantasyRounds(rounds, "2026-09-01").map((round) => round.date),
    ["17.12", "18.12", "unknown", "19.12", "20.12", "1.1", "2.1."],
  );
  assert.deepEqual(rounds.map((round) => round.date), ["2.1.", "20.12", "unknown", "17.12", "19.12", "18.12", "1.1"]);
});

test("uses the tournament start month or July for an archive without a start date", () => {
  const rounds = ["2.1", "30.12", "1.9", "2.4"].map((date) => ({ date }));
  assert.deepEqual(sortFantasyRounds(rounds).map((round) => round.date), ["1.9", "30.12", "2.1", "2.4"]);
  const summerRounds = ["2.1", "1.8", "30.12", "1.7"].map((date) => ({ date }));
  assert.deepEqual(sortFantasyRounds(summerRounds, "2026-08-01").map((round) => round.date), ["1.8", "30.12", "2.1", "1.7"]);
});

test("round endpoints keep chronological order and persist optional hockey players", async () => {
  const tournamentId = new ObjectId();
  const tournament = { _id: tournamentId, startDate: "2026-09-01" };
  const players = [
    { _id: new ObjectId(), playerKey: "player", nick: "player", name: "Player" },
    { _id: new ObjectId(), playerKey: "another", nick: "another", name: "Another" },
  ];
  const rounds = ["18.12", "19.12", "20.12", "21.12", "2.1"].map((date, index) => ({
    _id: new ObjectId(), tournamentId, date, roundNumber: index + 1,
    scores: { player: index + 18 },
  }));
  const routes = new Map();
  const app = {};
  for (const method of ["get", "post", "put", "patch", "delete"]) {
    app[method] = (path, ...handlers) => routes.set(`${method} ${path}`, handlers.at(-1));
  }
  const collections = {
    tournaments: { findOne: async () => tournament, updateOne: async () => {} },
    fantasyPlayers: {
      find: () => cursor([...players]),
      deleteMany: async () => { players.splice(0); },
      insertMany: async (items) => { players.push(...items); },
    },
    fantasyPeriods: { find: () => cursor([]) },
    fantasySeasonStats: { find: () => cursor([]) },
    fantasyPayouts: { find: () => cursor([]) },
    users: { find: () => cursor([]) },
    fantasyRounds: {
      find: () => cursor([...rounds].sort((a, b) => a.roundNumber - b.roundNumber)),
      findOne: async (query) => rounds.find((round) => query._id ? round._id.equals(query._id) : round.date === query.date),
      countDocuments: async () => rounds.length,
      updateOne: async (query, update, options = {}) => {
        let round = rounds.find((item) => query._id ? item._id.equals(query._id) : item.date === query.date);
        if (!round && options.upsert) {
          round = { _id: new ObjectId() };
          rounds.push(round);
        }
        if (!round) return { matchedCount: 0 };
        Object.assign(round, update.$set);
        return { matchedCount: 1 };
      },
      deleteOne: async (query) => {
        const index = rounds.findIndex((round) => round._id.equals(query._id));
        if (index >= 0) rounds.splice(index, 1);
      },
    },
  };
  function cursor(items) {
    return { sort() { return this; }, async toArray() { return items; } };
  }
  registerSharedRoutes({
    app, getDb: () => ({ collection: (name) => collections[name] }),
    requireJwt: () => {}, requireRole: () => () => {},
  });
  async function call(method, path, request = {}, expectedStatus = 200) {
    const response = { statusCode: 200, status(code) { this.statusCode = code; return this; }, json(body) { this.body = body; return this; } };
    await routes.get(`${method} ${path}`)({ params: { id: String(tournamentId), ...request.params }, query: request.query || {}, body: request.body || {} }, response);
    assert.equal(response.statusCode, expectedStatus, JSON.stringify(response.body));
    return response.body;
  }
  const adminPath = "/api/admin/fantasy/tournaments/:id/rounds";
  const publicPath = "/api/fantasy/data";
  await call("post", adminPath, { body: { date: "17.12", scores: { player: 17 }, tipsportNets: { player: 7 }, tipsportDailyRanks: { player: 42 }, hockeyPlayers: { player: { bestPoints: 12, worstPoints: -2 } } } });
  let admin = await call("get", adminPath);
  let data = await call("get", publicPath, { query: { tournamentId: String(tournamentId) } });
  assert.deepEqual(admin.rounds.map((round) => [round.date, round.roundNumber]), [["17.12", 1], ["18.12", 2], ["19.12", 3], ["20.12", 4], ["21.12", 5], ["2.1", 6]]);
  assert.deepEqual(data.rounds.map(([date, scores]) => [date, scores[0]]), [["17.12", 17], ["18.12", 18], ["19.12", 19], ["20.12", 20], ["21.12", 21], ["2.1", 22]]);
  assert.deepEqual(data.rounds.slice(-5).map((round) => round[1][0]), [18, 19, 20, 21, 22]);
  assert.equal(data.rounds[0][3].player, 7);
  assert.equal(data.rounds[0][4].player, 42);
  assert.equal(data.rounds[0].length, 6);
  assert.deepEqual(data.rounds[0][5].player, { bestPoints: 12, worstPoints: -2 });
  assert.deepEqual(data.rounds[1][5], {});
  assert.deepEqual(admin.rounds[0].hockeyPlayers.player, { bestPoints: 12, worstPoints: -2 });
  assert.deepEqual(data.periods.map((period) => period.id), ["all", "12", "1"]);

  const insertedId = admin.rounds[0]._id;
  await call("post", adminPath, { body: { roundId: insertedId, date: "22.12", scores: { player: 17 } } });
  admin = await call("get", adminPath);
  data = await call("get", publicPath, { query: { tournamentId: String(tournamentId) } });
  assert.deepEqual(admin.rounds.map((round) => round.date), ["18.12", "19.12", "20.12", "21.12", "22.12", "2.1"]);
  assert.deepEqual(admin.rounds[4].hockeyPlayers.player, { bestPoints: 12, worstPoints: -2 });
  assert.deepEqual(data.rounds.map(([date]) => date), admin.rounds.map((round) => round.date));

  await call("delete", `${adminPath}/:roundId`, { params: { roundId: insertedId } });
  admin = await call("get", adminPath);
  assert.deepEqual(admin.rounds.map((round) => round.roundNumber), [1, 2, 3, 4, 5]);

  const oldRound = admin.rounds[0];
  assert.deepEqual(oldRound.hockeyPlayers, {});
  await call("post", adminPath, { body: {
    roundId: oldRound._id, date: oldRound.date, scores: oldRound.scores,
    hockeyPlayers: { player: { bestPoints: "12", worstPoints: "-2", bestCaptain: true, worstCaptain: false }, another: { bestPoints: "0" } },
  } });
  admin = await call("get", adminPath);
  assert.deepEqual(admin.rounds[0].hockeyPlayers, { player: { bestPoints: 12, worstPoints: -2, bestCaptain: true, worstCaptain: false }, another: { bestPoints: 0 } });
  assert.equal(admin.rounds[0].scores.player, 18);
  data = await call("get", publicPath, { query: { tournamentId: String(tournamentId) } });
  assert.deepEqual(data.rounds[0][5], admin.rounds[0].hockeyPlayers);

  await call("post", adminPath, { body: { roundId: oldRound._id, date: oldRound.date, scores: oldRound.scores, hockeyPlayers: { player: { worstPoints: "" } } } });
  await call("post", adminPath, { body: { roundId: oldRound._id, date: oldRound.date, scores: oldRound.scores } });
  admin = await call("get", adminPath);
  assert.deepEqual(admin.rounds[0].hockeyPlayers, { player: { bestPoints: 12, worstPoints: null, bestCaptain: true, worstCaptain: false }, another: { bestPoints: 0 } });
  await call("post", adminPath, { body: { roundId: oldRound._id, date: oldRound.date, hockeyPlayers: { player: { bestPoints: "neplatné" } } } }, 400);
  await call("post", adminPath, { body: { roundId: oldRound._id, date: oldRound.date, hockeyPlayers: { player: { bestCaptain: "false" } } } }, 400);
  admin = await call("get", adminPath);
  assert.equal(admin.rounds[0].hockeyPlayers.player.bestPoints, 12);

  await call("put", "/api/admin/fantasy/tournaments/:id/players", { body: { players: [{ name: "Player", nick: "renamed" }, { name: "Another", nick: "another" }] } });
  admin = await call("get", adminPath);
  assert.deepEqual(admin.rounds[0].hockeyPlayers, { renamed: { bestPoints: 12, worstPoints: null, bestCaptain: true, worstCaptain: false }, another: { bestPoints: 0 } });
  assert.equal(admin.rounds[0].scores.renamed, 18);

  const hockeyPath = `${adminPath}/:roundId/hockey-players`;
  const hockeyRequest = (hockeyPlayers) => ({ params: { roundId: oldRound._id }, body: { hockeyPlayers } });
  await call("put", hockeyPath, hockeyRequest({ renamed: { bestName: "  J. Novák  ", bestPosition: "O", worstName: "P. Svoboda", worstPosition: "Ú", worstPoints: "-3" } }));
  admin = await call("get", adminPath);
  const updated = admin.rounds[0];
  assert.deepEqual(updated.hockeyPlayers.renamed, { bestPoints: 12, worstPoints: -3, bestCaptain: true, worstCaptain: false, bestName: "J. Novák", bestPosition: "O", worstName: "P. Svoboda", worstPosition: "Ú" });
  assert.equal(updated.scores.renamed, 18);
  assert.equal(updated.date, oldRound.date);
  assert.deepEqual(updated.hockeyPlayers.another, { bestPoints: 0 });
  data = await call("get", publicPath, { query: { tournamentId: String(tournamentId) } });
  assert.deepEqual(data.rounds[0][5], updated.hockeyPlayers);
  await call("put", hockeyPath, hockeyRequest({ renamed: { bestPosition: "X" } }), 400);
  await call("put", hockeyPath, hockeyRequest({ renamed: { bestName: 123 } }), 400);
  await call("put", hockeyPath, hockeyRequest({ renamed: { bestPoints: "neplatné" } }), 400);
  const extra = [{ name: "  J. Flek  ", position: "Ú", captain: true }, { name: "P. Novák", position: "B", captain: false }];
  await call("put", hockeyPath, hockeyRequest({ renamed: { bestAdditionalPlayers: extra, worstAdditionalPlayers: [{ name: "K. Jiný", position: null, captain: false }] } }));
  admin = await call("get", adminPath);
  assert.deepEqual(admin.rounds[0].hockeyPlayers.renamed.bestAdditionalPlayers, [{ name: "J. Flek", position: "Ú", captain: true }, extra[1]]);
  data = await call("get", publicPath, { query: { tournamentId: String(tournamentId) } });
  assert.deepEqual(data.rounds[0][5], admin.rounds[0].hockeyPlayers);
  assert.equal(admin.rounds[0].scores.renamed, 18);
  await call("put", hockeyPath, hockeyRequest({ renamed: { bestAdditionalPlayers: [{ name: "", position: null, captain: false }] } }), 400);
  await call("put", hockeyPath, hockeyRequest({ renamed: { bestAdditionalPlayers: [{ name: "Hráč", position: "X", captain: false }] } }), 400);
  await call("put", hockeyPath, hockeyRequest({ renamed: { bestAdditionalPlayers: [{ name: "Hráč", position: null, captain: "true" }] } }), 400);
  await call("put", hockeyPath, hockeyRequest({ renamed: { bestName: "" } }), 400);
  await call("put", hockeyPath, hockeyRequest({ renamed: { bestPoints: "" } }), 400);
  admin = await call("get", adminPath);
  assert.equal(admin.rounds[0].hockeyPlayers.renamed.bestAdditionalPlayers.length, 2);
  await call("put", hockeyPath, hockeyRequest({ renamed: { bestAdditionalPlayers: [], worstAdditionalPlayers: [] } }));
  await call("put", hockeyPath, { params: { roundId: String(new ObjectId()) }, body: { hockeyPlayers: {} } }, 404);
  await call("put", hockeyPath, hockeyRequest({ renamed: { bestName: "", bestPosition: null } }));
  admin = await call("get", adminPath);
  assert.equal(admin.rounds[0].hockeyPlayers.renamed.bestName, null);
  assert.equal(admin.rounds[0].hockeyPlayers.renamed.bestPosition, null);
  assert.equal(admin.rounds[0].hockeyPlayers.renamed.bestPoints, 12);
});

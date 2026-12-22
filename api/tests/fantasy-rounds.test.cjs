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

test("public and admin endpoints return the same chronological rounds after insert, edit and delete", async () => {
  const tournamentId = new ObjectId();
  const tournament = { _id: tournamentId, startDate: "2026-09-01" };
  const players = [{ _id: new ObjectId(), playerKey: "player", nick: "player", name: "Player" }];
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
    tournaments: { findOne: async () => tournament },
    fantasyPlayers: { find: () => cursor(players) },
    fantasyPeriods: { find: () => cursor([]) },
    fantasySeasonStats: { find: () => cursor([]) },
    fantasyPayouts: { find: () => cursor([]) },
    users: { find: () => cursor([]) },
    fantasyRounds: {
      find: () => cursor([...rounds].sort((a, b) => a.roundNumber - b.roundNumber)),
      findOne: async (query) => rounds.find((round) => query._id ? round._id.equals(query._id) : round.date === query.date),
      countDocuments: async () => rounds.length,
      updateOne: async (query, update) => {
        let round = rounds.find((item) => query._id ? item._id.equals(query._id) : item.date === query.date);
        if (!round) {
          round = { _id: new ObjectId() };
          rounds.push(round);
        }
        Object.assign(round, update.$set);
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
  async function call(method, path, request = {}) {
    const response = { statusCode: 200, status(code) { this.statusCode = code; return this; }, json(body) { this.body = body; return this; } };
    await routes.get(`${method} ${path}`)({ params: { id: String(tournamentId), ...request.params }, query: request.query || {}, body: request.body || {} }, response);
    assert.equal(response.statusCode, 200, JSON.stringify(response.body));
    return response.body;
  }
  const adminPath = "/api/admin/fantasy/tournaments/:id/rounds";
  const publicPath = "/api/fantasy/data";
  await call("post", adminPath, { body: { date: "17.12", scores: { player: 17 }, tipsportNets: { player: 7 }, tipsportDailyRanks: { player: 42 } } });
  let admin = await call("get", adminPath);
  let data = await call("get", publicPath, { query: { tournamentId: String(tournamentId) } });
  assert.deepEqual(admin.rounds.map((round) => [round.date, round.roundNumber]), [["17.12", 1], ["18.12", 2], ["19.12", 3], ["20.12", 4], ["21.12", 5], ["2.1", 6]]);
  assert.deepEqual(data.rounds.map(([date, scores]) => [date, scores[0]]), [["17.12", 17], ["18.12", 18], ["19.12", 19], ["20.12", 20], ["21.12", 21], ["2.1", 22]]);
  assert.deepEqual(data.rounds.slice(-5).map((round) => round[1][0]), [18, 19, 20, 21, 22]);
  assert.equal(data.rounds[0][3].player, 7);
  assert.equal(data.rounds[0][4].player, 42);
  assert.deepEqual(data.periods.map((period) => period.id), ["all", "12", "1"]);

  const insertedId = admin.rounds[0]._id;
  await call("post", adminPath, { body: { roundId: insertedId, date: "22.12", scores: { player: 17 } } });
  admin = await call("get", adminPath);
  data = await call("get", publicPath, { query: { tournamentId: String(tournamentId) } });
  assert.deepEqual(admin.rounds.map((round) => round.date), ["18.12", "19.12", "20.12", "21.12", "22.12", "2.1"]);
  assert.deepEqual(data.rounds.map(([date]) => date), admin.rounds.map((round) => round.date));

  await call("delete", `${adminPath}/:roundId`, { params: { roundId: insertedId } });
  admin = await call("get", adminPath);
  assert.deepEqual(admin.rounds.map((round) => round.roundNumber), [1, 2, 3, 4, 5]);
});

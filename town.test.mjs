import assert from "node:assert/strict";
import test from "node:test";
import {
  advanceDay,
  assignWorker,
  createInitialTown,
  placeBuilding,
} from "./town.mjs";

test("the initial town has named residents assigned to their matching workplaces", () => {
  const town = createInitialTown();
  assert.equal(town.people.length, 4);
  for (const person of town.people) {
    assert.ok(town.buildings.some((building) => building.workerId === person.id));
  }
});

test("placing a building spends its materials and rejects occupied or unaffordable tiles", () => {
  const town = createInitialTown();
  const next = placeBuilding(town, "farm", 4, 3);
  assert.equal(next.resources.wood, 4);
  assert.equal(next.resources.stone, 6);
  assert.equal(town.resources.wood, 10);
  assert.throws(() => placeBuilding(next, "quarry", 4, 3), /already occupied/);
  assert.throws(() => placeBuilding(next, "market", 8, 3), /Not enough wood/);
});

test("jobs only accept a matching resident and a resident cannot work twice", () => {
  const town = createInitialTown();
  const extraFarm = placeBuilding(town, "farm", 4, 3);
  assert.throws(() => assignWorker(extraFarm, "b6", "p2"), /not trained as a farmer/);
  assert.throws(() => assignWorker(extraFarm, "b6", "p1"), /already has a job/);
  const unstaffedFarm = assignWorker(extraFarm, "b2", "");
  const staffedFarm = assignWorker(unstaffedFarm, "b6", "p1");
  assert.equal(staffedFarm.buildings.find((building) => building.id === "b6").workerId, "p1");
});

test("advancing a day produces goods at staffed buildings and feeds residents", () => {
  const town = createInitialTown();
  const next = advanceDay(town);
  assert.equal(next.day, 2);
  assert.deepEqual(next.resources, { wood: 13, stone: 11, food: 9, coins: 14 });
  assert.deepEqual(town.resources, { wood: 10, stone: 8, food: 8, coins: 10 });
});

test("food cannot go below zero when the town has a shortage", () => {
  const town = createInitialTown();
  town.resources.food = 0;
  const farm = town.buildings.find((building) => building.type === "farm");
  const withoutFarmer = assignWorker(town, farm.id, "");
  const next = advanceDay(withoutFarmer);
  assert.equal(next.resources.food, 0);
  assert.match(next.log[0].text, /needed 4 food, but only had 0/);
});

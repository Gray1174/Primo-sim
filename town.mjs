export const MAP_WIDTH = 10;
export const MAP_HEIGHT = 7;

export const RESOURCES = {
  wood: { label: "Wood", icon: "WD" },
  stone: { label: "Stone", icon: "ST" },
  food: { label: "Food", icon: "FD" },
  coins: { label: "Coins", icon: "CN" },
};

export const BUILDING_TYPES = {
  cottage: {
    name: "Cottage",
    shortName: "HOME",
    icon: "H",
    job: null,
    output: {},
    cost: {},
  },
  farm: {
    name: "Farm",
    shortName: "FARM",
    icon: "F",
    job: "Farmer",
    output: { food: 5 },
    cost: { wood: 6, stone: 2 },
  },
  lumber: {
    name: "Lumber camp",
    shortName: "WOOD",
    icon: "L",
    job: "Lumberjack",
    output: { wood: 3 },
    cost: { wood: 4, stone: 1 },
  },
  quarry: {
    name: "Quarry",
    shortName: "STONE",
    icon: "Q",
    job: "Mason",
    output: { stone: 3 },
    cost: { wood: 4, stone: 2 },
  },
  market: {
    name: "Market",
    shortName: "SHOP",
    icon: "M",
    job: "Trader",
    output: { coins: 4 },
    cost: { wood: 5, stone: 2 },
  },
};

const STARTING_PEOPLE = [
  { id: "p1", name: "Elara", job: "Farmer" },
  { id: "p2", name: "Bram", job: "Lumberjack" },
  { id: "p3", name: "Nia", job: "Mason" },
  { id: "p4", name: "Oren", job: "Trader" },
];

export function createInitialTown() {
  return {
    day: 1,
    resources: { wood: 10, stone: 8, food: 8, coins: 10 },
    people: STARTING_PEOPLE.map((person) => ({ ...person })),
    buildings: [
      { id: "b1", type: "cottage", x: 1, y: 1, workerId: null },
      { id: "b2", type: "farm", x: 3, y: 1, workerId: "p1" },
      { id: "b3", type: "lumber", x: 6, y: 1, workerId: "p2" },
      { id: "b4", type: "quarry", x: 2, y: 5, workerId: "p3" },
      { id: "b5", type: "market", x: 7, y: 5, workerId: "p4" },
    ],
    log: [
      { day: 1, text: "Four neighbors have settled in and started their work." },
      { day: 1, text: "The town is small, but the first harvest is close." },
    ],
  };
}

export function getBuildingCostLabel(type) {
  const cost = BUILDING_TYPES[type]?.cost;
  if (!cost || Object.keys(cost).length === 0) return "Already built";
  return Object.entries(cost)
    .map(([resource, amount]) => `${amount} ${RESOURCES[resource].label.toLowerCase()}`)
    .join(" · ");
}

export function placeBuilding(town, type, x, y) {
  const definition = BUILDING_TYPES[type];
  if (!definition || type === "cottage") throw new Error("That building cannot be placed.");
  if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 || x >= MAP_WIDTH || y >= MAP_HEIGHT) {
    throw new Error("Choose a tile on the town map.");
  }
  if (town.buildings.some((building) => building.x === x && building.y === y)) {
    throw new Error("That tile is already occupied.");
  }
  for (const [resource, amount] of Object.entries(definition.cost)) {
    if (town.resources[resource] < amount) {
      throw new Error(`Not enough ${RESOURCES[resource].label.toLowerCase()} to build a ${definition.name.toLowerCase()}.`);
    }
  }

  const next = structuredClone(town);
  for (const [resource, amount] of Object.entries(definition.cost)) next.resources[resource] -= amount;
  const id = `b${next.buildings.length + 1}`;
  next.buildings.push({ id, type, x, y, workerId: null });
  next.log.unshift({ day: next.day, text: `A new ${definition.name.toLowerCase()} is ready for work.` });
  return next;
}

export function assignWorker(town, buildingId, personId) {
  const building = town.buildings.find((item) => item.id === buildingId);
  if (!building || !BUILDING_TYPES[building.type].job) throw new Error("This building has no job to assign.");
  const person = personId ? town.people.find((item) => item.id === personId) : null;
  if (personId && !person) throw new Error("That neighbor could not be found.");
  if (person && person.job !== BUILDING_TYPES[building.type].job) {
    throw new Error(`${person.name} is not trained as a ${BUILDING_TYPES[building.type].job.toLowerCase()}.`);
  }
  if (person && town.buildings.some((item) => item.id !== buildingId && item.workerId === personId)) {
    throw new Error(`${person.name} already has a job.`);
  }

  const next = structuredClone(town);
  const target = next.buildings.find((item) => item.id === buildingId);
  target.workerId = personId || null;
  const message = person
    ? `${person.name} is now working at the ${BUILDING_TYPES[target.type].name.toLowerCase()}.`
    : `The ${BUILDING_TYPES[target.type].name.toLowerCase()} is now unstaffed.`;
  next.log.unshift({ day: next.day, text: message });
  return next;
}

export function advanceDay(town) {
  const next = structuredClone(town);
  next.day += 1;
  const produced = {};

  for (const building of next.buildings) {
    const definition = BUILDING_TYPES[building.type];
    if (!building.workerId) continue;
    for (const [resource, amount] of Object.entries(definition.output)) {
      next.resources[resource] += amount;
      produced[resource] = (produced[resource] || 0) + amount;
    }
  }

  const foodUsed = next.people.length;
  const foodAvailable = next.resources.food;
  next.resources.food = Math.max(0, foodAvailable - foodUsed);
  const shortages = [];
  if (foodAvailable < foodUsed) shortages.push(`The town needed ${foodUsed} food, but only had ${foodAvailable}.`);

  const productionText = Object.entries(produced)
    .map(([resource, amount]) => `+${amount} ${RESOURCES[resource].label.toLowerCase()}`)
    .join(", ");
  const summary = productionText ? `The town produced ${productionText}.` : "No goods were produced today.";
  next.log.unshift({ day: next.day, text: summary });
  if (foodUsed > 0) {
    next.log.unshift({
      day: next.day,
      text: shortages[0] || `${foodUsed} food was shared among the neighbors.`,
    });
  }
  next.log = next.log.slice(0, 8);
  return next;
}

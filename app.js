import {
  BUILDING_TYPES,
  MAP_HEIGHT,
  MAP_WIDTH,
  RESOURCES,
  advanceDay,
  assignWorker,
  createInitialTown,
  getBuildingCostLabel,
  placeBuilding,
} from "./town.mjs";

let town = createInitialTown();
let selectedBuildingType = null;

const elements = {
  day: document.querySelector("#day-count"),
  map: document.querySelector("#town-map"),
  mapHint: document.querySelector("#map-hint"),
  buildingOptions: document.querySelector("#building-options"),
  stockpiles: document.querySelector("#stockpiles"),
  people: document.querySelector("#people-list"),
  peopleCount: document.querySelector("#people-count"),
  buildings: document.querySelector("#building-list"),
  buildingsCount: document.querySelector("#buildings-count"),
  log: document.querySelector("#town-log"),
};

const initials = (name) => name.slice(0, 1).toUpperCase();
const outputLabel = (definition) => Object.entries(definition.output)
  .map(([resource, amount]) => `+${amount} ${RESOURCES[resource].label.toLowerCase()} / day`)
  .join(", ");

function renderMap() {
  const buildingAt = new Map(town.buildings.map((building) => [`${building.x},${building.y}`, building]));
  elements.map.innerHTML = "";

  for (let y = 0; y < MAP_HEIGHT; y += 1) {
    for (let x = 0; x < MAP_WIDTH; x += 1) {
      const building = buildingAt.get(`${x},${y}`);
      const definition = building ? BUILDING_TYPES[building.type] : null;
      const tile = document.createElement("button");
      tile.type = "button";
      tile.className = `tile${building ? " occupied" : ""}${selectedBuildingType && !building ? " selected" : ""}`;
      tile.dataset.x = x;
      tile.dataset.y = y;
      tile.setAttribute("role", "gridcell");
      tile.setAttribute("aria-label", building
        ? `${definition.name} at column ${x + 1}, row ${y + 1}`
        : `Empty tile at column ${x + 1}, row ${y + 1}`);
      if (building) {
        tile.innerHTML = `<span class="tile-building-icon">${definition.icon}</span><span class="tile-building-name">${definition.shortName}</span>`;
      } else {
        tile.innerHTML = '<span class="tile-grass" aria-hidden="true"></span>';
      }
      elements.map.append(tile);
    }
  }
}

function renderOptions() {
  elements.buildingOptions.innerHTML = "";
  for (const [type, definition] of Object.entries(BUILDING_TYPES)) {
    if (type === "cottage") continue;
    const button = document.createElement("button");
    button.type = "button";
    button.className = `build-option${selectedBuildingType === type ? " active" : ""}`;
    button.dataset.buildingType = type;
    button.setAttribute("aria-pressed", String(selectedBuildingType === type));
    button.innerHTML = `<span class="option-title">${definition.name}</span><span class="option-job">${definition.job} · makes ${outputLabel(definition).replace(" / day", "")}</span><span class="option-cost">Cost: ${getBuildingCostLabel(type)}</span>`;
    elements.buildingOptions.append(button);
  }
}

function renderStockpiles() {
  elements.stockpiles.innerHTML = "";
  for (const [resource, definition] of Object.entries(RESOURCES)) {
    const item = document.createElement("div");
    item.className = "stock-item";
    item.innerHTML = `<span class="stock-name">${definition.label}</span><span class="stock-value">${town.resources[resource]}</span>`;
    elements.stockpiles.append(item);
  }
}

function renderPeople() {
  elements.peopleCount.textContent = town.people.length;
  const assigned = new Set(town.buildings.map((building) => building.workerId).filter(Boolean));
  elements.people.innerHTML = "";
  for (const person of town.people) {
    const row = document.createElement("li");
    row.className = "person-row";
    row.innerHTML = `<span class="person-avatar">${initials(person.name)}</span><span class="person-details"><span class="person-name">${person.name}</span><span class="person-job">${person.job}</span></span><span class="person-status${assigned.has(person.id) ? "" : " idle"}" title="${assigned.has(person.id) ? "Working" : "Available"}"></span>`;
    elements.people.append(row);
  }
}

function renderBuildings() {
  elements.buildingsCount.textContent = town.buildings.length;
  elements.buildings.innerHTML = "";

  for (const building of town.buildings) {
    const definition = BUILDING_TYPES[building.type];
    const card = document.createElement("article");
    card.className = "building-card";
    const top = document.createElement("div");
    top.className = "building-card-top";
    top.innerHTML = `<span class="building-name">${definition.name}</span><span class="building-role">${definition.job || "HOME"}</span>`;
    card.append(top);

    if (definition.job) {
      const output = document.createElement("span");
      output.className = "building-output";
      output.textContent = outputLabel(definition);
      card.append(output);
      const select = document.createElement("select");
      select.className = "worker-select";
      select.dataset.buildingId = building.id;
      select.setAttribute("aria-label", `Worker for ${definition.name}`);
      const unassigned = document.createElement("option");
      unassigned.value = "";
      unassigned.textContent = "No worker assigned";
      select.append(unassigned);
      for (const person of town.people.filter((item) => item.job === definition.job)) {
        const alreadyWorking = town.buildings.some((item) => item.id !== building.id && item.workerId === person.id);
        const option = document.createElement("option");
        option.value = person.id;
        option.textContent = person.name;
        option.disabled = alreadyWorking;
        option.selected = building.workerId === person.id;
        select.append(option);
      }
      card.append(select);
    } else {
      const home = document.createElement("p");
      home.className = "home-label";
      home.textContent = `${town.people.length} neighbors call this home`;
      card.append(home);
    }
    elements.buildings.append(card);
  }
}

function renderLog() {
  elements.log.innerHTML = "";
  for (const entry of town.log.slice(0, 5)) {
    const item = document.createElement("li");
    item.className = "log-entry";
    item.innerHTML = `<span class="log-day">DAY ${entry.day}</span><span>${entry.text}</span>`;
    elements.log.append(item);
  }
}

function render() {
  elements.day.textContent = town.day;
  renderMap();
  renderOptions();
  renderStockpiles();
  renderPeople();
  renderBuildings();
  renderLog();
}

elements.buildingOptions.addEventListener("click", (event) => {
  const button = event.target.closest("[data-building-type]");
  if (!button) return;
  selectedBuildingType = selectedBuildingType === button.dataset.buildingType ? null : button.dataset.buildingType;
  elements.mapHint.textContent = selectedBuildingType
    ? `Placing a ${BUILDING_TYPES[selectedBuildingType].name.toLowerCase()} — choose an empty tile.`
    : "Choose a building below, then select an empty tile to place it.";
  render();
});

elements.map.addEventListener("click", (event) => {
  const tile = event.target.closest("[data-x]");
  if (!tile || !selectedBuildingType) return;
  try {
    town = placeBuilding(town, selectedBuildingType, Number(tile.dataset.x), Number(tile.dataset.y));
    elements.mapHint.textContent = `Your ${BUILDING_TYPES[selectedBuildingType].name.toLowerCase()} is ready. Assign a ${BUILDING_TYPES[selectedBuildingType].job.toLowerCase()} to start production.`;
    selectedBuildingType = null;
    render();
  } catch (error) {
    elements.mapHint.textContent = error.message;
  }
});

elements.buildings.addEventListener("change", (event) => {
  const select = event.target.closest("[data-building-id]");
  if (!select) return;
  try {
    town = assignWorker(town, select.dataset.buildingId, select.value);
    render();
  } catch (error) {
    elements.mapHint.textContent = error.message;
    render();
  }
});

document.querySelector("#advance-turn").addEventListener("click", () => {
  town = advanceDay(town);
  render();
});

render();

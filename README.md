# Primo-sim

A small, text-focused town simulator with a compact top-down map. Place workplaces, assign neighbors to matching jobs, and advance days to see what the town makes.

## Play

Serve the project directory locally, then open it in a modern browser:

```sh
python3 -m http.server 8000
```

Choose a building, click an empty map tile to place it, assign a matching neighbor in the Buildings panel, then select **End day** to run local production and feed the town.

The starting town has four neighbors, four workplaces, and a cottage. Farms produce food, lumber camps produce wood, quarries produce stone, and markets produce coins. New buildings cost wood and stone. The first version keeps its state in memory for the current browser session; imports, exports, and persistent saves are not included.

## Test

Run the simulator model tests with:

```sh
node --test
```

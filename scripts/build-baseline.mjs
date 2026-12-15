// Builds data/baseline.json: median wait per Queue-Times ride id per hour (America/New_York),
// from open-ride readings in data/snapshots/*.jsonl.
// Saturday readings are counted twice because the trip is on a Saturday.

import { readdir, readFile, writeFile } from "node:fs/promises";

const hourInEastern = (iso) =>
  Number(new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hour: "numeric", hourCycle: "h23" }).format(new Date(iso)));

const isSaturdayInEastern = (iso) =>
  new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", weekday: "short" }).format(new Date(iso)) === "Sat";

const buckets = {}; // rideId -> hour -> number[]

const names = {};

for (const file of (await readdir("data/snapshots")).filter((file) => file.endsWith(".jsonl"))) {
  for (const line of (await readFile(`data/snapshots/${file}`, "utf-8")).split("\n")) {
    if (!line.trim()) continue;

    const snap = JSON.parse(line);
    const hour = hourInEastern(snap.t);
    const weight = isSaturdayInEastern(snap.t) ? 2 : 1;

    for (const ride of snap.rides) {
      if (!ride.open || typeof ride.wait !== "number") continue;

      names[ride.id] = `${snap.park}: ${ride.name}`;

      const arr = ((buckets[ride.id] ??= {})[hour] ??= []);

      for (let i = 0; i < weight; i++) arr.push(ride.wait);
    }
  }
}

const median = (values) => {
  const sorted = [...values].sort((x, y) => x - y);
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
};

const baseline = {};

for (const [id, hours] of Object.entries(buckets)) {
  baseline[id] = {};
  for (const [hour, vals] of Object.entries(hours)) {
    if (vals.length >= 3) baseline[id][hour] = median(vals);
  }
}

await writeFile("data/baseline.json", JSON.stringify({ builtAt: new Date().toISOString(), names, baseline }, null, 2));

console.log(`baseline for ${Object.keys(baseline).length} rides`);

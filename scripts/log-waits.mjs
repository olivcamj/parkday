// Appends one snapshot line per park to data/snapshots/YYYY-MM-DD.jsonl (date in America/New_York).
// Node 20+, no dependencies. Data: Queue-Times.com (attribution required in the app).
import { mkdir, appendFile } from "node:fs/promises";

// Short park code -> Queue-Times park id
const PARKS = {
  IOA: 64, // Universal's Islands of Adventure
  USF: 65, // Universal Studios Florida
};

const nowUtc = new Date(); // the current moment; stored as UTC (Coordinated Universal Time)
// Today's date in Eastern Time (ET), the park's time zone.
// "en-CA" (Canadian English) is used because it formats dates as YYYY-MM-DD; "en-US" would give MM/DD/YYYY.
const etDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit",
}).format(nowUtc); // YYYY-MM-DD

await mkdir("data/snapshots", { recursive: true });

const file = `data/snapshots/${etDate}.jsonl`;

for (const [park, id] of Object.entries(PARKS)) {
  try {
    const res = await fetch(`https://queue-times.com/parks/${id}/queue_times.json`, {
      headers: { "User-Agent": "parkday-personal-logger" },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    
    const body = await res.json();
    
    const rides = [
      ...(body.lands ?? []).flatMap((land) => land.rides.map((r) => ({ ...r, land: land.name }))),
      ...(body.rides ?? []),
    ].map((ride) => ({ id: ride.id, name: ride.name, land: ride.land ?? null, open: ride.is_open, wait: ride.wait_time, updated: ride.last_updated }));

    // Skip storing when the park is closed (nothing open) to keep files small.
    if (!rides.some((ride) => ride.open)) { console.log(`${park}: closed, skipped`); continue; }

    await appendFile(file, JSON.stringify({ t: nowUtc.toISOString(), park, parkId: id, rides }) + "\n");
   
    console.log(`${park}: ${rides.length} rides logged`);
  } catch (err) {
    console.error(`${park}: ${err.message}`); // don't fail the whole run
  }
}

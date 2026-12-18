import { beforeEach, describe, expect, it, vi } from "vitest";
import type { StateStorage } from "zustand/middleware";
import { createParkDayStore, type ParkDayStore } from "./park-day-store";

// A pretend localStorage that keeps everything in memory, so each test starts empty.
function createMemoryStorage() {
  const savedValues = new Map<string, string>();

  const storage: StateStorage = {
    getItem: (key) => savedValues.get(key) ?? null,
    setItem: (key, value) => {
      savedValues.set(key, value);
    },
    removeItem: (key) => {
      savedValues.delete(key);
    },
  };

  return { storage, savedValues };
}

let memory: ReturnType<typeof createMemoryStorage>;
let store: ParkDayStore;

beforeEach(() => {
  memory = createMemoryStorage();
  store = createParkDayStore(memory.storage);
});

describe("starting data", () => {
  it("starts with 2 adults and a 48-inch child", () => {
    const party = store.getState().party;

    expect(party.map((member) => member.role)).toEqual(["adult", "adult", "child"]);
    expect(party[2].heightInches).toBe(48);
  });

  it("starts with an unchecked checklist, no completed rides and no saved spots", () => {
    const state = store.getState();

    expect(state.checklist.length).toBeGreaterThan(0);
    expect(state.checklist.every((item) => !item.done)).toBe(true);
    expect(state.completedRides).toEqual({});
    expect(state.savedSpots).toEqual([]);
  });

  it("gives each new store its own copy of the starting data", () => {
    store.getState().updatePartyMember("child-1", { heightInches: 50 });

    const otherStore = createParkDayStore(createMemoryStorage().storage);

    expect(otherStore.getState().party[2].heightInches).toBe(48);
  });
});

describe("park toggle", () => {
  it("starts on Islands of Adventure and switches parks", () => {
    expect(store.getState().selectedPark).toBe("IOA");

    store.getState().setSelectedPark("USF");

    expect(store.getState().selectedPark).toBe("USF");
  });

  it("loads saved data from before selectedPark existed, keeping the starting park", async () => {
    // What an older version of the app saved: everything except selectedPark.
    const olderSave = { state: { party: store.getState().party, savedSpots: [] }, version: 1 };

    memory.storage.setItem("parkday-store", JSON.stringify(olderSave));

    const reopenedStore = createParkDayStore(memory.storage);
    await reopenedStore.persist.rehydrate();

    expect(reopenedStore.getState().selectedPark).toBe("IOA");
    expect(reopenedStore.getState().party).toHaveLength(3);
  });
});

describe("party", () => {
  it("adds, updates and removes a member", () => {
    const memberId = store.getState().addPartyMember({ name: "Grandma", role: "adult", heightInches: null });

    expect(store.getState().party).toHaveLength(4);

    store.getState().updatePartyMember(memberId, { name: "Nana" });
    expect(store.getState().party.find((member) => member.id === memberId)?.name).toBe("Nana");

    store.getState().removePartyMember(memberId);
    expect(store.getState().party.map((member) => member.id)).toEqual(["adult-1", "adult-2", "child-1"]);
  });

  it("updates the child's height without changing anyone else", () => {
    store.getState().updatePartyMember("child-1", { heightInches: 47 });

    const party = store.getState().party;

    expect(party[2]).toMatchObject({ name: "Child", heightInches: 47 });
    expect(party[0].heightInches).toBeNull();
  });
});

describe("checklist", () => {
  it("adds an item, ticks it, unticks it and removes it", () => {
    const itemId = store.getState().addChecklistItem("Stroller");
    const findItem = () => store.getState().checklist.find((item) => item.id === itemId);

    expect(findItem()).toMatchObject({ label: "Stroller", done: false });

    store.getState().toggleChecklistItem(itemId);
    expect(findItem()?.done).toBe(true);

    store.getState().toggleChecklistItem(itemId);
    expect(findItem()?.done).toBe(false);

    store.getState().removeChecklistItem(itemId);
    expect(findItem()).toBeUndefined();
  });

  it("unchecks everything for a new day", () => {
    store.getState().toggleChecklistItem("tickets");
    store.getState().toggleChecklistItem("ponchos");

    store.getState().uncheckAllChecklistItems();

    expect(store.getState().checklist.every((item) => !item.done)).toBe(true);
  });
});

describe("quest", () => {
  it("records when a ride was completed and lights the Quest tab dot", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-19T15:00:00Z"));

    store.getState().completeRide("velocicoaster");

    expect(store.getState().completedRides).toEqual({ velocicoaster: "2026-12-19T15:00:00.000Z" });
    expect(store.getState().hasUnseenQuestProgress).toBe(true);

    vi.useRealTimers();
  });

  it("keeps the first time if a ride is completed twice", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-19T15:00:00Z"));
    store.getState().completeRide("velocicoaster");

    vi.setSystemTime(new Date("2026-12-19T17:00:00Z"));
    store.getState().completeRide("velocicoaster");

    expect(store.getState().completedRides.velocicoaster).toBe("2026-12-19T15:00:00.000Z");

    vi.useRealTimers();
  });

  it("clears the dot once the Quest screen is seen", () => {
    store.getState().completeRide("velocicoaster");
    store.getState().markQuestSeen();

    expect(store.getState().hasUnseenQuestProgress).toBe(false);
  });

  it("undoes one ride, or resets the whole quest", () => {
    store.getState().completeRide("velocicoaster");
    store.getState().completeRide("minion-mayhem");

    store.getState().undoCompletedRide("velocicoaster");
    expect(Object.keys(store.getState().completedRides)).toEqual(["minion-mayhem"]);

    store.getState().resetQuest();
    expect(store.getState().completedRides).toEqual({});
    expect(store.getState().hasUnseenQuestProgress).toBe(false);
  });
});

describe("saved spots", () => {
  it("saves a spot with an id and time, newest first", () => {
    store.getState().saveSpot({ kind: "parking", label: "Parking", details: "Level 3, row 412", park: null });
    const lockerId = store.getState().saveSpot({ kind: "locker", label: "VelociCoaster", details: "Locker 2187", park: "IOA" });

    const savedSpots = store.getState().savedSpots;

    expect(savedSpots.map((spot) => spot.kind)).toEqual(["locker", "parking"]);
    expect(savedSpots[0].id).toBe(lockerId);
    expect(Number.isNaN(Date.parse(savedSpots[0].savedAt))).toBe(false);
  });

  it("gives every saved spot a different id", () => {
    const spotIds = Array.from({ length: 50 }, () =>
      store.getState().saveSpot({ kind: "other", label: "Spot", details: "", park: null }),
    );

    expect(new Set(spotIds).size).toBe(50);
  });

  it("updates and removes a spot", () => {
    const spotId = store.getState().saveSpot({ kind: "meeting", label: "Meet here", details: "Hogwarts Express", park: "IOA" });

    store.getState().updateSavedSpot(spotId, { details: "Hogsmeade station" });
    expect(store.getState().savedSpots[0].details).toBe("Hogsmeade station");

    store.getState().removeSavedSpot(spotId);
    expect(store.getState().savedSpots).toEqual([]);
  });
});

describe("saving and loading", () => {
  it("saves only the data, not the functions, under the parkday-store key", () => {
    store.getState().completeRide("velocicoaster");

    const savedText = memory.savedValues.get("parkday-store");
    const saved = JSON.parse(savedText ?? "{}");

    expect(saved.version).toBe(1);
    expect(Object.keys(saved.state).sort()).toEqual(
      ["checklist", "completedRides", "hasUnseenQuestProgress", "party", "savedSpots", "selectedPark"],
    );
    expect(saved.state.completedRides).toHaveProperty("velocicoaster");
  });

  it("brings everything back when the app is opened again", async () => {
    store.getState().setSelectedPark("USF");
    store.getState().updatePartyMember("child-1", { heightInches: 49 });
    store.getState().toggleChecklistItem("tickets");
    store.getState().completeRide("velocicoaster");
    store.getState().saveSpot({ kind: "parking", label: "Parking", details: "Row 412", park: null });

    // Same storage, new store: like closing and reopening the app.
    const reopenedStore = createParkDayStore(memory.storage);

    expect(reopenedStore.getState().savedSpots).toEqual([]); // nothing loaded until rehydrate()

    await reopenedStore.persist.rehydrate();
    const state = reopenedStore.getState();

    expect(state.selectedPark).toBe("USF");
    expect(state.party[2].heightInches).toBe(49);
    expect(state.checklist.find((item) => item.id === "tickets")?.done).toBe(true);
    expect(state.completedRides).toHaveProperty("velocicoaster");
    expect(state.savedSpots[0].details).toBe("Row 412");
    expect(typeof state.completeRide).toBe("function"); // actions still work after loading
  });
});

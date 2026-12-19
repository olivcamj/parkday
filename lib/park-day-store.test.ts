import { beforeEach, describe, expect, it, vi } from "vitest";
import type { StateStorage } from "zustand/middleware";
import { createParkDayStore, type NewLocker, type ParkDayStore } from "./park-day-store";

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
    expect(state.parking).toBeNull();
    expect(state.lockers).toEqual([]);
    expect(state.meetingSpots).toEqual({ IOA: "", USF: "" });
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
    const olderSave = { state: { party: store.getState().party }, version: 2 };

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

const NORTH_GARAGE = { garage: "North", section: "Minions", level: "4", row: "12" };

const RIDE_LOCKER: NewLocker = {
  type: "ride",
  rideId: "forbidden-journey",
  label: "Forbidden Journey",
  park: "IOA",
  number: "218",
  note: "",
  freeUntil: "2026-12-19T15:30:00.000Z",
};

describe("parking", () => {
  it("saves the garage, section, level and row with the time", () => {
    store.getState().saveParking(NORTH_GARAGE);

    const parking = store.getState().parking;

    expect(parking).toMatchObject({ ...NORTH_GARAGE, photo: null });
    expect(Number.isNaN(Date.parse(parking?.savedAt ?? ""))).toBe(false);
  });

  it("keeps the photo when the fields are changed", () => {
    store.getState().saveParking(NORTH_GARAGE);
    store.getState().setParkingPhoto("data:image/jpeg;base64,abc");

    store.getState().saveParking({ ...NORTH_GARAGE, row: "14" });

    expect(store.getState().parking).toMatchObject({ row: "14", photo: "data:image/jpeg;base64,abc" });
  });

  it("can save just a photo of the sign", () => {
    store.getState().setParkingPhoto("data:image/jpeg;base64,abc");

    expect(store.getState().parking).toMatchObject({ garage: "", row: "", photo: "data:image/jpeg;base64,abc" });
  });

  it("removes the photo, or clears the whole spot", () => {
    store.getState().saveParking(NORTH_GARAGE);
    store.getState().setParkingPhoto("data:image/jpeg;base64,abc");

    store.getState().setParkingPhoto(null);
    expect(store.getState().parking).toMatchObject({ garage: "North", photo: null });

    store.getState().clearParking();
    expect(store.getState().parking).toBeNull();
  });
});

describe("lockers", () => {
  it("adds lockers newest first, each with an id and time", () => {
    store.getState().addLocker({ ...RIDE_LOCKER, type: "all-day", rideId: null, label: "All-day", number: "1047", freeUntil: null });
    const rideLockerId = store.getState().addLocker(RIDE_LOCKER);

    const lockers = store.getState().lockers;

    expect(lockers.map((locker) => locker.number)).toEqual(["218", "1047"]);
    expect(lockers[0].id).toBe(rideLockerId);
    expect(Number.isNaN(Date.parse(lockers[0].savedAt))).toBe(false);
  });

  it("gives every locker a different id", () => {
    const lockerIds = Array.from({ length: 50 }, () => store.getState().addLocker(RIDE_LOCKER));

    expect(new Set(lockerIds).size).toBe(50);
  });

  it("updates and removes a locker", () => {
    const lockerId = store.getState().addLocker(RIDE_LOCKER);

    store.getState().updateLocker(lockerId, { number: "219" });
    expect(store.getState().lockers[0].number).toBe("219");

    store.getState().removeLocker(lockerId);
    expect(store.getState().lockers).toEqual([]);
  });
});

describe("meet-up spots", () => {
  it("keeps a separate spot for each park", () => {
    store.getState().setMeetingSpot("IOA", "The lighthouse by the entrance");

    expect(store.getState().meetingSpots).toEqual({ IOA: "The lighthouse by the entrance", USF: "" });

    store.getState().setMeetingSpot("USF", "The globe");
    expect(store.getState().meetingSpots.USF).toBe("The globe");
  });
});

describe("side quests", () => {
  it("finds a side quest once, keeping the first time, and shows the Quest dot", () => {
    store.getState().findSideQuest("grinch");
    const firstTime = store.getState().foundSideQuests.grinch;

    store.getState().findSideQuest("grinch");

    expect(store.getState().foundSideQuests.grinch).toBe(firstTime);
    expect(store.getState().hasUnseenQuestProgress).toBe(true);
  });

  it("undoes a find, and resetQuest clears rides and finds", () => {
    store.getState().findSideQuest("grinch");
    store.getState().findSideQuest("blue");
    store.getState().undoSideQuest("grinch");

    expect(Object.keys(store.getState().foundSideQuests)).toEqual(["blue"]);

    store.getState().completeRide("kong");
    store.getState().resetQuest();

    expect(store.getState().completedRides).toEqual({});
    expect(store.getState().foundSideQuests).toEqual({});
  });
});

describe("comic panels", () => {
  it("adds panels newest first and keeps only the newest 6", () => {
    for (let panelNumber = 1; panelNumber <= 8; panelNumber++) {
      store.getState().addComicPanel(`data:image/jpeg;base64,panel-${panelNumber}`);
    }

    const panels = store.getState().comicPanels;

    expect(panels).toHaveLength(6);
    expect(panels[0].image).toContain("panel-8");
    expect(panels[5].image).toContain("panel-3");
  });

  it("removes a panel", () => {
    const panelId = store.getState().addComicPanel("data:image/jpeg;base64,one");

    store.getState().removeComicPanel(panelId);

    expect(store.getState().comicPanels).toEqual([]);
  });
});

describe("upgrading old saved data", () => {
  it("fills in side quests and comic panels for version 2 data", async () => {
    const versionTwoSave = { state: { selectedPark: "USF", completedRides: { kong: "2026-12-19T14:00:00.000Z" } }, version: 2 };
    memory.storage.setItem("parkday-store", JSON.stringify(versionTwoSave));

    const reopenedStore = createParkDayStore(memory.storage);
    await reopenedStore.persist.rehydrate();
    const state = reopenedStore.getState();

    expect(state.completedRides).toHaveProperty("kong");
    expect(state.foundSideQuests).toEqual({});
    expect(state.comicPanels).toEqual([]);
  });

  it("drops version 1's unused savedSpots and fills in the new fields", async () => {
    const versionOneSave = {
      state: { selectedPark: "USF", party: store.getState().party, savedSpots: [] },
      version: 1,
    };
    memory.storage.setItem("parkday-store", JSON.stringify(versionOneSave));

    const reopenedStore = createParkDayStore(memory.storage);
    await reopenedStore.persist.rehydrate();
    const state = reopenedStore.getState() as unknown as Record<string, unknown>;

    expect(state.savedSpots).toBeUndefined();
    expect(state.selectedPark).toBe("USF");
    expect(state.parking).toBeNull();
    expect(state.lockers).toEqual([]);
    expect(state.meetingSpots).toEqual({ IOA: "", USF: "" });
  });
});

describe("saving and loading", () => {
  it("saves only the data, not the functions, under the parkday-store key", () => {
    store.getState().completeRide("velocicoaster");

    const savedText = memory.savedValues.get("parkday-store");
    const saved = JSON.parse(savedText ?? "{}");

    expect(saved.version).toBe(3);
    expect(Object.keys(saved.state).sort()).toEqual([
      "checklist",
      "comicPanels",
      "completedRides",
      "foundSideQuests",
      "hasUnseenQuestProgress",
      "lockers",
      "meetingSpots",
      "parking",
      "party",
      "selectedPark",
    ]);
    expect(saved.state.completedRides).toHaveProperty("velocicoaster");
  });

  it("brings everything back when the app is opened again", async () => {
    store.getState().setSelectedPark("USF");
    store.getState().updatePartyMember("child-1", { heightInches: 49 });
    store.getState().toggleChecklistItem("tickets");
    store.getState().completeRide("velocicoaster");
    store.getState().saveParking(NORTH_GARAGE);
    store.getState().addLocker(RIDE_LOCKER);
    store.getState().setMeetingSpot("IOA", "The lighthouse");

    // Same storage, new store: like closing and reopening the app.
    const reopenedStore = createParkDayStore(memory.storage);

    expect(reopenedStore.getState().parking).toBeNull(); // nothing loaded until rehydrate()

    await reopenedStore.persist.rehydrate();
    const state = reopenedStore.getState();

    expect(state.selectedPark).toBe("USF");
    expect(state.party[2].heightInches).toBe(49);
    expect(state.checklist.find((item) => item.id === "tickets")?.done).toBe(true);
    expect(state.completedRides).toHaveProperty("velocicoaster");
    expect(state.parking?.row).toBe("12");
    expect(state.lockers[0].number).toBe("218");
    expect(state.meetingSpots.IOA).toBe("The lighthouse");
    expect(typeof state.completeRide).toBe("function"); // actions still work after loading
  });
});

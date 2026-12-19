// The app's saved state: which park you're looking at, who's in the party, the before-you-go checklist,
// Ride Quest progress, and saved spots (parking, lockers, meet-up spots).
// Saved to localStorage on the phone, so it survives closing the app or losing signal in the park.

import { useSyncExternalStore } from "react";
import { useStore } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";
import { createStore } from "zustand/vanilla";
import type { ParkCode } from "./shows";

// ---------- Types ----------

export interface PartyMember {
  id: string;
  name: string;
  role: "adult" | "child";
  heightInches: number | null; // null = not measured yet; ride height checks need this for children
}

export interface ChecklistItem {
  id: string;
  label: string;
  done: boolean;
}

// Where the car is. Every field is optional text, because garages label things differently.
export interface ParkingSpot {
  garage: string;          // e.g. "North"
  section: string;         // e.g. "Minions"
  level: string;           // e.g. "4"
  row: string;             // e.g. "12"
  photo: string | null;    // photo of the garage sign, as a small JPEG data URL; null = no photo
  savedAt: string;         // ISO 8601 time it was saved
}

export type ParkingFields = Pick<ParkingSpot, "garage" | "section" | "level" | "row">;

export interface Locker {
  id: string;
  type: "ride" | "all-day";  // ride = small locker at a ride's entrance; all-day = rental by the park gate
  rideId: string | null;     // ride id from universal-rides.json (ride lockers only)
  label: string;             // e.g. "Forbidden Journey" or "All-day"
  park: ParkCode;
  number: string;            // locker number, e.g. "218"
  note: string;              // where it is, e.g. "Inside the gate, far left by stroller rental"
  freeUntil: string | null;  // ISO 8601 time the free period ends (free-while-riding lockers); null = no timer
  savedAt: string;
}

export type NewLocker = Omit<Locker, "id" | "savedAt">;

// One finished photo booth panel for today's comic.
export interface ComicPanel {
  id: string;
  image: string;   // the finished panel as a small JPEG data URL
  savedAt: string; // ISO 8601 time it was added
}

// Photos are big, so only the newest few are kept on the phone.
export const MAX_COMIC_PANELS = 6;

// The saved data (everything below gets written to localStorage).
export interface ParkDayData {
  selectedPark: ParkCode;                 // the park the Now and Rides screens show (park toggle)
  party: PartyMember[];
  checklist: ChecklistItem[];
  completedRides: Record<string, string>; // ride id from universal-rides.json -> ISO time it was completed
  foundSideQuests: Record<string, string>; // side quest id from lib/quest.ts -> ISO time it was found
  hasUnseenQuestProgress: boolean;        // shows the dot on the Quest tab until the Quest screen is opened
  parking: ParkingSpot | null;
  lockers: Locker[];                      // newest first
  meetingSpots: Record<ParkCode, string>; // where to meet if the group gets split up, per park; "" = not picked
  comicPanels: ComicPanel[];              // photo booth panels, newest first, at most MAX_COMIC_PANELS
}

export interface ParkDayActions {
  // Park toggle
  setSelectedPark: (park: ParkCode) => void;

  // Party
  addPartyMember: (member: Omit<PartyMember, "id">) => string;
  updatePartyMember: (memberId: string, changes: Partial<Omit<PartyMember, "id">>) => void;
  removePartyMember: (memberId: string) => void;

  // Checklist
  addChecklistItem: (label: string) => string;
  toggleChecklistItem: (itemId: string) => void;
  removeChecklistItem: (itemId: string) => void;
  uncheckAllChecklistItems: () => void;

  // Quest
  completeRide: (rideId: string) => void;
  undoCompletedRide: (rideId: string) => void;
  findSideQuest: (sideQuestId: string) => void;
  undoSideQuest: (sideQuestId: string) => void;
  markQuestSeen: () => void;
  resetQuest: () => void;

  // Parking
  saveParking: (fields: ParkingFields) => void;   // keeps an existing photo
  setParkingPhoto: (photo: string | null) => void; // creates the parking spot if there isn't one yet
  clearParking: () => void;

  // Lockers
  addLocker: (locker: NewLocker) => string;
  updateLocker: (lockerId: string, changes: Partial<NewLocker>) => void;
  removeLocker: (lockerId: string) => void;

  // Meet-up spots
  setMeetingSpot: (park: ParkCode, place: string) => void;

  // Photo booth
  addComicPanel: (image: string) => string;
  removeComicPanel: (panelId: string) => void;
}

export type ParkDayState = ParkDayData & ParkDayActions;

// ---------- Starting data ----------

// Matches the party the ride data was planned for: 2 adults + 1 child about 48 inches tall.
const DEFAULT_PARTY: PartyMember[] = [
  { id: "adult-1", name: "Adult 1", role: "adult", heightInches: null },
  { id: "adult-2", name: "Adult 2", role: "adult", heightInches: null },
  { id: "child-1", name: "Child", role: "child", heightInches: 48 },
];

const DEFAULT_CHECKLIST: ChecklistItem[] = [
  { id: "tickets", label: "Park tickets in the Universal app", done: false },
  { id: "measure-child", label: "Measure child's height in shoes", done: false },
  { id: "ponchos", label: "Ponchos or a change of clothes for water rides", done: false },
  { id: "phone-charger", label: "Portable phone charger", done: false },
  { id: "sunscreen", label: "Sunscreen and water bottles", done: false },
];

export function createDefaultData(): ParkDayData {
  return {
    selectedPark: "IOA",
    party: DEFAULT_PARTY.map((member) => ({ ...member })),
    checklist: DEFAULT_CHECKLIST.map((item) => ({ ...item })),
    completedRides: {},
    foundSideQuests: {},
    hasUnseenQuestProgress: false,
    parking: null,
    lockers: [],
    meetingSpots: { IOA: "", USF: "" },
    comicPanels: [],
  };
}

// ---------- Helpers ----------

// Short unique id. Not crypto.randomUUID(), because phones block that on plain http (like testing over home Wi-Fi).
function createId(): string {
  const timePart = Date.now().toString(36);
  const randomPart = Math.random().toString(36).slice(2, 8);

  return `${timePart}-${randomPart}`;
}

const STORAGE_KEY = "parkday-store";

// Bump this when the shape of ParkDayData changes, and add a migrate step to persist() below.
// 1 -> 2: savedSpots (never used by any screen) became parking, lockers and meetingSpots.
// 2 -> 3: added foundSideQuests and comicPanels (filled in with their starting values below).
const STORAGE_VERSION = 3;

/** Upgrades data saved by an older version of the app to the current shape. */
export function migrateSavedData(savedState: unknown, savedVersion: number): ParkDayData {
  const oldData = { ...(savedState as Record<string, unknown>) };

  if (savedVersion < 2) {
    delete oldData.savedSpots;
  }

  // Anything missing from the old data gets its starting value.
  return { ...createDefaultData(), ...oldData } as ParkDayData;
}

const EMPTY_PARKING_FIELDS: ParkingFields = { garage: "", section: "", level: "", row: "" };

// ---------- The store ----------

/**
 * Builds a new store. The app uses the single `parkDayStore` below;
 * tests call this directly with a pretend storage so each test starts fresh.
 */
export function createParkDayStore(storage?: StateStorage) {
  const jsonStorage = createJSONStorage<ParkDayData>(() => storage ?? localStorage);

  return createStore<ParkDayState>()(
    persist(
      (set) => ({
        ...createDefaultData(),

        // ----- Park toggle -----
        setSelectedPark: (park) => {
          set({ selectedPark: park });
        },

        // ----- Party -----
        addPartyMember: (member) => {
          const memberId = createId();

          set((state) => ({ party: [...state.party, { ...member, id: memberId }] }));

          return memberId;
        },

        updatePartyMember: (memberId, changes) => {
          set((state) => ({
            party: state.party.map((member) => (member.id === memberId ? { ...member, ...changes } : member)),
          }));
        },

        removePartyMember: (memberId) => {
          set((state) => ({ party: state.party.filter((member) => member.id !== memberId) }));
        },

        // ----- Checklist -----
        addChecklistItem: (label) => {
          const itemId = createId();

          set((state) => ({ checklist: [...state.checklist, { id: itemId, label, done: false }] }));

          return itemId;
        },

        toggleChecklistItem: (itemId) => {
          set((state) => ({
            checklist: state.checklist.map((item) => (item.id === itemId ? { ...item, done: !item.done } : item)),
          }));
        },

        removeChecklistItem: (itemId) => {
          set((state) => ({ checklist: state.checklist.filter((item) => item.id !== itemId) }));
        },

        uncheckAllChecklistItems: () => {
          set((state) => ({ checklist: state.checklist.map((item) => ({ ...item, done: false })) }));
        },

        // ----- Quest -----
        completeRide: (rideId) => {
          set((state) => {
            // Completing a ride twice keeps the first time, so badges don't change order.
            if (state.completedRides[rideId]) return {};

            return {
              completedRides: { ...state.completedRides, [rideId]: new Date().toISOString() },
              hasUnseenQuestProgress: true,
            };
          });
        },

        undoCompletedRide: (rideId) => {
          set((state) => {
            const remainingRides = { ...state.completedRides };
            delete remainingRides[rideId];

            return { completedRides: remainingRides };
          });
        },

        findSideQuest: (sideQuestId) => {
          set((state) => {
            if (state.foundSideQuests[sideQuestId]) return {};

            return {
              foundSideQuests: { ...state.foundSideQuests, [sideQuestId]: new Date().toISOString() },
              hasUnseenQuestProgress: true,
            };
          });
        },

        undoSideQuest: (sideQuestId) => {
          set((state) => {
            const remainingFinds = { ...state.foundSideQuests };
            delete remainingFinds[sideQuestId];

            return { foundSideQuests: remainingFinds };
          });
        },

        markQuestSeen: () => {
          set({ hasUnseenQuestProgress: false });
        },

        resetQuest: () => {
          set({ completedRides: {}, foundSideQuests: {}, hasUnseenQuestProgress: false });
        },

        // ----- Parking -----
        saveParking: (fields) => {
          set((state) => ({
            parking: { ...fields, photo: state.parking?.photo ?? null, savedAt: new Date().toISOString() },
          }));
        },

        setParkingPhoto: (photo) => {
          set((state) => ({
            parking: state.parking
              ? { ...state.parking, photo }
              : { ...EMPTY_PARKING_FIELDS, photo, savedAt: new Date().toISOString() },
          }));
        },

        clearParking: () => {
          set({ parking: null });
        },

        // ----- Lockers -----
        addLocker: (locker) => {
          const lockerId = createId();
          const newLocker: Locker = { ...locker, id: lockerId, savedAt: new Date().toISOString() };

          // Newest first, so the locker you just rented is at the top.
          set((state) => ({ lockers: [newLocker, ...state.lockers] }));

          return lockerId;
        },

        updateLocker: (lockerId, changes) => {
          set((state) => ({
            lockers: state.lockers.map((locker) => (locker.id === lockerId ? { ...locker, ...changes } : locker)),
          }));
        },

        removeLocker: (lockerId) => {
          set((state) => ({ lockers: state.lockers.filter((locker) => locker.id !== lockerId) }));
        },

        // ----- Meet-up spots -----
        setMeetingSpot: (park, place) => {
          set((state) => ({ meetingSpots: { ...state.meetingSpots, [park]: place } }));
        },

        // ----- Photo booth -----
        addComicPanel: (image) => {
          const panelId = createId();
          const newPanel: ComicPanel = { id: panelId, image, savedAt: new Date().toISOString() };

          set((state) => ({ comicPanels: [newPanel, ...state.comicPanels].slice(0, MAX_COMIC_PANELS) }));

          return panelId;
        },

        removeComicPanel: (panelId) => {
          set((state) => ({ comicPanels: state.comicPanels.filter((panel) => panel.id !== panelId) }));
        },
      }),
      {
        name: STORAGE_KEY,
        version: STORAGE_VERSION,
        storage: jsonStorage,
        migrate: migrateSavedData,

        // Only save the data, not the action functions.
        partialize: (state): ParkDayData => ({
          selectedPark: state.selectedPark,
          party: state.party,
          checklist: state.checklist,
          completedRides: state.completedRides,
          foundSideQuests: state.foundSideQuests,
          hasUnseenQuestProgress: state.hasUnseenQuestProgress,
          parking: state.parking,
          lockers: state.lockers,
          meetingSpots: state.meetingSpots,
          comicPanels: state.comicPanels,
        }),

        // Don't read localStorage while the page is first drawn. The server has no localStorage, so the
        // first draw must use the starting data on both sides. <StoreHydration /> loads the saved data right after.
        skipHydration: true,
      },
    ),
  );
}

export type ParkDayStore = ReturnType<typeof createParkDayStore>;

// The one store the app uses.
export const parkDayStore = createParkDayStore();

/**
 * Read from the store in a client component. Pick only what the component needs,
 * so it only redraws when that part changes:
 *
 *   const party = useParkDay((state) => state.party);
 *   const completeRide = useParkDay((state) => state.completeRide);
 */
export function useParkDay<Selected>(selector: (state: ParkDayState) => Selected): Selected {
  return useStore(parkDayStore, selector);
}

/**
 * false until the saved data has been loaded from localStorage, then true.
 * Use it to avoid flashing the starting data, e.g. show a spinner on the Saved tab until it's true.
 */
export function useParkDayLoaded(): boolean {
  return useSyncExternalStore(
    (onLoaded) => parkDayStore.persist.onFinishHydration(onLoaded),
    () => parkDayStore.persist.hasHydrated(),
    () => false, // on the server, nothing is ever loaded
  );
}

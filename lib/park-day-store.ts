// The app's saved state: which park you're looking at, who's in the party, the before-you-go checklist,
// Ride Quest progress, and saved spots (parking, lockers, meeting points).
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

export type SavedSpotKind = "parking" | "locker" | "meeting" | "other";

export interface SavedSpot {
  id: string;
  kind: SavedSpotKind;
  label: string;           // e.g. "Parking", "VelociCoaster locker"
  details: string;         // e.g. "Jurassic Park garage, level 3, row 412" or "Locker 2187"
  park: ParkCode | null;   // null = not inside a park (parking garage, CityWalk)
  savedAt: string;         // ISO 8601 time it was saved
}

// The saved data (everything below gets written to localStorage).
export interface ParkDayData {
  selectedPark: ParkCode;                 // the park the Now and Rides screens show (park toggle)
  party: PartyMember[];
  checklist: ChecklistItem[];
  completedRides: Record<string, string>; // ride id from universal-rides.json -> ISO time it was completed
  hasUnseenQuestProgress: boolean;        // shows the dot on the Quest tab until the Quest screen is opened
  savedSpots: SavedSpot[];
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
  markQuestSeen: () => void;
  resetQuest: () => void;

  // Saved spots
  saveSpot: (spot: Omit<SavedSpot, "id" | "savedAt">) => string;
  updateSavedSpot: (spotId: string, changes: Partial<Omit<SavedSpot, "id" | "savedAt">>) => void;
  removeSavedSpot: (spotId: string) => void;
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
    hasUnseenQuestProgress: false,
    savedSpots: [],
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
const STORAGE_VERSION = 1;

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

        markQuestSeen: () => {
          set({ hasUnseenQuestProgress: false });
        },

        resetQuest: () => {
          set({ completedRides: {}, hasUnseenQuestProgress: false });
        },

        // ----- Saved spots -----
        saveSpot: (spot) => {
          const spotId = createId();
          const newSpot: SavedSpot = { ...spot, id: spotId, savedAt: new Date().toISOString() };

          // Newest first, so the spot you just saved is at the top of the Saved tab.
          set((state) => ({ savedSpots: [newSpot, ...state.savedSpots] }));

          return spotId;
        },

        updateSavedSpot: (spotId, changes) => {
          set((state) => ({
            savedSpots: state.savedSpots.map((spot) => (spot.id === spotId ? { ...spot, ...changes } : spot)),
          }));
        },

        removeSavedSpot: (spotId) => {
          set((state) => ({ savedSpots: state.savedSpots.filter((spot) => spot.id !== spotId) }));
        },
      }),
      {
        name: STORAGE_KEY,
        version: STORAGE_VERSION,
        storage: jsonStorage,

        // Only save the data, not the action functions.
        partialize: (state): ParkDayData => ({
          selectedPark: state.selectedPark,
          party: state.party,
          checklist: state.checklist,
          completedRides: state.completedRides,
          hasUnseenQuestProgress: state.hasUnseenQuestProgress,
          savedSpots: state.savedSpots,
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

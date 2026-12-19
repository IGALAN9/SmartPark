import template from "../data/demo.json" with { type: "json" };

export const DEMO_DURATION_MS = 20 * 60 * 1000;
export const DEMO_STORAGE_KEY = "smartpark:browser-demo:v1";
export const DEMO_VISITOR_ID = "demo-visitor";
export const SLOT_STATUSES = ["Available", "Booked", "Occupied"] as const;
export type SlotStatus = typeof SLOT_STATUSES[number];
export type DemoRole = "admin" | "user";

export type DemoSlot = {
  _id: string;
  slot_code: string;
  status: SlotStatus;
  bookedBy: typeof DEMO_VISITOR_ID | null;
};
export type DemoFloor = { id: string; name: string; slots: DemoSlot[] };
export type DemoMall = { id: string; name: string; address: string; floors: DemoFloor[] };
export type DemoSession = {
  version: 1;
  id: string;
  startedAt: number;
  expiresAt: number;
  role: DemoRole;
  malls: DemoMall[];
};
export type DemoUser = { _id: string; name: string; role: DemoRole };
export type DemoAction =
  | { type: "switch-role"; role: DemoRole }
  | { type: "add-mall"; name: string; address: string }
  | { type: "delete-mall"; mallId: string }
  | { type: "add-floor"; mallId: string }
  | { type: "delete-floor"; floorId: string }
  | { type: "add-slot"; floorId: string }
  | { type: "delete-slot"; slotId: string }
  | { type: "update-slot"; slotId: string; status: SlotStatus }
  | { type: "book"; slotId: string }
  | { type: "unbook"; slotId: string };

type Seed = {
  personas: Record<DemoRole, { name: string }>;
  malls: {
    name: string;
    address: string;
    floors: { name: string; slots: { code: string; status: string }[] }[];
  }[];
};

// IDs and changes belong to a copy, never to the JSON template.
export function createDemoSession(now: number, newId: () => string, seed: Seed = template): DemoSession {
  const session: DemoSession = {
    version: 1,
    id: newId(),
    startedAt: now,
    expiresAt: now + DEMO_DURATION_MS,
    role: "admin",
    malls: seed.malls.map((mall) => ({
      id: newId(),
      name: mall.name,
      address: mall.address,
      floors: mall.floors.map((floor) => ({
        id: newId(),
        name: floor.name,
        slots: floor.slots.map((slot) => ({
          _id: newId(),
          slot_code: slot.code,
          status: slot.status as SlotStatus,
          bookedBy: null,
        })),
      })),
    })),
  };
  if (!isDemoSession(session)) throw new Error("Format data contoh demo tidak valid.");
  return session;
}

export function getDemoUser(session: DemoSession): DemoUser {
  return { _id: DEMO_VISITOR_ID, name: template.personas[session.role].name, role: session.role };
}

export function allSlots(session: DemoSession) {
  return session.malls.flatMap((mall) => mall.floors.flatMap((floor) => floor.slots));
}

export function findFloor(session: DemoSession | null, id: string) {
  return session?.malls.flatMap((mall) => mall.floors).find((floor) => floor.id === id);
}

export function mallSummaries(session: DemoSession | null) {
  return session?.malls.map((mall) => ({
    id: mall.id,
    name: mall.name,
    address: mall.address,
    floors: mall.floors.map((floor) => ({
      id: floor.id,
      name: floor.name,
      total: floor.slots.length,
      available: floor.slots.filter((slot) => slot.status === "Available").length,
    })),
  })) ?? [];
}

export function applyDemoAction(
  current: DemoSession,
  action: DemoAction,
  now: number,
  newId: () => string,
): DemoSession {
  if (now >= current.expiresAt) throw new Error("Sesi demo berakhir. Silakan mulai demo baru.");
  const session = structuredClone(current);
  if (action.type === "switch-role") {
    if (!["admin", "user"].includes(action.role)) throw new Error("Peran demo tidak valid.");
    session.role = action.role;
    return session;
  }
  const bookingAction = action.type === "book" || action.type === "unbook";
  if (session.role !== (bookingAction ? "user" : "admin")) {
    throw new Error(bookingAction ? "Ganti ke tampilan pengguna untuk booking." : "Ganti ke tampilan admin untuk mengelola data.");
  }

  switch (action.type) {
    case "add-mall": {
      const name = action.name.trim();
      const address = action.address.trim();
      if (!name || !address) throw new Error("Nama dan alamat mall wajib diisi.");
      if (name.length > 100 || address.length > 300) throw new Error("Nama atau alamat terlalu panjang.");
      if (session.malls.some((mall) => mall.name.toLowerCase() === name.toLowerCase())) {
        throw new Error("Nama mall sudah digunakan.");
      }
      session.malls.push({ id: newId(), name, address, floors: [] });
      break;
    }
    case "delete-mall": {
      const mall = session.malls.find((mall) => mall.id === action.mallId);
      if (!mall) throw new Error("Mall tidak ditemukan.");
      session.malls = session.malls.filter((mall) => mall.id !== action.mallId);
      break;
    }
    case "add-floor": {
      const mall = session.malls.find((mall) => mall.id === action.mallId);
      if (!mall) throw new Error("Mall tidak ditemukan.");
      let number = 1;
      while (mall.floors.some((floor) => floor.name === `Floor ${number}`)) number++;
      mall.floors.push({ id: newId(), name: `Floor ${number}`, slots: [] });
      break;
    }
    case "delete-floor": {
      if (!findFloor(session, action.floorId)) throw new Error("Lantai tidak ditemukan.");
      for (const mall of session.malls) mall.floors = mall.floors.filter((floor) => floor.id !== action.floorId);
      break;
    }
    case "add-slot": {
      const floor = findFloor(session, action.floorId);
      if (!floor) throw new Error("Lantai tidak ditemukan.");
      const lastNumber = Math.max(0, ...floor.slots.map((slot) => Number(slot.slot_code.match(/\d+$/)?.[0] ?? 0)));
      floor.slots.push({
        _id: newId(), slot_code: String(lastNumber + 1).padStart(2, "0"), status: "Available", bookedBy: null,
      });
      break;
    }
    case "delete-slot": {
      if (!allSlots(session).some((slot) => slot._id === action.slotId)) throw new Error("Slot tidak ditemukan.");
      for (const mall of session.malls) {
        for (const floor of mall.floors) floor.slots = floor.slots.filter((slot) => slot._id !== action.slotId);
      }
      break;
    }
    case "update-slot":
    case "book":
    case "unbook": {
      const slot = allSlots(session).find((slot) => slot._id === action.slotId);
      if (!slot) throw new Error("Slot tidak ditemukan.");
      if (action.type === "update-slot") {
        if (!SLOT_STATUSES.includes(action.status)) throw new Error("Status tidak valid.");
        slot.status = action.status;
        if (action.status === "Available") slot.bookedBy = null;
      } else if (action.type === "book") {
        if (slot.status !== "Available") throw new Error("Slot sudah tidak tersedia.");
        if (allSlots(session).some((slot) => slot.bookedBy === DEMO_VISITOR_ID)) {
          throw new Error("Kamu hanya bisa memesan satu slot dalam satu waktu.");
        }
        slot.status = "Booked";
        slot.bookedBy = DEMO_VISITOR_ID;
      } else {
        if (slot.bookedBy !== DEMO_VISITOR_ID) throw new Error("Slot ini bukan pesananmu.");
        if (slot.status !== "Booked") throw new Error("Slot occupied tidak dapat dibatalkan. Ubah menjadi Available melalui admin.");
        slot.status = "Available";
        slot.bookedBy = null;
      }
      break;
    }
  }
  return session;
}

// Treat browser persistence as untrusted/corruptible, not as authentication.
export function isDemoSession(value: unknown): value is DemoSession {
  const object = (entry: unknown): entry is Record<string, unknown> => typeof entry === "object" && entry !== null;
  const text = (entry: unknown): entry is string => typeof entry === "string" && entry.trim().length > 0;
  if (!object(value) || value.version !== 1 || !text(value.id) ||
    !["admin", "user"].includes(String(value.role)) ||
    typeof value.startedAt !== "number" || !Number.isFinite(value.startedAt) ||
    typeof value.expiresAt !== "number" || !Number.isFinite(value.expiresAt) ||
    value.expiresAt - value.startedAt !== DEMO_DURATION_MS || !Array.isArray(value.malls)) return false;
  const ids = new Set<string>([value.id]);
  const uniqueId = (id: unknown) => {
    if (!text(id) || ids.has(id)) return false;
    ids.add(id);
    return true;
  };
  return value.malls.every((mall: unknown) => object(mall) && uniqueId(mall.id) &&
    text(mall.name) && text(mall.address) && Array.isArray(mall.floors) &&
    mall.floors.every((floor: unknown) => object(floor) && uniqueId(floor.id) &&
      text(floor.name) && Array.isArray(floor.slots) &&
      floor.slots.every((slot: unknown) => object(slot) && uniqueId(slot._id) &&
        text(slot.slot_code) && SLOT_STATUSES.includes(slot.status as SlotStatus) &&
        (slot.bookedBy === null || slot.bookedBy === DEMO_VISITOR_ID) &&
        (slot.status !== "Available" || slot.bookedBy === null))));
}

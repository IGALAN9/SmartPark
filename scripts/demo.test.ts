import assert from "node:assert/strict";
import { test } from "node:test";
import template from "../src/data/demo.json" with { type: "json" };
import {
  allSlots, applyDemoAction, createDemoSession, DEMO_DURATION_MS, DEMO_STORAGE_KEY,
  DEMO_VISITOR_ID, getDemoUser, isDemoSession, mallSummaries, type DemoAction,
} from "../src/lib/demo";
import { createDemoStore, type DemoStorage } from "../src/lib/demo-store";

class MemoryStorage implements DemoStorage {
  data = new Map<string, string>();
  getItem(key: string) { return this.data.get(key) ?? null; }
  setItem(key: string, value: string) { this.data.set(key, value); }
  removeItem(key: string) { this.data.delete(key); }
}

function fixture(storage: DemoStorage = new MemoryStorage()) {
  let now = 1_000_000;
  let number = 0;
  const newId = () => `id-${++number}`;
  const store = createDemoStore({ storage, clock: () => now, newId });
  store.restore();
  return { store, storage, newId, clock: () => now, advance: (ms: number) => { now += ms; } };
}

test("JSON seeds an independent copy of 2 malls, 3 floors, and 36 slots", () => {
  const { newId } = fixture();
  const before = JSON.stringify(template);
  const first = createDemoSession(1000, newId);
  const second = createDemoSession(1000, newId);
  assert.ok(isDemoSession(first));
  assert.equal(first.malls.length, 2);
  assert.equal(first.malls.flatMap((mall) => mall.floors).length, 3);
  assert.equal(allSlots(first).length, 36);
  assert.equal(first.expiresAt - first.startedAt, DEMO_DURATION_MS);
  first.malls[0].name = "Changed";
  assert.notEqual(second.malls[0].name, first.malls[0].name);
  assert.notEqual(first.id, second.id);
  assert.equal(JSON.stringify(template), before);
});

test("new demos do not require credentials and role changes preserve expiry and data", () => {
  const { store } = fixture();
  store.start();
  const initial = store.getSnapshot().session!;
  assert.equal(getDemoUser(initial).name, template.personas.admin.name);
  store.dispatch({ type: "switch-role", role: "user" });
  const session = store.getSnapshot().session!;
  assert.equal(session.id, initial.id);
  assert.equal(session.expiresAt, initial.expiresAt);
  assert.deepEqual(session.malls, initial.malls);
  assert.equal(getDemoUser(session)._id, DEMO_VISITOR_ID);
});

test("demo can start directly in the selected role without an intermediate admin session", () => {
  for (const role of ["admin", "user"] as const) {
    const { store, storage, advance, clock } = fixture();
    assert.equal(store.getSnapshot().session, null);
    assert.equal(storage.getItem(DEMO_STORAGE_KEY), null);
    advance(60_000);
    store.start(role);
    const session = store.getSnapshot().session!;
    assert.equal(session.role, role);
    assert.equal(session.startedAt, clock());
    assert.equal(session.expiresAt, clock() + DEMO_DURATION_MS);
    assert.equal(JSON.parse(storage.getItem(DEMO_STORAGE_KEY)!).role, role);
  }
});

test("selecting a role on an existing demo preserves its data and original expiry", () => {
  const { store, advance } = fixture();
  store.start("admin");
  store.dispatch({ type: "add-mall", name: "Keep this mall", address: "Address" });
  const original = store.getSnapshot().session!;
  advance(60_000);
  store.start("user");
  const switched = store.getSnapshot().session!;
  assert.equal(switched.role, "user");
  assert.equal(switched.id, original.id);
  assert.equal(switched.startedAt, original.startedAt);
  assert.equal(switched.expiresAt, original.expiresAt);
  assert.deepEqual(switched.malls, original.malls);
  store.start();
  assert.equal(store.getSnapshot().session!.role, "user");
});

test("admin can add mall, floor, and slots; deletion cascades without changing the template", () => {
  const { store } = fixture();
  store.start();
  store.dispatch({ type: "add-mall", name: "  New Mall  ", address: "  Address  " });
  let session = store.getSnapshot().session!;
  const mallId = session.malls.at(-1)!.id;
  assert.equal(session.malls.at(-1)!.name, "New Mall");
  store.dispatch({ type: "add-floor", mallId });
  session = store.getSnapshot().session!;
  const floorId = session.malls.at(-1)!.floors[0].id;
  store.dispatch({ type: "add-slot", floorId });
  store.dispatch({ type: "add-slot", floorId });
  session = store.getSnapshot().session!;
  assert.deepEqual(session.malls.at(-1)!.floors[0].slots.map((slot) => slot.slot_code), ["01", "02"]);
  store.dispatch({ type: "delete-floor", floorId });
  assert.equal(store.getSnapshot().session!.malls.at(-1)!.floors.length, 0);
  store.dispatch({ type: "add-floor", mallId });
  store.dispatch({ type: "delete-mall", mallId });
  assert.equal(store.getSnapshot().session!.malls.length, template.malls.length);
  assert.equal(allSlots(store.getSnapshot().session!).length, 36);
});

test("mall validation and wrong-role actions fail without corrupting state", () => {
  const { store } = fixture();
  store.start();
  assert.throws(() => store.dispatch({ type: "add-mall", name: " ", address: "address" }), /wajib/);
  assert.throws(() => store.dispatch({
    type: "add-mall", name: template.malls[0].name.toUpperCase(), address: "address",
  }), /sudah digunakan/);
  store.dispatch({ type: "switch-role", role: "user" });
  assert.throws(() => store.dispatch({ type: "add-mall", name: "No", address: "No" }), /admin/);
  assert.equal(store.getSnapshot().session!.malls.length, 2);
});

test("slot codes remain unique when earlier slots are deleted", () => {
  const { store } = fixture();
  store.start();
  const floor = store.getSnapshot().session!.malls[0].floors[0];
  store.dispatch({ type: "delete-slot", slotId: floor.slots[1]._id });
  store.dispatch({ type: "add-slot", floorId: floor.id });
  const updated = store.getSnapshot().session!.malls[0].floors[0];
  const codes = updated.slots.map((slot) => slot.slot_code);
  assert.equal(codes.length, new Set(codes).size);
  assert.equal(codes.at(-1), "13");
});

test("booking is limited to one slot across all floors and can be cancelled", () => {
  const { store } = fixture();
  store.start();
  store.dispatch({ type: "switch-role", role: "user" });
  const slots = allSlots(store.getSnapshot().session!).filter((slot) => slot.status === "Available");
  const first = slots[0]._id;
  const otherFloorSlot = slots.at(-1)!._id;
  store.dispatch({ type: "book", slotId: first });
  assert.throws(() => store.dispatch({ type: "book", slotId: otherFloorSlot }), /satu slot/);
  assert.equal(allSlots(store.getSnapshot().session!).filter((slot) => slot.bookedBy === DEMO_VISITOR_ID).length, 1);
  store.dispatch({ type: "unbook", slotId: first });
  store.dispatch({ type: "book", slotId: otherFloorSlot });
  assert.equal(allSlots(store.getSnapshot().session!).find((slot) => slot._id === otherFloorSlot)?.status, "Booked");
});

test("sample booked/occupied slots cannot be booked or cancelled as the visitor", () => {
  const { store } = fixture();
  store.start();
  const occupied = allSlots(store.getSnapshot().session!).find((slot) => slot.status === "Occupied")!;
  const booked = allSlots(store.getSnapshot().session!).find((slot) => slot.status === "Booked")!;
  store.dispatch({ type: "switch-role", role: "user" });
  assert.throws(() => store.dispatch({ type: "book", slotId: occupied._id }), /tidak tersedia/);
  assert.throws(() => store.dispatch({ type: "unbook", slotId: booked._id }), /bukan pesananmu/);
});

test("admin status updates preserve occupied bookings and release them on Available", () => {
  const { store } = fixture();
  store.start();
  const slotId = allSlots(store.getSnapshot().session!).find((slot) => slot.status === "Available")!._id;
  store.dispatch({ type: "switch-role", role: "user" });
  store.dispatch({ type: "book", slotId });
  store.dispatch({ type: "switch-role", role: "admin" });
  store.dispatch({ type: "update-slot", slotId, status: "Occupied" });
  store.dispatch({ type: "switch-role", role: "user" });
  assert.throws(() => store.dispatch({ type: "unbook", slotId }), /occupied/);
  store.dispatch({ type: "switch-role", role: "admin" });
  store.dispatch({ type: "update-slot", slotId, status: "Available" });
  assert.equal(allSlots(store.getSnapshot().session!).find((slot) => slot._id === slotId)!.bookedBy, null);
});

test("dashboard summaries track additions, bookings, and status changes", () => {
  const { store } = fixture();
  store.start();
  const original = store.getSnapshot().session!;
  const floorId = original.malls[0].floors[0].id;
  const before = mallSummaries(original)[0].floors[0];
  store.dispatch({ type: "add-slot", floorId });
  const after = mallSummaries(store.getSnapshot().session!)[0].floors[0];
  assert.equal(after.total, before.total + 1);
  assert.equal(after.available, before.available + 1);
});

test("refresh restores changes and repeated start never extends an active session", () => {
  const { store, storage, advance, clock, newId } = fixture();
  store.start();
  const original = store.getSnapshot().session!;
  store.dispatch({ type: "add-mall", name: "Persisted", address: "Address" });
  advance(5 * 60 * 1000);
  store.start();
  assert.equal(store.getSnapshot().session!.expiresAt, original.expiresAt);
  const refreshed = createDemoStore({ storage, clock, newId });
  refreshed.restore();
  assert.equal(refreshed.getSnapshot().session!.id, original.id);
  assert.equal(refreshed.getSnapshot().session!.malls.at(-1)!.name, "Persisted");
});

test("same-origin tabs read the latest changes before writing and share role/end state", () => {
  const { store: first, storage, clock, newId } = fixture();
  first.start();
  const second = createDemoStore({ storage, clock, newId });
  second.restore();
  first.dispatch({ type: "add-mall", name: "Tab 1", address: "Address" });
  second.dispatch({ type: "add-mall", name: "Tab 2", address: "Address" });
  first.restore();
  assert.equal(first.getSnapshot().session!.malls.length, 4);
  second.dispatch({ type: "switch-role", role: "user" });
  first.restore();
  assert.equal(first.getSnapshot().session!.role, "user");
  second.end();
  first.restore();
  assert.equal(first.getSnapshot().session, null);
});

test("different browsers have independent data", () => {
  const { store: first } = fixture();
  const { store: second } = fixture();
  first.start();
  second.start();
  first.dispatch({ type: "delete-mall", mallId: first.getSnapshot().session!.malls[0].id });
  assert.equal(first.getSnapshot().session!.malls.length, 1);
  assert.equal(second.getSnapshot().session!.malls.length, 2);
});

test("expiry at exactly 20 minutes blocks mutations and removes only the demo key", () => {
  const storage = new MemoryStorage();
  storage.setItem("unrelated", "keep");
  const { store, advance } = fixture(storage);
  store.start();
  advance(DEMO_DURATION_MS);
  assert.throws(() => store.dispatch({ type: "add-mall", name: "Late", address: "Address" }), /berakhir/);
  assert.equal(store.getSnapshot().session, null);
  assert.equal(storage.getItem(DEMO_STORAGE_KEY), null);
  assert.equal(storage.getItem("unrelated"), "keep");
  assert.match(store.getSnapshot().notice!, /habis/);
});

test("reopening an expired demo clears it and a new start restores the original JSON", () => {
  const { store, storage, advance, clock, newId } = fixture();
  store.start();
  const oldId = store.getSnapshot().session!.id;
  store.dispatch({ type: "delete-mall", mallId: store.getSnapshot().session!.malls[0].id });
  advance(DEMO_DURATION_MS + 1);
  const reopened = createDemoStore({ storage, clock, newId });
  reopened.restore();
  assert.equal(reopened.getSnapshot().session, null);
  reopened.start();
  assert.notEqual(reopened.getSnapshot().session!.id, oldId);
  assert.equal(reopened.getSnapshot().session!.malls.length, template.malls.length);
});

test("corrupt JSON and unsupported schemas reset without clearing unrelated storage", () => {
  for (const raw of ["not json", "null", '{"version":2}', '{"version":1,"malls":[]}']) {
    const storage = new MemoryStorage();
    storage.setItem(DEMO_STORAGE_KEY, raw);
    storage.setItem("unrelated", "keep");
    const { store } = fixture(storage);
    assert.equal(store.getSnapshot().session, null);
    assert.equal(storage.getItem(DEMO_STORAGE_KEY), null);
    assert.equal(storage.getItem("unrelated"), "keep");
    store.start();
    assert.ok(store.getSnapshot().session);
  }
});

test("invalid slot statuses and duplicate record IDs are rejected on restore", () => {
  const { newId } = fixture();
  const invalidStatus = createDemoSession(0, newId);
  invalidStatus.malls[0].floors[0].slots[0].status = "Unknown" as never;
  assert.equal(isDemoSession(invalidStatus), false);
  const duplicate = createDemoSession(0, newId);
  duplicate.malls[1].id = duplicate.malls[0].id;
  assert.equal(isDemoSession(duplicate), false);
});

test("unavailable browser storage falls back to memory with a visible warning", () => {
  const denied = () => { throw new Error("Storage blocked"); };
  const { store } = fixture({ getItem: denied, setItem: denied, removeItem: denied });
  assert.match(store.getSnapshot().storageWarning!, /tidak tersedia/);
  store.start();
  store.dispatch({ type: "add-mall", name: "Memory only", address: "Address" });
  store.restore();
  assert.equal(store.getSnapshot().session!.malls.length, 3);
  store.end();
  assert.equal(store.getSnapshot().session, null);
});

test("storage quota failures retain subsequent edits in memory instead of reverting", () => {
  const storage = new MemoryStorage();
  const { store } = fixture(storage);
  store.start();
  storage.setItem = () => { throw new Error("Quota exceeded"); };
  store.dispatch({ type: "add-mall", name: "First", address: "Address" });
  store.dispatch({ type: "add-mall", name: "Second", address: "Address" });
  assert.equal(store.getSnapshot().session!.malls.length, 4);
  assert.ok(store.getSnapshot().storageWarning);
  store.end();
  assert.equal(storage.getItem(DEMO_STORAGE_KEY), null);
});

test("pure mutations do not mutate their input and reject expired or missing records", () => {
  const { clock, newId } = fixture();
  const original = createDemoSession(clock(), newId);
  const snapshot = JSON.stringify(original);
  applyDemoAction(original, { type: "add-mall", name: "Copy", address: "Address" }, clock(), newId);
  assert.equal(JSON.stringify(original), snapshot);
  const missingActions: DemoAction[] = [
    { type: "delete-mall", mallId: "missing" }, { type: "delete-floor", floorId: "missing" },
    { type: "delete-slot", slotId: "missing" }, { type: "add-floor", mallId: "missing" },
  ];
  for (const action of missingActions) {
    assert.throws(() => applyDemoAction(original, action, clock(), newId), /tidak ditemukan/);
  }
  assert.throws(() => applyDemoAction(original, {
    type: "switch-role", role: "user",
  }, original.expiresAt, newId), /berakhir/);
});

test("subscribers are notified on changes and can unsubscribe", () => {
  const { store } = fixture();
  let count = 0;
  const unsubscribe = store.subscribe(() => { count++; });
  store.start();
  assert.ok(count > 0);
  unsubscribe();
  const previous = count;
  store.end();
  assert.equal(count, previous);
});

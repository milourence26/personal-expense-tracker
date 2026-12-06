// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";

const firestoreMocks = vi.hoisted(() => ({
  collection: vi.fn((_db, ...segments) => ({ path: segments.join("/") })),
  doc: vi.fn((_db, ...segments) => ({ path: segments.join("/") })),
  query: vi.fn((colRef, ...constraints) => ({ colRef, constraints })),
  orderBy: vi.fn((field, dir) => ({ field, dir })),
  onSnapshot: vi.fn(),
  addDoc: vi.fn(),
  updateDoc: vi.fn(),
  deleteDoc: vi.fn(),
  serverTimestamp: vi.fn(() => "__SERVER_TS__"),
}));

const authMocks = vi.hoisted(() => ({
  signInAnonymously: vi.fn(),
}));

vi.mock("firebase/firestore", () => firestoreMocks);
vi.mock("firebase/auth", () => authMocks);

import { isFirebaseConfigured } from "../services/firebase";
import { createSeedTransactions } from "../services/seedData";
import { createLocalTransactionRepo } from "../services/localTransactionRepo";
import { createFirestoreTransactionRepo } from "../services/firestoreTransactionRepo";

function createMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

describe("isFirebaseConfigured", () => {
  it("returns false when env vars are missing or blank and true when all required keys exist", () => {
    expect(isFirebaseConfigured({})).toBe(false);
    expect(
      isFirebaseConfigured({
        VITE_FIREBASE_API_KEY: "key",
        VITE_FIREBASE_PROJECT_ID: "",
      }),
    ).toBe(false);
    expect(
      isFirebaseConfigured({
        VITE_FIREBASE_API_KEY: "k",
        VITE_FIREBASE_AUTH_DOMAIN: "a.firebaseapp.com",
        VITE_FIREBASE_PROJECT_ID: "p",
        VITE_FIREBASE_APP_ID: "1:2:web:3",
      }),
    ).toBe(true);
  });
});

describe("createLocalTransactionRepo", () => {
  it("recovers cleanly with 12 seed records when localStorage contains corrupted JSON", () => {
    const storage = createMemoryStorage({
      "pet:tx": "{corrupted json",
    });
    const repo = createLocalTransactionRepo(storage, "pet:tx", "2026-12");

    let latest = [];
    const unsubscribe = repo.subscribe((items) => {
      latest = items;
    });

    expect(repo.mode).toBe("demo");
    expect(latest).toHaveLength(12);
    expect(createSeedTransactions("2026-12")).toHaveLength(12);
    unsubscribe();
  });

  it("resets to seed records when stored JSON contains malformed transaction fields", () => {
    const storage = createMemoryStorage({
      "pet:tx": JSON.stringify([
        { id: "bad-1", type: "expense", amountCents: -500 },
      ]),
    });
    const repo = createLocalTransactionRepo(storage, "pet:tx", "2026-12");

    let latest = [];
    const unsubscribe = repo.subscribe((items) => {
      latest = items;
    });

    expect(latest).toHaveLength(12);
    expect(latest.every((item) => item.amountCents > 0 && typeof item.date === "string")).toBe(true);
    unsubscribe();
  });

  it("supports add, update, remove, and resetDemoData with subscriber notifications", async () => {
    const storage = createMemoryStorage();
    const repo = createLocalTransactionRepo(storage, "pet:tx", "2026-12");

    let snapshot = [];
    const unsubscribe = repo.subscribe((items) => {
      snapshot = items;
    });

    const initialCount = snapshot.length;
    const created = await repo.add({
      type: "expense",
      amountCents: 25000,
      categoryId: "food",
      date: "2026-12-06",
      description: "Coffee & pastries",
      note: "",
    });

    expect(created.id).toBeTruthy();
    expect(snapshot).toHaveLength(initialCount + 1);

    const updated = await repo.update(created.id, {
      type: "expense",
      amountCents: 30000,
      categoryId: "food",
      date: "2026-12-06",
      description: "Coffee & lunch",
      note: "Updated",
    });
    expect(updated.amountCents).toBe(30000);
    expect(snapshot.find((t) => t.id === created.id)?.description).toBe("Coffee & lunch");

    await repo.remove(created.id);
    expect(snapshot).toHaveLength(initialCount);

    await repo.resetDemoData();
    expect(snapshot).toHaveLength(12);
    unsubscribe();
  });
});

describe("createFirestoreTransactionRepo", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("signs in anonymously when needed, subscribes to users/{uid}/transactions, and executes CRUD", async () => {
    const fakeAuth = { currentUser: null };
    authMocks.signInAnonymously.mockImplementation(async () => {
      fakeAuth.currentUser = { uid: "user-123" };
      return { user: fakeAuth.currentUser };
    });

    const fakeUnsub = vi.fn();
    firestoreMocks.onSnapshot.mockImplementation((_q, onNext) => {
      onNext({
        docs: [
          {
            id: "doc-1",
            data: () => ({
              type: "income",
              amountCents: 100000,
              categoryId: "salary",
              date: "2026-12-01",
              description: "Paycheck",
              note: "",
              createdAt: { toMillis: () => 1700000000000 },
              updatedAt: { toMillis: () => 1700000000000 },
            }),
          },
        ],
      });
      return fakeUnsub;
    });

    firestoreMocks.addDoc.mockResolvedValue({ id: "doc-2" });
    firestoreMocks.updateDoc.mockResolvedValue(undefined);
    firestoreMocks.deleteDoc.mockResolvedValue(undefined);

    const repo = createFirestoreTransactionRepo({ db: { __db: true }, auth: fakeAuth });
    expect(repo.mode).toBe("firebase");

    const received = await new Promise((resolve, reject) => {
      repo.subscribe(resolve, reject);
    });

    expect(authMocks.signInAnonymously).toHaveBeenCalledTimes(1);
    expect(firestoreMocks.collection).toHaveBeenCalledWith(
      { __db: true },
      "users",
      "user-123",
      "transactions",
    );
    expect(received).toHaveLength(1);
    expect(received[0]).toMatchObject({
      id: "doc-1",
      createdAt: 1700000000000,
    });

    const added = await repo.add({
      type: "expense",
      amountCents: 1200,
      categoryId: "food",
      date: "2026-12-06",
      description: "Snack",
      note: "",
    });
    expect(added.id).toBe("doc-2");
    expect(firestoreMocks.addDoc).toHaveBeenCalledTimes(1);

    await repo.update("doc-2", {
      type: "expense",
      amountCents: 1500,
      categoryId: "food",
      date: "2026-12-06",
      description: "Snack updated",
      note: "",
    });
    expect(firestoreMocks.updateDoc).toHaveBeenCalledTimes(1);

    await repo.remove("doc-2");
    expect(firestoreMocks.deleteDoc).toHaveBeenCalledTimes(1);
  });
});

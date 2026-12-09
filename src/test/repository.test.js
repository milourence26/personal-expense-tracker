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
  getDoc: vi.fn(),
  getDocs: vi.fn(),
  setDoc: vi.fn(),
  serverTimestamp: vi.fn(() => "__SERVER_TS__"),
}));

const authMocks = vi.hoisted(() => ({
  signInAnonymously: vi.fn(),
  onAuthStateChanged: vi.fn((_auth, _cb) => () => {}),
}));

vi.mock("firebase/firestore", () => firestoreMocks);
vi.mock("firebase/auth", () => authMocks);

import { isFirebaseConfigured } from "../services/firebase";
import { createSeedTransactions } from "../services/seedData";
import { createLocalTransactionRepo } from "../services/localTransactionRepo";
import { createFirestoreTransactionRepo } from "../services/firestoreTransactionRepo";
import { mergeSnapshotIntoUser } from "../services/migrateUserData";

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
  it("starts clean with an empty list on first visit or corrupted JSON", () => {
    const storage = createMemoryStorage({
      "pet:tx": "{corrupted json",
    });
    const repo = createLocalTransactionRepo(storage, "pet:tx", "2026-12");

    let latest = null;
    const unsubscribe = repo.subscribe((items) => {
      latest = items;
    });

    expect(repo.mode).toBe("local");
    expect(latest).toEqual([]);
    expect(createSeedTransactions("2026-12")).toHaveLength(12);
    unsubscribe();
  });

  it("resets to an empty list when stored JSON contains malformed transaction fields", () => {
    const storage = createMemoryStorage({
      "pet:tx": JSON.stringify([
        { id: "bad-1", type: "expense", amountCents: -500 },
      ]),
    });
    const repo = createLocalTransactionRepo(storage, "pet:tx", "2026-12");

    let latest = null;
    const unsubscribe = repo.subscribe((items) => {
      latest = items;
    });

    expect(latest).toEqual([]);
    unsubscribe();
  });

  it("supports add, update, remove, clearAll, and optional loadSampleData with subscriber notifications", async () => {
    const storage = createMemoryStorage();
    const repo = createLocalTransactionRepo(storage, "pet:tx", "2026-12");

    let snapshot = [];
    const unsubscribe = repo.subscribe((items) => {
      snapshot = items;
    });

    expect(snapshot).toHaveLength(0);

    const created = await repo.add({
      type: "expense",
      amountCents: 25000,
      categoryId: "food",
      date: "2026-12-06",
      description: "Coffee & pastries",
      wallet: "GCash",
      note: "",
    });

    expect(created.id).toBeTruthy();
    expect(snapshot).toHaveLength(1);

    const updated = await repo.update(created.id, {
      type: "expense",
      amountCents: 30000,
      categoryId: "food",
      date: "2026-12-06",
      description: "Coffee & lunch",
      wallet: "GCash",
      note: "Updated",
    });
    expect(updated.amountCents).toBe(30000);
    expect(snapshot.find((t) => t.id === created.id)?.description).toBe("Coffee & lunch");

    await repo.remove(created.id);
    expect(snapshot).toHaveLength(0);

    await repo.loadSampleData("2026-12");
    expect(snapshot).toHaveLength(12);

    await repo.clearAll();
    expect(snapshot).toHaveLength(0);
    unsubscribe();
  });
});

describe("createFirestoreTransactionRepo", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("signs in anonymously when needed, subscribes to users/{uid}/transactions with wallet, and executes CRUD", async () => {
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
              wallet: "Bank",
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
    firestoreMocks.getDocs.mockResolvedValue({ docs: [{ id: "doc-1" }] });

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
      wallet: "Bank",
      createdAt: 1700000000000,
    });

    const added = await repo.add({
      type: "expense",
      amountCents: 1200,
      categoryId: "food",
      date: "2026-12-06",
      description: "Snack",
      wallet: "Cash",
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
      wallet: "Cash",
      note: "",
    });
    expect(firestoreMocks.updateDoc).toHaveBeenCalledTimes(1);

    await repo.remove("doc-2");
    expect(firestoreMocks.deleteDoc).toHaveBeenCalledTimes(1);

    await repo.clearAll();
    expect(firestoreMocks.getDocs).toHaveBeenCalledTimes(1);
  });

  it("re-subscribes to the new user's collection when auth state changes", async () => {
    const fakeAuth = { currentUser: { uid: "anon-1" } };
    let authListener = null;
    authMocks.onAuthStateChanged.mockImplementation((_auth, cb) => {
      authListener = cb;
      return () => {};
    });

    const firstUnsub = vi.fn();
    const secondUnsub = vi.fn();
    firestoreMocks.onSnapshot
      .mockImplementationOnce((_q, onNext) => {
        onNext({ docs: [] });
        return firstUnsub;
      })
      .mockImplementationOnce((_q, onNext) => {
        onNext({ docs: [] });
        return secondUnsub;
      });

    const repo = createFirestoreTransactionRepo({ db: { __db: true }, auth: fakeAuth });
    const unsub = repo.subscribe(() => {});

    await new Promise((r) => setTimeout(r, 0));
    expect(firestoreMocks.collection).toHaveBeenCalledWith(
      { __db: true },
      "users",
      "anon-1",
      "transactions",
    );

    fakeAuth.currentUser = { uid: "real-user-42" };
    authListener(fakeAuth.currentUser);

    expect(firstUnsub).toHaveBeenCalledTimes(1);
    expect(firestoreMocks.collection).toHaveBeenCalledWith(
      { __db: true },
      "users",
      "real-user-42",
      "transactions",
    );
    unsub();
    expect(secondUnsub).toHaveBeenCalledTimes(1);
  });

  it("migrates unique anonymous transactions, budgets, and recurring rules into an existing account", async () => {
    firestoreMocks.getDocs.mockResolvedValue({
      docs: [
        {
          id: "existing-1",
          data: () => ({
            type: "expense",
            amountCents: 10000,
            categoryId: "food",
            date: "2026-12-09",
            description: "Already synced lunch",
          }),
        },
      ],
    });
    firestoreMocks.getDoc
      .mockResolvedValueOnce({
        exists: () => true,
        data: () => ({ limits: { food: 500000 } }),
      })
      .mockResolvedValueOnce({
        exists: () => true,
        data: () => ({ rules: [] }),
      });
    firestoreMocks.addDoc.mockResolvedValue({ id: "migrated-1" });
    firestoreMocks.setDoc.mockResolvedValue(undefined);

    const result = await mergeSnapshotIntoUser({ __db: true }, "real-user-1", {
      transactions: [
        {
          type: "expense",
          amountCents: 10000,
          categoryId: "food",
          date: "2026-12-09",
          description: "Already synced lunch",
        },
        {
          type: "income",
          amountCents: 500000,
          categoryId: "freelance",
          date: "2026-12-09",
          description: "Guest freelance payout",
          wallet: "Bank",
          note: "",
        },
      ],
      budgets: { food: 900000, transport: 200000 },
      recurringRules: [
        {
          id: "rec-1",
          type: "expense",
          amountCents: 150000,
          categoryId: "utilities",
          dayOfMonth: 5,
          description: "Fiber internet",
          active: true,
        },
      ],
    });

    expect(result).toEqual({
      migratedTransactions: 1,
      migratedBudgets: 1,
      migratedRules: 1,
    });
    expect(firestoreMocks.addDoc).toHaveBeenCalledTimes(1);
    expect(firestoreMocks.setDoc).toHaveBeenCalledTimes(2);
  });
});

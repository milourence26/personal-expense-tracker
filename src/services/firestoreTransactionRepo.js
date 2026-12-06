import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";
import { onAuthStateChanged, signInAnonymously } from "firebase/auth";

function toMillis(value) {
  if (typeof value === "number") return value;
  if (value && typeof value.toMillis === "function") return value.toMillis();
  return 0;
}

export function createFirestoreTransactionRepo({ db, auth }) {
  let signInPromise = null;

  async function ensureUserId() {
    if (typeof auth.authStateReady === "function") {
      await auth.authStateReady();
    }
    if (auth.currentUser?.uid) {
      return auth.currentUser.uid;
    }
    if (!signInPromise) {
      signInPromise = signInAnonymously(auth).finally(() => {
        signInPromise = null;
      });
    }
    const credential = await signInPromise;
    return credential.user.uid;
  }

  return {
    mode: "firebase",
    subscribe(onData, onError) {
      let active = true;
      let unsubSnapshot = null;
      let unsubAuth = null;
      let subscribedUid = null;

      function attachForUid(uid) {
        if (!active || !uid || subscribedUid === uid) return;
        subscribedUid = uid;
        if (unsubSnapshot) {
          unsubSnapshot();
          unsubSnapshot = null;
        }
        const colRef = collection(db, "users", uid, "transactions");
        const q = query(colRef, orderBy("date", "desc"));
        unsubSnapshot = onSnapshot(
          q,
          (snapshot) => {
            const records = snapshot.docs.map((docSnap) => {
              const data = docSnap.data();
              return {
                id: docSnap.id,
                type: data.type,
                amountCents: data.amountCents,
                categoryId: data.categoryId,
                date: data.date,
                description: data.description,
                note: data.note ?? "",
                wallet: data.wallet ?? "Cash",
                ...(data.recurringKey ? { recurringKey: data.recurringKey } : {}),
                createdAt: toMillis(data.createdAt),
                updatedAt: toMillis(data.updatedAt),
              };
            });
            onData(records);
          },
          (err) => {
            if (onError) onError(err);
          },
        );
      }

      if (typeof onAuthStateChanged === "function") {
        unsubAuth = onAuthStateChanged(auth, (nextUser) => {
          if (!active) return;
          if (nextUser?.uid) {
            attachForUid(nextUser.uid);
          } else {
            ensureUserId()
              .then((uid) => attachForUid(uid))
              .catch((err) => {
                if (active && onError) onError(err);
              });
          }
        });
      }

      ensureUserId()
        .then((uid) => attachForUid(uid))
        .catch((err) => {
          if (active && onError) onError(err);
        });

      return () => {
        active = false;
        if (unsubSnapshot) unsubSnapshot();
        if (unsubAuth) unsubAuth();
      };
    },
    async add(payload) {
      const uid = await ensureUserId();
      const colRef = collection(db, "users", uid, "transactions");
      const docRef = await addDoc(colRef, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      const now = Date.now();
      return {
        ...payload,
        id: docRef.id,
        createdAt: now,
        updatedAt: now,
      };
    },
    async update(id, payload) {
      const uid = await ensureUserId();
      const docRef = doc(db, "users", uid, "transactions", id);
      await updateDoc(docRef, {
        ...payload,
        updatedAt: serverTimestamp(),
      });
      return {
        ...payload,
        id,
        updatedAt: Date.now(),
      };
    },
    async remove(id) {
      const uid = await ensureUserId();
      const docRef = doc(db, "users", uid, "transactions", id);
      await deleteDoc(docRef);
    },
    async clearAll() {
      const uid = await ensureUserId();
      const colRef = collection(db, "users", uid, "transactions");
      const snapshot = await getDocs(colRef);
      await Promise.all(
        snapshot.docs.map((docSnap) =>
          deleteDoc(doc(db, "users", uid, "transactions", docSnap.id)),
        ),
      );
    },
  };
}

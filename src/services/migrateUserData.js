import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";

function txSignature(tx) {
  if (tx.recurringKey) return `rk:${tx.recurringKey}`;
  return `${tx.date}|${tx.type}|${tx.categoryId}|${tx.amountCents}|${tx.description}`;
}

function ruleSignature(rule) {
  return `${rule.type}|${rule.categoryId}|${rule.amountCents}|${rule.dayOfMonth}|${rule.description}`;
}

export async function snapshotUserCloudData(db, uid) {
  if (!db || !uid) {
    return { transactions: [], budgets: {}, recurringRules: [] };
  }

  try {
    const [txSnap, budgetSnap, recurringSnap] = await Promise.all([
      getDocs(collection(db, "users", uid, "transactions")),
      getDoc(doc(db, "users", uid, "settings", "budgets")),
      getDoc(doc(db, "users", uid, "settings", "recurring")),
    ]);

    const transactions = txSnap.docs.map((d) => {
      const data = d.data();
      return {
        type: data.type,
        amountCents: data.amountCents,
        categoryId: data.categoryId,
        date: data.date,
        description: data.description,
        note: data.note ?? "",
        wallet: data.wallet ?? "Cash",
        ...(data.recurringKey ? { recurringKey: data.recurringKey } : {}),
      };
    });

    const budgets =
      budgetSnap.exists() &&
      budgetSnap.data()?.limits &&
      typeof budgetSnap.data().limits === "object" &&
      !Array.isArray(budgetSnap.data().limits)
        ? budgetSnap.data().limits
        : {};

    const recurringRules =
      recurringSnap.exists() && Array.isArray(recurringSnap.data()?.rules)
        ? recurringSnap.data().rules
        : [];

    return { transactions, budgets, recurringRules };
  } catch {
    return { transactions: [], budgets: {}, recurringRules: [] };
  }
}

export async function mergeSnapshotIntoUser(db, targetUid, snapshot) {
  const emptyResult = {
    migratedTransactions: 0,
    migratedBudgets: 0,
    migratedRules: 0,
  };
  if (!db || !targetUid || !snapshot) return emptyResult;

  const hasTx = snapshot.transactions?.length > 0;
  const hasBudgets =
    snapshot.budgets && Object.keys(snapshot.budgets).length > 0;
  const hasRules = snapshot.recurringRules?.length > 0;
  if (!hasTx && !hasBudgets && !hasRules) return emptyResult;

  let migratedTransactions = 0;
  let migratedBudgets = 0;
  let migratedRules = 0;

  if (hasTx) {
    const targetCol = collection(db, "users", targetUid, "transactions");
    const existingSnap = await getDocs(targetCol);
    const existingSigs = new Set(
      existingSnap.docs.map((d) => txSignature(d.data())),
    );

    for (const tx of snapshot.transactions) {
      const sig = txSignature(tx);
      if (existingSigs.has(sig)) continue;
      await addDoc(targetCol, {
        ...tx,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      existingSigs.add(sig);
      migratedTransactions += 1;
    }
  }

  if (hasBudgets) {
    const budgetRef = doc(db, "users", targetUid, "settings", "budgets");
    const existingBudgetSnap = await getDoc(budgetRef);
    const existingLimits =
      existingBudgetSnap.exists() &&
      existingBudgetSnap.data()?.limits &&
      typeof existingBudgetSnap.data().limits === "object"
        ? existingBudgetSnap.data().limits
        : {};

    const mergedLimits = { ...existingLimits };
    for (const [categoryId, limitCents] of Object.entries(snapshot.budgets)) {
      if (!(categoryId in mergedLimits) && Number(limitCents) > 0) {
        mergedLimits[categoryId] = limitCents;
        migratedBudgets += 1;
      }
    }

    if (migratedBudgets > 0) {
      await setDoc(
        budgetRef,
        { limits: mergedLimits, updatedAt: serverTimestamp() },
        { merge: true },
      );
    }
  }

  if (hasRules) {
    const recurringRef = doc(db, "users", targetUid, "settings", "recurring");
    const existingRecSnap = await getDoc(recurringRef);
    const existingRules =
      existingRecSnap.exists() && Array.isArray(existingRecSnap.data()?.rules)
        ? existingRecSnap.data().rules
        : [];

    const existingSigs = new Set(existingRules.map(ruleSignature));
    const mergedRules = [...existingRules];
    for (const rule of snapshot.recurringRules) {
      const sig = ruleSignature(rule);
      if (existingSigs.has(sig)) continue;
      mergedRules.push(rule);
      existingSigs.add(sig);
      migratedRules += 1;
    }

    if (migratedRules > 0) {
      await setDoc(
        recurringRef,
        { rules: mergedRules, updatedAt: serverTimestamp() },
        { merge: true },
      );
    }
  }

  return { migratedTransactions, migratedBudgets, migratedRules };
}

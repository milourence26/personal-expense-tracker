import { getFirebaseServices } from "./firebase.js";
import { createFirestoreTransactionRepo } from "./firestoreTransactionRepo.js";
import { createLocalTransactionRepo } from "./localTransactionRepo.js";

let defaultRepo = null;

export function getTransactionRepository() {
  if (defaultRepo) {
    return defaultRepo;
  }

  const firebaseServices = getFirebaseServices();
  if (firebaseServices) {
    defaultRepo = createFirestoreTransactionRepo(firebaseServices);
  } else {
    defaultRepo = createLocalTransactionRepo();
  }
  return defaultRepo;
}

export const transactionRepository = getTransactionRepository();

import { collection, deleteDoc, doc, onSnapshot, runTransaction, serverTimestamp, updateDoc } from 'firebase/firestore';

export function createPlansRepository(db) {
  const plans = (uid) => collection(db, 'users', uid, 'mealPlans');
  const entry = (uid, id) => doc(plans(uid), id);

  return {
    watch(uid, onPlans, onError) {
      return onSnapshot(plans(uid), (snapshot) => {
        const results = snapshot.docs.map((item) => ({ ...item.data(), id: item.id }));
        onPlans(results.sort((a, b) => b.date.localeCompare(a.date) || (a.meal === b.meal ? 0 : a.meal === '점심' ? -1 : 1)));
      }, onError);
    },
    async create(uid, { id, date, meal, restaurantId, note }) {
      const target = entry(uid, id);
      await runTransaction(db, async (transaction) => {
        if ((await transaction.get(target)).exists()) {
          const error = new Error('같은 날짜와 식사 시간에 이미 계획이 있어요. 내 식사 계획에서 수정할 수 있습니다.');
          error.code = 'meal/duplicate';
          throw error;
        }
        transaction.set(target, { date, meal, restaurantId, note, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
      });
    },
    update(uid, { id, restaurantId, note }) {
      return updateDoc(entry(uid, id), { restaurantId, note, updatedAt: serverTimestamp() });
    },
    remove(uid, id) {
      return deleteDoc(entry(uid, id));
    },
  };
}

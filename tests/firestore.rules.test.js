import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, deleteDoc, doc, getDoc, getDocs, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { createPlansRepository } from '../src/plansRepository.js';
import { createMealPlan } from '../src/mealPlan.js';
import { restaurants } from '../src/dining.js';

test('소유자 CRUD, 중복 방지, 타인·비로그인 거절', async (context) => {
  const env = await initializeTestEnvironment({
    projectId: 'demo-jbnu-campus',
    firestore: { rules: await readFile(new URL('../firestore.rules', import.meta.url), 'utf8') },
  });
  context.after(() => env.cleanup());

  const salt = Date.now().toString(36);
  const ownerId = `owner-${salt}`;
  const owner = env.authenticatedContext(ownerId).firestore();
  const stranger = env.authenticatedContext(`other-${salt}`).firestore();
  const anonymous = env.unauthenticatedContext().firestore();
  const firstMenu = restaurants.find((place) => place.name === '덕천식당' && place.menu === '콩나물국밥');
  const secondMenu = restaurants.find((place) => place.name === '덕천식당' && place.menu === '순대국밥');
  const plan = createMealPlan({ date: '2026-12-15', meal: '점심', restaurantId: firstMenu.id });
  const path = `users/${ownerId}/mealPlans/${plan.id}`;
  const ownerDoc = doc(owner, path);
  const repo = createPlansRepository(owner);

  await assertSucceeds(repo.create(ownerId, plan));
  await assert.rejects(repo.create(ownerId, plan), { code: 'meal/duplicate' });
  assert.equal((await assertSucceeds(getDoc(ownerDoc))).data().restaurantId, firstMenu.id);
  await assertSucceeds(getDocs(collection(owner, `users/${ownerId}/mealPlans`)));
  await assertSucceeds(repo.update(ownerId, { ...plan, restaurantId: secondMenu.id, note: '메모 변경' }));
  assert.equal((await getDoc(ownerDoc)).data().note, '메모 변경');

  const result = await new Promise((resolve, reject) => {
    const unsubscribe = repo.watch(ownerId, (plans) => { unsubscribe(); resolve(plans); }, reject);
  });
  assert.equal(result[0].restaurantId, secondMenu.id);

  const forged = { date: plan.date, meal: '저녁', note: '', restaurantId: secondMenu.id, createdAt: serverTimestamp(), updatedAt: serverTimestamp() };
  await assertFails(setDoc(doc(owner, `users/${ownerId}/mealPlans/wrong_slot`), forged));
  await assertFails(updateDoc(ownerDoc, { date: '2026-12-17', updatedAt: serverTimestamp() }));
  await assertFails(updateDoc(ownerDoc, { note: 'x'.repeat(161), updatedAt: serverTimestamp() }));
  await assertFails(getDoc(doc(anonymous, path)));
  await assertFails(getDocs(collection(stranger, `users/${ownerId}/mealPlans`)));
  await assertFails(getDoc(doc(stranger, path)));
  await assertFails(setDoc(doc(stranger, `users/${ownerId}/mealPlans/${plan.date}_dinner`), forged));
  await assertFails(updateDoc(doc(stranger, path), { note: '타인', updatedAt: serverTimestamp() }));
  await assertFails(deleteDoc(doc(stranger, path)));

  await assertSucceeds(repo.complete(ownerId, plan.id, true));
  assert.ok((await getDoc(ownerDoc)).data().completedAt);
  await assert.rejects(repo.update(ownerId, { ...plan, note: '완료 후 수정' }));
  await assertFails(updateDoc(ownerDoc, { restaurantId: firstMenu.id, updatedAt: serverTimestamp() }));
  await assertFails(updateDoc(doc(stranger, path), { completedAt: serverTimestamp(), updatedAt: serverTimestamp() }));
  await assertSucceeds(repo.complete(ownerId, plan.id, false));
  await assertSucceeds(repo.update(ownerId, { ...plan, note: '완료 취소 후 수정' }));
  const future = createMealPlan({ date: '2099-12-15', meal: '점심', restaurantId: firstMenu.id });
  await assertSucceeds(repo.create(ownerId, future));
  await assertFails(repo.complete(ownerId, future.id, true));
  await assertSucceeds(repo.remove(ownerId, future.id));
  await assertSucceeds(repo.remove(ownerId, plan.id));
  assert.equal((await getDoc(ownerDoc)).exists(), false);
});

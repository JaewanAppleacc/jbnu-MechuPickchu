import { meals, restaurantsById } from './dining.js';

const isoDate = /^\d{4}-\d{2}-\d{2}$/;
const mealSlots = { 점심: 'lunch', 저녁: 'dinner' };

export function seoulToday() {
  const units = new Intl.DateTimeFormat('ko', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' })
    .formatToParts(new Date());
  return ['year', 'month', 'day'].map((key) => units.find((part) => part.type === key).value).join('-');
}

export function createMealPlan({ date, meal, restaurantId, note = '' }) {
  const parsed = typeof date === 'string' && isoDate.test(date) ? new Date(date + 'T00:00:00Z') : null;
  if (!parsed || !Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
    throw new Error('유효한 날짜를 선택해 주세요.');
  }
  if (!meals.includes(meal) || !restaurantsById.get(restaurantId)?.times.includes(meal)) {
    throw new Error('해당 식사 시간에 선택할 수 있는 메뉴를 골라 주세요.');
  }
  if (typeof note !== 'string' || note.trim().length > 160) throw new Error('메모는 160자까지 입력할 수 있어요.');
  return { id: `${date}_${mealSlots[meal]}`, date, meal, restaurantId, note: note.trim() };
}

export const mealPlanCommands = {
  create: (fields) => ({
    execute: (repository, uid) => repository.create(uid, createMealPlan(fields)),
  }),
  edit: (fields) => ({
    execute: (repository, uid) => repository.update(uid, createMealPlan(fields)),
  }),
  remove: (id) => ({
    execute: (repository, uid) => repository.remove(uid, id),
  }),
};

import assert from 'node:assert/strict';
import test from 'node:test';
import { initialConditions, matchingTraits, otherMenus, restaurants, restaurantsById, searchRestaurants, toggleTrait, traitGroups } from '../src/dining.js';
import { diningFlow, initialDiningFlow } from '../src/diningFlow.js';
import { createMealPlan, mealPlanCommands, recentMeals } from '../src/mealPlan.js';
import { diningVenues, publicMenuSource } from '../src/menuCatalog.js';
import campusWalkingRoutes from '../src/campusWalkingRoutes.json' with { type: 'json' };
import { estimateWalkingMinutes } from '../src/campusWalking.js';

test('공개 영업시간이 저녁인 식당은 점심 추천에서 제외한다', () => {
  const conditions = { ...initialConditions, budget: 30000, party: 4 };
  assert.ok(searchRestaurants(conditions).every((place) => place.name !== '종종'));
  assert.ok(searchRestaurants({ ...conditions, meal: '저녁' }).some((place) => place.name === '종종'));
});

test('예산·인원·지역·제외 조건을 모두 검사하고 포함 특성을 집계한다', () => {
  const base = {
    ...initialConditions, area: '정문 일대', party: 4, budget: 11000, avoid: ['매운맛'],
    traits: ['매콤한', '한식', '혼밥'],
  };
  const mild = searchRestaurants(base);
  const visible = searchRestaurants({ ...base, avoid: [] });
  assert.ok(mild.length > 0 && visible.length > 0);
  for (const place of [...mild, ...visible]) {
    assert.equal(place.area, base.area);
    assert.ok(place.minParty <= base.party && place.price <= base.budget);
  }
  assert.ok(mild.every((place) => !place.avoid.includes('매운맛')));
  assert.ok(visible.some((place) => place.avoid.includes('매운맛')));
  assert.ok(visible.every((place) => matchingTraits(place, base.traits).length > 0));
  const group = { ...initialConditions, party: 4, budget: 50000 };
  const individual = { ...group, party: 1 };
  assert.ok(searchRestaurants(group).some((place) => place.minParty > 1));
  assert.ok(searchRestaurants(individual).every((place) => place.minParty === 1));
});

test('가격순과 특성 일치순을 독립적으로 실행한다', () => {
  const base = { ...initialConditions, traits: ['쫄깃한', '국물이 있는', '담백한'] };
  const match = searchRestaurants(base)[0];
  const cheap = searchRestaurants({ ...base, sort: 'price' })[0];
  assert.ok(matchingTraits(match, base.traits).length > matchingTraits(cheap, base.traits).length);
  assert.ok(match.price > cheap.price);
  assert.deepEqual(toggleTrait(toggleTrait([], '쫄깃한'), '쫄깃한'), []);
});

test('큰 특성 세 개를 고르면 세부 선택으로 이동하고 원래 기준을 바꿀 수 있다', () => {
  const pick = (state, id) => diningFlow(state, { type: 'toggle-criterion', id });
  const first = pick(initialDiningFlow, 'taste');
  const second = pick(first, 'texture');
  const details = pick(second, 'cook');
  assert.equal(second.stage, 'criteria');
  assert.equal(details.stage, 'details');
  assert.deepEqual(details.criteria, ['taste', 'texture', 'cook']);
  assert.strictEqual(pick(details, 'portion'), details);
  assert.strictEqual(diningFlow(details, { type: 'toggle-trait', label: '여럿이' }), details);
  const selected = diningFlow(details, { type: 'toggle-trait', label: '매콤한' });
  const back = diningFlow(selected, { type: 'criteria' });
  const changed = pick(back, 'taste');
  assert.deepEqual(changed.criteria, ['texture', 'cook']);
  assert.deepEqual(changed.traits, []);
  assert.equal(pick(changed, 'portion').stage, 'details');
});

test('세부 특성을 고른 뒤에만 검색할 수 있고 결과에서 지도 핀을 변경한다', () => {
  assert.strictEqual(diningFlow(initialDiningFlow, { type: 'toggle', id: 'one' }), initialDiningFlow);
  const picked = { ...initialDiningFlow, stage: 'details', criteria: ['taste', 'cook', 'portion'], traits: ['고소한'] };
  assert.strictEqual(diningFlow(initialDiningFlow, { type: 'search', ids: ['one', 'two'] }), initialDiningFlow);
  const result = diningFlow(picked, { type: 'search', ids: ['one', 'two'] });
  assert.deepEqual(diningFlow(result, { type: 'toggle', id: 'one' }).selected, ['two']);
  assert.equal(diningFlow(result, { type: 'details' }).stage, 'details');
});

test('기준을 선택하지 않았거나 하나만 골라도 세부 특성에 접근하고 범위를 적용한다', () => {
  const all = diningFlow(initialDiningFlow, { type: 'details' });
  assert.equal(all.stage, 'details');
  const withFormat = diningFlow(all, { type: 'active', id: 'format' });
  const allSelected = diningFlow(withFormat, { type: 'toggle-trait', label: '랩·샌드' });
  assert.deepEqual(allSelected.traits, ['랩·샌드']);
  const back = diningFlow(allSelected, { type: 'criteria' });
  const one = diningFlow(back, { type: 'toggle-criterion', id: 'taste' });
  const onlyTaste = diningFlow(one, { type: 'details' });
  assert.equal(onlyTaste.active, 'taste');
  assert.deepEqual(onlyTaste.traits, []);
  assert.strictEqual(diningFlow(onlyTaste, { type: 'active', id: 'format' }), onlyTaste);
});

test('식당의 다른 메뉴에도 식사·예산·제외 조건을 적용한다', () => {
  const main = restaurants.find((place) => place.name === '한베 음식점' && place.menu === '월남쌈');
  const conditions = { ...initialConditions, meal: '저녁', budget: 10000, avoid: ['고기'] };
  const options = otherMenus(main, conditions);
  assert.ok(options.some((place) => place.menu === '반미'));
  assert.ok(options.every((place) => place.venueId === main.venueId && place.id !== main.id));
  assert.ok(options.every((place) => place.price <= 10000 && !place.avoid.includes('고기')));
  const dinner = restaurants.find((place) => place.name === '종종');
  assert.deepEqual(otherMenus(dinner, { ...initialConditions, budget: 50000 }), []);
});

test('화면에 제시하는 모든 세부 특성에 메뉴가 있고 지도에서는 장소가 중복되지 않는다', () => {
  for (const { traits } of traitGroups) {
    for (const trait of traits) assert.ok(restaurants.some((place) => place.tags.includes(trait)), trait);
  }
  const results = searchRestaurants({ ...initialConditions, traits: ['분식', '중식'] });
  assert.ok(results.length > 8);
  assert.equal(new Set(results.map((place) => place.venueId)).size, results.length);
});

test('식당 100곳의 주소, 캠퍼스 반경 내 좌표, 메뉴와 공개 출처를 제공한다', () => {
  const venues = Object.entries(diningVenues);
  assert.equal(venues.length, 100);
  assert.equal(restaurantsById.size, restaurants.length);
  assert.equal(venues.filter(([, place]) => place.source !== publicMenuSource).length, 11);
  for (const [venueId, { name, address, source, point: [longitude, latitude] }] of venues) {
    const menu = restaurants.filter((place) => place.venueId === venueId);
    assert.ok(name && address.includes('전주시') && source.startsWith('https://'), name);
    assert.ok(Math.hypot((longitude - 127.1316304) * 90.2, (latitude - 35.8414538) * 111.2) <= 2, name);
    assert.ok(menu.length > 0 && new Set(menu.map((place) => place.menu)).size === menu.length, name);
    assert.ok(menu.every((place) => /^[a-z0-9-]{1,40}$/.test(place.id) && place.price > 0), name);
  }
});

test('도보 경로는 공과대학 7호관 출입구에서 각 실제 식당 좌표까지 이어진다', () => {
  const { origin, routes } = campusWalkingRoutes;
  const close = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.000001;
  assert.deepEqual(Object.keys(routes).sort(), Object.keys(diningVenues).sort());
  for (const [id, { point }] of Object.entries(diningVenues)) {
    assert.ok(routes[id].length > 3 && close(routes[id][0], origin) && close(routes[id].at(-1), point), id);
  }
  assert.equal(estimateWalkingMinutes([[127, 35], [127, 35.001]]), 2);
  assert.equal(estimateWalkingMinutes([[127, 35], [127, 35.001], [127.001, 35.001]]), 3);
});

test('식사 계획이 같은 날짜·식사에서 동일한 키를 쓰고 유효하지 않은 입력을 거절한다', async () => {
  const lunch = restaurants.find((place) => place.menu === '돌게간장백반(점심)');
  const input = { date: '2026-12-15', meal: '점심', restaurantId: lunch.id, note: '  식사 메모  ' };
  assert.equal(createMealPlan(input).id, '2026-12-15_lunch');
  assert.equal(createMealPlan(input).note, '식사 메모');
  assert.throws(() => createMealPlan({ ...input, date: '2026-02-31' }), /날짜/);
  assert.throws(() => createMealPlan({ ...input, meal: '저녁' }), /식사 시간/);
  const repository = { create: (user, data) => ({ user, data }) };
  assert.deepEqual(await mealPlanCommands.create(input).execute(repository, 'owner'), { user: 'owner', data: createMealPlan(input) });
});

test('최근 식사는 한국 날짜 기준 7일의 완료 기록만 포함하고 동일 메뉴명을 다른 식당에서도 제외한다', () => {
  const date = '2026-12-15';
  const menuName = '순대국밥';
  const conditions = { ...initialConditions, traits: ['한식', '국물이 있는'], sort: 'price' };
  const dishes = searchRestaurants(conditions).filter((place) => place.menu === menuName);
  assert.ok(dishes.length > 1);
  const complete = { completedAt: { seconds: 1 }, meal: '점심', restaurantId: dishes[0].id };
  const records = [
    { ...complete, date: '2026-12-09' },
    { ...complete, date: '2026-12-08' },
    { ...complete, date: '2026-12-16' },
    { ...complete, date, completedAt: null },
    { ...complete, date, completedAt: undefined },
    { ...complete, date, meal: '저녁' },
  ];
  const recent = recentMeals(records, date);
  assert.deepEqual(recent.map((plan) => plan.date), [date, '2026-12-09']);
  const excludedMenus = [menuName];
  const excluding = { ...conditions, excludedMenus };
  const results = searchRestaurants(excluding);
  assert.ok(results.length > 0);
  assert.ok(results.every((place) => place.menu !== menuName));
  for (const result of results) assert.ok(otherMenus(result, excluding).every((menu) => !excludedMenus.includes(menu.menu)));
});

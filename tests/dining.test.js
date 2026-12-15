import assert from 'node:assert/strict';
import test from 'node:test';
import { initialConditions, matchingTraits, otherMenus, restaurants, restaurantsById, searchRestaurants, toggleTrait, traitGroups } from '../src/dining.js';
import { diningFlow, initialDiningFlow } from '../src/diningFlow.js';
import { createMealPlan, mealPlanCommands } from '../src/mealPlan.js';
import { diningVenues } from '../src/menuCatalog.js';
import { criterionSlots } from '../src/criterionLayout.js';

test('큰 특성 10개가 움직이는 동안에도 정해진 화면 영역 안에서 겹치지 않는다', () => {
  assert.deepEqual(new Set(Object.keys(criterionSlots)), new Set(traitGroups.map(({ id }) => id)));
  const cards = Object.values(criterionSlots).map((slot) => ({
    ...slot, extent: slot.diameter / 2 * 1.08 + Math.hypot(8, 5),
  }));

  for (const [index, card] of cards.entries()) {
    assert.ok(Math.abs(card.x) + card.extent < 1 / (.00121 * 2));
    assert.ok(Math.abs(card.y) + card.extent < 1 / (.00165 * 2));
    assert.ok(cards.slice(index + 1).every((other) =>
      Math.hypot(card.x - other.x, card.y - other.y) > card.extent + other.extent
    ));
  }
});

test('점심 전용 메뉴는 저녁 추천에서 제외한다', () => {
  const conditions = { ...initialConditions, traits: ['떡'] };
  const lunch = searchRestaurants(conditions);
  assert.ok(lunch.some((place) => place.id === 'twotto'));
  assert.ok(lunch.every((place) => place.times.includes('점심')));
  assert.deepEqual(searchRestaurants({ ...conditions, meal: '저녁' }), []);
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
    assert.ok(place.capacity >= base.party && place.price <= base.budget);
  }
  assert.ok(mild.every((place) => !place.avoid.includes('매운맛')));
  assert.ok(visible.some((place) => place.avoid.includes('매운맛')));
  assert.deepEqual(matchingTraits(visible[0], base.traits), ['매콤한', '한식', '혼밥']);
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
  const main = restaurantsById.get('cheonil');
  const conditions = { ...initialConditions, meal: '저녁', budget: 10000, avoid: ['고기', '해산물'] };
  assert.deepEqual(otherMenus(main, conditions).map((place) => place.id), ['cheonil-egg-rice']);
  const options = otherMenus(restaurantsById.get('twotto-roll'), { ...initialConditions, meal: '저녁' });
  assert.ok(options.every((place) => place.venueId === 'twotto' && place.id !== 'twotto'));
});

test('화면에 제시하는 모든 세부 특성에 메뉴가 있고 지도에서는 장소가 중복되지 않는다', () => {
  for (const { traits } of traitGroups) {
    for (const trait of traits) assert.ok(restaurants.some((place) => place.tags.includes(trait)), trait);
  }
  const results = searchRestaurants({ ...initialConditions, traits: ['분식', '중식'] });
  assert.ok(results.length > 8);
  assert.equal(new Set(results.map((place) => place.point.join(','))).size, results.length);
  assert.equal(new Set(results.map((place) => place.venueId)).size, results.length);
});

test('식당 100곳에 고유한 지도 좌표와 세 가지 이상의 메뉴를 제공한다', () => {
  const venues = Object.entries(diningVenues);
  assert.equal(venues.length, 100);
  assert.equal(new Set(venues.map(([, place]) => place.point.join(','))).size, 100);
  assert.equal(restaurantsById.size, restaurants.length);
  for (const [venueId, { name, point: [longitude, latitude] }] of venues) {
    const menu = restaurants.filter((place) => place.venueId === venueId);
    assert.ok(new Set(menu.map((place) => place.menu)).size >= 3, name);
    assert.ok(longitude >= 127.12275 && longitude <= 127.14410, name);
    assert.ok(latitude >= 35.83510 && latitude <= 35.84513, name);
    assert.ok(menu.every((place) => /^[a-z0-9-]{1,40}$/.test(place.id)), name);
  }
  assert.ok(searchRestaurants({ ...initialConditions, traits: ['새콤한'] }).some((place) => place.fictional));
});

test('식사 계획이 같은 날짜·식사에서 동일한 키를 쓰고 유효하지 않은 입력을 거절한다', async () => {
  const input = { date: '2026-12-15', meal: '점심', restaurantId: 'twotto', note: '  식사 메모  ' };
  assert.equal(createMealPlan(input).id, '2026-12-15_lunch');
  assert.equal(createMealPlan(input).note, '식사 메모');
  assert.throws(() => createMealPlan({ ...input, date: '2026-02-31' }), /날짜/);
  assert.throws(() => createMealPlan({ ...input, meal: '저녁' }), /식사 시간/);
  const repository = { create: (user, data) => ({ user, data }) };
  assert.deepEqual(await mealPlanCommands.create(input).execute(repository, 'owner'), { user: 'owner', data: createMealPlan(input) });
});

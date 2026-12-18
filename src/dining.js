import { diningVenues, menuEntries, publicMenuSource } from './menuCatalog.js';
import { classifyMenu, minimumOrder } from './menuTraits.js';

export const meals = ['점심', '저녁'];
export const areas = ['전체', '정문 일대', '덕진동', '금암동', '캠퍼스 주변'];
export const traitGroups = [
  { id: 'taste', label: '맛', image: 'taste', traits: ['매콤한', '담백한', '달콤짭짤한', '고소한', '진한 맛', '새콤한'] },
  { id: 'texture', label: '식감', image: 'texture', traits: ['쫄깃한', '바삭한', '부드러운', '아삭한', '촉촉한', '꾸덕한'] },
  { id: 'heat', label: '온도', image: 'heat', traits: ['뜨끈한', '따뜻한', '시원한', '온도 부담 적은'] },
  { id: 'cook', label: '조리 방식', image: 'cook', traits: ['국물이 있는', '볶음', '구이', '튀김', '비빔', '찜'] },
  { id: 'ingredient', label: '주재료', image: 'ingredient', traits: ['밥 중심', '면 중심', '채소 중심', '소고기', '돼지고기', '닭고기', '떡', '달걀', '해산물 중심'] },
  { id: 'cuisine', label: '음식 종류', image: 'cuisine', traits: ['한식', '중식', '일식', '분식', '양식', '베트남식'] },
  { id: 'company', label: '식사 스타일', image: 'table', traits: ['혼밥', '여럿이', '빠른 식사', '가성비', '나눠 먹기'] },
  { id: 'portion', label: '포만감', image: 'portion', traits: ['가볍게', '든든한 한 끼', '반찬 다양', '한 그릇', '간단한 한 끼'] },
  { id: 'format', label: '메뉴 형태', image: 'format', traits: ['면 요리', '정식·한 상', '덮밥·비빔밥', '랩·샌드', '사이드'] },
  { id: 'occasion', label: '먹는 상황', image: 'occasion', traits: ['수업 사이', '함께 나눌 때', '천천히 먹을 때', '간식처럼'] },
];
export const traitGroupById = new Map(traitGroups.map((group) => [group.id, group]));
const traits = new Set(traitGroups.flatMap((group) => group.traits));
export const avoidances = ['매운맛', '해산물', '고기'];
export const initialConditions = {
  meal: '점심', area: '전체', party: 1, budget: 15000, traits: [], avoid: [], sort: 'match',
};

export const restaurants = menuEntries.map((entry) => {
  const venue = diningVenues[entry.venueId];
  const minParty = minimumOrder(entry.menu);
  const { tags, avoid } = classifyMenu(entry.menu, entry.price, minParty);
  const menuTime = entry.menu.includes('점심') ? '점심' : entry.menu.includes('저녁') ? '저녁' : null;
  return {
    ...venue, ...entry, minParty, tags: [entry.cuisine, ...tags], avoid,
    times: menuTime ? [menuTime] : (venue.hours ?? meals),
    priceNote: venue.source === publicMenuSource ? '2022년 공개 가격' : '공개 메뉴판 가격',
  };
});
export const restaurantsById = new Map(restaurants.map((place) => [place.id, place]));

export const matchingTraits = (place, selected) => selected.filter((trait) => place.tags.includes(trait));
export const won = (amount) => `${amount.toLocaleString('ko-KR')}원`;

function specifications({ meal, area, budget, party, avoid, excludedMenus = [] }) {
  return [
    (place) => place.times.includes(meal),
    (place) => area === '전체' || place.area === area,
    (place) => place.price <= budget && place.minParty <= party,
    (place) => !avoid.some((tag) => place.avoid.includes(tag)),
    (place) => !excludedMenus.includes(place.menu),
  ];
}

const rankingStrategies = {
  match: (selected) => (a, b) => matchingTraits(b, selected).length - matchingTraits(a, selected).length || a.price - b.price,
  price: (selected) => (a, b) => a.price - b.price || matchingTraits(b, selected).length - matchingTraits(a, selected).length,
};

export function searchRestaurants(conditions) {
  const required = specifications(conditions);
  const rank = rankingStrategies[conditions.sort](conditions.traits);
  const ranked = restaurants.filter((place) => (
    required.every((check) => check(place))
    && (!conditions.traits.length || matchingTraits(place, conditions.traits).length > 0)
  )).sort(rank);
  const venues = new Set();
  return ranked.filter((place) => {
    const key = place.venueId;
    if (venues.has(key)) return false;
    venues.add(key);
    return true;
  });
}

export function otherMenus(current, conditions) {
  const required = specifications(conditions);
  return restaurants.filter((place) => (
    place.venueId === current.venueId && place.id !== current.id && required.every((check) => check(place))
  )).sort(rankingStrategies[conditions.sort](conditions.traits));
}

export function toggleTrait(selected, label) {
  if (selected.includes(label)) return selected.filter((value) => value !== label);
  return traits.has(label) ? [...selected, label] : selected;
}

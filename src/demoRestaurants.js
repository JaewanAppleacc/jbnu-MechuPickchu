// Each concept pairs five fictional restaurants with a menu suited to that concept.
const concepts = [
  ['home', ['모과 밥집', '한옥 골목백반', '소담한 부엌', '콩잎 한상', '겨자씨 집밥'], ['jeonju-table', 'duckcheon-tofu', 'table-eggrice']],
  ['rice', ['온결 비빔밥', '들풀 비빔상', '초록숟가락', '담소 나물집', '여백 한 그릇'], ['table-rice', 'mushroom-rice', 'duckcheon-tofu']],
  ['grill', ['노을 숯불식당', '구들 직화밥상', '장독 제육집', '담장 너머 불판', '해질녘 직화식탁'], ['duckcheon', 'soy-bulgogi', 'duckcheon-squid']],
  ['soup', ['푸른기와 국밥', '느티나무 탕집', '장터 끝 국물집', '하루 한 뚝배기', '구수한 솥'], ['imun', 'imun-broth', 'imun-pot']],
  ['noodles', ['솔바람 칼국수', '이음 손국수', '팔각 제면소', '마루 면가', '버드나무 냉면'], ['geumam-noodles', 'geumam-broth', 'geumam-cold']],
  ['snacks', ['노란앞치마 분식', '학교앞 모퉁이분식', '방앗간 떡볶이', '작은종 분식', '오후 사이 분식'], ['twotto', 'twotto-roll', 'twotto-fritters']],
  ['rolls', ['종달새 김밥', '봄나물 김밥', '돌담 김밥방', '오색 도시락', '쌀알 분식'], ['twotto-roll', 'perilla-roll', 'twotto-fishcake']],
  ['wok', ['붉은등반점', '매화루', '청목반점', '저녁의 웍', '삼각반점'], ['cheonil', 'cheonil-seafood-noodles', 'cheonil-egg-rice']],
  ['dumplings', ['모퉁이 교자', '월담만두', '작약 교자점', '안개꽃 딤섬', '복송 만두집'], ['cheonil-dumplings', 'steam-dumplings', 'scallion-noodles']],
  ['ramen', ['물결 라멘', '우물목 라멘', '낮달 제면', '버들 라멘', '나루 라멘'], ['menya', 'menya-shoyu', 'menya-miso']],
  ['donburi', ['하코 덮밥', '정오 돈부리', '사철 덮밥', '작은 파도 식당', '가람 우동'], ['menya-chashu-rice', 'curry-rice', 'cold-udon']],
  ['pasta', ['모퉁이 파스타', '올리브 서랍', '테라 식탁', '바질 우체국', '살구 건너편'], ['deoksu', 'deoksu-mushroom', 'lemon-pasta']],
  ['greens', ['키친 초록', '아침정원 샐러드', '온실 한 접시', '참새 샌드', '결 샐러드룸'], ['deoksu-tomato-salad', 'ricotta-bowl', 'apple-sandwich']],
  ['wraps', ['오븐 옆 랩집', '모닥불 케밥', '또띠아 작업실', '돌화덕 케밥', '칠리문 랩'], ['piridi', 'piridi-beef', 'piridi-veg']],
  ['cafe', ['버터 서가', '밀과 나무', '정오 오븐', '빵과 유리컵', '오후 식탁'], ['apple-sandwich', 'egg-toast', 'sweetpotato-soup']],
  ['pho', ['하노이 작은집', '새벽 쌀면', '바람 쌀국수', '푸른허브 포', '향초 쌀국수'], ['emmoi', 'emmoi-chicken', 'emmoi-roll']],
  ['bun', ['레몬그라스 식탁', '소반 분짜', '연꽃 국수', '민트잎 분짜', '사이공 작은주방'], ['emmoi-buncha', 'lemongrass-rice', 'mango-roll']],
  ['bites', ['밤나무 주전부리', '책방 옆 분식', '도란 간식집', '노란주전자', '삼거리 모둠집'], ['twotto-fritters', 'twotto-fishcake', 'perilla-roll']],
];

const recipes = [
  ['mushroom-rice', '들깨 버섯솥밥', '한식', 12500, '버섯과 들깨를 넣어 지은 솥밥에 양념간장을 곁들여요.', ['고소한', '뜨끈한', '밥 중심', '채소 중심', '한 그릇', '천천히 먹을 때', '정식·한 상'], []],
  ['soy-bulgogi', '간장 소불고기 한 상', '한식', 14800, '간장에 재운 소고기를 양파와 볶아 밥과 반찬을 함께 내요.', ['달콤짭짤한', '부드러운', '따뜻한', '볶음', '소고기', '밥 중심', '반찬 다양', '정식·한 상', '여럿이'], ['고기']],
  ['perilla-roll', '깻잎 두부김밥', '분식', 6500, '깻잎과 구운 두부, 당근을 넣은 한 줄 김밥.', ['고소한', '아삭한', '채소 중심', '밥 중심', '가볍게', '빠른 식사', '수업 사이', '간단한 한 끼'], []],
  ['steam-dumplings', '생강 새우 찐교자', '중식', 9500, '다진 새우와 생강을 넣고 투명한 피가 촉촉해지도록 쪄요.', ['담백한', '촉촉한', '따뜻한', '찜', '해산물 중심', '나눠 먹기', '사이드', '함께 나눌 때'], ['해산물']],
  ['scallion-noodles', '파기름 비빔면', '중식', 8500, '튀긴 파와 간장으로 만든 기름에 생면을 비벼요.', ['고소한', '쫄깃한', '온도 부담 적은', '면 중심', '비빔', '면 요리', '한 그릇', '혼밥'], []],
  ['curry-rice', '구운 가지 카레덮밥', '일식', 10500, '오븐에 구운 가지를 부드러운 일본식 채소 카레에 올려요.', ['진한 맛', '부드러운', '따뜻한', '구이', '밥 중심', '채소 중심', '덮밥·비빔밥', '든든한 한 끼'], []],
  ['cold-udon', '유자 냉우동', '일식', 9800, '유자 향을 더한 차가운 육수에 우동과 무즙을 담아요.', ['새콤한', '쫄깃한', '시원한', '국물이 있는', '면 중심', '면 요리', '한 그릇', '가볍게'], ['해산물']],
  ['lemon-pasta', '레몬 버터 닭구이 파스타', '양식', 15500, '레몬 버터로 버무린 면에 구운 닭고기와 후추를 올려요.', ['새콤한', '촉촉한', '따뜻한', '구이', '닭고기', '면 중심', '면 요리', '천천히 먹을 때'], ['고기']],
  ['ricotta-bowl', '리코타 단호박 샐러드', '양식', 11300, '차가운 잎채소에 리코타와 구운 단호박을 곁들여요.', ['담백한', '아삭한', '시원한', '구이', '채소 중심', '가볍게', '한 그릇'], []],
  ['apple-sandwich', '사과 양배추 샌드위치', '양식', 8200, '얇게 썬 사과와 양배추를 요거트에 버무려 빵에 넣어요.', ['새콤한', '아삭한', '온도 부담 적은', '채소 중심', '랩·샌드', '간단한 한 끼', '수업 사이'], []],
  ['egg-toast', '반숙 달걀 버터토스트', '양식', 7500, '바삭하게 구운 빵에 반숙 달걀과 후추를 올려요.', ['고소한', '바삭한', '따뜻한', '달걀', '랩·샌드', '가볍게', '빠른 식사'], [], ['점심']],
  ['sweetpotato-soup', '고구마 양파 크림수프', '양식', 6900, '천천히 볶은 양파와 고구마를 곱게 갈아 끓여요.', ['고소한', '꾸덕한', '따뜻한', '국물이 있는', '채소 중심', '사이드', '간식처럼'], []],
  ['lemongrass-rice', '레몬그라스 닭고기 볶음밥', '베트남식', 12300, '레몬그라스와 닭고기를 밥과 볶아 허브를 곁들여요.', ['담백한', '촉촉한', '따뜻한', '볶음', '밥 중심', '닭고기', '덮밥·비빔밥', '든든한 한 끼'], ['고기']],
  ['mango-roll', '망고 오이 월남쌈', '베트남식', 9200, '망고와 오이를 쌀피에 말고 라임 소스를 곁들여요.', ['새콤한', '아삭한', '시원한', '채소 중심', '랩·샌드', '가볍게', '함께 나눌 때'], []],
];

// Demo pins are distributed around these area centers for map testing.
const areaCenters = [
  { area: '정문 일대', point: [127.1308, 35.8410] },
  { area: '덕진동', point: [127.1265, 35.8422] },
  { area: '금암동', point: [127.1346, 35.8373] },
];
const capacities = [2, 4, 6, 8, 3];
const priceAdjustments = [0, 500, -500, 1000, 1500];

export function buildDemoCatalog(existingMenus) {
  const drafts = new Map([
    ...existingMenus.map(([id, , ...menu]) => [id, menu]),
    ...recipes.map(([id, ...menu]) => [id, menu]),
  ]);
  const venues = {};
  const menus = [];

  for (const [conceptIndex, [concept, names, menuIds]] of concepts.entries()) {
    for (const [nameIndex, name] of names.entries()) {
      const index = conceptIndex * names.length + nameIndex;
      const { area, point: [longitude, latitude] } = areaCenters[index % areaCenters.length];
      const areaIndex = Math.floor(index / areaCenters.length);
      const column = areaIndex % 6;
      const row = Math.floor(areaIndex / 6);
      const point = [longitude + (column - 2.5) * .00047 + row * .00008, latitude + (row - 2) * .0004];
      const venueId = `demo-${concept}-${nameIndex + 1}`;
      venues[venueId] = { name, area, point, capacity: capacities[nameIndex], fictional: true };

      for (const [menuIndex, recipeId] of menuIds.entries()) {
        const [menu, cuisine, price, description, tags, exclusions, times] = drafts.get(recipeId);
        const adjustedPrice = price + priceAdjustments[(nameIndex + menuIndex) % priceAdjustments.length];
        menus.push([`${venueId}-${menuIndex + 1}`, venueId, menu, cuisine, adjustedPrice, description, tags, exclusions, times]);
      }
    }
  }
  return { venues, menus };
}

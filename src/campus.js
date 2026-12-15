export const campus = {
  landmark: '전북대학교 신정문',
  gate: [127.1316304, 35.8414538],
  bounds: [[127.12275, 35.83510], [127.14410, 35.84513]],
  photo: {
    url: `${import.meta.env.BASE_URL}jbnu-night-gate.webp`,
    width: 1656,
    height: 950,
  },
};

export const places = [
  { name: '전북대학교 신정문', point: campus.gate, type: 'campus' },
  { name: '대학본부', point: [127.131575, 35.8442292], type: 'campus' },
  { name: '생활과학대학', point: [127.1328554, 35.8425501], type: 'campus' },
  { name: '전주밥상', point: [127.1283984, 35.8383869], type: 'food' },
  { name: '파스쿠찌 백제대로DT점', point: [127.1307074, 35.8397026], type: 'cafe' },
  { name: '냥냥만화카페', point: [127.1269744, 35.8423661], type: 'cafe' },
  { name: '오스스퀘어', point: [127.13006, 35.84342], type: 'cafe', approximate: true },
  { name: '백제대로 메가MGC커피 전북대 한옥정문점', point: [127.13150, 35.84085], type: 'cafe', approximate: true },
  { name: '금암면옥 본점', point: [127.13231, 35.83810], type: 'food', approximate: true },
  { name: '천일반점', point: [127.13303, 35.83731], type: 'food', approximate: true },
  { name: '스타벅스 전북대병원DT점', point: [127.13691, 35.84169], type: 'cafe', approximate: true },
  { name: '전주금암초등학교', point: [127.1363563, 35.8376284], type: 'area' },
  { name: '금암도서관', point: [127.1399976, 35.836349], type: 'area' },
];

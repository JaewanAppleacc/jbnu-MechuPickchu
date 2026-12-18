import { diningVenues } from './menuCatalog.js';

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
  ...['dc-wtsonop9mhhv', 'j-8805', 'j-301170', 'j-49767', 'j-640109',
    'dc-x46tot7zuke3', 'dc-2xhnitg0xcll', 'j-579797'].map((id) => ({
    ...diningVenues[id], venueId: id, type: 'food',
  })),
  { name: '전주금암초등학교', point: [127.1363563, 35.8376284], type: 'area' },
  { name: '금암도서관', point: [127.1399976, 35.836349], type: 'area' },
];

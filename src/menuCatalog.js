import { restaurantData } from './restaurantData.js';

export const publicMenuSource = 'https://www.data.go.kr/data/15076737/fileData.do';

export const diningVenues = Object.fromEntries(restaurantData.map(([id, name, area, address, point, source, hours]) => [
  id, { name, area, address, point, source, hours },
]));

export const menuEntries = restaurantData.flatMap(([venueId, , , , , , , menus]) =>
  menus.map(([id, menu, price, cuisine]) => ({ id, venueId, menu, price, cuisine })));

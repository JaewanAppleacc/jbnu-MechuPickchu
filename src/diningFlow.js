import { toggleTrait, traitGroupById, traitGroups } from './dining.js';

export const criteriaLimit = 3;
export const initialDiningFlow = { stage: 'criteria', criteria: [], active: null, traits: [], selected: [] };

export function availableGroups(criteria) {
  return criteria.length ? criteria : traitGroups.map(({ id }) => id);
}

function enterDetails(state, criteria = state.criteria) {
  const groups = availableGroups(criteria);
  const allowed = groups.flatMap((id) => traitGroupById.get(id).traits);
  return {
    ...state,
    criteria,
    stage: 'details',
    active: groups.includes(state.active) ? state.active : groups[0],
    traits: state.traits.filter((label) => allowed.includes(label)),
  };
}

export function diningFlow(state, action) {
  switch (action.type) {
    case 'toggle-criterion': {
      if (state.stage !== 'criteria' || !traitGroupById.has(action.id)) return state;
      if (state.criteria.includes(action.id)) {
        const group = traitGroupById.get(action.id);
        return {
          ...state,
          criteria: state.criteria.filter((id) => id !== action.id),
          traits: state.traits.filter((label) => !group.traits.includes(label)),
        };
      }
      if (state.criteria.length >= criteriaLimit) return state;
      const criteria = [...state.criteria, action.id];
      return criteria.length === criteriaLimit
        ? enterDetails(state, criteria)
        : { ...state, criteria };
    }
    case 'criteria':
      return { ...state, stage: 'criteria' };
    case 'details':
      return enterDetails(state);
    case 'active':
      return state.stage === 'details' && availableGroups(state.criteria).includes(action.id) ? { ...state, active: action.id } : state;
    case 'toggle-trait':
      if (state.stage !== 'details' || !availableGroups(state.criteria).some((id) => traitGroupById.get(id).traits.includes(action.label))) return state;
      return { ...state, traits: toggleTrait(state.traits, action.label) };
    case 'search':
      if (state.stage !== 'results' && (state.stage !== 'details' || !state.traits.length)) return state;
      return { ...state, stage: 'results', selected: action.ids };
    case 'toggle':
      if (state.stage !== 'results') return state;
      return {
        ...state,
        selected: state.selected.includes(action.id)
          ? state.selected.filter((id) => id !== action.id)
          : [...state.selected, action.id],
      };
    default:
      return state;
  }
}

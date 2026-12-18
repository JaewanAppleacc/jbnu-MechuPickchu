import React, { useEffect, useReducer, useRef, useState } from 'react';
import { areas, avoidances, initialConditions, matchingTraits, meals, otherMenus, searchRestaurants, traitGroupById, traitGroups, won } from './dining.js';
import { availableGroups, diningFlow, initialDiningFlow } from './diningFlow.js';
import Modal from './Modal.jsx';
import './dining-panel.css';

const imageUrl = (name) => `${import.meta.env.BASE_URL}food-index/${name}.webp`;
const resultsPerPage = 8;
const initialMapPlaces = 3;
const reducedMotion = '(prefers-reduced-motion: reduce)';

function moveCardLight(event) {
  if (event.pointerType === 'touch' || matchMedia(reducedMotion).matches) return;
  const card = event.currentTarget;
  const { left, top, width, height } = card.getBoundingClientRect();
  const x = (event.clientX - left) / width;
  const y = (event.clientY - top) / height;
  card.style.setProperty('--light-x', `${x * 100}%`);
  card.style.setProperty('--light-y', `${y * 100}%`);
  card.style.setProperty('--pitch', `${(0.5 - y) * 18}deg`);
  card.style.setProperty('--yaw', `${(x - 0.5) * 18}deg`);
}

function FoodPhoto({ group, className }) {
  return group.image ? <img className={className} src={imageUrl(group.image)} alt="" /> : null;
}

function MealFilters({ conditions, patch }) {
  return (
    <details className="trait-options">
      <summary>식사 조건</summary>
      <div className="trait-options-fields">
        <label className="filter-select">지역<select value={conditions.area} onChange={(e) => patch('area', e.target.value)}>
          {areas.map((area) => <option key={area}>{area}</option>)}
        </select></label>
        <label className="filter-select">인원<select value={conditions.party} onChange={(e) => patch('party', Number(e.target.value))}>
          {[1, 2, 3, 4, 5, 6, 7, 8].map((party) => <option key={party} value={party}>{party}명</option>)}
        </select></label>
        <label className="filter-budget">메뉴 예산 <strong>{won(conditions.budget)}</strong><input type="range" aria-label="메뉴 예산"
          min="4000" max="30000" step="500" value={conditions.budget} style={{ '--budget-fill': `${(conditions.budget - 4000) / 260}%` }}
          onChange={(e) => patch('budget', Number(e.target.value))} /></label>
        <fieldset className="filter-avoid"><legend>빼고 싶은 메뉴</legend>
          {avoidances.map((tag) => <label key={tag}><input type="checkbox" checked={conditions.avoid.includes(tag)}
            onChange={() => patch('avoid', conditions.avoid.includes(tag) ? conditions.avoid.filter((value) => value !== tag) : [...conditions.avoid, tag])} /><span>{tag}</span></label>)}
        </fieldset>
      </div>
    </details>
  );
}

function CriterionField({ criteria, onToggle }) {
  return (
    <div className="criterion-field" role="group" aria-label="큰 특성">
      {traitGroups.map((group, index) => {
        const selected = criteria.includes(group.id);
        return (
          <button type="button" key={group.id} className="criterion-card"
            style={{ '--card-order': index }} aria-label={group.label} aria-pressed={selected}
            onPointerMove={moveCardLight} onClick={() => onToggle(group.id)}>
            <span className="criterion-photo"><FoodPhoto group={group} className="criterion-image" /></span>
            <span className="criterion-text">
              <span className="criterion-caption">{group.label}</span>
              <span className="criterion-example">{group.traits.slice(0, 2).join(' · ')}</span>
            </span>
            <span className="criterion-indicator" aria-hidden="true">{selected ? '✓' : '+'}</span>
          </button>
        );
      })}
    </div>
  );
}

function MenuResult({ menu, selected, conditions, onToggle, onChange, onSave }) {
  const matched = matchingTraits(menu, conditions.traits);
  const alternatives = otherMenus(menu, conditions);
  const optionList = useRef(null);
  const mapCheckbox = useRef(null);

  function choose(item) {
    onChange(item);
    optionList.current.open = false;
    mapCheckbox.current.focus({ preventScroll: true });
  }

  return (
    <article className="trait-result">
      <div className="menu-result-main">
        <label><input ref={mapCheckbox} type="checkbox" aria-label={`${menu.name} 지도 표시`} checked={selected} onChange={onToggle} />
          <span className="menu-result-titles">
            <strong className="result-restaurant">{menu.name}</strong>
            <span className="result-dish">{menu.menu}</span>
            <small>{menu.area} · {won(menu.price)} · {menu.priceNote}</small>
          </span>
        </label>
        <div className="menu-result-notes">
          <p>{menu.address}</p>
          <p><a href={menu.source} target="_blank" rel="noreferrer">메뉴 출처 ↗</a></p>
          {Boolean(matched.length) && <span className="trait-result-match">{matched.join(' · ')}</span>}
        </div>
        <button type="button" onClick={() => onSave(menu, conditions.meal)}>계획에 담기</button>
      </div>
      {Boolean(alternatives.length) && (
        <details ref={optionList} className="menu-alternatives">
          <summary>이 식당의 다른 메뉴 {alternatives.length}개</summary>
          <ul>
            {alternatives.map((item) => (
              <li key={item.id}>
                <button type="button" onClick={() => choose(item)}>
                  <strong>{item.menu}</strong><span>{won(item.price)}</span><span aria-hidden="true">↗</span>
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </article>
  );
}

export default function DiningPanel({ open, onClose, onShowPlaces, onSave, onPlans, excludedMenus = [], excludeRecent = false, recentReady = false, onExcludeRecent, recommendRequest = 0, signedIn = false }) {
  const [filters, setFilters] = useState(initialConditions);
  const [flow, dispatch] = useReducer(diningFlow, initialDiningFlow);
  const [menuChoices, setMenuChoices] = useState({});
  const [visibleCount, setVisibleCount] = useState(resultsPerPage);
  const heading = useRef(null);
  const { stage, criteria, traits, selected } = flow;
  const group = traitGroupById.get(flow.active);
  const conditions = { ...filters, traits, excludedMenus };
  const results = stage === 'results' ? searchRestaurants(conditions) : [];
  const chosenMenu = (place) => {
    const choice = menuChoices[place.venueId];
    return choice && !excludedMenus.includes(choice.menu) ? choice : place;
  };

  useEffect(() => {
    if (open) heading.current?.focus({ preventScroll: true });
  }, [stage, open]);

  useEffect(() => {
    if (recommendRequest) {
      dispatch({ type: 'criteria' });
      setMenuChoices({});
    }
  }, [recommendRequest]);

  function toggleCriterion(id) {
    dispatch({ type: 'toggle-criterion', id });
  }

  function patch(field, value) {
    setFilters((current) => ({ ...current, [field]: value }));
    if (stage === 'results' && field !== 'sort') dispatch({ type: 'details' });
  }

  function search(event) {
    event.preventDefault();
    if (!traits.length) return;
    const ids = searchRestaurants(conditions).slice(0, initialMapPlaces).map((place) => place.venueId);
    setMenuChoices({});
    setVisibleCount(resultsPerPage);
    dispatch({ type: 'search', ids });
  }

  return (
    <Modal open={open} onClose={onClose} labelId="dining-title" className={`trait-panel trait-panel--${stage}`}>
      <header className="trait-header">
        <div className="meal-switch" role="group" aria-label="식사 선택">
          {meals.map((meal) => <button type="button" key={meal} aria-pressed={meal === conditions.meal} onClick={() => patch('meal', meal)}>{meal}</button>)}
        </div>
        <div className="trait-actions">
          {recentReady && <button type="button" className="recent-exclusion" aria-pressed={excludeRecent}
            onClick={() => onExcludeRecent(!excludeRecent)}>{excludeRecent ? '최근 7일 메뉴 제외 ✓' : '최근 메뉴 제외'}</button>}
          <button type="button" onClick={onPlans}>{signedIn ? '내 식사 기록' : '로그인'}</button>
          <button type="button" className="round-close" aria-label="추천 창 닫기" onClick={onClose}>×</button>
        </div>
      </header>

      {stage === 'criteria' && (
        <div className="trait-stage trait-stage--criteria">
          <div className="trait-body">
            <div className="trait-copy">
              <h1 id="dining-title" tabIndex={-1} ref={heading}>어떤 <span>한 끼?</span></h1>
              <p className="trait-help">끌리는 기준을 최대 세 가지 골라보세요.</p>
            </div>
            <CriterionField criteria={criteria} onToggle={toggleCriterion} />
          </div>
          <footer className="trait-footer">
            <div className="trait-selected" aria-label="선택한 큰 특성">
              {criteria.map((id) => <button type="button" key={id} aria-label={`${traitGroupById.get(id).label} 선택 해제`}
                onClick={() => toggleCriterion(id)}>{traitGroupById.get(id).label} ×</button>)}
            </div>
            <button type="button" className="food-primary" onClick={() => dispatch({ type: 'details' })}>세부 특성 보기 <span aria-hidden="true">↗</span></button>
          </footer>
        </div>
      )}

      {stage === 'details' && (
        <form className="trait-stage trait-stage--details" onSubmit={search}>
          <div className="detail-layout">
            <aside className="detail-sidebar">
              <MealFilters conditions={conditions} patch={patch} />
              <div className="trait-groups" role="group" aria-label={criteria.length ? '선택한 기준' : '전체 기준'}>
                {availableGroups(criteria).map((id) => {
                  const item = traitGroupById.get(id);
                  const count = item.traits.filter((label) => traits.includes(label)).length;
                  return <button type="button" key={id} aria-pressed={id === group.id}
                    onClick={() => dispatch({ type: 'active', id })}>
                    <span>{item.label}</span>{count > 0 && <span className="detail-category-count">{count}</span>}
                  </button>;
                })}
              </div>
            </aside>
            <div className="detail-field">
              <h1 id="dining-title" tabIndex={-1} ref={heading}>{group.label}</h1>
              <div className="detail-options" role="group" aria-label={`${group.label} 세부 특성`} key={group.id}>
                {group.traits.map((label, index) => (
                  <button type="button" className="detail-option" key={label} aria-label={label}
                    style={{ '--option-order': index }}
                    aria-pressed={traits.includes(label)}
                    onClick={() => dispatch({ type: 'toggle-trait', label })}>
                    <span className="detail-option-mark" aria-hidden="true">{traits.includes(label) ? '✓' : ''}</span><span>{label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
          <footer className="trait-footer">
            <div className="trait-footer-left">
              <button type="button" className="food-secondary" onClick={() => dispatch({ type: 'criteria' })}>← 큰 특성</button>
              <div className="trait-selected" aria-label="선택한 세부 특성">{traits.map((label) => (
                <button type="button" key={label} aria-label={`${label} 선택 해제`}
                  onClick={() => dispatch({ type: 'toggle-trait', label })}>{label} ×</button>
              ))}</div>
            </div>
            <button type="submit" className="food-primary" disabled={!traits.length}>{conditions.meal} 메뉴 찾기 <span aria-hidden="true">↗</span></button>
          </footer>
        </form>
      )}

      {stage === 'results' && (
        <div className="trait-results">
          <div className="trait-results-header">
            <div><h1 id="dining-title" tabIndex={-1} ref={heading}>추천 메뉴</h1>
              <p className="trait-disclosure">{results.length}곳 · 가격과 영업시간은 방문 전 매장에 확인해 주세요.</p></div>
            <label>정렬 <select value={conditions.sort} onChange={(e) => patch('sort', e.target.value)}>
              <option value="match">특성 일치순</option><option value="price">낮은 가격순</option>
            </select></label>
          </div>
          <div className="trait-result-scroll">
            {!results.length && <p role="status">조건에 맞는 후보가 없어요. 예산을 늘리거나 특성을 바꿔보세요.</p>}
            {results.slice(0, visibleCount).map((place) => <MenuResult key={place.venueId} menu={chosenMenu(place)}
              selected={selected.includes(place.venueId)} conditions={conditions}
              onToggle={() => dispatch({ type: 'toggle', id: place.venueId })}
              onChange={(menu) => setMenuChoices((choices) => ({ ...choices, [place.venueId]: menu }))}
              onSave={onSave} />)}
            {results.length > visibleCount && (
              <button type="button" className="food-secondary more-results"
                onClick={() => setVisibleCount(visibleCount + resultsPerPage)}>
                추천 더 보기 <span aria-hidden="true">↓</span>
              </button>
            )}
          </div>
          <footer className="trait-footer">
            <button type="button" className="food-secondary" onClick={() => dispatch({ type: 'details' })}>← 세부 특성</button>
            <button type="button" className="food-secondary random-choice" disabled={!selected.length}
              onClick={() => {
                const candidates = results.filter((place) => selected.includes(place.venueId)).map(chosenMenu);
                const random = new Uint32Array(1);
                crypto.getRandomValues(random);
                onShowPlaces([candidates[Math.floor(random[0] / 4294967296 * candidates.length)]]);
              }}>오늘은 여기! 무작위 선택 ↗</button>
            <button type="button" className="food-primary" disabled={!selected.length}
              onClick={() => onShowPlaces(results.filter((place) => selected.includes(place.venueId)).map(chosenMenu))}>
              지도에 표시 · {selected.length}곳 <span aria-hidden="true">↗</span>
            </button>
          </footer>
        </div>
      )}
    </Modal>
  );
}

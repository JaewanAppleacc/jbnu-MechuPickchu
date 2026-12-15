import React, { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import CampusIntro from './CampusIntro.jsx';
import CampusMap from './CampusMap.jsx';
import DiningPanel from './DiningPanel.jsx';
import Modal from './Modal.jsx';
import './styles.css';

const PlansPanel = lazy(() => import('./PlansPanel.jsx'));

function App() {
  const [introActive, setIntroActive] = useState(
    () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const [introPlaying, setIntroPlaying] = useState(false);
  const [overlay, setOverlay] = useState('dining');
  const [plansReturn, setPlansReturn] = useState(null);
  const [initialChoice, setInitialChoice] = useState(null);
  const [mappedPlaces, setMappedPlaces] = useState([]);
  const launch = useRef(null);
  const startIntro = useCallback(() => setIntroPlaying(true), []);
  const finishIntro = useCallback(() => setIntroActive(false), []);

  useEffect(() => {
    if (!introActive && !overlay) launch.current?.focus({ preventScroll: true });
  }, [introActive, overlay]);

  function showPlaces(places) {
    setMappedPlaces(places);
    setOverlay(null);
  }

  function openPlans(choice = null) {
    setInitialChoice(choice);
    setPlansReturn(overlay);
    setOverlay('plans');
  }

  function closePlans() {
    setOverlay(plansReturn);
  }

  return (
    <>
      <CampusMap introActive={introActive} introPlaying={introPlaying} panelOpen={Boolean(overlay)} results={mappedPlaces} />
      {introActive && <CampusIntro onStart={startIntro} onFinish={finishIntro} />}
      {!introActive && <DiningPanel open={overlay === 'dining'} onClose={() => setOverlay(null)}
        onShowPlaces={showPlaces} onPlans={() => openPlans()}
        onSave={(place, meal) => openPlans({ restaurantId: place.id, meal })} />}
      {!introActive && overlay === 'plans' && (
        <Suspense fallback={<Modal open onClose={closePlans} labelId="plans-loading" className="plans-panel"><p id="plans-loading" className="plans-content" role="status">식사 계획을 여는 중…</p></Modal>}>
          <PlansPanel onClose={closePlans} initialChoice={initialChoice} />
        </Suspense>
      )}
      {!introActive && !overlay && (
        <div className="dining-launch">
          {Boolean(mappedPlaces.length) && <span>{mappedPlaces.length}곳 표시 중</span>}
          <button ref={launch} type="button" onClick={() => setOverlay('dining')}>
            {mappedPlaces.length ? '추천 다시 열기' : '식당 추천 열기'} <span aria-hidden="true">↗</span>
          </button>
          <button type="button" onClick={() => openPlans()}>내 식사 계획</button>
        </div>
      )}
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);

import React, { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import CampusIntro from './CampusIntro.jsx';
import CampusMap from './CampusMap.jsx';
import DiningPanel from './DiningPanel.jsx';
import Modal from './Modal.jsx';
import { db, mealAuth } from './firebaseClient.js';
import { createPlansRepository } from './plansRepository.js';
import { recentMeals } from './mealPlan.js';
import { restaurantsById } from './dining.js';

const repository = db && createPlansRepository(db);
import './styles.css';

const PlansPanel = lazy(() => import('./PlansPanel.jsx'));

function App() {
  const [introActive, setIntroActive] = useState(
    () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const [account, setAccount] = useState(null);
  const [history, setHistory] = useState({ uid: null, plans: [], ready: false });
  const [excludeRecent, setExcludeRecent] = useState(false);
  const [recommendRequest, setRecommendRequest] = useState(0);
  useEffect(() => mealAuth?.watch((user) => {
    setAccount(user);
    setExcludeRecent(false);
  }), []);
  useEffect(() => {
    if (!account || !repository) return;
    setHistory({ uid: account.uid, plans: [], ready: false });
    return repository.watch(account.uid,
      (plans) => setHistory({ uid: account.uid, plans, ready: true }),
      () => setHistory({ uid: account.uid, plans: [], ready: false }));
  }, [account]);
  const recentReady = Boolean(account && history.uid === account.uid && history.ready);
  const excludedMenus = recentReady && excludeRecent
    ? [...new Set(recentMeals(history.plans).map((plan) => restaurantsById.get(plan.restaurantId)?.menu).filter(Boolean))]
    : [];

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
        excludedMenus={excludedMenus} excludeRecent={excludeRecent && recentReady}
        recentReady={recentReady} onExcludeRecent={setExcludeRecent} recommendRequest={recommendRequest} signedIn={Boolean(account)}
        onSave={(place, meal) => openPlans({ restaurantId: place.id, meal })} />}
      {!introActive && overlay === 'plans' && (
        <Suspense fallback={<Modal open onClose={closePlans} labelId="plans-loading" className="plans-panel"><p id="plans-loading" className="plans-content" role="status">식사 계획을 여는 중…</p></Modal>}>
          <PlansPanel onClose={closePlans} initialChoice={initialChoice} onRecommend={() => {
            setExcludeRecent(true);
            setRecommendRequest((value) => value + 1);
            setOverlay('dining');
          }} />
        </Suspense>
      )}
      {!introActive && !overlay && (
        <div className="dining-launch">
          <span>메추픽추</span>
          {Boolean(mappedPlaces.length) && <span>{mappedPlaces.length}곳 표시 중</span>}
          <button ref={launch} type="button" onClick={() => setOverlay('dining')}>
            {mappedPlaces.length ? '추천 다시 열기' : '식당 추천 열기'} <span aria-hidden="true">↗</span>
          </button>
          <button type="button" onClick={() => openPlans()}>{account ? '내 식사 기록' : '로그인'}</button>
        </div>
      )}
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);

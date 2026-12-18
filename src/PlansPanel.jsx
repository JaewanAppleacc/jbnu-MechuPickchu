import React, { useEffect, useState } from 'react';
import Modal from './Modal.jsx';
import { db, firebaseStatus, mealAuth } from './firebaseClient.js';
import { createPlansRepository } from './plansRepository.js';
import { mealPlanCommands, recentMeals, seoulToday } from './mealPlan.js';
import { meals, restaurants, restaurantsById } from './dining.js';

const repository = db && createPlansRepository(db);
const empty = { uid: null, plans: [], loading: false, error: '' };

const friendlyErrors = {
  'auth/invalid-credential': '이메일 또는 비밀번호를 확인해 주세요.',
  'auth/email-already-in-use': '이미 가입한 이메일입니다. 로그인해 주세요.',
  'auth/weak-password': '비밀번호는 6자 이상 입력해 주세요.',
  'auth/network-request-failed': '인증 서버에 연결할 수 없어요. 연결 상태를 확인해 주세요.',
  'permission-denied': '현재 계정에서 이 계획에 접근할 수 없어요.',
  unavailable: '저장 서버에 연결할 수 없어요. 잠시 뒤 다시 시도해 주세요.',
};

function explain(error) {
  if (friendlyErrors[error.code]) return friendlyErrors[error.code];
  if (error.code === 'meal/duplicate' || !error.code) return error.message;
  return '요청을 처리하지 못했어요. 잠시 뒤 다시 시도해 주세요.';
}

export default function PlansPanel({ onClose, initialChoice, onRecommend }) {
  const [user, setUser] = useState(undefined);
  const [read, setRead] = useState(empty);
  const [retry, setRetry] = useState(0);
  const [register, setRegister] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [removeId, setRemoveId] = useState(null);
  const [draft, setDraft] = useState(() => initialChoice ? {
    date: seoulToday(), meal: initialChoice.meal, restaurantId: initialChoice.restaurantId, note: '',
  } : null);

  useEffect(() => mealAuth?.watch(setUser), []);

  useEffect(() => {
    if (!user || !repository) return undefined;
    setRead({ ...empty, uid: user.uid, loading: true });
    return repository.watch(user.uid, (plans) => setRead({ uid: user.uid, plans, loading: false, error: '' }),
      (err) => setRead({ ...empty, uid: user.uid, error: explain(err) }));
  }, [user, retry]);

  async function perform(action, success) {
    setBusy(true);
    setFeedback(null);
    try {
      await action();
      if (success) setFeedback({ text: success });
      return true;
    } catch (error) {
      setFeedback({ text: explain(error), error: true });
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function submitAuth(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const authenticate = register ? mealAuth.signUp : mealAuth.signIn;
    if (await perform(() => authenticate(String(data.get('email')).trim(), String(data.get('password'))))) setRegister(false);
  }

  async function submitPlan(event) {
    event.preventDefault();
    const action = draft.id ? mealPlanCommands.edit(draft) : mealPlanCommands.create(draft);
    if (await perform(() => action.execute(repository, user.uid), draft.id ? '계획을 수정했습니다.' : '계획을 저장했습니다.')) setDraft(null);
  }

  async function deletePlan(id) {
    if (await perform(() => mealPlanCommands.remove(id).execute(repository, user.uid), '계획을 삭제했습니다.')) {
      setRemoveId(null);
      if (draft?.id === id) setDraft(null);
    }
  }

  const plans = user && read.uid === user.uid ? read.plans : [];
  const starting = { date: seoulToday(), meal: '점심', restaurantId: restaurants[0].id, note: '' };
  let content = <p role="status">계정 상태를 확인하는 중…</p>;
  if (!mealAuth) {
    content = <p>Firebase 연결 설정을 완료하면 로그인과 식사 계획을 사용할 수 있어요.</p>;
  } else if (user === null) {
    content = (
      <form className="plan-form" onSubmit={submitAuth}>
        {initialChoice && <p>로그인하면 고른 메뉴를 계획에 담을 수 있어요.</p>}
        <label>이메일<input name="email" type="email" autoComplete="email" required /></label>
        <label>비밀번호<input name="password" type="password" minLength={6} autoComplete={register ? 'new-password' : 'current-password'} required /></label>
        <div className="plan-buttons">
          <button className="food-primary" type="submit" disabled={busy}>{register ? '계정 만들기' : '로그인'}</button>
          <button className="food-secondary" type="button" disabled={busy} onClick={() => { setRegister(!register); setFeedback(null); }}>{register ? '로그인 화면' : '회원가입'}</button>
        </div>
      </form>
    );
  } else if (user) {
    content = (
      <>
        <div className="plan-account">
          <span>{user.email}</span>
          <button className="food-secondary" type="button" disabled={busy} onClick={async () => {
            if (await perform(mealAuth.signOut, '로그아웃했습니다.')) {
              setDraft(null);
              setRemoveId(null);
            }
          }}>로그아웃</button>
        </div>
        <section className="recent-meals" aria-label="최근 먹은 메뉴">
          <div className="recent-meals-heading"><h2>최근 먹은 메뉴</h2><span>최근 7일</span></div>
          {read.loading || read.uid !== user.uid ? <p role="status">식사 기록을 불러오는 중…</p>
            : read.error ? <p role="alert">{read.error}</p>
              : recentMeals(plans).length ? <ul>{recentMeals(plans).map((plan) => {
                const place = restaurantsById.get(plan.restaurantId);
                return <li key={plan.id}><span><strong>{place?.menu ?? '이전 메뉴'}</strong><small>{place?.name}</small></span>
                  <time>{plan.date.slice(5)} · {plan.meal}</time></li>;
              })}</ul> : <p>계획에서 ‘먹었어요’를 누르면 여기에 기록돼요.</p>}
          <button type="button" className="food-primary" disabled={busy || read.loading || Boolean(read.error) || read.uid !== user.uid}
            onClick={onRecommend}>최근 먹은 메뉴 빼고 추천 ↗</button>
        </section>
        {draft ? (
          <form className="plan-form" onSubmit={submitPlan}>
            <h2>{draft.id ? '식사 계획 수정' : '식사 계획 저장'}</h2>
            <div className="plan-date-fields">
              <label>날짜<input type="date" required value={draft.date} disabled={Boolean(draft.id) || busy}
                onChange={(e) => setDraft({ ...draft, date: e.target.value })} /></label>
              <label>식사<select value={draft.meal} disabled={Boolean(draft.id) || busy} onChange={(e) => {
                const meal = e.target.value;
                const restaurantId = restaurantsById.get(draft.restaurantId)?.times.includes(meal)
                  ? draft.restaurantId : restaurants.find((place) => place.times.includes(meal)).id;
                setDraft({ ...draft, meal, restaurantId });
              }}>
                {meals.map((meal) => <option key={meal}>{meal}</option>)}
              </select></label>
            </div>
            <label>메뉴<select value={draft.restaurantId} required disabled={busy} onChange={(e) => setDraft({ ...draft, restaurantId: e.target.value })}>
              {!restaurantsById.has(draft.restaurantId) && <option value={draft.restaurantId}>메뉴를 다시 선택해 주세요</option>}
              {restaurants.filter((place) => place.times.includes(draft.meal)).map((place) => (
                <option key={place.id} value={place.id}>{place.menu} · {place.name}</option>
              ))}
            </select></label>
            <label>메모<input value={draft.note} maxLength={160} disabled={busy} onChange={(e) => setDraft({ ...draft, note: e.target.value })} /></label>
            <div className="plan-buttons">
              <button className="food-primary" type="submit" disabled={busy}>{draft.id ? '수정 저장' : '계획 저장'}</button>
              <button className="food-secondary" type="button" disabled={busy} onClick={() => setDraft(null)}>취소</button>
            </div>
          </form>
        ) : <button className="food-primary" type="button" onClick={() => setDraft(starting)}>새 식사 계획</button>}
        <section className="saved-plans" aria-label="저장된 계획">
          <h2>저장된 계획</h2>
          {read.error && read.uid === user.uid ? <p role="alert">{read.error} <button type="button" className="plain-button" onClick={() => setRetry(retry + 1)}>다시 조회</button></p>
            : read.loading || read.uid !== user.uid ? <p role="status">계획을 불러오는 중…</p>
              : !plans.length && <p>아직 저장된 식사 계획이 없어요.</p>}
          {plans.map((plan) => {
            const place = restaurantsById.get(plan.restaurantId);
            return (
              <article key={plan.id}>
                <p><small>{plan.date} · {plan.meal}{plan.completedAt ? ' · 식사 완료' : ''}</small><strong>{place?.menu ?? '이전 메뉴'}</strong>{plan.note && <span>{plan.note}</span>}</p>
                <div className="plan-buttons">
                  {removeId === plan.id ? (
                    <>
                      <button className="plain-button" type="button" disabled={busy} onClick={() => deletePlan(plan.id)}>삭제 확인</button>
                      <button className="plain-button" type="button" disabled={busy} onClick={() => setRemoveId(null)}>취소</button>
                    </>
                  ) : (
                    <>
                      <button className="plain-button" type="button" disabled={busy || plan.date > seoulToday()} onClick={() =>
                        perform(() => repository.complete(user.uid, plan.id, !plan.completedAt),
                          plan.completedAt ? '식사 완료 기록을 취소했습니다.' : '최근 먹은 메뉴에 기록했습니다.')
                      }>{plan.completedAt ? '완료 취소' : '먹었어요'}</button>
                      <button className="plain-button" type="button" disabled={busy || Boolean(plan.completedAt)} onClick={() => {
                        setDraft(plan); setRemoveId(null); setFeedback(null);
                      }}>수정</button>
                      <button className="plain-button" type="button" disabled={busy} onClick={() => setRemoveId(plan.id)}>삭제</button>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </section>
      </>
    );
  }

  return (
    <Modal open onClose={onClose} labelId="plans-title" className="plans-panel">
      <header className="trait-header">
        <div><p className="eyebrow">{firebaseStatus === 'emulator' ? '로컬 Firebase 시연' : '점심 · 저녁'}</p><h1 id="plans-title">내 식사 계획</h1></div>
        <div className="trait-actions"><button type="button" className="round-close" aria-label="식사 계획 닫기" onClick={onClose}>×</button></div>
      </header>
      <div className="plans-content">
        {feedback && <p className="plan-feedback" role={feedback.error ? 'alert' : 'status'}>{feedback.text}</p>}
        {content}
      </div>
    </Modal>
  );
}

import React, { useEffect, useRef, useState } from 'react';
import { AttributionControl, LngLatBounds, Map, Marker, Popup, ScaleControl, setWorkerUrl } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import { campus, places } from './campus.js';
import { won } from './dining.js';
import { emptyRoute, mapStyle } from './mapStyle.js';
import { routeTo, walkingMinutesTo, walkingOrigin } from './campusWalking.js';

const overview = { padding: 12, bearing: 0 };
const cameraEasing = (t) => 1 - (1 - t) ** 3;

setWorkerUrl(workerUrl);

function addPlace(map, place, rank, offset, onOpen) {
  const button = document.createElement('button');
  button.className = `place-pin place-pin--${rank ? 'result' : place.type}`;
  if (place.point === campus.gate) button.classList.add('place-pin--gate');
  button.type = 'button';
  button.setAttribute('aria-label', place.name);
  button.title = place.name;

  const dot = document.createElement('span');
  dot.className = 'place-pin-dot';
  dot.setAttribute('aria-hidden', 'true');
  if (rank) dot.textContent = rank;
  button.append(dot);
  if (rank || place.point === campus.gate) {
    const label = document.createElement('span');
    label.className = 'place-pin-label';
    label.textContent = rank ? place.name : '전북대 신정문';
    button.append(label);
  }

  const content = document.createElement('div');
  const name = document.createElement('h2');
  name.textContent = place.name;
  content.append(name);
  if (place.menu) {
    const menu = document.createElement('p');
    menu.className = 'place-menu';
    const dish = document.createElement('span');
    dish.textContent = place.menu;
    const price = document.createElement('strong');
    price.textContent = won(place.price);
    menu.append(dish, price);
    content.append(menu);
  }
  const walkingMinutes = walkingMinutesTo(place.venueId);
  if (walkingMinutes !== null) {
    const walk = document.createElement('p');
    walk.className = 'place-walk';
    const origin = document.createElement('span');
    origin.textContent = '공대 7호관에서';
    const time = document.createElement('strong');
    time.textContent = `도보 약 ${walkingMinutes}분`;
    walk.append(origin, time);
    content.append(walk);
  }

  const naver = document.createElement('a');
  naver.className = 'place-naver';
  const query = `전주 ${place.name}`;
  naver.href = `https://map.naver.com/p/search/${encodeURIComponent(query)}`;
  naver.target = '_blank';
  naver.rel = 'noopener noreferrer';
  naver.textContent = '네이버 지도';
  content.append(naver);
  const popup = new Popup({ offset: 20, closeButton: true, focusAfterOpen: false,
    maxWidth: 'min(390px, calc(100vw - 32px))', className: 'dining-place-popup' }).setDOMContent(content);
  if (onOpen) popup.on('open', onOpen);
  return new Marker({ element: button, offset }).setLngLat(place.point).setPopup(popup).addTo(map);
}

export default function CampusMap({ introActive, introPlaying, panelOpen, results }) {
  const canvas = useRef(null);
  const map = useRef(null);
  const baseMarkers = useRef([]);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [tilted, setTilted] = useState(false);
  const [routeChoice, setRouteChoice] = useState(null);
  const routePlace = (routeChoice?.results === results && results.find(({ venueId }) => venueId === routeChoice.venueId)) || results[0];
  const route = routeTo(routePlace?.venueId);

  useEffect(() => {
    let instance;
    try {
      instance = new Map({
        container: canvas.current,
        style: mapStyle,
        bounds: campus.bounds,
        fitBoundsOptions: overview,
        minZoom: 12,
        maxZoom: 19,
        maxPitch: 56,
        attributionControl: false,
        renderWorldCopies: false,
      });
    } catch {
      setFailed(true);
      return undefined;
    }

    map.current = instance;
    instance.addControl(new ScaleControl({ unit: 'metric', maxWidth: 100 }), 'bottom-left');
    instance.addControl(new AttributionControl({ compact: true }), 'bottom-right');
    instance.once('load', () => {
      setReady(true);
      setFailed(false);
    });
    instance.on('error', ({ sourceId }) => {
      if (!sourceId || sourceId === 'imagery') setFailed(true);
    });
    instance.on('sourcedata', ({ sourceId, isSourceLoaded }) => {
      if (sourceId === 'imagery' && isSourceLoaded) setFailed(false);
    });
    const markers = places.map((place) => addPlace(instance, place));
    baseMarkers.current = markers;
    return () => {
      markers.forEach((marker) => marker.remove());
      baseMarkers.current = [];
      instance.remove();
      map.current = null;
    };
  }, []);

  useEffect(() => {
    const instance = map.current;
    if (!introPlaying || !instance) return undefined;
    const camera = instance.cameraForBounds(campus.bounds, overview);
    if (!camera) return undefined;

    instance.jumpTo({ center: campus.gate, zoom: camera.zoom + 1.05, bearing: -15, pitch: 42 });
    const timer = window.setTimeout(() => {
      instance.easeTo({ ...camera, pitch: 0, duration: 1500, easing: cameraEasing });
    }, 490);
    return () => window.clearTimeout(timer);
  }, [introPlaying]);

  useEffect(() => {
    const instance = map.current;
    if (!instance || !results.length) return undefined;
    const duplicates = baseMarkers.current.filter((marker) => {
      const point = marker.getLngLat();
      return results.some((place) => Math.abs(point.lng - place.point[0]) < 0.00001
        && Math.abs(point.lat - place.point[1]) < 0.00001);
    });
    duplicates.forEach((marker) => { marker.getElement().hidden = true; });

    const positions = results.map(({ point }) => point.join(','));
    const markers = results.map((place, index) => {
      const shared = positions.flatMap((position, markerIndex) => position === positions[index] ? [markerIndex] : []);
      const offset = [(shared.indexOf(index) - (shared.length - 1) / 2) * 46, 0];
      return addPlace(instance, place, index + 1, offset, () => setRouteChoice({ results, venueId: place.venueId }));
    });
    const origin = document.createElement('div');
    origin.className = 'walking-origin';
    origin.textContent = '공과대학 7호관';
    const start = new Marker({ element: origin, anchor: 'bottom' }).setLngLat(walkingOrigin).addTo(instance);
    markers[0].togglePopup();
    return () => {
      start.remove();
      markers.forEach((marker) => marker.remove());
      duplicates.forEach((marker) => { marker.getElement().hidden = false; });
    };
  }, [results]);

  useEffect(() => {
    const instance = map.current;
    const source = ready && instance?.getSource('walking-route');
    if (!source) return;
    source.setData(route ? {
      type: 'Feature',
      properties: {},
      geometry: { type: 'LineString', coordinates: route },
    } : emptyRoute);
    if (!route) return;

    const bounds = new LngLatBounds();
    route.forEach((point) => bounds.extend(point));
    const inset = Math.min(100, Math.floor(canvas.current.clientWidth * .15));
    const padding = { left: inset, right: inset,
      top: Math.min(170, Math.floor(canvas.current.clientHeight * .45)), bottom: Math.max(inset, 95) };
    setTilted(false);
    instance.setLayoutProperty('buildings', 'visibility', 'none');
    instance.fitBounds(bounds, {
      padding, maxZoom: 17, bearing: 0, pitch: 0,
      duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 780,
    });
  }, [ready, route]);

  function setPerspective(next) {
    const instance = map.current;
    if (!instance || !ready) return;
    setTilted(next);
    instance.setLayoutProperty('buildings', 'visibility', next ? 'visible' : 'none');
    instance.easeTo({ pitch: next ? 47 : 0, bearing: next ? -14 : 0, duration: 750 });
  }

  function resetMap() {
    const instance = map.current;
    const camera = instance?.cameraForBounds(campus.bounds, overview);
    if (!camera) return;
    setTilted(false);
    if (ready) instance.setLayoutProperty('buildings', 'visibility', 'none');
    instance.easeTo({ ...camera, pitch: 0, duration: 680, easing: cameraEasing });
  }

  return (
    <main className={`map-stage${introActive ? ' map-stage--intro' : ''}${results.length ? ' map-stage--results' : ''}`} inert={introActive || panelOpen}>
      <div ref={canvas} className="map-canvas" aria-label={`${campus.landmark}과 전주캠퍼스 주변 지도`} />
      <div className="map-view map-ui" role="group" aria-label="지도 보기 방식">
        <button type="button" aria-pressed={!tilted} disabled={!ready} onClick={() => setPerspective(false)}>위성</button>
        <button type="button" aria-pressed={tilted} disabled={!ready} onClick={() => setPerspective(true)}>입체</button>
      </div>
      <div className="map-tools map-ui" role="group" aria-label="지도 조작">
        <div className="tool-group">
          <button type="button" aria-label="지도 확대" title="지도 확대" onClick={() => map.current?.zoomIn()}>+</button>
          <button type="button" aria-label="지도 축소" title="지도 축소" onClick={() => map.current?.zoomOut()}>−</button>
        </div>
        <div className="tool-group">
          <button type="button" aria-label="처음 지도 범위로 돌아가기" title="처음 지도 범위로 돌아가기" onClick={resetMap}>
            <span className="center-icon" aria-hidden="true" />
          </button>
        </div>
      </div>
      {(!ready || failed) && (
        <div className="map-status" role="status">
          {failed ? '위성 지도를 불러오지 못했습니다.' : '위성 지도를 불러오는 중…'}
        </div>
      )}
    </main>
  );
}

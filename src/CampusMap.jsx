import React, { useEffect, useRef, useState } from 'react';
import { AttributionControl, LngLatBounds, Map, Marker, Popup, ScaleControl, setWorkerUrl } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import { campus, places } from './campus.js';
import { won } from './dining.js';
import { mapStyle } from './mapStyle.js';

const overview = { padding: 12, bearing: 0 };
const cameraEasing = (t) => 1 - (1 - t) ** 3;

setWorkerUrl(workerUrl);

function addPlace(map, place, rank, offset) {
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
  const name = document.createElement('strong');
  name.textContent = place.name;
  content.append(name);
  if (rank || place.address) {
    const note = document.createElement('small');
    note.textContent = rank ? `${place.menu} · ${won(place.price)} · ${place.priceNote}` : place.address;
    content.append(note);
  }

  const distance = document.createElement('p');
  distance.className = 'place-distance';
  const locate = document.createElement('button');
  locate.className = 'place-locate';
  locate.type = 'button';
  locate.textContent = '내 위치에서 거리 보기';
  let busy = false;
  function measure() {
    if (busy) return;
    if (!navigator.geolocation) {
      distance.textContent = '이 브라우저는 위치 확인을 지원하지 않아요.';
      return;
    }
    busy = true;
    locate.disabled = true;
    distance.textContent = '현재 위치를 확인하고 있어요…';
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      const radians = Math.PI / 180;
      const lat1 = coords.latitude * radians;
      const lat2 = place.point[1] * radians;
      const dLat = lat2 - lat1;
      const dLon = (place.point[0] - coords.longitude) * radians;
      const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
      const meters = 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
      distance.textContent = '직선거리 약 ' + (meters < 1000 ? Math.round(meters / 10) * 10 + 'm' : (meters / 1000).toFixed(1) + 'km');
      busy = false;
      locate.disabled = false;
    }, (error) => {
      distance.textContent = error.code === 1 ? '위치 권한을 허용하면 거리를 볼 수 있어요.' : '현재 위치를 확인할 수 없어요. 다시 시도해 주세요.';
      busy = false;
      locate.disabled = false;
    }, { timeout: 12000, maximumAge: 60000 });
  }
  locate.addEventListener('click', measure);
  content.append(distance, locate);
  const naver = document.createElement('a');
  naver.className = 'place-naver';
  const query = `전주 ${place.name}`;
  naver.href = `https://map.naver.com/p/search/${encodeURIComponent(query)}`;
  naver.target = '_blank';
  naver.rel = 'noopener noreferrer';
  naver.textContent = '네이버 지도에서 찾기 ↗';
  content.append(naver);
  const popup = new Popup({ offset: 20, closeButton: true, maxWidth: '290px', className: 'dining-place-popup' }).setDOMContent(content);
  popup.on('open', measure);
  return new Marker({ element: button, offset }).setLngLat(place.point).setPopup(popup).addTo(map);
}

export default function CampusMap({ introActive, introPlaying, panelOpen, results }) {
  const canvas = useRef(null);
  const map = useRef(null);
  const baseMarkers = useRef([]);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [tilted, setTilted] = useState(false);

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

    const bounds = new LngLatBounds();
    const positions = results.map(({ point }) => point.join(','));
    const markers = results.map((place, index) => {
      bounds.extend(place.point);
      const shared = positions.flatMap((position, markerIndex) => position === positions[index] ? [markerIndex] : []);
      const offset = [(shared.indexOf(index) - (shared.length - 1) / 2) * 46, 0];
      return addPlace(instance, place, index + 1, offset);
    });
    const timer = window.setTimeout(() => {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const duration = reduced ? 0 : 850;
      setTilted(false);
      if (instance.getLayer('buildings')) instance.setLayoutProperty('buildings', 'visibility', 'none');
      if (results.length === 1) {
        instance.easeTo({ center: results[0].point, zoom: 16.8, bearing: 0, pitch: 0, duration });
      } else {
        const edge = Math.min(92, Math.floor(canvas.current.clientWidth * 0.15));
        const padding = { left: edge, right: edge, top: edge, bottom: Math.max(edge, 118) };
        const camera = instance.cameraForBounds(bounds, { bearing: 0, padding, maxZoom: 17 });
        if (camera) instance.easeTo({ ...camera, pitch: 0, duration });
      }
    }, 175);
    return () => {
      window.clearTimeout(timer);
      markers.forEach((marker) => marker.remove());
      duplicates.forEach((marker) => { marker.getElement().hidden = false; });
    };
  }, [results]);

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

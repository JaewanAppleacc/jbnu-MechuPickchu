import React, { useEffect, useRef, useState } from 'react';
import { campus } from './campus.js';

const DURATION = 2100;
const PHOTO_LOAD_LIMIT = 2500;

export default function CampusIntro({ onStart, onFinish }) {
  const image = useRef(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    const timeout = window.setTimeout(onFinish, PHOTO_LOAD_LIMIT);
    image.current.decode().then(
      () => {
        window.clearTimeout(timeout);
        if (!active) return;
        setReady(true);
        onStart();
      },
      () => {
        if (active) onFinish();
      },
    );
    return () => {
      active = false;
      window.clearTimeout(timeout);
    };
  }, [onStart, onFinish]);

  useEffect(() => {
    if (!ready) return undefined;
    const timeout = window.setTimeout(onFinish, DURATION);
    return () => window.clearTimeout(timeout);
  }, [ready, onFinish]);

  return (
    <section
      aria-label="전북대학교 캠퍼스 인트로"
      className={`intro${ready ? ' intro--playing' : ''}`}
      style={{ '--intro-duration': `${DURATION}ms` }}
    >
      <div className="intro-scene" aria-hidden="true">
        <img
          className="intro-photo"
          ref={image}
          src={campus.photo.url}
          width={campus.photo.width}
          height={campus.photo.height}
          alt=""
          fetchPriority="high"
        />
        <div className="intro-title">
          <span>JEONBUK NATIONAL UNIVERSITY</span>
          <strong>전주캠퍼스</strong>
        </div>
      </div>
    </section>
  );
}

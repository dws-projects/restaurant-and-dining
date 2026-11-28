import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { loadThree, createScene } from '../scene3d.js';

/* The 3D restaurant. Calls onFail() if WebGL or the three.js CDN file is not available,
   so the page can fall back to the Plan view. */
const Stage3D = forwardRef(function Stage3D({ tables, area, booked, guests, sel, onPick, onFail }, ref) {
  const cv = useRef(null);
  const ov = useRef(null);
  const sc = useRef(null);
  const [ready, setReady] = useState(false);
  const live = useRef({});
  live.current = { area, booked, guests, sel, onPick, onFail };

  useImperativeHandle(ref, () => ({ view: (n) => sc.current && sc.current.setView(n) }), []);

  useEffect(() => {
    let dead = false;
    let scene = null;
    loadThree()
      .then((THREE) => {
        if (dead || !cv.current) return;
        try {
          scene = createScene(THREE, cv.current, ov.current, tables, (id, s) => live.current.onPick(id, s), () => live.current.onFail());
          sc.current = scene;
          const l = live.current;
          scene.setArea(l.area);
          scene.update({ booked: l.booked, guests: l.guests, sel: l.sel });
          setReady(true);
        } catch (e) {
          console.warn('3D view not available:', e);
          live.current.onFail();
        }
      })
      .catch(() => !dead && live.current.onFail());
    return () => {
      dead = true;
      sc.current = null;
      if (scene) scene.dispose();
    };
    // the scene is built once; later changes arrive through the effects below
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    try {
      if (sc.current) sc.current.setArea(area);
    } catch (e) {
      live.current.onFail();
    }
  }, [area, ready]);

  useEffect(() => {
    try {
      if (sc.current) sc.current.update({ booked, guests, sel });
    } catch (e) {
      live.current.onFail();
    }
  }, [booked, guests, sel, area, ready]);

  return (
    <div className="stage">
      <canvas ref={cv} aria-label="3D view of the restaurant. Drag to rotate, pinch or scroll to zoom, tap a table to select it." />
      <div className="tgs" ref={ov} aria-hidden="true"></div>
      {!ready && <div className="ldg">Setting the tables…</div>}
      <div className="vbtn">
        <button onClick={() => sc.current && sc.current.setView('over')}>Overview</button>
        <button onClick={() => sc.current && sc.current.setView('top')}>Top</button>
        <button onClick={() => sc.current && sc.current.setView('eye')}>Eye level</button>
      </div>
      <div className="hint">Drag to look around · Pinch to zoom · Tap a table</div>
    </div>
  );
});

export default Stage3D;

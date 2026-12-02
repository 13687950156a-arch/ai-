import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Heart, Star } from "lucide-react";
import "./CornerDog.css";
import useDogFetch from "./useDogFetch";

// Adapted from David Khourshid's Meshi the CSS Dog:
// https://codepen.io/davidkpiano/pen/ZpRXGj
function Tail({ segments = 8 }) {
  return <div className="meshiTail">{segments > 1 && <Tail segments={segments - 1} />}</div>;
}

export default function CornerDog({ hidden }) {
  const [affection, setAffection] = useState(null);
  const burstId = useRef(0);
  const [sleeping, setSleeping] = useState(document.hidden);
  const [position, setPosition] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [petting, setPetting] = useState(false);
  const ball = useRef(null);
  const ballButton = useRef(null);
  const pointer = useRef(null);
  const stage = useRef(null);
  const drag = useRef(null);
  const suppressClick = useRef(false);
  const timer = useRef(null);
  const fetchGame = useDogFetch({ stage, ballButton, hidden, setPosition });
  const playing = fetchGame.phase !== "idle";
  const fetchingPose = ["chase", "pickup", "return"].includes(fetchGame.phase);
  useEffect(() => {
    if (playing || hidden) {
      clearTimeout(timer.current);
      setAffection(null);
    }
  }, [playing, hidden]);
  const constrain = (x, y) => ({
    x: Math.max(4, Math.min(x, innerWidth - (stage.current?.offsetWidth || 100) - 4)),
    y: Math.max(4, Math.min(y, innerHeight - (stage.current?.offsetHeight || 150) - 4)),
  });
  useEffect(() => {
    const sync = () => setSleeping(document.hidden);
    const resize = () => setPosition(previous => previous ? constrain(previous.x, previous.y) : null);
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("resize", resize);
    return () => { document.removeEventListener("visibilitychange", sync); window.removeEventListener("resize", resize); clearTimeout(timer.current); };
  }, []);

  useEffect(() => {
    if (hidden) return;
    let frame = 0;
    const look = () => {
      frame = 0;
      if (document.hidden || !stage.current) return;
      let target = pointer.current;
      if (playing && fetchGame.phase !== "return" && ball.current) {
        const rect = ball.current.getBoundingClientRect();
        target = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
      }
      if (!target) return;
      const face = stage.current.querySelector(".meshiDog").getBoundingClientRect();
      const dx = target.x - (face.left + face.width / 2);
      const dy = target.y - (face.top + face.height / 2);
      const distance = Math.hypot(dx, dy);
      const amount = Math.min(distance / 70, 1) * 4;
      stage.current.style.setProperty("--meshi-look-x", `${distance ? dx / distance * amount : 0}px`);
      stage.current.style.setProperty("--meshi-look-y", `${distance ? dy / distance * amount : 0}px`);
      const headLimit = playing ? 5 : 18;
      stage.current.style.setProperty("--meshi-head-turn", `${Math.max(-headLimit, Math.min(headLimit, dx / 12))}deg`);
      if (playing) frame = requestAnimationFrame(look);
    };
    const track = event => {
      pointer.current = { x: event.clientX, y: event.clientY };
      if (!frame) frame = requestAnimationFrame(look);
    };
    window.addEventListener("pointermove", track, { passive: true });
    frame = requestAnimationFrame(look);
    return () => { window.removeEventListener("pointermove", track); cancelAnimationFrame(frame); };
  }, [hidden, playing, fetchGame.phase]);

  const grab = event => {
    if (fetchGame.busy.current || !event.isPrimary || event.button !== 0) return;
    const rect = stage.current.getBoundingClientRect();
    suppressClick.current = false;
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, left: rect.left, top: rect.top, moved: false };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const move = event => {
    const current = drag.current;
    if (!current || current.id !== event.pointerId) return;
    const dx = event.clientX - current.x, dy = event.clientY - current.y;
    if (!current.moved && Math.hypot(dx, dy) < 6) return;
    current.moved = true;
    suppressClick.current = true;
    setDragging(true);
    setPetting(false);
    clearTimeout(timer.current);
    setAffection(null);
    setPosition(constrain(current.left + dx, current.top + dy));
  };
  const release = event => {
    if (drag.current?.id !== event.pointerId) return;
    drag.current = null;
    setDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  };

  const pet = event => {
    if (suppressClick.current && event.detail !== 0) { suppressClick.current = false; return; }
    suppressClick.current = false;
    if (fetchGame.busy.current || hidden) return;
    clearTimeout(timer.current);
    setAffection({ id: ++burstId.current, particles: Array.from({ length: 29 }, (_, index) => ({
      heart: index === 0,
      x: index === 0 ? 0 : (Math.random() - .5) * 256,
      y: index === 0 ? -20 : 40 - Math.random() * 160,
      turn: (Math.random() - .5) * 60,
      delay: index === 0 ? 0 : Math.random() * 200,
      size: index === 0 ? 21 : 4 + Math.random() * 5,
    })) });
    timer.current = setTimeout(() => setAffection(null), 3100);
  };
  return createPortal(
    <aside ref={stage} data-fetch-phase={fetchGame.phase} style={{ "--meshi-direction": fetchGame.direction, ...(position ? { left: position.x, top: position.y, right: "auto", bottom: "auto" } : {}) }} className={`cornerDog${sleeping ? " isSleeping" : ""}${dragging ? " isDragging" : ""}${petting && !dragging && !playing ? " isPetting" : ""}${playing ? " isPlayingBall" : ""}${fetchingPose ? " isFetchingPose" : ""}`} hidden={hidden} aria-label="小狗">
      {affection && <span key={affection.id} className="meshiAffection" aria-hidden="true">
        {affection.particles.map((particle, index) => {
          const Icon = particle.heart ? Heart : Star;
          return <span key={index} className={`meshiAffectionParticle${particle.heart ? " isHeart" : ""}`} style={{ "--burst-x": `${particle.x}px`, "--burst-y": `${particle.y}px`, "--burst-turn": `${particle.turn}deg`, animationDelay: `${particle.delay}ms` }}><Icon size={particle.size} fill="currentColor" strokeWidth={1.5} /></span>;
        })}
      </span>}
      <div className="cornerDogScale">
        <button className="meshiDog" type="button" aria-label="摸摸小狗" title="点击摸摸，按住拖动" onClick={pet} onPointerDown={grab} onPointerMove={move} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}>
          <div className="meshiPaws" aria-hidden="true"><i /><i /><i /><i /></div>
          <div className="meshiBody" aria-hidden="true"><Tail /></div>
          <div className="meshiTorso" aria-hidden="true" />
          <div className="meshiHeadAim" aria-hidden="true" onPointerEnter={event => { if (event.pointerType !== "touch" && !drag.current?.moved) setPetting(true); }} onPointerLeave={() => setPetting(false)}><div className="meshiHead">
            <div className="meshiEars"><i /><i /></div>
            <div className="meshiEyes"><i /><i /></div>
            <div className="meshiMuzzle"><div className="meshiTongue" /></div>
          </div></div>
        </button>
      </div>
      <button ref={ballButton} className="meshiBallButton" style={fetchGame.ballPosition ? { position: "fixed", left: fetchGame.ballPosition.x, top: fetchGame.ballPosition.y, right: "auto", bottom: "auto" } : undefined} type="button" aria-label="和小狗玩球" title="拖动小球，松手扔出" {...fetchGame.handlers}>
        <span ref={ball} className="meshiBall" aria-hidden="true" />
      </button>
    </aside>, document.body,
  );
}

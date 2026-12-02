import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Heart, Snowflake } from "lucide-react";
import "./CornerCat.css";

// Last Tick's free cat sheets use 32px cells in an 11-column atlas.
const coats = [
  { file: "gray", name: "灰猫", color: "#787d87" },
  { file: "white", name: "白猫", color: "#f3f3ed" },
  { file: "ginger", name: "橘猫", color: "#e3ac63" },
  { file: "pink-bow", name: "粉色蝴蝶结", icon: Heart },
  { file: "santa", name: "圣诞帽", icon: Snowflake },
];
const clampPosition = (x, y) => ({ x: Math.max(8, Math.min(x, innerWidth - 104)), y: Math.max(0, Math.min(y, innerHeight - 104)) });
const animations = {
  idle: { row: 36, frames: 9 },
  meow: { row: 28, frames: 3 },
  paw: { row: 44, frames: 8 },
  yawn: { row: 32, frames: 7 },
  sleep: { row: 14, frames: 2 },
  carried: { row: 52, frames: 4 },
  landing: { row: 0, frames: 1 },
};

export default function CornerCat({ hidden }) {
  const [coat, setCoat] = useState("ginger");
  const [position, setPosition] = useState(null);
  const [anchorLeft, setAnchorLeft] = useState(12);
  const [anchorTop, setAnchorTop] = useState(0);
  const [mode, setMode] = useState("idle");
  const [affection, setAffection] = useState(0);
  const [tick, setTick] = useState(0);
  const [paused, setPaused] = useState(document.hidden);
  const [dragging, setDragging] = useState(false);
  const [facing, setFacing] = useState(0);
  const stage = useRef(null);
  const drag = useRef(null);
  const moved = useRef(false);
  const timer = useRef(null);
  const petCount = useRef(0);
  const action = mode === "meow" || mode === "paw";
  useLayoutEffect(() => {
    const brand = document.querySelector(".siteHeader .brand");
    if (!brand) return;
    const header = document.querySelector(".siteHeader");
    const align = () => {
      const cell = innerWidth <= 760 ? 64 : 80;
      setAnchorLeft(innerWidth <= 760 ? 0 : Math.max(8, brand.getBoundingClientRect().left - 104));
      const box = header.getBoundingClientRect();
      setAnchorTop(box.top + (box.height - cell) / 2);
    };
    align();
    const observer = new ResizeObserver(align);
    observer.observe(brand);
    observer.observe(header);
    window.addEventListener("resize", align);
    return () => { observer.disconnect(); window.removeEventListener("resize", align); };
  }, []);

  useEffect(() => {
    const visibility = () => setPaused(document.hidden);
    const resize = () => setPosition(p => p ? clampPosition(p.x, p.y) : p);
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("resize", resize);
    return () => {
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("resize", resize);
      clearTimeout(timer.current);
    };
  }, []);
  useEffect(() => {
    if (hidden || paused || mode === "landing" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const interval = setInterval(() => setTick(t => t + 1), mode === "idle" ? 240 : mode === "sleep" ? 850 : 180);
    return () => clearInterval(interval);
  }, [hidden, paused, mode]);
  useEffect(() => {
    setTick(0);
    if (hidden || paused) return;
    const durations = { idle: 20000, meow: 2300, paw: 2300, yawn: 1440, landing: 350 };
    const advance = () => setMode(mode === "idle" ? "yawn" : "idle");
    const arm = () => {
      clearTimeout(timer.current);
      if (durations[mode]) timer.current = setTimeout(advance, durations[mode]);
    };
    arm();
    // Page activity postpones the occasional yawn; grooming keeps looping.
    const events = ["pointermove", "pointerdown", "keydown", "scroll"];
    if (mode === "idle") events.forEach(name => window.addEventListener(name, arm, { passive: true, capture: true }));
    return () => {
      clearTimeout(timer.current);
      events.forEach(name => window.removeEventListener(name, arm, true));
    };
  }, [mode, hidden, paused, affection]);
  useEffect(() => {
    if (hidden) { setMode("idle"); clearTimeout(timer.current); return; }
    const look = event => {
      if (event.pointerType === "touch" || !stage.current) return;
      const box = stage.current.getBoundingClientRect();
      const dx = event.clientX - box.left - box.width / 2;
      setFacing(dx < -90 ? -1 : 0);
    };
    window.addEventListener("pointermove", look, { passive: true });
    return () => window.removeEventListener("pointermove", look);
  }, [hidden]);

  const pet = event => {
    if (moved.current && event.detail !== 0) { moved.current = false; return; }
    setTick(0);
    setAffection(value => value + 1);
    setMode(++petCount.current % 3 === 0 ? "paw" : "meow");
  };
  const grab = event => {
    if (!event.isPrimary || event.button !== 0) return;
    const box = stage.current.getBoundingClientRect();
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, left: box.left, top: box.top };
    moved.current = false;
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const move = event => {
    const start = drag.current;
    if (!start || start.id !== event.pointerId) return;
    const dx = event.clientX - start.x, dy = event.clientY - start.y;
    if (Math.hypot(dx, dy) < 6 && !moved.current) return;
    if (!moved.current) { setMode("carried"); setTick(0); }
    moved.current = true;
    setDragging(true);
    setPosition(clampPosition(start.left + dx, start.top + dy));
  };
  const release = event => {
    if (drag.current?.id !== event.pointerId) return;
    drag.current = null;
    setDragging(false);
    if (moved.current) setMode("landing");
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  };
  const animation = animations[mode];
  const column = mode === "yawn" ? Math.min(tick, animation.frames - 1) : tick % animation.frames;
  const row = animation.row;
  const accessory = coat === "pink-bow" || coat === "santa";
  const sheet = `${import.meta.env.BASE_URL}characters/pixel-cat/${accessory ? "ginger" : coat}.png`;
  const spriteStyle = { backgroundImage: `url("${sheet}")`, backgroundPosition: `calc(${-column} * var(--cat-cell)) calc(${-row} * var(--cat-cell))`, transform: facing === -1 ? "scaleX(-1)" : undefined };
  return createPortal(<aside ref={stage} hidden={hidden} data-cat-mode={mode} className={`cornerCat${dragging ? " isDragging" : ""}`} aria-label="像素小猫" style={position ? { left: position.x, top: position.y, right: "auto", bottom: "auto" } : { left: anchorLeft, top: anchorTop }}>
    <div className="cornerCatCoats" role="group" aria-label="小猫样式">
      {coats.map(({ file, name, color, icon: Icon }) => <button key={file} type="button" aria-label={name} aria-pressed={coat === file} title={name} onClick={() => { setCoat(file); setMode("idle"); setAffection(value => value + 1); }}>{Icon ? <Icon size={13} /> : <span style={{ background: color }} />}</button>)}
    </div>
    {action && <Heart key={affection} className="cornerCatHeart" size={18} fill="currentColor" aria-hidden="true" />}
    {mode === "sleep" && <span className="cornerCatSleep" aria-hidden="true">z<span>z</span></span>}
    <button type="button" className="cornerCatPet" aria-label="摸摸小猫" title="点击摸摸，按住拖动" onClick={pet} onPointerDown={grab} onPointerMove={move} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}>
      <span className="cornerCatSprite" aria-hidden="true" style={spriteStyle} />
      {accessory && <span className="cornerCatSprite cornerCatAccessory" aria-hidden="true" style={{ ...spriteStyle, backgroundImage: `url("${import.meta.env.BASE_URL}characters/pixel-cat/${coat}.png")` }} />}
    </button>
  </aside>, document.body);
}

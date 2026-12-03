import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import "./NavPixelFriends.css";
import penguinOriginal from "./assets/nav-penguin-original.png";

const cat = [
  "..KK........KK..", "..KDK......KDK..", "..KDDKKKKKKDDK..",
  "..KDDDDDDDDDDK..", "..KDDDDDDDDDDK..", "..KDDDDDDDDDDK..",
  "..KDDYDDDDYDDK..", "..KDDYDDDDYDDK..", "..KDDYDDDDYDDK..",
  "..KDDDDDDDDDDK..", "...KDDDDDDDDK...", "....KDDDDDDK....",
  "....KDDDDDDK....", "....KDDDDDDK.K..", "...KDDDDDDDKDK..",
  "...KDDDDDDDDDK..", "...KDDDDDDDDK...", "....KKKKKKKK....",
];
const penguin = [
  "......KKKK......", "....KKDDDDKK....", "...KDDDDDDDDK...",
  "..KDDDWWWWDDDK..", "..KDDWWWWWWDDK..", ".KDDDWWKWWWDDDK.",
  ".KDDWWWKWWWWDDK.", ".KDOOWWWWWWWDDK.", ".KOOOWWWWWWWDDK.",
  ".KDDWWWWWWWWDDK.", ".KDDWWWWWWWWDDK.", ".KDDWWWWWWWWDDK.",
  ".KDDWWWWWWWWDDK.", "..KDDWWWWWWDDK..", "..KDDDWWWWDDDK..",
  "...KDDDDDDDDK...", "....KKKKKKKK....", "....OOO..OOO....",
];
const palette = { K: "#090b0e", D: "#222630", W: "#f1f3f3", Y: "#f8ce57", O: "#efb34e" };
function PixelDrawing({ rows, name }) {
  if (name === "企鹅") return <svg viewBox="48 38 110 122" width="36" height="40" aria-hidden="true">
    <defs><clipPath id="navPenguinSilhouette"><polygon points="85,39 124,39 124,46 140,46 140,54 148,54 148,69 155,69 155,129 148,129 148,144 140,144 140,153 124,153 124,160 48,160 48,145 56,145 56,130 63,130 63,114 56,114 56,69 63,69 63,54 70,54 70,46 85,46" /></clipPath></defs>
    <image href={penguinOriginal} x="0" y="0" width="171" height="160" clipPath="url(#navPenguinSilhouette)" />
    <g className="navPenguinScarf" shapeRendering="crispEdges">
      <path d="M65 111H145V125H133V130H77V125H65Z" fill="#2c587c" />
      <path d="M69 113H141V122H129V126H80V122H69Z" fill="#5a9fd3" />
      <path d="M74 114H135V117H74Z" fill="#a5d0ec" />
      <path d="M97 122H114V160H110V166H106V162H102V166H97Z" fill="#2c587c" />
      <path d="M100 125H111V158H100Z" fill="#5a9fd3" />
      <path d="M101 127H104V155H101Z" fill="#a5d0ec" />
      <rect x="96" y="121" width="18" height="10" fill="#72b2de" />
    </g>
    <g className="navPenguinHeadphones" shapeRendering="crispEdges">
      <path d="M57 87V55H66V40H81V27H128V34H144V47H158V87" fill="none" stroke="#172737" strokeWidth="14" />
      <path d="M57 80V55H66V40H81V27H128V34H144V47H158V80" fill="none" stroke="#5a9fdb" strokeWidth="8" />
      <rect x="44" y="73" width="28" height="40" fill="#172737" />
      <rect x="49" y="78" width="18" height="30" fill="#4387c2" />
      <rect x="49" y="78" width="5" height="19" fill="#edf7ff" />
      <rect x="143" y="73" width="28" height="40" fill="#172737" />
      <rect x="148" y="78" width="18" height="30" fill="#5a9fdb" />
      <rect x="148" y="78" width="5" height="20" fill="#edf7ff" />
      <rect x="82" y="22" width="34" height="4" fill="#edf7ff" />
    </g>
  </svg>;
  return <svg viewBox="0 0 16 18" width="32" height="36" shapeRendering="crispEdges" aria-hidden="true">
    {rows.flatMap((row, y) => [...row].map((p, x) => palette[p] && <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={palette[p]} className={p === "Y" ? "navPixelEye" : undefined} />))}
  </svg>;
}
export default function NavPixelFriends({ hidden }) {
  const [left, setLeft] = useState(0);
  const [top, setTop] = useState(0);
  const [active, setActive] = useState(false);
  const [paused, setPaused] = useState(document.hidden);
  const timer = useRef(null);
  useLayoutEffect(() => {
    const nav = document.querySelector(".siteHeader .nav");
    const align = () => {
      const cat = document.querySelector(".cornerCat")?.getBoundingClientRect();
      const center = cat ? cat.left + cat.width / 2 : 32;
      setLeft(Math.max(4, Math.min(innerWidth - 44, innerWidth - center - 20)));
      const header = document.querySelector(".siteHeader").getBoundingClientRect();
      setTop(header.top + (header.height - 44) / 2);
    };
    align();
    const observer = new ResizeObserver(align);
    if (nav) observer.observe(nav);
    const catNode = document.querySelector(".cornerCat");
    if (catNode) observer.observe(catNode);
    window.addEventListener("resize", align);
    return () => { observer.disconnect(); window.removeEventListener("resize", align); };
  }, []);
  useEffect(() => {
    const visibility = () => setPaused(document.hidden);
    document.addEventListener("visibilitychange", visibility);
    return () => { clearTimeout(timer.current); document.removeEventListener("visibilitychange", visibility); };
  }, []);
  useEffect(() => { if (hidden) { clearTimeout(timer.current); setActive(false); } }, [hidden]);
  const greet = () => {
    clearTimeout(timer.current);
    setActive(true);
    timer.current = setTimeout(() => setActive(false), 1100);
  };
  return createPortal(<div className={`navPixelFriends${paused ? " isPaused" : ""}`} style={{ left, top }} hidden={hidden} aria-label="导航栏像素伙伴">
    <button type="button" className={`navPixelFriend${active ? " isHappy" : ""}`} onClick={greet} aria-label="摸摸企鹅" title="摸摸企鹅">
      <PixelDrawing rows={penguin} name="企鹅" />
      {active && <span className="navPixelSpark" aria-hidden="true">♥</span>}
    </button>
  </div>, document.body);
}

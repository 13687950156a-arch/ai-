import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ballTrajectory, runProgress, BALL_BUTTON_SIZE } from "./dogFetchMotion";

export default function useDogFetch({ stage, ballButton, hidden, setPosition }) {
  const [phase, setPhase] = useState("idle");
  const [ballPosition, setBallPosition] = useState(null);
  const [direction, setDirection] = useState(1);
  const press = useRef(null);
  const home = useRef(null);
  const sequence = useRef(null);
  const suppress = useRef(false);
  const busy = useRef(false);
  const resetRef = useRef(null);
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

  const reset = () => {
    sequence.current?.kill();
    press.current = null;
    busy.current = false;
    if (home.current && stage.current) {
      const position = { x: clamp(home.current.x, 4, innerWidth - stage.current.offsetWidth - 4), y: clamp(home.current.y, 4, innerHeight - stage.current.offsetHeight - 4) };
      gsap.set(stage.current, { left: position.x, top: position.y, right: "auto", bottom: "auto" });
      setPosition(position);
    }
    if (ballButton.current) gsap.set(ballButton.current, { clearProps: "left,top,right,bottom,position" });
    stage.current?.style.removeProperty("--meshi-run-intensity");
    ["--meshi-step", "--meshi-step-inverse", "--meshi-lift", "--meshi-lift-inverse", "--meshi-bob"].forEach(name => stage.current?.style.removeProperty(name));
    ballButton.current?.style.removeProperty("--ball-roll");
    home.current = null;
    setBallPosition(null);
    setPhase("idle");
  };
  resetRef.current = reset;
  useEffect(() => {
    const resize = () => { if (busy.current) resetRef.current(); };
    window.addEventListener("resize", resize);
    return () => { window.removeEventListener("resize", resize); sequence.current?.kill(); };
  }, []);
  useEffect(() => { if (hidden && busy.current) resetRef.current(); }, [hidden]);

  const throwBall = (x, y, vx, vy) => {
    const node = stage.current, ball = ballButton.current;
    if (!node || !ball) return;
    busy.current = true;
    setPhase("flight");
    const rect = node.getBoundingClientRect();
    home.current ||= { x: rect.left, y: rect.top };
    setPosition({ x: rect.left, y: rect.top });
    setBallPosition({ x, y });
    const flight = ballTrajectory({ x, y, vx, vy, width: innerWidth, height: innerHeight });
    const dogX = clamp(flight.landing.x - rect.width / 2 + BALL_BUTTON_SIZE / 2, 4, innerWidth - rect.width - 4);
    const dogY = innerHeight - rect.height - 20;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const travel = Math.max(.55, Math.hypot(dogX - rect.left, dogY - rect.top) / 240 + .22);
    const duration = Math.max(travel, flight.duration - .1);
    const mouthPosition = () => {
      const mouth = node.querySelector(".meshiMuzzle").getBoundingClientRect();
      return { left: mouth.left + mouth.width / 2 - BALL_BUTTON_SIZE / 2, top: mouth.bottom - BALL_BUTTON_SIZE / 2 - 2 };
    };
    const carry = () => gsap.set(ball, mouthPosition());
    const gait = (tween, startX) => {
      const progress = tween.progress();
      const intensity = Math.min(1, progress / .15, (1 - progress) / .2);
      node.style.setProperty("--meshi-run-intensity", Math.max(0, intensity));
      const distance = Math.abs(Number(gsap.getProperty(node, "left")) - startX);
      const scale = innerWidth <= 900 ? .28 : .4;
      const step = Math.sin(distance / (40 * scale) * Math.PI * 2) * Math.max(0, intensity);
      node.style.setProperty("--meshi-step", step);
      node.style.setProperty("--meshi-step-inverse", -step);
      node.style.setProperty("--meshi-lift", `${Math.max(0, step) * 7}px`);
      node.style.setProperty("--meshi-lift-inverse", `${Math.max(0, -step) * 7}px`);
      node.style.setProperty("--meshi-bob", `${Math.abs(step) * 2}px`);
    };
    const tl = gsap.timeline({ onComplete: reset });
    sequence.current = tl;
    const clock = { time: 0 };
    tl.set(ball, { position: "fixed", left: x, top: y, right: "auto", bottom: "auto" })
      .to(clock, { time: flight.duration, duration: flight.duration, ease: "none", onUpdate: () => {
        const frame = Math.min(Math.floor(clock.time * 120), flight.samples.length - 1);
        const a = flight.samples[frame], b = flight.samples[Math.min(frame + 1, flight.samples.length - 1)];
        const blend = b.t > a.t ? (clock.time - a.t) / (b.t - a.t) : 0;
        gsap.set(ball, { left: a.x + (b.x - a.x) * blend, top: a.y + (b.y - a.y) * blend });
        ball.style.setProperty("--ball-roll", `${a.spin + (b.spin - a.spin) * blend}deg`);
      } }, 0)
      .call(() => { setPhase("chase"); setDirection(dogX < rect.left ? -1 : 1); }, [], .16)
      .to(node, { left: dogX, top: dogY, right: "auto", bottom: "auto", duration, ease: runProgress, onUpdate: function () { gait(this, rect.left); } }, .16)
      .call(() => { setPhase("pickup"); node.style.setProperty("--meshi-run-intensity", 0); })
      .to(ball, { left: () => mouthPosition().left, top: () => mouthPosition().top, duration: .2, ease: "power1.out" })
      .call(() => { setPhase("return"); setDirection(home.current.x < dogX ? -1 : 1); })
      .to(node, {
        left: home.current.x, top: home.current.y, duration: travel, ease: runProgress,
        onUpdate: function () { gait(this, dogX); carry(); },
      }, "+=0.12");
    if (reduced) tl.timeScale(4);
    if (document.hidden) tl.pause();
  };

  useEffect(() => {
    const sync = () => {
      if (document.hidden) sequence.current?.pause();
      else sequence.current?.resume();
    };
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, []);

  const onPointerDown = event => {
    if (busy.current || !event.isPrimary || event.button !== 0) return;
    event.preventDefault();
    const rect = ballButton.current.getBoundingClientRect();
    const dog = stage.current.getBoundingClientRect();
    home.current = { x: dog.left, y: dog.top };
    press.current = { id: event.pointerId, x: event.clientX, y: event.clientY, startX: event.clientX, startY: event.clientY, time: performance.now(), vx: 0, vy: 0, moved: false, offsetX: event.clientX - rect.left, offsetY: event.clientY - rect.top };
    suppress.current = false;
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const onPointerMove = event => {
    const p = press.current;
    if (!p || p.id !== event.pointerId) return;
    const now = performance.now(), dt = Math.max(8, now - p.time);
    p.vx = .65 * clamp((event.clientX - p.x) / dt * 1000, -1200, 1200) + .35 * p.vx;
    p.vy = .65 * clamp((event.clientY - p.y) / dt * 1000, -1100, 1100) + .35 * p.vy;
    p.x = event.clientX; p.y = event.clientY; p.time = now;
    if (!p.moved && Math.hypot(p.x - p.startX, p.y - p.startY) < 5) return;
    p.moved = true;
    busy.current = true;
    suppress.current = true;
    setPhase("held");
    setBallPosition({ x: clamp(p.x - p.offsetX, 4, innerWidth - BALL_BUTTON_SIZE - 4), y: clamp(p.y - p.offsetY, 4, innerHeight - BALL_BUTTON_SIZE - 4) });
  };
  const onPointerUp = event => {
    const p = press.current;
    if (!p || p.id !== event.pointerId) return;
    press.current = null;
    suppress.current = true;
    const velocityFade = Math.max(0, 1 - (performance.now() - p.time) / 100);
    throwBall(clamp(event.clientX - p.offsetX, 4, innerWidth - BALL_BUTTON_SIZE - 4), clamp(event.clientY - p.offsetY, 4, innerHeight - BALL_BUTTON_SIZE - 4), p.moved ? p.vx * velocityFade : -650, p.moved ? p.vy * velocityFade : -500);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  };
  const onClick = event => {
    if (suppress.current && event.detail !== 0) { suppress.current = false; return; }
    if (busy.current) return;
    const r = ballButton.current.getBoundingClientRect();
    throwBall(r.left, r.top, -650, -500);
  };
  return { phase, ballPosition, direction, busy, handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: reset, onClick } };
}

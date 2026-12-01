import React, { useEffect, useRef, useState } from "react";
import SpecularButton from "./SpecularButton";

const SELECTOR = [
  ".creatorProjectPreview", ".heroCategoryCard", ".heroPlayButton",
  ".creatorGhostButton", ".creatorGradientPill", ".contactBtn",
  ".mobileMenuButton", ".videoModalEpisode", ".videoModalClose",
].join(",");

export default function SpecularInteractions() {
  const [surface, setSurface] = useState(null);
  const [radius, setRadius] = useState(8);
  const pointerRef = useRef({ x: 0, y: 0, known: false });

  useEffect(() => {
    let active = null;
    let leaveTimer;
    let frameId = 0;
    const activate = (target) => {
      if (!target?.isConnected || target.matches(":disabled, [aria-disabled='true']")) return;
      clearTimeout(leaveTimer);
      leaveTimer = null;
      if (target === active) return;
      active?.classList.remove("specular-surface", "isSpecularActive");
      active = target;
      active.classList.add("specular-surface", "isSpecularActive");
      const style = getComputedStyle(active);
      const value = parseFloat(style.borderTopLeftRadius) || 0;
      setRadius(style.borderTopLeftRadius.includes("%") ? active.offsetHeight / 2 : value);
      setSurface(active);
    };
    const clear = () => {
      clearTimeout(leaveTimer);
      leaveTimer = null;
      active?.classList.remove("specular-surface", "isSpecularActive");
      active = null;
      setSurface(null);
    };
    const findTarget = (element) => {
      const target = element instanceof Element ? element.closest(SELECTOR) : null;
      const modal = document.querySelector(".videoModal");
      return target && (!modal || modal.contains(target)) && !target.matches(":disabled, [aria-disabled='true']") ? target : null;
    };
    const resolvePointer = () => {
      frameId = 0;
      const pointer = pointerRef.current;
      if (!pointer.known) return;
      const next = findTarget(document.elementFromPoint(pointer.x, pointer.y));
      if (next) activate(next);
      else if (active && !leaveTimer) leaveTimer = window.setTimeout(clear, 180);
    };
    const schedule = () => {
      if (!frameId) frameId = requestAnimationFrame(resolvePointer);
    };
    const move = (event) => {
      if (event.pointerType === "touch") return;
      Object.assign(pointerRef.current, { x: event.clientX, y: event.clientY, known: true });
      schedule();
    };
    const leave = (event) => {
      if (!event.relatedTarget) {
        pointerRef.current.known = false;
        clear();
      } else move(event);
    };
    const focus = (event) => {
      const next = findTarget(event.target);
      if (next) activate(next);
    };
    const blur = () => {
      if (pointerRef.current.known) schedule();
      else {
        clearTimeout(leaveTimer);
        leaveTimer = window.setTimeout(clear, 180);
      }
    };
    const windowBlur = () => {
      pointerRef.current.known = false;
      clear();
    };
    const press = (event) => {
      Object.assign(pointerRef.current, { x: event.clientX, y: event.clientY, known: event.pointerType !== "touch" });
      const next = findTarget(event.target);
      if (next) activate(next);
      if (event.pointerType === "touch") leaveTimer = window.setTimeout(clear, 800);
    };
    const observer = new MutationObserver(() => {
      if (active && !active.isConnected) clear();
      schedule();
    });
    observer.observe(document.querySelector(".siteFrame"), { childList: true, subtree: true });
    document.addEventListener("pointerover", move, { passive: true });
    document.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerout", leave, { passive: true });
    document.addEventListener("pointerdown", press, { passive: true });
    document.addEventListener("focusin", focus);
    document.addEventListener("focusout", blur);
    document.addEventListener("scroll", schedule, { capture: true, passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    window.addEventListener("blur", windowBlur);
    return () => {
      clearTimeout(leaveTimer);
      cancelAnimationFrame(frameId);
      observer.disconnect();
      active?.classList.remove("specular-surface", "isSpecularActive");
      document.removeEventListener("pointerover", move);
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerout", leave);
      document.removeEventListener("pointerdown", press);
      document.removeEventListener("focusin", focus);
      document.removeEventListener("focusout", blur);
      document.removeEventListener("scroll", schedule, true);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("blur", windowBlur);
    };
  }, []);

  return surface ? (
    <SpecularButton
      surface={surface}
      pointerPosition={pointerRef.current}
      radius={radius}
      lineColor="#fff1bf"
      baseColor="#977423"
      intensity={1.1}
      idleIntensity={0.18}
      thickness={1.3}
      glow={0.65}
      proximity={150}
      autoAnimate={false}
    />
  ) : null;
}

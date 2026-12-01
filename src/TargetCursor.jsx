import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { gsap } from "gsap";
import "./TargetCursor.css";

const TargetCursor = ({
  targetSelector = "a, button, .heroCategoryCard",
  cursorColor = "#d8dde2",
  cursorColorOnTarget = "#f6be25",
  spinDuration = 3.2,
}) => {
  const cursorRef = useRef(null);
  const pointerRef = useRef(null);
  const dotRef = useRef(null);
  const cornersRef = useRef([]);

  useEffect(() => {
    const finePointer = window.matchMedia("(pointer: fine)");
    if (!finePointer.matches || !cursorRef.current) return undefined;

    const cursor = cursorRef.current;
    const corners = cornersRef.current;
    let target = null;
    let frameId = 0;
    let pointerX = innerWidth / 2;
    let pointerY = innerHeight / 2;
    let hasPointer = false;
    let previousRect = null;
    const pointer = pointerRef.current;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const freePoints = [[-19.5, -19.5], [6.5, -19.5], [6.5, 6.5], [-19.5, 6.5]];
    document.documentElement.classList.add("hasTargetCursor");
    gsap.set([cursor, pointer], { x: pointerX, y: pointerY, autoAlpha: 0 });
    corners.forEach((corner, index) => gsap.set(corner, {
      xPercent: 0, yPercent: 0, x: freePoints[index][0], y: freePoints[index][1],
    }));
    const spin = gsap.to(cursor, { rotation: 360, duration: spinDuration, ease: "none", repeat: -1, paused: reduce });

    const findTarget = (element) => {
      const next = element?.closest(targetSelector);
      const modal = document.querySelector(".videoModal");
      if (!next || next.matches(":disabled, [aria-disabled='true']")) return null;
      return modal && !modal.contains(next) ? null : next;
    };

    const reset = () => {
      target = null;
      previousRect = null;
      if (!reduce) spin.play();
      gsap.to([dotRef.current, ...corners], { color: cursorColor, duration: 0.18, overwrite: "auto" });
      corners.forEach((corner, index) => gsap.to(corner, {
        x: freePoints[index][0], y: freePoints[index][1],
        duration: reduce ? 0 : 0.26, ease: "power3.out", overwrite: "auto",
      }));
      gsap.to(cursor, { x: pointerX, y: pointerY, scale: 1, duration: reduce ? 0 : 0.12, overwrite: "auto" });
    };

    const positionTarget = () => {
      const rect = target.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const pad = 4;
      // Keep the frame in viewport coordinates; the dot follows the pointer separately.
      gsap.set(cursor, { x: centerX, y: centerY, rotation: 0, scale: 1 });
      if (previousRect && Math.abs(previousRect.width - rect.width) < 0.1 && Math.abs(previousRect.height - rect.height) < 0.1) return;
      const points = [
        { x: -rect.width / 2 - pad, y: -rect.height / 2 - pad },
        { x: rect.width / 2 + pad - 13, y: -rect.height / 2 - pad },
        { x: rect.width / 2 + pad - 13, y: rect.height / 2 + pad - 13 },
        { x: -rect.width / 2 - pad, y: rect.height / 2 + pad - 13 },
      ];
      const entering = !previousRect;
      previousRect = rect;
      corners.forEach((corner, index) => {
        gsap.to(corner, { ...points[index], duration: reduce ? 0 : entering ? 0.24 : 0.08, ease: "power3.out", overwrite: "auto" });
      });
    };

    const update = () => {
      frameId = 0;
      if (!hasPointer || document.hidden) return;
      const element = document.elementFromPoint(pointerX, pointerY);
      gsap.set([cursor, pointer], { autoAlpha: element?.tagName === "VIDEO" ? 0 : 1 });
      const next = findTarget(element);
      if (next !== target) {
        if (next) {
          target = next;
          previousRect = null;
          spin.pause();
          gsap.killTweensOf(cursor, "x,y,scale");
          gsap.to([dotRef.current, ...corners], { color: cursorColorOnTarget, duration: 0.16, overwrite: "auto" });
        } else reset();
      }
      if (target) {
        positionTarget();
        frameId = window.requestAnimationFrame(update);
      }
    };
    const schedule = () => {
      if (!frameId && hasPointer) frameId = window.requestAnimationFrame(update);
    };
    const move = (event) => {
      pointerX = event.clientX;
      pointerY = event.clientY;
      hasPointer = true;
      const onVideo = document.elementFromPoint(pointerX, pointerY)?.tagName === "VIDEO";
      gsap.set([cursor, pointer], { autoAlpha: onVideo ? 0 : 1 });
      gsap.to(pointer, { x: pointerX, y: pointerY, duration: reduce ? 0 : 0.12, ease: "power3.out", overwrite: "auto" });
      if (!target) gsap.to(cursor, { x: pointerX, y: pointerY, duration: reduce ? 0 : 0.12, ease: "power3.out", overwrite: "auto" });
      schedule();
    };
    const hide = () => {
      hasPointer = false;
      window.cancelAnimationFrame(frameId);
      frameId = 0;
      reset();
      gsap.set([cursor, pointer], { autoAlpha: 0 });
    };
    const leave = (event) => { if (!event.relatedTarget) hide(); };
    const scroll = () => {
      if (target) reset();
      schedule();
    };
    const down = () => gsap.to(pointer, { scale: 0.82, duration: 0.16, overwrite: "auto" });
    const up = () => gsap.to(pointer, { scale: 1, duration: 0.24, ease: "power2.out", overwrite: "auto" });
    const observer = new MutationObserver(schedule);
    observer.observe(document.querySelector(".siteFrame") || document.body, { childList: true, subtree: true });
    window.addEventListener("mousemove", move, { passive: true });
    window.addEventListener("mousedown", down);
    window.addEventListener("mouseup", up);
    window.addEventListener("blur", hide);
    window.addEventListener("resize", scroll, { passive: true });
    document.addEventListener("mouseout", leave);
    document.addEventListener("scroll", scroll, { capture: true, passive: true });
    document.addEventListener("visibilitychange", hide);

    return () => {
      window.cancelAnimationFrame(frameId);
      spin.kill();
      observer.disconnect();
      gsap.killTweensOf([cursor, pointer, dotRef.current, ...corners]);
      document.documentElement.classList.remove("hasTargetCursor");
      window.removeEventListener("mousemove", move);
      window.removeEventListener("mousedown", down);
      window.removeEventListener("mouseup", up);
      window.removeEventListener("blur", hide);
      window.removeEventListener("resize", scroll);
      document.removeEventListener("mouseout", leave);
      document.removeEventListener("scroll", scroll, true);
      document.removeEventListener("visibilitychange", hide);
    };
  }, [cursorColor, cursorColorOnTarget, spinDuration, targetSelector]);

  return createPortal(
    <>
    <div ref={pointerRef} className="targetCursor" aria-hidden="true">
      <i ref={dotRef} className="targetCursorDot" style={{ color: cursorColor }} />
    </div>
    <div ref={cursorRef} className="targetCursor" aria-hidden="true">
      {["tl", "tr", "br", "bl"].map((position, index) => (
        <i
          key={position}
          ref={(element) => { cornersRef.current[index] = element; }}
          className={`targetCursorCorner targetCursorCorner--${position}`}
          style={{ color: cursorColor }}
        />
      ))}
    </div>
    </>,
    document.body,
  );
};

export default TargetCursor;

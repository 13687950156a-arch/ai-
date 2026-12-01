import React, { lazy, Suspense, useEffect, useRef, useState } from "react";

const GradientASCII = lazy(() => import("./GradientASCII"));
const CONTACT_COLORS = ["#76500b", "#e6ac24", "#fff0bd", "#b27913"];

export default function ContactBackground() {
  const containerRef = useRef(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      setEnabled(true);
      observer.disconnect();
    });
    if (containerRef.current) observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={containerRef} className="creatorContactBackground" aria-hidden="true">
      {enabled && (
        <Suspense fallback={null}>
          <GradientASCII
            colors={CONTACT_COLORS}
            shape="horizon"
            characters=" =+xX0S8#@"
            cellSize={16}
            density={0.75}
            glyphOpacity={0.85}
            gradientOpacity={0.18}
            glow={0.12}
            speed={0.55}
            flow={0.45}
            flicker={0.12}
            grain={0.025}
            dpr={1}
            mouseInteraction
            clickEffect="wave"
          />
        </Suspense>
      )}
    </div>
  );
}

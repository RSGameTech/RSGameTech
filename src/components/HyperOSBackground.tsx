import { useEffect, useState } from "react";
import { BgEffectBackground } from "hyperos-bg";
import { useTheme } from "@/hooks/useTheme";

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(
    typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );

  useEffect(() => {
    if (typeof window === "undefined") return;

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  return reduced;
}

/**
 * True while the page is visible and its window is focused. The render loop is
 * paused otherwise: browsers throttle rAF for unfocused windows without firing
 * visibilitychange, and the effect's clock runs on wall time — a silent gap
 * makes the background teleport and the palette fast-forward on refocus.
 * shortcut: rAF stalls with no blur/visibilitychange at all (e.g. an always-on-
 * top overlay occluding the window) can still open a gap; fixing that needs a
 * deltaTime clamp inside hyperos-bg itself.
 */
function usePageActive(): boolean {
  const [active, setActive] = useState(
    typeof document !== "undefined" &&
      document.visibilityState === "visible" &&
      document.hasFocus()
  );

  useEffect(() => {
    if (typeof document === "undefined") return;
    const update = () =>
      setActive(document.visibilityState === "visible" && document.hasFocus());
    const onBlur = () => setActive(false);
    document.addEventListener("visibilitychange", update);
    window.addEventListener("focus", update);
    window.addEventListener("blur", onBlur);
    return () => {
      document.removeEventListener("visibilitychange", update);
      window.removeEventListener("focus", update);
      window.removeEventListener("blur", onBlur);
    };
  }, []);

  return active;
}

const HyperOSBackground = () => {
  const { theme } = useTheme();
  const reducedMotion = useReducedMotion();
  const active = usePageActive();
  const [width, setWidth] = useState(typeof window !== "undefined" ? window.innerWidth : 1200);

  useEffect(() => {
    if (typeof window === "undefined") return;

    let raf: number;
    const measure = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const w = Math.round(window.innerWidth);
        setWidth((prev) => (prev === w ? prev : w));
      });
    };

    measure();

    const ro =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    ro?.observe(document.documentElement);
    window.addEventListener("resize", measure);
    window.addEventListener("orientationchange", measure);
    window.visualViewport?.addEventListener("resize", measure);

    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("orientationchange", measure);
      window.visualViewport?.removeEventListener("resize", measure);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div
      className="bg-layer"
      style={{ zIndex: 0 }}
      aria-hidden="true"
    >
      <BgEffectBackground
        isOs3Effect
        deviceType={width < 768 ? "PHONE" : "PAD"}
        colorScheme={theme}
        dynamicBackground
        effectBackground
        paused={reducedMotion || !active}
        alpha={() => 1}
        bgStyle={{ opacity: 1 }}
        isFullSize
        // Host div has auto height and would collapse inside the inset-pinned
        // .bg-layer, leaving the canvas 0px tall. Fill the layer instead.
        style={{ height: "100%" }}
      />
    </div>
  );
};

export default HyperOSBackground;
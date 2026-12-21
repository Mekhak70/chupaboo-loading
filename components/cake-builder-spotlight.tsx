"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

type Hole = { left: number; top: number; width: number; height: number };
export function CakeBuilderSpotlight({ step, onAdvance, onClose, closeLabel, onSelectStep }: { onSelectStep?:(step:number)=>void; step: number | null; onAdvance: () => void; onClose: () => void; closeLabel: string }) {
  const [hole, setHole] = useState<Hole | null>(null);
  const advance = useRef(onAdvance);
  advance.current = onAdvance;
  useEffect(() => {
    if (step === null) return;
    const mobile = window.matchMedia("(max-width: 767px)").matches;
    let frame = 0;
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const anchor = document.querySelector(`[data-cake-guide-step="${step}"]`);
        const target = mobile && step === 2 ? anchor?.closest("section") : anchor;
        if (!target) { setHole(null); return; }
        const rect = target.getBoundingClientRect();
        const left = Math.max(6, rect.left - 6), top = Math.max(mobile ? 76 : 6, rect.top - 6);
        const right = Math.min(window.innerWidth - 6, rect.right + 6), bottom = Math.min((mobile ? window.visualViewport?.height ?? window.innerHeight : window.innerHeight) - 6, rect.bottom + 6);
        setHole(right > left && bottom > top ? { left, top, width: right - left, height: bottom - top } : null);
      });
    };
    measure();
    window.addEventListener("scroll", measure, { capture: true, passive: true });
    window.addEventListener("resize", measure);
    window.visualViewport?.addEventListener("resize", measure);
    const timer = window.setTimeout(() => advance.current(), mobile ? 5000 : 3500);
    const observer = mobile && typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    const target = document.querySelector(`[data-cake-guide-step="${step}"]`);
    if(target)observer?.observe(target);
    if(mobile)window.visualViewport?.addEventListener("scroll", measure);
    return () => {
      cancelAnimationFrame(frame); window.clearTimeout(timer);
      observer?.disconnect();
      if(mobile)window.visualViewport?.removeEventListener("scroll", measure);
      window.removeEventListener("scroll", measure, true);
      window.removeEventListener("resize", measure);
      window.visualViewport?.removeEventListener("resize", measure);
    };
  }, [step]);
  useEffect(() => {
    if (step === null || !hole) return;
    const dismissOutside = (event: MouseEvent) => {
      if((event.target as Element | null)?.closest?.("[data-cake-guide-progress]"))return;
      const inside = event.clientX >= hole.left && event.clientX <= hole.left + hole.width
        && event.clientY >= hole.top && event.clientY <= hole.top + hole.height;
      if (inside) return;
      event.preventDefault();
      event.stopPropagation();
      onClose();
    };
    document.addEventListener("click", dismissOutside, true);
    return () => document.removeEventListener("click", dismissOutside, true);
  }, [step, hole, onClose]);
  if (step === null || !hole) return null;
  // A portal keeps the dimmer above the header and mobile preview; the clear hole stays interactive.
  return createPortal(<div data-cake-guide-overlay="true" style={{ position: "fixed", ...hole, zIndex: 10000, pointerEvents: "none", borderRadius: 28, border: "2px solid #c9e56f", boxShadow: "0 0 0 9999px rgba(28,16,40,.55), 0 0 24px 5px #d6ec9777" } }><style>{`@media(max-width:767px){[data-cake-guide-overlay="true"]{box-shadow:0 0 0 9999px rgba(28,16,40,.72),0 0 28px 6px #d6ec9788!important}}`}</style><button type="button" onClick={onClose} aria-label={closeLabel} title={closeLabel} style={{position:"fixed",right:16,top:16,width:42,height:42,borderRadius:"50%",border:"1px solid #e9def2",background:"white",color:"#69429a",fontSize:28,lineHeight:1,pointerEvents:"auto",boxShadow:"0 4px 16px #1c102833",cursor:"pointer"}}>×</button></div>, document.body);
}

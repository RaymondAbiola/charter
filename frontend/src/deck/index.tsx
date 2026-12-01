"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import Link from "next/link";
import { slides } from "./slides";
import "./deck.css";

// the slide number lives in the URL hash, so a link opens a given slide
const subscribe = (notify: () => void) => {
  window.addEventListener("hashchange", notify);
  return () => window.removeEventListener("hashchange", notify);
};
const hash = () => window.location.hash;
const serverHash = () => "";

const clamp = (n: number) => Math.min(slides.length, Math.max(1, n));

export function Deck() {
  const current = clamp(
    parseInt(useSyncExternalStore(subscribe, hash, serverHash).slice(1), 10) ||
      1,
  );
  const slide = slides[current - 1];

  const go = useCallback((to: number) => {
    window.location.hash = String(clamp(to));
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      // let buttons and links keep their own keys
      const own = target?.closest("button, a, input, textarea, select");
      if (event.key === "ArrowRight" || event.key === "PageDown")
        go(current + 1);
      else if (event.key === "ArrowLeft" || event.key === "PageUp")
        go(current - 1);
      else if (event.key === "Home") go(1);
      else if (event.key === "End") go(slides.length);
      else if (event.key === " " && !own) {
        event.preventDefault();
        go(current + 1);
      } else if (event.key === "f" || event.key === "F") {
        if (document.fullscreenElement) void document.exitFullscreen();
        else void document.documentElement.requestFullscreen?.();
      } else return;
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [current, go]);

  return (
    <div className="deck">
      <header className="deck-bar">
        <Link href="/" className="deck-brand">
          Charter
        </Link>
        <span className="deck-count" aria-hidden="true">
          {current} / {slides.length}
        </span>
      </header>
      <main className="deck-stage">
        <article
          key={current}
          className={`deck-slide deck-slide-${current}`}
          aria-labelledby="deck-title"
          aria-roledescription="slide"
          aria-label={`Slide ${current} of ${slides.length}`}
        >
          <p className="deck-kicker">{slide.kicker}</p>
          <h1 id="deck-title">{slide.title}</h1>
          <div className="deck-body">{slide.body}</div>
        </article>
      </main>
      <footer className="deck-controls">
        <button
          type="button"
          onClick={() => go(current - 1)}
          disabled={current === 1}
        >
          Previous
        </button>
        <nav aria-label="Slides" className="deck-dots">
          {slides.map((item, i) => (
            <button
              key={item.title}
              type="button"
              aria-label={`Go to slide ${i + 1}: ${item.title}`}
              aria-current={i + 1 === current ? "step" : undefined}
              onClick={() => go(i + 1)}
            />
          ))}
        </nav>
        <button
          type="button"
          onClick={() => go(current + 1)}
          disabled={current === slides.length}
        >
          Next
        </button>
      </footer>
      <p className="deck-hint">
        Arrow keys or space to move. F for full screen.
      </p>
    </div>
  );
}

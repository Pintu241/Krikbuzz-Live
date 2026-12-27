export default function HeroSection() {
  return (
    <section className="hero" id="top">
      <div className="hero-copy">
        <div className="eyebrow">
          <span aria-hidden="true">●</span> Real-Time Match Centre
        </div>
        <h1>
          Every delivery.
          <br />
          <em>Every turning point.</em>
        </h1>
        <p>
          Follow live ball-by-ball action, ask the Gemini AI Match Companion about live scorecard
          stats, lock next-over predictions, and join the fan stand in real time.
        </p>
      </div>

      <div className="hero-actions">
        <a className="btn-primary" href="#scoreboard">
          Live Scoreboard
          <span aria-hidden="true">↓</span>
        </a>
        <a className="btn-secondary" href="#companion">
          Ask AI Companion
        </a>
      </div>
    </section>
  );
}

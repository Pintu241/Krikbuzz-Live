export default function HeroSection() {
  return (
    <section className="hero" id="top">
      <div className="hero-copy">
        <div className="eyebrow">
          <span aria-hidden="true">●</span> Matchday · Live Coverage
        </div>
        <h1>
          Cricket, felt
          <br />
          <em>ball by ball.</em>
        </h1>
        <p>
          Follow every delivery as it happens, call the next over with fellow fans, and ask our
          matchdesk anything about the live scorecard.
        </p>
      </div>

      <div className="hero-actions">
        <a className="btn-primary" href="#scoreboard">
          Follow the match
          <span aria-hidden="true">↓</span>
        </a>
        <a className="btn-secondary" href="#companion">
          Ask Matchdesk
        </a>
      </div>
    </section>
  );
}

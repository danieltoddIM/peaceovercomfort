import "./qr-code.css";

export const metadata = {
  title: "Book QR Code | Peace Over Comfort",
  description: "Download the official QR code for Peace Over Comfort by Daniel Todd.",
  robots: { index: false },
};

export default function QRCodePage() {
  return (
    <div className="poc-qr-shell">
      <a className="poc-qr-skip" href="#main">Skip to content</a>
      <header className="poc-site-header poc-qr-header">
        <a className="poc-wordmark" href="/" aria-label="Peace Over Comfort home">
          <span className="poc-wordmark-main">Peace</span>
          <span className="poc-wordmark-sub">Over Comfort</span>
        </a>
        <nav className="poc-site-nav" aria-label="Main navigation">
          <a className="poc-nav-link" href="/bookresources">Reader extras</a>
          <a className="poc-nav-cta" href="/#order">Get the book</a>
        </nav>
      </header>
      <main id="main" className="poc-reader-section poc-qr-page">
        <p className="poc-eyebrow">Peace Over Comfort</p>
        <h1>Book QR Code</h1>
        <p>A simple way to connect the printed page to the music and reader extras. This code opens peaceovercomfort.com/qr.</p>
        <div className="poc-qr-image">
          <img
            src="/qr-code/peaceovercomfort-qr.svg"
            alt="QR code opening the Peace Over Comfort reader extras"
            width="280"
            height="280"
          />
        </div>
        <p><a className="poc-inline-link" href="/qr">Preview the reader extras</a><br />peaceovercomfort.com/qr</p>
        <div className="poc-qr-downloads" aria-label="QR code downloads">
          <div className="poc-resource-card">
            <h2>SVG</h2>
            <p>Best for print. Sharp at any size.</p>
            <a className="poc-download-button" href="/qr-code/peaceovercomfort-qr.svg" download="PeaceOverComfort-QR.svg">Download SVG</a>
          </div>
          <div className="poc-resource-card">
            <h2>PNG</h2>
            <p>For slides, email, and social posts.</p>
            <a className="poc-download-button" href="/qr-code/peaceovercomfort-qr.png" download="PeaceOverComfort-QR.png">Download PNG</a>
          </div>
        </div>
        <div className="poc-qr-notes">
          <h2>Using the code</h2>
          <p>Print it at least 1 inch (2.5 cm) square. Bigger is better on posters and banners.</p>
          <p>Keep it dark on a light background, and leave a little blank space around it.</p>
          <p>Please don&apos;t recolor, stretch, or crop it. Scan a proof with your phone before printing.</p>
        </div>
      </main>
      <footer className="poc-qr-footer"><a href="/">peaceovercomfort.com</a></footer>
    </div>
  );
}

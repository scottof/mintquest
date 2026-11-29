import { realmWebUrl } from "../config";

const VIDEO = "./mintquest-demo.mp4";

export function DemoPage() {
  return (
    <div className="demo-page">
      <a className="back" href="#/">
        ← Home
      </a>
      <p className="eyebrow">Demo · 1:40</p>
      <h1>MintQuest in action</h1>
      <p className="lede">
        Launching a token, solving the puzzle, and a real solve verified and minted on the gno.land Onyx testnet.
      </p>
      <video className="demo-video card" src={VIDEO} poster="./mintquest-demo-poster.jpg" controls playsInline preload="metadata">
        Your browser can't play this video. <a href={VIDEO}>Download it</a>.
      </video>
      <div className="hero-actions">
        <a className="btn btn-primary" href="#/t/TAVERN">
          Try it: mine $TAVERN
        </a>
        <a className="btn btn-ghost" href={realmWebUrl} target="_blank" rel="noreferrer">
          Realm on gnoweb ↗
        </a>
        <a className="btn btn-ghost" href={VIDEO} download>
          Download mp4
        </a>
      </div>
    </div>
  );
}

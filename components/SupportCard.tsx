import { config } from "@/config";
import { Icon } from "./Icon";
import "./SupportCard.css";

export function SupportCard() {
  return (
    <section className="support-card" id="support" aria-labelledby="support-title">
      <img src="/art/support.png" width="216" height="140" alt="" />
      <span className="support-label">Pro · Optional</span>
      <h2 id="support-title">Support the author</h2>
      <p>If EasyPrompt has saved you time, a one-time contribution helps me maintain the site and write new Templates.</p>
      <div className="support-amount"><strong>{config.support.amount}</strong> suggested</div>
      <p className="support-note">Everyone gets the same tools. There’s nothing to activate.</p>
      <a className="btn btn-ghost" href={config.support.url} target="_blank" rel="noopener noreferrer">
        Ask about support on Telegram <Icon name="external" size={16} />
      </a>
    </section>
  );
}

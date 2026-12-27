"use client";

import { memo, useRef, useState } from "react";
import { Check } from "lucide-react";

export const milestones = [
  { label: "Early believer", months: 1, invites: 0 },
  { label: "Bring your circle", months: 3, invites: 3 },
  { label: "Founding advocate", months: 12, invites: 10 },
] as const;

// A ring of translucent glass cross-sections, with more folds at each milestone.
const RewardArt = memo(function RewardArt({ tier }: { tier: number }) {
  const gradient = `reward-glass-${tier}`;
  const segment = `${gradient}-segment`;
  const folds = [2, 3, 6][tier];
  return (
    <svg aria-hidden="true" className="reward-art" viewBox="-100 -100 200 200">
      <defs>
        <linearGradient id={gradient} gradientTransform="rotate(35 .5 .5)">
          <stop stopColor="#ffffff" />
          <stop offset=".18" stopColor="#4bc6ff" />
          <stop offset=".46" stopColor="#0349b9" />
          <stop offset=".68" stopColor="#03286b" />
          <stop offset=".85" stopColor="#0079ef" />
          <stop offset="1" stopColor="#dcfaff" />
        </linearGradient>
        <g id={segment} fill={`url(#${gradient})`} fillOpacity=".075" stroke={`url(#${gradient})`} strokeWidth="1.15">
          {Array.from({ length: 120 / folds }, (_, i) => {
            const angle = i * 3;
            const phase = angle * Math.PI / 180 * folds;
            const radius = 54 + Math.cos(phase) * (tier === 0 ? 4 : 9);
            const tilt = 35 * Math.sin(phase);
            return (
              <ellipse
                key={i}
                transform={`rotate(${angle - 22}) translate(${radius.toFixed(2)} 0) rotate(${tilt.toFixed(2)})`}
                rx={(24 + 6 * Math.sin(phase)).toFixed(2)} ry={tier === 0 ? 36 : 29}
              />
            );
          })}
        </g>
      </defs>
      {Array.from({ length: folds }, (_, i) => (
        <use key={i} href={`#${segment}`} transform={`rotate(${i * 360 / folds})`} />
      ))}
    </svg>
  );
});

export function Rewards({ verifiedInvites }: { verifiedInvites?: number }) {
  const rail = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(0);

  function showReward(index: number) {
    const list = rail.current;
    if (!list) return;
    const card = list.children[index] as HTMLElement;
    list.scrollTo({ left: card.offsetLeft - (list.clientWidth - card.offsetWidth) / 2 });
  }

  return (
    <div className="reward-gallery">
      <ul
        ref={rail}
        aria-label="Pro rewards"
        className="rewards"
        onScroll={({ currentTarget: list }) => {
          const distance = list.scrollWidth - list.clientWidth;
          if (distance <= 0) return;
          const position = Math.min(1, Math.max(0, list.scrollLeft / distance));
          setActive(Math.round(position * (milestones.length - 1)));
        }}
      >
        {milestones.map(({ label, months, invites }, index) => {
          const reached = verifiedInvites !== undefined && verifiedInvites >= invites;
          return (
            <li key={label} className="reward">
              <h3>{label}</h3>
              <RewardArt tier={index} />
              <p className="reward-duration">
                <span>{String(months).padStart(2, "0")}</span>{" "}
                {months === 1 ? "month" : "months"} of Pro
              </p>
              <p className="reward-requirement">
                {reached && <><Check aria-hidden="true" size={17} /><span className="sr-only">Milestone reached. </span></>}
                {invites ? `${invites} verified referrals` : reached ? "Email verified" : "Verify your email"}
              </p>
            </li>
          );
        })}
      </ul>
      <div role="group" aria-label="Choose a reward" className="flex justify-center md:hidden">
        {milestones.map(({ label, months }, index) => (
          <button
            key={label} type="button" className="reward-dot"
            aria-label={`Show ${months}-month reward`} aria-pressed={index === active}
            onClick={() => showReward(index)}
          />
        ))}
      </div>
      <p className="text-center text-sm text-navy/75">Pro rewards may change before launch.</p>
    </div>
  );
}

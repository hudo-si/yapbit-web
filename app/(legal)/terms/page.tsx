import { site } from "@/lib/site";

export const metadata = {
  alternates: { canonical: site ? "/terms" : undefined },
  title: "Terms",
};

export default function Terms() {
  return (
    <>
      <h1 className="section-title">Early access terms</h1>
      <h2>Using the playground</h2>
      <p>
        Use recordings you have permission to share. Check names, numbers, dates,
        and wording before relying on a result. Speech recognition and AI can
        make mistakes.
      </p>
      <p>
        Send works only inside the demo. No messages or emails are delivered.
        Tasks and reminders are previews.
        You handle sending and scheduling in your own apps.
      </p>
      <h2>Fair use</h2>
      <p>
        Short recording limits and shared daily quotas apply to this preview.
        Try again later if the service reaches capacity. Use your own email
        address for verification and keep your code private. Automated bulk
        submissions and attempts to inflate referral counts are prohibited.
      </p>
      <h2>Early access and referrals</h2>
      <p>
        Joining the list lets you track verified invitations. Access timing
        and product features may change. The proposed Pro milestones are
        provisional. Eligibility, stacking, and redemption rules are still
        under review.
      </p>
      <p>Share your link with people who want an invitation. Each new verified account can count once.</p>
    </>
  );
}

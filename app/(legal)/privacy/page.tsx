import { site } from "@/lib/site";

export const metadata = {
  alternates: { canonical: site ? "/privacy" : undefined },
  title: "Privacy",
};

export default function Privacy() {
  return (
    <>
      <h1 className="section-title">Privacy in the preview</h1>
      <h2>Voice recordings</h2>
      <p>
        Recording starts when you use the microphone control or hold Space in the playground and allow access.
        When you finish a take, your browser uploads the clip to Yapbit. Sarvam
        transcribes the audio, and a writing model processes the transcript to
        produce text or actions. The model provider is still being evaluated.
      </p>
      <p>
        The app processes clips and transcripts in memory. It does not save them
        to its database. A failed take can stay in this page for retry. If AI
        processing fails after transcription, you can retry with the same
        transcript for ten minutes. Clear playground removes all drafts, demo messages, cards
        and retries from the page. Closing or reloading the page clears them too.
      </p>
      <p>
        Sarvam and the selected writing service (Gemini or Groq) have their own
        processing and retention practices. Their retention periods are still
        being reviewed. Avoid dictating sensitive information.
      </p>
      <h2>Email and invites</h2>
      <p>
        Supabase stores your email account and sends verification codes. A session
        cookie keeps you signed in until you sign out or the session expires.
        We keep your account identifier, invite code, signup time and the account
        that invited you while your account is active. Your inviter sees only a
        count of verified invitations. Deleting the account removes its membership
        record and clears its links to other members.
      </p>
      <h2>Abuse prevention</h2>
      <p>
        To limit requests we use counters based on keyed hashes of network
        addresses, email addresses or single-use retry tickets. Counters expire
        within 24 hours. The next usage check removes expired records. Hosting
        and authentication services may keep separate security logs.
      </p>
      <h2>Contact and data requests</h2>
      <p>
        The contact form uses your name (if provided), email address and message to prepare an email
        or submit it to our mail provider. We use the message to respond to your
        request. The app does not keep a separate database of contact messages.
        Mailbox retention is under review.
      </p>
      <p>
        For access, correction or deletion requests, use the contact link below
        and include the email address associated with your signup.
      </p>
    </>
  );
}

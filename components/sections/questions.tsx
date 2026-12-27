import { Plus } from "lucide-react";
import { MAX_RECORDING_MS } from "@/lib/voice-contract";

const questions = [
  {
    question: "How do I try Yapbit?",
    answer: <>In the <a href="#playground">playground</a>, choose Write or Actions. Hold Space or the mic while you speak, then release. Each recording can last up to {MAX_RECORDING_MS / 1_000} seconds. Choose “Use example” to try it without a mic.</>,
  },
  {
    question: "Can I edit my draft?",
    answer: "Yes. Edit your text directly in Messages or Gmail. Each keeps its own draft. Recording again replaces the draft you’re working on.",
  },
  {
    question: "Does the demo send messages?",
    answer: "No. Send only shows a preview. Copy your draft into your own app to send it. Tasks and reminders also stay in the playground.",
  },
  {
    question: "What happens to my recording?",
    answer: <>Sarvam transcribes your audio. An AI writing service turns the transcript into a draft or tasks. Our <a href="/privacy">privacy overview</a> explains how this works.</>,
  },
  {
    question: "How do referrals count?",
    answer: <>Verify your email to get your <a href="#early-access">invite link</a>. Each new friend who signs up through it and verifies their email counts once. Use the same email to check your progress.</>,
  },
];

export function Questions() {
  return (
    <section id="faq" aria-labelledby="faq-heading" className="min-w-0 scroll-mt-10 px-1 sm:px-0 lg:pt-8 lg:pr-8">
      <h2 id="faq-heading" className="section-title">FAQs</h2>
      <div className="faq-list">
        {questions.map(({ question, answer }) => (
          <details key={question} name="questions" className="group">
            <summary>
              {question}
              <span aria-hidden="true" className="faq-toggle">
                <Plus size={18} strokeWidth={1.6} className="group-open:rotate-45 motion-safe:transition-transform" />
              </span>
            </summary>
            <p>{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

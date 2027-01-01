import Link from "next/link";
import {
  ArrowRight,
  Check,
  ClipboardCheck,
  FileText,
  Gauge,
  Link2,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { LandingHeader } from "@/components/LandingHeader";
import { LandingPreview } from "@/components/LandingPreview";
import { LandingFooter } from "@/components/LandingFooter";

const WORKFLOW_STEPS = [
  {
    num: "01",
    title: "Paste the raw request",
    body: "Drop in an email, Slack thread, or RFP note. Emails and phone numbers are masked automatically before calling Gemini.",
  },
  {
    num: "02",
    title: "Verify every quote",
    body: "Every Confirmed or Unclear point is checked verbatim against the original text. Vague or hedged phrases can never pass as Confirmed.",
  },
  {
    num: "03",
    title: "Align before you build",
    body: "Export a clean brief using only confirmed facts, or share an expiring no-login link so your client clarifies the rest.",
  },
];

const CAPABILITIES = [
  {
    icon: ShieldCheck,
    title: "Verbatim quote checks",
    body: "Code validates every quote is an exact substring of the request. Mismatches are downgraded automatically.",
  },
  {
    icon: Sparkles,
    title: "Vague & hedged flagging",
    body: "Spots words like “modern”, “simple”, “ASAP”, and “maybe” so assumptions never slip into scope.",
  },
  {
    icon: FileText,
    title: "Confirmed-only briefs",
    body: "Your editable brief and checklist populate only verified facts. Everything else reads “To be confirmed”.",
  },
  {
    icon: Link2,
    title: "Zero-login client links",
    body: "Unguessable expiring links show only open questions and quotes — with 2–3 choices and nothing preselected.",
  },
  {
    icon: ClipboardCheck,
    title: "Owner diff review",
    body: "Client answers never overwrite your brief silently. Inspect before-and-after diffs before approving changes.",
  },
  {
    icon: Gauge,
    title: "Kickoff readiness score",
    body: "Ranks missing decisions — budget, pages, deadline, features, content, done — by how much they block delivery.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-paper text-ink">
      <LandingHeader />

      <main id="main-content">
        {/* Band 1: Opening Editorial Hero on warm parchment */}
        <section className="bg-architectural-grid border-b border-line bg-paper">
          <div className="mx-auto max-w-[1200px] px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <p className="font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-accent">
                Editorial scoping workspace
              </p>

              <h1 className="font-display animate-fade-up mt-4 text-5xl font-semibold leading-[1.04] tracking-[-0.025em] text-ink sm:text-6xl lg:text-[4.25rem]">
                Stop guessing.{" "}
                <em className="block font-medium italic text-accent sm:inline">
                  Start building.
                </em>
              </h1>

              <p className="animate-fade-up mx-auto mt-5 max-w-xl text-base leading-relaxed text-ink-muted sm:text-[17px]">
                Turn a messy client message into a quote-verified project brief
                you can both agree on — before a single line of work begins.
              </p>

              <div className="animate-fade-up mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Link
                  href="/workspace"
                  className="btn-primary inline-flex h-12 w-full items-center justify-center gap-2 rounded-full px-7 text-sm font-semibold sm:w-auto"
                >
                  <span>Open workspace</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <a
                  href="#how-it-works"
                  className="btn-press inline-flex h-12 w-full items-center justify-center rounded-full border border-line-strong bg-surface px-7 text-sm font-semibold text-ink hover:bg-band sm:w-auto"
                >
                  See how it works
                </a>
              </div>
            </div>

            {/* Framed interactive preview window */}
            <div className="mx-auto mt-12 max-w-4xl sm:mt-16">
              <LandingPreview />
            </div>
          </div>
        </section>

        {/* Band 2: How it works on crisp cream-white */}
        <section
          id="how-it-works"
          aria-labelledby="how-heading"
          className="border-b border-line bg-surface"
        >
          <div className="mx-auto max-w-[1200px] px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div className="max-w-xl">
                <p className="font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-accent">
                  The craft
                </p>
                <h2
                  id="how-heading"
                  className="font-display mt-2.5 text-3xl font-semibold leading-[1.1] tracking-[-0.02em] text-ink sm:text-4xl"
                >
                  From raw message to{" "}
                  <em className="italic text-accent">signed-off scope</em> in
                  three quiet steps.
                </h2>
              </div>
              <p className="max-w-xs text-sm text-ink-muted">
                Designed for studios, agencies, and independents who value
                clarity over guesswork.
              </p>
            </div>

            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {WORKFLOW_STEPS.map((step) => (
                <div
                  key={step.num}
                  className="rounded-2xl border border-line bg-paper p-7"
                >
                  <span className="font-display text-4xl font-medium italic leading-none text-accent">
                    {step.num}
                  </span>
                  <h3 className="mt-5 font-sans text-[15px] font-semibold tracking-tight text-ink">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                    {step.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Band 3: Soft peach / theme-tinted feature band */}
        <section
          id="features"
          aria-labelledby="features-heading"
          className="border-b border-line bg-band"
        >
          <div className="mx-auto max-w-[1200px] px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <p className="font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-accent">
                Built for accuracy
              </p>
              <h2
                id="features-heading"
                className="font-display mt-2.5 text-3xl font-semibold leading-[1.1] tracking-[-0.02em] text-ink sm:text-4xl"
              >
                AI drafts the structure.{" "}
                <em className="italic text-accent">Code enforces the truth.</em>
              </h2>
            </div>

            <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {CAPABILITIES.map((cap) => {
                const Icon = cap.icon;
                return (
                  <div
                    key={cap.title}
                    className="card-minimal rounded-2xl p-6"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-accent-border bg-accent-soft text-accent">
                      <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                    </div>
                    <h3 className="mt-4 text-[15px] font-semibold tracking-tight text-ink">
                      {cap.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                      {cap.body}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Band 4: Comparison on warm parchment */}
        <section
          id="compare"
          aria-labelledby="compare-heading"
          className="bg-paper"
        >
          <div className="mx-auto max-w-[1200px] px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
            <div className="max-w-xl">
              <p className="font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-accent">
                Why BriefReady
              </p>
              <h2
                id="compare-heading"
                className="font-display mt-2.5 text-3xl font-semibold leading-[1.1] tracking-[-0.02em] text-ink sm:text-4xl"
              >
                No more scope creep hidden inside{" "}
                <em className="italic text-accent">polite emails.</em>
              </h2>
            </div>

            <div className="mt-12 grid gap-6 md:grid-cols-2">
              <div className="rounded-2xl border border-line bg-surface p-7">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-subtle">
                  Without BriefReady
                </p>
                <ul className="mt-5 space-y-3.5 text-sm leading-relaxed text-ink-muted">
                  {[
                    "Assumptions quietly written into proposals as confirmed scope.",
                    "“Modern and ASAP” interpreted differently by everyone.",
                    "Missing budget or content owner discovered mid-build.",
                    "Long back-and-forth email threads just to clarify one phrase.",
                  ].map((line) => (
                    <li key={line} className="flex items-start gap-3">
                      <X
                        className="mt-0.5 h-4 w-4 shrink-0 text-missing-text"
                        aria-hidden="true"
                      />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="card-quiet rounded-2xl border-accent-border bg-surface p-7">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-accent">
                  With BriefReady
                </p>
                <ul className="mt-5 space-y-3.5 text-sm leading-relaxed text-ink">
                  {[
                    "Every Confirmed item backed by a verified verbatim quote.",
                    "Vague and hedged language automatically flagged as Unclear.",
                    "All 6 critical decisions audited and ranked by blocking impact.",
                    "One expiring client link collects answers with owner review.",
                  ].map((line) => (
                    <li key={line} className="flex items-start gap-3">
                      <Check
                        className="mt-0.5 h-4 w-4 shrink-0 text-confirmed-text"
                        aria-hidden="true"
                      />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Band 5: Deep posh espresso / theme-dark closing CTA band */}
        <section className="cta-band">
          <div className="mx-auto flex max-w-[1200px] flex-col items-center justify-between gap-8 px-4 py-16 text-center sm:px-6 sm:py-20 md:flex-row md:text-left lg:px-8">
            <div className="max-w-xl">
              <h2 className="font-display text-3xl font-semibold leading-[1.1] tracking-[-0.02em] sm:text-4xl">
                Ready to scope your{" "}
                <em className="italic opacity-90">next project?</em>
              </h2>
              <p className="cta-band-muted mt-3 text-sm leading-relaxed sm:text-base">
                Open the workspace, try a sample request, and see how every
                statement is grounded in verified evidence.
              </p>
            </div>

            <Link
              href="/workspace"
              className="cta-band-btn inline-flex h-12 shrink-0 items-center gap-2 rounded-full px-7 text-sm font-semibold"
            >
              <span>Launch workspace</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>

      <LandingFooter />
    </div>
  );
}

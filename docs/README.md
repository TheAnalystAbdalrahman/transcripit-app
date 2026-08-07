# TranscriptIt — Product, Business & Design Documentation

Output of a multi-role review (product, business, architecture, UI/UX, security, store compliance,
red team, plus an ASR-pivot pass). **These are analysis documents, not specifications that have been
implemented.** Claims were spot-checked but not exhaustively verified — treat cost figures, legal
statements and third-party pricing as needing confirmation before you act on them.

## Start here

| Document | What it is |
|---|---|
| [`executive-synthesis.md`](executive-synthesis.md) | The five things that matter most, the contradictions between specialists and how each was adjudicated, and the critical path. **Read this first.** |
| [`technical-audit.md`](technical-audit.md) | Verified ground truth about what actually exists in both repos today, with file:line evidence. Corrects several assumptions. |

## Strategy

| Document | What it is |
|---|---|
| [`business-brief.md`](business-brief.md) | Legal/ToS exposure, monetization tiers, unit economics, store-tax modelling, GTM, risk register. Leads with the *Musi v. Apple* precedent. |
| [`product-brief.md`](product-brief.md) | User segments, competitive reality (YouTube's own transcript panel is free), feature gaps, prioritized roadmap, metrics. |
| [`red-team-review.md`](red-team-review.md) | The deliberate case *against* this plan, and alternative pivots. Written adversarially on purpose. |

## The ASR paid tier

The defensible core: users upload their own media and get a real transcript.

| Document | What it is |
|---|---|
| [`asr-integration-plan.md`](asr-integration-plan.md) | **The executable one.** Reconciles the three below, adjudicates their conflicts, and gives the milestone build order M0–M11. |
| [`asr-architecture.md`](asr-architecture.md) | Upload → storage → queue → worker → transcript. SQL DDL, RLS, endpoint signatures, failure modes. |
| [`asr-economics.md`](asr-economics.md) | Per-audio-hour cost stack per provider, pricing design, conversion modelling, breakeven. |
| [`asr-product-strategy.md`](asr-product-strategy.md) | How the free YouTube reader and the paid ASR tier coexist in one app without feeling bolted together. |

## Engineering

| Document | What it is |
|---|---|
| [`architecture-brief.md`](architecture-brief.md) | Supabase verdict, target topology, backend gaps, deployment options with costs, mobile architecture. |
| [`security-threat-model.md`](security-threat-model.md) | Threat model of the current unauthenticated API, auth/entitlement security, prioritized remediation. |
| [`store-compliance.md`](store-compliance.md) | Apple and Play requirements, the specific guidelines this app is exposed to, assets, legal docs, submission runbook. |

## Design

| Document | What it is |
|---|---|
| [`brand-design-system.md`](brand-design-system.md) | **Paste directly into Claude Design.** Complete brand and design system spec: colour with AA-verified pairs, type scale, components with every state, motion tokens, accessibility. |
| [`onboarding-spec.md`](onboarding-spec.md) | Part A: onboarding strategy and screen-by-screen spec with exact copy. **Part B: nine standalone copy-pasteable Claude Design prompts** (B1–B9) covering onboarding, paywall, sign-in and the first-run empty state. |
| [`ux-audit.md`](ux-audit.md) | Critique of the current screens, information architecture, reading experience, motion, accessibility. |

## Using the design briefs

`brand-design-system.md` is written as a single instruction to a design tool — paste the whole file.
`onboarding-spec.md` Part B contains one self-contained prompt per screen; paste them individually.
Each carries its own token context, so they work in any order.

## The measured accessibility problem

Computed against the current `src/theme/tokens.ts`, not estimated:

| Pair | Ratio | WCAG AA |
|---|---|---|
| `textMuted` on background — dark | 2.53 | **FAIL** |
| `textMuted` on background — light | 2.45 | **FAIL** |
| `accent #DC2626` on dark background | 3.97 | **FAIL** |
| `timestamp #0284C7` on light background | 3.91 | **FAIL** |

The brand accent fails AA against the primary background and `textMuted` fails in both themes, which
is why the rebrand is treated as a correctness issue rather than a matter of taste.

# Workshop experience redesign — discovery draft

## Product requirements
Build a substantially improved TRNT BEE workshop experience for school students (Grades 8–12), college students and guardians. Visitors must understand the two tracks, compare the proposed programmes, see honest fee and reward information, and complete the selected registration journey on mobile or desktop.

Existing source: event site and three supplied workshop planning PDFs. Final date, venue, sponsors, prize amounts and pass coverage remain provisional. Do not publish internal budgets or present proposed benefits as confirmed.

The organiser selected landonorris.com as a reference and explicitly requested both the main site and workshop site in TRNT BEE colours. Direction: oversized editorial typography, immersive sections, original honeycomb graphics, honey yellow, graphite and cream. Real parallel specialists are executing the requested workflow; TAO skill and CLI were not found. Registration remains email-interest until a payment provider and storage destination are selected.

## Active implementation ownership
- main_redesign / GPT-6.2 Astra: root index.html, css/studio-2027.css, js/studio-2027.js.
- design_audit / GPT-6.2 Astra: event/index.html and event/styles.css.
- integration_audit / GPT-6.2 Sol: event JavaScript, Worker configuration, asset exclusions and registration documentation.
- Coordinator: specification, integration review, verification evidence and release handoff.

No implementation agent may edit another owner's files. HTML form IDs and names remain stable; track links use data-track. Reviews follow integration. Existing unrelated work remains out of scope.

## Architecture
Retain the independently deployable event directory and existing repository. Default to HTML, CSS design tokens and modular browser JavaScript for a fast landing page. Use lightweight CSS/canvas motion where useful, with reduced-motion support. The current email-composition form is not a registration database. Persistent registration requires an explicitly configured server endpoint and datastore; paid admission additionally requires server-side provider verification and reconciliation. Never infer successful registration or payment from a browser redirect alone.

## Ownership and dependencies
| Stage | Owner | Files / deliverable | Dependencies |
| --- | --- | --- | --- |
| Discovery / visual audit | design_audit (GPT-6.2 Astra) | Read-only recommendations | Existing site |
| Integration audit | integration_audit (GPT-6.2 Sol) | Read-only findings | Existing form/config |
| Specification | Coordinator | PROJECT_PLAN.md | User choices + audits |
| Visual implementation | To assign | index.html, styles.css | Approved direction; stable form contract |
| Registration implementation | To assign | app.js, backend files if needed | Registration choice + form contract |
| Integration | Coordinator | Deployment config and documentation | Implementation complete |
| Independent review | Separate reviewing agent | Findings, no overlapping edits | Integrated implementation |
| Verification / release handoff | Coordinator | Validation evidence and PR description | Material findings resolved |

## Acceptance criteria
- Clear school and college journeys; selected track carries into the form.
- Required fields apply only to the active track; changing tracks cannot submit stale hidden data.
- Invalid, pending, failed and successful outcomes are truthful and accessible.
- No unverified fee coverage, sponsorship, accreditation or prize promises.
- Responsive at 360px, 768px and desktop widths without horizontal overflow.
- Keyboard navigation, visible focus, labelled fields and readable contrast.
- Motion respects reduced-motion settings and does not block reading or registration.
- Deployment includes public assets only and uses supported tooling.
- Critical journeys and failure cases verified; actual evidence recorded, with remaining blockers explicit.

## Deliverables
Working redesigned site, design tokens, registration integration appropriate to the selected phase, run/deployment instructions, validation record, independent review and review-ready PR description. Publish only within the organiser's authorization and available account access.

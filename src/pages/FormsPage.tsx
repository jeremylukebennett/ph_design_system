import { useState } from "react";
import type { DocumentRecord } from "../lib/content";
import { findNavItem } from "../lib/nav";
import { slugify } from "../lib/headings";
import {
  extractBulletSection,
  extractPurpose,
  extractSection,
} from "../lib/docSections";
import MarkdownBody from "../components/MarkdownBody";
import CopyMarkdownButton from "../components/CopyMarkdownButton";
import CopyCss from "../components/CopyCss";
import CssCodeBlock from "../components/CssCodeBlock";

type FormsPageProps = {
  doc: DocumentRecord;
  onNavigate: (path: string) => void;
};

/**
 * The Forms page renders the active dark-context form spec as a series
 * of live samples — panel surface, label, input, all four interaction
 * states, helper/error text, action row — using the actual brand
 * tokens. The page mirrors the canonical decision (2026-05-04 Form
 * Component Spec) so the visual demonstration cannot disagree with the
 * source of truth.
 */

/* Reference CSS for the dark-context form spec. Assembled from the
   finalized values in 04-microsite/content/forms.md. */
const FORMS_REFERENCE_CSS = `/* Form panel — reuses the Dark Card surface */
.form {
  background: #123D6B;
  border-radius: 10px;
  padding: 24px;
}

/* Field group + label (label always above the field) */
.form-field {
  margin-bottom: 24px;
}
.form-label {
  display: block;
  margin-bottom: 8px;
  color: #FCFBF8;
  font-size: 0.875rem;
  font-weight: 400;
}
.form-label__required {
  color: rgba(252, 251, 248, 0.55);
}

/* Inputs */
.form-input,
.form-textarea {
  width: 100%;
  background: #FCFBF8;
  color: #1B2430;
  border: 1px solid #C6CDCA;
  border-radius: 10px;
  font-size: 1.125rem;
  font-weight: 400;
}
.form-input {
  height: 44px;
  padding: 0 16px;
}
.form-textarea {
  min-height: 160px;
  padding: 16px;
}
.form-input::placeholder,
.form-textarea::placeholder {
  color: #657784;
}

/* States — default / focus / error / disabled */
.form-input:focus,
.form-textarea:focus {
  outline: none;
  border-color: #032A57;
  box-shadow: 0 0 0 3px rgba(201, 169, 97, 0.4);
}
.form-input--error {
  border-color: #EF4444;
}
.form-input:disabled {
  background: #F4F3EE;
  color: #84939C;
  border-color: #E2E6E1;
}

/* Helper + error text */
.form-helper {
  margin-top: 8px;
  color: rgba(255, 255, 255, 0.7);
  font-size: 12px;
  font-weight: 500;
  line-height: 1.2;
}
.form-error {
  margin-top: 8px;
  color: #FCA5A5;
}

/* Action row */
.form-actions {
  display: flex;
  gap: 12px;
  justify-content: flex-start;
}`;

export default function FormsPage({ doc, onNavigate }: FormsPageProps) {
  const nav = findNavItem(doc.path);
  const purpose = extractPurpose(doc.content);
  const [cssOpen, setCssOpen] = useState(false);

  const surfaceContent = extractSection(doc.content, "Surface") ?? "";
  const inputsRules = extractBulletSection(doc.content, "Inputs");
  const labelRules = extractBulletSection(doc.content, "Labels");
  const requiredRules = extractBulletSection(doc.content, "Required indicator");
  const helperRules = extractBulletSection(doc.content, "Helper text");
  const spacingRules = extractBulletSection(doc.content, "Spacing");
  const actionRules = extractBulletSection(doc.content, "Actions");
  const outOfScopeContent = extractSection(doc.content, "Out of scope") ?? "";

  return (
    <section className="page page--wide">
      <header className="page__header">
        <div className="page__header-row">
          <h1 className="page__title">{nav?.label ?? doc.title}</h1>
          <div className="page__header-actions">
            <CopyMarkdownButton getMarkdown={() => doc.content} />
          </div>
        </div>
        {purpose && <p className="page__lede">{purpose}</p>}
      </header>

      {/* ---------- Anatomy: a complete form panel rendered live ---------- */}
      <section>
        <h2 id={slugify("Anatomy")} className="section-title">
          Anatomy
        </h2>
        <p className="section-lede">
          A complete form panel at default state. The panel itself reuses
          the Dark Card surface; everything inside it is the form spec.
        </p>
        <FormAnatomyDemo />
      </section>

      {/* ---------- States: side-by-side at actual size ---------- */}
      <section>
        <h2 id={slugify("States")} className="section-title">
          States
        </h2>
        <p className="section-lede">
          The four defined input states. Success is intentionally not part
          of this spec.
        </p>
        <div className="form-states-grid">
          <StateCell
            label="Default"
            note="Neutral border keeps fields calm."
          >
            <DemoField state="default" />
          </StateCell>
          <StateCell
            label="Focus"
            note="Navy inner border + System Focus Ring (gold, 40%)."
          >
            <DemoField state="focus" />
          </StateCell>
          <StateCell
            label="Error"
            note="Red border + light-red message text via --ph-error-on-dark."
          >
            <DemoField state="error" />
          </StateCell>
          <StateCell
            label="Disabled"
            note="Cream field, muted text, faint border."
          >
            <DemoField state="disabled" />
          </StateCell>
        </div>
      </section>

      {/* ---------- Surface ---------- */}
      {surfaceContent && (
        <section>
          <h2 id={slugify("Surface")} className="section-title">
            Surface
          </h2>
          <p className="rule-prose">{surfaceContent.trim()}</p>
        </section>
      )}

      {/* ---------- Inputs (visual-first) ---------- */}
      {inputsRules.length > 0 && (
        <section>
          <h2 id={slugify("Inputs")} className="section-title">
            Inputs
          </h2>
          <p className="section-lede">
            Single input treatment for both text input and textarea. The
            visual references below show the field rendered at actual size
            with each dimensional and color property called out.
          </p>

          <h3 id={slugify("Field anatomy")} className="subsection-title">
            Field anatomy
          </h3>
          <p className="subsection-lede">
            Single-line input at actual size with each dimensional value
            labeled. The same dimensions apply to textarea fields.
          </p>
          <FieldAnatomyDemo />

          <h3 id={slugify("Field color palette")} className="subsection-title">
            Field color palette
          </h3>
          <p className="subsection-lede">
            Four colors define the input surface. Placeholder and field
            text contrast values are called out where they meet WCAG AA.
          </p>
          <FieldColorPalette />

          <h3 id={slugify("Textarea")} className="subsection-title">
            Textarea
          </h3>
          <p className="subsection-lede">
            Multi-line input. Same border, radius, and horizontal padding
            as single-line. Min-height and vertical padding shift to give
            multiple rows of text room to breathe.
          </p>
          <TextareaAnatomyDemo />

          <h3 id={slugify("Inputs reference")} className="subsection-title">
            Reference
          </h3>
          <ul className="rule-list">
            {inputsRules.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ul>
        </section>
      )}

      {/* ---------- Labels (visual-first) ---------- */}
      {labelRules.length > 0 && (
        <section>
          <h2 id={slugify("Labels")} className="section-title">
            Labels
          </h2>
          <p className="section-lede">
            Labels sit above the field at the Form Inputs typography role.
            Floating and inline placements are anti-patterns in this
            system.
          </p>

          <h3 id={slugify("Position")} className="subsection-title">
            Position
          </h3>
          <p className="subsection-lede">
            Three placements compared at actual size. Soft bars represent
            the surrounding form context so the label-field relationship
            is the only thing in focus.
          </p>
          <LabelPositionDemo />

          <h3 id={slugify("Label typography")} className="subsection-title">
            Typography
          </h3>
          <p className="subsection-lede">
            Label text follows the Form Inputs typography role —
            <code>0.875rem</code> / <code>14px</code> / weight{" "}
            <code>400</code>, rendered in Neutral 0 on the dark panel.
            The gap to the field below is fixed at <code>8px</code>.
          </p>
          <LabelTypographyDemo />

          <h3 id={slugify("Labels reference")} className="subsection-title">
            Reference
          </h3>
          <ul className="rule-list">
            {labelRules.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ul>
        </section>
      )}

      {/* ---------- Required indicator (visual-first) ---------- */}
      {requiredRules.length > 0 && (
        <section>
          <h2 id={slugify("Required indicator")} className="section-title">
            Required indicator
          </h2>
          <p className="section-lede">
            A muted neutral asterisk after the label. Gold and
            "(optional)" suffixes are anti-patterns in this system.
          </p>

          <h3 id={slugify("Required treatments")} className="subsection-title">
            Treatments
          </h3>
          <p className="subsection-lede">
            The approved treatment beside the two anti-patterns. Soft
            context bars imply surrounding fields so the asterisk
            treatment is the only thing in focus.
          </p>
          <RequiredIndicatorDemo />

          <h3 id={slugify("Required reference")} className="subsection-title">
            Reference
          </h3>
          <ul className="rule-list">
            {requiredRules.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ul>
        </section>
      )}

      {/* ---------- Helper text (visual-first) ---------- */}
      {helperRules.length > 0 && (
        <section>
          <h2 id={slugify("Helper text")} className="section-title">
            Helper text
          </h2>
          <p className="section-lede">
            Concise supporting text below a field. Uses the Meta / Label
            typography role and reads at lower emphasis than the field
            content.
          </p>

          <h3 id={slugify("Helper anatomy")} className="subsection-title">
            Anatomy
          </h3>
          <p className="subsection-lede">
            Label, field, and helper text rendered at actual size with
            each property called out. Helper text always sits 8&nbsp;px
            below the field.
          </p>
          <HelperTextDemo />

          <h3 id={slugify("Helper reference")} className="subsection-title">
            Reference
          </h3>
          <ul className="rule-list">
            {helperRules.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ul>
        </section>
      )}

      {/* ---------- Spacing (visual-first) ---------- */}
      {spacingRules.length > 0 && (
        <section>
          <h2 id={slugify("Spacing")} className="section-title">
            Spacing
          </h2>
          <p className="section-lede">
            Five spacing values govern form rhythm — all on the approved
            Spacing Scale. Below: the same rules visualized as
            measurement bands between elements.
          </p>

          <h3 id={slugify("Vertical rhythm")} className="subsection-title">
            Vertical rhythm
          </h3>
          <p className="subsection-lede">
            A multi-field form panel with each gap rendered at actual
            size and labeled in the gold band beside it.
          </p>
          <SpacingVerticalDemo />

          <h3 id={slugify("Two-column gap")} className="subsection-title">
            Two-column gap
          </h3>
          <p className="subsection-lede">
            Two fields side-by-side share a <code>24px</code> gutter,
            matching the panel's <code>24px</code> internal padding per
            the gutter-and-padding parity principle.
          </p>
          <SpacingTwoColumnDemo />

          <h3 id={slugify("Spacing reference")} className="subsection-title">
            Reference
          </h3>
          <ul className="rule-list">
            {spacingRules.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ul>
        </section>
      )}

      {/* ---------- Actions (visual-first) ---------- */}
      {actionRules.length > 0 && (
        <section>
          <h2 id={slugify("Actions")} className="section-title">
            Actions
          </h2>
          <p className="section-lede">
            One primary action, one optional secondary, left-aligned with
            <code>12px</code> between. Multiple primaries and reversed
            ordering are anti-patterns.
          </p>

          <h3 id={slugify("Action treatments")} className="subsection-title">
            Treatments
          </h3>
          <p className="subsection-lede">
            The approved arrangement beside the two anti-patterns. The
            <code>12px</code> gap is annotated on the canonical row.
          </p>
          <ActionTreatmentsDemo />

          <h3 id={slugify("Actions reference")} className="subsection-title">
            Reference
          </h3>
          <ul className="rule-list">
            {actionRules.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ul>
        </section>
      )}

      {/* ---------- Out of scope ---------- */}
      {outOfScopeContent && (
        <section>
          <h2 id={slugify("Out of scope")} className="section-title">
            Out of scope
          </h2>
          <MarkdownBody
            markdown={outOfScopeContent}
            basePath={doc.path}
            onNavigate={onNavigate}
          />
        </section>
      )}

      <section>
        <h2 id={slugify("Reference CSS")} className="section-title">
          Reference CSS
        </h2>
        <p className="section-lede">
          The dark-context form panel, fields, four states, and action row.
        </p>
        <div className="implementation-bar">
          <CopyCss css={FORMS_REFERENCE_CSS} label="full form CSS" />
          <button
            type="button"
            className="implementation-bar__toggle"
            aria-expanded={cssOpen}
            onClick={() => setCssOpen((v) => !v)}
          >
            {cssOpen ? "Hide CSS" : "Show CSS"}
          </button>
        </div>
        {cssOpen && (
          <div className="implementation-css">
            <CssCodeBlock code={FORMS_REFERENCE_CSS} />
          </div>
        )}
      </section>
    </section>
  );
}

/* =========================================================
   Live form demo blocks
   ========================================================= */

/** A complete form panel showing label + input + helper + action row, all
 *  at the spec'd values. Renders in default state. */
function FormAnatomyDemo() {
  return (
    <div className="form-panel form-panel--anatomy">
      <div className="form-field">
        <label className="form-label" htmlFor="anatomy-email">
          Email address
          <span className="form-required" aria-hidden>
            {" "}
            *
          </span>
        </label>
        <div
          className="form-input"
          data-state="default"
          id="anatomy-email"
          role="textbox"
          aria-readonly
        >
          jeremy@purity.com
        </div>
        <p className="form-helper">
          We will only use this address to reply to your inquiry.
        </p>
      </div>

      <div className="form-field">
        <label className="form-label" htmlFor="anatomy-message">
          Message
        </label>
        <div
          className="form-textarea"
          data-state="default"
          id="anatomy-message"
          role="textbox"
          aria-readonly
        >
          We work with sponsors and CROs to coordinate site selection, study
          start-up, and ongoing patient support across our network.
        </div>
      </div>

      <div className="form-actions">
        <button type="button" className="form-btn form-btn--primary">
          Send message
        </button>
        <button type="button" className="form-btn form-btn--secondary">
          Cancel
        </button>
      </div>
    </div>
  );
}

/** A single labelled input rendered in a given state. Used for the
 *  side-by-side states grid. The error variant shows the message text;
 *  others show the placeholder. */
function DemoField({
  state,
}: {
  state: "default" | "focus" | "error" | "disabled";
}) {
  const inputId = `state-${state}`;
  return (
    <div className="form-panel form-panel--state">
      <div className="form-field">
        <label className="form-label" htmlFor={inputId}>
          Email address
        </label>
        <div
          className="form-input"
          data-state={state}
          id={inputId}
          role="textbox"
          aria-readonly
          aria-disabled={state === "disabled" ? true : undefined}
        >
          {state === "error" ? (
            "not-an-email"
          ) : state === "disabled" ? (
            <span className="form-input__placeholder">
              you@email.com
            </span>
          ) : (
            <span className="form-input__placeholder">
              you@email.com
            </span>
          )}
        </div>
        {state === "error" && (
          <p className="form-error-text">Enter a valid email address.</p>
        )}
      </div>
    </div>
  );
}

/** Wrapper for each state in the states grid — small heading above the
 *  panel, short note below. */
function StateCell({
  label,
  note,
  children,
}: {
  label: string;
  note: string;
  children: React.ReactNode;
}) {
  return (
    <article className="form-state-cell">
      <header className="form-state-cell__head">
        <span className="form-state-cell__label">{label}</span>
      </header>
      {children}
      <p className="form-state-cell__note">{note}</p>
    </article>
  );
}

/* =========================================================
   Inputs section — visual references
   ========================================================= */

/** Single-line input rendered at actual size on a navy panel, with
 *  dimensional callouts arranged as a property panel beside it. */
function FieldAnatomyDemo() {
  return (
    <div className="field-anatomy">
      <div className="field-anatomy__stage">
        <div className="form-input field-anatomy__field" data-state="default">
          <span className="form-input__placeholder">you@email.com</span>
        </div>
      </div>
      <dl className="field-anatomy__props">
        <PropRow label="Height" value="44px" />
        <PropRow label="Horizontal padding" value="16px" />
        <PropRow label="Border-radius" value="10px" />
        <PropRow label="Border (default)" value="1px solid #C6CDCA" />
        <PropRow label="Input text" value="18px / weight 400" />
      </dl>
    </div>
  );
}

/** Four swatches showing the colors used inside an input field, with
 *  contrast values where they matter for accessibility. */
function FieldColorPalette() {
  return (
    <div className="field-palette">
      <FieldSwatch
        name="Field background"
        hex="#FCFBF8"
        role="Neutral 0"
      />
      <FieldSwatch
        name="Field text"
        hex="#1B2430"
        role="Neutral 900"
        sample="hello@purity.com"
        sampleColor="#1B2430"
        contrast="13.6:1 on field"
        contrastTone="pass"
      />
      <FieldSwatch
        name="Placeholder"
        hex="#657784"
        role="Neutral 600"
        sample="you@email.com"
        sampleColor="#657784"
        contrast="5.0:1 on field"
        contrastTone="pass"
      />
      <FieldSwatch
        name="Border (default)"
        hex="#C6CDCA"
        role="Neutral 300"
      />
    </div>
  );
}

/** Textarea at actual min-height with property callouts. */
function TextareaAnatomyDemo() {
  return (
    <div className="field-anatomy">
      <div className="field-anatomy__stage">
        <div
          className="form-textarea field-anatomy__textarea"
          data-state="default"
        >
          We work with sponsors and CROs to coordinate site selection,
          study start-up, and ongoing patient support across our network.
        </div>
      </div>
      <dl className="field-anatomy__props">
        <PropRow label="Min-height" value="160px" />
        <PropRow label="Vertical padding" value="16px" />
        <PropRow label="Horizontal padding" value="16px" />
        <PropRow label="Border-radius" value="10px" />
        <PropRow label="Border (default)" value="1px solid #C6CDCA" />
        <PropRow label="Input text" value="18px / weight 400" />
      </dl>
    </div>
  );
}

function PropRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="field-anatomy__row">
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

type FieldSwatchProps = {
  name: string;
  hex: string;
  role: string;
  /** Optional rendered sample of the color in context. */
  sample?: string;
  sampleColor?: string;
  /** Optional contrast annotation (e.g. "5.0:1 on field"). */
  contrast?: string;
  contrastTone?: "pass" | "fail";
};

function FieldSwatch({
  name,
  hex,
  role,
  sample,
  sampleColor,
  contrast,
  contrastTone,
}: FieldSwatchProps) {
  return (
    <article className="field-swatch">
      <div className="field-swatch__chip" style={{ background: hex }} aria-hidden />
      <div className="field-swatch__meta">
        <span className="field-swatch__name">{name}</span>
        <span className="field-swatch__hex">{hex}</span>
        <span className="field-swatch__role">{role}</span>
      </div>
      {sample && sampleColor && (
        <div
          className="field-swatch__sample"
          style={{ color: sampleColor }}
        >
          {sample}
        </div>
      )}
      {contrast && (
        <div className={`field-swatch__contrast field-swatch__contrast--${contrastTone}`}>
          {contrast}
        </div>
      )}
    </article>
  );
}

/* =========================================================
   Labels section — visual references
   ========================================================= */

/** Three side-by-side mockup frames — approved + two anti-patterns —
 *  showing the position rule. Mini browser chrome at top, faded context
 *  bars to imply surrounding form fields, the demo field at full
 *  opacity. Caption + status pill underneath each frame. */
function LabelPositionDemo() {
  return (
    <div className="label-position-grid">
      <LabelFrame variant="above" status="use" caption="Above the field">
        <ContextBars />
        <div className="label-frame__field-row">
          <div className="label-frame__label">Email address</div>
          <div className="label-frame__input" data-state="default" />
        </div>
        <ContextBars muted />
      </LabelFrame>

      <LabelFrame variant="floating" status="avoid" caption="Floating · not used">
        <ContextBars />
        <div className="label-frame__field-row">
          <div className="label-frame__input label-frame__input--floating" data-state="default">
            <span className="label-frame__floating-label">Email address</span>
          </div>
        </div>
        <ContextBars muted />
      </LabelFrame>

      <LabelFrame variant="inline" status="avoid" caption="Inline · not used">
        <ContextBars />
        <div className="label-frame__field-row label-frame__field-row--inline">
          <div className="label-frame__label label-frame__label--inline">
            Email address
          </div>
          <div className="label-frame__input" data-state="default" />
        </div>
        <ContextBars muted />
      </LabelFrame>
    </div>
  );
}

type LabelFrameProps = {
  variant: "above" | "floating" | "inline";
  status: "use" | "avoid";
  caption: string;
  children: React.ReactNode;
};

function LabelFrame({ status, caption, children }: LabelFrameProps) {
  return (
    <article className="label-frame">
      <header className="label-frame__bar" aria-hidden>
        <span className="label-frame__dot" />
        <span className="label-frame__dot" />
        <span className="label-frame__dot" />
        <span
          className={`label-frame__status label-frame__status--${status}`}
        >
          {status === "use" ? "Use" : "Avoid"}
        </span>
      </header>
      <div className="label-frame__body">{children}</div>
      <div className="label-frame__caption">{caption}</div>
    </article>
  );
}

/** A row of two faded horizontal bars to imply surrounding form
 *  context. Used above and below the demo field so the field reads as
 *  one element among others, not as the whole form. */
function ContextBars({ muted }: { muted?: boolean }) {
  return (
    <div
      className={`label-frame__context${
        muted ? " label-frame__context--muted" : ""
      }`}
      aria-hidden
    >
      <span />
      <span />
      <span />
    </div>
  );
}

/** Single label-and-field arrangement at actual size with property
 *  panel beside it — same pattern as FieldAnatomyDemo, but focused on
 *  label typography and the label-to-field gap. */
function LabelTypographyDemo() {
  return (
    <div className="field-anatomy">
      <div className="field-anatomy__stage label-typography__stage">
        <div className="label-typography__group">
          <label className="form-label" htmlFor="label-typo-sample">
            Email address
          </label>
          <div
            className="form-input field-anatomy__field"
            data-state="default"
            id="label-typo-sample"
          >
            <span className="form-input__placeholder">you@email.com</span>
          </div>
        </div>
      </div>
      <dl className="field-anatomy__props">
        <PropRow label="Size" value="14px / 0.875rem" />
        <PropRow label="Weight" value="400" />
        <PropRow label="Color (on dark)" value="#FCFBF8" />
        <PropRow label="Position" value="Above the field" />
        <PropRow label="Gap to field" value="8px" />
        <PropRow label="Typography role" value="Form Inputs" />
      </dl>
    </div>
  );
}

/* =========================================================
   Required indicator section — visual references
   ========================================================= */

/** Three side-by-side mockup frames using the same browser-chrome
 *  treatment as LabelPositionDemo: muted neutral asterisk (use), gold
 *  asterisk (avoid), and "(optional)" suffix on every field (avoid). */
function RequiredIndicatorDemo() {
  return (
    <div className="label-position-grid">
      <LabelFrame
        variant="above"
        status="use"
        caption="Muted neutral asterisk"
      >
        <ContextBars />
        <div className="label-frame__field-row">
          <div className="label-frame__label">
            Email address
            <span className="label-frame__asterisk label-frame__asterisk--muted">
              {" *"}
            </span>
          </div>
          <div className="label-frame__input" data-state="default" />
        </div>
        <ContextBars muted />
      </LabelFrame>

      <LabelFrame
        variant="above"
        status="avoid"
        caption="Gold asterisk · not used"
      >
        <ContextBars />
        <div className="label-frame__field-row">
          <div className="label-frame__label">
            Email address
            <span className="label-frame__asterisk label-frame__asterisk--gold">
              {" *"}
            </span>
          </div>
          <div className="label-frame__input" data-state="default" />
        </div>
        <ContextBars muted />
      </LabelFrame>

      <LabelFrame
        variant="above"
        status="avoid"
        caption="(optional) suffix · not used"
      >
        <ContextBars />
        <div className="label-frame__field-row">
          <div className="label-frame__label">
            Email address
            <span className="label-frame__asterisk label-frame__asterisk--suffix">
              {" (optional)"}
            </span>
          </div>
          <div className="label-frame__input" data-state="default" />
        </div>
        <ContextBars muted />
      </LabelFrame>
    </div>
  );
}

/* =========================================================
   Helper text section — visual references
   ========================================================= */

/** Anatomy demo: live label + field + helper text on the left, property
 *  panel on the right. Same pattern as Inputs Field anatomy. */
function HelperTextDemo() {
  return (
    <div className="field-anatomy">
      <div className="field-anatomy__stage label-typography__stage">
        <div className="label-typography__group">
          <label className="form-label" htmlFor="helper-typo-sample">
            Email address
          </label>
          <div
            className="form-input field-anatomy__field"
            data-state="default"
            id="helper-typo-sample"
          >
            <span className="form-input__placeholder">you@email.com</span>
          </div>
          <p className="form-helper">
            We will only use this address to reply to your inquiry.
          </p>
        </div>
      </div>
      <dl className="field-anatomy__props">
        <PropRow label="Size" value="12px" />
        <PropRow label="Weight" value="500" />
        <PropRow label="Line-height" value="1.2" />
        <PropRow label="Color (on dark)" value="rgba(255,255,255,.70)" />
        <PropRow label="Gap to field" value="8px" />
        <PropRow label="Typography role" value="Meta / Label" />
      </dl>
    </div>
  );
}

/* =========================================================
   Spacing section — visual references
   ========================================================= */

/** A multi-field form panel where every vertical gap is rendered at
 *  actual size, with a small gold band + mono pill to its right showing
 *  the spec value. The same band visual the Layout page uses for
 *  section spacing — re-applied at form-internal scale. */
function SpacingVerticalDemo() {
  return (
    <div className="form-spacing-stack">
      <div className="form-spacing-stack__panel">
        <SpacingRow label="Email address" hasField helperText="We will only use this address to reply to your inquiry." />
        <SpacingGap value={24} />
        <SpacingRow label="Phone number" hasField />
        <SpacingGap value={32} />
        <div className="form-spacing-stack__section-head">Site details</div>
        <SpacingGap value={24} />
        <SpacingRow label="Site name" hasField />
      </div>
      <ul className="form-spacing-stack__legend">
        <li>
          <span className="form-spacing-stack__legend-dot form-spacing-stack__legend-dot--inner" />
          <strong>8 px</strong> Label to field, field to helper / error
        </li>
        <li>
          <span className="form-spacing-stack__legend-dot form-spacing-stack__legend-dot--gap" />
          <strong>24 px</strong> Field group to next field group
        </li>
        <li>
          <span className="form-spacing-stack__legend-dot form-spacing-stack__legend-dot--section" />
          <strong>32 px</strong> Form section spacing
        </li>
      </ul>
    </div>
  );
}

/** A reusable "row" inside the spacing demo: label + field + optional
 *  helper text. The 8px gaps between elements are rendered as real
 *  thin gold bands using the same visual vocabulary as the larger
 *  24/32 bands — every gap in the demo is a band, just sized to the
 *  spec value. */
function SpacingRow({
  label,
  hasField,
  helperText,
}: {
  label: string;
  hasField: boolean;
  helperText?: string;
}) {
  return (
    <div className="form-spacing-row">
      <div className="form-spacing-row__label">{label}</div>
      {hasField && (
        <>
          <SpacingGap value={8} />
          <div className="form-input form-spacing-row__field" data-state="default">
            <span className="form-input__placeholder">{label.toLowerCase()}</span>
          </div>
        </>
      )}
      {helperText && (
        <>
          <SpacingGap value={8} />
          <p className="form-helper">{helperText}</p>
        </>
      )}
    </div>
  );
}

/** A vertical gap band sized to the spec value. For values below
 *  16px the band is too thin to fit a legible pill label; the band
 *  itself is the visual and the legend keys what it represents. For
 *  larger values (24, 32) a centered pill labels the band. */
function SpacingGap({ value }: { value: number }) {
  const small = value < 16;
  return (
    <div
      className={`form-spacing-gap${small ? " form-spacing-gap--small" : ""}`}
      style={{ height: `${value}px` }}
      aria-label={`${value}px gap`}
    >
      {!small && <span className="form-spacing-gap__label">{value}</span>}
    </div>
  );
}

/** Two fields side-by-side at the spec'd 24px gutter, with the gutter
 *  band annotated. */
function SpacingTwoColumnDemo() {
  return (
    <div className="form-spacing-twocol">
      <div className="form-spacing-twocol__field">
        <label className="form-label">First name</label>
        <div className="form-input" data-state="default">
          <span className="form-input__placeholder">First</span>
        </div>
      </div>
      <div className="form-spacing-twocol__gutter" aria-label="24px gutter">
        <span className="form-spacing-twocol__gutter-label">24</span>
      </div>
      <div className="form-spacing-twocol__field">
        <label className="form-label">Last name</label>
        <div className="form-input" data-state="default">
          <span className="form-input__placeholder">Last</span>
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   Actions section — visual references
   ========================================================= */

/** Three side-by-side action rows: the canonical primary + secondary,
 *  two competing primaries, and the reversed-order anti-pattern. The
 *  canonical row gets a 12px gap annotation. */
function ActionTreatmentsDemo() {
  return (
    <div className="label-position-grid">
      <LabelFrame
        variant="above"
        status="use"
        caption="Primary + secondary · 12px gap"
      >
        <ContextBars />
        <div className="form-action-row">
          <button type="button" className="form-btn form-btn--primary">
            Send
          </button>
          <button type="button" className="form-btn form-btn--secondary">
            Cancel
          </button>
        </div>
        <ContextBars muted />
      </LabelFrame>

      <LabelFrame
        variant="above"
        status="avoid"
        caption="Two primaries · not used"
      >
        <ContextBars />
        <div className="form-action-row">
          <button type="button" className="form-btn form-btn--primary">
            Send
          </button>
          <button type="button" className="form-btn form-btn--primary">
            Save
          </button>
        </div>
        <ContextBars muted />
      </LabelFrame>

      <LabelFrame
        variant="above"
        status="avoid"
        caption="Reversed order · not used"
      >
        <ContextBars />
        <div className="form-action-row">
          <button type="button" className="form-btn form-btn--secondary">
            Cancel
          </button>
          <button type="button" className="form-btn form-btn--primary">
            Send
          </button>
        </div>
        <ContextBars muted />
      </LabelFrame>
    </div>
  );
}

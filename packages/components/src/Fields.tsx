// Form controls: radio, group box, text field / area, pop-up menu, slider, progress bar. The label
// and the control are siblings (a FieldRow or FieldRow stacked wraps them), tied by id/htmlFor;
// without an id the pair gets a generated one.
import { type Attrs, type Node, type Style, useId } from "clio-jsx";
import { classed, withVar } from "./cx.ts";

/** The id that ties a label to its control: the caller's, or a generated one when only a label is given. */
function useFieldId(id: Attrs<"input">["id"], label: Node) {
  const auto = useId();
  return id ?? (label != null ? auto : undefined);
}

export type RadioProps = Omit<Attrs<"input">, "type" | "role"> & { label: Node };

export function Radio({ label, ...input }: RadioProps) {
  return (
    <label>
      <input {...input} type="radio" /> {label}
    </label>
  );
}

export type FieldsetProps = Omit<Attrs<"fieldset">, "title"> & { legend: Node };

export function Fieldset({ legend, children, ...rest }: FieldsetProps) {
  return (
    <fieldset {...rest}>
      <legend>{legend}</legend>
      {children}
    </fieldset>
  );
}

export type TextFieldProps = Omit<Attrs<"input">, "type" | "role"> & {
  label?: Node;
  type?: "text" | "search" | "password" | "email" | "url" | "tel" | "number";
};

export function TextField({ label, type = "text", id, ...input }: TextFieldProps) {
  const fieldId = useFieldId(id, label);
  return (
    <>
      {label != null && <label htmlFor={fieldId}>{label}</label>}
      <input {...input} id={fieldId} type={type as "text"} />
    </>
  );
}

export type TextAreaProps = Attrs<"textarea"> & { label?: Node };

export function TextArea({ label, id, ...area }: TextAreaProps) {
  const fieldId = useFieldId(id, label);
  return (
    <>
      {label != null && <label htmlFor={fieldId}>{label}</label>}
      <textarea {...area} id={fieldId} />
    </>
  );
}

export type SelectProps = Attrs<"select"> & { label?: Node };

/** The pop-up menu: a native <select>; pass <option>s as children. */
export function Select({ label, id, ...select }: SelectProps) {
  const fieldId = useFieldId(id, label);
  return (
    <>
      {label != null && <label htmlFor={fieldId}>{label}</label>}
      <select {...select} id={fieldId} />
    </>
  );
}

export type SliderProps = Omit<Attrs<"input">, "type" | "role" | "style"> & {
  style?: Style | undefined;
  /** Draw this many tick marks (sets --clio-slider-tick-count). */
  ticks?: number;
};

export function Slider({ ticks, style, ...input }: SliderProps) {
  return <input {...classed(input, ticks !== undefined && "ticks")} type="range" style={ticks === undefined ? style : withVar(style, "--clio-slider-tick-count", String(ticks))} />;
}

export type ProgressProps = Attrs<"progress">;

/** Progress bar; children are the fallback text ("62%"). Omit `value` for indeterminate. */
export function Progress(props: ProgressProps) {
  return <progress {...props} />;
}

"use client";

import { unstable_rethrow } from "next/navigation";
import {
  createContext, startTransition, useActionState, useContext, useEffect, useId, useRef, type ReactNode,
} from "react";
import type { ActionResult, FormAction } from "@/lib/actions/result";

const FormState = createContext<{ result: ActionResult; pending: boolean }>({ result: undefined, pending: false });

/** A form backed by a server action. Entries stay in place when saving fails. */
export function Form({
  action,
  className = "space-y-5",
  resetOnSuccess = false,
  submitOnChange = false,
  children,
}: {
  action: FormAction;
  className?: string;
  resetOnSuccess?: boolean;
  submitOnChange?: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLFormElement>(null);
  const [result, dispatch, pending] = useActionState(async (_: ActionResult, data: FormData) => {
    // The server rejects a very large body before the action can explain why. Photos are the only uploads.
    const large = [...data].find(([, value]) => value instanceof File && value.size > 2 * 1024 * 1024);
    if (large) return { errors: { [large[0]]: ["Use a JPG, PNG or WebP under 2 MB"] } };
    try {
      const next = await action(data);
      if (next?.ok && resetOnSuccess) ref.current?.reset();
      return next;
    } catch (error) {
      unstable_rethrow(error);
      return { message: "Couldn't reach the server. Your entries are still here, so try again." };
    }
  }, undefined);

  useEffect(() => {
    const field = ref.current?.querySelector<HTMLElement>("[aria-invalid=true]");
    field?.closest("details")?.setAttribute("open", "");
    field?.focus();
  }, [result]);

  return (
    <form
      ref={ref}
      // Before hydration a plain submit must not put a password in the address bar.
      method="post"
      noValidate
      className={className}
      onChange={submitOnChange ? (event) => event.currentTarget.requestSubmit() : undefined}
      // Submitting by hand, because <form action> clears every field even when the action reports errors.
      onSubmit={(event) => {
        event.preventDefault();
        if (pending) return;
        const data = new FormData(event.currentTarget);
        startTransition(() => dispatch(data));
      }}
    >
      <FormState value={{ result, pending }}>{children}</FormState>
    </form>
  );
}

/** The submit button with the form's saved or failed message beside it. */
export function Submit({ children, className = "btn-solid" }: { children: ReactNode; className?: string }) {
  const { result, pending } = useContext(FormState);
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <button type="submit" aria-disabled={pending} className={`btn ${className} ${pending ? "opacity-60" : ""}`}>
        {pending ? "Saving…" : children}
      </button>
      <p role="status" className={`text-sm font-medium ${result?.ok ? "text-leaf" : "text-sili"}`}>
        {!pending && result?.message}
      </p>
    </div>
  );
}

type FieldProps = {
  label: string;
  name: string;
  hint?: string;
  defaultValue?: string | number | null;
  className?: string;
};

function useField(name: string, hint?: string) {
  const id = useId();
  const error = useContext(FormState).result?.errors?.[name]?.[0];
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
  return { id, error, control: { id, name, "aria-invalid": error ? true : undefined, "aria-describedby": describedBy } };
}

function Shell({
  id, label, hint, error, className, children,
}: { id: string; label: string; hint?: string; error?: string; className?: string; children: ReactNode }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block font-medium">{label}</label>
      {children}
      {hint && <p id={`${id}-hint`} className="mt-1.5 text-sm text-muted">{hint}</p>}
      {error && <p id={`${id}-error`} className="mt-1.5 text-sm font-medium text-sili">{error}</p>}
    </div>
  );
}

export function Field({
  label, name, hint, defaultValue, className, ...input
}: FieldProps & Omit<React.ComponentProps<"input">, "defaultValue">) {
  const { id, error, control } = useField(name, hint);
  return (
    <Shell {...{ id, label, hint, error, className }}>
      <input {...input} {...control} defaultValue={defaultValue ?? ""} className="input" />
    </Shell>
  );
}

export function TextArea({ label, name, hint, defaultValue, className, rows = 3 }: FieldProps & { rows?: number }) {
  const { id, error, control } = useField(name, hint);
  return (
    <Shell {...{ id, label, hint, error, className }}>
      <textarea {...control} rows={rows} defaultValue={defaultValue ?? ""} className="input" />
    </Shell>
  );
}

export function Select({
  label, name, hint, defaultValue, className, options, placeholder, ...select
}: FieldProps & { options: Record<string, string>; placeholder?: string } & Omit<
    React.ComponentProps<"select">, "defaultValue"
  >) {
  const { id, error, control } = useField(name, hint);
  return (
    <Shell {...{ id, label, hint, error, className }}>
      <select {...select} {...control} defaultValue={defaultValue ?? ""} className="input">
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {Object.entries(options).map(([value, text]) => (
          <option key={value} value={value}>{text}</option>
        ))}
      </select>
    </Shell>
  );
}

export function Checkboxes({
  label, name, options, defaultValue = [],
}: { label: string; name: string; options: Record<string, string>; defaultValue?: string[] }) {
  return (
    <fieldset>
      <legend className="mb-1.5 font-medium">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {Object.entries(options).map(([value, text]) => (
          <label
            key={value}
            className="flex min-h-11 cursor-pointer items-center gap-2 rounded-control border border-control bg-white px-3 has-checked:border-ube has-checked:bg-ube-soft"
          >
            <input
              type="checkbox"
              name={name}
              value={value}
              defaultChecked={defaultValue.includes(value)}
              className="size-4 accent-ube"
            />
            {text}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Deletes only after the browser's own confirmation. */
export function ConfirmButton({ action, confirm, children }: { action: FormAction; confirm: string; children: ReactNode }) {
  return (
    <Form action={async (data) => (window.confirm(confirm) ? action(data) : undefined)} className="">
      <Submit className="btn-danger">{children}</Submit>
    </Form>
  );
}

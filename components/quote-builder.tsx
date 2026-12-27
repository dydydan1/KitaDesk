"use client";

import { useState } from "react";
import { PrintButton } from "@/components/print-button";
import { formatDate, formatMoney, quoteTotals, type ISODate, type Service } from "@/lib/domain";

const ADD_ONS = { usage: "Paid ad usage", exclusivity: "Exclusivity", rush: "Rush delivery" };

const Input = ({ label, ...props }: { label: string } & React.ComponentProps<"input">) => (
  <label className="block font-medium">
    <span className="mb-1.5 block">{label}</span>
    <input {...props} className="input" />
  </label>
);

// shortcut: a quote lives only on this page; save it to the database if creators want to reopen old ones.
export function QuoteBuilder({ services, sender, contact, today }: {
  services: Service[]; sender: string; contact: string | null; today: ISODate;
}) {
  const [picked, setPicked] = useState(() =>
    services.map((s) => ({ quantity: "0", price: String(s.starting_price ?? "") })),
  );
  const [text, setText] = useState({ brand: "", until: "", notes: "", usage: "", exclusivity: "", rush: "" });

  const number = (value: string, max: number) => Math.min(Math.max(Number(value) || 0, 0), max);
  const lines = services.map((s, i) => ({
    name: s.name,
    currency: s.currency,
    quantity: Math.floor(number(picked[i].quantity, 99)),
    price: number(picked[i].price, 999_999_999),
  })).filter((line) => line.quantity > 0);
  const totals = quoteTotals(
    lines,
    Object.entries(ADD_ONS).map(([key, label]) => ({ label, percent: number(text[key as keyof typeof ADD_ONS], 500) })),
  );
  const set = (key: keyof typeof text) => (e: { target: { value: string } }) => setText({ ...text, [key]: e.target.value });
  const change = (i: number, key: "quantity" | "price", value: string) =>
    setPicked(picked.map((p, at) => (at === i ? { ...p, [key]: value } : p)));

  return (
    <>
      <div className="panel mb-6 space-y-5 p-5 sm:p-6 print:hidden">
        <ul className="divide-y divide-line">
          {services.map((s, i) => (
            <li key={s.id} className="py-3">
              <fieldset className="grid grid-cols-[6rem_minmax(0,1fr)] gap-3 sm:max-w-md">
                <legend className="mb-1.5 font-semibold wrap-anywhere">{s.name}</legend>
                <Input label="How many" type="number" min="0" max="99" inputMode="numeric" value={picked[i].quantity} onChange={(e) => change(i, "quantity", e.target.value)} />
                <Input label={`Price each (${s.currency})`} type="number" min="0" inputMode="decimal" value={picked[i].price} onChange={(e) => change(i, "price", e.target.value)} />
              </fieldset>
            </li>
          ))}
        </ul>
        <div className="grid gap-3 sm:grid-cols-3">
          {Object.entries(ADD_ONS).map(([key, label]) => (
            <Input key={key} label={`${label} (+ %)`} type="number" min="0" max="500" inputMode="numeric" value={text[key as keyof typeof ADD_ONS]} onChange={set(key as keyof typeof ADD_ONS)} />
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Input label="Brand name" maxLength={120} value={text.brand} onChange={set("brand")} />
          <Input label="Valid until" type="date" min={today} value={text.until} onChange={set("until")} />
        </div>
        <label className="block font-medium">
          <span className="mb-1.5 block">Notes on the quote</span>
          <textarea className="input" rows={3} maxLength={1000} value={text.notes} onChange={set("notes")} />
        </label>
      </div>

      {lines.length ? (
        <>
          <div className="mb-3 print:hidden"><PrintButton /></div>
          <article aria-label="Quote preview" className="panel space-y-5 p-6 wrap-anywhere print:border-0 print:p-0">
            <header>
              <h2 className="text-2xl">Quote{text.brand && ` for ${text.brand}`}</h2>
              <p className="text-muted">From {sender}{contact && `, ${contact}`}</p>
              <p className="text-muted">{formatDate(today)}{text.until && `. Valid until ${formatDate(text.until)}`}</p>
            </header>
            <ul className="divide-y divide-line border-y border-line">
              {lines.map((line, i) => (
                <li key={i} className="flex flex-wrap justify-between gap-x-4 py-2">
                  <span>{line.quantity} × {line.name}</span>
                  <span className="font-medium">{formatMoney((Math.round(line.price * 100) * line.quantity) / 100, line.currency)}</span>
                </li>
              ))}
            </ul>
            {totals.map((t) => (
              <dl key={t.currency} className="ml-auto grid max-w-sm grid-cols-[1fr_auto] gap-x-6 gap-y-1">
                {t.extras.length > 0 && (<><dt>Subtotal</dt><dd className="text-right">{formatMoney(t.subtotal, t.currency)}</dd></>)}
                {t.extras.map((e) => (
                  <div key={e.label} className="contents">
                    <dt>{e.label} ({e.percent}%)</dt>
                    <dd className="text-right">{formatMoney(e.amount, t.currency)}</dd>
                  </div>
                ))}
                <dt className="font-semibold">Total</dt>
                <dd className="font-display text-right text-xl font-semibold">{formatMoney(t.total, t.currency)}</dd>
              </dl>
            ))}
            {text.notes && <p className="whitespace-pre-line">{text.notes}</p>}
          </article>
        </>
      ) : (
        <p className="text-muted print:hidden">Set how many of a service to see the quote.</p>
      )}
    </>
  );
}

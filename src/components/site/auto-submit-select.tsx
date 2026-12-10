"use client";

export function AutoSubmitSelect({ options, ...props }: React.ComponentProps<"select"> & { options: [string, string][] }) {
  return (
    <select
      {...props}
      className="h-9 rounded-lg border border-line bg-white px-2 text-sm"
      onChange={(e) => e.currentTarget.form?.requestSubmit()}
    >
      {options.map(([v, l]) => (
        <option key={v} value={v}>
          {l}
        </option>
      ))}
    </select>
  );
}

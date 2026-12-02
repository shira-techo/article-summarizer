"use client";

import { useEffect, useState } from "react";

// The only client code: disable the button while the server works, so one click = one summary.
export function SubmitButton() {
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const form = document.querySelector("form");
    const onSubmit = () => setBusy(true);
    form?.addEventListener("submit", onSubmit);
    return () => form?.removeEventListener("submit", onSubmit);
  }, []);
  return (
    <button type="submit" disabled={busy}>
      {busy ? "Summarizing…" : "Summarize"}
    </button>
  );
}

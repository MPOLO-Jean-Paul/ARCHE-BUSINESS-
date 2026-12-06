"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

export function useAdminSave(url: string, jsonMethod: "PATCH" | "POST" = "PATCH") {
  const router = useRouter();
  const lock = useRef(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ message: string; error?: boolean }>();

  async function save(data: FormData | object, success: string) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setFeedback(undefined);
    try {
      const response = await fetch(url, data instanceof FormData
        ? { method: "POST", body: data }
        : { method: jsonMethod, headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Enregistrement impossible.");
      setFeedback({ message: success });
      router.refresh();
      return result;
    } catch (error) {
      setFeedback({ error: true, message: error instanceof Error ? error.message : "Connexion interrompue." });
    } finally {
      setBusy(false);
      lock.current = false;
    }
  }
  return { busy, feedback, save };
}

export function AdminFeedback({ feedback }: { feedback?: { message: string; error?: boolean } }) {
  return feedback && <small className={feedback.error ? "error" : "admin-success"} role={feedback.error ? "alert" : "status"}>{feedback.message}</small>;
}

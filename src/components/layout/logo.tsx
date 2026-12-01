import { cn } from "@/lib/utils";

/** A white lotus, Saraswati's seat. */
export function LotusMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden="true"
      className={cn("size-7", className)}
      fill="currentColor"
    >
      <path d="M16 4.5c3.6 4.4 3.7 10.2.1 14.8-3.7-4.6-3.8-10.4-.1-14.8Z" />
      <path opacity=".85" d="M15.9 19.4c-5-.4-8.5-3.9-9-8.6 4.1.4 7.7 3.4 9 8.6Zm.2 0c5-.4 8.5-3.9 9-8.6-4.1.4-7.7 3.4-9 8.6Z" />
      <path opacity=".65" d="M16 20.6c-6.1 1.3-11.2-.6-13.4-4.6 4.6-.6 9.6 1 13.4 4.6Zm0 0c6.1 1.3 11.2-.6 13.4-4.6-4.6-.6-9.6 1-13.4 4.6Z" />
      <rect x="6.5" y="23.4" width="19" height="1.6" rx=".8" opacity=".9" />
      <rect x="10" y="26.6" width="12" height="1.6" rx=".8" opacity=".6" />
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-2", className)}>
      <LotusMark className="text-haldi" />
      <span className="font-display text-lg leading-none font-semibold tracking-tight">
        Saraswati <span className="font-normal">Archives</span>
      </span>
    </span>
  );
}

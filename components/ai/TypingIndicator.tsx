import { PersonaAvatar, getPersonaMeta } from "./PersonaAvatar";
import type { PersonaId } from "@/lib/types";

export function TypingIndicator({ persona }: { persona: PersonaId }) {
  const meta = getPersonaMeta(persona);
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-zinc-200 bg-white px-4 py-3 shadow-xs">
      <PersonaAvatar persona={persona} size="sm" />
      <div className="flex items-center gap-2 text-sm text-zinc-600">
        <span className="font-medium text-zinc-800">{meta.name}</span>
        <span>is typing</span>
        <span className="inline-flex gap-1" aria-hidden="true">
          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-indigo-600 [animation-delay:0ms]" />
          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-indigo-600 [animation-delay:150ms]" />
          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-indigo-600 [animation-delay:300ms]" />
        </span>
      </div>
    </div>
  );
}

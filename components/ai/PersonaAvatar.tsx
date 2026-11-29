import { cn } from "@/lib/utils";
import type { PersonaId } from "@/lib/types";

const PERSONA_META: Record<
  PersonaId,
  { initial: string; name: string; role: string; bg: string }
> = {
  meera: {
    initial: "M",
    name: "Meera",
    role: "Engineering Manager",
    bg: "bg-indigo-700 text-white",
  },
  arjun: {
    initial: "A",
    name: "Arjun",
    role: "Senior Engineer",
    bg: "bg-emerald-600 text-white",
  },
  riya: {
    initial: "R",
    name: "Riya",
    role: "Talent Partner",
    bg: "bg-amber-600 text-white",
  },
};

export function getPersonaMeta(persona: PersonaId) {
  return PERSONA_META[persona];
}

export function PersonaAvatar({
  persona,
  size = "md",
}: {
  persona: PersonaId;
  size?: "sm" | "md" | "lg";
}) {
  const meta = PERSONA_META[persona];
  const sizeClass =
    size === "sm"
      ? "h-7 w-7 text-xs"
      : size === "lg"
      ? "h-11 w-11 text-base"
      : "h-9 w-9 text-sm";

  return (
    <div
      aria-label={`${meta.name}, ${meta.role}`}
      title={`${meta.name} (${meta.role})`}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-semibold select-none",
        meta.bg,
        sizeClass
      )}
    >
      {meta.initial}
    </div>
  );
}

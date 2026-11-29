"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Search, X } from "lucide-react";
import { EXAMPLES, ROLES, SKILLS } from "@/lib/data";
import { useDayOneStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { ExampleScenario, InterestTag, StudentProfile } from "@/lib/types";

const SKILL_LEVEL_LABELS: Record<number, string> = {
  0: "0 — None",
  1: "1 — Heard of it",
  2: "2 — Basics",
  3: "3 — Can build small things",
  4: "4 — Confident",
  5: "5 — Can teach it",
};

const INTEREST_OPTIONS: Array<{ id: InterestTag; label: string }> = [
  { id: "ai", label: "Artificial Intelligence" },
  { id: "problem_solving", label: "Problem Solving" },
  { id: "data", label: "Data & Analytics" },
  { id: "building_products", label: "Building Products" },
  { id: "design", label: "UI & Design" },
  { id: "math", label: "Mathematics & Stats" },
  { id: "infrastructure", label: "Cloud & Infrastructure" },
  { id: "security", label: "Cybersecurity" },
  { id: "mobile", label: "Mobile Apps" },
  { id: "people", label: "People & Leadership" },
  { id: "business", label: "Business & Strategy" },
];

const AVATAR_COLORS = [
  "#4f46e5",
  "#059669",
  "#d97706",
  "#0284c7",
  "#7c3aed",
  "#be123c",
];

const STEP_TITLES = [
  "About you",
  "What you know",
  "What excites you",
  "Your time",
] as const;

export default function JoinPage() {
  const router = useRouter();
  const existingProfile = useDayOneStore((s) => s.profile);
  const setProfile = useDayOneStore((s) => s.setProfile);
  const loadExample = useDayOneStore((s) => s.loadExample);

  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [skillQuery, setSkillQuery] = useState("");

  const [name, setName] = useState(existingProfile?.name ?? "");
  const [degree, setDegree] = useState(existingProfile?.degree ?? "B.Tech");
  const [branch, setBranch] = useState(existingProfile?.branch ?? "");
  const [year, setYear] = useState(existingProfile?.year ?? "2nd Year");
  const [college, setCollege] = useState(existingProfile?.college ?? "");
  const [experienceLevel, setExperienceLevel] = useState<
    StudentProfile["experienceLevel"]
  >(existingProfile?.experienceLevel ?? "beginner");
  const [avatarColor, setAvatarColor] = useState(
    existingProfile?.avatarColor ?? "#4f46e5"
  );

  const [selfRatings, setSelfRatings] = useState<Record<string, number>>(
    existingProfile?.selfRatings ?? {}
  );
  const [interestTags, setInterestTags] = useState<InterestTag[]>(
    existingProfile?.interestTags ?? []
  );
  const [goalRoleId, setGoalRoleId] = useState<string>(
    existingProfile?.goalRoleId ?? "not_sure"
  );
  const [hoursPerWeek, setHoursPerWeek] = useState<number>(
    existingProfile?.hoursPerWeek ?? 8
  );
  const [targetWeeks, setTargetWeeks] = useState<number>(
    existingProfile?.targetWeeks ?? 12
  );

  const saveDraftToStore = (): StudentProfile => {
    const profile: StudentProfile = {
      id: existingProfile?.id ?? `student_${Date.now()}`,
      name: name.trim() || "DayOne Intern",
      degree: degree.trim() || "B.Tech",
      branch: branch.trim() || "Computer Science",
      year: year.trim() || "2nd Year",
      college: college.trim() || undefined,
      experienceLevel,
      selfRatings,
      interestTags,
      goalRoleId,
      hoursPerWeek,
      targetWeeks,
      avatarColor,
      examMode: existingProfile?.examMode ?? false,
      createdAt: existingProfile?.createdAt ?? new Date().toISOString(),
    };
    setProfile(profile);
    return profile;
  };

  const validateStep = (idx: number): string | null => {
    if (idx === 0) {
      if (!name.trim()) return "Please enter your name.";
      if (!degree.trim()) return "Please enter your degree (e.g. B.Tech, B.Sc, BCA).";
      if (!branch.trim()) return "Please enter your branch or stream.";
    }
    if (idx === 2) {
      if (interestTags.length === 0) {
        return "Select at least 1 interest tag so we can personalize your team fit.";
      }
    }
    if (idx === 3) {
      if (hoursPerWeek < 2 || hoursPerWeek > 40) {
        return "Weekly hours must be between 2 and 40.";
      }
      if (targetWeeks < 4 || targetWeeks > 52) {
        return "Target timeline must be between 4 and 52 weeks.";
      }
    }
    return null;
  };

  const handleNext = () => {
    const err = validateStep(step);
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    saveDraftToStore();
    if (step < 3) {
      setStep((s) => s + 1);
    } else {
      router.push("/channels/welcome");
    }
  };

  const handleBack = () => {
    setError(null);
    saveDraftToStore();
    setStep((s) => Math.max(0, s - 1));
  };

  const handleInstantExample = (id: ExampleScenario["id"]) => {
    loadExample(id, false);
    router.push("/channels/welcome");
  };

  const selectedSkillIds = Object.keys(selfRatings).filter(
    (k) => selfRatings[k] !== undefined
  );

  const filteredSkills = SKILLS.filter((sk) =>
    sk.name.toLowerCase().includes(skillQuery.trim().toLowerCase())
  ).slice(0, 18);

  const toggleSkill = (skillId: string) => {
    setSelfRatings((prev) => {
      const next = { ...prev };
      if (next[skillId] !== undefined) {
        delete next[skillId];
      } else {
        next[skillId] = 2;
      }
      return next;
    });
  };

  const toggleInterest = (tag: InterestTag) => {
    setInterestTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#e3e0d8] pb-4">
        <div>
          <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-indigo-700 mb-1">
            DayOne Labs · Intern Onboarding
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950">
            Join DayOne Labs
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Takes under 3 minutes. Your answers help Meera, Arjun, and Riya
            personalize your first team rotation and sprint plan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-zinc-500">Quick fill:</span>
          {EXAMPLES.map((ex, idx) => (
            <Button
              key={ex.id}
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleInstantExample(ex.id)}
            >
              Example {idx + 1}
            </Button>
          ))}
        </div>
      </div>

      {/* Progress Bar */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-medium text-zinc-600">
          <span>
            Step {step + 1} of {STEP_TITLES.length}:{" "}
            <strong className="text-zinc-950">{STEP_TITLES[step]}</strong>
          </span>
          <span>{Math.round(((step + 1) / STEP_TITLES.length) * 100)}%</span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-200">
          <div
            className="h-full rounded-full bg-indigo-700 transition-all"
            style={{ width: `${((step + 1) / STEP_TITLES.length) * 100}%` }}
          />
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{STEP_TITLES[step]}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          {/* STEP 1: ABOUT YOU */}
          {step === 0 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <label htmlFor="join-name" className="text-sm font-medium text-zinc-800">
                  Full Name *
                </label>
                <input
                  id="join-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Ananya Verma"
                  className="w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="join-degree" className="text-sm font-medium text-zinc-800">
                  Degree *
                </label>
                <input
                  id="join-degree"
                  type="text"
                  value={degree}
                  onChange={(e) => setDegree(e.target.value)}
                  placeholder="e.g., B.Tech, B.Sc, BCA, MCA"
                  className="w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="join-branch" className="text-sm font-medium text-zinc-800">
                  Branch / Stream *
                </label>
                <input
                  id="join-branch"
                  type="text"
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  placeholder="e.g., Computer Science, IT, ECE"
                  className="w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="join-year" className="text-sm font-medium text-zinc-800">
                  Current Year / Status
                </label>
                <select
                  id="join-year"
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  className="w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900"
                >
                  <option value="1st Year">1st Year</option>
                  <option value="2nd Year">2nd Year</option>
                  <option value="3rd Year">3rd Year</option>
                  <option value="Final Year">Final Year</option>
                  <option value="Fresh Graduate">Fresh Graduate</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="join-exp" className="text-sm font-medium text-zinc-800">
                  Overall Coding Experience
                </label>
                <select
                  id="join-exp"
                  value={experienceLevel}
                  onChange={(e) =>
                    setExperienceLevel(
                      e.target.value as StudentProfile["experienceLevel"]
                    )
                  }
                  className="w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900"
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="join-college" className="text-sm font-medium text-zinc-800">
                  College (Optional)
                </label>
                <input
                  id="join-college"
                  type="text"
                  value={college}
                  onChange={(e) => setCollege(e.target.value)}
                  placeholder="e.g., NIT Jaipur"
                  className="w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900"
                />
              </div>

              <div className="space-y-1.5">
                <span className="text-sm font-medium text-zinc-800 block">
                  Badge Colour
                </span>
                <div className="flex items-center gap-2 pt-1">
                  {AVATAR_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setAvatarColor(c)}
                      aria-label={`Select avatar color ${c}`}
                      className={cn(
                        "h-8 w-8 rounded-full transition-transform cursor-pointer",
                        avatarColor === c && "ring-2 ring-offset-2 ring-zinc-900 scale-110"
                      )}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: WHAT YOU KNOW */}
          {step === 1 && (
            <div className="space-y-5">
              <div className="relative">
                <Search
                  className="absolute left-3.5 top-3 h-4 w-4 text-zinc-400"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={skillQuery}
                  onChange={(e) => setSkillQuery(e.target.value)}
                  placeholder="Search skills (e.g., Python, SQL, HTML, React, Basic Mathematics)..."
                  aria-label="Search skills"
                  className="w-full rounded-xl border border-zinc-300 bg-white pl-10 pr-4 py-2.5 text-sm text-zinc-900"
                />
              </div>

              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-2">
                  Tap skills you have tried before ({selectedSkillIds.length} selected)
                </div>
                <div className="flex flex-wrap gap-2">
                  {filteredSkills.map((sk) => {
                    const selected = selfRatings[sk.id] !== undefined;
                    return (
                      <button
                        key={sk.id}
                        type="button"
                        onClick={() => toggleSkill(sk.id)}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                          selected
                            ? "border-indigo-700 bg-indigo-700 text-white"
                            : "border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50"
                        )}
                      >
                        {selected && <Check className="h-3 w-3" aria-hidden="true" />}
                        {sk.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {selectedSkillIds.length > 0 ? (
                <div className="space-y-3 pt-2 border-t border-zinc-200">
                  <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    Rate your current comfort (0 to 5)
                  </div>
                  <div className="grid gap-3">
                    {selectedSkillIds.map((sid) => {
                      const skillObj = SKILLS.find((s) => s.id === sid);
                      const val = selfRatings[sid] ?? 0;
                      return (
                        <div
                          key={sid}
                          className="rounded-xl border border-zinc-200 bg-zinc-50 p-3.5 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-zinc-900">
                              {skillObj?.name ?? sid}
                            </span>
                            <div className="flex items-center gap-2">
                              <Badge variant="indigo">
                                {SKILL_LEVEL_LABELS[val] ?? `${val}`}
                              </Badge>
                              <button
                                type="button"
                                onClick={() => toggleSkill(sid)}
                                aria-label={`Remove ${skillObj?.name ?? sid}`}
                                className="rounded p-1 text-zinc-400 hover:bg-zinc-200 hover:text-zinc-700 cursor-pointer"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={5}
                            step={1}
                            value={val}
                            aria-label={`${skillObj?.name ?? sid} comfort rating`}
                            onChange={(e) =>
                              setSelfRatings((prev) => ({
                                ...prev,
                                [sid]: Number(e.target.value),
                              }))
                            }
                            className="w-full accent-indigo-700"
                          />
                          <div className="flex justify-between text-[10px] text-zinc-500">
                            <span>0 none</span>
                            <span>1 heard of it</span>
                            <span>2 basics</span>
                            <span>3 small things</span>
                            <span>4 confident</span>
                            <span>5 teach it</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-zinc-300 p-4 text-center text-sm text-zinc-500">
                  No skills selected yet. That&apos;s totally okay — tap any skills
                  you know above, or click Next if you are starting from scratch.
                </div>
              )}
            </div>
          )}

          {/* STEP 3: WHAT EXCITES YOU */}
          {step === 2 && (
            <div className="space-y-6">
              <div className="space-y-2.5">
                <div className="text-sm font-medium text-zinc-800">
                  Which areas excite you? *
                </div>
                <div className="flex flex-wrap gap-2">
                  {INTEREST_OPTIONS.map((opt) => {
                    const active = interestTags.includes(opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => toggleInterest(opt.id)}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-medium transition-colors cursor-pointer",
                          active
                            ? "border-indigo-700 bg-indigo-50 text-indigo-900 ring-1 ring-indigo-700"
                            : "border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50"
                        )}
                      >
                        {active && <Check className="h-3.5 w-3.5 text-indigo-700" />}
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <label htmlFor="join-goal" className="text-sm font-medium text-zinc-800 block">
                  Target Role (or choose &quot;Not sure&quot; for Rotation Week)
                </label>
                <select
                  id="join-goal"
                  value={goalRoleId}
                  onChange={(e) => setGoalRoleId(e.target.value)}
                  className="w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900"
                >
                  <option value="not_sure">Not sure yet — help me discover via Rotation Week</option>
                  {ROLES.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.title} ({r.teamName})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* STEP 4: YOUR TIME */}
          {step === 3 && (
            <div className="space-y-6">
              <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <label htmlFor="join-hours" className="text-sm font-semibold text-zinc-900">
                    Hours available per week
                  </label>
                  <Badge variant="indigo">{hoursPerWeek} hrs / week</Badge>
                </div>
                <input
                  id="join-hours"
                  type="range"
                  min={2}
                  max={40}
                  step={1}
                  value={hoursPerWeek}
                  onChange={(e) => setHoursPerWeek(Number(e.target.value))}
                  className="w-full accent-indigo-700"
                />
                <div className="flex justify-between text-xs text-zinc-500">
                  <span>2 hrs (Exam pace)</span>
                  <span>10 hrs (Balanced)</span>
                  <span>40 hrs (Full-time)</span>
                </div>
              </div>

              <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <label htmlFor="join-weeks" className="text-sm font-semibold text-zinc-900">
                    Target timeline (weeks)
                  </label>
                  <Badge variant="amber">{targetWeeks} weeks</Badge>
                </div>
                <input
                  id="join-weeks"
                  type="range"
                  min={4}
                  max={52}
                  step={1}
                  value={targetWeeks}
                  onChange={(e) => setTargetWeeks(Number(e.target.value))}
                  className="w-full accent-indigo-700"
                />
                <div className="flex justify-between text-xs text-zinc-500">
                  <span>4 weeks (1 month)</span>
                  <span>12 weeks (1 semester)</span>
                  <span>52 weeks (1 year)</span>
                </div>
              </div>

              <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-4 text-sm text-indigo-950">
                <strong>Ready to start:</strong> You&apos;ll join as{" "}
                <span className="font-semibold">{name || "an Intern"}</span> with{" "}
                <span className="font-semibold">{hoursPerWeek * targetWeeks} total hours</span>{" "}
                planned across {targetWeeks} weekly sprints.
              </div>
            </div>
          )}

          {/* Footer Controls */}
          <div className="flex items-center justify-between border-t border-zinc-200 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={handleBack}
              disabled={step === 0}
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back
            </Button>

            <Button type="button" onClick={handleNext}>
              {step === 3 ? (
                <>
                  Enter DayOne Labs
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </>
              ) : (
                <>
                  Next
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

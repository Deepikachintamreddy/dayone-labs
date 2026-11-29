"use client";

export function downloadSprintRetroPng(params: {
  studentName: string;
  title: string;
  roleTitle: string;
  itemsShipped: number;
  hoursLogged: number;
  readiness: number;
  xp: number;
  streakDays: number;
}): void {
  if (typeof document === "undefined") return;
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Warm off-white background
  ctx.fillStyle = "#fafaf9";
  ctx.fillRect(0, 0, 1080, 1350);

  // Top indigo banner
  ctx.fillStyle = "#4338ca";
  ctx.fillRect(0, 0, 1080, 300);

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 46px system-ui, sans-serif";
  ctx.fillText("DayOne Labs • Weekly Sprint Retro", 72, 110);

  ctx.font = "600 32px system-ui, sans-serif";
  ctx.fillStyle = "#e0e7ff";
  ctx.fillText(`${params.studentName} • ${params.title}`, 72, 175);

  ctx.font = "500 26px system-ui, sans-serif";
  ctx.fillText(`Target Role: ${params.roleTitle}`, 72, 230);

  // 4 Stat cards
  const cards = [
    { label: "Items Shipped", val: `${params.itemsShipped}`, color: "#4338ca" },
    { label: "Verified Hours", val: `${params.hoursLogged}h`, color: "#059669" },
    { label: "Hire Readiness", val: `${params.readiness}%`, color: "#d97706" },
    { label: "XP / Streak", val: `${params.xp} XP • ${params.streakDays}d`, color: "#18181b" },
  ];

  cards.forEach((c, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = 72 + col * 484;
    const y = 370 + row * 280;

    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#e4e4e7";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(x, y, 452, 240, 28);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#71717a";
    ctx.font = "600 24px system-ui, sans-serif";
    ctx.fillText(c.label.toUpperCase(), x + 36, y + 68);

    ctx.fillStyle = c.color;
    ctx.font = "bold 60px system-ui, sans-serif";
    ctx.fillText(c.val, x + 36, y + 162);
  });

  // Meera quote footer card
  ctx.fillStyle = "#eef2ff";
  ctx.beginPath();
  ctx.roundRect(72, 960, 936, 250, 28);
  ctx.fill();

  ctx.fillStyle = "#312e81";
  ctx.font = "bold 28px system-ui, sans-serif";
  ctx.fillText("Meera • Engineering Manager", 112, 1025);

  ctx.font = "500 28px system-ui, sans-serif";
  ctx.fillText(
    `"Steady weekly sprints build real proof. Keep shipping one`,
    112,
    1090
  );
  ctx.fillText(`ticket at a time—you're building real momentum."`, 112, 1135);

  ctx.fillStyle = "#71717a";
  ctx.font = "500 22px system-ui, sans-serif";
  ctx.fillText(
    "Practice record from DayOne Labs (simulated tech company)",
    72,
    1290
  );

  const url = canvas.toDataURL("image/png");
  const a = document.createElement("a");
  a.href = url;
  a.download = "dayone-sprint-retro-1080x1350.png";
  a.click();
}

export interface GithubRepoSummary {
  fetched: boolean;
  repoSlug?: string;
  readmeExcerpt?: string;
  topFiles?: string[];
  note?: string;
}

/**
 * Fetches README and top-level file tree from a public GitHub repo via REST API.
 * Gracefully handles invalid URLs, private repos, and rate limits without throwing.
 */
export async function fetchPublicGithubRepo(
  repoUrl: string
): Promise<GithubRepoSummary> {
  try {
    const match = repoUrl
      .trim()
      .match(/^https?:\/\/github\.com\/([^/\s]+)\/([^/\s#?]+)/i);
    if (!match || !match[1] || !match[2]) {
      return { fetched: false, note: "Not a standard github.com/owner/repo URL" };
    }
    const owner = match[1];
    const repo = match[2].replace(/\.git$/i, "");
    const slug = `${owner}/${repo}`;

    const headers: Record<string, string> = {
      Accept: "application/vnd.github+json",
      "User-Agent": "DayOne-Labs-Hackathon-App",
    };

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);

    try {
      const [readmeRes, treeRes] = await Promise.all([
        fetch(`https://api.github.com/repos/${slug}/readme`, {
          headers,
          signal: controller.signal,
        }),
        fetch(`https://api.github.com/repos/${slug}/contents`, {
          headers,
          signal: controller.signal,
        }),
      ]);

      let readmeExcerpt: string | undefined;
      if (readmeRes.ok) {
        const rmJson = (await readmeRes.json()) as {
          content?: string;
          encoding?: string;
        };
        if (rmJson.content && rmJson.encoding === "base64") {
          const decoded = Buffer.from(rmJson.content, "base64").toString("utf8");
          readmeExcerpt = decoded.slice(0, 1200);
        }
      }

      let topFiles: string[] | undefined;
      if (treeRes.ok) {
        const treeJson = (await treeRes.json()) as Array<{ name?: string }>;
        if (Array.isArray(treeJson)) {
          topFiles = treeJson
            .map((item) => item.name)
            .filter((n): n is string => Boolean(n))
            .slice(0, 20);
        }
      }

      if (!readmeExcerpt && !topFiles) {
        return {
          fetched: false,
          repoSlug: slug,
          note: `GitHub API returned ${readmeRes.status}/${treeRes.status} (private, missing, or rate-limited).`,
        };
      }

      return {
        fetched: true,
        repoSlug: slug,
        readmeExcerpt,
        topFiles,
      };
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return { fetched: false, note: "GitHub fetch timed out or offline." };
  }
}

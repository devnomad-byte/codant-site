async function showGithubStars(repo, links) {
  try {
    const response = await fetch(`https://api.github.com/repos/devnomad-byte/${repo}`, {
      credentials: 'omit',
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return;

    const { stargazers_count: count } = await response.json();
    if (!Number.isSafeInteger(count) || count < 0) return;

    const stars = new Intl.NumberFormat(document.documentElement.lang).format(count);
    for (const link of links) {
      const label = link.getAttribute('aria-label') ?? link.textContent.trim();
      const counter = link.querySelector('[data-github-star-count]');
      counter.textContent = `★ ${stars}`;
      counter.hidden = false;
      link.setAttribute('aria-label', `${label} (${stars} GitHub Stars)`);
    }
  } catch {
    // Keep the repository link available when the public count cannot be read.
  }
}

for (const repo of ['codant', 'codant-site']) {
  const links = document.querySelectorAll(`[data-github-repo="${repo}"]`);
  if (links.length > 0) void showGithubStars(repo, links);
}

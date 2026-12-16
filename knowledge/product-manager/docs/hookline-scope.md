# Hookline scope facts

Sources (this repo): docs/README.md, docs/01-use-case-and-scoring.md, docs/decisions.md, docs/backlog.md

- Users: songwriters on phones. Screens: Find (rhymes with Fit), Count (syllables), Notebook (offline lyrics), Roulette (random rhyme prompt). Plus a password-gated Agent Console.
- Fit = 100 × (0.35 rhyme + 0.25 syllables + 0.20 familiarity + 0.10 relevance + 0.10 POS). Labels: ≥ 80 Strong, 50-79 Good, < 50 Stretch.
- Decisions: D1 Netlify static site + Functions, no other servers; D4 Approve commits straight to main; D5 Netlify Free plan; D6 fine-grained token for this repo only.
- Datamuse needs an API key from 2027-02-01 (lead-only task).

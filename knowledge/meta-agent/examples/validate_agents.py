#!/usr/bin/env python3
"""Validate Hookline agents and skills. Run from the repo root.
Checks: YAML parses, name/description present, skills exist, only the
orchestrator has the Agent tool, every agent has a knowledge folder and a
'Before you answer' section, skill descriptions are under 1,536 chars."""
import glob, os, re, sys
import yaml

def front(path):
    text = open(path, encoding="utf-8").read()
    m = re.match(r"^---\n(.*?)\n---\n(.*)$", text, re.S)
    if not m:
        raise ValueError("no frontmatter")
    return yaml.safe_load(m.group(1)), m.group(2)

errors = []
skills = {}
for p in sorted(glob.glob(".claude/skills/*/SKILL.md")):
    try:
        fm, _ = front(p)
    except Exception as e:
        errors.append(f"{p}: {e}"); continue
    d = os.path.basename(os.path.dirname(p))
    if fm.get("name") != d: errors.append(f"{p}: name != folder")
    desc = (fm.get("description") or "") + (fm.get("when_to_use") or "")
    if not desc or len(desc) > 1536: errors.append(f"{p}: description missing or > 1536 chars")
    if fm.get("disable-model-invocation"): errors.append(f"{p}: can't be preloaded into subagents")
    skills[d] = fm

agents = sorted(glob.glob(".claude/agents/*.md"))
for p in agents:
    try:
        fm, body = front(p)
    except Exception as e:
        errors.append(f"{p}: {e}"); continue
    name = fm.get("name")
    if not name or not fm.get("description"): errors.append(f"{p}: name/description missing")
    tools = [t.strip() for t in str(fm.get("tools", "")).split(",")]
    if any(t.startswith("Agent") for t in tools) and name != "orchestrator":
        errors.append(f"{p}: only the orchestrator may have Agent")
    for s in fm.get("skills") or []:
        if s not in skills: errors.append(f"{p}: unknown skill {s}")
    if not os.path.isdir(f"knowledge/{name}/docs") or not os.path.isdir(f"knowledge/{name}/examples"):
        errors.append(f"{p}: knowledge/{name}/docs or examples missing")
    if "## Before you answer" not in body:
        errors.append(f"{p}: missing 'Before you answer' section")

print(f"{len(agents)} agents, {len(skills)} skills checked")
if errors:
    print("\n".join(errors)); sys.exit(1)
print("OK")

# dsh-boss-intern-mcp

DeepSeek Harness (`dsh`) plugin bundle for [`boss-intern-mcp`](https://pypi.org/project/boss-intern-mcp/) — a **zero-dependency, 100% local-first China job-search MCP server + Agent Skill**.

![BossIntern MCP Demo](https://raw.githubusercontent.com/onelastxuan/boss-intern-assistant/main/mcp-plugin/demo.gif)

## Install in DeepSeek Harness

```bash
dsh plugin add https://github.com/onelastxuan/boss-intern-assistant/tree/main/dsh-plugin
```

> Requires `uv` (`uvx`) on your `PATH` so `dsh-boss-intern-bridge` can launch `uvx boss-intern-mcp` automatically from PyPI (no repo clone or extra LLM API key needed).

## Included Components

1. **`dsh-boss-intern-skill`**: Registers the `boss-intern` workflow skill (`skills/boss-intern/SKILL.md`).
2. **`dsh-boss-intern-bridge`**: Connects `@deepseek-ai/dsh-mcp-client` to `boss-intern-mcp` over `stdio`, exposing 7 tools under `mcp__boss_intern__*`:
   - `fetch_foreign_china_jobs` — concurrent mainland-China live fetcher across Greenhouse (14 defaults), Lever, and SmartRecruiters (~2.8s, no login).
   - `score_and_filter_company` — batch S/A/B/C/D filter (up to 50 items) flagging outsourcing, agencies, real-estate brokers, training scams, unfunded firms, and excluded tech stacks.
   - `extract_recruit_email_lead` — de-obfuscates `[at]/[dot]` emails from public recruiting posts with freshness and intent checks.
   - `route_resume_direction` — routes titles/JDs to the right resume track.
   - `check_and_record_application` — local `~/.boss-intern/tracker.json` normalized cross-channel dedup tracker.
   - `prepare_mail_draft` — local `.eml` draft generator (HITL, never auto-sends).
   - `generate_interview_context` — anti-hallucination 5-round mock interview brief.

## Privacy & Safety
- 100% local-first; zero browser automation, zero cookie/credential hosting, MIT licensed.

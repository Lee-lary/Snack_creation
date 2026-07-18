# File Organization

Use one canonical output folder per research/crawl project:

```text
crawler_outputs/<project_slug>_<yyyymmdd>/
  raw/                 # Raw platform CSVs and adjacent metadata JSON
  processed/           # Final analysis-ready databases
  summary/             # Manifests, crawl status, backlog, run logs, summaries
  reports/             # Research strategy and narrative reports
  supporting_scripts/  # Scripts used for this run, copied for reproducibility
  legacy_root_runs/    # Historical root-level or scattered outputs
  knowledge_snapshot/  # Skill snapshots and reusable learnings
```

## Naming Rules

- Raw files: `<platform>_<item_or_sku>_<short_label>_<filter_or_all>_<yyyymmdd>.csv`.
- Metadata: same basename plus `_metadata.json`.
- Final database: `ecommerce_comments_final_database_<yyyymmdd>.csv`.
- Status/backlog files: `ecommerce_comment_crawl_status_<yyyymmdd>.csv` and `ecommerce_comment_retry_backlog_<yyyymmdd>.csv`.
- Run log: `ecommerce_comment_crawl_run_log_<yyyymmdd>.md`.

## Cleanup Rules

- Move scattered historical crawler outputs into `legacy_root_runs` instead of deleting them.
- Keep every non-empty raw CSV and metadata JSON, even when the run was incomplete.
- Keep failed-run diagnostics when they explain platform states such as RGV, slider verification, JD maintenance, or JD frequency control.
- It is safe to delete only files that are both empty and not referenced by a run log, or exact duplicates after confirming byte-identical content and a canonical copy exists.
- Do not archive browser profiles as knowledge snapshots. Profiles can contain account/session state.

## Knowledge Snapshot

For a finished project, copy:

- The orchestration skill `playwrightcli-ecommerce-crawler`.
- Platform skills used for collection.
- The exact helper scripts used in `supporting_scripts`.
- A `00_INDEX.md` explaining canonical files, legacy files, and known limitations.

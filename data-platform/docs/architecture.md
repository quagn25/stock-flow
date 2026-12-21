# Architecture

The pipeline follows a medallion model. Bronze is an immutable, timestamped copy of source extracts. Silver is typed and normalized Parquet. Gold is a set of purpose-built DuckDB marts for analytics.

The pipeline is batch-oriented today because it is easy to run and review in a public repository. The boundaries are intentionally compatible with production replacements: MySQL CDC or REST APIs for extraction, S3 for bronze/silver, and a managed warehouse for gold.

## Reliability choices

- Every extraction receives a UTC `run_id`.
- Raw files are never transformed in place.
- A pipeline run ends with data quality checks.
- Marts are rebuilt idempotently from silver.
- The source contract and operational runbook are versioned with the code.

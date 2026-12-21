# Runbook

## Run locally

`python -m stockflow_data.cli run --seed`

## Failure handling

1. Inspect the error and the latest folder under `data/bronze/`.
2. Fix or quarantine the bad source record; never edit a prior raw run.
3. Rerun the pipeline and confirm `quality_check` passes.
4. For a production deployment, alert on non-zero exit code and retain the failed run id.

## Recovery

Because silver and gold are deterministic outputs, delete only the generated silver/warehouse artifacts and rerun from the desired bronze run. The raw layer is the recovery boundary.

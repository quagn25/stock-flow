from stockflow_data import pipeline, quality, seed


def test_pipeline_builds_marts(tmp_path, monkeypatch):
    monkeypatch.setattr(seed, "SOURCE_DIR", tmp_path / "source")
    monkeypatch.setattr(pipeline, "SOURCE_DIR", seed.SOURCE_DIR)
    monkeypatch.setattr(pipeline, "BRONZE_DIR", tmp_path / "bronze")
    monkeypatch.setattr(pipeline, "SILVER_DIR", tmp_path / "silver")
    monkeypatch.setattr(pipeline, "WAREHOUSE_PATH", tmp_path / "warehouse" / "stockflow.duckdb")
    monkeypatch.setattr(quality, "WAREHOUSE_PATH", pipeline.WAREHOUSE_PATH)
    seed.create_seed_data()
    pipeline.run()
    assert len(quality.check()) == 4

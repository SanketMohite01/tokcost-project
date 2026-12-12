"""Tests for /estimate output_tokens handling."""
from unittest.mock import patch

from fastapi.testclient import TestClient

import cost_engine
import main


@patch.object(main.database, "save_session")
@patch.object(main, "compress_prompt")
@patch.object(main.estimator, "add_totals")
@patch.object(main.estimator, "count_text")
@patch.object(main.auth, "get_optional_user", return_value=None)
def test_estimate_output_tokens(mock_user, mock_count, mock_add, mock_compress, _save):
    mock_count.return_value = {"chatgpt": 100, "claude": 100, "gemini": 100}
    mock_add.return_value = {"chatgpt": 100, "claude": 100, "gemini": 100}
    mock_compress.return_value = {"compressed": "hi", "saved_tokens": 0, "percent": 0}

    client = TestClient(main.app)

    r = client.post("/estimate", data={"prompt": "hello"})
    assert r.status_code == 200
    body = r.json()
    assert body["output_tokens_requested"] is None
    for p in body["platforms"]:
        if p["available"]:
            assert p["est_output_tokens"] > 0

    r2 = client.post("/estimate", data={"prompt": "hello", "output_tokens": "300"})
    assert r2.status_code == 200
    body2 = r2.json()
    assert body2["output_tokens_requested"] == 300
    for p in body2["platforms"]:
        if p["available"]:
            assert p["est_output_tokens"] == 300
            assert p["input_tokens"] == 100

    costs_short = [p["est_cost_usd"] for p in body2["platforms"] if p["available"]]
    r3 = client.post("/estimate", data={"prompt": "hello", "output_tokens": "800"})
    costs_med = [p["est_cost_usd"] for p in r3.json()["platforms"] if p["available"]]
    r4 = client.post("/estimate", data={"prompt": "hello", "output_tokens": "1500"})
    costs_long = [p["est_cost_usd"] for p in r4.json()["platforms"] if p["available"]]
    assert costs_med[0] > costs_short[0]
    assert costs_long[0] > costs_med[0]

    assert client.post(
        "/estimate", data={"prompt": "hello", "output_tokens": "1"}
    ).json()["output_tokens_requested"] == 50
    assert client.post(
        "/estimate", data={"prompt": "hello", "output_tokens": "-5"}
    ).json()["output_tokens_requested"] == 50
    assert client.post(
        "/estimate", data={"prompt": "hello", "output_tokens": "999999"}
    ).json()["output_tokens_requested"] == 8000

    assert client.post("/estimate", data={"prompt": "hello", "output_tokens": "abc"}).status_code == 422
    assert client.post("/estimate", data={}).status_code == 400

    r10 = client.post(
        "/estimate",
        data={"prompt": "follow up", "context_json": '[{"role":"user","content":"hi"}]'},
    )
    assert r10.status_code == 200

    with patch.object(main, "process_files") as pf:
        pf.return_value = [
            {
                "filename": "note.txt",
                "file_type": "txt",
                "size_bytes": 11,
                "tokens": {"chatgpt": 10, "claude": 10, "gemini": 10},
                "warning": None,
            }
        ]
        mock_add.return_value = {"chatgpt": 110, "claude": 110, "gemini": 110}
        r11 = client.post(
            "/estimate",
            data={"prompt": "x", "output_tokens": "1500"},
            files=[("files", ("note.txt", b"sample text", "text/plain"))],
        )
    assert r11.status_code == 200
    assert r11.json()["output_tokens_requested"] == 1500


def test_cost_formula_matches_config():
    totals = {"chatgpt": 1000, "claude": 1000, "gemini": 1000}
    a = cost_engine.analyze(totals, "test", [], output_tokens=300)
    for row in a["platforms"]:
        if row["platform"] == "chatgpt" and row["available"]:
            in_p = cost_engine.CONFIG["platforms"]["chatgpt"]["input_per_million"]
            out_p = cost_engine.CONFIG["platforms"]["chatgpt"]["output_per_million"]
            expected = round((1000 / 1e6) * in_p + (300 / 1e6) * out_p, 6)
            assert row["est_cost_usd"] == expected
            assert row["input_tokens"] == 1000
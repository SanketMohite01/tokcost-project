"""Run Stage 2 estimate tests without pytest."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

from tests.test_estimate_output import test_cost_formula_matches_config, test_estimate_output_tokens

if __name__ == "__main__":
    test_cost_formula_matches_config()
    test_estimate_output_tokens()
    print("All Stage 2 backend tests passed.")
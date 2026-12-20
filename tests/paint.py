# /// script
# requires-python = ">=3.11"
# dependencies = ["pydantic==2.14.3"]
# ///
"""Compose the sample plan with the upstream helper and check its real schema."""
import copy
import json
from pathlib import Path
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
TOOLS = ROOT / 'companions/anypainter-texturing'
sys.path.insert(0, str(TOOLS))
from schemas.weathering_schema import LayerStackV2
from scripts.compose_stack import compose
from pydantic import ValidationError


class Paint(unittest.TestCase):
    def test_stack(self):
        source = json.loads((ROOT / 'examples/armor-plan.json').read_text(encoding='utf-8'))
        warnings = []
        stack = compose(copy.deepcopy(source), warnings=warnings)
        LayerStackV2.model_validate(stack)
        self.assertEqual(len(stack['layers']), 7)
        self.assertEqual(stack, compose(copy.deepcopy(source), warnings=[]))
        # Prove that we actually reject a broken layer even on a clean checkout.
        invalid = copy.deepcopy(stack)
        invalid['layers'][0]['no_such_input'] = True
        with self.assertRaises(ValidationError):
            LayerStackV2.model_validate(invalid)
        out = ROOT / 'results/paint/stack_v01.json'
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(json.dumps(stack, indent=2) + '\n', encoding='utf-8')
        print('Validated seven layers in', out)
        for warning in warnings:
            print('Composer:', warning)


if __name__ == '__main__':
    unittest.main()

"""Dependency-free regression tests for the trained torchvision detector adapters."""
import importlib.util
import json
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]
ADAPTERS = {}
for name in ('dino', 'resnet'):
    path = ROOT / 'backend FruitCount' / name / 'adapter.py'
    spec = importlib.util.spec_from_file_location(f'{name}_detector_test', path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    ADAPTERS[name] = module


class DetectorAdapterTests(unittest.TestCase):
    def test_display_threshold_never_discards_returned_boxes_or_changes_count(self):
        boxes = [[10, 20, 30, 40]] * 7
        scores = [.049, .05, .2, .4, .6, .9, .99]
        labels = [1, 1, 1, 1, 1, 1, 2]
        for name, adapter in ADAPTERS.items():
            with self.subTest(adapter=name):
                results = []
                for display in (.05, .8):
                    c = adapter.settings({'count_conf': .4}, {'conf': display})
                    results.append(adapter.format_result(boxes, scores, labels, 100, 200, c))
                low, high = results
                self.assertEqual(low['detections'], high['detections'])
                self.assertEqual([d['confidence'] for d in high['detections']], [.05, .2, .4, .6, .9])
                self.assertEqual(low['predicted_count'], 3)
                self.assertEqual(high['predicted_count'], 3)
                self.assertEqual(high['countThreshold'], .4)
                self.assertEqual(high['detectionThreshold'], .8)
                visible = lambda result: sum(d['confidence'] >= result['detectionThreshold'] for d in result['detections'])
                self.assertEqual(visible(low), 5)
                self.assertEqual(visible(high), 1)

    def test_count_threshold_changes_count_only_and_includes_boundary(self):
        for name, adapter in ADAPTERS.items():
            with self.subTest(adapter=name):
                results = [adapter.format_result([[0, 0, 10, 20]] * 3, [.05, .4, 1], [1] * 3,
                           10, 20, adapter.settings({'count_conf': count}, {'conf': .8}))
                           for count in (.05, .4, 1)]
                self.assertEqual([r['predicted_count'] for r in results], [3, 2, 1])
                self.assertTrue(all(r['detections'] == results[0]['detections'] for r in results))

    def test_invalid_thresholds_fail_before_model_loading(self):
        invalid = [None, True, False, 'bad', '.4', [], float('nan'), float('inf'), -float('inf'), -.1, 0, .049, 1.01]
        for name, adapter in ADAPTERS.items():
            for value in invalid:
                for key in ('count_conf', 'det_conf', 'conf'):
                    with self.subTest(adapter=name, key=key, value=value):
                        config, options = {'count_conf': .4}, {'inspect': True}
                        (options if key == 'conf' else config)[key] = value
                        with self.assertRaises(ValueError):
                            adapter.predict(None, None, config, options)

    def test_config_display_default_override_and_threshold_endpoints(self):
        for name, adapter in ADAPTERS.items():
            with self.subTest(adapter=name):
                config = {'det_conf': .6, 'count_conf': .4}
                self.assertEqual(adapter.settings(config, {})['det_conf'], .6)
                self.assertEqual(adapter.settings(config, {'conf': .8})['det_conf'], .8)
                self.assertEqual(config, {'det_conf': .6, 'count_conf': .4})
                for boundary in (.05, 1):
                    c = adapter.settings({'det_conf': boundary, 'count_conf': boundary}, {'conf': boundary})
                    self.assertEqual(c['det_conf'], boundary)
                    self.assertEqual(c['count_conf'], boundary)
                with self.assertRaises(ValueError):
                    adapter.settings({}, {})

    def test_empty_and_normalized_clipped_geometry(self):
        for name, adapter in ADAPTERS.items():
            with self.subTest(adapter=name):
                c = adapter.settings({'count_conf': .4}, {})
                self.assertEqual(c['det_conf'], .35)
                self.assertEqual(adapter.format_result([], [], [], 100, 200, c)['predicted_count'], 0)
                result = adapter.format_result([[-10, 20, 110, 220]], [.5], [1], 100, 200, c)
                box = result['detections'][0]
                self.assertEqual((box['x'], box['y'], box['width'], box['height']), (0, .1, 1, .9))

    def test_inspection_reports_fixed_native_nms_without_ml_imports(self):
        for name, adapter in ADAPTERS.items():
            with self.subTest(adapter=name):
                directory = ROOT / 'backend FruitCount' / name
                config = json.loads((directory / 'deploy_config.json').read_text(encoding='utf-8'))
                result = adapter.predict(None, None, config, {'inspect': True, 'conf': .8, 'iou': .1})
                notes = ' '.join(result['notes'])
                self.assertIn('NMS', notes)
                self.assertIn('0.6' if name == 'dino' else '0.5', notes)
                self.assertIn('GUI IoU', notes)
                self.assertIn('ignored', notes)
                self.assertEqual(result['detectionThreshold'], .8)
                self.assertEqual(result['countThreshold'], config['count_conf'])
                manifest = json.loads((directory / 'model.json').read_text(encoding='utf-8'))
                self.assertIn('deploy_config.json', manifest['requiredFiles'])
                if name == 'dino':
                    self.assertIn('trained_model.py', manifest['requiredFiles'])


if __name__ == '__main__':
    unittest.main()

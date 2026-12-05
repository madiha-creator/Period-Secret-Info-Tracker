import unittest

from app import summarize_cycles


class BenchmarkTests(unittest.TestCase):
    def test_summarize_cycles_returns_only_aggregate_metrics(self):
        result = summarize_cycles([("one", 28), ("one", 34), ("two", 40)])

        self.assertEqual(result["source"], "SIMULATED data (not real people)")
        self.assertFalse(result["personal_data_used"])
        self.assertEqual(result["users"], 2)
        self.assertEqual(result["cycles"], 3)
        self.assertEqual(result["mean_cycle_length_days"], 34)
        self.assertEqual(result["median_cycle_length_days"], 34)
        self.assertEqual(result["cycles_21_to_35_days_percent"], 66.7)

    def test_empty_dataset_fails_explicitly(self):
        with self.assertRaisesRegex(ValueError, "dataset is empty"):
            summarize_cycles([])


if __name__ == "__main__":
    unittest.main()

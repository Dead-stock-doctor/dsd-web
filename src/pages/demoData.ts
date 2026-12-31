/** Shown wherever a live view has nothing to show. Nothing on this page is made up to fill the gap. */
export const EMPTY_NOTE = 'No live data yet. Load the demo snapshot: make load-demo'

/** The checkpoint batch from our end-to-end verification. */
export const CHECKPOINT_BATCH = 'B-MILK-001'

/** Recorded numbers. Each is shown with where it came from. */
export const RECORDED = {
  checkpoint: { batch: CHECKPOINT_BATCH, from: 60, to: 42 },
  curve: { seed: 42, days: '6–10', off: 465.0, on: 246.8 },
}

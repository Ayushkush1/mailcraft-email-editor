/** Names and one-line descriptions of the four steps. */
import type { Step } from '../../store/editorStore'

export const STEP_INFO: Record<Step, { title: string; blurb: string }> = {
  design: { title: 'Design', blurb: 'Write the content and set the look' },
  review: { title: 'Review', blurb: 'See it as readers will' },
  export: { title: 'Export', blurb: 'Save a version and download' },
}

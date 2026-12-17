/** Names and one-line descriptions of the four steps. */
import type { Step } from '../../store/editorStore'

export const STEP_INFO: Record<Step, { title: string; blurb: string }> = {
  write: { title: 'Write', blurb: 'Build your email from blocks' },
  style: { title: 'Style', blurb: 'Fine-tune the HTML and CSS' },
  review: { title: 'Review', blurb: 'See it as readers will' },
  export: { title: 'Export', blurb: 'Save a version and download' },
}

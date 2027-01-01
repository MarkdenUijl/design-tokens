import { buildAll } from '../build/run.ts';

// Builds dist/ once before all test files run. Test files run in parallel; if
// each built on its own, one build could empty dist/fonts while another test
// is reading it.
export async function setup(): Promise<void> {
  await buildAll();
}

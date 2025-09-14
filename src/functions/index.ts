import { serve } from 'inngest/next';
import { inngest } from '../lib/inngest';
import { findNewJobs } from './find-new-jobs';
import { tailorApplicationContent } from './tailor-application-content';
import { submitApplication } from './submit-application';

// Create the Inngest server with all functions
export default serve({
  client: inngest,
  functions: [
    findNewJobs,
    tailorApplicationContent,
    submitApplication,
  ],
});

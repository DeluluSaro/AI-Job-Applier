import { serve } from 'inngest/next';
import { inngest } from '../../src/lib/inngest';
import { findNewJobs } from '../../src/functions/find-new-jobs';
import { tailorApplicationContent } from '../../src/functions/tailor-application-content';
import { submitApplication } from '../../src/functions/submit-application';

// Create the Inngest server with all functions
export default serve({
  client: inngest,
  functions: [
    findNewJobs,
    tailorApplicationContent,
    submitApplication,
  ],
});

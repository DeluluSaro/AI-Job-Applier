import { Inngest } from 'inngest';

export const inngest = new Inngest({
  id: 'ai-job-applier',
  name: 'AI Job Application System',
});

// Event definitions
export const events = {
  'job/found': {
    data: {
      application_id: 'string',
    },
  },
  'job/ready-to-apply': {
    data: {
      application_id: 'string',
    },
  },
  'job/apply': {
    data: {
      application_id: 'string',
    },
  },
} as const;

// Helper function to send events
export const sendEvent = async (eventName: keyof typeof events, data: any) => {
  try {
    await inngest.send({
      name: eventName,
      data,
    });
  } catch (error) {
    console.error(`Failed to send event ${eventName}:`, error);
    throw error;
  }
};

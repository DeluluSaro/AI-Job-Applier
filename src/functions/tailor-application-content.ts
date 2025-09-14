import { inngest } from '../lib/inngest';
import { db } from '../lib/supabase';
import { generateTailoredContent } from '../lib/groq';

// Function B: Tailor Application Content
export const tailorApplicationContent = inngest.createFunction(
  { id: 'tailor-application-content' },
  { event: 'job/found' },
  async ({ event, step }) => {
    const { application_id } = event.data;
    console.log(`Tailoring content for application ${application_id}`);

    await step.run('update-status-tailoring', async () => {
      // Update status to tailoring
      await db.updateApplication(application_id, { 
        status: 'tailoring',
        updated_at: new Date().toISOString()
      });
    });

    await step.run('get-application-data', async () => {
      // Get application and profile data
      const application = await db.getApplicationById(application_id);
      const profile = await db.getProfile(application.user_id);

      if (!application || !profile) {
        throw new Error('Application or profile not found');
      }

      return { application, profile };
    });

    await step.run('generate-tailored-content', async ({ data }) => {
      const { application, profile } = data;

      try {
        // Extract match information for better tailoring
        const matchInfo = application.tailored_content || {};
        const workType = matchInfo.work_type || 'unknown';
        const location = matchInfo.location || 'unknown';
        const isIndianCompany = matchInfo.is_indian_company || false;
        const matchScore = matchInfo.match_score || 0;

        // Create enhanced job description with context
        const enhancedJobDescription = `
JOB POSTING:
${application.job_description}

CONTEXT FOR TAILORING:
- Work Type: ${workType}
- Location: ${location}
- Company: ${application.company}
- Indian Company: ${isIndianCompany ? 'Yes' : 'No'}
- Match Score: ${matchScore.toFixed(1)}%

USER PREFERENCES:
- Preferred Work Type: ${profile.job_preferences?.work_type || 'Any'}
- Preferred Indian Cities: ${profile.job_preferences?.indian_cities?.join(', ') || 'None specified'}
- Preferred Industries: ${profile.job_preferences?.industry_preferences?.join(', ') || 'None specified'}
- Experience Level: ${profile.job_preferences?.experience_level || 'Mid'}

Please tailor the application content to:
1. Emphasize the specific work type (${workType}) and how it aligns with the user's preferences
2. Highlight relevant experience for ${location} location
3. ${isIndianCompany ? 'Emphasize understanding of Indian market and culture' : 'Focus on international experience and adaptability'}
4. Match the company's industry and size preferences
5. Use keywords from the job description that align with user's skill set
        `;

        // Generate tailored content using Groq with enhanced context
        const tailoredContent = await generateTailoredContent(
          enhancedJobDescription,
          profile.base_resume
        );

        // Update application with tailored content and match info
        await db.updateApplication(application_id, {
          tailored_content: {
            ...tailoredContent,
            match_info: {
              work_type: workType,
              location: location,
              is_indian_company: isIndianCompany,
              match_score: matchScore,
              tailoring_context: `Tailored for ${workType} position at ${application.company} in ${location}`
            }
          },
          status: 'ready_to_apply',
          updated_at: new Date().toISOString()
        });

        console.log(`✅ Generated tailored content for application ${application_id} (${workType} position at ${application.company})`);

        // Send event to trigger application submission
        await inngest.send({
          name: 'job/ready-to-apply',
          data: { 
            application_id,
            work_type: workType,
            location: location,
            match_score: matchScore
          }
        });

        return tailoredContent;
      } catch (error) {
        console.error(`Error generating tailored content for application ${application_id}:`, error);
        
        // Update status to failed
        await db.updateApplication(application_id, {
          status: 'application_failed',
          updated_at: new Date().toISOString()
        });

        throw error;
      }
    });
  }
);

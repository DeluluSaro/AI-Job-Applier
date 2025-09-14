import { inngest } from '../lib/inngest';
import { db } from '../lib/supabase';
import { chromium } from 'playwright';

// Function C: Submit Application
export const submitApplication = inngest.createFunction(
  { id: 'submit-application' },
  { event: 'job/ready-to-apply' },
  async ({ event, step }) => {
    const { application_id } = event.data;
    console.log(`Submitting application ${application_id}`);

    await step.run('get-application-data', async () => {
      // Get application and profile data
      const application = await db.getApplicationById(application_id);
      const profile = await db.getProfile(application.user_id);

      if (!application || !profile) {
        throw new Error('Application or profile not found');
      }

      if (!application.tailored_content) {
        throw new Error('No tailored content available');
      }

      return { application, profile };
    });

    await step.run('submit-application', async ({ data }) => {
      const { application, profile } = data;
      const browser = await chromium.launch({ headless: true });
      const page = await browser.newPage();

      try {
        // Navigate to the job application page
        await page.goto(application.job_url, { 
          waitUntil: 'networkidle',
          timeout: 30000 
        });

        // Look for Easy Apply button
        const easyApplyButton = await page.locator('button:has-text("Easy Apply")').first();
        
        if (await easyApplyButton.isVisible()) {
          await easyApplyButton.click();
          await page.waitForLoadState('networkidle');

          // Fill out the application form
          await fillApplicationForm(page, profile, application);

          // Submit the application
          const submitButton = await page.locator('button:has-text("Submit")').first();
          if (await submitButton.isVisible()) {
            await submitButton.click();
            await page.waitForLoadState('networkidle');

            // Check for success message
            const successMessage = await page.locator('text=Application submitted').first();
            if (await successMessage.isVisible()) {
              // Update application status to applied
              await db.updateApplication(application_id, {
                status: 'applied',
                applied_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
              });

              console.log(`Successfully applied to ${application.job_title} at ${application.company}`);
            } else {
              throw new Error('Application submission may have failed - no success message found');
            }
          } else {
            throw new Error('Submit button not found');
          }
        } else {
          // Try alternative application methods
          await tryAlternativeApplication(page, profile, application);
          
          // Update status to applied (assuming success)
          await db.updateApplication(application_id, {
            status: 'applied',
            applied_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          });
        }
      } catch (error) {
        console.error(`Error submitting application ${application_id}:`, error);
        
        // Update status to failed
        await db.updateApplication(application_id, {
          status: 'application_failed',
          updated_at: new Date().toISOString()
        });

        throw error;
      } finally {
        await browser.close();
      }
    });
  }
);

async function fillApplicationForm(page: any, profile: any, application: any) {
  try {
    // Fill personal information
    await fillFieldIfExists(page, 'input[name*="firstName"], input[placeholder*="First name"]', profile.name.split(' ')[0]);
    await fillFieldIfExists(page, 'input[name*="lastName"], input[placeholder*="Last name"]', profile.name.split(' ').slice(1).join(' '));
    await fillFieldIfExists(page, 'input[name*="email"], input[type="email"]', profile.email);
    await fillFieldIfExists(page, 'input[name*="phone"], input[type="tel"]', profile.phone);

    // Fill LinkedIn URL if field exists
    if (profile.linkedin_url) {
      await fillFieldIfExists(page, 'input[name*="linkedin"], input[placeholder*="LinkedIn"]', profile.linkedin_url);
    }

    // Fill cover letter if field exists
    if (application.tailored_content?.coverLetterBody) {
      await fillFieldIfExists(page, 'textarea[name*="cover"], textarea[placeholder*="cover letter"]', application.tailored_content.coverLetterBody);
    }

    // Handle file uploads (resume)
    const fileInput = await page.locator('input[type="file"]').first();
    if (await fileInput.isVisible()) {
      // Note: In a real implementation, you would need to have the resume file available
      // For now, we'll skip file uploads
      console.log('File upload detected but skipped (resume file not available)');
    }

    // Handle any additional questions
    await handleAdditionalQuestions(page, application);

  } catch (error) {
    console.error('Error filling application form:', error);
    throw error;
  }
}

async function fillFieldIfExists(page: any, selector: string, value: string) {
  try {
    const field = await page.locator(selector).first();
    if (await field.isVisible()) {
      await field.fill(value);
      console.log(`Filled field ${selector} with value: ${value.substring(0, 50)}...`);
    }
  } catch (error) {
    console.log(`Field ${selector} not found or not fillable`);
  }
}

async function handleAdditionalQuestions(page: any, application: any) {
  try {
    // Look for common question patterns
    const questions = await page.locator('div:has-text("?")').all();
    
    for (const question of questions) {
      const questionText = await question.textContent();
      
      // Handle salary expectations
      if (questionText?.toLowerCase().includes('salary') || questionText?.toLowerCase().includes('compensation')) {
        const salaryField = await page.locator('input[type="number"], input[placeholder*="salary"]').first();
        if (await salaryField.isVisible()) {
          await salaryField.fill('80000'); // Default salary expectation
        }
      }

      // Handle availability questions
      if (questionText?.toLowerCase().includes('available') || questionText?.toLowerCase().includes('start date')) {
        const dateField = await page.locator('input[type="date"]').first();
        if (await dateField.isVisible()) {
          const nextMonth = new Date();
          nextMonth.setMonth(nextMonth.getMonth() + 1);
          await dateField.fill(nextMonth.toISOString().split('T')[0]);
        }
      }

      // Handle work authorization
      if (questionText?.toLowerCase().includes('authorized') || questionText?.toLowerCase().includes('work permit')) {
        const yesButton = await page.locator('button:has-text("Yes"), input[value="Yes"]').first();
        if (await yesButton.isVisible()) {
          await yesButton.click();
        }
      }
    }
  } catch (error) {
    console.log('Error handling additional questions:', error);
  }
}

async function tryAlternativeApplication(page: any, profile: any, application: any) {
  try {
    // Look for other application buttons
    const applyButtons = await page.locator('button:has-text("Apply"), a:has-text("Apply")').all();
    
    for (const button of applyButtons) {
      if (await button.isVisible()) {
        await button.click();
        await page.waitForLoadState('networkidle');
        
        // Try to fill out any form that appears
        await fillApplicationForm(page, profile, application);
        break;
      }
    }
  } catch (error) {
    console.error('Error with alternative application method:', error);
    throw error;
  }
}

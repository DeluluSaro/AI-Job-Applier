import { inngest } from '../lib/inngest';
import { db } from '../lib/supabase';
import { chromium } from 'playwright';
import type { JobSearchResult } from '../types';

// Function A: Find New Jobs
export const findNewJobs = inngest.createFunction(
  { id: 'find-new-jobs' },
  { cron: '0 */2 * * *' }, // Run every 2 hours
  async ({ event, step }) => {
    console.log('Starting job search...');

    // Get all active profiles
    const { data: profiles, error: profilesError } = await supabase
      .from('profiles')
      .select('*');

    if (profilesError) {
      console.error('Error fetching profiles:', profilesError);
      return;
    }

    if (!profiles || profiles.length === 0) {
      console.log('No profiles found');
      return;
    }

    for (const profile of profiles) {
      await step.run(`search-jobs-for-${profile.user_id}`, async () => {
        try {
          const jobs = await searchLinkedInJobs(profile);
          console.log(`Found ${jobs.length} jobs for user ${profile.user_id}`);

          // Filter and save new jobs to database with intelligent matching
          const jobMatches = jobs.map(job => ({
            job,
            match: matchesJobPreferences(job, profile.job_preferences)
          }));

          // Sort by match score (highest first)
          jobMatches.sort((a, b) => b.match.score - a.match.score);

          console.log(`Found ${jobs.length} jobs, ${jobMatches.filter(m => m.match.matches).length} match user preferences`);

          for (const { job, match } of jobMatches) {
            try {
              // Only process jobs that meet minimum match threshold
              if (!match.matches) {
                console.log(`Job ${job.title} at ${job.company} - Match: ${match.score.toFixed(1)}% - Skipping (below 60% threshold)`);
                console.log(`Reasons: ${match.reasons.join(', ')}`);
                continue;
              }

              console.log(`Job ${job.title} at ${job.company} - Match: ${match.score.toFixed(1)}% - Processing`);
              console.log(`Reasons: ${match.reasons.join(', ')}`);

              // Check if job already exists
              const { data: existingJob } = await supabase
                .from('applications')
                .select('id')
                .eq('user_id', profile.user_id)
                .eq('job_url', job.url)
                .single();

              if (!existingJob) {
                const { data: newApplication, error: insertError } = await supabase
                  .from('applications')
                  .insert({
                    user_id: profile.user_id,
                    job_title: job.title,
                    company: job.company,
                    job_url: job.url,
                    job_description: job.description,
                    status: 'found',
                    // Store match information for better tailoring
                    tailored_content: {
                      match_score: match.score,
                      match_reasons: match.reasons,
                      work_type: job.work_type,
                      location: job.location,
                      is_indian_company: job.is_indian_company
                    }
                  })
                  .select()
                  .single();

                if (insertError) {
                  console.error('Error inserting job:', insertError);
                } else if (newApplication) {
                  // Send event to trigger content tailoring
                  await inngest.send({
                    name: 'job/found',
                    data: { 
                      application_id: newApplication.id,
                      match_score: match.score,
                      work_type: job.work_type,
                      location: job.location
                    }
                  });
                  console.log(`✅ Triggered content tailoring for job ${newApplication.id} (${match.score.toFixed(1)}% match)`);
                }
              } else {
                console.log(`Job ${job.title} at ${job.company} already exists, skipping`);
              }
            } catch (error) {
              console.error('Error processing job:', error);
            }
          }
        } catch (error) {
          console.error(`Error searching jobs for user ${profile.user_id}:`, error);
        }
      });
    }
  }
);

async function searchLinkedInJobs(profile: any): Promise<JobSearchResult[]> {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  try {
    // Navigate to LinkedIn jobs
    await page.goto('https://www.linkedin.com/jobs/search/', { 
      waitUntil: 'networkidle',
      timeout: 30000 
    });

    // Wait for search form to load
    await page.waitForSelector('input[aria-label*="Search jobs"]', { timeout: 10000 });

    // Fill in search criteria
    const jobTitles = profile.job_preferences?.job_titles || [];
    const searchQuery = jobTitles.join(' OR ');
    
    if (searchQuery) {
      await page.fill('input[aria-label*="Search jobs"]', searchQuery);
    }

    // Add location - prioritize Indian cities, then other locations
    const indianCities = profile.job_preferences?.indian_cities || [];
    const otherLocations = profile.job_preferences?.locations || [];
    const allLocations = [...indianCities, ...otherLocations];
    
    if (allLocations.length > 0) {
      await page.click('input[aria-label*="Location"]');
      await page.fill('input[aria-label*="Location"]', allLocations[0]);
    }

    // Apply work type filters
    const workType = profile.job_preferences?.work_type;
    if (workType && workType !== 'any') {
      // Click on filters button
      try {
        await page.click('button[aria-label*="All filters"]');
        await page.waitForSelector('[data-testid="filter-panel"]', { timeout: 5000 });
        
        // Apply work type filter
        if (workType === 'remote') {
          await page.click('input[value="remote"]');
        } else if (workType === 'hybrid') {
          await page.click('input[value="hybrid"]');
        } else if (workType === 'onsite') {
          await page.click('input[value="onsite"]');
        }
        
        // Apply company size filter if specified
        const companySize = profile.job_preferences?.company_size;
        if (companySize && companySize !== 'any') {
          // Look for company size filters
          const sizeFilter = await page.$(`input[value="${companySize}"]`);
          if (sizeFilter) {
            await sizeFilter.click();
          }
        }
        
        // Apply industry filter if specified
        const industries = profile.job_preferences?.industry_preferences || [];
        if (industries.length > 0) {
          // Look for industry filter
          const industryInput = await page.$('input[placeholder*="industry" i]');
          if (industryInput) {
            await industryInput.fill(industries[0]);
          }
        }
        
        // Apply filters
        await page.click('button[aria-label*="Apply"]');
        await page.waitForLoadState('networkidle');
      } catch (error) {
        console.log('Could not apply filters, continuing with basic search');
      }
    }

    // Click search button
    await page.click('button[aria-label*="Search"]');
    await page.waitForLoadState('networkidle');

    // Wait for results to load
    await page.waitForSelector('[data-testid="job-search-results"]', { timeout: 10000 });

    // Extract job information
    const jobs = await page.evaluate(() => {
      const jobElements = document.querySelectorAll('[data-testid="job-search-results"] > div');
      const results: JobSearchResult[] = [];

      jobElements.forEach((element, index) => {
        if (index >= 10) return; // Limit to first 10 jobs

        try {
          const titleElement = element.querySelector('a[data-testid="job-title"]');
          const companyElement = element.querySelector('[data-testid="job-company"]');
          const locationElement = element.querySelector('[data-testid="job-location"]');
          const linkElement = element.querySelector('a[data-testid="job-title"]');
          const workTypeElement = element.querySelector('[data-testid="job-work-type"]');
          const salaryElement = element.querySelector('[data-testid="job-salary"]');

          if (titleElement && companyElement) {
            const title = titleElement.textContent?.trim() || '';
            const company = companyElement.textContent?.trim() || '';
            const location = locationElement?.textContent?.trim() || '';
            const url = linkElement?.getAttribute('href') || '';
            const workTypeText = workTypeElement?.textContent?.trim() || '';
            const salaryText = salaryElement?.textContent?.trim() || '';

            // Determine work type from text
            let workType: 'remote' | 'hybrid' | 'onsite' | undefined;
            if (workTypeText.toLowerCase().includes('remote')) {
              workType = 'remote';
            } else if (workTypeText.toLowerCase().includes('hybrid')) {
              workType = 'hybrid';
            } else if (workTypeText.toLowerCase().includes('onsite') || workTypeText.toLowerCase().includes('on-site')) {
              workType = 'onsite';
            }

            // Check if it's an Indian company (basic check)
            const isIndianCompany = location.toLowerCase().includes('india') || 
                                  location.toLowerCase().includes('bangalore') ||
                                  location.toLowerCase().includes('mumbai') ||
                                  location.toLowerCase().includes('delhi') ||
                                  location.toLowerCase().includes('hyderabad') ||
                                  location.toLowerCase().includes('pune') ||
                                  location.toLowerCase().includes('chennai') ||
                                  location.toLowerCase().includes('gurgaon') ||
                                  location.toLowerCase().includes('noida');

            if (title && company && url) {
              results.push({
                title,
                company,
                location,
                url: url.startsWith('http') ? url : `https://www.linkedin.com${url}`,
                description: '', // Will be filled later
                posted_date: new Date().toISOString(),
                job_type: 'full-time',
                work_type: workType,
                salary_range: salaryText || undefined,
                is_indian_company: isIndianCompany
              });
            }
          }
        } catch (error) {
          console.error('Error extracting job data:', error);
        }
      });

      return results;
    });

    // Get detailed job descriptions
    for (const job of jobs) {
      try {
        await page.goto(job.url, { waitUntil: 'networkidle', timeout: 15000 });
        
        const description = await page.evaluate(() => {
          const descElement = document.querySelector('[data-testid="job-description"]') ||
                            document.querySelector('.jobs-description-content__text') ||
                            document.querySelector('.jobs-box__html-content');
          return descElement?.textContent?.trim() || '';
        });

        job.description = description;
      } catch (error) {
        console.error(`Error getting description for job ${job.title}:`, error);
      }
    }

    return jobs;
  } catch (error) {
    console.error('Error searching LinkedIn jobs:', error);
    return [];
  } finally {
    await browser.close();
  }
}

// Helper function to check if job matches user preferences and calculate match score
function matchesJobPreferences(job: JobSearchResult, preferences: any): { matches: boolean; score: number; reasons: string[] } {
  let score = 0;
  let maxScore = 0;
  const reasons: string[] = [];

  // Work Type Matching (High Priority - 40 points)
  maxScore += 40;
  if (preferences.work_type && preferences.work_type !== 'any') {
    if (job.work_type === preferences.work_type) {
      score += 40;
      reasons.push(`Perfect work type match: ${job.work_type}`);
    } else if (job.work_type === 'hybrid' && (preferences.work_type === 'remote' || preferences.work_type === 'onsite')) {
      score += 25;
      reasons.push(`Good work type match: hybrid covers your ${preferences.work_type} preference`);
    } else if (job.work_type) {
      score += 0;
      reasons.push(`Work type mismatch: job is ${job.work_type}, you prefer ${preferences.work_type}`);
    } else {
      score += 10; // Unknown work type, give some points
    }
  } else {
    score += 40; // No preference, full points
  }

  // Location Matching (High Priority - 30 points)
  maxScore += 30;
  const jobLocation = job.location.toLowerCase();
  
  // Check Indian cities first (higher priority for Indian users)
  if (preferences.indian_cities && preferences.indian_cities.length > 0) {
    const isInPreferredIndianCity = preferences.indian_cities.some((city: string) => 
      jobLocation.includes(city.toLowerCase())
    );
    
    if (isInPreferredIndianCity) {
      score += 30;
      reasons.push(`Perfect location match: ${job.location}`);
    } else if (job.is_indian_company) {
      score += 15;
      reasons.push(`Indian company but different city: ${job.location}`);
    } else {
      score += 5;
      reasons.push(`Non-Indian company: ${job.location}`);
    }
  } else if (preferences.locations && preferences.locations.length > 0) {
    const isInPreferredLocation = preferences.locations.some((location: string) => 
      jobLocation.includes(location.toLowerCase())
    );
    
    if (isInPreferredLocation) {
      score += 30;
      reasons.push(`Perfect location match: ${job.location}`);
    } else {
      score += 10;
      reasons.push(`Location mismatch: ${job.location}`);
    }
  } else {
    score += 30; // No location preference
  }

  // Industry Matching (Medium Priority - 20 points)
  maxScore += 20;
  if (preferences.industry_preferences && preferences.industry_preferences.length > 0) {
    const jobDescription = job.description.toLowerCase();
    const jobTitle = job.title.toLowerCase();
    const jobCompany = job.company.toLowerCase();
    
    const matchingIndustries = preferences.industry_preferences.filter((industry: string) => 
      jobDescription.includes(industry.toLowerCase()) ||
      jobTitle.includes(industry.toLowerCase()) ||
      jobCompany.includes(industry.toLowerCase())
    );
    
    if (matchingIndustries.length > 0) {
      score += 20;
      reasons.push(`Industry match: ${matchingIndustries.join(', ')}`);
    } else {
      score += 5;
      reasons.push('No industry match found');
    }
  } else {
    score += 20; // No industry preference
  }

  // Company Size Matching (Low Priority - 10 points)
  maxScore += 10;
  if (preferences.company_size && preferences.company_size !== 'any') {
    // This would need actual company size data
    score += 5; // Give some points for now
    reasons.push('Company size preference noted');
  } else {
    score += 10; // No preference
  }

  // Calculate match percentage
  const matchPercentage = (score / maxScore) * 100;
  const matches = matchPercentage >= 60; // Only apply to jobs with 60%+ match

  return {
    matches,
    score: matchPercentage,
    reasons
  };
}

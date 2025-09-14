# AI Job Application Tool

A fully automated job application system that finds, tailors, and applies for jobs on your behalf using AI and browser automation.

## Features

- 🤖 **Fully Automated**: Set up once, apply to jobs automatically
- 🎯 **AI-Powered Tailoring**: Uses Groq API to generate personalized cover letters and resume points
- 🔍 **Smart Job Search**: Automatically searches LinkedIn for relevant positions
- 📊 **Dashboard**: Track all your applications and their status
- ⚡ **Real-time Updates**: See applications progress through the pipeline
- 🛡️ **Secure**: All data stored securely in Supabase

## Tech Stack

- **Frontend**: React + TypeScript + Vite + Tailwind CSS
- **Backend**: Supabase (Database + Auth)
- **AI**: Groq API (Llama 3)
- **Automation**: Playwright
- **Workflow**: Inngest
- **Deployment**: Vercel

## Prerequisites

Before you begin, you'll need:

1. **Supabase Account**: [Create a free account](https://supabase.com)
2. **Groq API Key**: [Get your API key](https://console.groq.com)
3. **Inngest Account**: [Sign up for free](https://inngest.com)
4. **Vercel Account**: [Deploy your app](https://vercel.com)

## Setup Instructions

### 1. Clone and Install

```bash
git clone <your-repo-url>
cd ai-job-applier
npm install
```

### 2. Set up Supabase

1. Create a new Supabase project
2. Go to the SQL Editor and run this SQL to create the required tables:

```sql
-- Create profiles table
CREATE TABLE profiles (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  linkedin_url TEXT,
  base_resume TEXT NOT NULL,
  job_preferences JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create applications table
CREATE TABLE applications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  job_title TEXT NOT NULL,
  company TEXT NOT NULL,
  job_url TEXT NOT NULL,
  job_description TEXT,
  status TEXT NOT NULL DEFAULT 'found',
  tailored_content JSONB,
  applied_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE applications ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can view own profile" ON profiles
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own profile" ON profiles
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view own applications" ON applications
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own applications" ON applications
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own applications" ON applications
  FOR UPDATE USING (auth.uid() = user_id);
```

3. Get your Supabase URL and anon key from the project settings

### 3. Set up Environment Variables

Create a `.env.local` file in the root directory:

```env
# Supabase Configuration
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key

# Groq API Configuration
VITE_GROQ_API_KEY=your_groq_api_key

# Inngest Configuration
INNGEST_EVENT_KEY=your_inngest_event_key
INNGEST_SIGNING_KEY=your_inngest_signing_key

# Application Configuration
VITE_APP_URL=http://localhost:5173
```

### 4. Set up Inngest

1. Create a new Inngest app
2. Get your event key and signing key from the dashboard
3. Add your Vercel app URL to the Inngest dashboard

### 5. Install Playwright

```bash
npx playwright install
```

### 6. Run the Development Server

```bash
npm run dev
```

## Deployment

### Deploy to Vercel

1. Push your code to GitHub
2. Connect your repository to Vercel
3. Add your environment variables in the Vercel dashboard
4. Deploy!

### Configure Inngest

1. In your Inngest dashboard, add your Vercel app URL
2. The Inngest functions will be available at `https://your-app.vercel.app/api/inngest`

## Usage

1. **Sign Up**: Create an account using the sign-up form
2. **Set Up Profile**: Fill in your personal information, resume, and job preferences
3. **Start Automation**: The system will automatically:
   - Search for jobs every 2 hours
   - Generate tailored applications using AI
   - Submit applications automatically
4. **Monitor Progress**: Check your dashboard to see application status

## How It Works

### 1. Job Discovery (`find-new-jobs`)
- Runs every 2 hours
- Searches LinkedIn for jobs matching your criteria
- Saves new job postings to the database
- Triggers content tailoring for each new job

### 2. Content Tailoring (`tailor-application-content`)
- Triggered when a new job is found
- Uses Groq API to analyze job requirements
- Generates personalized cover letter and resume points
- Updates job status to "ready to apply"

### 3. Application Submission (`submit-application`)
- Triggered when content is ready
- Uses Playwright to automate form filling
- Handles various job site formats
- Updates status based on success/failure

## Customization

### Adding New Job Sites

To add support for new job sites, modify the `searchLinkedInJobs` function in `src/functions/find-new-jobs.ts` and add new search functions.

### Modifying AI Prompts

Edit the prompt in `src/lib/groq.ts` to customize how the AI generates content.

### Adjusting Search Frequency

Change the cron schedule in `src/functions/find-new-jobs.ts`:

```typescript
{ cron: '0 */2 * * *' } // Every 2 hours
{ cron: '0 9 * * *' }   // Daily at 9 AM
```

## Troubleshooting

### Common Issues

1. **Playwright not working**: Make sure you've run `npx playwright install`
2. **Supabase connection issues**: Check your environment variables
3. **Groq API errors**: Verify your API key and rate limits
4. **Inngest not triggering**: Check your event keys and app URL

### Debug Mode

Set `headless: false` in the Playwright configuration to see the browser in action:

```typescript
const browser = await chromium.launch({ headless: false });
```

## Security Notes

- Never commit your `.env.local` file
- Use environment variables for all sensitive data
- Regularly rotate your API keys
- Monitor your application logs for any issues

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

MIT License - see LICENSE file for details

## Support

If you encounter any issues:

1. Check the troubleshooting section
2. Review the logs in your Inngest dashboard
3. Open an issue on GitHub

---

**Happy job hunting! 🚀**
# Deployment Guide

This guide will walk you through deploying your AI Job Application Tool to production.

## Prerequisites

Before deploying, make sure you have:

1. ✅ **Supabase Project** set up with database tables
2. ✅ **Groq API Key** for AI content generation
3. ✅ **Inngest Account** for workflow orchestration
4. ✅ **Vercel Account** for hosting
5. ✅ **GitHub Repository** with your code

## Step 1: Set up Supabase

### 1.1 Create Supabase Project
1. Go to [supabase.com](https://supabase.com) and create a new project
2. Wait for the project to be ready (usually 2-3 minutes)

### 1.2 Set up Database Tables
1. Go to the SQL Editor in your Supabase dashboard
2. Run the following SQL to create the required tables:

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

### 1.3 Get Supabase Credentials
1. Go to Settings → API in your Supabase dashboard
2. Copy your Project URL and anon public key

## Step 2: Set up Groq API

### 2.1 Get API Key
1. Go to [console.groq.com](https://console.groq.com)
2. Sign up or log in
3. Go to API Keys section
4. Create a new API key
5. Copy the key (you won't see it again!)

## Step 3: Set up Inngest

### 3.1 Create Inngest App
1. Go to [inngest.com](https://inngest.com) and sign up
2. Create a new app
3. Go to the Keys section
4. Copy your Event Key and Signing Key

### 3.2 Configure Webhook URL
1. In your Inngest dashboard, go to Apps
2. Add a new webhook URL: `https://your-app.vercel.app/api/inngest`
3. Save the configuration

## Step 4: Deploy to Vercel

### 4.1 Connect Repository
1. Go to [vercel.com](https://vercel.com) and sign in
2. Click "New Project"
3. Import your GitHub repository
4. Select the repository and click "Import"

### 4.2 Configure Environment Variables
In the Vercel dashboard, go to Settings → Environment Variables and add:

```
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
VITE_GROQ_API_KEY=your_groq_api_key
INNGEST_EVENT_KEY=your_inngest_event_key
INNGEST_SIGNING_KEY=your_inngest_signing_key
VITE_APP_URL=https://your-app.vercel.app
```

### 4.3 Deploy
1. Click "Deploy" in Vercel
2. Wait for the deployment to complete
3. Your app will be available at `https://your-app.vercel.app`

## Step 5: Configure Inngest Webhook

### 5.1 Update Webhook URL
1. Go back to your Inngest dashboard
2. Update the webhook URL to your actual Vercel URL
3. Test the connection

### 5.2 Verify Functions
1. In Inngest dashboard, go to Functions
2. You should see your three functions:
   - `find-new-jobs`
   - `tailor-application-content`
   - `submit-application`

## Step 6: Test the Application

### 6.1 Create User Account
1. Visit your deployed app
2. Sign up for a new account
3. Verify your email (check Supabase Auth settings)

### 6.2 Set up Profile
1. Go to the Profile page
2. Fill in your personal information
3. Add your resume text
4. Configure job search preferences
5. Save your profile

### 6.3 Monitor Applications
1. Go to the Dashboard to see stats
2. Check the Applications page for job listings
3. Monitor the Inngest dashboard for function executions

## Troubleshooting

### Common Issues

**1. Supabase Connection Issues**
- Verify your environment variables are correct
- Check that RLS policies are set up properly
- Ensure your Supabase project is active

**2. Groq API Errors**
- Verify your API key is correct
- Check rate limits in Groq dashboard
- Ensure you have sufficient credits

**3. Inngest Functions Not Triggering**
- Verify webhook URL is correct
- Check environment variables in Vercel
- Look at Inngest logs for errors

**4. Playwright Issues**
- Ensure Playwright is installed in Vercel
- Check that headless mode is enabled
- Verify browser dependencies

### Debug Mode

To debug issues locally:

1. Set `headless: false` in Playwright config
2. Check browser console for errors
3. Monitor Inngest dashboard for function logs
4. Check Vercel function logs

### Monitoring

**Vercel Dashboard:**
- Monitor function executions
- Check error logs
- View performance metrics

**Inngest Dashboard:**
- Track function runs
- Monitor event flow
- Debug failed executions

**Supabase Dashboard:**
- Monitor database queries
- Check authentication logs
- View real-time data

## Security Considerations

1. **Environment Variables**: Never commit sensitive keys to git
2. **API Keys**: Rotate keys regularly
3. **Database Access**: Use RLS policies to secure data
4. **Rate Limits**: Monitor API usage to avoid limits
5. **Logs**: Don't log sensitive information

## Scaling Considerations

1. **Database**: Monitor Supabase usage and upgrade if needed
2. **API Limits**: Check Groq rate limits for high volume
3. **Vercel**: Monitor function execution limits
4. **Inngest**: Consider upgrading plan for more functions

## Maintenance

1. **Regular Updates**: Keep dependencies updated
2. **Monitor Logs**: Check for errors regularly
3. **Backup Data**: Export important data periodically
4. **Test Functions**: Verify automation is working

---

Your AI Job Application Tool is now deployed and ready to automate your job search! 🚀

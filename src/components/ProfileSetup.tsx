import React, { useEffect, useState } from 'react';
import { useAuth } from './AuthProvider';
import { db } from '../lib/supabase';
import type { Profile, JobPreferences } from '../types';
import { Save, User, Briefcase, MapPin, DollarSign } from 'lucide-react';

export const ProfileSetup: React.FC = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState<Partial<Profile>>({
    name: '',
    email: '',
    phone: '',
    linkedin_url: '',
    base_resume: '',
    job_preferences: {
      job_titles: [],
      locations: [],
      work_type: 'any',
      experience_level: 'mid',
      keywords: [],
      indian_cities: [],
      company_size: 'any',
      industry_preferences: []
    }
  });

  useEffect(() => {
    if (!user) return;

    const loadProfile = async () => {
      try {
        const existingProfile = await db.getProfile(user.id);
        setProfile(existingProfile);
      } catch (error) {
        // Profile doesn't exist yet, use defaults
        console.log('No existing profile found, using defaults');
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, [user]);

  const handleInputChange = (field: string, value: any) => {
    setProfile(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleJobPreferencesChange = (field: keyof JobPreferences, value: any) => {
    setProfile(prev => ({
      ...prev,
      job_preferences: {
        ...prev.job_preferences!,
        [field]: value
      }
    }));
  };

  const handleArrayFieldChange = (field: 'job_titles' | 'locations' | 'keywords' | 'indian_cities' | 'industry_preferences', value: string) => {
    const items = value.split(',').map(item => item.trim()).filter(item => item);
    handleJobPreferencesChange(field, items);
  };

  const handleSave = async () => {
    if (!user) return;

    setSaving(true);
    try {
      await db.upsertProfile({
        user_id: user.id,
        ...profile,
        updated_at: new Date().toISOString()
      });
      alert('Profile saved successfully!');
    } catch (error) {
      console.error('Error saving profile:', error);
      alert('Error saving profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Profile Setup</h1>
        <p className="mt-1 text-sm text-gray-600">
          Configure your profile and job preferences for automated applications
        </p>
      </div>

      <div className="bg-white shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <h3 className="text-lg leading-6 font-medium text-gray-900 mb-6">
            Personal Information
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Full Name *
              </label>
              <input
                type="text"
                value={profile.name || ''}
                onChange={(e) => handleInputChange('name', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="John Doe"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Email *
              </label>
              <input
                type="email"
                value={profile.email || ''}
                onChange={(e) => handleInputChange('email', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="john@example.com"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Phone Number
              </label>
              <input
                type="tel"
                value={profile.phone || ''}
                onChange={(e) => handleInputChange('phone', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="+1 (555) 123-4567"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                LinkedIn URL
              </label>
              <input
                type="url"
                value={profile.linkedin_url || ''}
                onChange={(e) => handleInputChange('linkedin_url', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="https://linkedin.com/in/johndoe"
              />
            </div>
          </div>

          <div className="mt-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Base Resume Text *
            </label>
            <textarea
              value={profile.base_resume || ''}
              onChange={(e) => handleInputChange('base_resume', e.target.value)}
              rows={8}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Paste your complete resume text here. This will be used as the base for generating tailored applications..."
            />
            <p className="mt-1 text-sm text-gray-500">
              Include your work experience, skills, education, and achievements. The AI will use this to create tailored applications.
            </p>
          </div>
        </div>
      </div>

      <div className="bg-white shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <h3 className="text-lg leading-6 font-medium text-gray-900 mb-6">
            Job Search Preferences
          </h3>
          
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Job Titles (comma-separated) *
              </label>
              <input
                type="text"
                value={profile.job_preferences?.job_titles?.join(', ') || ''}
                onChange={(e) => handleArrayFieldChange('job_titles', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Software Engineer, Full Stack Developer, React Developer"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Work Type Preference
              </label>
              <select
                value={profile.job_preferences?.work_type || 'any'}
                onChange={(e) => handleJobPreferencesChange('work_type', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="any">Any Work Type</option>
                <option value="remote">Work From Home (Remote)</option>
                <option value="hybrid">Hybrid (Mix of Remote & Office)</option>
                <option value="onsite">Work From Office (Onsite)</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Indian Cities (comma-separated)
              </label>
              <input
                type="text"
                value={profile.job_preferences?.indian_cities?.join(', ') || ''}
                onChange={(e) => handleArrayFieldChange('indian_cities', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Bangalore, Mumbai, Delhi, Hyderabad, Pune, Chennai, Gurgaon"
              />
              <p className="mt-1 text-sm text-gray-500">
                Popular Indian tech cities for job opportunities
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Other Locations (comma-separated)
              </label>
              <input
                type="text"
                value={profile.job_preferences?.locations?.join(', ') || ''}
                onChange={(e) => handleArrayFieldChange('locations', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="San Francisco, CA, Remote, New York, NY"
              />
              <p className="mt-1 text-sm text-gray-500">
                International locations or specific remote work preferences
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Company Size Preference
              </label>
              <select
                value={profile.job_preferences?.company_size || 'any'}
                onChange={(e) => handleJobPreferencesChange('company_size', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="any">Any Company Size</option>
                <option value="startup">Startup (1-50 employees)</option>
                <option value="mid">Mid-size (51-500 employees)</option>
                <option value="enterprise">Enterprise (500+ employees)</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Industry Preferences (comma-separated)
              </label>
              <input
                type="text"
                value={profile.job_preferences?.industry_preferences?.join(', ') || ''}
                onChange={(e) => handleArrayFieldChange('industry_preferences', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Technology, Fintech, E-commerce, Healthcare, EdTech, SaaS"
              />
              <p className="mt-1 text-sm text-gray-500">
                Industries you're interested in working for
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Experience Level
              </label>
              <select
                value={profile.job_preferences?.experience_level || 'mid'}
                onChange={(e) => handleJobPreferencesChange('experience_level', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="entry">Entry Level</option>
                <option value="mid">Mid Level</option>
                <option value="senior">Senior Level</option>
                <option value="executive">Executive Level</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Keywords (comma-separated)
              </label>
              <input
                type="text"
                value={profile.job_preferences?.keywords?.join(', ') || ''}
                onChange={(e) => handleArrayFieldChange('keywords', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="React, TypeScript, Node.js, AWS, Docker"
              />
              <p className="mt-1 text-sm text-gray-500">
                Skills and technologies you want to target in job searches
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <button
          onClick={handleSave}
          disabled={saving || !profile.name || !profile.email || !profile.base_resume}
          className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {saving ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
              Saving...
            </>
          ) : (
            <>
              <Save className="h-4 w-4 mr-2" />
              Save Profile
            </>
          )}
        </button>
      </div>
    </div>
  );
};

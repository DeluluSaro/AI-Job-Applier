import React, { useEffect, useState } from 'react';
import { useAuth } from './AuthProvider';
import { db } from '../lib/supabase';
import type { Application, ApplicationStatus } from '../types';
import { 
  Briefcase, 
  Clock, 
  CheckCircle, 
  AlertCircle,
  ExternalLink,
  Filter,
  Search,
  Calendar,
  MapPin,
  Home,
  Building,
  Users
} from 'lucide-react';

export const Applications: React.FC = () => {
  const { user } = useAuth();
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<ApplicationStatus | 'all'>('all');

  useEffect(() => {
    if (!user) return;

    const loadApplications = async () => {
      try {
        const data = await db.getApplications(user.id);
        setApplications(data);
      } catch (error) {
        console.error('Error loading applications:', error);
      } finally {
        setLoading(false);
      }
    };

    loadApplications();
  }, [user]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'applied':
        return 'bg-green-100 text-green-800';
      case 'ready_to_apply':
        return 'bg-blue-100 text-blue-800';
      case 'tailoring':
        return 'bg-yellow-100 text-yellow-800';
      case 'found':
        return 'bg-gray-100 text-gray-800';
      case 'application_failed':
        return 'bg-red-100 text-red-800';
      case 'rejected':
        return 'bg-red-100 text-red-800';
      case 'interview_scheduled':
        return 'bg-purple-100 text-purple-800';
      case 'offer_received':
        return 'bg-emerald-100 text-emerald-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'applied':
        return <CheckCircle size={16} />;
      case 'ready_to_apply':
        return <Clock size={16} />;
      case 'tailoring':
        return <Briefcase size={16} />;
      case 'found':
        return <Briefcase size={16} />;
      case 'application_failed':
        return <AlertCircle size={16} />;
      case 'rejected':
        return <AlertCircle size={16} />;
      case 'interview_scheduled':
        return <Calendar size={16} />;
      case 'offer_received':
        return <CheckCircle size={16} />;
      default:
        return <Briefcase size={16} />;
    }
  };

  const filteredApplications = applications.filter(app => {
    const matchesSearch = searchTerm === '' || 
      app.job_title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      app.company.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || app.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  const statusOptions: { value: ApplicationStatus | 'all'; label: string }[] = [
    { value: 'all', label: 'All Statuses' },
    { value: 'found', label: 'Found' },
    { value: 'tailoring', label: 'Tailoring' },
    { value: 'ready_to_apply', label: 'Ready to Apply' },
    { value: 'applied', label: 'Applied' },
    { value: 'application_failed', label: 'Failed' },
    { value: 'rejected', label: 'Rejected' },
    { value: 'interview_scheduled', label: 'Interview Scheduled' },
    { value: 'offer_received', label: 'Offer Received' },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Applications</h1>
        <p className="mt-1 text-sm text-gray-600">
          Track all your automated job applications
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white shadow rounded-lg p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Search
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Search by job title or company..."
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Status Filter
            </label>
            <div className="relative">
              <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as ApplicationStatus | 'all')}
                className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                {statusOptions.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Applications List */}
      <div className="bg-white shadow rounded-lg">
        {filteredApplications.length === 0 ? (
          <div className="text-center py-12">
            <Briefcase className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">
              {applications.length === 0 ? 'No applications yet' : 'No applications match your filters'}
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              {applications.length === 0 
                ? 'Set up your profile to start the automated job search.'
                : 'Try adjusting your search terms or filters.'
              }
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {filteredApplications.map((application) => (
              <div key={application.id} className="p-6 hover:bg-gray-50">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-3">
                      <div className="flex-shrink-0">
                        {getStatusIcon(application.status)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="text-lg font-medium text-gray-900">
                          {application.job_title}
                        </h3>
                        <p className="text-sm text-gray-600">
                          {application.company}
                        </p>
                        <div className="mt-2 flex items-center space-x-4 text-sm text-gray-500">
                          <span>
                            Created: {new Date(application.created_at).toLocaleDateString()}
                          </span>
                          {application.applied_at && (
                            <span>
                              Applied: {new Date(application.applied_at).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                        
                        {/* Work Type and Location Info */}
                        <div className="mt-2 flex items-center space-x-4 text-sm text-gray-600">
                          <div className="flex items-center space-x-1">
                            <MapPin size={14} />
                            <span>Location: {application.job_url.includes('linkedin.com') ? 'LinkedIn' : 'External'}</span>
                          </div>
                          <div className="flex items-center space-x-1">
                            <Home size={14} />
                            <span>Work Type: Remote/Hybrid/Onsite</span>
                          </div>
                          {application.tailored_content?.match_info && (
                            <div className="flex items-center space-x-1">
                              <Users size={14} />
                              <span className="font-medium text-blue-600">
                                Match: {application.tailored_content.match_info.match_score?.toFixed(1)}%
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                    
                    {application.job_description && (
                      <div className="mt-3">
                        <p className="text-sm text-gray-700 line-clamp-3">
                          {application.job_description.substring(0, 200)}...
                        </p>
                      </div>
                    )}

                    {/* Match Information */}
                    {application.tailored_content?.match_info && (
                      <div className="mt-4 p-3 bg-green-50 rounded-md">
                        <h4 className="text-sm font-medium text-green-900 mb-2">
                          Why This Job Was Selected
                        </h4>
                        <div className="space-y-1">
                          <p className="text-xs text-green-800">
                            <strong>Work Type:</strong> {application.tailored_content.match_info.work_type}
                          </p>
                          <p className="text-xs text-green-800">
                            <strong>Location:</strong> {application.tailored_content.match_info.location}
                          </p>
                          <p className="text-xs text-green-800">
                            <strong>Company Type:</strong> {application.tailored_content.match_info.is_indian_company ? 'Indian Company' : 'International Company'}
                          </p>
                          <p className="text-xs text-green-800">
                            <strong>Match Score:</strong> {application.tailored_content.match_info.match_score?.toFixed(1)}%
                          </p>
                          <p className="text-xs text-green-700 italic">
                            {application.tailored_content.match_info.tailoring_context}
                          </p>
                        </div>
                      </div>
                    )}

                    {application.tailored_content && (
                      <div className="mt-4 p-3 bg-blue-50 rounded-md">
                        <h4 className="text-sm font-medium text-blue-900 mb-2">
                          AI-Generated Content
                        </h4>
                        <div className="space-y-2">
                          <div>
                            <p className="text-xs font-medium text-blue-800">Professional Summary:</p>
                            <p className="text-sm text-blue-700">
                              {application.tailored_content.professionalSummary}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs font-medium text-blue-800">Cover Letter:</p>
                            <p className="text-sm text-blue-700 line-clamp-2">
                              {application.tailored_content.coverLetterBody}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center space-x-3 ml-4">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(
                        application.status
                      )}`}
                    >
                      {application.status.replace('_', ' ')}
                    </span>
                    <a
                      href={application.job_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-gray-400 hover:text-gray-600"
                      title="View job posting"
                    >
                      <ExternalLink size={16} />
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

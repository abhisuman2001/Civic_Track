import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import SocketService from '../services/socketService';
import { 
  Plus, 
  MapPin, 
  Calendar, 
  Users, 
  CheckCircle, 
  AlertTriangle,
  Eye,
  MessageSquare,
  Activity,
  Map,
  Bell,
  Search
} from 'lucide-react';
import toast from 'react-hot-toast';

interface Issue {
  id: string;
  title: string;
  description: string;
  category: string;
  status: 'reported' | 'investigating' | 'in_progress' | 'resolved';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  created_at: string;
  address: string;
  view_count: number;
  comments_count: number;
  reporter_username?: string;
}

interface DashboardStats {
  totalIssues: number;
  myIssues: number;
  resolvedIssues: number;
  nearbyIssues: number;
}

const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const [issues, setIssues] = useState<Issue[]>([]);
  const [stats, setStats] = useState<DashboardStats>({
    totalIssues: 0,
    myIssues: 0,
    resolvedIssues: 0,
    nearbyIssues: 0
  });
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'my' | 'nearby'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'reported' | 'investigating' | 'in_progress' | 'resolved'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const baseUrl = process.env.REACT_APP_SERVER_URL || 'http://localhost:5000';
      
      if (!token) {
        console.warn('No authentication token found');
        return;
      }

      // Fetch issues from API
      const response = await fetch(`${baseUrl}/api/issues`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        const transformedIssues = data.data.map((issue: any) => ({
          id: issue.id.toString(),
          title: issue.title,
          description: issue.description,
          category: issue.category,
          status: issue.status,
          priority: issue.priority,
          created_at: issue.created_at,
          address: issue.address,
          view_count: issue.view_count || 0,
          comments_count: issue.comments_count || 0,
          reporter_username: issue.reporter_username || 'Anonymous'
        }));
        
        setIssues(transformedIssues);
        
        // Calculate stats
        const totalIssues = transformedIssues.length;
        const myIssues = transformedIssues.filter((issue: any) => 
          issue.reporter_username === user?.username
        ).length;
        const resolvedIssues = transformedIssues.filter((issue: any) => 
          issue.status === 'resolved'
        ).length;
        
        setStats({
          totalIssues,
          myIssues,
          resolvedIssues,
          nearbyIssues: totalIssues // For now, consider all as nearby
        });
      } else {
        console.error('Failed to fetch issues');
        toast.error('Failed to load issues');
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  }, [user?.username]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Socket.IO setup for real-time updates
  useEffect(() => {
    const socketService = SocketService.getInstance();
    const token = localStorage.getItem('token');
    
    if (user && token) {
      socketService.connect(token);
      
      const handleNewIssue = (data: any) => {
        console.log('📨 New issue received on dashboard:', data);
        toast.success(`New issue reported: ${data.data.title}`);
        
        // Add new issue to the list
        const newIssue = {
          id: data.data.id.toString(),
          title: data.data.title,
          description: data.data.description,
          category: data.data.category,
          status: data.data.status,
          priority: data.data.priority,
          created_at: data.data.created_at,
          address: data.data.address,
          view_count: 0,
          comments_count: 0,
          reporter_username: data.data.reporter_username || 'Anonymous'
        };
        
        setIssues(prevIssues => [newIssue, ...prevIssues]);
        
        // Update stats
        setStats(prevStats => ({
          ...prevStats,
          totalIssues: prevStats.totalIssues + 1,
          nearbyIssues: prevStats.nearbyIssues + 1,
          myIssues: newIssue.reporter_username === user?.username 
            ? prevStats.myIssues + 1 
            : prevStats.myIssues
        }));
      };
      
      socketService.onIssueCreated(handleNewIssue);
      
      return () => {
        socketService.offIssueCreated(handleNewIssue);
      };
    }
  }, [user]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'reported': return 'bg-blue-100 text-blue-800';
      case 'investigating': return 'bg-yellow-100 text-yellow-800';
      case 'in_progress': return 'bg-orange-100 text-orange-800';
      case 'resolved': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'low': return 'bg-green-100 text-green-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      case 'high': return 'bg-orange-100 text-orange-800';
      case 'urgent': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const filteredIssues = issues.filter(issue => {
    const matchesSearch = issue.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         issue.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         issue.category.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || issue.status === statusFilter;
    
    const matchesFilter = filter === 'all' || 
                         (filter === 'my' && issue.reporter_username === user?.username);

    return matchesSearch && matchesStatus && matchesFilter;
  });

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                Welcome back, {user?.full_name || user?.username}! 👋
              </h1>
              <p className="text-gray-600 mt-1">
                Track and manage civic issues in your community
              </p>
            </div>
            <Link
              to="/create-issue"
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl font-medium transition-colors duration-200 flex items-center shadow-lg hover:shadow-xl"
            >
              <Plus className="w-5 h-5 mr-2" />
              Report Issue
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-shadow duration-200">
            <div className="flex items-center">
              <div className="p-3 rounded-full bg-blue-100">
                <Activity className="h-6 w-6 text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Issues</p>
                <p className="text-2xl font-bold text-gray-900">{stats.totalIssues.toLocaleString()}</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-shadow duration-200">
            <div className="flex items-center">
              <div className="p-3 rounded-full bg-green-100">
                <CheckCircle className="h-6 w-6 text-green-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Resolved</p>
                <p className="text-2xl font-bold text-gray-900">{stats.resolvedIssues.toLocaleString()}</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-shadow duration-200">
            <div className="flex items-center">
              <div className="p-3 rounded-full bg-purple-100">
                <Users className="h-6 w-6 text-purple-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">My Issues</p>
                <p className="text-2xl font-bold text-gray-900">{stats.myIssues}</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-shadow duration-200">
            <div className="flex items-center">
              <div className="p-3 rounded-full bg-orange-100">
                <MapPin className="h-6 w-6 text-orange-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Nearby</p>
                <p className="text-2xl font-bold text-gray-900">{stats.nearbyIssues}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-8">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Link
              to="/create-issue"
              className="flex items-center p-4 rounded-lg border border-gray-200 hover:border-blue-300 hover:bg-blue-50 transition-all duration-200 group"
            >
              <div className="p-2 rounded-lg bg-blue-100 group-hover:bg-blue-200 transition-colors duration-200">
                <Plus className="h-5 w-5 text-blue-600" />
              </div>
              <div className="ml-3">
                <p className="font-medium text-gray-900">Report Issue</p>
                <p className="text-sm text-gray-600">Create new report</p>
              </div>
            </Link>

            <Link
              to="/map"
              className="flex items-center p-4 rounded-lg border border-gray-200 hover:border-green-300 hover:bg-green-50 transition-all duration-200 group"
            >
              <div className="p-2 rounded-lg bg-green-100 group-hover:bg-green-200 transition-colors duration-200">
                <Map className="h-5 w-5 text-green-600" />
              </div>
              <div className="ml-3">
                <p className="font-medium text-gray-900">View Map</p>
                <p className="text-sm text-gray-600">Explore issues</p>
              </div>
            </Link>

            <Link
              to="/profile"
              className="flex items-center p-4 rounded-lg border border-gray-200 hover:border-purple-300 hover:bg-purple-50 transition-all duration-200 group"
            >
              <div className="p-2 rounded-lg bg-purple-100 group-hover:bg-purple-200 transition-colors duration-200">
                <Users className="h-5 w-5 text-purple-600" />
              </div>
              <div className="ml-3">
                <p className="font-medium text-gray-900">My Profile</p>
                <p className="text-sm text-gray-600">View activity</p>
              </div>
            </Link>

            <button
              onClick={() => toast('Notifications feature coming soon!')}
              className="flex items-center p-4 rounded-lg border border-gray-200 hover:border-orange-300 hover:bg-orange-50 transition-all duration-200 group"
            >
              <div className="p-2 rounded-lg bg-orange-100 group-hover:bg-orange-200 transition-colors duration-200">
                <Bell className="h-5 w-5 text-orange-600" />
              </div>
              <div className="ml-3">
                <p className="font-medium text-gray-900">Notifications</p>
                <p className="text-sm text-gray-600">Stay updated</p>
              </div>
            </button>
          </div>
        </div>

        {/* Issues Section */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
          {/* Filters */}
          <div className="p-6 border-b border-gray-200">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <h2 className="text-lg font-semibold text-gray-900">Recent Issues</h2>
              
              <div className="flex flex-col sm:flex-row gap-3">
                {/* Search */}
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search issues..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                {/* Filter Buttons */}
                <div className="flex gap-2">
                  <select
                    value={filter}
                    onChange={(e) => setFilter(e.target.value as any)}
                    className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="all">All Issues</option>
                    <option value="my">My Issues</option>
                    <option value="nearby">Nearby</option>
                  </select>

                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as any)}
                    className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="all">All Status</option>
                    <option value="reported">Reported</option>
                    <option value="investigating">Investigating</option>
                    <option value="in_progress">In Progress</option>
                    <option value="resolved">Resolved</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Issues List */}
          <div className="divide-y divide-gray-200">
            {loading ? (
              <div className="p-8 text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                <p className="text-gray-600 mt-2">Loading issues...</p>
              </div>
            ) : filteredIssues.length === 0 ? (
              <div className="p-8 text-center">
                <AlertTriangle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">No issues found matching your criteria.</p>
              </div>
            ) : (
              filteredIssues.map((issue) => (
                <Link
                  key={issue.id}
                  to={`/issues/${issue.id}`}
                  className="block p-6 hover:bg-gray-50 transition-colors duration-200"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-lg font-medium text-gray-900 truncate">
                          {issue.title}
                        </h3>
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(issue.status)}`}>
                          {issue.status.replace('_', ' ')}
                        </span>
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${getPriorityColor(issue.priority)}`}>
                          {issue.priority}
                        </span>
                      </div>
                      
                      <p className="text-gray-600 line-clamp-2 mb-3">
                        {issue.description}
                      </p>

                      <div className="flex items-center text-sm text-gray-500 space-x-4">
                        <div className="flex items-center">
                          <MapPin className="h-4 w-4 mr-1" />
                          {issue.address}
                        </div>
                        <div className="flex items-center">
                          <Calendar className="h-4 w-4 mr-1" />
                          {formatDate(issue.created_at)}
                        </div>
                        <div className="flex items-center">
                          <Eye className="h-4 w-4 mr-1" />
                          {issue.view_count}
                        </div>
                        <div className="flex items-center">
                          <MessageSquare className="h-4 w-4 mr-1" />
                          {issue.comments_count}
                        </div>
                        {issue.reporter_username && (
                          <div className="flex items-center">
                            <Users className="h-4 w-4 mr-1" />
                            {issue.reporter_username}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </Link>
              ))
            )}
          </div>

          {!loading && filteredIssues.length > 0 && (
            <div className="p-6 border-t border-gray-200 text-center">
              <Link
                to="/issues"
                className="text-blue-600 hover:text-blue-700 font-medium transition-colors duration-200"
              >
                View all issues →
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;

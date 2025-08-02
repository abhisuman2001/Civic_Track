import React, { useState, useEffect, useCallback } from 'react';
import { 
  Users, 
  AlertTriangle, 
  CheckCircle, 
  XCircle, 
  TrendingUp, 
  Settings, 
  Shield, 
  FileText,
  Eye,
  Filter,
  Download,
  Search
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../contexts/AuthContext';
import SocketService from '../../services/socketService';

interface AdminStats {
  totalIssues: number;
  openIssues: number;
  resolvedIssues: number;
  totalUsers: number;
  activeUsers: number;
  responseTime: string;
}

interface AdminIssue {
  id: number;
  title: string;
  category: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  author: string;
  created_at: string;
  assigned_to?: string;
}

const Admin: React.FC = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [issues, setIssues] = useState<AdminIssue[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTab, setSelectedTab] = useState<'overview' | 'issues' | 'users' | 'settings'>('overview');

  const loadAdminData = useCallback(async () => {
    try {
      setIsLoading(true);
      const token = localStorage.getItem('access_token');
      const baseUrl = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';
      
      if (!token) {
        toast.error('Authentication required');
        return;
      }

      // Fetch dashboard stats
      const statsResponse = await fetch(`${baseUrl}/admin/dashboard`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (statsResponse.ok) {
        const statsData = await statsResponse.json();
        setStats({
          totalIssues: statsData.data.stats.totalIssues,
          openIssues: statsData.data.stats.pendingIssues,
          resolvedIssues: statsData.data.stats.resolvedIssues,
          totalUsers: statsData.data.stats.totalUsers,
          activeUsers: statsData.data.stats.totalUsers, // For now
          responseTime: '< 24h' // Mock for now
        });
        
        // Transform recent issues to match our interface
        const transformedIssues = statsData.data.recentIssues.map((issue: any) => ({
          id: issue.id,
          title: issue.title,
          category: issue.category_name || 'Uncategorized',
          priority: issue.priority,
          status: issue.status,
          author: issue.reporter_name || 'Anonymous',
          created_at: issue.created_at,
          assigned_to: null // Not implemented yet
        }));
        setIssues(transformedIssues);
      } else {
        const errorData = await statsResponse.json();
        toast.error(errorData.message || 'Failed to load dashboard data');
      }
    } catch (error) {
      console.error('Failed to load admin data:', error);
      toast.error('Failed to load admin data');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]); // Add loadAdminData as dependency

  // Socket.IO setup for real-time updates
  useEffect(() => {
    const socketService = SocketService.getInstance();
    const token = localStorage.getItem('access_token');
    
    // Connect socket if user is authenticated
    if (user && token) {
      socketService.connect(token);
      
      // Listen for new issues
      const handleNewIssue = (newIssue: any) => {
        console.log('📨 New issue received:', newIssue);
        
        // Transform the issue to match our interface
        const transformedIssue: AdminIssue = {
          id: newIssue.id,
          title: newIssue.title,
          category: newIssue.category_name || 'Uncategorized',
          priority: newIssue.priority,
          status: newIssue.status,
          author: newIssue.reporter_username || 'Anonymous',
          created_at: newIssue.created_at,
          assigned_to: undefined
        };
        
        // Add to top of issues list
        setIssues(prevIssues => [transformedIssue, ...prevIssues]);
        
        // Update stats
        setStats(prevStats => prevStats ? ({
          ...prevStats,
          totalIssues: prevStats.totalIssues + 1,
          openIssues: prevStats.openIssues + 1
        }) : null);
        
        toast.success(`New issue reported: ${newIssue.title}`);
      };

      const handleIssueUpdate = (updatedIssue: any) => {
        console.log('📨 Issue update received:', updatedIssue);
        
        // Transform the issue to match our interface
        const transformedIssue: AdminIssue = {
          id: updatedIssue.id,
          title: updatedIssue.title,
          category: updatedIssue.category_name || 'Uncategorized',
          priority: updatedIssue.priority,
          status: updatedIssue.status,
          author: updatedIssue.reporter_username || 'Anonymous',
          created_at: updatedIssue.created_at,
          assigned_to: undefined
        };
        
        setIssues(prevIssues => 
          prevIssues.map(issue => 
            issue.id === updatedIssue.id 
              ? transformedIssue
              : issue
          )
        );
        
        toast.success(`Issue ${updatedIssue.id} updated`);
      };
      
      socketService.onAdminIssueUpdate(handleIssueUpdate);
      socketService.onIssueCreated(handleNewIssue);
      
      // Cleanup on unmount
      return () => {
        socketService.offAdminIssueUpdate(handleIssueUpdate);
        socketService.offIssueCreated(handleNewIssue);
      };
    }
  }, [user]);

  const handleStatusUpdate = async (issueId: number, newStatus: string) => {
    try {
      const token = localStorage.getItem('access_token');
      const baseUrl = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';
      
      if (!token) {
        toast.error('Authentication required');
        return;
      }

      const response = await fetch(`${baseUrl}/admin/issues/${issueId}/status`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          status: newStatus,
          admin_notes: `Status updated to ${newStatus}`
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to update status');
      }

      await response.json(); // Consume response
      
      // Update local state (real-time update will also come via socket)
      setIssues(prevIssues => 
        prevIssues.map(issue => 
          issue.id === issueId 
            ? { ...issue, status: newStatus as AdminIssue['status'] }
            : issue
        )
      );
      
      toast.success('Issue status updated successfully');
    } catch (error) {
      console.error('Status update error:', error);
      toast.error('Failed to update issue status');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'open': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'in_progress': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'resolved': return 'bg-green-100 text-green-800 border-green-200';
      case 'closed': return 'bg-gray-100 text-gray-800 border-gray-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'low': return 'bg-green-100 text-green-800 border-green-200';
      case 'medium': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'high': return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'urgent': return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const filteredIssues = issues.filter(issue => {
    const matchesStatus = selectedStatus === 'all' || issue.status === selectedStatus;
    const matchesSearch = issue.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         issue.author.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50 flex items-center justify-center">
        <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-100">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="text-gray-600 mt-4 text-center">Loading admin dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 flex items-center">
                <Shield className="w-8 h-8 mr-3 text-blue-600" />
                Admin Dashboard
              </h1>
              <p className="text-gray-600 mt-1">Manage issues, users, and system settings</p>
            </div>
            <div className="flex items-center space-x-3">
              <button className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition-colors duration-200 flex items-center">
                <Download className="w-4 h-4 mr-2" />
                Export Data
              </button>
              <button className="bg-gray-200 hover:bg-gray-300 text-gray-700 px-4 py-2 rounded-lg font-medium transition-colors duration-200 flex items-center">
                <Settings className="w-4 h-4 mr-2" />
                Settings
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Tab Navigation */}
        <div className="bg-white rounded-2xl shadow-xl border border-gray-100 mb-8">
          <div className="border-b border-gray-200">
            <nav className="flex space-x-8 px-6">
              {[
                { id: 'overview', label: 'Overview', icon: TrendingUp },
                { id: 'issues', label: 'Issues Management', icon: AlertTriangle },
                { id: 'users', label: 'User Management', icon: Users },
                { id: 'settings', label: 'System Settings', icon: Settings }
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setSelectedTab(tab.id as any)}
                  className={`flex items-center px-1 py-4 border-b-2 font-medium text-sm transition-colors duration-200 ${
                    selectedTab === tab.id
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <tab.icon className="w-4 h-4 mr-2" />
                  {tab.label}
                </button>
              ))}
            </nav>
          </div>
        </div>

        {/* Overview Tab */}
        {selectedTab === 'overview' && stats && (
          <div className="space-y-8">
            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-white rounded-2xl shadow-xl p-6 border border-gray-100">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Total Issues</p>
                    <p className="text-3xl font-bold text-gray-900">{stats.totalIssues.toLocaleString()}</p>
                  </div>
                  <div className="p-3 bg-blue-100 rounded-xl">
                    <FileText className="w-6 h-6 text-blue-600" />
                  </div>
                </div>
                <div className="mt-4 text-sm text-green-600">
                  ↗ 12% from last month
                </div>
              </div>

              <div className="bg-white rounded-2xl shadow-xl p-6 border border-gray-100">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Open Issues</p>
                    <p className="text-3xl font-bold text-gray-900">{stats.openIssues}</p>
                  </div>
                  <div className="p-3 bg-orange-100 rounded-xl">
                    <AlertTriangle className="w-6 h-6 text-orange-600" />
                  </div>
                </div>
                <div className="mt-4 text-sm text-red-600">
                  ↗ 5% from last week
                </div>
              </div>

              <div className="bg-white rounded-2xl shadow-xl p-6 border border-gray-100">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Resolved Issues</p>
                    <p className="text-3xl font-bold text-gray-900">{stats.resolvedIssues.toLocaleString()}</p>
                  </div>
                  <div className="p-3 bg-green-100 rounded-xl">
                    <CheckCircle className="w-6 h-6 text-green-600" />
                  </div>
                </div>
                <div className="mt-4 text-sm text-green-600">
                  ↗ 18% from last month
                </div>
              </div>

              <div className="bg-white rounded-2xl shadow-xl p-6 border border-gray-100">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Total Users</p>
                    <p className="text-3xl font-bold text-gray-900">{stats.totalUsers.toLocaleString()}</p>
                  </div>
                  <div className="p-3 bg-purple-100 rounded-xl">
                    <Users className="w-6 h-6 text-purple-600" />
                  </div>
                </div>
                <div className="mt-4 text-sm text-green-600">
                  ↗ 8% from last month
                </div>
              </div>
            </div>

            {/* Recent Activity & Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="bg-white rounded-2xl shadow-xl p-6 border border-gray-100">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">System Performance</h3>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Average Response Time</span>
                    <span className="font-medium text-gray-900">{stats.responseTime}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Resolution Rate</span>
                    <span className="font-medium text-green-600">92.8%</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">User Satisfaction</span>
                    <span className="font-medium text-blue-600">4.7/5.0</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Active Users Today</span>
                    <span className="font-medium text-gray-900">{stats.activeUsers}</span>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl shadow-xl p-6 border border-gray-100">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Issue Categories</h3>
                <div className="space-y-3">
                  {[
                    { category: 'Road Maintenance', count: 45, color: 'bg-blue-500' },
                    { category: 'Street Lighting', count: 23, color: 'bg-yellow-500' },
                    { category: 'Sanitation', count: 18, color: 'bg-green-500' },
                    { category: 'Public Safety', count: 12, color: 'bg-red-500' },
                    { category: 'Other', count: 8, color: 'bg-gray-500' }
                  ].map((item, index) => (
                    <div key={index} className="flex items-center justify-between">
                      <div className="flex items-center">
                        <div className={`w-3 h-3 rounded-full ${item.color} mr-3`}></div>
                        <span className="text-sm text-gray-700">{item.category}</span>
                      </div>
                      <span className="text-sm font-medium text-gray-900">{item.count}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Issues Management Tab */}
        {selectedTab === 'issues' && (
          <div className="space-y-6">
            {/* Filters */}
            <div className="bg-white rounded-2xl shadow-xl p-6 border border-gray-100">
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="flex-1">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Search issues..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                </div>
                <div className="flex items-center space-x-3">
                  <Filter className="w-4 h-4 text-gray-500" />
                  <select
                    value={selectedStatus}
                    onChange={(e) => setSelectedStatus(e.target.value)}
                    className="border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="all">All Status</option>
                    <option value="open">Open</option>
                    <option value="in_progress">In Progress</option>
                    <option value="resolved">Resolved</option>
                    <option value="closed">Closed</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Issues Table */}
            <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Issue</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Priority</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Author</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Assigned To</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredIssues.map((issue) => (
                      <tr key={issue.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div>
                            <div className="text-sm font-medium text-gray-900">{issue.title}</div>
                            <div className="text-sm text-gray-500 capitalize">{issue.category.replace('_', ' ')}</div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full border capitalize ${getPriorityColor(issue.priority)}`}>
                            {issue.priority}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <select
                            value={issue.status}
                            onChange={(e) => handleStatusUpdate(issue.id, e.target.value)}
                            className={`text-xs font-semibold border rounded-full px-2 py-1 capitalize ${getStatusColor(issue.status)}`}
                          >
                            <option value="open">Open</option>
                            <option value="in_progress">In Progress</option>
                            <option value="resolved">Resolved</option>
                            <option value="closed">Closed</option>
                          </select>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {issue.author}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {issue.assigned_to || 'Unassigned'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <button className="text-blue-600 hover:text-blue-900 mr-3">
                            <Eye className="w-4 h-4" />
                          </button>
                          <button className="text-red-600 hover:text-red-900">
                            <XCircle className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Users Tab */}
        {selectedTab === 'users' && (
          <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-100">
            <div className="text-center py-12">
              <Users className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">User Management</h3>
              <p className="text-gray-600">User management functionality coming soon...</p>
            </div>
          </div>
        )}

        {/* Settings Tab */}
        {selectedTab === 'settings' && (
          <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-100">
            <div className="text-center py-12">
              <Settings className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">System Settings</h3>
              <p className="text-gray-600">System configuration options coming soon...</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Admin;

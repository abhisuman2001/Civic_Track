import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, 
  MapPin, 
  Calendar, 
  User, 
  Eye, 
  ThumbsUp, 
  ThumbsDown, 
  Share2, 
  Flag, 
  MessageSquare,
  Clock,
  CheckCircle,
  AlertTriangle,
  XCircle,
  Edit,
  Camera,
  Send
} from 'lucide-react';
import toast from 'react-hot-toast';

interface Issue {
  id: number;
  title: string;
  description: string;
  category: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  created_at: string;
  updated_at: string;
  latitude: number;
  longitude: number;
  address: string;
  author: {
    id: number;
    name: string;
    avatar?: string;
  } | null;
  is_anonymous: boolean;
  upvotes: number;
  downvotes: number;
  views: number;
  images: string[];
  comments: Comment[];
}

interface Comment {
  id: number;
  content: string;
  author: {
    id: number;
    name: string;
    avatar?: string;
  };
  created_at: string;
  is_official: boolean;
}

const IssueDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [issue, setIssue] = useState<Issue | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [newComment, setNewComment] = useState('');
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);
  const [userVote, setUserVote] = useState<'up' | 'down' | null>(null);

  useEffect(() => {
    const loadIssueData = async () => {
      try {
        setIsLoading(true);
        // Simulate API call - replace with actual endpoint
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        // Mock data
        const mockIssue: Issue = {
          id: parseInt(id || '1'),
          title: 'Broken Street Light on Main Street',
          description: 'The street light at the intersection of Main Street and Oak Avenue has been broken for over a week. This creates a safety hazard for pedestrians and drivers during nighttime hours. The light appears to be flickering intermittently before going completely dark.',
          category: 'lighting',
          priority: 'high',
          status: 'in_progress',
          created_at: '2024-01-15T10:30:00Z',
          updated_at: '2024-01-16T14:20:00Z',
          latitude: 40.7128,
          longitude: -74.0060,
          address: 'Main Street & Oak Avenue, Downtown',
          author: {
            id: 1,
            name: 'Sarah Johnson'
          },
          is_anonymous: false,
          upvotes: 24,
          downvotes: 2,
          views: 156,
          images: [
            'https://images.unsplash.com/photo-1546946426-bb4bb8b98db7?w=400',
            'https://images.unsplash.com/photo-1558618666-b6c7c3c8c5c4?w=400'
          ],
          comments: [
            {
              id: 1,
              content: 'Thank you for reporting this issue. Our maintenance team has been dispatched to assess the situation.',
              author: {
                id: 2,
                name: 'City Maintenance Team'
              },
              created_at: '2024-01-15T15:45:00Z',
              is_official: true
            },
            {
              id: 2,
              content: 'I\'ve noticed this too! It\'s been really dark walking through that area at night.',
              author: {
                id: 3,
                name: 'Mike Chen'
              },
              created_at: '2024-01-15T18:22:00Z',
              is_official: false
            }
          ]
        };
        
        setIssue(mockIssue);
      } catch (error) {
        toast.error('Failed to load issue details');
      } finally {
        setIsLoading(false);
      }
    };

    void loadIssueData();
  }, [id]);

  const handleVote = async (type: 'up' | 'down') => {
    if (!issue) return;
    
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 500));
      
      const newIssue = { ...issue };
      
      if (userVote === type) {
        // Remove vote
        if (type === 'up') newIssue.upvotes--;
        else newIssue.downvotes--;
        setUserVote(null);
      } else {
        // Add new vote, remove old vote if exists
        if (userVote === 'up') newIssue.upvotes--;
        if (userVote === 'down') newIssue.downvotes--;
        
        if (type === 'up') newIssue.upvotes++;
        else newIssue.downvotes++;
        setUserVote(type);
      }
      
      setIssue(newIssue);
      toast.success(`Vote ${userVote === type ? 'removed' : 'recorded'}!`);
    } catch (error) {
      toast.error('Failed to record vote');
    }
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim() || !issue) return;

    setIsSubmittingComment(true);
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const newCommentObj: Comment = {
        id: Date.now(),
        content: newComment,
        author: {
          id: 4,
          name: 'Current User'
        },
        created_at: new Date().toISOString(),
        is_official: false
      };
      
      setIssue(prev => prev ? {
        ...prev,
        comments: [...prev.comments, newCommentObj]
      } : null);
      
      setNewComment('');
      toast.success('Comment added successfully!');
    } catch (error) {
      toast.error('Failed to add comment');
    } finally {
      setIsSubmittingComment(false);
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

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'open': return <AlertTriangle className="w-4 h-4" />;
      case 'in_progress': return <Clock className="w-4 h-4" />;
      case 'resolved': return <CheckCircle className="w-4 h-4" />;
      case 'closed': return <XCircle className="w-4 h-4" />;
      default: return <AlertTriangle className="w-4 h-4" />;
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

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatRelativeTime = (dateString: string) => {
    const now = new Date();
    const date = new Date(dateString);
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
    
    if (diffInSeconds < 60) return 'Just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} minutes ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hours ago`;
    return `${Math.floor(diffInSeconds / 86400)} days ago`;
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50 flex items-center justify-center">
        <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-100">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="text-gray-600 mt-4 text-center">Loading issue details...</p>
        </div>
      </div>
    );
  }

  if (!issue) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50 flex items-center justify-center">
        <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-100 text-center">
          <XCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Issue Not Found</h2>
          <p className="text-gray-600 mb-6">The issue you're looking for doesn't exist or has been removed.</p>
          <button
            onClick={() => navigate('/dashboard')}
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl font-medium transition-colors duration-200"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <button
                onClick={() => navigate('/dashboard')}
                className="mr-4 p-2 rounded-lg hover:bg-gray-100 transition-colors duration-200"
              >
                <ArrowLeft className="w-5 h-5 text-gray-600" />
              </button>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Issue Details</h1>
                <p className="text-gray-600">#{issue.id}</p>
              </div>
            </div>
            
            {/* Action Buttons */}
            <div className="flex items-center space-x-3">
              <button className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors duration-200">
                <Share2 className="w-5 h-5" />
              </button>
              <button className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors duration-200">
                <Flag className="w-5 h-5" />
              </button>
              <button className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition-colors duration-200 flex items-center">
                <Edit className="w-4 h-4 mr-2" />
                Follow
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Issue Header */}
            <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-100">
              <div className="flex items-start justify-between mb-6">
                <div className="flex-1">
                  <h1 className="text-3xl font-bold text-gray-900 mb-4">{issue.title}</h1>
                  <div className="flex flex-wrap items-center gap-3 mb-4">
                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${getStatusColor(issue.status)}`}>
                      {getStatusIcon(issue.status)}
                      <span className="ml-2 capitalize">{issue.status.replace('_', ' ')}</span>
                    </span>
                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border capitalize ${getPriorityColor(issue.priority)}`}>
                      {issue.priority} Priority
                    </span>
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-gray-100 text-gray-800 border border-gray-200 capitalize">
                      {issue.category.replace('_', ' ')}
                    </span>
                  </div>
                  <div className="flex items-center text-sm text-gray-600 space-x-4">
                    <span className="flex items-center">
                      <User className="w-4 h-4 mr-1" />
                      {issue.is_anonymous ? 'Anonymous' : issue.author?.name}
                    </span>
                    <span className="flex items-center">
                      <Calendar className="w-4 h-4 mr-1" />
                      {formatDate(issue.created_at)}
                    </span>
                    <span className="flex items-center">
                      <Eye className="w-4 h-4 mr-1" />
                      {issue.views} views
                    </span>
                  </div>
                </div>
              </div>

              <div className="prose prose-gray max-w-none mb-6">
                <p className="text-gray-700 leading-relaxed">{issue.description}</p>
              </div>

              {/* Location */}
              <div className="bg-gray-50 rounded-xl p-4 mb-6">
                <div className="flex items-center text-gray-700">
                  <MapPin className="w-5 h-5 mr-2 text-red-500" />
                  <span className="font-medium">{issue.address}</span>
                </div>
                <p className="text-sm text-gray-600 mt-1">
                  Coordinates: {issue.latitude.toFixed(6)}, {issue.longitude.toFixed(6)}
                </p>
              </div>

              {/* Images */}
              {issue.images.length > 0 && (
                <div className="mb-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center">
                    <Camera className="w-5 h-5 mr-2" />
                    Photos
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {issue.images.map((image, index) => (
                      <div key={index} className="relative group">
                        <img
                          src={image}
                          alt={`View ${index + 1}`}
                          className="w-full h-64 object-cover rounded-xl border border-gray-200 group-hover:shadow-lg transition-shadow duration-200"
                        />
                        <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 rounded-xl transition-opacity duration-200"></div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Voting */}
              <div className="flex items-center justify-between pt-6 border-t border-gray-200">
                <div className="flex items-center space-x-4">
                  <button
                    onClick={() => handleVote('up')}
                    className={`flex items-center px-4 py-2 rounded-lg font-medium transition-colors duration-200 ${
                      userVote === 'up'
                        ? 'bg-green-100 text-green-700 border border-green-200'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    <ThumbsUp className="w-4 h-4 mr-2" />
                    {issue.upvotes}
                  </button>
                  <button
                    onClick={() => handleVote('down')}
                    className={`flex items-center px-4 py-2 rounded-lg font-medium transition-colors duration-200 ${
                      userVote === 'down'
                        ? 'bg-red-100 text-red-700 border border-red-200'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    <ThumbsDown className="w-4 h-4 mr-2" />
                    {issue.downvotes}
                  </button>
                </div>
                <span className="text-sm text-gray-500">
                  Last updated: {formatRelativeTime(issue.updated_at)}
                </span>
              </div>
            </div>

            {/* Comments Section */}
            <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-100">
              <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
                <MessageSquare className="w-5 h-5 mr-2" />
                Comments ({issue.comments.length})
              </h2>

              {/* Add Comment Form */}
              <form onSubmit={handleCommentSubmit} className="mb-8">
                <div className="flex gap-4">
                  <div className="flex-1">
                    <textarea
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      placeholder="Add a comment..."
                      rows={3}
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 resize-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={!newComment.trim() || isSubmittingComment}
                    className="px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200 flex items-center"
                  >
                    {isSubmittingComment ? (
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </form>

              {/* Comments List */}
              <div className="space-y-6">
                {issue.comments.map((comment) => (
                  <div key={comment.id} className="border-l-4 border-gray-200 pl-6">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center">
                        <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center mr-3">
                          <span className="text-sm font-medium text-gray-600">
                            {comment.author.name.charAt(0)}
                          </span>
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">
                            {comment.author.name}
                            {comment.is_official && (
                              <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
                                Official
                              </span>
                            )}
                          </p>
                          <p className="text-sm text-gray-500">{formatRelativeTime(comment.created_at)}</p>
                        </div>
                      </div>
                    </div>
                    <p className="text-gray-700 leading-relaxed">{comment.content}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Issue Stats */}
            <div className="bg-white rounded-2xl shadow-xl p-6 border border-gray-100">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Issue Statistics</h3>
              <div className="space-y-4">
                <div className="flex justify-between">
                  <span className="text-gray-600">Views</span>
                  <span className="font-medium text-gray-900">{issue.views}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Upvotes</span>
                  <span className="font-medium text-green-600">{issue.upvotes}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Comments</span>
                  <span className="font-medium text-gray-900">{issue.comments.length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Created</span>
                  <span className="font-medium text-gray-900">{formatRelativeTime(issue.created_at)}</span>
                </div>
              </div>
            </div>

            {/* Map Placeholder */}
            <div className="bg-white rounded-2xl shadow-xl p-6 border border-gray-100">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Location</h3>
              <div className="w-full h-48 bg-gray-200 rounded-xl flex items-center justify-center">
                <div className="text-center">
                  <MapPin className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                  <p className="text-gray-500 text-sm">Interactive map coming soon</p>
                </div>
              </div>
            </div>

            {/* Related Issues */}
            <div className="bg-white rounded-2xl shadow-xl p-6 border border-gray-100">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Related Issues</h3>
              <div className="space-y-3">
                <div className="p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors duration-200">
                  <p className="font-medium text-gray-900 text-sm">Pothole on Oak Street</p>
                  <p className="text-xs text-gray-500 mt-1">2 days ago • Road Maintenance</p>
                </div>
                <div className="p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors duration-200">
                  <p className="font-medium text-gray-900 text-sm">Traffic Light Malfunction</p>
                  <p className="text-xs text-gray-500 mt-1">5 days ago • Traffic</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default IssueDetails;

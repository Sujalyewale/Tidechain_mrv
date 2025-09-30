import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router";
import { CheckCircle, XCircle, Clock, Users, LogOut, Shield } from "lucide-react";
import ProjectManagementCard from "@/react-app/components/ProjectManagementCard";
import { api, auth } from "@/react-app/utils/api";
import { ProjectType, UserType, UpdateProjectType } from "@/shared/types";

export default function AdminDashboard() {
  const [projects, setProjects] = useState<ProjectType[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [user, setUser] = useState<UserType | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const currentUser = auth.getUser();
    if (!currentUser || currentUser.role !== 'admin') {
      navigate('/admin');
      return;
    }
    setUser(currentUser);
    loadProjects();
  }, [navigate]);

  const loadProjects = async () => {
    try {
      setIsLoading(true);
      const response = await api.getAllProjects();
      if (response.success && response.data) {
        setProjects(response.data);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load projects');
    } finally {
      setIsLoading(false);
    }
  };

  const updateProject = async (projectId: number, updates: UpdateProjectType) => {
    try {
      const response = await api.updateProject(projectId, updates);
      if (response.success) {
        setProjects(prev => prev.map(project => 
          project.id === projectId ? { ...project, ...updates } : project
        ));
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to update project');
    }
  };

  

  const handleLogout = () => {
    auth.logout();
    navigate('/');
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "pending":
        return <Clock className="text-yellow-500" size={20} />;
      case "verified":
        return <CheckCircle className="text-green-500" size={20} />;
      case "rejected":
        return <XCircle className="text-red-500" size={20} />;
      default:
        return <Clock className="text-gray-500" size={20} />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending":
        return "bg-yellow-100 text-yellow-800";
      case "verified":
        return "bg-green-100 text-green-800";
      case "rejected":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const pendingProjects = projects.filter(p => p.status === "pending");
  const verifiedProjects = projects.filter(p => p.status === "verified");
  const rejectedProjects = projects.filter(p => p.status === "rejected");

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-gray-900 text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <div className="w-8 h-8 bg-red-600 rounded-lg flex items-center justify-center mr-4">
                <Shield className="text-white" size={20} />
              </div>
              <Link to="/" className="text-2xl font-bold mr-8">
                TideChain Admin
              </Link>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-300">Welcome, {user?.name}</span>
              <button onClick={handleLogout} className="text-gray-400 hover:text-gray-200">
                <LogOut size={20} />
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {error && (
          <div className="mb-6 p-4 bg-red-100 border border-red-400 text-red-700 rounded">
            {error}
          </div>
        )}

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6 mb-8">
          <div className="bg-white p-6 rounded-lg shadow-sm">
            <div className="flex items-center">
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                <Clock className="text-blue-600" size={20} />
              </div>
              <div className="ml-4">
                <p className="text-2xl font-bold text-gray-900">{pendingProjects.length}</p>
                <p className="text-sm text-gray-600">Pending Reviews</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-sm">
            <div className="flex items-center">
              <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                <CheckCircle className="text-green-600" size={20} />
              </div>
              <div className="ml-4">
                <p className="text-2xl font-bold text-gray-900">{verifiedProjects.length}</p>
                <p className="text-sm text-gray-600">Approved Projects</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-sm">
            <div className="flex items-center">
              <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
                <XCircle className="text-red-600" size={20} />
              </div>
              <div className="ml-4">
                <p className="text-2xl font-bold text-gray-900">{rejectedProjects.length}</p>
                <p className="text-sm text-gray-600">Rejected Projects</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-sm">
            <div className="flex items-center">
              <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                <Users className="text-purple-600" size={20} />
              </div>
              <div className="ml-4">
                <p className="text-2xl font-bold text-gray-900">{projects.length}</p>
                <p className="text-sm text-gray-600">Total Projects</p>
              </div>
            </div>
          </div>
        </div>

        {/* Project Verification */}
        <div className="bg-white rounded-lg shadow-sm">
          <div className="p-6 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900">
              Project Verification Queue
            </h3>
          </div>

          <div className="p-6">
            {isLoading ? (
              <div className="flex justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600"></div>
              </div>
            ) : projects.length === 0 ? (
              <div className="text-center py-12">
                <Users className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-medium text-gray-900">No projects submitted yet</h3>
                <p className="mt-1 text-sm text-gray-500">Projects will appear here when NGOs submit them for verification.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {projects.map((project) => (
                  <ProjectManagementCard
                    key={project.id}
                    project={project}
                    onUpdate={updateProject}
                    getStatusIcon={getStatusIcon}
                    getStatusColor={getStatusColor}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

import { useEffect, useState, useRef } from "react";
import { Axios } from "../../lib/api";
import { IResponse, IUser } from "../../types";
import { useNavigate } from "react-router-dom";
import { Image } from "../../lib/helpers/image";
import { Camera, X, ChevronLeft, ChevronRight, Clock } from "lucide-react";
import { useOutletContext } from "react-router-dom";
import { IContext } from "../../types";

interface IStory {
  id: number;
  userId: number;
  picture: string;
  createdAt: number;
  expiresAt: number;
  user?: IUser;
}

interface IStoryGroup {
  user: IUser;
  stories: IStory[];
}

export const Stories = () => {
  const { user } = useOutletContext<IContext>();
  const navigate = useNavigate();
  const [storyGroups, setStoryGroups] = useState<IStoryGroup[]>([]);
  const [currentGroupIndex, setCurrentGroupIndex] = useState(0);
  const [currentStoryIndex, setCurrentStoryIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showViewer, setShowViewer] = useState(false);
  const [preview, setPreview] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchStories();
  }, []);

  const fetchStories = () => {
    setLoading(true);
    Axios.get<IResponse<IStoryGroup[]>>("/stories")
      .then((res) => {
        setStoryGroups(res.data.payload || []);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Error fetching stories:", err);
        setLoading(false);
      });
  };

  const handleStoryClick = (groupIndex: number, storyIndex: number) => {
    setCurrentGroupIndex(groupIndex);
    setCurrentStoryIndex(storyIndex);
    setShowViewer(true);
  };

  const nextStory = () => {
    const currentGroup = storyGroups[currentGroupIndex];
    if (currentStoryIndex < currentGroup.stories.length - 1) {
      setCurrentStoryIndex(currentStoryIndex + 1);
    } else if (currentGroupIndex < storyGroups.length - 1) {
      setCurrentGroupIndex(currentGroupIndex + 1);
      setCurrentStoryIndex(0);
    } else {
      setShowViewer(false);
    }
  };

  const prevStory = () => {
    if (currentStoryIndex > 0) {
      setCurrentStoryIndex(currentStoryIndex - 1);
    } else if (currentGroupIndex > 0) {
      setCurrentGroupIndex(currentGroupIndex - 1);
      const prevGroup = storyGroups[currentGroupIndex - 1];
      setCurrentStoryIndex(prevGroup.stories.length - 1);
    }
  };

  const handleFileSelect = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setPreview(URL.createObjectURL(file));
    }
  };

  const handleUpload = () => {
    if (!fileInputRef.current?.files) return;

    const file = fileInputRef.current.files[0];
    const form = new FormData();
    form.append("photo", file);

    Axios.post<IResponse<IStory>>("/stories", form)
      .then(() => {
        setPreview("");
        fileInputRef.current!.value = "";
        fetchStories();
      })
      .catch((err) => {
        console.error("Error uploading story:", err);
        alert("Failed to upload story");
      });
  };

  const getTimeRemaining = (expiresAt: number) => {
    const now = Math.floor(Date.now() / 1000);
    const remaining = expiresAt - now;
    const hours = Math.floor(remaining / 3600);
    const minutes = Math.floor((remaining % 3600) / 60);
    return `${hours}h ${minutes}m`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-16 h-16 border-4 border-purple-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-gray-300 font-semibold">Loading stories...</p>
        </div>
      </div>
    );
  }

  const currentGroup = storyGroups[currentGroupIndex];
  const currentStory = currentGroup?.stories[currentStoryIndex];

  return (
    <div className="min-h-screen bg-gray-900 page-container relative overflow-hidden">
      {/* Decorative Background */}
      <div className="absolute -top-40 -left-40 w-80 h-80 bg-gradient-to-br from-purple-500/20 to-pink-500/20 rounded-full blur-3xl animate-pulse"></div>
      <div className="absolute -bottom-40 -right-40 w-80 h-80 bg-gradient-to-br from-pink-500/20 to-purple-500/20 rounded-full blur-3xl animate-pulse delay-1000"></div>

      {/* Header */}
      <div className="content-container-wide space-block z-10 relative">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="p-4 bg-gradient-to-r from-purple-500/20 to-pink-500/20 rounded-2xl">
              <Camera className="w-10 h-10 text-purple-400" />
            </div>
            <div>
              <h1 className="text-3xl sm:text-4xl font-extrabold bg-gradient-to-r from-purple-400 via-pink-400 to-blue-400 bg-clip-text text-transparent">
                Stories
              </h1>
              <p className="text-gray-400 mt-1">Temporary posts that expire in 24 hours</p>
            </div>
          </div>

          {/* Create Story Button */}
          <button
            onClick={handleFileSelect}
            className="px-6 py-3 rounded-xl bg-gradient-to-r from-purple-500 to-pink-500 text-white font-semibold hover:shadow-lg hover:shadow-purple-500/50 transition-all duration-300 flex items-center gap-2"
          >
            <Camera className="w-5 h-5" />
            Create Story
          </button>
          <input
            type="file"
            accept="image/*"
            ref={fileInputRef}
            onChange={handleFileChange}
            className="hidden"
          />
        </div>
      </div>

      {/* Stories Grid */}
      <div className="content-container-wide grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-6 z-10 relative">
        {storyGroups.length === 0 ? (
          <div className="col-span-full bg-gray-800/90 backdrop-blur-xl rounded-3xl p-12 text-center border border-gray-700/50 shadow-xl">
            <Camera className="w-16 h-16 text-gray-600 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-300 mb-2">No stories yet</h2>
            <p className="text-gray-400">Create your first story or follow people to see theirs!</p>
          </div>
        ) : (
          storyGroups.map((group, groupIdx) => (
            <div
              key={group.user.id}
              onClick={() => handleStoryClick(groupIdx, 0)}
              className="relative group cursor-pointer bg-gray-800/90 backdrop-blur-xl rounded-2xl p-4 border border-gray-700/50 hover:border-purple-500/50 transition-all duration-300 hover:shadow-purple-500/30"
            >
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-r from-purple-500/50 to-pink-500/50 rounded-full blur-lg opacity-50 group-hover:opacity-70 transition-opacity"></div>
                <Image
                  src={group.user.picture}
                  className="relative w-20 h-20 rounded-full object-cover border-4 border-transparent bg-gradient-to-r from-purple-500 to-pink-500 bg-clip-border mx-auto mb-2"
                />
              </div>
              <p className="text-white text-sm font-semibold text-center truncate">
                {group.user.name}
              </p>
              <div className="flex items-center justify-center gap-1 mt-1">
                <Clock className="w-3 h-3 text-gray-400" />
                <span className="text-xs text-gray-400">
                  {group.stories.length} {group.stories.length === 1 ? "story" : "stories"}
                </span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Story Viewer */}
      {showViewer && currentStory && (
        <div className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center">
          <div className="relative w-full h-full max-w-2xl mx-auto">
            {/* Close Button */}
            <button
              onClick={() => setShowViewer(false)}
              className="absolute top-4 right-4 z-10 p-2 bg-gray-800/80 rounded-full hover:bg-gray-700 transition-colors"
            >
              <X className="w-6 h-6 text-white" />
            </button>

            {/* Navigation Buttons */}
            <button
              onClick={prevStory}
              className="absolute left-4 top-1/2 -translate-y-1/2 z-10 p-3 bg-gray-800/80 rounded-full hover:bg-gray-700 transition-colors"
            >
              <ChevronLeft className="w-6 h-6 text-white" />
            </button>
            <button
              onClick={nextStory}
              className="absolute right-4 top-1/2 -translate-y-1/2 z-10 p-3 bg-gray-800/80 rounded-full hover:bg-gray-700 transition-colors"
            >
              <ChevronRight className="w-6 h-6 text-white" />
            </button>

            {/* Story Image */}
            <img
              src={import.meta.env.VITE_BASE + currentStory.picture}
              alt="Story"
              className="w-full h-full object-contain"
            />

            {/* Story Info */}
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-6">
              <div className="flex items-center gap-3 mb-2">
                <Image
                  src={currentGroup.user.picture}
                  className="w-10 h-10 rounded-full object-cover border-2 border-purple-500/50"
                />
                <div>
                  <p className="text-white font-semibold">
                    {currentGroup.user.name} {currentGroup.user.surname}
                  </p>
                  <p className="text-gray-300 text-sm">
                    {new Date(currentStory.createdAt * 1000).toLocaleString()}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-300">
                <Clock className="w-4 h-4" />
                <span>Expires in {getTimeRemaining(currentStory.expiresAt)}</span>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="absolute top-0 left-0 right-0 h-1 bg-gray-800/50">
              <div
                className="h-full bg-gradient-to-r from-purple-500 to-pink-500 transition-all duration-1000"
                style={{
                  width: `${((currentStoryIndex + 1) / currentGroup.stories.length) * 100}%`,
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Upload Preview Modal */}
      {preview && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-gray-800 rounded-3xl p-8 max-w-md w-full border border-gray-700/50 shadow-2xl">
            <h2 className="text-2xl font-bold text-white mb-4 bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
              Create Story
            </h2>
            <img
              src={preview}
              alt="Preview"
              className="w-full h-64 object-cover rounded-xl mb-4"
            />
            <div className="flex gap-3">
              <button
                onClick={handleUpload}
                className="flex-1 py-3 rounded-xl bg-gradient-to-r from-purple-500 to-pink-500 text-white font-semibold shadow-lg shadow-purple-500/50 hover:shadow-purple-500/70 transition-all duration-300"
              >
                Upload Story
              </button>
              <button
                onClick={() => {
                  setPreview("");
                  fileInputRef.current!.value = "";
                }}
                className="flex-1 py-3 rounded-xl bg-gray-700 text-gray-300 font-semibold hover:bg-gray-600 transition-all duration-300"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};


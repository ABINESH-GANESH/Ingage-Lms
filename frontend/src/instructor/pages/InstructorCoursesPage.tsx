import React, { useState, useEffect } from 'react';
import { Plus, Edit3, Trash2, Eye, Layers, CheckCircle2, Clock, Upload } from 'lucide-react';
import axios from 'axios';
import { uploadCourseImage } from '../../services/cloudinaryService';
import { API_BASE_URL } from '../../utils/apiBase';

interface Course {
  id: string;
  _id?: string;
  title: string;
  category: string;
  categoryName?: string;
  level: string;
  price: number;
  published: boolean;
  totalEnrolled: number;
  thumbnail: string;
}

interface InstructorCoursesPageProps {
  onNavigate: (path: string, param?: string) => void;
}

export const InstructorCoursesPage: React.FC<InstructorCoursesPageProps> = ({
  onNavigate,
}) => {
  const [courses, setCourses] = useState<Course[]>([
    {
      id: '1',
      title: 'Full Stack JavaScript Mastery: React, Node.js & Cloud Architecture',
      category: 'Full Stack Development',
      level: 'All Levels',
      price: 799,
      published: true,
      totalEnrolled: 1240,
      thumbnail: 'https://images.unsplash.com/photo-1633356122544-f134324a6cee?w=800&auto=format&fit=crop&q=60',
    },
    {
      id: '2',
      title: 'Generative AI & LLM Application Development with LangChain & Gemini',
      category: 'Artificial Intelligence',
      level: 'Intermediate',
      price: 1199,
      published: true,
      totalEnrolled: 850,
      thumbnail: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=800&auto=format&fit=crop&q=60',
    },
    {
      id: '3',
      title: 'AWS Certified Solutions Architect & Cloud Engineering Bootcamp',
      category: 'Cloud Computing',
      level: 'Intermediate',
      price: 999,
      published: true,
      totalEnrolled: 760,
      thumbnail: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=800&auto=format&fit=crop&q=60',
    },
  ]);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [uploadingThumb, setUploadingThumb] = useState(false);
  const [thumbProgress, setThumbProgress] = useState(0);
  const [formData, setFormData] = useState({
    title: '',
    categoryName: 'Full Stack Development',
    level: 'Beginner',
    price: 499,
    description: '',
    thumbnail: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&auto=format&fit=crop&q=60',
  });

  const handleThumbnailUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingThumb(true);
      const res = await uploadCourseImage(file, (p) => setThumbProgress(p));
      if (res?.secure_url) {
        setFormData((prev) => ({ ...prev, thumbnail: res.secure_url }));
      }
    } catch (err) {
      console.error('Failed to upload thumbnail to Cloudinary:', err);
    } finally {
      setUploadingThumb(false);
    }
  };

  const apiBase = API_BASE_URL;

  useEffect(() => {
    const fetchCourses = async () => {
      try {
        const token = localStorage.getItem('ingage_token');
        const res = await axios.get(`${apiBase}/instructor/courses`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (res.data?.courses && res.data.courses.length > 0) {
          setCourses(res.data.courses);
        }
      } catch (err) {
        // Keep initial mock list for preview
      }
    };
    fetchCourses();
  }, [apiBase]);

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('ingage_token');
      const res = await axios.post(`${apiBase}/courses`, formData, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });

      if (res.data?.course) {
        setCourses([res.data.course, ...courses]);
      }
      setIsModalOpen(false);
    } catch (err) {
      // Local fallback
      const newCourse: Course = {
        id: String(Date.now()),
        title: formData.title,
        category: formData.categoryName,
        level: formData.level,
        price: Number(formData.price),
        published: true,
        totalEnrolled: 0,
        thumbnail: formData.thumbnail,
      };
      setCourses([newCourse, ...courses]);
      setIsModalOpen(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Title & Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 font-['Plus_Jakarta_Sans']">
            Course Management
          </h1>
          <p className="text-sm text-slate-500">
            Create, update curriculum, and manage pricing for your courses.
          </p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white font-semibold text-sm hover:bg-blue-700 transition shadow-md shadow-blue-600/20"
        >
          <Plus className="w-4 h-4" />
          <span>New Course</span>
        </button>
      </div>

      {/* Course Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {courses.map((course) => (
          <div
            key={course.id || course._id}
            className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-md transition flex flex-col"
          >
            <div className="relative aspect-video">
              <img
                src={course.thumbnail}
                alt={course.title}
                className="w-full h-full object-cover"
              />
              <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full text-xs font-semibold bg-white/95 text-slate-800 shadow-xs">
                ₹{course.price}
              </span>
            </div>

            <div className="p-5 flex-1 flex flex-col justify-between">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md">
                  {course.category || course.categoryName}
                </span>
                <h3 className="font-bold text-slate-900 text-base font-['Plus_Jakarta_Sans'] mt-2 line-clamp-2">
                  {course.title}
                </h3>
              </div>

              <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span>{course.totalEnrolled || 0} Students</span>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => onNavigate('/instructor/studio')}
                    className="flex items-center space-x-1 px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 font-semibold transition"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>Activity Studio</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* New Course Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl space-y-5 animate-in fade-in">
            <h2 className="text-xl font-bold text-slate-900 font-['Plus_Jakarta_Sans']">
              Create New Course
            </h2>

            <form onSubmit={handleCreateCourse} className="space-y-4 text-sm">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Course Title</label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g. Master React and TypeScript"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Category</label>
                  <select
                    value={formData.categoryName}
                    onChange={(e) => setFormData({ ...formData, categoryName: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-blue-500 bg-white"
                  >
                    <option>Full Stack Development</option>
                    <option>Artificial Intelligence</option>
                    <option>Cloud Computing</option>
                    <option>Data Science</option>
                    <option>Cybersecurity</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Price (₹)</label>
                  <input
                    type="number"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: Number(e.target.value) })}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Course Thumbnail (Cloudinary)</label>
                <div className="flex items-center gap-3">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleThumbnailUpload}
                    className="flex-1 text-xs text-slate-500 file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
                  />
                  {formData.thumbnail && (
                    <img
                      src={formData.thumbnail}
                      alt="Thumbnail preview"
                      className="w-12 h-10 object-cover rounded-lg border border-slate-200"
                    />
                  )}
                </div>
                {uploadingThumb && (
                  <p className="text-xs text-blue-600 mt-1 font-medium">
                    Uploading image to Cloudinary... {thumbProgress}%
                  </p>
                )}
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={3}
                  required
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Describe your course syllabus and learning outcomes..."
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex items-center justify-end space-x-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-slate-600 font-semibold hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700 transition"
                >
                  Publish Course
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};


import React, { useState } from 'react';
import {
  GraduationCap,
  Award,
  Users,
  Building2,
  CheckCircle2,
  Calendar,
  Sparkles,
  ArrowRight,
  BookOpen,
  Briefcase,
  ExternalLink,
} from 'lucide-react';
import { ScrollReveal } from '../components/ScrollReveal';

interface ProgramItem {
  id: string;
  title: string;
  category: string;
  duration: string;
  eligibility: string;
  coordinator: string;
  banner: string;
  description: string;
  learningOutcomes: string[];
  features: string[];
  link?: string;
}

interface ProgramsPageProps {
  onNavigate: (path: string, param?: string) => void;
  onShowToast?: (message: string, type?: 'success' | 'info' | 'error') => void;
}

export const ProgramsPage: React.FC<ProgramsPageProps> = ({ onNavigate, onShowToast }) => {
  const [selectedProgram, setSelectedProgram] = useState<ProgramItem | null>(null);

  const programs: ProgramItem[] = [
    {
      id: 'coe',
      title: 'Campus CoE – Center of Excellence',
      category: 'Institutional Partnership',
      duration: 'Full Academic Year',
      eligibility: 'Engineering, Technology & Polytechnic partner colleges',
      coordinator: 'Academic Engagement Cell, INGAGE EDUTECH',
      banner: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=1200&auto=format&fit=crop&q=80',
      description: 'An advanced technical incubator established within partner academic campuses. Bridges university curriculum with production-grade enterprise software development, modern DevOps pipelines, and emerging AI technologies.',
      learningOutcomes: [
        'Dedicated modern software lab infrastructure inside your institution',
        'Direct mentorship by active silicon valley and enterprise tech leaders',
        'Continuous semester-long project incubation with corporate sponsors',
      ],
      features: ['Hands-on Sandbox', 'Industry Mentorship', 'Corporate Badges'],
    },
    {
      id: 'google-certs',
      title: 'Google Career Certifications & Cloud Pathways',
      category: 'Global Industry Credential',
      duration: '12 Weeks (Intensive)',
      eligibility: 'Undergraduates, Graduates & Early-career tech professionals',
      coordinator: 'Google Cloud Training Division',
      banner: 'https://images.unsplash.com/photo-1573164713988-8665fc963095?w=1200&auto=format&fit=crop&q=80',
      description: 'Certified industry training pathway covering Google Cloud Architecture, Data Analytics, Cybersecurity, and Generative AI with official curriculum alignment and voucher access.',
      learningOutcomes: [
        'Complete preparation for Google Cloud Associate & Professional certifications',
        'Hundreds of hours of guided Qwiklabs and Cloud Shell sandboxes',
        'Digital credentials shareable directly to LinkedIn and employer portfolios',
      ],
      features: ['Official Curriculum', 'Qwiklabs Access', 'Verified Credential'],
      link: '/google-certified-career-programs/index.html',
    },
    {
      id: 'internships',
      title: 'Corporate Internships & Nationwide Hackathons',
      category: 'Experiential Learning',
      duration: '8 to 16 Weeks',
      eligibility: 'Pre-final & final year engineering and BCA/MCA students',
      coordinator: 'Corporate Relations & Placement Cell',
      banner: 'https://images.unsplash.com/photo-1531482615713-2afd69097998?w=1200&auto=format&fit=crop&q=80',
      description: 'Immersive, team-based sprint projects solving actual enterprise business challenges with weekly code reviews, technical standups, and direct hiring pathways.',
      learningOutcomes: [
        'Build and ship production-ready applications with modern git workflows',
        'Code reviews and 1-on-1 feedback from senior tech leads',
        'Guaranteed interview opportunities with hiring partners upon completion',
      ],
      features: ['Real Enterprise Sprints', 'Code Reviews', 'Hiring Pipeline'],
    },
    {
      id: 'fdp',
      title: 'Faculty Development Programs (FDP)',
      category: 'Academic Enablement',
      duration: '5 Days Workshop Series',
      eligibility: 'Higher education professors, assistant professors & HODs',
      coordinator: 'Dean of Academic Partnerships, INGAGE EDUTECH',
      banner: 'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?w=1200&auto=format&fit=crop&q=80',
      description: 'Empowers university faculty with emerging Generative AI pedagogies, modern full-stack development, and curriculum design that matches modern tech industry expectations.',
      learningOutcomes: [
        'Hands-on immersion with AI productivity tools and LLMs for teaching',
        'Industry-standard modern full-stack development practices',
        'Accredited FDP certificate recognized nationally',
      ],
      features: ['Accredited Certificate', 'Curriculum Kits', 'AI Tooling'],
    },
    {
      id: 'tech-training',
      title: 'Industry-Oriented Technical Training',
      category: 'Skill Accelerator',
      duration: '6 Months Comprehensive',
      eligibility: 'All students seeking transition into Software Engineering & Cloud roles',
      coordinator: 'Technical Training Council',
      banner: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=1200&auto=format&fit=crop&q=80',
      description: 'In-depth mastery tracks in Full Stack Web Development, Cloud Computing, Machine Learning, and Cybersecurity, designed from the ground up by industry experts.',
      learningOutcomes: [
        'Complete end-to-end full stack architecture skills',
        '10+ portfolio capstones deployed to production cloud environments',
        'System design and algorithmic interview mastery',
      ],
      features: ['Portfolio Capstones', 'System Design', 'Cloud Deployments'],
    },
    {
      id: 'placement-prep',
      title: 'Career Development & Placement Preparation',
      category: 'Career Acceleration',
      duration: '8 Weeks Intensive',
      eligibility: 'Students preparing for upcoming campus placement drives and interviews',
      coordinator: 'Placement & Career Advisory Cell',
      banner: 'https://images.unsplash.com/photo-1521737604893-d14cc237f11d?w=1200&auto=format&fit=crop&q=80',
      description: 'Comprehensive placement bootcamp featuring mock interviews, DSA problem solving, resume optimization, executive communications, and salary negotiation skills.',
      learningOutcomes: [
        'Mock coding interviews with engineers from top tech companies',
        'ATS-optimized resume review and portfolio polishing',
        'Soft skills, behavioral interview techniques, and case study mastery',
      ],
      features: ['Mock Interviews', 'ATS Resumes', 'Salary Negotiation'],
    },
  ];

  return (
    <div className="min-h-screen bg-[#F5F7FA] text-[#172B4D] py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-12">
        {/* Header Hero */}
        <ScrollReveal variant="blur-clear" duration={750} className="text-center max-w-3xl mx-auto space-y-4">
          <span className="px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-200">
            INGAGE EDUTECH Flagship Initiatives
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-[#142B4A] font-['Plus_Jakarta_Sans'] tracking-tight">
            Institutional & Career Programs
          </h1>
          <p className="text-base sm:text-lg text-slate-600 font-['Inter']">
            Accelerate your academic institution or personal career trajectory with government and industry-backed centers of excellence, global certifications, and corporate internships.
          </p>
        </ScrollReveal>

        {/* Programs Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {programs.map((prog, idx) => (
            <ScrollReveal key={prog.id} variant="scale-up" staggerIndex={idx % 3} staggerStep={95} duration={700} className="flex">
              <div
                className="w-full bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col group"
              >
              <div className="relative aspect-video overflow-hidden">
                <img
                  src={prog.banner}
                  alt={prog.title}
                  loading="eager"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <span className="absolute top-3 left-3 px-3 py-1 rounded-full text-xs font-bold bg-[#142B4A]/90 text-cyan-300 backdrop-blur-xs">
                  {prog.category}
                </span>
              </div>

              <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <h3 className="font-bold text-xl text-[#142B4A] font-['Plus_Jakarta_Sans'] group-hover:text-blue-600 transition">
                    {prog.title}
                  </h3>
                  <p className="text-slate-600 text-sm line-clamp-3 leading-relaxed">
                    {prog.description}
                  </p>
                </div>

                <div className="space-y-3 pt-4 border-t border-slate-100 text-xs text-slate-500">
                  <div className="flex items-center space-x-2">
                    <Calendar className="w-4 h-4 text-blue-600 shrink-0" />
                    <span>Duration: <strong className="text-slate-800">{prog.duration}</strong></span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Building2 className="w-4 h-4 text-blue-600 shrink-0" />
                    <span className="truncate">Coordinator: <strong className="text-slate-800">{prog.coordinator}</strong></span>
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    onClick={() => setSelectedProgram(prog)}
                    className="w-full flex items-center justify-center space-x-2 py-3 rounded-xl bg-blue-50 text-blue-700 font-semibold text-sm hover:bg-blue-600 hover:text-white transition shadow-xs"
                  >
                    <span>View Curriculum & Outcomes</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
              </div>
            </ScrollReveal>
          ))}
        </div>

        {/* Detailed Modal */}
        {selectedProgram && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
            <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto animate-in fade-in">
              <div className="relative rounded-2xl overflow-hidden aspect-video">
                <img
                  src={selectedProgram.banner}
                  alt={selectedProgram.title}
                  className="w-full h-full object-cover"
                />
                <span className="absolute top-4 left-4 px-3 py-1 rounded-full text-xs font-bold bg-[#142B4A]/90 text-cyan-300">
                  {selectedProgram.category}
                </span>
              </div>

              <div>
                <h2 className="text-2xl font-extrabold text-[#142B4A] font-['Plus_Jakarta_Sans']">
                  {selectedProgram.title}
                </h2>
                <p className="text-slate-600 text-sm mt-2 leading-relaxed">
                  {selectedProgram.description}
                </p>
              </div>

              <div className="space-y-3">
                <h4 className="font-bold text-slate-900 text-sm font-['Plus_Jakarta_Sans'] uppercase tracking-wider">
                  Key Learning Outcomes
                </h4>
                <div className="space-y-2">
                  {selectedProgram.learningOutcomes.map((outcome, idx) => (
                    <div key={idx} className="flex items-start space-x-3 text-sm text-slate-700">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{outcome}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-600">
                <div>
                  <strong>Eligibility:</strong> {selectedProgram.eligibility}
                </div>
                <div>
                  <strong>Duration:</strong> {selectedProgram.duration}
                </div>
                <div className="sm:col-span-2">
                  <strong>Program Coordinator:</strong> {selectedProgram.coordinator}
                </div>
              </div>

              <div className="flex items-center justify-end space-x-3 pt-3">
                <button
                  onClick={() => setSelectedProgram(null)}
                  className="px-5 py-2.5 rounded-xl text-slate-600 font-semibold text-sm hover:bg-slate-100"
                >
                  Close
                </button>
                {selectedProgram.link ? (
                  <a
                    href={selectedProgram.link}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center space-x-2 px-6 py-2.5 rounded-xl bg-blue-600 text-white font-semibold text-sm hover:bg-blue-700 transition"
                  >
                    <span>Launch Google Portal</span>
                    <ExternalLink className="w-4 h-4" />
                  </a>
                ) : (
                  <button
                    onClick={() => {
                      if (onShowToast) onShowToast('Enrollment request submitted for ' + selectedProgram.title, 'success');
                      setSelectedProgram(null);
                    }}
                    className="px-6 py-2.5 rounded-xl bg-blue-600 text-white font-semibold text-sm hover:bg-blue-700 transition"
                  >
                    Register / Enrol Now
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};


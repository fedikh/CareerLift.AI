import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ChevronRight,
  Sparkles,
  FileText,
  TrendingUp,
  MessageCircle,
  Cpu,
  BarChart3,
  TargetIcon,
  BookOpen,
  Briefcase,
  Target,
  Users,
  Search,
  ShieldCheck,
} from "lucide-react";

const AITools = () => {
  const navigate = useNavigate();
  const [hoveredCard, setHoveredCard] = useState(null);

  const tools = [
    {
      id: 1,
      title: "Resume Match with Jobs",
      description:
        "Find the perfect job matches for your skills and experience with AI-powered job matching technology.",
      icon: Search,
      path: "/member/cvtester",
      image: "../src/assets/images/analyse-cv.jpg",
      features: [
        "Job Matching Algorithm",
        "Skill-Based Recommendations",
        "Industry Insights",
        "Personalized Job Feed",
      ],
      stats: "95% Match Accuracy",
    },
    {
      id: 2,
      title: "Resume ATS Analyzer",
      description:
        "Optimize your resume for Applicant Tracking Systems with detailed analysis and improvement suggestions.",
      icon: ShieldCheck,
      path: "/member/atstester",
      image: "../src/assets/images/Atstest.png",
      features: [
        "ATS Compatibility Check",
        "Keyword Optimization",
        "Formatting Analysis",
        "Score Improvement",
      ],
      stats: "98% ATS Success Rate",
    },
    {
      id: 3,
      title: "Career Roadmap",
      description:
        "Create personalized career development plans with AI guidance tailored to your aspirations and market trends.",
      icon: TrendingUp,
      path: "/member/roadmapgenerater",
      image: "../src/assets/images/find-your-way.webp",
      features: [
        "Skill Development",
        "Career Pathing",
        "Market Insights",
        "Goal Tracking",
      ],
      stats: "10K+ Roadmaps",
    },
    {
      id: 4,
      title: "AI Interview Coach",
      description:
        "Practice realistic interviews with our AI simulator and receive instant feedback on your performance.",
      icon: MessageCircle,
      path: "/member/interview-ai",
      image: "../src/assets/images/ia_interview.jpg",
      features: [
        "Real-time Feedback",
        "Question Bank",
        "Performance Analytics",
        "Mock Interviews",
      ],
      stats: "98% Confidence Boost",
    },
  ];

  const features = [
    {
      icon: Cpu,
      title: "Advanced ML Algorithms",
      description:
        "Our neural networks analyze thousands of successful resumes and career paths to provide data-driven recommendations that boost your job search success rate",
    },
    {
      icon: BarChart3,
      title: "Performance Optimization",
      description:
        "Real-time performance tracking and personalized feedback help you identify strengths and areas for improvement, maximizing your interview success",
    },
    {
      icon: TargetIcon,
      title: "Skill Development Roadmap",
      description:
        "AI-powered skill gap analysis creates personalized learning paths to make you more competitive in today's job market",
    },
  ];

  const handleToolClick = (path) => {
    navigate(path);
  };

  return (
    <div className="min-h-screen bg-linear-gradient(135deg, #f5f7fa 0%, #e4eaf1 100%) overflow-hidden">
      {/* Animated Background Elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 rounded-full bg-gradient-to-br from-blue-600/10 to-transparent blur-3xl animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 rounded-full bg-gradient-to-tr from-indigo-600/10 to-transparent blur-3xl animate-pulse delay-1000"></div>
        <div
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full bg-gradient-to-r from-blue-600/5 to-indigo-600/5 blur-3xl animate-spin"
          style={{ animationDuration: "20s" }}
        ></div>
      </div>

      {/* Floating Particles */}
      <div className="fixed inset-0 pointer-events-none">
        {[...Array(15)].map((_, i) => (
          <div
            key={i}
            className="absolute w-1 h-1 bg-blue-400/20 rounded-full animate-bounce"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              animationDelay: `${Math.random() * 3}s`,
              animationDuration: `${2 + Math.random() * 2}s`,
            }}
          ></div>
        ))}
      </div>

      <div className="relative z-10 container mx-auto px-6 py-8">
        {/* Header Section */}
        <div className="text-center mb-12 relative">
          <h1 className="text-5xl md:text-6xl font-black mb-6 bg-gradient-to-r from-gray-900 via-blue-800 to-indigo-800 bg-clip-text text-transparent leading-tight">
            AI-Powered Career Suite
          </h1>

          <p className="text-xl text-slate-600 max-w-3xl mx-auto mb-8 leading-relaxed">
            Transform your career trajectory with revolutionary artificial
            intelligence tools designed for the digital age professionals
          </p>

          {/* Animated Dots */}
          <div className="flex justify-center gap-2 mb-8">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="w-2 h-2 rounded-full bg-gradient-to-r from-blue-500 to-indigo-500 animate-pulse"
                style={{ animationDelay: `${i * 0.2}s` }}
              ></div>
            ))}
          </div>
        </div>

        {/* Tools Grid - Updated to 4 columns */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-16">
          {tools.map((tool) => {
            const IconComponent = tool.icon;
            return (
              <div
                key={tool.id}
                className="group relative cursor-pointer"
                onMouseEnter={() => setHoveredCard(tool.id)}
                onMouseLeave={() => setHoveredCard(null)}
                onClick={() => handleToolClick(tool.path)}
              >
                {/* Card Container - Fixed height */}
                <div className="relative h-[520px] bg-white/80 backdrop-blur-xl border border-slate-200/60 rounded-2xl overflow-hidden transition-all duration-500 hover:scale-[1.02] hover:border-blue-300/60 hover:shadow-2xl hover:shadow-blue-500/10">
                  {/* Gradient Border Effect */}
                  <div className="absolute inset-0 bg-gradient-to-r from-blue-600/10 via-transparent to-indigo-600/10 opacity-0 group-hover:opacity-100 transition-opacity duration-500 rounded-2xl"></div>

                  {/* Image Section - Fixed height */}
                  <div className="relative h-40 overflow-hidden">
                    <img
                      src={tool.image}
                      alt={tool.title}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-900/50 via-slate-900/20 to-transparent"></div>

                    {/* Floating Icon */}
                    <div className="absolute top-4 right-4 w-12 h-12 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/25 group-hover:rotate-6 transition-transform duration-300">
                      <IconComponent className="w-6 h-6 text-white" />
                    </div>

                    {/* Stats Badge */}
                    <div className="absolute bottom-4 left-4 bg-black/60 backdrop-blur-sm rounded-lg px-3 py-1 border border-blue-400/30">
                      <span className="text-sm font-semibold text-blue-300">
                        {tool.stats}
                      </span>
                    </div>
                  </div>

                  {/* Content Section - Fixed height with flex column */}
                  <div className="p-6 flex flex-col h-[calc(520px-160px)]">
                    <div className="mb-4">
                      <h3 className="text-2xl font-bold text-gray-900 mb-3 group-hover:text-blue-700 transition-colors">
                        {tool.title}
                      </h3>
                      <p className="text-slate-600 leading-relaxed text-sm">
                        {tool.description}
                      </p>
                    </div>

                    {/* Features List */}
                    <div className="flex-1 mb-4">
                      <h4 className="text-sm font-semibold text-slate-700 mb-3 uppercase tracking-wider">
                        Key Features
                      </h4>
                      <div className="space-y-2">
                        {tool.features.map((feature, idx) => (
                          <div
                            key={idx}
                            className="flex items-center gap-2 text-sm text-slate-600 hover:text-blue-600 transition-colors"
                          >
                            <div className="w-1.5 h-1.5 rounded-full bg-gradient-to-r from-blue-500 to-indigo-500"></div>
                            <span>{feature}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Action Button - Fixed margin */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation(); // Prevent double navigation
                        handleToolClick(tool.path);
                      }}
                      className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold py-3 px-6 rounded-xl transition-all duration-300 flex items-center justify-center gap-2 group-hover:shadow-lg group-hover:shadow-blue-500/25 hover:scale-[1.02] mt-auto"
                    >
                      <span>Launch Tool</span>
                      <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                    </button>
                  </div>

                  {/* Hover Glow Effect */}
                  <div
                    className={`absolute inset-0 bg-gradient-to-r from-blue-600/5 to-indigo-600/5 rounded-2xl transition-opacity duration-500 pointer-events-none ${
                      hoveredCard === tool.id ? "opacity-100" : "opacity-0"
                    }`}
                  ></div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Features Section - Updated Content */}
        <div className="relative mb-16 mt-30">
          <div className="text-center mb-12">
            <h2 className="text-4xl md:text-5xl font-bold mb-6 bg-gradient-to-r from-gray-900 to-slate-700 bg-clip-text text-transparent">
              Powered by Advanced AI Technology
            </h2>
            <p className="text-slate-600 text-lg max-w-2xl mx-auto">
              Our machine learning algorithms analyze market trends and
              successful career paths to give you a competitive edge
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {features.map((feature, index) => {
              const IconComponent = feature.icon;
              return (
                <div
                  key={index}
                  className="group relative bg-white/70 backdrop-blur-xl border border-slate-200/60 rounded-2xl p-8 text-center hover:border-blue-300/60 transition-all duration-500 hover:scale-105"
                >
                  <div className="w-16 h-16 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-6 group-hover:rotate-6 transition-transform duration-300 shadow-lg shadow-blue-500/25">
                    <IconComponent className="w-8 h-8 text-white" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 mb-4 group-hover:text-blue-700 transition-colors">
                    {feature.title}
                  </h3>
                  <p className="text-slate-600 leading-relaxed text-sm">
                    {feature.description}
                  </p>

                  {/* Hover Glow */}
                  <div className="absolute inset-0 bg-gradient-to-r from-blue-600/5 to-indigo-600/5 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"></div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Benefits Section */}
        <div className="bg-gradient-to-r from-blue-600/5 to-indigo-600/5 rounded-3xl p-8 mb-16 border border-blue-200/30">
          <div className="text-center mb-8">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Boost Your Job Search Success
            </h2>
            <p className="text-slate-600 max-w-2xl mx-auto">
              Our AI tools are designed to give you the competitive advantage in
              today's job market
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { icon: Briefcase, text: "Increase interview calls by 3x" },
              { icon: Target, text: "Match with ideal job opportunities" },
              { icon: BookOpen, text: "Identify and close skill gaps" },
              { icon: Users, text: "Stand out from other candidates" },
            ].map((item, index) => {
              const IconComponent = item.icon;
              return (
                <div
                  key={index}
                  className="text-center p-6 bg-white/80 rounded-2xl border border-slate-200/60"
                >
                  <div className="w-12 h-12 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-xl flex items-center justify-center mx-auto mb-4">
                    <IconComponent className="w-6 h-6 text-white" />
                  </div>
                  <p className="text-sm font-medium text-slate-700">
                    {item.text}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AITools;

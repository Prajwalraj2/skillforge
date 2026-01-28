/**
 * Home.tsx - Landing Page
 * 
 * The public landing page that visitors see first.
 * Showcases the platform value proposition and
 * encourages users to sign up.
 */

import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { ROUTES } from '@/config/constants';

export function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* Navigation */}
      <nav className="container mx-auto px-4 py-6 flex items-center justify-between">
        <Link to="/" className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-400">
          SkillForge
        </Link>
        
        <div className="flex items-center gap-4">
          <ThemeToggle />
          <Link to={ROUTES.LOGIN}>
            <Button variant="ghost" className="text-white hover:text-white hover:bg-white/10">
              Log in
            </Button>
          </Link>
          <Link to={ROUTES.REGISTER}>
            <Button className="bg-indigo-600 hover:bg-indigo-700">
              Get Started
            </Button>
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="container mx-auto px-4 py-24 text-center">
        <h1 className="text-5xl md:text-7xl font-bold text-white mb-6">
          Build Real Experience.
          <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400">
            Land Real Jobs.
          </span>
        </h1>
        
        <p className="text-xl text-slate-300 max-w-2xl mx-auto mb-12">
          Connect with companies offering real-world projects. Build your portfolio 
          with meaningful work experience that employers actually value.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link to={ROUTES.REGISTER}>
            <Button size="lg" className="bg-indigo-600 hover:bg-indigo-700 text-lg px-8 py-6">
              Start Building Your Portfolio
            </Button>
          </Link>
          <Link to={ROUTES.REGISTER + '?role=provider'}>
            <Button size="lg" variant="outline" className="text-lg px-8 py-6 border-white/20 text-white hover:bg-white/10">
              Post a Project
            </Button>
          </Link>
        </div>
      </section>

      {/* Features Section */}
      <section className="container mx-auto px-4 py-24">
        <h2 className="text-3xl font-bold text-white text-center mb-16">
          How It Works
        </h2>
        
        <div className="grid md:grid-cols-3 gap-8">
          {/* For Seekers */}
          <div className="bg-white/5 backdrop-blur-sm rounded-2xl p-8 border border-white/10">
            <div className="w-12 h-12 bg-indigo-600 rounded-lg flex items-center justify-center mb-6">
              <span className="text-2xl">🎯</span>
            </div>
            <h3 className="text-xl font-semibold text-white mb-3">
              Find Real Projects
            </h3>
            <p className="text-slate-400">
              Browse projects from real companies looking for talented individuals 
              to help with meaningful work.
            </p>
          </div>

          {/* Build Portfolio */}
          <div className="bg-white/5 backdrop-blur-sm rounded-2xl p-8 border border-white/10">
            <div className="w-12 h-12 bg-purple-600 rounded-lg flex items-center justify-center mb-6">
              <span className="text-2xl">🚀</span>
            </div>
            <h3 className="text-xl font-semibold text-white mb-3">
              Build Your Portfolio
            </h3>
            <p className="text-slate-400">
              Complete projects, get feedback, and showcase real work experience 
              that sets you apart from other candidates.
            </p>
          </div>

          {/* Get Hired */}
          <div className="bg-white/5 backdrop-blur-sm rounded-2xl p-8 border border-white/10">
            <div className="w-12 h-12 bg-pink-600 rounded-lg flex items-center justify-center mb-6">
              <span className="text-2xl">💼</span>
            </div>
            <h3 className="text-xl font-semibold text-white mb-3">
              Get Hired
            </h3>
            <p className="text-slate-400">
              Stand out with a portfolio of real projects. Companies love candidates 
              who can demonstrate their skills.
            </p>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="container mx-auto px-4 py-24 text-center">
        <div className="bg-gradient-to-r from-indigo-600 to-purple-600 rounded-3xl p-12">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
            Ready to Start Building?
          </h2>
          <p className="text-indigo-100 text-lg mb-8 max-w-xl mx-auto">
            Join thousands of seekers and companies already using SkillForge 
            to connect, collaborate, and grow.
          </p>
          <Link to={ROUTES.REGISTER}>
            <Button size="lg" className="bg-white text-indigo-600 hover:bg-slate-100 text-lg px-8 py-6">
              Get Started for Free
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="container mx-auto px-4 py-8 border-t border-white/10">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-slate-500">
            © 2024 SkillForge. All rights reserved.
          </p>
          <div className="flex gap-6">
            <a href="#" className="text-slate-400 hover:text-white transition-colors">
              Privacy
            </a>
            <a href="#" className="text-slate-400 hover:text-white transition-colors">
              Terms
            </a>
            <a href="#" className="text-slate-400 hover:text-white transition-colors">
              Contact
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}



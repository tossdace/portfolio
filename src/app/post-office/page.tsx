import { Metadata } from 'next';
import { site, profile, contactActions } from '@/data/portfolio';
import Link from 'next/link';
import { ArrowLeft, Mail, GitBranch, Link as LinkIcon, ChessRook, FileText, Download, ExternalLink } from 'lucide-react';

export const metadata: Metadata = {
  title: `Contact & Resume | ${site.title}`,
  description: 'Get in touch with Dhyan Ajay — email, GitHub, LinkedIn, Chess.com, and resume.',
};

export default function PostOfficePage() {
  return (
    <div className="building-page post-office-page">
      <header className="building-header">
        <Link href="/" className="back-link" aria-label="Return to town">
          <ArrowLeft className="size-4" aria-hidden="true" />
          Return to Town
        </Link>
        <div className="building-title">
          <h1>Post Office</h1>
          <p className="building-subtitle">Contact & Resume</p>
        </div>
      </header>
      <div className="building-banner" role="img" aria-label="Pixel-art interior of the post office" style={{ backgroundImage: "url(/game/interiors/post-office.webp)" }} />


      <main className="building-content">
        <section className="exhibit exhibit-contact">
          <h2>Send a Letter</h2>
          <div className="contact-grid">
            {contactActions.map((action) => (
              <a
                key={action.label}
                href={action.href || '#'}
                target={action.href?.startsWith('http') ? '_blank' : undefined}
                rel={action.href?.startsWith('http') ? 'noopener noreferrer' : undefined}
                className="contact-card"
              >
                {action.label === 'Email' && <Mail className="size-5" aria-hidden="true" />}
                {action.label === 'GitHub' && <GitBranch className="size-5" aria-hidden="true" />}
                {action.label === 'LinkedIn' && <LinkIcon className="size-5" aria-hidden="true" />}
                {action.label === 'Chess.com' && <ChessRook className="size-5" aria-hidden="true" />}
                <span>{action.label}</span>
                <small>{action.value}</small>
              </a>
            ))}
          </div>
        </section>

        <section className="exhibit exhibit-resume">
          <h2>Resume</h2>
          <div className="resume-card">
            <div className="resume-info">
              <FileText className="size-8" aria-hidden="true" />
              <div>
                <h3>Resume (PDF)</h3>
                <p>Download my current resume</p>
              </div>
            </div>
            <a
              href="/resume.pdf"
              download
              className="resume-download"
            >
              <Download className="size-4" aria-hidden="true" />
              Download
              <ExternalLink className="size-4" aria-hidden="true" />
            </a>
          </div>
        </section>
      </main>

      <footer className="building-footer">
        <p>© {new Date().getFullYear()} {site.title}</p>
      </footer>
    </div>
  );
}
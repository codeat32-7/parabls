'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  FileText,
  Share2,
  Download,
  Edit2,
  Plus,
  Save,
  X,
  Sparkles,
  Eye,
  Globe,
  Mail,
  MapPin,
  Briefcase,
  GraduationCap,
  Code
} from 'lucide-react';

// Mock resume data
const mockResume = {
  fullName: 'John Doe',
  email: 'john.doe@email.com',
  location: 'Bangalore, India',
  summary: 'Experienced software engineer with 7+ years building scalable backend systems. Specialized in payment infrastructure, distributed systems, and API design. Passionate about solving complex technical challenges and mentoring junior developers.',
  experience: [
    {
      id: '1',
      company: 'TCS',
      title: 'Senior Software Engineer',
      location: 'Bangalore, India',
      startDate: '2021',
      endDate: 'Present',
      current: true,
      bullets: [
        'Led migration of payment processing system serving 10M+ transactions daily',
        'Reduced API latency by 40% through database optimization and caching strategies',
        'Mentored team of 5 junior developers, conducting code reviews and knowledge sharing sessions',
      ],
    },
    {
      id: '2',
      company: 'Infosys',
      title: 'Software Engineer',
      location: 'Chennai, India',
      startDate: '2017',
      endDate: '2021',
      current: false,
      bullets: [
        'Built RESTful APIs for enterprise clients using Python and FastAPI',
        'Implemented CI/CD pipelines reducing deployment time by 60%',
        'Collaborated with cross-functional teams to deliver features on schedule',
      ],
    },
  ],
  education: [
    {
      id: '1',
      institution: 'Anna University',
      degree: 'B.Tech',
      field: 'Computer Science',
      graduationYear: 2017,
    },
  ],
  skills: {
    technical: ['Python', 'TypeScript', 'Go', 'PostgreSQL', 'Redis', 'AWS'],
    tools: ['Docker', 'Kubernetes', 'Git', 'Jenkins', 'Terraform'],
    soft: ['Team Leadership', 'Technical Writing', 'Mentoring'],
  },
  isPublic: true,
  publicSlug: 'john-doe-xyz123',
};

export default function ResumePage() {
  const [resume, setResume] = useState(mockResume);
  const [editingSection, setEditingSection] = useState<string | null>(null);
  const [editedSummary, setEditedSummary] = useState(resume.summary);

  const publicUrl = `${typeof window !== 'undefined' ? window.location.origin : ''}/r/${resume.publicSlug}`;

  const handleSaveSummary = () => {
    setResume({ ...resume, summary: editedSummary });
    setEditingSection(null);
  };

  const handleExportPDF = () => {
    window.print();
  };

  return (
    <div className="max-w-4xl space-y-6">
      {/* Action Bar */}
      <div className="no-print flex items-center justify-between">
        <div className="flex items-center gap-2">
          {resume.isPublic && (
            <Badge variant="outline" className="gap-1">
              <Globe className="h-3 w-3" />
              Public
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm">
            <Eye className="mr-2 h-4 w-4" />
            Preview
          </Button>
          <Button variant="outline" size="sm" onClick={handleExportPDF}>
            <Download className="mr-2 h-4 w-4" />
            Export PDF
          </Button>
          <Button size="sm">
            <Share2 className="mr-2 h-4 w-4" />
            Share Link
          </Button>
        </div>
      </div>

      {/* Public Link */}
      {resume.isPublic && (
        <Card className="no-print bg-muted/50">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">Public Profile Link</p>
                <p className="text-sm text-muted-foreground font-mono">{publicUrl}</p>
              </div>
              <Button variant="outline" size="sm" onClick={() => navigator.clipboard.writeText(publicUrl)}>
                Copy Link
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Resume Content */}
      <Card id="resume-content">
        <CardContent className="p-8">
          {/* Header */}
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold mb-2">{resume.fullName}</h1>
            <div className="flex items-center justify-center gap-4 text-muted-foreground">
              <span className="flex items-center gap-1">
                <Mail className="h-4 w-4" />
                {resume.email}
              </span>
              <span className="flex items-center gap-1">
                <MapPin className="h-4 w-4" />
                {resume.location}
              </span>
            </div>
          </div>

          <Separator className="my-6" />

          {/* Summary */}
          <section className="mb-8">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Summary
              </h2>
              {editingSection !== 'summary' ? (
                <Button variant="ghost" size="sm" onClick={() => setEditingSection('summary')}>
                  <Edit2 className="h-4 w-4" />
                </Button>
              ) : (
                <div className="flex gap-2">
                  <Button variant="ghost" size="sm" onClick={() => setEditingSection(null)}>
                    <X className="h-4 w-4" />
                  </Button>
                  <Button size="sm" onClick={handleSaveSummary}>
                    <Save className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </div>
            {editingSection === 'summary' ? (
              <div className="space-y-2">
                <Textarea
                  value={editedSummary}
                  onChange={(e) => setEditedSummary(e.target.value)}
                  rows={4}
                  className="resize-none"
                />
                <Button variant="outline" size="sm" className="gap-1">
                  <Sparkles className="h-3 w-3" />
                  AI Improve
                </Button>
              </div>
            ) : (
              <p className="text-muted-foreground">{resume.summary}</p>
            )}
          </section>

          <Separator className="my-6" />

          {/* Experience */}
          <section className="mb-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <Briefcase className="h-5 w-5" />
                Experience
              </h2>
              <Button variant="ghost" size="sm">
                <Plus className="h-4 w-4 mr-1" />
                Add
              </Button>
            </div>
            <div className="space-y-6">
              {resume.experience.map((exp) => (
                <div key={exp.id} className="group">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-medium">{exp.title}</h3>
                      <p className="text-muted-foreground">
                        {exp.company} • {exp.location}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {exp.startDate} - {exp.current ? 'Present' : exp.endDate}
                      </p>
                    </div>
                    <Button variant="ghost" size="sm" className="opacity-0 group-hover:opacity-100">
                      <Edit2 className="h-4 w-4" />
                    </Button>
                  </div>
                  <ul className="mt-2 space-y-1">
                    {exp.bullets.map((bullet, idx) => (
                      <li key={idx} className="text-sm text-muted-foreground flex gap-2">
                        <span className="text-primary">•</span>
                        {bullet}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          <Separator className="my-6" />

          {/* Education */}
          <section className="mb-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <GraduationCap className="h-5 w-5" />
                Education
              </h2>
              <Button variant="ghost" size="sm">
                <Plus className="h-4 w-4 mr-1" />
                Add
              </Button>
            </div>
            <div className="space-y-4">
              {resume.education.map((edu) => (
                <div key={edu.id} className="group flex items-start justify-between">
                  <div>
                    <h3 className="font-medium">{edu.degree} in {edu.field}</h3>
                    <p className="text-muted-foreground">{edu.institution}</p>
                    <p className="text-sm text-muted-foreground">{edu.graduationYear}</p>
                  </div>
                  <Button variant="ghost" size="sm" className="opacity-0 group-hover:opacity-100">
                    <Edit2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          </section>

          <Separator className="my-6" />

          {/* Skills */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <Code className="h-5 w-5" />
                Skills
              </h2>
              <Button variant="ghost" size="sm">
                <Edit2 className="h-4 w-4" />
              </Button>
            </div>
            <div className="space-y-3">
              <div>
                <p className="text-sm font-medium mb-2">Technical</p>
                <div className="flex flex-wrap gap-2">
                  {resume.skills.technical.map((skill) => (
                    <Badge key={skill} variant="secondary">{skill}</Badge>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-sm font-medium mb-2">Tools & Platforms</p>
                <div className="flex flex-wrap gap-2">
                  {resume.skills.tools.map((skill) => (
                    <Badge key={skill} variant="outline">{skill}</Badge>
                  ))}
                </div>
              </div>
            </div>
          </section>
        </CardContent>
      </Card>
    </div>
  );
}

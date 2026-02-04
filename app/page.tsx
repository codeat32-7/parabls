import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { 
  Compass, 
  MessageSquare, 
  Briefcase, 
  Send, 
  FileText,
  ArrowRight,
  Sparkles,
  Target,
  Clock
} from 'lucide-react';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/30">
      {/* Header */}
      <header className="container flex h-16 items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary">
            <Compass className="h-5 w-5 text-primary-foreground" />
          </div>
          <span className="text-xl font-semibold">ScoutOne</span>
        </div>
        <div className="flex items-center gap-4">
          <Button variant="ghost" asChild>
            <Link href="/jobs">Sign In</Link>
          </Button>
          <Button asChild>
            <Link href="/onboarding">Get Started</Link>
          </Button>
        </div>
      </header>

      {/* Hero */}
      <section className="container py-24 text-center">
        <div className="mx-auto max-w-3xl space-y-6">
          <h1 className="text-5xl font-bold tracking-tight">
            Jobs found for you,
            <br />
            <span className="text-primary">not searched by you</span>
          </h1>
          <p className="text-xl text-muted-foreground">
            ScoutOne is your AI job scout. Tell us about yourself through a simple conversation,
            and we&apos;ll find opportunities that actually match who you are.
          </p>
          <div className="flex items-center justify-center gap-4 pt-4">
            <Button size="lg" asChild>
              <Link href="/onboarding">
                Start Conversation
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href="/jobs">View Demo</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="container py-16">
        <h2 className="text-3xl font-bold text-center mb-12">How ScoutOne Works</h2>
        <div className="grid md:grid-cols-4 gap-6">
          <Card>
            <CardContent className="pt-6">
              <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                <MessageSquare className="h-6 w-6 text-primary" />
              </div>
              <h3 className="font-semibold mb-2">1. Have a Chat</h3>
              <p className="text-sm text-muted-foreground">
                Tell us about your experience, skills, and what you&apos;re looking for — through a friendly conversation, not boring forms.
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                <Target className="h-6 w-6 text-primary" />
              </div>
              <h3 className="font-semibold mb-2">2. AI Finds Jobs</h3>
              <p className="text-sm text-muted-foreground">
                We scan career pages of companies you care about and find roles that actually match your profile.
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                <Sparkles className="h-6 w-6 text-primary" />
              </div>
              <h3 className="font-semibold mb-2">3. Smart Fit Scores</h3>
              <p className="text-sm text-muted-foreground">
                Every job comes with an AI analysis telling you exactly why it&apos;s a good fit — or not.
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                <Send className="h-6 w-6 text-primary" />
              </div>
              <h3 className="font-semibold mb-2">4. Easy Outreach</h3>
              <p className="text-sm text-muted-foreground">
                Find the right contact, get a personalized email draft, and track everything in one place.
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Features */}
      <section className="container py-16">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <div>
            <h2 className="text-3xl font-bold mb-6">
              Your time is valuable.
              <br />
              Stop wasting it on job boards.
            </h2>
            <div className="space-y-4">
              <div className="flex gap-4">
                <div className="h-10 w-10 rounded-lg bg-green-100 flex items-center justify-center shrink-0">
                  <Clock className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <h3 className="font-semibold">Save hours every week</h3>
                  <p className="text-sm text-muted-foreground">
                    No more scrolling through hundreds of irrelevant listings.
                  </p>
                </div>
              </div>
              <div className="flex gap-4">
                <div className="h-10 w-10 rounded-lg bg-blue-100 flex items-center justify-center shrink-0">
                  <FileText className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="font-semibold">Living resume</h3>
                  <p className="text-sm text-muted-foreground">
                    Your profile evolves as you do. Share a link, not a PDF.
                  </p>
                </div>
              </div>
              <div className="flex gap-4">
                <div className="h-10 w-10 rounded-lg bg-purple-100 flex items-center justify-center shrink-0">
                  <Briefcase className="h-5 w-5 text-purple-600" />
                </div>
                <div>
                  <h3 className="font-semibold">Transparent AI</h3>
                  <p className="text-sm text-muted-foreground">
                    We show our work. Every recommendation comes with reasoning.
                  </p>
                </div>
              </div>
            </div>
          </div>
          <div className="bg-muted rounded-2xl p-8">
            <div className="bg-background rounded-xl p-6 shadow-lg">
              <div className="flex items-center gap-3 mb-4">
                <div className="h-10 w-10 rounded-full bg-green-100 flex items-center justify-center">
                  <span className="text-lg">🎯</span>
                </div>
                <div>
                  <p className="font-semibold">Strong Fit</p>
                  <p className="text-sm text-muted-foreground">Senior Engineer at Stripe</p>
                </div>
              </div>
              <p className="text-sm text-muted-foreground mb-4">
                &ldquo;Your payments experience directly matches. You exceed the 5-year requirement. 
                Only gap: no Go experience, but your Rust background translates.&rdquo;
              </p>
              <div className="flex gap-2">
                <Button size="sm">Shortlist</Button>
                <Button size="sm" variant="outline">View Details</Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="container py-24">
        <Card className="bg-primary text-primary-foreground">
          <CardContent className="py-12 text-center">
            <h2 className="text-3xl font-bold mb-4">
              Ready to let AI do the job hunting?
            </h2>
            <p className="text-lg mb-8 opacity-90">
              Start with a 5-minute conversation. No credit card required.
            </p>
            <Button size="lg" variant="secondary" asChild>
              <Link href="/onboarding">
                Get Started Free
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </section>

      {/* Footer */}
      <footer className="container py-8 border-t">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Compass className="h-5 w-5" />
            <span className="font-semibold">ScoutOne</span>
          </div>
          <p className="text-sm text-muted-foreground">
            Built with care. Your data stays yours.
          </p>
        </div>
      </footer>
    </div>
  );
}

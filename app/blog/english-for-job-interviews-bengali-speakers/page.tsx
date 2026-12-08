import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import Navbar from "@/app/componets/Navbar";
import Footer from "@/app/componets/Footer";
import { blogPosts } from "@/lib/blogPosts";

const post = blogPosts.find((p) => p.slug === "english-for-job-interviews-bengali-speakers")!;
const url = `https://www.ancraze.com/blog/${post.slug}`;
const headline =
  "English for Job Interviews: Common Questions and Easy Answers for Bengali Speakers";
const WHATSAPP_URL = `https://wa.me/919382452699?text=${encodeURIComponent(
  "Hello Ancraze Team! I am interested in enrolling in your Spoken English Course. Please guide me."
)}`;

export const metadata: Metadata = {
  title: post.title,
  description: post.description,
  alternates: { canonical: `/blog/${post.slug}` },
  openGraph: {
    type: "article",
    title: `${post.title} | Ancraze`,
    description: post.description,
    url,
    siteName: "Ancraze English Academy",
    publishedTime: post.date,
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "BlogPosting",
  headline: post.title,
  description: post.description,
  datePublished: post.date,
  inLanguage: "en",
  mainEntityOfPage: url,
  author: { "@type": "Organization", name: post.author, url: "https://www.ancraze.com" },
  publisher: { "@type": "Organization", name: post.author, url: "https://www.ancraze.com" },
};

function H2({ children }: { children: ReactNode }) {
  return <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight leading-tight pt-6">{children}</h2>;
}

function List({ items }: { items: string[] }) {
  return (
    <ul className="list-disc pl-6 space-y-1.5 marker:text-[#2A0066]">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

function Quote({ children, lang }: { children: ReactNode; lang?: string }) {
  return (
    <p lang={lang} className="border-l-4 border-[#2A0066] bg-purple-50/60 rounded-r-xl px-5 py-3 font-bold text-slate-900">
      {children}
    </p>
  );
}

export default function ArticlePage() {
  return (
    <div lang="en" className="min-h-screen bg-white text-slate-900 font-sans selection:bg-[#2A0066]/10 selection:text-[#2A0066]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Navbar />

      <article>
        <header className="pt-36 sm:pt-44 pb-12 bg-gradient-to-b from-purple-50/60 via-white to-white border-b border-slate-200/70">
          <div className="max-w-3xl mx-auto px-5 sm:px-6 text-center">
            <Link href="/blog" className="text-xs font-black uppercase tracking-widest text-[#2A0066] hover:underline">
              &larr; Blog
            </Link>
            <h1 className="text-3xl sm:text-5xl font-black text-slate-900 tracking-tight leading-[1.15] mt-5">
              {headline}
            </h1>
            <p className="text-sm font-bold text-slate-500 mt-6">
              By {post.author} · <time dateTime={post.date}>{post.dateLabel}</time>
            </p>
          </div>
        </header>

        <div className="max-w-3xl mx-auto px-5 sm:px-6 py-12 space-y-5 text-base sm:text-lg text-slate-700 leading-relaxed">
          <p>A job interview can feel scary, especially when it is in English. Many Bengali speakers know the answers, but they feel nervous and cannot find the right English words at that moment.</p>
          <p>The good news is that most interviewers ask very similar questions. If you prepare simple answers in advance and practise saying them aloud, you can speak with much more confidence.</p>
          <p>In this article, you will learn the most common interview questions, easy sample answers, useful sentences and a simple practice plan.</p>

          <H2>1. Tell Me About Yourself</H2>
          <p>This is the most common first question. Keep your answer short and clear: who you are, what you studied or worked on, and what job you want.</p>
          <p className="font-bold text-slate-900">Sample answer:</p>
          <Quote>“My name is Rahul. I have completed my graduation, and I have two years of experience in customer service. I am hardworking and I learn quickly. I am now looking for a job where I can grow and use my skills.”</Quote>
          <p>Change the name, subject and experience to match your own life. Do not memorise a long story. Use three or four simple sentences.</p>

          <H2>2. Why Do You Want This Job?</H2>
          <p>Show the interviewer that you know the job and want to do it well.</p>
          <Quote>“I want this job because it matches my skills. I like working with people, and I think this company is a good place to learn and grow.”</Quote>

          <H2>3. What Are Your Strengths?</H2>
          <p>Choose two strengths and give a small example for each.</p>
          <Quote>“My strengths are honesty and teamwork. In my last job, I worked with my team to finish our work on time.”</Quote>
          <p>Useful words: hardworking, punctual, responsible, honest, patient, a quick learner, a good team player.</p>

          <H2>4. What Is Your Weakness?</H2>
          <p>Be honest, but also say how you are improving.</p>
          <Quote>“Sometimes I feel nervous while speaking English. So I practise speaking English every day to improve my confidence.”</Quote>

          <H2>5. Why Should We Hire You?</H2>
          <Quote>“I am serious about my work, I am ready to learn, and I will do my best for the company.”</Quote>

          <H2>6. Where Do You See Yourself in Five Years?</H2>
          <Quote>“In five years, I want to improve my skills, take more responsibility and grow with the company.”</Quote>

          <H2>7. Do You Have Any Questions for Us?</H2>
          <p>It is good to ask one or two questions. It shows that you are interested.</p>
          <List items={["What will my daily work be?", "Is there any training for new employees?", "What are the working hours?", "What is the next step in the hiring process?"]} />

          <H2>Useful Sentences for Every Interview</H2>
          <div className="overflow-x-auto rounded-2xl border border-slate-200">
            <table className="w-full text-left text-sm sm:text-base">
              <thead className="bg-[#2A0066] text-white">
                <tr>
                  <th scope="col" className="px-5 py-3">Situation</th>
                  <th scope="col" className="px-5 py-3">What to say</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {[
                  ["Greeting", "Good morning, sir. Thank you for this opportunity."],
                  ["You did not hear the question", "Sorry, could you please repeat the question?"],
                  ["You need time to think", "Let me think for a moment."],
                  ["You do not know the answer", "I am not sure about this, but I am ready to learn."],
                  ["Speaking about your skills", "I am good at working with people."],
                  ["Ending the interview", "Thank you for your time. It was nice to meet you."],
                ].map(([situation, say]) => (
                  <tr key={situation}>
                    <td className="px-5 py-3 font-bold">{situation}</td>
                    <td className="px-5 py-3">{say}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <H2>5 Tips to Feel More Confident</H2>
          <List items={[
            "Prepare answers to the common questions above and say them aloud, not only in your mind.",
            "Speak slowly. A slow, clear answer is better than a fast, confused one.",
            "Use simple sentences. You do not need difficult words to make a good impression.",
            "Practise in front of a mirror or record yourself on your phone, then listen and improve.",
            "Smile, sit straight and look at the interviewer. Confidence also comes from your body language.",
          ]} />

          <H2>Common Mistakes to Avoid</H2>
          <List items={[
            "Do not learn one long answer by heart. If you forget one word, you may get stuck.",
            "Do not say “I don't know” and stop. Say what you can do or are ready to learn.",
            "Do not give very short answers like “yes” or “no”. Add one more sentence.",
            "Do not worry about small grammar mistakes. A clear and honest answer matters more.",
          ]} />

          <H2>A Simple 7-Day Practice Plan</H2>
          <div className="overflow-x-auto rounded-2xl border border-slate-200">
            <table className="w-full text-left text-sm sm:text-base">
              <thead className="bg-[#2A0066] text-white">
                <tr>
                  <th scope="col" className="px-5 py-3 whitespace-nowrap">Day</th>
                  <th scope="col" className="px-5 py-3">Practise</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {[
                  ["Day 1", "Tell me about yourself"],
                  ["Day 2", "Why do you want this job?"],
                  ["Day 3", "Strengths and weakness"],
                  ["Day 4", "Why should we hire you?"],
                  ["Day 5", "Your future plans and your questions for the interviewer"],
                  ["Day 6", "Useful sentences from the table above"],
                  ["Day 7", "A full practice interview with a friend or family member"],
                ].map(([day, activity]) => (
                  <tr key={day}>
                    <td className="px-5 py-3 font-bold whitespace-nowrap">{day}</td>
                    <td className="px-5 py-3">{activity}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>Spend 10 to 15 minutes a day, and say every answer aloud.</p>

          <H2>Final Thoughts</H2>
          <p>You do not need perfect English to do well in an interview. You need clear answers, simple sentences and regular practice. Start with the questions in this article, make them your own, and practise until they feel natural.</p>
          <Quote>Remember: Prepare, practise and speak slowly. Confidence grows with practice!</Quote>

          <div className="mt-10 rounded-3xl border border-slate-200 p-8">
            <p className="text-xs font-black uppercase tracking-widest text-[#2A0066]">Read Next</p>
            {blogPosts
              .filter((p) => p.slug !== post.slug)
              .map((p) => (
                <Link key={p.slug} href={`/blog/${p.slug}`} className="block mt-3 group">
                  <span className="block text-xl font-black text-slate-900 group-hover:text-[#2A0066] transition">{p.title}</span>
                  <span className="block text-sm text-slate-600 mt-1">{p.description}</span>
                </Link>
              ))}
          </div>

          <div className="mt-10 rounded-3xl bg-slate-50 border border-slate-200 p-8 text-center">
            <p className="font-bold text-slate-900">Want to improve your English-speaking skills? Join Ancraze English Academy and start your journey towards confident English communication.</p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mt-6">
              <Link href="/courses" className="px-8 py-4 bg-[#2A0066] hover:bg-[#3D0099] text-white rounded-2xl font-black text-xs uppercase tracking-widest transition">
                View Courses
              </Link>
              <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="px-8 py-4 bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 rounded-2xl font-bold text-xs uppercase tracking-wider transition">
                Connect on WhatsApp
              </a>
            </div>
          </div>
        </div>
      </article>

      <Footer />
    </div>
  );
}

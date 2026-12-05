import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import Navbar from "@/app/componets/Navbar";
import Footer from "@/app/componets/Footer";
import { blogPosts } from "@/lib/blogPosts";

const post = blogPosts.find((p) => p.slug === "common-english-mistakes-bengali-speakers")!;
const url = `https://www.ancraze.com/blog/${post.slug}`;
const headline = "10 Common English Mistakes Bengali Speakers Make (and How to Fix Them)";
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

const mistakes = [
  {
    "wrong": "I am agree.",
    "right": "I agree.",
    "bengali": "আমি একমত।",
    "why": "\"Agree\" is already a verb, so don't add \"am\"."
  },
  {
    "wrong": "What is your good name?",
    "right": "What is your name?",
    "bengali": "আপনার নাম কী?",
    "why": "Just ask \"What is your name?\" It sounds natural."
  },
  {
    "wrong": "I am having a car.",
    "right": "I have a car.",
    "bengali": "আমার একটা গাড়ি আছে।",
    "why": "Use \"have\" for things you own. \"Having\" is for actions, like \"I am having lunch.\""
  },
  {
    "wrong": "He is knowing English.",
    "right": "He knows English.",
    "bengali": "সে ইংরেজি জানে।",
    "why": "Verbs like know, like, want and understand usually don't take \"-ing\"."
  },
  {
    "wrong": "Let's discuss about the plan.",
    "right": "Let's discuss the plan.",
    "bengali": "চলো পরিকল্পনাটা নিয়ে আলোচনা করি।",
    "why": "\"Discuss\" already means \"talk about\", so don't add \"about\"."
  },
  {
    "wrong": "She is my cousin sister.",
    "right": "She is my cousin.",
    "bengali": "সে আমার তুতো বোন।",
    "why": "\"Cousin\" works for both boys and girls."
  },
  {
    "wrong": "I am waiting since morning.",
    "right": "I have been waiting since morning.",
    "bengali": "আমি সকাল থেকে অপেক্ষা করছি।",
    "why": "Use \"have been waiting\" when an action started in the past and is still going on."
  },
  {
    "wrong": "Please close the light.",
    "right": "Please turn off the light.",
    "bengali": "দয়া করে লাইটটা বন্ধ করো।",
    "why": "We \"turn off\" a light, and \"close\" a door."
  },
  {
    "wrong": "She did not came yesterday.",
    "right": "She did not come yesterday.",
    "bengali": "সে গতকাল আসেনি।",
    "why": "After \"did not\", use the base form of the verb: come, go, eat."
  },
  {
    "wrong": "I am going to home.",
    "right": "I am going home.",
    "bengali": "আমি বাড়ি যাচ্ছি।",
    "why": "Don't use \"to\" before \"home\"."
  }
];

const practice = ["Learn 2 sentences a day.", "Say each correct sentence 5 times aloud.", "Write your own sentence with the same pattern.", "Use one of them in a real conversation."];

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
          <p>Many Bengali speakers know English words but still make small mistakes when they speak. These mistakes usually come from translating Bengali sentences word for word. The good news is that each one is easy to fix.</p>
          <p>Read these 10 common mistakes, say the correct sentence aloud, and use it today.</p>

          {mistakes.map((m, i) => (
            <section key={m.right} className="rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-2">
              <h2 className="text-lg sm:text-xl font-black text-slate-900">
                {i + 1}. <span className="line-through decoration-red-400">{m.wrong}</span> <span aria-hidden="true">❌</span><span className="sr-only"> (wrong)</span>
              </h2>
              <p className="font-bold text-slate-900"><span aria-hidden="true">✅ </span><span className="sr-only">Correct: </span>{m.right}</p>
              <p lang="bn">{m.bengali}</p>
              <p className="text-sm sm:text-base text-slate-600">{m.why}</p>
            </section>
          ))}

          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight leading-tight pt-6">How to Practise These</h2>
          <ol className="list-decimal pl-6 space-y-1.5 marker:font-bold marker:text-[#2A0066]">
            {practice.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>

          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight leading-tight pt-6">Final Words</h2>
          <p>Everyone makes mistakes while learning to speak. Fixing them one at a time is what makes you fluent. Keep practising every day.</p>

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
            <p className="font-bold text-slate-900">Want to speak English without these mistakes? Join Ancraze English Academy and practise every day.</p>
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

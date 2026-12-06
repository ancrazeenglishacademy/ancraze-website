import HomeClient from "./HomeClient";
import { getHomeCourses } from "@/lib/homeCourses";

// Rebuild the home page at most every 5 minutes.
export const revalidate = 300;

const SITE_URL = "https://www.ancraze.com";

// FAQ markup lives only on the home page, where the same questions are visible.
const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "@id": `${SITE_URL}/#faq`,
  mainEntity: [
      {"@type": "Question", "name": "What is Ancraze?", "acceptedAnswer": {"@type": "Answer", "text": "Ancraze is an online spoken English academy that helps Bengali-speaking learners develop practical English-speaking skills through lessons taught in Bangla, our 20 Codes Method, dedicated personal trainers, and structured daily practice."}},
      {"@type": "Question", "name": "What are the 20 Codes?", "acceptedAnswer": {"@type": "Answer", "text": "The 20 Codes Method is our structured learning methodology designed to help learners understand sentence formation and develop their speaking skills systematically without memorising complex grammar rules."}},
      {"@type": "Question", "name": "Do I get a personal speaking trainer?", "acceptedAnswer": {"@type": "Answer", "text": "Yes! Personal trainer speaking practice is available in our trainer-guided courses with dedicated 1-on-1 daily speaking practice options."}},
      {"@type": "Question", "name": "How can I enrol?", "acceptedAnswer": {"@type": "Answer", "text": "Click any 'ENROLL NOW' button to connect directly with our admissions team on WhatsApp Business, and we will get you onboarded immediately."}},
      {"@type": "Question", "name": "কোর্সটি কি বাংলায় পড়ানো হয়?", "acceptedAnswer": {"@type": "Answer", "text": "হ্যাঁ। সব ভিডিও লেসনে ইংরেজি শেখার বিষয়গুলো, গ্রামার এবং বাক্য গঠনের ব্যাখ্যা সহজ বাংলায় দেওয়া হয়, যাতে কোনো ভয় বা বিভ্রান্তি ছাড়াই আপনি ইংরেজিতে কথা বলা শুরু করতে পারেন।"}},
      {"@type": "Question", "name": "কোর্সটি কি সম্পূর্ণ অনলাইন?", "acceptedAnswer": {"@type": "Answer", "text": "হ্যাঁ। ক্লাস ও শেখার সমস্ত উপকরণ ANCRAZE অ্যাপের মাধ্যমে পাওয়া যায়। পাশাপাশি, অনলাইনে ইংরেজিতে কথা বলার অনুশীলনেরও সুযোগ রয়েছে।"}},
      {"@type": "Question", "name": "কারা এই কোর্সটি করতে পারেন?", "acceptedAnswer": {"@type": "Answer", "text": "ছাত্রছাত্রী, চাকরিপ্রার্থী, গৃহিণী এবং কর্মজীবী পেশাজীবী—যাঁরা ইংরেজিতে আত্মবিশ্বাসের সঙ্গে কথা বলতে চান, তাঁরা সকলেই এই কোর্সে ভর্তি হতে পারেন।"}}
  ],
};

export default async function Page() {
  const courses = await getHomeCourses();
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <HomeClient initialCourses={courses} />
    </>
  );
}

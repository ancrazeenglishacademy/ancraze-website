import HomeClient from "./HomeClient";
import { getHomeCourses } from "@/lib/homeCourses";

// Rebuild the home page at most every 5 minutes.
export const revalidate = 300;

const SITE_URL = "https://www.ancraze.com";

// FAQ markup lives only on the home page, where the same questions are visible.
const faqJsonLd = {
  "@context": "https://schema.org",
  ...{
          "@type": "FAQPage",
          "@id": `${SITE_URL}/#faq`,
          mainEntity: [
            {
              "@type": "Question",
              name: "What is Ancraze?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Ancraze is an online spoken English academy that helps Bengali-speaking learners develop practical English-speaking skills through lessons taught in Bangla, our 20 Codes Method, dedicated personal trainers, and structured daily practice.",
              },
            },
            {
              "@type": "Question",
              name: "Is the course taught in Bangla language?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Yes! All video lessons, grammar concepts, and explanations are taught in simple Bangla language so that you can understand sentence formation clearly and start speaking English naturally without confusion or fear.",
              },
            },
            {
              "@type": "Question",
              name: "What are the 20 Codes?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "The 20 Codes Method is our structured learning methodology designed to help learners understand sentence formation and develop their speaking skills systematically without memorising complex grammar rules.",
              },
            },
            {
              "@type": "Question",
              name: "Do I get a personal speaking trainer?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Yes! Personal trainer speaking practice is available in our trainer-guided spoken English courses with dedicated 1-on-1 speaking practice options.",
              },
            },
          ],
        },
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

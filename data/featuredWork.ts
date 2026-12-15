// Main missions: each one gets its own mission file page at /work/[slug]
export type Mission = {
  title: string;
  slug: string;
  image: string;
  summary: string;
  category: string;
  color: string;
  detail: string;
  contribution: string;
  features: string[];
  // Mission file
  kind: "Company" | "Product";
  role: string;
  period?: string;
  platform: string;
  status: string;
  href?: string;
  stack: string[];
  problem: string;
  approach: string;
  outcome: string;
  metrics: { value: string; label: string }[];
  phases: { title: string; detail: string }[];
  reward: number;
};

export const featuredWork: Mission[] = [
  {
    title: "Eunx",
    slug: "eunx",
    image: "/art/neon-eunx.webp",
    summary: "An investment platform, architected from zero.",
    category: "FINTECH · WEB · DASHBOARD",
    color: "#5ec8ff",
    detail:
      "A fintech investment platform and its admin dashboard, built with Next.js from scratch for an on-site team in Dubai.",
    contribution:
      "Led the end-to-end frontend architecture, designed the component system, and mentored the frontend team through reviews and guidance.",
    features: [
      "Investor-facing platform in Next.js",
      "Admin dashboard for operations",
      "A reusable, performance-first component system",
      "Tight API contracts with backend and mobile",
    ],
    kind: "Company",
    role: "Frontend lead (React / Next.js)",
    period: "Feb 2025 — Present",
    platform: "Web · Admin dashboard",
    status: "In production",
    href: "https://eunx.com",
    stack: ["Next.js", "React", "TypeScript", "Design system", "REST APIs"],
    problem:
      "A new investment product needed a platform investors could trust and an admin side the operations team could run every day, both starting from an empty repository.",
    approach:
      "Set the frontend architecture first: routing, data fetching, state and a shared component library. Then grew both apps on the same foundation, with code reviews keeping the team on one set of patterns.",
    outcome:
      "Two apps on one architecture, a component system the whole team builds with, and a frontend team that ships to the same standards.",
    metrics: [
      { value: "2", label: "apps on one architecture" },
      { value: "0 → 1", label: "built from an empty repo" },
      { value: "Lead", label: "frontend architecture owner" },
    ],
    phases: [
      {
        title: "Foundation",
        detail: "Next.js architecture, routing, data layer and conventions.",
      },
      {
        title: "System",
        detail: "Shared components designed for reuse and performance.",
      },
      {
        title: "Build",
        detail: "Investor platform and admin dashboard on one foundation.",
      },
      {
        title: "Team",
        detail: "Reviews, guidance and best practices across the frontend.",
      },
    ],
    reward: 50000,
  },
  {
    title: "Koapath",
    slug: "koapath",
    image: "/art/neon-koapath.webp",
    summary: "A complete coaching ecosystem. One connected path.",
    category: "FITNESS · MOBILE · BACKEND",
    color: "#ff827a",
    detail:
      "Fitness coaching platform for coaches and trainees, connecting meal and workout plans, progress tracking, real-time chat and subscriptions.",
    contribution:
      "Largest contributor to the mobile apps in a team project. Also built the NestJS API and CI/CD pipeline.",
    features: [
      "Coach and trainee workflows",
      "Meal and workout planning",
      "Progress tracking and real-time chat",
      "Subscriptions with Stripe",
    ],
    kind: "Product",
    role: "Mobile lead · Backend · CI/CD",
    platform: "iOS · Android · Web admin",
    status: "Live",
    href: "https://www.koapath.com",
    stack: ["React Native", "Expo", "NestJS", "MongoDB", "Stripe"],
    problem:
      "Coaches were running programs across chat apps, spreadsheets and PDFs, and trainees had no single place for their day: what to eat, what to train and how they're progressing.",
    approach:
      "Two connected sides on one backend. The coach builds programs from reusable templates, and the trainee gets a clear daily plan. Chat, progress and payments live in the same flow.",
    outcome:
      "A full ecosystem: trainee app, coach app, admin dashboard and API, with subscriptions built in.",
    metrics: [
      { value: "4", label: "connected surfaces" },
      { value: "2", label: "sides: coach and trainee" },
      { value: "#1", label: "contributor to the mobile apps" },
    ],
    phases: [
      {
        title: "Plan",
        detail: "Coach and trainee journeys mapped end to end.",
      },
      { title: "API", detail: "NestJS backend with MongoDB and Stripe." },
      { title: "Apps", detail: "React Native apps for both sides." },
      { title: "Ship", detail: "CI/CD pipeline and store releases." },
    ],
    reward: 40000,
  },
  {
    title: "Intella",
    slug: "intella",
    image: "/art/neon-intella.webp",
    summary: "Arabic conversational AI, ready for the boardroom.",
    category: "AI · LLM · SPEECH",
    color: "#ffae42",
    detail:
      "Frontend for intella's conversational AI products: chatbots, streamed LLM replies, speech-to-text transcripts and AI-generated insights for business clients.",
    contribution:
      "Integrated LLM and AI backend endpoints into the product, built the chat and transcript interfaces, and supported investor demos during fundraising.",
    features: [
      "Chatbot interfaces with streamed LLM replies",
      "Speech-to-text transcript views",
      "Dashboards for AI summaries and insights",
      "Demo-ready product for investors",
    ],
    kind: "Company",
    role: "Frontend developer, AI products",
    period: "Sep 2022 — Feb 2024",
    platform: "Web apps · Dashboards",
    status: "Shipped to business clients",
    href: "https://intella.me",
    stack: ["React", "TypeScript", "LLM APIs", "Streaming", "Dashboards"],
    problem:
      "Arabic speech and conversation AI is hard to show. Business clients and investors needed to see the models working: live, readable and trustworthy.",
    approach:
      "Built interfaces that make AI output legible: replies that stream in as they're generated, transcripts that follow the speaker, and summaries turned into dashboards.",
    outcome:
      "Product surfaces used by business clients, and demos that supported the company's $3.5M fundraise.",
    metrics: [
      { value: "$3.5M", label: "fundraise supported with demos" },
      { value: "150+", label: "Jira tasks resolved" },
      { value: "#1", label: "task-completion rate on the team" },
    ],
    phases: [
      { title: "Chat", detail: "Chatbot UI with streamed LLM responses." },
      { title: "Voice", detail: "Speech-to-text transcript experiences." },
      { title: "Insight", detail: "Dashboards for AI summaries." },
      { title: "Demo", detail: "Investor-ready product walkthroughs." },
    ],
    reward: 35000,
  },
  {
    title: "Douoon",
    slug: "douoon",
    image: "/art/neon-douoon.webp",
    summary: "Trust, documented. Debt agreements made clear.",
    category: "FINTECH · MOBILE · RTL",
    color: "#edc28a",
    detail:
      "A Sharia-compliant debt contract app, live on the App Store and Google Play, with Arabic and English interfaces.",
    contribution:
      "Built with React Native, Expo and Supabase, including a backend with 29 migrations, approximately 50 row-level security policies and four Edge Functions.",
    features: [
      "Multi-party signing with witnesses",
      "Audit trail and debt forgiveness",
      "Arabic and English with RTL",
      "RevenueCat subscriptions",
    ],
    kind: "Product",
    role: "Full-stack mobile engineer",
    platform: "iOS · Android",
    status: "Live on App Store & Google Play",
    href: "https://www.douoon.com",
    stack: ["React Native", "Expo", "TypeScript", "Supabase", "RevenueCat"],
    problem:
      "Personal loans between people usually live on trust and memory. When something goes wrong there's no record, no witnesses and no clear terms.",
    approach:
      "Turn an agreement into a signed, witnessed and traceable contract, with security enforced in the database itself and an interface that works naturally right to left.",
    outcome:
      "A live app on both stores, with a hardened Supabase backend and bilingual RTL support.",
    metrics: [
      { value: "29", label: "database migrations" },
      { value: "~50", label: "row-level security policies" },
      { value: "4", label: "Edge Functions" },
    ],
    phases: [
      { title: "Model", detail: "Contracts, parties, witnesses and history." },
      { title: "Secure", detail: "Row-level security on every table." },
      { title: "Build", detail: "React Native app in Arabic and English." },
      { title: "Launch", detail: "App Store, Google Play and subscriptions." },
    ],
    reward: 30000,
  },
  {
    title: "NearMiss",
    slug: "nearmiss",
    image: "/art/neon-nearmiss.webp",
    summary: "Turning traffic trajectories into safety insights.",
    category: "COMPUTER VISION · AI · WEB",
    color: "#c9f179",
    detail:
      "A road-safety analytics pilot that turns CCTV video into trajectories and scores near-miss conflicts.",
    contribution:
      "A perception pipeline using RF-DETR on ONNX, ByteTrack and homography, a Python conflict-scoring engine, FastAPI backend and bilingual React dashboard.",
    features: [
      "Video-to-trajectory perception",
      "TTC, PET and DRAC conflict scoring",
      "TimescaleDB time-series storage",
      "Docker Compose deployment",
    ],
    kind: "Product",
    role: "Full-stack and computer vision",
    platform: "Web dashboard · Python engine",
    status: "Pilot",
    stack: ["Python", "ONNX", "FastAPI", "TimescaleDB", "React"],
    problem:
      "Road-safety teams usually wait for crashes to learn where danger is. Near misses happen far more often, but nobody measures them.",
    approach:
      "Watch the road with existing cameras, turn every road user into a tracked path, then score close encounters with standard safety measures.",
    outcome:
      "An end-to-end pilot from camera footage to an explained risk score in a bilingual dashboard.",
    metrics: [
      { value: "3", label: "conflict measures: TTC, PET, DRAC" },
      { value: "4", label: "pipeline stages" },
      { value: "2", label: "languages in the dashboard" },
    ],
    phases: [
      { title: "Observe", detail: "Detect and track road users in video." },
      { title: "Measure", detail: "Calibrated space and conflict metrics." },
      { title: "Explain", detail: "Versioned scoring with visible factors." },
      {
        title: "Review",
        detail: "Dashboard for engineers, Arabic or English.",
      },
    ],
    reward: 25000,
  },
  {
    title: "AI Kids Club",
    slug: "ai-kids-club",
    image: "/art/neon-kids.webp",
    summary: "Small minds. A world of AI to discover.",
    category: "EDUCATION · MOBILE · AI",
    color: "#d0a0ff",
    detail:
      "An Arabic-first app that teaches children how AI works through missions and an animated mascot.",
    contribution:
      "Built with React Native, Expo, Supabase, Rive and SQLite, with offline-first sync and server-side rewards.",
    features: [
      "Mission-based AI learning",
      "Animated Rive mascot",
      "Offline-first sync",
      "Row-level security on every table",
    ],
    kind: "Product",
    role: "Mobile and backend engineer",
    platform: "iOS · Android",
    status: "In development",
    stack: ["React Native", "Expo", "Supabase", "Rive", "SQLite"],
    problem:
      "Kids hear about AI everywhere, but almost nothing explains it to them in Arabic, at their level, in a way that feels like play.",
    approach:
      "Short missions with a mascot that reacts to every answer. Progress is saved offline first and synced later, and rewards are granted on the server so they can't be faked.",
    outcome:
      "A playful, Arabic-first learning app with a secure, offline-ready backend.",
    metrics: [
      { value: "100%", label: "tables behind row-level security" },
      { value: "Offline", label: "first, then synced" },
      { value: "AR", label: "first, bilingual" },
    ],
    phases: [
      { title: "Learn", detail: "Mission-based lessons on how AI works." },
      { title: "Play", detail: "Animated Rive mascot and rewards." },
      { title: "Sync", detail: "SQLite offline store with Supabase sync." },
      { title: "Protect", detail: "Row-level security and server rewards." },
    ],
    reward: 20000,
  },
];

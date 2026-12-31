export interface DemoUser {
  name: string;
  handle: string;
  headline: string;
  bio: string;
  location: string;
  postsCount: number;
  followersLabel: string;
  followingCount: number;
  skills: string[];
  isPremium: boolean;
}

export interface DemoJob {
  id: string;
  title: string;
  company: string;
  workMode: "Remote" | "Hybrid" | "On-site";
  employmentType: "Full-time" | "Internship" | "Contract";
  salary: string;
  location: string;
  postedAgo: string;
  
  tags: string[];
  description: string;
  requirements: string[];
  badgeColor: string;
}

export interface DemoCourse {
  id: string;
  title: string;
  provider: string;
  rating: string;
  studentsLabel: string;
  duration: string;
  priceLabel: string;
  category: "Popular" | "Trending" | "Free";
  featured?: boolean;
  description: string;
  outcomes: string[];
  curriculum: { title: string; duration: string; completed?: boolean }[];
  reviews: { author: string; rating: number; comment: string }[];
}

export interface DemoCommunity {
  id: string;
  name: string;
  category: "Tech" | "Career" | "Design" | "Founders";
  membersLabel: string;
  newPostsCount: number;
  description: string;
  topics: string[];
  badgeColor: string;
}

export type DemoPostKind = "post" | "project" | "job" | "course" | "community" | "event";

export interface DemoPostPoll {
  question?: string;
  options: { id: string; label: string; votes: number }[];
  endsLabel: string;
  viewerVoteOptionId?: string | null;
}

export interface DemoPostLinkPreview {
  url: string;
  domain: string;
  title: string;
  description?: string;
}

export interface DemoPost {
  id: string;
  communityId: string;
  communityName: string;
  authorName: string;
  authorHandle?: string;
  verified?: boolean;
  timeAgo: string;
  title: string;
  body: string;
  likes: number;
  comments: number;
  reposts?: number;
  views?: number;
  tag: string;
  kind?: DemoPostKind;
  images?: { src: string; alt: string }[];
  linkPreview?: DemoPostLinkPreview;
  poll?: DemoPostPoll;
  href?: string;
}

export interface DemoEvent {
  id: string;
  title: string;
  tagline: string;
  organizer: string;
  dateLabel: string;
  format: "Online" | "Offline";
  location: string;
  featured?: boolean;
  description: string;
  expectations: string[];
}

export interface DemoMarketplaceItem {
  id: string;
  title: string;
  sellerName: string;
  price: number;
  category: "Services" | "Products" | "Projects";
  rating: string;
  deliveryTime: string;
  description: string;
  deliverables: string[];
  badgeTone: "blue" | "purple" | "lime" | "ink";
}

export interface DemoProject {
  id: string;
  title: string;
  ownerName: string;
  status: "Recruiting" | "Active" | "Open Source";
  skills: string[];
  membersCount: number;
  description: string;
}

export interface DemoConnection {
  id: string;
  name: string;
  handle: string;
  role: string;
  location: string;
  mutualCount: number;
  skills: string[];
}

export interface DemoMessage {
  id: string;
  sender: "me" | "them";
  text: string;
  time: string;
}

export interface DemoConversation {
  id: string;
  name: string;
  role: string;
  online: boolean;
  unread: number;
  messages: DemoMessage[];
}

export interface DemoNotification {
  id: string;
  tab: "Messages" | "Activity" | "System";
  title: string;
  subtitle: string;
  timeAgo: string;
  unread: boolean;
  href: string;
  avatarName: string;
}

export const INITIAL_USER: DemoUser = {
  name: "Rehaman",
  handle: "@rehaman_techverse",
  headline: "Full Stack Builder & Product Designer",
  bio: "Building the next with Rafter",
  location: "India",
  postsCount: 245,
  followersLabel: "12.5K",
  followingCount: 342,
  skills: ["Next.js", "TypeScript", "React", "UI/UX", "Node.js", "AI Systems"],
  isPremium: false,
};

export const DEMO_JOBS: DemoJob[] = [
  {
    id: "frontend-developer-google",
    title: "Frontend Developer",
    company: "Google",
    workMode: "Remote",
    employmentType: "Full-time",
    salary: "$60k – $80k / year",
    location: "Remote (Global)",
    postedAgo: "2h ago",
    tags: ["React", "TypeScript", "Next.js", "Design Systems"],
    badgeColor: "bg-[#EEF3FA] text-[#2F66C8]",
    description:
      "Build fast, accessible, user-centric web experiences using modern React, TypeScript, and design systems at scale.",
    requirements: [
      "Strong command of React, TypeScript, and modern CSS",
      "Experience building accessible, responsive web interfaces",
      "Familiarity with performance profiling and testing",
    ],
  },
  {
    id: "full-stack-developer-microsoft",
    title: "Full Stack Developer",
    company: "Microsoft",
    workMode: "Hybrid",
    employmentType: "Full-time",
    salary: "$70k – $95k / year",
    location: "Bengaluru · Hybrid",
    postedAgo: "5h ago",
    tags: ["TypeScript", "Node.js", "PostgreSQL", "Cloud"],
    badgeColor: "bg-[#F0FBD9] text-[#279A54]",
    description:
      "Design and deliver end-to-end cloud web features from PostgreSQL data models to polished frontend workflows.",
    requirements: [
      "2+ years building production TypeScript APIs and React UIs",
      "Solid understanding of relational databases and REST design",
      "Collaborative engineering mindset",
    ],
  },
  {
    id: "product-designer-figma",
    title: "Product Designer",
    company: "Figma",
    workMode: "Remote",
    employmentType: "Full-time",
    salary: "$60k – $75k / year",
    location: "Remote",
    postedAgo: "1d ago",
    tags: ["Figma", "Design Tokens", "Prototyping", "UX Research"],
    badgeColor: "bg-[#EFEFFA] text-[#5B4CE0]",
    description:
      "Craft intuitive multi-platform workflows, design tokens, and collaborative creator experiences.",
    requirements: [
      "Portfolio demonstrating clear systems thinking and interaction craft",
      "Fluency in Figma components and responsive design",
      "Ability to partner closely with engineers",
    ],
  },
  {
    id: "data-scientist-amazon",
    title: "Data Scientist",
    company: "Amazon",
    workMode: "Remote",
    employmentType: "Full-time",
    salary: "$80k – $120k / year",
    location: "Remote",
    postedAgo: "2d ago",
    tags: ["Python", "SQL", "ML", "Analytics"],
    badgeColor: "bg-[#FFF5E5] text-[#B86E00]",
    description:
      "Turn large-scale product telemetry into predictive models and clear decision insights.",
    requirements: [
      "Proficiency in Python, SQL, and statistical modeling",
      "Experience deploying data pipelines or evaluation benchmarks",
      "Clear written communication of findings",
    ],
  },
  {
    id: "ui-ux-design-internship",
    title: "UI/UX Design Internship",
    company: "Rafter Studio",
    workMode: "Remote",
    employmentType: "Internship",
    salary: "$1.8k / month",
    location: "Remote",
    postedAgo: "3h ago",
    tags: ["UI Design", "Wireframing", "User Testing"],
    badgeColor: "bg-[#F0FBD9] text-[#171A18]",
    description:
      "Join the Rafter product design team for a 12-week paid internship shaping mobile and web discovery experiences.",
    requirements: [
      "Student or early-career designer with 2+ case studies",
      "Strong sense of typography, hierarchy, and whitespace",
      "Eager to ship real features with mentors",
    ],
  },
  {
    id: "react-developer-vercel",
    title: "React Developer",
    company: "Vercel",
    workMode: "Remote",
    employmentType: "Full-time",
    salary: "$75k – $110k / year",
    location: "Remote",
    postedAgo: "1d ago",
    tags: ["Next.js", "React 19", "Tailwind CSS"],
    badgeColor: "bg-[#171A18] text-white",
    description:
      "Build developer-first dashboard experiences with Server Components, streaming UI, and edge performance.",
    requirements: [
      "Deep experience with Next.js App Router and React",
      "Obsession with micro-interactions and speed",
      "Strong TypeScript fundamentals",
    ],
  },
];

export const DEMO_COURSES: DemoCourse[] = [
  {
    id: "complete-web-dev-bootcamp",
    title: "Complete Web Development Bootcamp",
    provider: "By Rafter Learn",
    rating: "4.8",
    studentsLabel: "24k students",
    duration: "12h",
    priceLabel: "Free",
    category: "Popular",
    featured: true,
    description:
      "Learn modern web development from scratch with hands-on projects covering HTML, Tailwind CSS, TypeScript, React, and Next.js.",
    outcomes: [
      "Build real world projects",
      "Master modern technologies",
      "Ship responsive full-stack apps",
      "Earn a verified Rafter Learn certificate",
    ],
    curriculum: [
      { title: "1. Web Foundations & Semantic Layout", duration: "1h 45m", completed: true },
      { title: "2. Modern CSS, Tailwind & Design Tokens", duration: "2h 30m", completed: true },
      { title: "3. TypeScript & React Component Architecture", duration: "3h 45m" },
      { title: "4. Next.js App Router & Production Capstone", duration: "4h 00m" },
    ],
    reviews: [
      {
        author: "Ananya Sharma",
        rating: 5,
        comment: "Super clear pacing — I shipped my first portfolio project in a weekend.",
      },
      {
        author: "Rahul Mehta",
        rating: 5,
        comment: "The TypeScript and layout sections are practical and easy to follow.",
      },
    ],
  },
  {
    id: "data-structures-algorithms",
    title: "Data Structures & Algorithms",
    provider: "By Rafter Learn",
    rating: "4.8",
    studentsLabel: "18k students",
    duration: "10h",
    priceLabel: "Free",
    category: "Free",
    description:
      "Master arrays, trees, graphs, and interview problem-solving patterns with visual walkthroughs.",
    outcomes: [
      "Analyze time and space complexity intuitively",
      "Solve 60+ curated technical interview patterns",
      "Write clean recursive and iterative solutions",
    ],
    curriculum: [
      { title: "1. Arrays, Hashing & Two Pointers", duration: "2h 15m", completed: true },
      { title: "2. Trees, Graphs & Traversals", duration: "3h 30m" },
      { title: "3. Dynamic Programming Essentials", duration: "4h 15m" },
    ],
    reviews: [
      {
        author: "Dev Patel",
        rating: 5,
        comment: "Best free DSA refresher for internship prep.",
      },
    ],
  },
  {
    id: "productivity-for-professionals",
    title: "Productivity for Professionals",
    provider: "By Rafter Academy",
    rating: "4.7",
    studentsLabel: "12k students",
    duration: "5h",
    priceLabel: "Free",
    category: "Free",
    description:
      "Practical systems for deep work, async team communication, and weekly execution.",
    outcomes: [
      "Design distraction-free focus blocks",
      "Write concise project updates and RFCs",
      "Balance learning goals with full-time work",
    ],
    curriculum: [
      { title: "1. Deep Work & Focus Rituals", duration: "1h 30m" },
      { title: "2. Async Communication Frameworks", duration: "1h 45m" },
      { title: "3. Weekly Review Playbook", duration: "1h 45m" },
    ],
    reviews: [
      {
        author: "Sarah Khan",
        rating: 5,
        comment: "Short, actionable, and zero fluff.",
      },
    ],
  },
  {
    id: "nextjs-masterclass",
    title: "Next.js Masterclass",
    provider: "By Rafter Learn",
    rating: "4.9",
    studentsLabel: "9.4k students",
    duration: "8h",
    priceLabel: "$29",
    category: "Trending",
    description:
      "Architect fast App Router apps with Server Components, streaming, caching, and clean feature modules.",
    outcomes: [
      "Structure scalable Next.js feature folders",
      "Optimize Core Web Vitals & partial prefetching",
      "Deploy production-ready web apps",
    ],
    curriculum: [
      { title: "1. App Router & Server vs Client Boundaries", duration: "2h 20m" },
      { title: "2. Forms, Validation & Optimistic UI", duration: "2h 40m" },
      { title: "3. Caching, Metadata & Production Audits", duration: "3h 00m" },
    ],
    reviews: [
      {
        author: "Maya Lin",
        rating: 5,
        comment: "Transformed how I organize my Next.js projects.",
      },
    ],
  },
];

export const DEMO_COMMUNITIES: DemoCommunity[] = [
  {
    id: "web-developers",
    name: "Web Developers",
    category: "Tech",
    membersLabel: "125k members",
    newPostsCount: 5,
    description:
      "A community for developers to share knowledge, ask questions, and grow together across frontend, backend, and full-stack craft.",
    topics: ["React", "Next.js", "Web Dev", "AI"],
    badgeColor: "bg-[#EEF3FA] text-[#2F66C8]",
  },
  {
    id: "product-hunt",
    name: "Product Hunt",
    category: "Founders",
    membersLabel: "89k members",
    newPostsCount: 2,
    description:
      "Makers sharing new launches, feedback threads, and growth experiments.",
    topics: ["Launches", "SaaS", "Growth", "Feedback"],
    badgeColor: "bg-[#FFEFE8] text-[#D95757]",
  },
  {
    id: "designers-community",
    name: "Designers Community",
    category: "Design",
    membersLabel: "72k members",
    newPostsCount: 3,
    description:
      "UI/UX critiques, design system teardowns, typography inspiration, and portfolio reviews.",
    topics: ["UI/UX", "Typography", "Figma", "Design Systems"],
    badgeColor: "bg-[#EFEFFA] text-[#5B4CE0]",
  },
  {
    id: "students-hub",
    name: "Students Hub",
    category: "Career",
    membersLabel: "200k members",
    newPostsCount: 7,
    description:
      "Study buddies, internship referrals, hackathon teammates, and campus builder clubs.",
    topics: ["Internships", "Hackathons", "Study Groups", "Resumes"],
    badgeColor: "bg-[#F0FBD9] text-[#279A54]",
  },
  {
    id: "freelancers-network",
    name: "Freelancers Network",
    category: "Career",
    membersLabel: "64k members",
    newPostsCount: 1,
    description:
      "Pricing strategies, client proposals, contracts, and independent studio stories.",
    topics: ["Freelancing", "Clients", "Pricing", "Portfolios"],
    badgeColor: "bg-[#171A18] text-[#B7F34A]",
  },
];

export const INITIAL_POSTS: DemoPost[] = [
  {
    id: "post-1",
    communityId: "web-developers",
    communityName: "Web Developers",
    authorName: "Ananya Sharma",
    authorHandle: "@ananya_ux",
    verified: true,
    timeAgo: "2h",
    title: "Best resources to learn React 19 in 2025?",
    body: "Looking for hands-on project guides that cover React 19, Server Components, and clean TypeScript patterns. Drop the single course or repo that helped you most.",
    likes: 48,
    comments: 19,
    reposts: 11,
    views: 1840,
    tag: "React",
    kind: "community",
  },
  {
    id: "post-2",
    communityId: "web-developers",
    communityName: "Web Developers",
    authorName: "Rahul Mehta",
    authorHandle: "@rahul_builds",
    verified: true,
    timeAgo: "4h",
    title: "How we cut Next.js bundle size by 38% before launch",
    body: "Switched heavy icon imports to inline SVGs, moved data formatting server-side, and trimmed unused client providers across authenticated routes.",
    likes: 92,
    comments: 24,
    reposts: 31,
    views: 4210,
    tag: "Next.js",
    kind: "course",
    linkPreview: {
      url: "https://rafter-xi.vercel.app/learn/nextjs-masterclass",
      domain: "rafter.app/learn",
      title: "Next.js Masterclass — App Router & Performance",
      description: "Architecture notes, Server Components, streaming, and bundle audits.",
    },
    href: "/learn/nextjs-masterclass",
  },
  {
    id: "post-3",
    communityId: "students-hub",
    communityName: "Students Hub",
    authorName: "Rehaman",
    authorHandle: "@rehaman_techverse",
    verified: true,
    timeAgo: "6h",
    title: "Looking for 2 teammates for the Rafter Hackathon",
    body: "Building an AI skill-matching workspace for students and mentors. Need one backend engineer and one product designer who cares about fast, clean UI.",
    likes: 34,
    comments: 11,
    reposts: 9,
    views: 1290,
    tag: "Hackathon",
    kind: "event",
    images: [
      {
        src: "/illustrations/ecosystem-welcome.jpg",
        alt: "Builders collaborating during the Rafter Hackathon",
      },
    ],
    href: "/events/rafter-hackathon",
  },
  {
    id: "post-4",
    communityId: "designers-community",
    communityName: "Designers Community",
    authorName: "Sarah Khan",
    authorHandle: "@sarah_studio",
    verified: false,
    timeAgo: "9h",
    title: "Which layout reads cleaner for career feeds?",
    body: "Testing tight hairline dividers vs individual boxed cards on mobile. Curious what you prefer when scanning 30+ posts a day.",
    likes: 61,
    comments: 27,
    reposts: 6,
    views: 2560,
    tag: "UI/UX",
    kind: "community",
    poll: {
      options: [
        { id: "opt-hairlines", label: "Flat hairline dividers", votes: 142 },
        { id: "opt-cards", label: "Separate boxed cards", votes: 51 },
        { id: "opt-compact", label: "Compact list rows", votes: 38 },
      ],
      endsLabel: "2 days left",
    },
  },
  {
    id: "post-5",
    communityId: "web-developers",
    communityName: "Web Developers",
    authorName: "Dev Patel",
    authorHandle: "@devinspire",
    verified: true,
    timeAgo: "1d",
    title: "Shipping Campus Event Radar — looking for feedback",
    body: "A single feed to track campus hackathons, design critiques, and local meetups. Sharing two preview captures from the build sprint.",
    likes: 77,
    comments: 15,
    reposts: 14,
    views: 3180,
    tag: "Project",
    kind: "project",
    images: [
      {
        src: "/illustrations/slide-learn.jpg",
        alt: "Students reviewing a learning dashboard together",
      },
      {
        src: "/illustrations/slide-opportunities.jpg",
        alt: "Builders launching projects and opportunities",
      },
    ],
    href: "/projects",
  },
  {
    id: "post-6",
    communityId: "web-developers",
    communityName: "Jobs",
    authorName: "RAFTER Careers",
    authorHandle: "@rafter_jobs",
    verified: true,
    timeAgo: "1d",
    title: "Frontend Developer — Google (Remote)",
    body: "Full-time role focused on React, TypeScript, and accessible design systems. Review requirements and apply directly from the Jobs tab.",
    likes: 118,
    comments: 9,
    reposts: 44,
    views: 5920,
    tag: "Jobs",
    kind: "job",
    href: "/jobs/frontend-developer-google",
  },
];

export const DEMO_EVENTS: DemoEvent[] = [
  {
    id: "rafter-hackathon",
    title: "Rafter Hackathon",
    tagline: "Build. Innovate. Grow.",
    organizer: "RAFTER Core Team",
    dateLabel: "Dec 20 – 22, 2025",
    format: "Online",
    location: "Online · Global Stream",
    featured: true,
    description:
      "A 48-hour hackathon to build innovative solutions and learn from industry experts. Team up with builders worldwide and ship something real.",
    expectations: ["Exciting prizes", "Mentorship", "Networking", "Live demo day"],
  },
  {
    id: "design-meetup-bangalore",
    title: "Design Meetup — UI/UX Community",
    tagline: "Systems, typography & craft.",
    organizer: "UI/UX Community",
    dateLabel: "Dec 15, 2025",
    format: "Offline",
    location: "Indiranagar, Bangalore",
    description:
      "An evening of live portfolio critiques, design system talks, and coffee with product designers across Bangalore.",
    expectations: ["Portfolio reviews", "Lightning talks", "Community networking"],
  },
  {
    id: "ai-builders-summit",
    title: "AI Builders Demo Night",
    tagline: "Show what you shipped.",
    organizer: "Web Developers",
    dateLabel: "Jan 10, 2026",
    format: "Online",
    location: "Online",
    description:
      "Five-minute live demos from student and indie AI builders, followed by Q&A with engineering leads.",
    expectations: ["Live product demos", "Architecture Q&A", "Open-source spotlights"],
  },
  {
    id: "founders-coffee-mumbai",
    title: "Founders & Freelancers Coffee",
    tagline: "Collaborate & pitch ideas.",
    organizer: "Freelancers Network",
    dateLabel: "Jan 18, 2026",
    format: "Offline",
    location: "Bandra, Mumbai",
    description:
      "Casual Saturday morning meetup for early-stage founders, designers, and indie developers.",
    expectations: ["Roundtable intros", "Collaboration matching", "Coffee & snacks"],
  },
];

export const DEMO_MARKETPLACE_ITEMS: DemoMarketplaceItem[] = [
  {
    id: "logo-design-sarah",
    title: "Logo Design",
    sellerName: "Sarah Khan",
    price: 50,
    category: "Services",
    rating: "4.9",
    deliveryTime: "3 days",
    description:
      "Minimalist brand mark, custom wordmark pairing, and full vector export kit for startups and creators.",
    deliverables: ["3 initial concepts", "SVG, PNG & PDF files", "Light & dark lockups"],
    badgeTone: "blue",
  },
  {
    id: "website-dev-devinspire",
    title: "Website Development",
    sellerName: "Devinspire",
    price: 200,
    category: "Services",
    rating: "5.0",
    deliveryTime: "7 days",
    description:
      "Responsive Next.js + Tailwind landing page or portfolio built with clean code and fast SEO defaults.",
    deliverables: ["Custom responsive UI", "Source code handover", "Deployment setup"],
    badgeTone: "ink",
  },
  {
    id: "resume-review-expert",
    title: "Resume Review",
    sellerName: "Expert Pro",
    price: 20,
    category: "Services",
    rating: "4.8",
    deliveryTime: "24 hours",
    description:
      "Line-by-line engineering & design resume audit with actionable impact rewrites and ATS tips.",
    deliverables: ["Annotated PDF critique", "Bullet rewrite suggestions", "15-min follow-up note"],
    badgeTone: "purple",
  },
  {
    id: "nextjs-saas-kit",
    title: "Next.js SaaS Starter Kit",
    sellerName: "Rafter Studio",
    price: 49,
    category: "Products",
    rating: "4.9",
    deliveryTime: "Instant download",
    description:
      "Production UI kit with Clash Display typography, auth screens, dashboard shell, and pricing templates.",
    deliverables: ["TypeScript + Tailwind v4", "24 UI screens", "Lifetime updates"],
    badgeTone: "lime",
  },
  {
    id: "open-source-ui-pack",
    title: "Creator Portfolio UI Pack",
    sellerName: "Maya Lin",
    price: 29,
    category: "Projects",
    rating: "4.8",
    deliveryTime: "Instant download",
    description:
      "Clean Figma + React template bundle tailored for developers, designers, and students.",
    deliverables: ["Figma file + React components", "Dark & light themes", "Responsive grid"],
    badgeTone: "blue",
  },
];

export const DEMO_PROJECTS: DemoProject[] = [
  {
    id: "open-source-projects",
    title: "Open Source Projects — Contribute & Grow",
    ownerName: "Web Developers",
    status: "Open Source",
    skills: ["TypeScript", "Next.js", "Docs"],
    membersCount: 42,
    description:
      "Beginner-friendly issues, UI component sprints, and weekly maintainer office hours.",
  },
  {
    id: "ai-study-companion",
    title: "AI Study Companion",
    ownerName: "Rehaman",
    status: "Recruiting",
    skills: ["React", "Python", "UI/UX"],
    membersCount: 5,
    description:
      "Collaborative flashcard and roadmap generator built for the Rafter Hackathon.",
  },
  {
    id: "campus-event-radar",
    title: "Campus Event Radar",
    ownerName: "Ananya Sharma",
    status: "Active",
    skills: ["Next.js", "PostgreSQL", "Design"],
    membersCount: 8,
    description:
      "Unified discovery feed for hackathons, design jams, and student tech clubs.",
  },
];

export const DEMO_CONNECTIONS: DemoConnection[] = [
  {
    id: "conn-ananya",
    name: "Ananya Sharma",
    handle: "@ananya_ux",
    role: "Senior Product Designer",
    location: "Bangalore, India",
    mutualCount: 14,
    skills: ["Figma", "Design Systems", "Prototyping"],
  },
  {
    id: "conn-rahul",
    name: "Rahul Mehta",
    handle: "@rahul_builds",
    role: "Full Stack Engineer",
    location: "Mumbai, India",
    mutualCount: 9,
    skills: ["Next.js", "NestJS", "PostgreSQL"],
  },
  {
    id: "conn-sarah",
    name: "Sarah Khan",
    handle: "@sarah_studio",
    role: "Brand & Identity Designer",
    location: "Remote",
    mutualCount: 6,
    skills: ["Branding", "Logos", "Typography"],
  },
  {
    id: "conn-dev",
    name: "Dev Patel",
    handle: "@devinspire",
    role: "Indie Founder & Developer",
    location: "Pune, India",
    mutualCount: 11,
    skills: ["TypeScript", "SaaS", "Growth"],
  },
];

export const INITIAL_CONVERSATIONS: DemoConversation[] = [
  {
    id: "chat-ananya",
    name: "Ananya Sharma",
    role: "Product Designer",
    online: true,
    unread: 2,
    messages: [
      { id: "m1", sender: "them", text: "Hey! Are you joining the hackathon?", time: "10:24 AM" },
      { id: "m2", sender: "me", text: "Yes! Let's do it together ✨", time: "10:25 AM" },
    ],
  },
  {
    id: "chat-dev-community",
    name: "Dev Community",
    role: "Community Thread",
    online: true,
    unread: 1,
    messages: [
      { id: "m3", sender: "them", text: "New post in Web Dev: React 19 patterns", time: "9:40 AM" },
    ],
  },
  {
    id: "chat-rahul",
    name: "Rahul Mehta",
    role: "Full Stack Engineer",
    online: false,
    unread: 0,
    messages: [
      { id: "m4", sender: "me", text: "Can you review the API schema tonight?", time: "Yesterday" },
      { id: "m5", sender: "them", text: "Sure! Sounds good.", time: "Yesterday" },
    ],
  },
  {
    id: "chat-rafter",
    name: "Rafter Team",
    role: "Official Support",
    online: true,
    unread: 0,
    messages: [
      {
        id: "m6",
        sender: "them",
        text: "Welcome to Rafter! Explore jobs, courses, communities, and events anytime.",
        time: "Mon",
      },
    ],
  },
];

export const INITIAL_NOTIFICATIONS: DemoNotification[] = [
  {
    id: "notif-1",
    tab: "Activity",
    title: "New job match for you",
    subtitle: "Frontend Developer at Google (Remote) matches your Next.js skills.",
    timeAgo: "2m ago",
    unread: true,
    href: "/jobs/frontend-developer-google",
    avatarName: "Google",
  },
  {
    id: "notif-2",
    tab: "Activity",
    title: "Ananya Sharma liked your post",
    subtitle: "\"Looking for 2 teammates for the Rafter Hackathon!\"",
    timeAgo: "5m ago",
    unread: true,
    href: "/communities/web-developers",
    avatarName: "Ananya Sharma",
  },
  {
    id: "notif-3",
    tab: "System",
    title: "Rafter Hackathon is live!",
    subtitle: "Registrations are open for Dec 20 – 22, 2025.",
    timeAgo: "10m ago",
    unread: true,
    href: "/events/rafter-hackathon",
    avatarName: "Rafter",
  },
  {
    id: "notif-4",
    tab: "Messages",
    title: "Dev Community replied",
    subtitle: "5 new replies in Web Developers thread.",
    timeAgo: "1h ago",
    unread: false,
    href: "/messages",
    avatarName: "Dev Community",
  },
];

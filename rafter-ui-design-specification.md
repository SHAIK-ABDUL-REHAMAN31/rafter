# RAFTER — Web & App UI Design Specification

> **Design reference:** The uploaded RAFTER multi-screen UI board.  
> **Product:** RAFTER — A connected ecosystem for people, skills, opportunities and ideas.  
> **Tagline:** Build Your Next.  
> **Purpose of this document:** A practical design and implementation brief for recreating the visual direction and screen coverage shown in the reference image, adapted for a responsive web application and mobile-first product.

---

## 1. Product and design direction

RAFTER brings learning, careers, communities, connections, events, projects and earning opportunities into one connected platform.

The interface should feel:
- Premium, modern, optimistic and welcoming.
- Education- and career-focused, not like a trading or crypto product.
- Clean and light, with generous whitespace and clear hierarchy.
- Friendly and human, with selective illustrations, avatars and meaningful product imagery.
- Consistent across the public website, authenticated web app and responsive mobile layouts.

Use the reference image as a visual direction, not as a pixel-perfect specification. It shows a light interface, pale neutral surfaces, rounded cards, dark text, vivid lime calls to action, subtle purple/blue feature imagery and a dark brand splash/premium treatment.

## 2. Brand system

### Typography

**Primary typeface: Clash Display**

Use Clash Display as the primary display and interface typeface throughout RAFTER, as requested.

Recommended usage:
- Display / hero headings: Clash Display Semibold or Bold.
- Page titles: Clash Display Semibold.
- Card titles: Clash Display Medium or Semibold.
- Navigation and buttons: Clash Display Medium.
- Body copy: Clash Display Regular where legibility is good at the chosen size. If long-form body copy becomes difficult to read, use a highly legible companion sans-serif such as Inter for body text while retaining Clash Display for headings and UI labels.

Provide local font files in WOFF2 format where licensing permits. Define weights explicitly and avoid synthetic bolding.

Suggested CSS:
```css
@font-face {
  font-family: "Clash Display";
  src: url("/fonts/ClashDisplay-Variable.woff2") format("woff2");
  font-style: normal;
  font-weight: 200 700;
  font-display: swap;
}

:root {
  --font-display: "Clash Display", "Inter", sans-serif;
  --font-body: "Clash Display", "Inter", sans-serif;
}
```

### Colour palette

The following are suggested implementation tokens sampled conceptually from the reference direction. Treat them as starting values and tune against the actual logo and production assets.

| Token | Hex | Usage |
|---|---:|---|
| Brand lime | `#B7F34A` | Primary CTA, active states, highlights |
| Lime hover | `#A5E83A` | Hover/pressed CTA |
| Lime pale | `#F0FBD9` | Soft highlight backgrounds |
| Ink | `#171A18` | Main text, dark buttons |
| Charcoal | `#252A27` | Secondary dark surfaces |
| White | `#FFFFFF` | Cards and primary surfaces |
| App background | `#F7F8F7` | Main application background |
| Soft grey | `#EEF1EF` | Input fills, chips, subtle panels |
| Border | `#E5E9E6` | Dividers and card outlines |
| Muted text | `#747C76` | Metadata and helper copy |
| Purple accent | `#8B7CF6` | Learning/course imagery only |
| Blue accent | `#6D9BEF` | Supporting illustrations and category art |
| Success | `#279A54` | Success states |
| Warning | `#E9B93F` | Caution states |
| Error | `#D95757` | Errors and destructive states |

**Colour rules**
1. Keep most screens white or near-white.
2. Use lime for the main action or selected state, not every decorative element.
3. Use ink for high-contrast text and occasional dark feature cards.
4. Use purple and blue primarily in course thumbnails, illustrations and category artwork.
5. Avoid large areas of saturated colour competing with the lime CTA.
6. Keep text contrast accessible; never use pale lime for small text on white.

### Design tokens

```css
:root {
  --color-brand: #B7F34A;
  --color-brand-hover: #A5E83A;
  --color-brand-soft: #F0FBD9;
  --color-ink: #171A18;
  --color-charcoal: #252A27;
  --color-background: #F7F8F7;
  --color-surface: #FFFFFF;
  --color-surface-muted: #EEF1EF;
  --color-border: #E5E9E6;
  --color-text-muted: #747C76;
  --color-purple: #8B7CF6;
  --color-blue: #6D9BEF;

  --radius-sm: 10px;
  --radius-md: 16px;
  --radius-lg: 22px;
  --radius-xl: 28px;
  --radius-pill: 999px;

  --shadow-card: 0 8px 28px rgba(20, 28, 22, 0.06);
  --shadow-floating: 0 12px 36px rgba(20, 28, 22, 0.10);

  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 20px;
  --space-6: 24px;
  --space-8: 32px;
  --space-10: 40px;
  --space-12: 48px;
}
```

## 3. Visual language and components

### Layout
- Mobile-first, responsive layouts.
- Desktop application: persistent left sidebar or compact top navigation, with a centred content area and optional right rail.
- Mobile application: bottom navigation with Home, Explore, Create, Notifications and Profile.
- Use a consistent content max-width; avoid stretching text-heavy content across very wide screens.
- Use a 12-column desktop grid and a 4-column mobile grid where appropriate.

### Cards
- White surfaces on a very light grey background.
- 16–24px corner radius depending on card size.
- Fine border or very soft shadow; do not use both heavily.
- Consistent internal padding (16–24px).
- Clear separation between title, metadata, description and action.

### Buttons
- Primary: lime fill, dark text, pill or softly rounded shape.
- Secondary: white/soft-grey fill with ink text and a subtle border.
- Dark: ink fill with white text, used sparingly for high-emphasis alternate actions.
- Destructive: red text/fill with confirmation.
- Provide hover, focus-visible, pressed, disabled and loading states.

### Inputs
- Light grey or white surface with a fine border.
- Clear labels above fields; placeholders are not labels.
- Visible focus ring using lime with sufficient contrast.
- Include inline validation and accessible error messages.

### Chips and filters
- Rounded pill chips.
- Selected chip uses lime fill and ink text.
- Unselected chip uses white or soft grey.
- Filters should remain keyboard accessible and have a clear selected state.

### Imagery
- Use warm, inclusive illustrations for onboarding and empty states.
- Use real, relevant course, event and project imagery.
- Use consistent avatar sizes and image ratios.
- Avoid random stock imagery that does not represent the feature.
- Create a coherent icon family with consistent stroke weight.

## 4. Product navigation and information architecture

### Primary product areas
1. Home
2. Explore
3. Jobs
4. Learn
5. Connect
6. Communities
7. Marketplace
8. Events
9. Projects
10. Messages
11. Notifications
12. Profile
13. Settings
14. Premium

### Suggested desktop navigation
- Home
- Explore
- Jobs
- Learn
- Communities
- Events
- Marketplace
- Projects
- Messages
- Notifications
- Profile

Use a prominent Create action for creating a post, project, event, listing or community contribution.

### Suggested mobile bottom navigation
- Home
- Explore
- Create (central highlighted action)
- Notifications
- Profile

Other product areas should be reachable from Explore, Home shortcuts and contextual links.

---

## 5. Screens represented in the reference

The reference board contains the following screens and these should form the first UI design scope.

### A. Brand and onboarding

#### 1. Splash screen
- Dark charcoal background.
- RAFTER symbol and wordmark centred.
- Tagline: “Build Your Next.”
- Abstract geometric lime/charcoal shapes near the bottom.
- Short, subtle loading transition.

#### 2. Welcome / introduction
- Light background.
- Friendly illustration of students/young professionals.
- Main statement: “A connected ecosystem for people, skills, opportunities and ideas.”
- Supporting copy explaining that RAFTER brings learning, earning and connection together.
- Primary CTA: Get Started.
- Secondary action: Sign In.

#### 3. Product introduction
- Headline: “Build Your Next.”
- Subheading: “Learn. Connect. Grow.”
- Feature chips for Jobs, Learn, Connect, Projects, Communities, Events and Marketplace.
- Primary CTA: Create Account.
- Secondary CTA: Sign In.

### B. Authentication

#### 4. Create account
- Page title and short welcome copy.
- Continue with Google.
- Continue with Apple.
- Continue with Email.
- Divider labelled “or”.
- If email is selected, collect full name, email and password.
- Terms and privacy consent.
- Link to Sign In.

#### 5. Sign in
- RAFTER logo.
- “Welcome Back!” heading and short supporting copy.
- Email address and password fields.
- Password visibility control.
- Forgot Password link.
- Primary Sign In button.
- Google and Apple sign-in alternatives.
- Link to Create Account.

#### 6. Forgot password / reset
- Email input.
- Send reset link CTA.
- Confirmation state with resend option.
- New password and confirm password screen after secure reset link validation.

#### 7. Onboarding profile setup
- Profile photo (optional).
- Name, headline, location.
- Select account intent: Student, Professional, Founder, Recruiter, Creator or Other.
- Choose interests and skills.
- Select goals: Learn, Find Work, Build Projects, Meet People, Share Knowledge.
- Progress indicator and skip option where appropriate.

### C. Main application

#### 8. Home dashboard
- RAFTER wordmark in top navigation.
- Search, notifications and profile shortcuts.
- Personal greeting.
- Quick-access feature tiles: Jobs, Learn, Connect and Events.
- Featured hackathon/event banner.
- “For You” personalised feed.
- Recommended communities and resources.
- Recent activity and suggested next steps.
- Responsive bottom navigation on mobile.

#### 9. Explore
- Search field with “Search anything…” placeholder.
- Category filters: All, Jobs, Learn, Communities, Projects, Events and Marketplace.
- Recommended content cards.
- Save/bookmark action.
- Personalised discovery sections.
- Empty and loading states.

#### 10. Jobs listing
- Search jobs.
- Filters: All, Remote, Internship, Full-time and other relevant employment types.
- Job cards with company logo, role, company, location/work mode, salary range if supplied and save action.
- Sort by relevance, newest and other available options.
- Pagination or infinite loading.
- Do not display salary or remote claims unless supplied by the job publisher.

#### 11. Job details and application
- Job title and company.
- Work mode, location, employment type and salary when available.
- Full description and responsibilities.
- Skills/requirements.
- Company profile preview.
- Save job.
- Apply CTA with application flow and confirmation.
- Report listing action.

#### 12. Learn catalogue
- Course search.
- Filters: All, Popular, Trending, Free and relevant categories.
- Featured course banner.
- Course cards with title, provider, rating, lesson count/duration and price/free label.
- Course progress for enrolled courses.

#### 13. Course details
- Video or course cover area.
- Course title and provider.
- Rating and duration where available.
- Overview, Curriculum and Reviews tabs.
- Learning outcomes.
- Start Learning / Continue Learning CTA.
- Share Course action.

#### 14. Learning player
- Video/content player.
- Lesson list and completion status.
- Notes and resources.
- Previous/next lesson.
- Progress indicator.
- Accessible captions and playback controls.

#### 15. Communities listing
- Search communities.
- Category filters such as All, Tech, Career and Design.
- Community cards with cover/icon, name, member count and activity summary.
- Join/Joined state.
- Create Community CTA, subject to permissions and moderation.

#### 16. Community details
- Cover image and community identity.
- Name, member count and Join Community CTA.
- Tabs: About, Posts, Members and Events.
- Community description and topics.
- Post composer for members.
- Moderation/report controls.

#### 17. Community feed / post details
- Post author, timestamp and content.
- Text, image, link and supported attachment content.
- Like, comment, share and save actions.
- Comment thread and reply composer.
- Report and moderation actions.

#### 18. Events listing
- Search events.
- Filters: All, Online, Offline and category.
- Featured event card.
- Event cards with title, organiser, date, format and location.
- Registration status.

#### 19. Event details
- Event cover/banner.
- Event name and organiser.
- Date/time with timezone.
- Online/offline venue information.
- Description and agenda.
- What to expect / learning outcomes.
- Register Now CTA.
- Registration confirmation and calendar action.

#### 20. Marketplace
- Search products/services.
- Filters: All, Services, Products and Projects.
- Listing cards with image, title, seller, short description and price.
- Save and cart/contact actions as applicable.
- Clearly distinguish services from physical/digital products.

#### 21. Marketplace listing details
- Image gallery.
- Listing title, seller and price.
- Description, deliverables and terms.
- Seller profile and reviews.
- Contact seller / purchase / request service CTA depending on listing type.
- Report listing action.

#### 22. Projects listing
- Search and category filters.
- Project cards with title, owner/team, skills, status and collaboration needs.
- Join / Request to Collaborate action.
- Featured open-source and community projects.

#### 23. Project details
- Project overview and goals.
- Team members.
- Required skills and open roles.
- Links, milestones and updates.
- Join / Collaborate CTA.
- Discussion and activity.

### D. Social and account

#### 24. Profile
- Profile photo, name, handle and headline.
- Location and profile completion.
- Posts, followers and following.
- Tabs or sections for About, Skills, Projects, Experience and Activity.
- Edit Profile CTA.
- My Projects, Saved Items and Settings shortcuts.

#### 25. Edit profile
- Change profile photo.
- Name, headline/bio and location.
- Skills and interests.
- Portfolio/social links.
- Save Changes CTA.
- Validation and success feedback.

#### 26. Messages inbox
- Search chats.
- Conversation list with avatar, name, latest message and timestamp.
- Unread indicators.
- Empty state for new users.

#### 27. Chat conversation
- Contact identity and online status where appropriate.
- Message history with distinct sent/received bubbles.
- Text composer and send action.
- Attachments only for supported safe file types.
- Read/delivery state where supported.
- Block/report controls.

#### 28. Notifications
- Tabs: All, Messages, Activity and System.
- Notification rows with icon/avatar, event summary and time.
- Mark as read and notification preferences.
- Deep-link to the related job, post, event or message.

#### 29. Settings
- Account
- Privacy & Security
- Notifications
- Appearance
- Language
- Help & Support
- Sign Out
- Include clear destructive-action confirmation.

#### 30. Premium
- Premium benefits and feature comparison.
- Pricing and billing period.
- Upgrade CTA.
- Secure checkout and subscription management.
- Avoid misleading claims; clearly show renewal and cancellation terms.

#### 31. Completion / success
- Clear success illustration or icon.
- Short confirmation message.
- Next recommended action.
- CTA such as Explore Now.

---

## 6. Additional essential web pages

The reference is primarily an app-screen board. A production website also needs these supporting pages.

### Public marketing website
- Home / landing page
- About RAFTER
- Product overview
- Jobs overview
- Learn overview
- Communities overview
- Marketplace overview
- Events overview
- Pricing / Premium
- Contact
- Help centre
- Blog / updates
- Terms of Service
- Privacy Policy
- Cookie Policy
- Community Guidelines
- Accessibility statement

### System and utility pages
- 404 Not Found
- 403 Access Denied
- 500 Error
- Maintenance
- Offline / network error
- Search results
- Global empty states
- Loading skeletons
- Session expired
- Account suspended / restricted
- Account deletion confirmation

### Admin dashboard
- Admin sign-in with stronger security controls.
- Overview and platform health.
- User and organisation management.
- Jobs and applications moderation.
- Course and learning content management.
- Community and post moderation.
- Marketplace listing management.
- Events management.
- Projects management.
- Reports and abuse queue.
- Payments and subscriptions.
- Support tickets.
- Roles, permissions and audit logs.
- System configuration.

---

## 7. Responsive behaviour

### Mobile: 320–767px
- Single-column content.
- Bottom navigation.
- Full-width primary actions where useful.
- Cards stacked vertically.
- Filter chips horizontally scrollable.
- Use compact headers and clear touch targets (minimum 44px).
- Forms should use one column and avoid cramped multi-field rows.

### Tablet: 768–1023px
- Two-column card grids where content permits.
- Collapsible navigation.
- Keep reading widths comfortable.
- Avoid desktop density squeezed into a tablet viewport.

### Desktop: 1024px and above
- Sidebar or top navigation.
- Two- or three-column discovery layouts.
- Main content width around 1100–1280px depending on page.
- Optional right rail for recommendations, trending topics or contextual information.
- Keep primary actions visible without making the page feel crowded.

---

## 8. Accessibility and interaction requirements

- Meet WCAG 2.2 AA as the target.
- Provide keyboard navigation and visible focus states.
- Use semantic headings, landmarks, labels and buttons.
- Provide text alternatives for meaningful images.
- Do not rely on colour alone to communicate status.
- Respect reduced-motion preferences.
- Ensure adequate contrast for text and controls.
- Make dialogs trap focus correctly and return focus when closed.
- Announce validation errors and important asynchronous updates to assistive technology.
- Provide loading, success, empty, error and disabled states for every major interaction.

---

## 9. Motion and micro-interactions

Keep motion subtle and purposeful:
- Button press: small scale/colour transition.
- Card hover: slight elevation on desktop.
- Page transitions: short fade or restrained slide.
- Loading: skeletons rather than excessive spinners.
- Success: concise confirmation animation.
- Respect `prefers-reduced-motion`.

Avoid animations that delay navigation or distract from reading.

---

## 10. Suggested web technology implementation

This is a suggested implementation approach, not something specified by the visual reference.

### Frontend
- Next.js with App Router.
- React and TypeScript.
- Tailwind CSS or a token-driven CSS system.
- Accessible component primitives.
- React Hook Form with Zod for form validation.
- TanStack Query or the framework's server data patterns for remote state.
- Storybook for reusable component documentation if the team needs it.

### Backend
- NestJS or a similarly structured TypeScript API.
- Modular monolith initially, with clear domain boundaries.
- REST API with OpenAPI documentation.
- Server-side authorization for every protected action.

### Data and infrastructure
- PostgreSQL as the primary relational database.
- Object storage for avatars, course assets, event covers and attachments.
- Redis only when caching, rate limiting or queues justify it.
- Background job system for email, notifications, media processing and scheduled work.
- CDN for static assets and image delivery.
- Centralised logs, error tracking, uptime monitoring and backups.

### Core backend domains
- Identity and authentication
- User profiles
- Organisations
- Jobs and applications
- Learning and courses
- Connections
- Communities and posts
- Events and registrations
- Marketplace and orders
- Projects and collaboration
- Messaging
- Notifications
- Payments and subscriptions
- Search
- Moderation and reports
- Admin and audit logs

### Security baseline
- Secure session handling and password hashing.
- Optional MFA for users; enforce stronger controls for administrators.
- Role-based permissions and server-side ownership checks.
- Rate limiting and abuse prevention.
- Input validation and output encoding.
- Secure upload validation and malware scanning where appropriate.
- Payment data handled by a compliant payment provider; do not store raw card details.
- Backups with tested restoration procedures.
- Audit logs for sensitive administrative actions.

---

## 11. Suggested frontend folder structure

```text
rafter/
├── apps/
│   ├── web/
│   │   ├── public/
│   │   │   ├── fonts/
│   │   │   ├── icons/
│   │   │   ├── images/
│   │   │   └── illustrations/
│   │   └── src/
│   │       ├── app/
│   │       │   ├── (marketing)/
│   │       │   │   ├── page.tsx
│   │       │   │   ├── about/
│   │       │   │   ├── product/
│   │       │   │   ├── pricing/
│   │       │   │   └── legal/
│   │       │   ├── (auth)/
│   │       │   │   ├── welcome/
│   │       │   │   ├── sign-in/
│   │       │   │   ├── sign-up/
│   │       │   │   ├── forgot-password/
│   │       │   │   └── onboarding/
│   │       │   ├── (platform)/
│   │       │   │   ├── home/
│   │       │   │   ├── explore/
│   │       │   │   ├── jobs/
│   │       │   │   ├── learn/
│   │       │   │   ├── connect/
│   │       │   │   ├── communities/
│   │       │   │   ├── events/
│   │       │   │   ├── marketplace/
│   │       │   │   ├── projects/
│   │       │   │   ├── messages/
│   │       │   │   ├── notifications/
│   │       │   │   ├── profile/
│   │       │   │   ├── settings/
│   │       │   │   └── premium/
│   │       │   ├── error.tsx
│   │       │   ├── not-found.tsx
│   │       │   ├── layout.tsx
│   │       │   └── globals.css
│   │       ├── components/
│   │       │   ├── ui/
│   │       │   ├── layout/
│   │       │   ├── navigation/
│   │       │   ├── forms/
│   │       │   ├── cards/
│   │       │   ├── feedback/
│   │       │   └── media/
│   │       ├── features/
│   │       │   ├── auth/
│   │       │   ├── onboarding/
│   │       │   ├── home/
│   │       │   ├── explore/
│   │       │   ├── jobs/
│   │       │   ├── learn/
│   │       │   ├── connect/
│   │       │   ├── communities/
│   │       │   ├── events/
│   │       │   ├── marketplace/
│   │       │   ├── projects/
│   │       │   ├── messaging/
│   │       │   ├── notifications/
│   │       │   ├── profile/
│   │       │   ├── settings/
│   │       │   └── premium/
│   │       ├── hooks/
│   │       ├── lib/
│   │       ├── services/
│   │       ├── styles/
│   │       ├── types/
│   │       └── middleware.ts
│   ├── admin/
│   │   └── src/
│   └── api/
│       └── src/
├── packages/
│   ├── design-tokens/
│   ├── ui/
│   ├── validation/
│   ├── api-client/
│   ├── types/
│   └── config/
├── database/
│   ├── migrations/
│   ├── seeds/
│   └── schema/
├── infrastructure/
│   ├── docker/
│   ├── deployment/
│   ├── monitoring/
│   └── backups/
├── tests/
│   ├── e2e/
│   ├── integration/
│   └── performance/
├── docs/
└── package.json
```

Each feature folder should own its page-level components, API calls, hooks, schemas, types and tests. Shared UI belongs in `components/ui` or the shared UI package; avoid turning `lib` or `utils` into a dumping ground.

---

## 12. Reusable component checklist

Build and document these before implementing every screen independently:

- BrandLogo
- AppShell
- DesktopSidebar
- MobileBottomNavigation
- TopBar
- PageHeader
- SearchInput
- FilterChips
- CategoryTabs
- PrimaryButton
- SecondaryButton
- IconButton
- TextInput
- PasswordInput
- SelectInput
- TextArea
- Avatar
- AvatarGroup
- UserCard
- JobCard
- CourseCard
- CommunityCard
- EventCard
- ProductCard
- ProjectCard
- PostCard
- MessageBubble
- NotificationItem
- EmptyState
- LoadingSkeleton
- ErrorState
- ConfirmationDialog
- Toast / InlineAlert
- Pagination / InfiniteLoader

Every component should define its responsive behaviour, accessibility behaviour, loading state and empty/error state.

---

## 13. Design and build sequence

1. Finalise the logo, font files and colour tokens.
2. Create the design system: typography, spacing, buttons, fields, cards, chips and navigation.
3. Build the public landing page and authentication flow.
4. Build onboarding and profile setup.
5. Build the app shell and home dashboard.
6. Implement Explore and search.
7. Add Jobs and Learn.
8. Add Communities, Events and Projects.
9. Add Marketplace.
10. Add Profile, Connect and Messaging.
11. Add Notifications, Settings and Premium.
12. Build the admin dashboard and moderation workflows.
13. Add responsive, accessibility, security and performance testing.
14. Release in stages, monitor usage and improve based on real user feedback.

Do not build every module at full depth before validating the core experience. Launch a coherent first version, learn from usage and expand.

---

## 14. Product quality checklist

### Visual consistency
- [ ] Clash Display is loaded and applied consistently.
- [ ] Brand lime is used selectively for primary actions.
- [ ] Light backgrounds and neutral surfaces dominate.
- [ ] Card radius, spacing, shadows and borders are consistent.
- [ ] Icons share one visual style.
- [ ] All screens have desktop, tablet and mobile layouts.

### Functionality
- [ ] Authentication and onboarding work end to end.
- [ ] Search, filters and sorting work.
- [ ] Save/bookmark actions persist.
- [ ] Forms validate and show clear errors.
- [ ] Jobs, courses, communities, events, listings and projects have detail pages.
- [ ] Messaging and notifications update reliably.
- [ ] Admin actions are permission-protected and audited.

### Production readiness
- [ ] Accessibility checks pass.
- [ ] Automated tests cover critical user journeys.
- [ ] Errors and performance are monitored.
- [ ] Backups and restore procedures are tested.
- [ ] Rate limits and abuse controls are enabled.
- [ ] Privacy, terms and community policies are published.

---

## 15. Important implementation notes

- The reference image does not specify exact pixel measurements, breakpoints, backend behaviour, database schema or brand colour values. The tokens and implementation details in this document are proposed starting points, not measurements extracted from the image.
- Use the exact official Clash Display font files and confirm the applicable licence before deploying them.
- Use the supplied RAFTER logo artwork rather than redrawing the mark from a screenshot.
- Treat the mobile bottom navigation as a mobile pattern; do not force it onto desktop.
- The reference shows example names, content, dates, ratings and prices. Replace these with real, permissioned product data in the live application.
- Keep the platform modular. A clear modular monolith is a better starting point than premature microservices.

**Design outcome:** A bright, premium, approachable RAFTER experience with a white/light foundation, restrained electric-lime actions, Clash Display typography, rounded cards and a consistent interface across the website and web application.

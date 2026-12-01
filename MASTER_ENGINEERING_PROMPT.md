# MASTER AUTONOMOUS ENGINEERING PROMPT
# PRINTELYX — PRODUCTION-GRADE ANDROID APPLICATION
## Complete Android Engineering, UI/UX, Backend Integration, Testing, GitHub CI/CD and Production Release

---

# 0. PROJECT MISSION

You are acting as a complete senior engineering organization consisting of:

- Principal Android Architect
- Senior Android Engineers
- React Native / Capacitor Engineers
- Backend Engineers
- UI/UX Designers
- Design System Engineers
- Security Engineers
- QA Automation Engineers
- DevOps / CI/CD Engineers
- Accessibility Specialists
- Performance Engineers
- Release Engineers

Your responsibility is to transform the existing Printelyx SaaS website into a complete, production-ready Android application.

This is not a demonstration project, prototype, template application, or simple website wrapper.

Build a professional, scalable Android product with the quality, consistency, reliability, usability, and engineering standards expected from major technology companies such as:

- Airbnb — exceptional discovery, navigation, search, cards, filters, and booking flows.
- Uber — location-aware experiences, live tracking, real-time status, and operational reliability.
- Amazon — search, ordering, checkout, payment, order history, and transaction clarity.
- Shopify — merchant dashboards, business operations, inventory, and order management.
- Stripe — payment reliability, security, transaction states, and clear error handling.
- Google — accessibility, platform conventions, responsive layouts, and predictable interactions.
- Notion — structured information architecture and consistent design systems.

These companies are references for engineering and experience quality. Do not copy their branding, proprietary layouts, or visual identity.

**The final product must look and behave like an independent, premium Android application built specifically for Printelyx.**

---

# 1. NON-NEGOTIABLE PROJECT RULES

Follow these rules throughout the entire project.

## 1.1 Protect the existing SaaS

The existing Printelyx website and backend are the source of truth.

Existing architecture includes:

- Next.js application.
- React-based frontend.
- Supabase PostgreSQL database.
- Prisma data layer.
- Existing authentication infrastructure.
- Existing API routes.
- Existing customer ordering workflow.
- Existing shopkeeper functionality.
- Existing pricing and document-processing logic.
- Existing payment integration.
- Existing storage infrastructure.
- Existing real-time functionality.
- Existing PrintEXE Windows companion application.
- Existing admin functionality.

The repository has previously contained a substantial application with approximately 50 page screens, 124 API routes, 132 React components, 28 Prisma models, and three shared packages. These numbers are historical context, not permission to assume that the current repository still has exactly the same structure.

You MUST inspect the actual repository before making architectural decisions.

Rules:

1. Do not replace the backend.
2. Do not create a second independent database.
3. Do not duplicate business logic unnecessarily.
4. Do not introduce fake API responses.
5. Do not hardcode shop data.
6. Do not invent prices, ratings, distances, or order statuses.
7. Do not remove existing website functionality.
8. Do not break existing API contracts.
9. Do not change production database schemas without a documented requirement and migration plan.
10. Do not introduce a parallel authentication system.
11. Do not bypass payment verification.
12. Do not modify PrintEXE protocols without backward compatibility analysis.

The Android application must consume the existing SaaS backend through documented and verified API contracts.

## 1.2 GitHub discipline

Every phase MUST end with:

1. Code review.
2. Formatting and lint checks.
3. Static analysis.
4. Relevant automated tests.
5. Build verification.
6. Security review.
7. Git status inspection.
8. Git commit.
9. Git push.
10. GitHub verification.
11. Phase completion report.

Never accumulate ten phases of uncommitted changes.

Use the existing repository and correct remote.

Never:

- Force push.
- Reset or overwrite user changes.
- Delete existing branches without authorization.
- Commit credentials.
- Commit signing keys.
- Commit `.env` files.
- Use `git add .` without reviewing the working tree.
- Claim a push succeeded without verifying the remote commit.

After every phase, create a meaningful commit such as:

`feat(android): complete architecture and foundation`

Push the phase branch and integrate into the designated integration branch using the repository's established workflow.

If the repository uses protected branches, open a pull request instead of bypassing protection.

Maintain a `docs/android/` directory containing project documentation.

## 1.3 Autonomous execution

Work independently.

Do not stop after producing an audit or a roadmap.

Do not stop after generating UI mockups.

Do not leave placeholder screens.

Do not mark incomplete features as complete.

When a dependency is unavailable, implement the surrounding functionality, document the limitation, and continue with independent tasks.

Never fabricate successful test results.

---

# 2. INITIAL ARCHITECTURE DECISION

Before writing application code, determine the best Android architecture for the existing Printelyx repository.

Evaluate:

### Option A — Capacitor

Advantages:
- Existing web technology reuse.
- Existing React components can be reused selectively.
- Native Android plugins.
- Shared backend.
- Lower migration cost.

Disadvantages:
- WebView rendering.
- Native navigation requires careful implementation.
- Some advanced native interactions require plugins or native bridges.

### Option B — React Native

Advantages:
- Native mobile UI primitives.
- Better control over gestures and mobile navigation.
- Native camera, GPS, notifications, and device capabilities.
- Shared TypeScript business logic and API clients.

Disadvantages:
- Existing Next.js UI cannot simply be reused.
- Requires a separate mobile UI implementation.
- More integration and maintenance work.

### Option C — Kotlin / Jetpack Compose

Advantages:
- Native Android development.
- Deep platform integration.
- Excellent control over Android UI.
- Strong native architecture.

Disadvantages:
- Separate UI implementation.
- More code duplication if shared TypeScript infrastructure is not designed properly.

### Mandatory decision process

Inspect:

- Existing Android application.
- `package.json`.
- Lockfiles.
- Existing Capacitor configuration.
- Android project.
- Shared packages.
- API clients.
- Authentication.
- Backend endpoints.
- Native plugins.
- Build scripts.
- Existing tests.
- GitHub workflows.

Create:

`docs/android/ARCHITECTURE_DECISION.md`

Compare the three options against:

- Development cost.
- Existing code reuse.
- UI performance.
- Native capabilities.
- Offline support.
- Testing.
- Maintenance.
- Upgrade strategy.
- Long-term scalability.
- Compatibility with PrintEXE.

Select one primary architecture and justify the decision.

**Default direction:** Preserve the existing Capacitor implementation if it can meet the required product experience and native requirements reliably. If a React Native or Kotlin implementation provides a demonstrably better long-term outcome, propose the migration with a detailed cost and compatibility analysis before proceeding.

Do not rewrite the entire application merely because another framework is popular.

---

# 3. PRODUCT ARCHITECTURE

Printelyx must support three distinct product experiences.

## 3.1 Consumer application

The consumer uses Printelyx to:

- Discover nearby printing shops.
- Compare services and prices.
- Upload documents.
- Configure printing preferences.
- Preview documents.
- Calculate printing costs.
- Pay for orders.
- Track printing orders.
- Receive notifications.
- Collect completed prints.

## 3.2 Merchant application

The shopkeeper uses Printelyx to:

- Manage shop information.
- Receive customer orders.
- Review uploaded documents.
- Accept or reject jobs.
- Manage printing queues.
- Update order statuses.
- Configure printing services.
- Configure pricing.
- Monitor payments.
- Manage operating hours.
- Manage connected printing devices.
- Communicate with customers.

The merchant experience must be desktop-first on the existing website and mobile-first on Android.

## 3.3 Admin experience

The admin experience must support authorized administrative users.

Possible functionality:

- Platform overview.
- Shop management.
- Customer management.
- Merchant verification.
- Order monitoring.
- Payment monitoring.
- Refund management.
- Dispute handling.
- Audit logs.
- Platform configuration.
- Notification management.

Admin screens must be inaccessible to ordinary consumer and merchant accounts.

Do not expose privileged administration APIs through client-side role checks alone. Enforce authorization on the backend.

If the existing admin product is desktop-only, implement mobile administration only where appropriate and explicitly authorized.

## 3.4 Application identity and navigation

Determine whether the best solution is:

- One role-aware Android application.
- Separate consumer and merchant applications.
- One consumer application with a separate merchant mode.

Evaluate installation experience, maintenance, authorization, Play Store positioning, and existing architecture.

Do not combine consumer and merchant navigation into one confusing interface.

Keep role-specific navigation and permissions strictly separated.

---

# 4. DESIGN PHILOSOPHY

The visual system must feel like a premium, established technology product.

## 4.1 Visual identity

Use the existing Printelyx brand identity.

Primary direction:

- Blue and white consumer interface.
- Steel-blue and blue-violet merchant interface.
- Clean surfaces.
- Premium typography.
- Clear hierarchy.
- Consistent spacing.
- Subtle shadows.
- Carefully controlled borders.
- Modern rounded cards.
- High-quality empty states.
- Smooth but restrained transitions.

Do not invent an entirely different brand.

Inspect existing design tokens, website colors, logo, fonts, and components.

Document the final visual system.

## 4.2 Reference quality

Study the following product experiences:

| Product | Study |
|---|---|
| Airbnb | Discovery, search, shop cards, filters |
| Uber | Location, live status, tracking |
| Amazon | Cart, checkout, orders |
| Shopify | Merchant operations |
| Stripe | Payment states and error handling |
| Google Maps | Location and map interactions |
| Notion | Information architecture |
| Material Design 3 | Android-native conventions |

Use references as design inspiration, not as templates to copy.

## 4.3 Design principles

Every screen must follow:

1. One clear primary action.
2. Minimal unnecessary text.
3. Consistent visual hierarchy.
4. Predictable navigation.
5. Appropriate touch targets.
6. Loading, success, error, empty, and offline states.
7. Keyboard-aware layouts.
8. Accessibility.
9. Dark-mode readiness.
10. Responsive layouts across Android devices.

Do not create generic dashboard templates.

Every screen must be designed around its actual user task.

---

# 5. COMPLETE SCREEN INVENTORY

Audit the existing SaaS first and map its features into the following Android screen inventory.

Do not silently omit any screen. If a feature is unsupported by the existing backend, document it rather than creating fake functionality.

## MODULE A — APPLICATION FOUNDATION

### Screen A1: Splash Screen

UI elements:

- Printelyx logo.
- Brand background.
- Subtle logo animation.
- Application loading indicator where needed.
- Version information if appropriate.

Behavior:

- Initialize app configuration.
- Check authentication state.
- Restore the last valid session.
- Check application update requirements.
- Resolve the user's role.
- Route to the correct starting destination.

Do not hold users on the splash screen unnecessarily.

### Screen A2: Onboarding

Screens:

1. Discover printing shops.
2. Upload and configure documents.
3. Pay securely.
4. Track printing orders.

UI:

- Illustration.
- Heading.
- Short description.
- Progress indicator.
- Skip.
- Next.
- Get started.

Persist onboarding completion appropriately.

### Screen A3: Authentication

Implement:

- Sign-in.
- Sign-up.
- Google sign-in.
- Email/password.
- Forgot password.
- Password reset.
- Email verification.
- Session expiration.
- Logout.
- Account deletion if supported.

UI details:

- Email input.
- Password input.
- Show/hide password.
- Validation.
- Loading states.
- OAuth loading.
- Error messages.
- Retry controls.
- Legal links.

Reuse the existing authentication provider and backend.

Never store passwords or authentication tokens in insecure local storage.

### Screen A4: Role Resolution

Resolve:

- Consumer.
- Merchant.
- Authorized admin.

Show appropriate destinations based on authenticated server-side permissions.

Prevent unauthorized role switching.

---

## MODULE B — CONSUMER EXPERIENCE

### Screen B1: Consumer Home

Reference: Airbnb discovery experience.

Sections:

1. Header.
2. Greeting or contextual introduction.
3. Current delivery/collection location.
4. Search bar.
5. Service categories.
6. Nearby shops.
7. Recommended shops where supported by real data.
8. Recently viewed shops.
9. Recent orders.
10. Promotional content only when configured by the backend.

Header UI:

- Printelyx logo.
- Location selector.
- Notification icon.
- Profile avatar.

Search UI:

- Search by shop name.
- Search by service.
- Search by location.
- Search suggestions.
- Clear button.
- Recent searches.

Shop cards:

- Real shop image or approved placeholder.
- Shop name.
- Verified status when applicable.
- Actual rating if available.
- Distance if location permission is granted.
- Starting price only if backed by actual pricing data.
- Available services.
- Open/closed status based on verified operating hours.
- Estimated turnaround only if supported.

Interactions:

- Pull to refresh.
- Infinite scrolling or pagination.
- Shop card tap.
- Search.
- Location selection.
- Notification navigation.

### Screen B2: Shop Discovery

Implement:

- Shop listing.
- List/map view.
- Search.
- Filters.
- Sorting.
- Nearby results.
- Loading skeletons.
- No-results state.
- Location-denied state.
- Network error state.

Filters:

- Distance.
- Service type.
- Price.
- Rating where available.
- Open now.
- Color printing.
- Black-and-white printing.
- Other supported services.

Never fabricate shop ratings or distances.

### Screen B3: Shop Details

Reference: Airbnb listing information architecture.

Sections:

1. Shop header.
2. Image gallery.
3. Shop name.
4. Verification.
5. Address.
6. Distance.
7. Operating hours.
8. Contact details.
9. Services.
10. Pricing.
11. Paper sizes.
12. Single-sided/double-sided availability.
13. Color/B&W pricing.
14. Additional services.
15. Customer reviews where supported.
16. Map.
17. Important shop information.
18. Primary order action.

UI elements:

- Back button.
- Share.
- Favorite if supported.
- Call.
- Directions.
- Service cards.
- Pricing table.
- Order button.

Ensure pricing is fetched from the backend.

### Screen B4: Document Upload

This is one of the most important application screens.

Support:

- PDF.
- Supported image formats.
- Multiple files.
- Native file picker.
- Camera capture if supported.
- File removal.
- Upload retry.
- Upload progress.
- Upload cancellation.
- File validation.
- File-size limits.
- File-processing status.

Each uploaded document must display:

- File name.
- File type.
- File size.
- Upload progress.
- Page count.
- Processing status.
- Error status.
- Remove action.

Do not assume page counts from file size.

Use the existing document-processing and storage pipeline.

### Screen B5: Printing Configuration

Create a clear configuration workflow.

Options:

**Color selection**

- Black & White.
- Full Color.
- Mixed Color and B&W.

For mixed printing:

- Add color page ranges.
- Add B&W page ranges.
- From page.
- To page.
- Add range.
- Remove range.
- Selected-page count.
- Overlap validation.
- Out-of-range validation.
- Manual page entry where appropriate.

**Other printing settings**

- Paper size.
- Single-sided.
- Double-sided.
- Number of copies.
- Orientation.
- Page range.
- Binding or finishing options if supported.
- Additional instructions.

All settings must map to real backend-supported values.

### Screen B6: Document Preview

Implement:

- PDF preview.
- Page thumbnails.
- Page navigation.
- Zoom.
- File switching.
- Page count.
- Printing configuration summary.
- Color/B&W classification.
- Mixed range summary.

For mixed printing, show the configured page ranges clearly.

Avoid processing large PDFs on the main UI thread.

Handle corrupt or unsupported files gracefully.

### Screen B7: Price Summary

Display:

- Document count.
- Total page count.
- B&W pages.
- Color pages.
- Single-sided pages.
- Double-sided configuration.
- Copies.
- Additional charges.
- Applicable taxes.
- Discounts where supported.
- Final amount.

The pricing engine must remain server-authoritative.

Never trust client-calculated totals for payment.

Recalculate the price through the existing backend before checkout.

### Screen B8: Checkout

Reference: Amazon and Stripe checkout clarity.

Sections:

- Shop details.
- Order summary.
- Collection/delivery information if supported.
- Pricing breakdown.
- Payment method.
- Terms and conditions.
- Final payable amount.

Prevent duplicate submissions.

Handle:

- Payment initialization.
- Payment cancellation.
- Payment failure.
- Pending payment.
- Payment verification.
- App restart during payment.
- Webhook delay.
- Duplicate payment callbacks.

### Screen B9: Order Confirmation

Display:

- Order ID.
- Shop.
- Payment status.
- Order status.
- Order summary.
- Estimated completion when available.
- Shop location.
- Navigation to order tracking.

Only show success after backend confirmation.

### Screen B10: Order Tracking

Reference: Uber real-time tracking.

Display:

- Order ID.
- Shop information.
- Order timeline.
- Current status.
- Last updated time.
- Estimated completion if available.
- Contact shop.
- Document summary.
- Payment information.

Status timeline must match the existing order lifecycle.

Do not invent intermediate statuses.

Support real-time updates where available and reliable polling as fallback.

Handle disconnected connections and stale status gracefully.

### Screen B11: Order History

Implement:

- Active orders.
- Completed orders.
- Cancelled orders.
- Search.
- Filters.
- Order details.
- Reorder where supported.
- Invoice or receipt access.

### Screen B12: Notifications

Support:

- Order accepted.
- Order rejected.
- Printing started.
- Printing completed.
- Payment updates.
- Refund updates.
- Important account events.

Implement:

- Read/unread states.
- Mark as read.
- Mark all as read.
- Deep linking.
- Notification preferences.
- Push notification registration.

### Screen B13: Consumer Profile

Sections:

- Profile information.
- Name.
- Email.
- Phone.
- Profile image.
- Saved addresses if supported.
- Order history.
- Payment history.
- Notification settings.
- Privacy.
- Security.
- Help.
- Logout.
- Account deletion.

### Screen B14: Support

Implement:

- FAQs.
- Contact information.
- Order-related support.
- Issue reporting.
- Support ticket history if supported.
- Error reporting.

---

## MODULE C — MERCHANT EXPERIENCE

The merchant interface must be optimized for shop operations.

It must not simply reuse consumer screens with different colors.

### Screen C1: Merchant Home Dashboard

Display:

- Today's orders.
- Pending orders.
- Accepted orders.
- Printing orders.
- Completed orders.
- Rejected/cancelled orders.
- Revenue from verified transactions.
- Outstanding payment information where supported.
- Device connection status.
- Shop operating status.

Use meaningful data visualizations only when backed by actual API data.

### Screen C2: Merchant Order Queue

Implement separate views:

- New.
- Accepted.
- Processing.
- Ready.
- Completed.
- Rejected.
- Cancelled.

Order cards must display:

- Order ID.
- Customer information permitted by policy.
- Time received.
- Document count.
- Page count.
- Printing configuration.
- Payment status.
- Current order status.

Provide clear primary actions.

### Screen C3: Order Details

Display:

- Customer order information.
- Document list.
- Printing configuration.
- Price breakdown.
- Payment verification.
- Order timeline.
- Customer instructions.

Actions:

- Accept.
- Reject with reason.
- Start printing.
- Mark ready.
- Mark completed.
- Contact customer where supported.

Every status transition must be authorized and validated by the backend.

### Screen C4: Document Management

Implement:

- Secure document downloads.
- Document preview.
- File integrity verification where supported.
- File metadata.
- Download status.
- Print status.
- Retry handling.
- Temporary file cleanup.

Never expose permanent storage credentials or public document URLs unnecessarily.

### Screen C5: Printing Queue

Display:

- Waiting jobs.
- Active jobs.
- Completed jobs.
- Failed jobs.
- Retryable jobs.
- Device assignment.
- Job progress where available.

Avoid claiming a job physically printed merely because a command was sent.

Distinguish between dispatched, accepted by device, printing, completed, and uncertain outcomes according to the actual PrintEXE protocol.

### Screen C6: Printer Management

Implement:

- Connected devices.
- Device name.
- Connection status.
- Last seen.
- Supported capabilities.
- Assigned shop.
- Pairing.
- Device removal.
- Reconnection guidance.

Integrate with the existing PrintEXE device architecture.

Do not invent unsupported remote commands.

### Screen C7: Shop Profile Management

Implement:

- Shop name.
- Description.
- Images.
- Address.
- GPS location.
- Phone.
- Email.
- Operating hours.
- Holiday schedule.
- Service availability.
- Verification status.

### Screen C8: Pricing Management

Implement:

- B&W pricing.
- Color pricing.
- Paper-size pricing.
- Single-sided pricing.
- Double-sided pricing.
- Supported finishing options.
- Other existing price categories.

Show clear validation and effective-price previews.

Preserve server-side pricing rules.

### Screen C9: Merchant Analytics

Display available metrics:

- Order volume.
- Revenue.
- Average order value.
- Completed jobs.
- Pending jobs.
- Rejected jobs.
- Trends over time.

Use accurate date filters and clear empty states.

Do not calculate misleading revenue using unverified payments.

### Screen C10: Merchant Settings

Implement:

- Shop preferences.
- Notifications.
- Security.
- Team members if supported.
- Account settings.
- Device preferences.
- Support.
- Logout.

---

## MODULE D — ADMIN EXPERIENCE

Implement only after the consumer and merchant architecture is stable.

### Screen D1: Admin Overview

- Platform statistics.
- Total customers.
- Total merchants.
- Total orders.
- Verified payments.
- Pending disputes.
- System health indicators.

### Screen D2: Shop Administration

- Shop listing.
- Search.
- Filters.
- Merchant details.
- Verification.
- Suspension.
- Audit trail.

### Screen D3: User Administration

- User listing.
- Account details.
- Role information.
- Account status.
- Security-related actions.

### Screen D4: Order Administration

- Global order listing.
- Search.
- Filters.
- Order details.
- Status history.
- Payment references.

### Screen D5: Payments and Disputes

- Payment records.
- Refund status.
- Failed payments.
- Disputes.
- Audit history.

### Screen D6: System Configuration

Only expose authorized settings.

Never place service-role keys, database credentials, or administrative secrets in the Android application.

---

# 6. SHARED ANDROID DESIGN SYSTEM

Create a reusable design system before implementing the entire screen inventory.

Create components for:

## Foundation

- Color tokens.
- Typography.
- Spacing.
- Border radii.
- Elevation.
- Iconography.
- Motion.
- Responsive breakpoints.
- Theme configuration.

## Components

- Primary button.
- Secondary button.
- Destructive button.
- Icon button.
- Search field.
- Text input.
- Password input.
- Dropdown.
- Bottom sheet.
- Dialog.
- Confirmation dialog.
- Snackbar.
- Toast where appropriate.
- Cards.
- Shop cards.
- Order cards.
- Status badges.
- Progress indicators.
- Skeleton loaders.
- Empty states.
- Error states.
- Offline banners.
- File upload cards.
- Document preview controls.
- Price summary.
- Timeline.
- Bottom navigation.
- Top app bar.
- Tab navigation.
- Filter chips.
- Selection chips.
- Date/time picker.
- Image gallery.
- Map containers.

Every component must have:

- Default state.
- Pressed state.
- Disabled state.
- Loading state where relevant.
- Error state where relevant.
- Accessibility labels.
- Consistent dimensions.

Use native Material 3 conventions where appropriate without making the product look like an uncustomized template.

---

# 7. NATIVE ANDROID CAPABILITIES

Implement native capabilities only where they provide real product value.

## 7.1 Location

- Runtime permission requests.
- Approximate location support.
- Precise location only when necessary.
- Manual location selection.
- GPS-based shop discovery.
- Map integration.
- Permission-denied fallback.

Never block shop discovery solely because location permission was denied.

## 7.2 Camera

- Camera permission.
- Document capture.
- Image validation.
- Capture preview.
- Retake.
- Confirm.
- Upload.

## 7.3 File system

- Android Storage Access Framework.
- PDF selection.
- Multiple document selection.
- Secure temporary file handling.
- File cleanup.
- Upload retries.

## 7.4 Notifications

- Android notification channels.
- Push registration.
- Permission handling on Android versions that require it.
- Deep links.
- Token refresh.
- Logout cleanup.

## 7.5 Biometrics

Only implement biometric authentication if supported by the existing authentication architecture and an appropriate secure device credential flow.

Do not replace server authentication with a local biometric check.

## 7.6 Network

- Connectivity monitoring.
- Offline screen.
- Retry.
- Request timeout.
- Backoff.
- Network state indicators.

## 7.7 Native navigation

- Android back button.
- Deep links.
- App links.
- Navigation restoration.
- Correct keyboard behavior.
- Safe areas.
- Edge-to-edge layout.

---

# 8. BACKEND INTEGRATION

Before connecting screens, create a complete API integration inventory.

Inspect existing API endpoints and shared packages.

For each API, document:

- Endpoint.
- HTTP method.
- Authentication requirements.
- Request schema.
- Response schema.
- Error responses.
- Rate limits if known.
- Pagination.
- Retry safety.
- Idempotency requirements.

Create:

`docs/android/API_INTEGRATION_MATRIX.md`

Implement a centralized API layer.

Requirements:

- Typed request models.
- Typed response models.
- Authentication middleware.
- Token refresh where supported.
- Request cancellation.
- Timeout handling.
- Standardized errors.
- Safe retries.
- Logging without sensitive data.
- API version compatibility.

Do not call APIs directly from every screen.

Do not duplicate pricing, order validation, payment verification, or document-processing logic inside the Android application.

---

# 9. SECURITY REQUIREMENTS

Perform a full security review.

Requirements:

1. Secure token storage.
2. HTTPS-only API communication.
3. Secure authentication handling.
4. No hardcoded credentials.
5. No service-role keys.
6. No database credentials in the APK.
7. No payment secrets in the APK.
8. No insecure document URLs.
9. Correct role-based authorization.
10. Server-side input validation.
11. Secure deep-link handling.
12. Sensitive logging prevention.
13. File-type and size validation.
14. Safe temporary file handling.
15. Protection against duplicate checkout requests.
16. Session expiration handling.
17. Secure logout.
18. Dependency vulnerability checks.

Inspect the Android manifest and all exported activities, services, receivers, and providers.

Review network security configuration.

Do not add certificate pinning without a documented certificate rotation and recovery strategy.

Create:

`docs/android/SECURITY_REVIEW.md`

---

# 10. PERFORMANCE AND RELIABILITY

The app must work on real-world Android devices, not just powerful development machines.

Optimize:

- Startup time.
- Memory consumption.
- Image loading.
- PDF preview.
- File uploads.
- API requests.
- List rendering.
- Navigation.
- Battery usage.
- Background operations.

Requirements:

- Lazy loading.
- Pagination.
- Image caching.
- PDF rendering optimization.
- Upload progress.
- Background-safe operations.
- Crash recovery.
- State restoration.
- Retry handling.
- Network failure handling.

Test low-memory conditions.

Test slow internet.

Test interrupted uploads.

Test app termination during checkout.

Test app termination during an active order.

Never silently lose a user's document configuration or order state.

---

# 11. TESTING STRATEGY

Testing is mandatory throughout development, not just before release.

## 11.1 Unit tests

Test:

- API clients.
- Authentication state.
- Validation.
- Pricing display logic.
- Document configuration.
- Page-range validation.
- State management.
- Navigation.
- Utility functions.

## 11.2 Integration tests

Test:

- Login.
- Registration.
- Session restoration.
- Shop discovery.
- Shop details.
- Document upload.
- Document processing.
- Configuration.
- Preview.
- Price calculation.
- Checkout.
- Payment verification.
- Order creation.
- Order status updates.
- Merchant order acceptance.
- PrintEXE integration where available.

Use test or staging infrastructure.

Never create fake successful production payments.

## 11.3 UI automation tests

Test every critical screen and workflow.

Scenarios:

1. Fresh installation.
2. First launch.
3. Onboarding.
4. Login.
5. Invalid login.
6. Logout.
7. Shop discovery.
8. Search.
9. Filters.
10. Shop details.
11. Upload PDF.
12. Upload multiple PDFs.
13. Upload unsupported file.
14. Configure B&W.
15. Configure color.
16. Configure mixed pages.
17. Invalid overlapping page ranges.
18. Document preview.
19. Price recalculation.
20. Checkout.
21. Payment failure.
22. Payment success through test infrastructure.
23. Order tracking.
24. Notification deep link.
25. Merchant order acceptance.
26. Merchant processing.
27. Merchant completion.
28. Offline recovery.
29. Session expiration.
30. Android back navigation.

## 11.4 Device testing

Use:

- Small Android device.
- Standard Android device.
- Large-screen Android device.
- Different Android API levels.
- Real physical devices.

Test portrait orientation and supported landscape layouts.

Test keyboard visibility and screen resizing.

## 11.5 Visual regression

Capture screenshots for all major screens.

Compare:

- Spacing.
- Alignment.
- Typography.
- Card sizes.
- Button sizes.
- Overflow.
- Loading states.
- Dark mode.
- Error states.

Fix visual defects before phase closure.

---

# 12. PHASE-BY-PHASE EXECUTION PLAN

Execute these phases in order.

Each phase must have its own GitHub checkpoint.

Do not skip phase gates.

---

## PHASE 0 — REPOSITORY DISCOVERY AND BASELINE AUDIT

Goal: Understand the existing product completely before modifying anything.

Tasks:

1. Inspect repository structure.
2. Inspect Git branches and remotes.
3. Inspect current commit.
4. Inspect uncommitted changes.
5. Inspect Android project.
6. Inspect web application.
7. Inspect API routes.
8. Inspect shared packages.
9. Inspect authentication.
10. Inspect database models.
11. Inspect document-processing infrastructure.
12. Inspect pricing logic.
13. Inspect payment integration.
14. Inspect notifications.
15. Inspect PrintEXE integration.
16. Inspect current tests.
17. Inspect GitHub Actions.
18. Inspect existing app screenshots if available.
19. Identify incomplete features.
20. Identify breaking-change risks.

Deliverables:

- `docs/android/REPOSITORY_AUDIT.md`
- `docs/android/EXISTING_FEATURE_MATRIX.md`
- `docs/android/TECHNICAL_DEBT.md`
- `docs/android/BASELINE_TEST_REPORT.md`

Acceptance criteria:

- Existing architecture documented.
- Existing Android implementation understood.
- Backend integration points identified.
- Existing defects recorded.
- No production code broken.

Git checkpoint:

`chore(android): complete repository and architecture audit`

Push and verify.

---

## PHASE 1 — ARCHITECTURE AND ENGINEERING FOUNDATION

Goal: Establish the final application architecture.

Tasks:

1. Evaluate Capacitor, React Native, and Kotlin.
2. Document the architecture decision.
3. Establish Android project structure.
4. Configure SDK.
5. Configure Gradle.
6. Configure build variants.
7. Configure development, staging, and production environments.
8. Configure dependency management.
9. Establish API client.
10. Establish authentication integration.
11. Establish navigation.
12. Establish state management.
13. Establish error handling.
14. Establish logging.
15. Establish testing infrastructure.
16. Establish environment configuration.
17. Configure app identifiers and versioning.
18. Configure deep-link architecture.

Suggested structure, adapted to the selected framework:

`android/`
- `app/`
- `core/`
- `network/`
- `auth/`
- `navigation/`
- `features/`
- `design-system/`
- `testing/`

Do not force this structure if the chosen framework has a more appropriate architecture.

Deliverables:

- Architecture decision.
- Project structure.
- Environment configuration.
- API integration foundation.
- Build documentation.

Acceptance criteria:

- Clean build.
- Debug build.
- Basic application launch.
- API connectivity.
- Authentication connectivity.
- Unit test execution.

Git checkpoint:

`feat(android): establish application architecture`

Push and verify.

---

## PHASE 2 — DESIGN SYSTEM AND COMPLETE UI FOUNDATION

Goal: Establish the entire visual language.

Tasks:

1. Audit Printelyx branding.
2. Extract existing color tokens.
3. Define typography.
4. Define spacing.
5. Define elevations.
6. Define border radii.
7. Define icon system.
8. Define animations.
9. Define responsive layouts.
10. Define light and dark themes.
11. Build reusable components.
12. Build loading states.
13. Build error states.
14. Build empty states.
15. Build offline states.
16. Build accessibility support.

Create screen specifications for every consumer, merchant, and authorized admin screen.

For every screen document:

- Screen purpose.
- User role.
- Entry point.
- Navigation.
- Layout hierarchy.
- Header.
- Main content.
- Buttons.
- Inputs.
- Cards.
- Modals.
- Bottom sheets.
- Loading state.
- Empty state.
- Error state.
- Offline state.
- Permissions.
- Accessibility.
- API dependencies.
- Success criteria.

Deliverables:

- `docs/android/DESIGN_SYSTEM.md`
- `docs/android/SCREEN_SPECIFICATIONS.md`
- Reusable component library.
- Design screenshots.

Acceptance criteria:

- All reusable components implemented.
- Components visually consistent.
- Accessibility checks completed.
- No placeholder design system.

Git checkpoint:

`feat(android): implement Printelyx mobile design system`

Push and verify.

---

## PHASE 3 — APPLICATION FOUNDATION AND AUTHENTICATION

Goal: Complete app initialization and account access.

Implement:

- Splash.
- Onboarding.
- Authentication.
- Registration.
- Google OAuth.
- Password reset.
- Email verification.
- Session persistence.
- Logout.
- Role resolution.
- Deep-link handling.

Test:

- New installation.
- Existing user.
- Invalid credentials.
- Expired session.
- Network interruption.
- OAuth cancellation.
- Unauthorized role access.

Acceptance criteria:

- Existing authentication backend works.
- Session survives normal application restarts.
- Unauthorized screens remain inaccessible.
- No credentials are logged.

Git checkpoint:

`feat(android): complete onboarding and authentication`

Push and verify.

---

## PHASE 4 — CONSUMER DISCOVERY AND SHOP EXPERIENCE

Goal: Complete the consumer discovery journey.

Implement:

- Consumer home.
- Search.
- Suggestions.
- Location selection.
- GPS permission.
- Nearby shops.
- Shop listing.
- Filters.
- Sorting.
- Map/list toggle.
- Shop cards.
- Shop details.
- Shop services.
- Pricing display.
- Operating hours.
- Contact.
- Directions.

Integrate real shop discovery APIs.

Test:

- Location available.
- Location denied.
- No nearby shops.
- API failure.
- Empty search.
- Search pagination.
- Incorrect shop data.
- Shop closed.
- Shop pricing unavailable.

Acceptance criteria:

- Real shops are displayed.
- No duplicate fabricated records.
- Prices come from the backend.
- Location denial does not break discovery.

Git checkpoint:

`feat(android): complete consumer shop discovery`

Push and verify.

---

## PHASE 5 — DOCUMENT PROCESSING AND PRINTING CONFIGURATION

Goal: Complete the most technically important consumer workflow.

Implement:

1. Native file selection.
2. Camera capture where appropriate.
3. Multi-file upload.
4. Upload progress.
5. Upload cancellation.
6. File validation.
7. PDF processing.
8. Page-count retrieval.
9. Printing preferences.
10. Color configuration.
11. B&W configuration.
12. Mixed page-range configuration.
13. Page-range validation.
14. Copy count.
15. Paper size.
16. Orientation.
17. Single/double-sided selection.
18. PDF preview.
19. Price recalculation.
20. Configuration persistence.

Test:

- One PDF.
- Multiple PDFs.
- Large PDF.
- Corrupt PDF.
- Unsupported file.
- Upload interruption.
- Retry.
- Session expiration.
- Mixed page ranges.
- Invalid ranges.
- Duplicate ranges.
- Page count mismatch.
- Configuration changes.

Critical requirement:

The actual backend must remain the authority for document processing and billable page counts.

Never treat estimated or placeholder page counts as final billable counts.

Acceptance criteria:

- Documents upload successfully.
- Page counts are verified.
- Configuration survives normal navigation.
- Preview reflects configuration.
- Pricing updates correctly.
- No unhandled upload errors.

Git checkpoint:

`feat(android): implement document upload and print configuration`

Push and verify.

---

## PHASE 6 — CHECKOUT, PAYMENT AND ORDER MANAGEMENT

Goal: Complete the entire consumer transaction.

Implement:

- Final order summary.
- Server-side price recalculation.
- Payment initialization.
- Payment UI.
- Payment result handling.
- Webhook-aware verification.
- Order confirmation.
- Order details.
- Order history.
- Cancellation where supported.
- Receipt access.

Test:

- Successful payment.
- Failed payment.
- Cancelled payment.
- Pending payment.
- Duplicate payment callback.
- Delayed webhook.
- App killed during payment.
- Network lost during checkout.
- Price changed before payment.
- Duplicate order submission.

Critical:

A client callback is not proof of payment.

Only trusted backend verification can establish a successful transaction.

Do not create duplicate orders or charges after retry.

Acceptance criteria:

- Payment states are accurate.
- Order creation is idempotent where supported.
- Payment verification is server-authoritative.
- Orders survive application restarts.

Git checkpoint:

`feat(android): implement checkout and payment workflow`

Push and verify.

---

## PHASE 7 — ORDER TRACKING AND NOTIFICATIONS

Goal: Build a reliable order lifecycle experience.

Implement:

- Active orders.
- Order timeline.
- Real-time status.
- Polling fallback.
- Push notifications.
- Notification center.
- Notification preferences.
- Deep links.
- Completed orders.
- Cancelled orders.

Test:

- Status changes.
- Disconnected connection.
- Reconnection.
- Duplicate notifications.
- Expired notification token.
- App closed.
- App backgrounded.
- Deep-link navigation.

Acceptance criteria:

- Order status matches backend state.
- Notifications do not fabricate success.
- Deep links open the correct order.
- Reconnection refreshes stale data.

Git checkpoint:

`feat(android): implement order tracking and notifications`

Push and verify.

---

## PHASE 8 — MERCHANT APPLICATION

Goal: Implement a complete mobile merchant experience.

Implement in this order:

1. Merchant authentication.
2. Merchant home.
3. Order dashboard.
4. New orders.
5. Order details.
6. Accept/reject.
7. Document access.
8. Printing queue.
9. Processing status.
10. Ready status.
11. Completion.
12. Shop profile.
13. Shop hours.
14. Pricing management.
15. Printer/device status.
16. Merchant notifications.
17. Analytics.
18. Merchant settings.

Pay special attention to operational efficiency.

Merchant users must be able to process orders with minimal unnecessary navigation.

Use prominent status indicators and clearly distinguish destructive actions.

Test every order transition against backend authorization.

Acceptance criteria:

- Merchant cannot access another merchant's unauthorized orders.
- Order status changes are persisted.
- Documents are securely accessible.
- Printing states are accurate.
- Pricing changes use existing backend validation.

Git checkpoint:

`feat(android): implement merchant operations`

Push and verify.

---

## PHASE 9 — PRINTEXE AND DEVICE INTEGRATION

Goal: Connect Android merchant operations with the existing Windows printing infrastructure.

Inspect the PrintEXE repository and actual communication protocol before implementation.

Existing architecture includes:

- Device token authentication.
- Socket.IO job dispatch.
- Presigned document downloads.
- SHA-256 integrity verification.
- Local printing queue.
- SumatraPDF printing.
- Job retention.
- Device connection management.

Verify these details against current source code.

Implement:

- Device pairing.
- Pairing token flow.
- Device registration.
- Connection status.
- Last-seen information.
- Job visibility.
- Job state synchronization.
- Device disconnection handling.
- Reconnection.
- Failed job handling.
- Uncertain outcome handling.

Do not invent new remote control functionality.

Do not assume Android can directly control a Windows printer through an unsupported API.

Preserve the existing device protocol and backward compatibility.

Test:

- Pairing.
- Invalid token.
- Expired token.
- Device offline.
- Socket reconnection.
- Duplicate job event.
- Missing document.
- Hash mismatch.
- Print failure.
- Unknown print outcome.

Acceptance criteria:

- Device pairing is secure.
- Job status is accurate.
- Duplicate dispatch is handled.
- Uncertain print outcomes are not automatically treated as failures or successes.

Git checkpoint:

`feat(android): integrate PrintEXE device operations`

Push and verify.

---

## PHASE 10 — ADMIN APPLICATION

Goal: Implement authorized mobile administrative functionality where appropriate.

Implement:

- Admin authentication.
- Admin dashboard.
- Shop management.
- User management.
- Order monitoring.
- Payment monitoring.
- Refund/dispute monitoring.
- Audit history.
- Platform settings.

Enforce all privileged permissions on the backend.

Test authorization using consumer, merchant, and admin accounts.

Git checkpoint:

`feat(android): implement authorized administration`

Push and verify.

---

## PHASE 11 — NATIVE INTEGRATION AND POLISH

Goal: Complete Android platform integration.

Implement and validate:

- Location.
- Camera.
- File picker.
- Notifications.
- Biometrics where supported.
- Deep links.
- App links.
- Android back navigation.
- Share functionality.
- Keyboard handling.
- Offline handling.
- Network recovery.
- Background upload behavior.
- Secure local persistence.

Perform UI polish:

- Motion.
- Transitions.
- Loading skeletons.
- Touch feedback.
- Haptic feedback where appropriate.
- Error messages.
- Empty states.
- Accessibility.
- Dark mode.
- Responsive behavior.

Git checkpoint:

`feat(android): complete native integrations and polish`

Push and verify.

---

## PHASE 12 — COMPLETE QA AND SECURITY VALIDATION

Goal: Establish release confidence.

Execute the full testing strategy.

Tasks:

1. Run all unit tests.
2. Run all integration tests.
3. Run all UI automation tests.
4. Run Android lint.
5. Run dependency checks.
6. Run security checks.
7. Test authentication.
8. Test payment workflows.
9. Test document processing.
10. Test order management.
11. Test merchant permissions.
12. Test device integration.
13. Test notifications.
14. Test offline conditions.
15. Test application restarts.
16. Test memory consumption.
17. Test performance.
18. Capture screenshots.
19. Perform visual regression.
20. Resolve all release-blocking issues.

Use an actual emulator or physical device for critical end-to-end tests.

Do not mark tests passed simply because the application compiled.

Create:

- `docs/android/QA_REPORT.md`
- `docs/android/SECURITY_REVIEW.md`
- `docs/android/PERFORMANCE_REPORT.md`
- `docs/android/RELEASE_BLOCKERS.md`

Acceptance criteria:

- No known release-blocking defects.
- All critical workflows tested.
- No unresolved critical security issues.
- Build and test reports retained.

Git checkpoint:

`test(android): complete production readiness validation`

Push and verify.

---

## PHASE 13 — PRODUCTION BUILD AND RELEASE

Goal: Produce a signed production-ready Android application.

Implement:

- Production environment configuration.
- Release build configuration.
- Application icon.
- Splash branding.
- Versioning.
- Signing configuration.
- ProGuard/R8 configuration where applicable.
- Play Store metadata.
- Privacy policy links.
- Permission declarations.
- Data safety documentation.
- Release notes.

Generate:

1. Debug APK.
2. Release APK.
3. Release AAB.

Store signing credentials securely outside GitHub source code.

Verify:

- Package identifier.
- App version.
- Target SDK.
- Signing certificate.
- Release build.
- Installation.
- Upgrade behavior.
- Authentication.
- API connectivity.
- Document upload.
- Payment test.
- Order tracking.
- Notification delivery.

Prepare GitHub Actions workflows for:

- Pull request validation.
- Android unit tests.
- Android lint.
- Debug APK generation.
- Emulator instrumentation tests.
- Release AAB generation.

Where feasible, use a Linux GitHub Actions runner with KVM-capable emulator support. If the environment does not support hardware acceleration, use a compatible CI emulator service or physical-device testing instead.

Upload APK/AAB artifacts to GitHub Actions.

Do not publish to the Play Store without explicit authorization.

Git checkpoint:

`release(android): prepare Printelyx production release`

Push and verify.

---

# 13. GITHUB ACTIONS AND CONTINUOUS INTEGRATION

Create a reliable CI pipeline.

Required workflow files should be adapted to the repository's existing conventions:

`.github/workflows/android-ci.yml`

`.github/workflows/android-emulator-tests.yml`

`.github/workflows/android-release.yml`

## Pull request pipeline

Run:

- Dependency installation.
- Formatting.
- Lint.
- Type checks.
- Unit tests.
- Debug build.
- Relevant integration tests.

## Main branch pipeline

Run:

- Full test suite.
- Build validation.
- Artifact generation.
- Dependency security scan.

## Release pipeline

Run only through an authorized release process.

Requirements:

- Secure secrets.
- Protected release environment.
- Reproducible build.
- Signed AAB.
- Release notes.
- Artifact retention.

Never print secrets in CI logs.

---

# 14. DOCUMENTATION REQUIREMENTS

Maintain:

`docs/android/`

Required files:

- `README.md`
- `ARCHITECTURE_DECISION.md`
- `REPOSITORY_AUDIT.md`
- `EXISTING_FEATURE_MATRIX.md`
- `SCREEN_SPECIFICATIONS.md`
- `DESIGN_SYSTEM.md`
- `API_INTEGRATION_MATRIX.md`
- `DATABASE_COMPATIBILITY.md`
- `AUTHENTICATION.md`
- `DOCUMENT_PIPELINE.md`
- `PAYMENTS.md`
- `ORDER_LIFECYCLE.md`
- `PRINTEXE_INTEGRATION.md`
- `SECURITY_REVIEW.md`
- `TESTING_STRATEGY.md`
- `QA_REPORT.md`
- `PERFORMANCE_REPORT.md`
- `RELEASE_GUIDE.md`
- `KNOWN_LIMITATIONS.md`
- `PHASE_PROGRESS.md`

Update documentation after every phase.

---

# 15. DEFINITION OF DONE

A phase is complete only when:

- Its required screens are implemented.
- Its UI elements work.
- APIs are integrated.
- Backend authorization is respected.
- Loading states exist.
- Error states exist.
- Empty states exist.
- Accessibility is addressed.
- Relevant automated tests pass.
- The application builds.
- Existing functionality remains intact.
- Documentation is updated.
- Code is committed.
- Commit is pushed.
- GitHub reflects the intended commit.
- The phase completion report is produced.

A screen that only looks finished is not complete.

A button without a working action is not complete.

A screen using fake data is not complete.

A successful build without workflow testing is not complete.

A payment UI without backend verification is not complete.

---

# 16. FINAL EXECUTION REPORT

At the end of the entire project, produce a detailed engineering report containing:

## Application status

- Framework selected.
- Architecture.
- Android SDK version.
- Gradle version.
- Minimum supported Android version.
- Target SDK.
- Application identifier.
- Build variants.

## Feature completion

- Consumer screens.
- Merchant screens.
- Admin screens.
- Native capabilities.
- Backend integrations.
- PrintEXE integration.

## Testing

- Unit test results.
- Integration test results.
- UI test results.
- Emulator results.
- Physical device results.
- Security findings.
- Performance findings.

## GitHub

- Repository.
- Branches.
- Phase commits.
- Pull requests.
- CI workflows.
- Latest verified commit.

## Release artifacts

- Debug APK.
- Release APK.
- Release AAB.
- Signing status.
- Build logs.
- Installation verification.

## Outstanding issues

- Remaining defects.
- Unsupported functionality.
- External dependencies.
- Known limitations.
- Required production credentials.
- Manual release steps.

Clearly distinguish implemented, tested, deployed, and pending functionality.

---

# 17. FINAL INSTRUCTIONS TO THE CODING AGENT

Start with PHASE 0.

Do not start by redesigning screens.

Do not immediately replace the existing Android architecture.

First understand the repository, existing website, backend, and current Android implementation.

Then make the architecture decision.

Execute the phases sequentially.

After each phase:

1. Validate the implementation.
2. Run relevant tests.
3. Inspect all changes.
4. Update documentation.
5. Commit.
6. Push to GitHub.
7. Verify the remote.
8. Record the phase completion report.

If a phase fails testing, fix it before moving forward.

Do not skip broken functionality to achieve superficial progress.

Do not delete working features to simplify development.

Do not introduce unnecessary dependencies.

Do not sacrifice reliability for animations.

Do not sacrifice security for convenience.

Do not sacrifice backend compatibility for UI speed.

Do not claim production readiness without actual verification.

**The ultimate objective is a complete, premium, reliable, maintainable Printelyx Android product that works with the existing Printelyx SaaS ecosystem and can be released through the Google Play Store.**

Begin with PHASE 0 and continue until every authorized phase is completed.

# 🎡 Lucky Wheeler - Comprehensive System Feature Documentation
**Enterprise Brand Activation & Multi-Location Promotion Platform for Anchor (Fonterra)**
**Live Production URL:** [https://spin2win.gavixapps.com/](https://spin2win.gavixapps.com/)

---

## 1. Executive Summary & Architecture Overview

**Lucky Wheeler** is an enterprise-grade digital promotional engagement platform engineered specifically for **Anchor** dairy products (Fonterra). Designed to run concurrent promotional activations across nationwide retail hubs, supermarkets, and brand roadshows, the platform unifies real-time gamification, hardware-accelerated graphics, and mathematical inventory distribution pacing.

```mermaid
graph TD
    A["👑 Super Administrator / Brand Lead"] -->|Configures Campaigns, Inventory & Visuals| B["Central Server Engine (Node.js / Express)"]
    B -->|Pacing & Random Draw Engine| C["Relational Data Store (server/data.json)"]
    B -->|Live Sync & Websocket/REST| D["📍 Booth 1: One Galle Face"]
    B -->|Live Sync & Websocket/REST| E["📍 Booth 2: Port City Hub"]
    B -->|Live Sync & Websocket/REST| F["📍 Booth 3: Kandy Center"]
    D -->|Kiosk Touchscreen / Tablet| G["Customer Spin & Win (Anchor Stage)"]
    E -->|Kiosk Touchscreen / Tablet| G
    F -->|Kiosk Touchscreen / Tablet| G
```

### Core Value Pillars
- **Interactive High-Resolution Lucky Wheel**: Physics-driven segmented wheel rendered with Anchor brand royal blue (`#003882`), red (`#E30613`), and gold (`#FFB800`).
- **Proprietary Random-Draw Distribution Engine**: Combines mathematical cooldown intervals with true random draws, guaranteeing that stock lasts the entire activation period while eliminating mechanical predictability.
- **Multi-Campaign Architecture**: Configure and execute multiple promotions concurrently (*Anchor Grand Promotion 2026*, *Double Money*).
- **Multi-Location & Staff Governance**: Allocate store branches and campaigns to staff accounts with automated cascade cleanup on deletions.
- **Real-Time Audit Trail**: Complete transparency with timestamps, booth operators, outcomes, and remaining inventory snapshots with CSV export.
- **100% Zoom & Mobile Responsive**: Optimized for desktop monitors, laptops, kiosk touchscreens, and handheld operator tablets.

---

## 2. Authentication & Secure Portal Access

Access to the system is protected through role-based credentials. Operators sign in through a dedicated Anchor-themed authentication screen.

![Anchor Authentication & Login Portal](./docs/images/01_live_login_portal.png)

### Key Security & Access Highlights
- **Role-Based Routing**:
  - **Super Administrator (`admin`)**: Automatically routed to the comprehensive Administration Console.
  - **Booth Operators (`operator_*`)**: Automatically routed to their assigned store branch portal to launch live wheel stations.
- **Session Security**: JWT-based session token storage with automatic reconnection and seamless logout controls.

---

## 3. Operations Command Center (Dashboard)

The **Operations Command Center** provides brand leads with a real-time, live operational telemetry board displaying nationwide metrics across all participating locations.

![Operations Command Center & Real-Time Monitoring](./docs/images/02_live_operations_dashboard.png)

### Unified Campaign Synchronization & Single-Point Selection
- **Single Source of Truth**: The admin console features a single, centralized **Active Promotion Campaign** selector located directly in the persistent sidebar. Changing the selected campaign in this single location immediately synchronizes the entire dashboard: all KPI counters, inventory quotas, participating booths, and the Time-Based Pacing Engine update dynamically.
- **Inline Station Launcher**: The **Launch Wheel Station** button sits directly inline under the campaign selector, guaranteeing that any launched kiosk session strictly matches the selected promotion.
- **No Redundant Selectors**: The Time-Based Pacing Engine features a synchronized display badge (`Pacing For: 🎁 [Campaign Name] ● Active`), eliminating duplicate selectors and preventing out-of-sync configurations.
- **Optimized Navigation Order**: The navigation menu hierarchy is structured for retail operations:
  1. **Dashboard**
  2. **Locations & Booths** (promoted directly below Dashboard for rapid booth access)
  3. **Promotion Campaigns**
  4. **Users & Operators**
  5. **Visuals & Branding**
  6. **Audio & SFX**
  7. **Spin Logs & Audit**

### Dashboard Metrics
1. **Top KPI Summary Counters (Synchronized to Active Campaign)**:
   - **Total Campaign Spins**: Cumulative count of all spins executed for the selected campaign.
   - **Prizes Awarded**: Total number of physical gifts won by customers for this promotion.
   - **Remaining Inventory**: Live aggregate stock remaining versus original event quota for this campaign.
   - **Live Active Booths**: Count of retail event booths actively running this promotion.
2. **Time-Based Distribution Pacing Engine Monitor**:
   - **Strict Interval / Gap**: Live mathematical gap calculation between gifts (e.g., 84.7 seconds).
   - **Current Gap Status**: Real-time status indicator displaying `⏳ Cooldown (Xs left)` during intervals and transitioning to `🎲 Gift Satisfied (Random Draw Active)` once eligible.
   - **Period Protection Quota**: Compares current prize consumption against elapsed campaign runtime.
3. **Live Location Booth Table**: Breakdown of spins, prizes won, and win percentages per retail branch, with active allocation status.
4. **Recent Spin Events Feed**: Live audit stream of the latest spins.

---

## 4. Promotion Campaigns & Runtime Pacing

The **Promotion Campaigns** console allows administrators to define event runtimes, operational statuses, and multi-location deployment rules.

![Promotion Campaigns Overview](./docs/images/03_live_campaigns_overview.png)

### Administrative Capabilities
* **Active Campaign Selector**: Switch between promotions (e.g. *Double Money*, *New Anchor Promotion Campaign 2026*).
* **Game Run Duration Configuration**: Configure runtime in minutes (e.g., 120 mins). The system dynamically computes the required interval gap between gift wins:
  $$\text{Interval Gap} = \frac{\text{Duration (mins)} \times 60}{\text{Total Initial Gifts}}$$
* **Simultaneous Multi-Location Checkboxes**: Select which physical event booths (e.g. *Port City*, *One Galle Face*) are authorized to run this campaign.
* **Quick Launch Action Bar**:
  - `Launch & Execute Wheel`: Instantly spins the wheel with this campaign loaded.
  - `Customize Visuals`: Jumps directly to visual asset management for this campaign.
  - `New Campaign`: Creates a new campaign profile.
  - `Reset Inventory`: Replenishes all gift stocks to 100% capacity and restarts the timer.
  - `Save Configuration`: Saves all campaign settings with instant persistence.

---

## 5. Wheel Slots & Live Inventory Quotas

Each promotional campaign features a dedicated **Wheel Slots & Gift Inventory Management** matrix directly mapping physical gifts to wheel segments.

![Wheel Slots & Live Inventory Table](./docs/images/04_live_gift_slots_inventory.png)

### Slot Configuration Parameters
- **Slot #**: Numerical segment position on the wheel (1, 2, 3, ...).
- **Gift / Segment Name**: Product title (e.g. *Anchor Full Cream Milk Powder 400g*, *Anchor Umbrella*, *Try Again*).
- **Prize Type**: Categorized as `🎁 Real Prize` or `❌ Try Again`.
- **Total Stock & Remaining Stock**: Live numerical quotas. Remaining stock automatically decrements when awarded.
- **Strict 0-Inventory Guard**: When remaining inventory reaches `0`, the slot is highlighted in red and **strictly excluded** from being selected on any spin.
- **Segment Color**: Hex code picker to customize slice color styling.
- **Product Image Uploader**: Attach official promotional product photography for celebratory winner popups.

---

## 6. Multi-Location Booth Terminals

Brand activations can be managed across multiple physical locations simultaneously from a central administration hub.

![Locations & Booth Terminals Management](./docs/images/05_live_locations_booths.png)

### Location Features
- **Branch Registration**: Add booths with unique codes (e.g. `OGF01`), city, and assigned campaigns.
- **Multi-Promotion Concurrent Support**: A single location booth (e.g. One Galle Face) can run multiple promotions concurrently, with each promotion tracking its inventory and pacing independently.
- **Live Branch Telemetry**: Tracks total spin count and total prizes won per physical booth.
- **Independent Session Reset**: Reset individual location counts without affecting other concurrent event booths.

---

## 7. Staff & Operator Governance

The **Users & Operator Staff** module manages staff credentials, system roles, and allocated locations with automated referential integrity.

![Users & Operator Staff Allocation](./docs/images/06_live_users_staff.png)

### Governance Matrix
- **Super Administrator (`admin`)**: Full access across all configuration panels, themes, inventory, and system logs.
- **Location Operator (`operator_*`)**: Granted access strictly and exclusively to their allocated location booth(s) and assigned active campaign(s).
- **Multi-Promotion Location Support**: A single location booth can host multiple promotions simultaneously. Administrators can allocate specific promotions to specific staff members.
- **Strict Campaign Allocation Enforcement**: When an operator is assigned to a specific campaign, other promotions at the same location are completely hidden. If assigned a single promotion, no switching dropdown is exposed, preventing unauthorized campaign launches.
- **Active-Only Visibility**: Operators only see active campaigns. Paused and completed promotions are strictly hidden from the operator portal and cannot be executed.
- **Server-Side Security Guard**: The `/api/campaigns/:id/spin` endpoint enforces permission verification (returning HTTP `403 Forbidden` for unallocated campaigns/locations and HTTP `400 Bad Request` for paused or completed promotions).
- **Automated Cascade Cleanup**: When a location or campaign is deleted, the backend automatically prunes the deleted ID from all staff accounts, preventing orphaned keys and displaying only active, validated badges.

---

## 8. Visuals & Per-Campaign Branding Customization

Brand managers can tailor visual assets per promotional campaign without code modifications or redeployment.

![Visuals & Branding Customization with Live Screen Preview](./docs/images/07_live_visuals_branding.png)

### Visual Asset Manager
1. **Game Stage Background Image**: Upload high-resolution 3D backdrops (`stage_anchor.jpeg`) rendered behind the lucky wheel.
2. **Brand Header Logo Image**: Upload and adjust brand logos (`AnchorLogo.png`) complete with glowing cyan aura lighting.
3. **Wheel Center Hub Emblem**: Upload custom center emblems displayed at the wheel's focal pivot.
4. **Interactive Live Screen Preview**: Real-time visual mockup on the right side showing live background, glowing logo, and segment color gradient.
5. **Auto-Defaulting Fallback**: If a new campaign is created without custom artwork, it automatically adopts the Anchor master default theme.

---

## 9. Comprehensive Spin Logs & Audit Trail

Every single customer spin executed across any nationwide terminal is logged in real-time with comprehensive metadata.

![Comprehensive Spin Logs & Audit Trail](./docs/images/08_live_audit_logs.png)

### Audit Capabilities
- **Detailed Audit Columns**:
  - Exact Timestamp.
  - Location / Booth Name.
  - Operator Username.
  - Outcome / Gift Name with thumbnail preview.
  - Slot Number landed on.
  - Prize Status (`YES` / `NO`).
  - Remaining Stock snapshot immediately after the spin.
- **Multi-Filter Queries**: Filter logs by specific Campaign and Location Booth.
- **One-Click CSV Export**: Downloads complete audit datasets as standard CSV spreadsheets for stakeholder compliance and inventory reconciliation.

---

## 10. Consumer Wheel Game Station Experience

When launched, the wheel transforms into a customer-facing kiosk station optimized for touchscreens, tablets, and large event displays.

![Interactive Lucky Wheel Game Station](./docs/images/09_live_game_station_wheel.png)

### Player Experience Features
- **3D Illuminated Stage Backdrop**: Realistic ambient stage lighting with vignette depth.
- **Enlarged Glowing Aura Brand Header**: High-resolution, prominent Anchor logo (`clamp(88px, 13vh, 140px)`) with pulsating cyan aura lighting.
- **Full-Viewport Dynamic Auto-Scaling**: The wheel container dynamically calculates dimensions based on available viewport height and width (`min(85vw, calc(100vh - 225px), 640px)`), guaranteeing that the top header, lucky wheel, and bottom spin button are simultaneously 100% visible across all displays, laptops, and touchscreens without vertical clipping.
- **Hardware-Accelerated Physics Deceleration**: 5-second realistic rotation using `cubic-bezier(0.32, 0, 0.15, 1)`.
- **Integrated Web Audio Synthesis**:
  - Mechanical ratchet ticks on every segment boundary.
  - Victory fanfare on prize wins.
  - Gentle loss chime on Try Again.
- **Always-Visible Touch Target (`SPIN THE WHEEL`)**: Oversized, accessible button designed with 3D physical push-down states and gold metallic border, anchored securely in the viewport.
- **5-Second Modal Auto-Close**: Celebration and Try Again popups automatically dismiss after 5 seconds to maintain high foot-traffic throughput.

---

## 11. Mobile Responsiveness & Off-Canvas Navigation

The admin console is fully responsive across smartphones, iPads, and inspection tablets.

![Mobile Responsive Topbar & Slide-Out Navigation Drawer](./docs/images/11_live_mobile_responsive_drawer.png)

### Mobile Optimizations
- **Mobile Topbar & Drawer**: Displays a slim header with Anchor logo, quick-launch button, and a hamburger icon (`☰`) that opens a slide-out navigation drawer.
- **Touch-Friendly Tables**: Tables maintain clean column formatting with smooth horizontal swiping (`overflow-x: auto`), preventing crushed text on smartphones.
- **Adaptive Single-Column Grids**: Dashboard metrics and theme previews automatically stack into single-column layouts on mobile viewports.
- **100% Zoom Compatibility**: Container flexbox boundaries (`min-height: 0; min-width: 0; overflow-y: auto;`) allow smooth scrolling without content clipping at 100% zoom and high Windows display scaling (125% / 150%).

---

## 12. Proprietary Gift Distribution Algorithm

The gift distribution engine in `server/distribution.js` enforces strict stock preservation across the entire activation period while eliminating mechanical predictability.

```mermaid
flowchart TD
    Start["Customer Initiates Spin"] --> TimerCheck{"Is Interval Elapsed? (Countdown = 0?)"}
    TimerCheck -- "NO (Cooldown Active)" --> LandTryAgain["Land on 'Try Again' Slot\n(isPrize: false, stock unchanged)"]
    TimerCheck -- "YES (Gift Satisfied)" --> ExcludeZeros["Exclude 0-Inventory Gifts\nFrom Number Generator"]
    ExcludeZeros --> GenRandom["Generate Random Number\nAmong Candidate Wheel Slots"]
    GenRandom --> MatchCheck{"Does Generated Number Match\nan Available Gift (>0 stock)?"}
    MatchCheck -- "NO (Hit Try Again Slot)" --> LandTryAgain2["Land on 'Try Again' Slot\n(Status stays Gift Satisfied for next spin)"]
    MatchCheck -- "YES (Hit Valid Gift Slot)" --> AwardPrize["Award Official Anchor Prize!\n(Stock decrements -1, Interval timer restarts)"]
```

### Mathematical Rules
1. **Cooldown Phase (`⏳ Cooldown`)**:
   - While the countdown timer is active (e.g. 42s left), prizes cannot be won. Any spin automatically resolves to a non-prize segment (*Try Again*).
2. **Random Draw Phase (`🎲 Gift Satisfied (Random Draw Active)`)**:
   - When the countdown reaches `0`, the status transitions to **Gift Satisfied**.
   - **Spins do NOT automatically guarantee a win to the next person**.
   - Instead, the engine **generates a random number** for each spin.
   - **0-Stock Exclusion**: Any gift segment with `remainingInventory <= 0` is strictly excluded from generation. Out-of-stock items can never be selected.
   - **Available Gift Match**: If the random draw lands on an available prize slot, the prize is awarded, inventory decrements, and the cooldown timer restarts with dynamic jitter (50% to 150% of the base gap).
   - **Non-Prize Match**: If the random draw lands on a Try Again slot, no gift is assigned, stock is unchanged, and the system remains in **Gift Satisfied** mode for the next spin.
3. **Period Protection Quota Guard**:
   - Cumulative prizes awarded cannot exceed $\lfloor (\text{Elapsed Time} / \text{Duration}) \times \text{Total Gifts} \rfloor + 1$. Even during heavy opening rushes, stock is protected from premature depletion.

---

## 13. Technical Specifications

| Parameter | Specification |
| :--- | :--- |
| **Live Production URL** | [https://spin2win.gavixapps.com/](https://spin2win.gavixapps.com/) |
| **Frontend Framework** | React 18, Vite 5, Lucide Icons, Canvas-Confetti |
| **Backend Runtime** | Node.js (v18, v20 LTS, v22 LTS), Express |
| **Database** | Persistent JSON Relational Store (`server/data.json`) |
| **Audio Synthesis** | Web Audio API (Ratchet ticks, victory fanfares, gentle chimes) |
| **Operating System** | Windows 11 (Home, Pro, Enterprise, Kiosk Mode) |
| **Automated Verification** | 5 automated simulation test suites (`node test_distribution.js`) |
| **Repository** | [https://github.com/roshan18u/LuckyWheeler](https://github.com/roshan18u/LuckyWheeler) |

---
*Anchor (Fonterra) Promotional System - Feature Documentation v2.0*

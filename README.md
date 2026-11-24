# 🎡 Lucky Wheeler - Anchor Edition

A full-stack, enterprise-grade Lucky Wheel promotion and activation platform customized for **Anchor** dairy products (Fonterra), built for multi-location brand activations, retail outlets, roadshows, and concurrent kiosk spin-and-win campaigns.

---

## 🌟 Key Features

### 1. ⚙️ Promotion Campaigns & Single-Point Dashboard Synchronization
* **Single Global Campaign Selector**: Change the campaign in one central location in the persistent sidebar to instantly synchronize the entire Operations Command Center (spins, prizes won, remaining stock, active booths, and the Time-Based Pacing Engine).
* **Inline Station Launcher**: The "Launch Wheel Station" button is positioned directly inline with the selected campaign, guaranteeing the launched kiosk station always runs the intended promotion.
* **Streamlined Navigation Order**: Intuitive menu hierarchy designed for multi-location activations:
  1. **Dashboard**
  2. **Locations & Booths** (promoted directly below Dashboard)
  3. **Promotion Campaigns**
  4. **Users & Operators**
  5. **Visuals & Branding**
  6. **Audio & SFX**
  7. **Spin Logs & Audit**
* **Multi-Campaign Architecture**: Configure and run multiple independent campaigns (e.g. *Anchor Grand Promotion 2026*, *Double Money*).
* **Per-Campaign Visuals & Theming**: Each campaign can have its own stage background image, brand logo, center hub emblem, and wheel colors, with automatic fallback to global defaults.
* **Slot / Segment Assignment**: Assign numerical slot positions (e.g. Slot #1, #2, #3, ...) on the wheel to each gift item.
* **Strict 0-Inventory Guard**: Any gift whose remaining stock drops to `0` is **strictly excluded** from being won or generated.
* **One-Click Replenish**: Quickly reset remaining inventory back to full stock and restart the campaign runtime timer with one click.

---

### 2. ⏱️ Time-Paced & Random-Draw Gift Distribution Engine
The platform combines strict time-interval pacing with **true probabilistic random draws**:

* **Pacing Formula**:
  $$\text{Interval Gap} = \frac{\text{Total Campaign Duration (Minutes)} \times 60}{\text{Total Initial Prize Count}}$$
  * *Example*: 120 minutes duration and 85 total gifts $\rightarrow \frac{120 \times 60}{85} = \mathbf{84.7\text{ seconds}}$ base interval.
* **Cooldown Phase (`⏳ Cooldown`)**:
  * While the countdown is running, no gifts can be won. Any customer spin during cooldown lands on a non-prize segment (*"Try Again"* / *"Better Luck Next Time"*).
* **Random Draw Phase (`🎲 Gift Satisfied (Random Draw Active)`)**:
  * Once the countdown reaches `0`, the status transitions to **Gift Satisfied**.
  * **Spins do NOT automatically guarantee a gift on the next spin**.
  * For each spin, the engine **generates a random number** from the candidate wheel slots.
  * **0-Stock Exclusion**: Any gift slot with an inventory count of `0` is **completely excluded** from the random pool.
  * **Available Gift Match**: A gift is assigned **only if** the generated random number lands on a gift slot with available inventory (`remainingInventory > 0`).
  * **Non-Prize Match**: If the generated number lands on a "Try Again" / non-prize slot, **no gift is assigned**, inventory is not deducted, and the countdown remains at `0` (*Gift Satisfied*) so the next spin continues to roll for available gifts.
  * Once an available gift is won, inventory decrements and the countdown restarts with dynamic jitter (50% to 150% of the base gap).
* **Period Protection Quota Guard**:
  * Cumulative prizes awarded cannot exceed $\lfloor (\text{Elapsed Time} / \text{Duration}) \times \text{Total Gifts} \rfloor + 1$. Stock is protected from premature depletion even under heavy opening traffic.

---

### 3. 🏢 Multi-Location & Staff Role Governance
* **Nationwide Concurrent Terminals**: Run concurrent spin stations at multiple retail hubs (e.g., One Galle Face, Port City Hub, Kandy Center, Galle Mall) simultaneously.
* **Multi-Promotion Location Support**: One physical location booth can run multiple concurrent promotions.
* **Strict Operator Campaign Isolation**: When an administrator allocates specific campaign(s) to an operator, other campaigns at that location are hidden. Single-campaign allocations remove the selector dropdown completely to prevent unauthorized launches.
* **Active-Only Visibility**: Operators only see active campaigns. Paused or completed campaigns are strictly excluded from the operator portal.
* **Server-Side Security Enforcement**: The `/api/campaigns/:id/spin` endpoint enforces authentication, returning `403 Forbidden` for unallocated campaigns/locations and `400 Bad Request` for paused/completed promotions.
* **Referential Integrity & Cascade Cleanup**: Automatically purges deleted location or campaign IDs from all staff accounts, preventing orphaned IDs.
* **Role-Based Access**:
  * **Super Admin**: Complete campaign setup, inventory control, branding customization, user allocation, and audit logs.
  * **Location Operators**: Sign in, access strictly authorized active campaigns for allocated locations, and run customer spins.

---

### 4. 🎨 Anchor Branding & Mobile Responsive Admin
* **Anchor Brand Identity**:
  * Ambient stage background (`stage_anchor.jpeg`).
  * Anchor brand logo with cyan glowing aura effect (`AnchorLogo.png`).
  * Precision SVG segmented wheel with gold outer border, metallic studs, center emblem, and top pointer arrow.
  * 5-second realistic deceleration physics (`cubic-bezier(0.32, 0, 0.15, 1)`).
* **100% Zoom Compatibility**:
  * Resolved flexbox container constraints (`min-height: 0; min-width: 0; overflow-y: auto;`) allowing admin pages to scroll cleanly at 100% zoom and above.
* **Mobile & Tablet Responsive**:
  * Responsive mobile topbar with slide-out off-canvas hamburger drawer navigation below $900\text{px}$.
  * Touch-friendly horizontal swipe tables (`overflow-x: auto`) preserving column legibility on smartphones.
  * Adaptive single-column form and card grids on smaller displays.

---

### 5. 🔊 Sound FX, Centered Modals & 5s Auto-Close
* **Web Audio Engine**: Realistic mechanical ratchet ticks during wheel rotation, victory fanfare arpeggios, and gentle loss chimes.
* **Centered Celebration Popups**:
  * **Winner Modal**: Centered action buttons, fireworks confetti (`canvas-confetti`), and prize image display.
  * **Try Again Modal**: Centered action buttons and clean encouragement message.
  * **5-Second Auto-Dismiss**: Popups automatically close after 5 seconds to keep customer queues moving swiftly at busy booths.

---

## 🚀 Quick Start Guide

### Prerequisites
* **Node.js** (v18, v20 LTS, or v22 LTS) and **npm**

### 1. Install & Build
```bash
# Clone the repository
git clone https://github.com/roshan18u/LuckyWheeler.git
cd LuckyWheeler

# Install dependencies
npm install

# Build optimized production bundle
npm run build
```

### 2. Start Full-Stack Application
```bash
# Runs unified API server and serves production frontend on port 5000
npm run server
```
Open **[http://localhost:5000](http://localhost:5000)** in your browser.

### 3. Run Automated Distribution Tests
```bash
node test_distribution.js
```
Runs 5 automated simulation suites verifying first-customer protection, randomized interval gaps, 0-inventory guards, period quota preservation, and post-gap random draw mechanics.

---

## 🔑 Default Login Credentials

| Role | Username | Password | Access Scope |
| :--- | :--- | :--- | :--- |
| **Super Administrator** | `admin` | `password123` | Full admin suite, campaign config, theme customization, audit logs |
| **Port City Operator** | `operator_colombo` | `password123` | Assigned booth location, campaign launcher |
| **Kandy Center Operator** | `operator_kandy` | `password123` | Assigned booth location, campaign launcher |
| **Galle Mall Operator** | `operator_galle` | `password123` | Assigned booth location, campaign launcher |

---

## 📁 Project Structure

```
LuckyWheeler/
├── dist/                    # Compiled Vite production build
├── public/
│   └── assets/              # Anchor logos, stage background images
├── server/
│   ├── data.json            # Persistent JSON database (campaigns, users, locations, logs)
│   ├── db.js                # Database wrapper & seed state
│   ├── distribution.js      # Paced & random draw distribution engine
│   ├── index.js             # Express API server & static client hosting
│   └── uploads/             # Uploaded gift and theme images
├── src/
│   ├── components/Wheel/    # Interactive canvas wheel with physics & audio
│   ├── pages/
│   │   ├── Admin/           # Dashboard, Campaigns, Locations, Users, Themes, Audio, Logs
│   │   ├── GamePage.jsx     # Fullscreen lucky wheel game station
│   │   ├── LoginPage.jsx    # Authentication portal
│   │   └── OperatorPage.jsx # Booth operator dashboard
│   ├── services/api.js      # REST API client
│   └── index.css            # Responsive styles, Anchor theme, mobile drawer
├── start_lucky_wheeler.bat  # Windows 11 one-click desktop launcher
├── test_distribution.js     # Distribution engine test suite
└── README.txt               # Step-by-step Windows 11 installation guide
```

---

## 📄 License
Custom proprietary build for Anchor promotional activations. All rights reserved.

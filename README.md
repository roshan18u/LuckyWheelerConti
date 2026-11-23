# 🎡 Lucky Wheeler - Anchor Edition

A full-stack, enterprise-grade Lucky Wheel promotion and activation platform customized for **Anchor** dairy products, built for multi-location brand activations, in-store promotions, and event spin-and-win campaigns.

---

## 🌟 Key Features

### 1. ⚙️ Admin Promotion Campaign & Inventory Management
* **Define Promotion Campaigns**: Configure campaign title, description, operational status, and assigned event locations.
* **Slot / Segment Assignment**: Assign numerical slot positions (e.g. Slot #1, #2, #3, ...) on the wheel to each gift item.
* **Live Inventory Quota**: Set total inventory count for each gift. Remaining stock automatically decrements in real-time on verified wins.
* **Strict Out-of-Stock Guard**: Once a gift's remaining inventory reaches `0`, it is **strictly blocked** from being won. The algorithm will never select out-of-stock items.
* **One-Click Replenish**: Quickly reset inventory back to full capacity and restart the campaign runtime timer with one click.

### 2. ⏱️ Strict Time-Gap Gift Distribution Engine
* **Formula: Duration ÷ Total Gifts = Interval Gap**:
  $$\text{Interval Gap} = \frac{\text{Total Campaign Duration (Minutes)} \times 60}{\text{Total Initial Prize Count}}$$
  * *Example*: 180 minutes duration and 190 prize units $\rightarrow \frac{180 \times 60}{190} = \mathbf{56.8\text{ seconds}}$ per gift.
* **Gap Maintained Every Time (Strict Cooldown Guard)**:
  * Every time a prize is won, `lastPrizeWonTime` is recorded.
  * Any spin occurring **within** the gap is strictly blocked from winning and lands on a non-prize slice (*"Better Luck Next Time"* / *"Try Again"*), reporting the exact cooldown seconds remaining.
* **Strict 0-Inventory Guard**:
  * Any gift item whose remaining stock reaches `0` is **completely excluded** from the prize pool and can **never be selected**.
* **Guaranteed Availability for the Entire Period (Time-Slice Quota Guard)**:
  * Cumulative prizes awarded cannot exceed $\lfloor \text{Elapsed Time} / \text{Gap} \rfloor$.
  * Even under high traffic (e.g., 500 spins in the first 10 minutes), gifts are prevented from running out early and remain steadily distributed across the full campaign duration.

### 3. 🏢 Multi-Location & Multi-Operator Architecture
* **Concurrent Multi-Branch Operation**: Run concurrent spin stations at multiple retail branches (e.g., Port City, Colombo Hub, Kandy Center, Galle Mall) simultaneously.
* **Staff Role-Based Authentication**:
  * **Super Admin**: Complete campaign setup, inventory control, branding customization, and global audit analytics.
  * **Location Operators**: Sign in, view only assigned locations and promotion campaigns, and launch the dedicated game station.

### 4. 🎨 Attractive Visuals & Admin Display Customization
* **Anchor Brand Aesthetics**:
  * Stage background with ambient lighting (`stage_anchor.jpeg`).
  * High-resolution **Anchor** brand logo with customizable cyan glowing aura (`AnchorLogo.png`).
  * High-precision SVG segmented wheel with metallic outer border ring, studs, concentric center hub with Anchor emblem, and top indicator arrow.
  * 5-second realistic deceleration physics with `cubic-bezier(0.32, 0, 0.15, 1)`.
* **Admin Visuals Manager**:
  * Upload/change the **Game Stage Background Image** directly from the admin panel.
  * Upload/change the **Header Brand Logo Image**.
  * Upload/change the **Center Hub Emblem Logo**.
  * Customize brand colors (Anchor Royal Blue, Anchor Red, Golden Accent, Outer Border, Pointer Arrow).

### 5. 🔊 Sound FX & Confetti Celebrations
* **Audio Engine**: Integrated Web Audio synthesizers (realistic ratchet ticks, victory fanfare arpeggios, gentle loss chimes) + support for custom uploaded MP3/WAV tracks.
* **Celebratory Modals**:
  * **Winner Modal**: Dynamic multi-stage fireworks confetti (`canvas-confetti`), prize product image, and "You've Won" celebration badge.
  * **Try Again Modal**: Friendly "So Close! Better luck next time" screen.

---

## 🚀 Quick Start Guide

### Prerequisites
* **Node.js** v18+ and **npm**

### 1. Start the Full Application
```bash
# Start backend server (API & Static hosting on port 5000)
npm run server
```
Open **[http://localhost:5000](http://localhost:5000)** in your browser.

### 2. Run in Development Mode with Vite HMR
```bash
# Terminal 1: Backend API
npm run server

# Terminal 2: Vite Dev Server (Port 5173 with proxy to 5000)
npm run dev
```
Open **[http://localhost:5173](http://localhost:5173)** in your browser.

---

## 🔑 Default Login Credentials

| Role | Username | Password | Access Scope |
| :--- | :--- | :--- | :--- |
| **Super Admin** | `admin` | `password123` | Full admin suite, campaign config, theme customization, audit logs |
| **Port City Operator** | `operator_colombo` | `password123` | Port City Booth, assigned campaign launcher |
| **Outlet Operator** | `operator_kandy` | `password123` | Outlet Center Booth, assigned campaign launcher |
| **Mall Operator** | `operator_galle` | `password123` | Mall Outlet Booth, assigned campaign launcher |

*(You can also click the quick one-click demo buttons on the login screen!)*

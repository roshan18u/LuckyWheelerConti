================================================================================
  LUCKY WHEELER (ANCHOR PROMOTION) - WINDOWS 11 DEPLOYMENT & OPERATION GUIDE
================================================================================

This document provides a complete, step-by-step guide to installing, configuring,
running, and operating the Lucky Wheeler platform on a Windows 11 computer (desktop,
laptop, or retail kiosk touchscreen).

--------------------------------------------------------------------------------
TABLE OF CONTENTS
--------------------------------------------------------------------------------
1. System Requirements
2. Step 1: Install Node.js on Windows 11
3. Step 2: Download / Extract the Project
4. Step 3: Install Dependencies & Build Frontend
5. Step 4: Start the Server & Open the Game
6. Step 5: One-Click Desktop Shortcut (start_lucky_wheeler.bat)
7. Step 6: Fullscreen Kiosk Mode for Booth Tablets / Touchscreens
8. Step 7: Multi-Device / LAN Booth Access (Allow through Windows Firewall)
9. Gift Distribution Engine & Random Draw Rules
10. Default Login Credentials
11. Multi-Campaign Execution & Location Allocation
12. Cloud Deployment Guide (Render.com & Shared Hosting)
13. Common Troubleshooting on Windows 11

================================================================================
1. SYSTEM REQUIREMENTS
================================================================================
- Operating System: Windows 11 (64-bit Home, Pro, or Enterprise)
- Memory (RAM): Minimum 4 GB (8 GB recommended)
- Disk Space: 500 MB free space
- Web Browser: Google Chrome, Microsoft Edge, or Mozilla Firefox
- Network: Offline localhost works standalone; local Wi-Fi/LAN needed for multi-booth

================================================================================
2. STEP 1: INSTALL NODE.JS ON WINDOWS 11
================================================================================
The application backend requires Node.js (Version 18, 20 LTS, or 22 LTS).

1. Open your web browser and visit:
   https://nodejs.org/

2. Download the "LTS" (Long Term Support) Windows Installer (.msi).

3. Double-click the downloaded `.msi` file and follow the setup wizard:
   - Accept the license agreement.
   - Keep default installation path (C:\Program Files\nodejs\).
   - Click "Next" and then "Install".

4. Verify Installation:
   - Press the Windows Key, type "PowerShell" or "cmd", and press Enter.
   - Type the following commands to confirm:
       node -v
       npm -v
   - If version numbers appear (e.g., v20.x.x), Node.js is ready!

================================================================================
3. STEP 2: DOWNLOAD / EXTRACT THE PROJECT
================================================================================
If you have Git installed:
   git clone https://github.com/roshan18u/LuckyWheeler.git
   cd LuckyWheeler

If downloading as a ZIP from GitHub:
1. Visit https://github.com/roshan18u/LuckyWheeler
2. Click the green "<> Code" button and select "Download ZIP".
3. Extract the ZIP folder to a convenient location, for example:
   C:\LuckyWheeler

================================================================================
4. STEP 3: INSTALL DEPENDENCIES & BUILD FRONTEND
================================================================================
1. Open PowerShell or Command Prompt in the project folder:
   - Hold Shift, right-click inside the project folder, and select "Open in Terminal" 
     or "Open PowerShell window here".
   - Or navigate via command:
       cd "C:\LuckyWheeler"

2. Install required packages:
       npm install

3. Build the production assets:
       npm run build

   (This compiles the optimized production wheel, responsive layouts, images, and audio into dist/)

4. (Optional) Run the distribution test suite:
       node test_distribution.js

   (Runs 5 automated test suites verifying pacing, quota guards, and random draw mechanics).

================================================================================
5. STEP 4: START THE SERVER & OPEN THE GAME
================================================================================
1. Start the unified full-stack application:
       npm run server

2. You will see:
   "Lucky Wheeler API Server running on port 5000"

3. Open your browser and navigate to:
   http://localhost:5000

4. To stop the server at any time, press `Ctrl + C` in the terminal.

================================================================================
6. STEP 5: ONE-CLICK DESKTOP SHORTCUT (FOR BOOTH OPERATORS)
================================================================================
To make it effortless for store staff to start the game without typing commands:

A pre-configured file named `start_lucky_wheeler.bat` is included in this folder.

To create a Desktop icon:
1. Right-click `start_lucky_wheeler.bat` inside this folder.
2. Select "Show more options" -> "Send to" -> "Desktop (create shortcut)".
3. On your Windows 11 Desktop, rename the shortcut to "Anchor Lucky Wheel".
4. Whenever you double-click this icon, it will automatically launch the server
   and open Google Chrome directly to the game!

================================================================================
7. STEP 6: FULLSCREEN KIOSK MODE (FOR TOUCHSCREENS & BOOTHS)
================================================================================
If you are running the promotion on a dedicated touchscreen or kiosk tablet,
you can lock the browser into fullscreen kiosk mode so customers cannot exit:

In Google Chrome:
   chrome.exe --kiosk http://localhost:5000

In Microsoft Edge:
   msedge.exe --kiosk http://localhost:5000 --edge-kiosk-type=fullscreen

(To exit kiosk mode at the end of the day, press Alt + F4 or F11 on a keyboard).

================================================================================
8. STEP 7: MULTI-DEVICE / LAN BOOTH ACCESS
================================================================================
You can run the Windows 11 PC as the central server and connect multiple iPads,
tablets, or laptops at different booths across the retail outlet simultaneously.

1. Find the Windows 11 PC's Local IP Address:
   - In PowerShell, run:
       ipconfig
   - Look for "IPv4 Address", for example: `192.168.1.150`

2. Allow Port 5000 through Windows 11 Firewall:
   - Open PowerShell as Administrator (Right-click Start -> Terminal (Admin)).
   - Run this one-line command:
       New-NetFirewallRule -DisplayName "Lucky Wheeler Port 5000" -Direction Inbound -LocalPort 5000 -Protocol TCP -Action Allow

3. Access from Other Booth Tablets:
   - Connect tablets to the same Wi-Fi network.
   - On the tablet's browser, go to:
       http://192.168.1.150:5000

================================================================================
9. GIFT DISTRIBUTION ENGINE & RANDOM DRAW RULES
================================================================================
The platform combines strict time-interval pacing with probabilistic random draws:

1. Time Gap Calculation:
   Base Interval (seconds) = (Total Duration in Mins x 60) / Total Initial Gifts
   Example: 120 minutes with 85 gifts = 84.7 seconds interval.

2. Cooldown Phase ("⏳ Cooldown"):
   During cooldown, no customer can win a gift. Any spin automatically lands on
   a "Try Again" / non-prize segment on the wheel.

3. Random Draw Phase ("🎲 Gift Satisfied (Random Draw Active)"):
   Once the countdown reaches 0 seconds, the next spin DOES NOT automatically award
   a prize. Instead, a genuine random draw occurs for each spin:
   - Exclude 0-Stock Items: Any gift slot with an inventory count of 0 is strictly
     excluded from the generator.
   - Available Gift Match: If the randomly generated number lands on a gift slot
     with available stock (> 0), that gift is assigned, stock is decremented, and
     the cooldown timer restarts for the next cycle.
   - Non-Prize Match: If the randomly generated number lands on a "Try Again" slot,
     no gift is assigned. The cooldown timer remains at 0s so subsequent spins
     continue rolling for available gifts.

4. 5-Second Modal Auto-Dismiss:
   Winner and Try Again popup cards automatically close after 5 seconds to keep
   customer queues moving swiftly without requiring manual staff clicks.

================================================================================
10. DEFAULT LOGIN CREDENTIALS
================================================================================
| Role               | Username           | Password    | Scope                         |
|--------------------|--------------------|-------------|-------------------------------|
| Super Administrator| admin              | password123 | Full config, inventory, logs |
| Port City Booth    | operator_colombo   | password123 | Assigned live game station    |
| Kandy Center Booth | operator_kandy     | password123 | Assigned live game station    |
| Galle Mall Booth   | operator_galle     | password123 | Assigned live game station    |

================================================================================
11. MULTI-CAMPAIGN EXECUTION, SINGLE SELECTOR & LOCATION GOVERNANCE
================================================================================
1. Unified Campaign Selector (Single Source of Truth):
   - The admin sidebar features a single "Active Promotion Campaign" selector.
   - Changing the campaign in this one place instantly synchronizes the entire
     Operations Command Center dashboard (KPI metrics, prize inventory, and the
     time-based distribution pacing monitor).
   - The "Launch Wheel Station" button sits directly inline with the selected campaign,
     guaranteeing kiosk spins match the currently inspected promotion.

2. Navigation Hierarchy:
   The sidebar navigation is structured for multi-location operations:
   - Dashboard (Live telemetry & distribution pacing)
   - Locations & Booths (Promoted directly under Dashboard for branch management)
   - Promotion Campaigns (Runtime duration, inventory quotas & slot configuration)
   - Users & Operators (Staff role allocation & credential governance)
   - Visuals & Branding (Campaign-specific stage background, logos & colors)
   - Audio & SFX (Web Audio API synthesis & custom uploaded sound effects)
   - Spin Logs & Audit (Full audit trail with CSV export)

3. Multi-Promotion Locations & Operator Campaign Isolation:
   - One retail booth location (e.g. One Galle Face) can run multiple promotions.
   - In "Users & Operator Staff", administrators allocate both location(s) and
     allowed campaign(s) to operator accounts.
   - When an operator logs in, they ONLY see their allocated active promotions.
     Completed and paused campaigns are strictly hidden from operators.
   - If an operator is allocated 1 campaign, no switching dropdown is exposed.
   - The backend enforces security: unauthorized campaigns return 403 Forbidden,
     and paused/completed campaigns return 400 Bad Request.

================================================================================
12. CLOUD DEPLOYMENT GUIDE (RENDER.COM & SHARED HOSTING)
================================================================================
For Render.com:
Option A - Full-Stack Web Service (Recommended):
- Service Type: "Web Service"
- Environment: Node
- Build Command: npm install && npm run build
- Start Command: node server/index.js
- Port: 5000 (or leave default PORT environment variable)

Option B - Static Site (Frontend Only):
- Service Type: "Static Site"
- Build Command: npm install && npm run build
- Publish Directory: dist  (Note: Vite outputs to "dist", NOT "build")

================================================================================
13. COMMON TROUBLESHOOTING ON WINDOWS 11
================================================================================

Q1: "npm : File ... cannot be loaded because running scripts is disabled on this system."
A1: Windows 11 PowerShell by default blocks script execution.
    Fix: Open PowerShell and run:
       Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
    Type "Y" and press Enter.

Q2: "Port 5000 already in use"
A2: Another app (or an old server process) is running on port 5000.
    Fix: In PowerShell, kill any running Node process:
       Get-Process -Name node -ErrorAction SilentlyContinue | Stop-Process -Force
    Then restart with `npm run server`.

Q3: Scrolling in Admin Panel at 100% Zoom
A3: The admin panel is fully responsive and equipped with flexbox scrolling.
    If using high Windows display scaling (125% or 150%), the action buttons wrap
    cleanly and tables swipe horizontally with smooth custom scrollbars.

Q4: Sounds / Ratchet Ticks do not play automatically
A4: Windows browsers (Chrome & Edge) block audio autoplay until the user interacts.
    Fix: As soon as the user clicks anywhere on the screen or clicks "SPIN THE WHEEL",
    audio is activated permanently for that session.
    Ensure the volume icon in the bottom-right corner is not muted.

Q5: Where are the database and product images saved?
A5: - Database: `server\data.json` (simple, persistent JSON store, no SQL server needed)
    - Uploaded product photos: `server\uploads\`
    Backing up these two paths preserves all campaigns, logs, and uploaded images.

================================================================================
Support & Repository: https://github.com/roshan18u/LuckyWheeler
================================================================================

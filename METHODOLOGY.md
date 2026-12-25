# Methodology, Block Diagrams & Complete Usage Guide (Direct-Access Edition)

## 1. Standalone Architecture Block Diagram

```mermaid
flowchart TD
    subgraph Browser["User Browser (Desktop / Tablet / Mobile — Zero Backend Server)"]
        UI["React 18 + Tailwind CSS v4 Interface"]
        ROUTER["HashRouter (Works on file:// & GitHub Pages)"]
        CAM["PhotoUploader (Mobile Camera, WebRTC & Gallery)"]
        VAL["Magic-Byte & File Validation (JPG/PNG/WEBP, <=5MB)"]
        API["Local API Engine (src/lib/api.ts)"]
        RBAC["Role-Based Access & Workflow State Machine"]
        IDB[("IndexedDB (smartpark-direct-db)\n+ localStorage Session")]
        CSV["Client CSV Report Generator"]
        CHARTS["Recharts Analytics Visualizations"]
    end

    UI --> ROUTER
    UI --> CAM --> VAL --> API
    UI --> CHARTS
    ROUTER --> API
    API --> RBAC --> IDB
    API --> CSV
```

## 2. Complaint Lifecycle Workflow Diagram

```mermaid
flowchart LR
    Sub["1. SUBMITTED (SPM-YYYY-00001)"]
    Rev["2. UNDER_REVIEW"]
    Rej["7. REJECTED (Reason Required)"]
    Asg["3. ASSIGNED (Staff Dispatched)"]
    Prog["4. IN_PROGRESS (+ Progress Photos)"]
    Pend["5. RESOLVED_PENDING_VERIFICATION"]
    Rew["8. REWORK_REQUIRED (Admin Note)"]
    Cls["6. CLOSED (Verified & Approved)"]

    Sub -->|"Admin Reviews"| Rev
    Sub -->|"Admin Assigns"| Asg
    Sub -->|"Admin Rejects"| Rej
    Rev -->|"Admin Assigns"| Asg
    Rev -->|"Admin Rejects"| Rej
    Asg -->|"Staff Accepts"| Prog
    Asg -->|"Admin Rejects"| Rej
    Prog -->|"Staff Submits Proof"| Pend
    Pend -->|"Admin Requests Rework"| Rew
    Rew -->|"Staff Resumes"| Prog
    Rew -->|"Staff Resubmits"| Pend
    Pend -->|"Admin Approves"| Cls
```

## 3. Photo & Mobile Camera Pipeline (100% Client-Side Offline)

```mermaid
flowchart LR
    A["Gallery Multi-Select\nor Mobile Camera"] --> B["Format & Size Check\n(<= 5 MB, Max 6)"]
    B --> C["Magic-Byte Signature Check\n(JPEG / PNG / WEBP)"]
    C -->|"Invalid / Spoofed"| D["Clear Error Alert"]
    C -->|"Valid"| E["Data URL + Dimensions\nStored in IndexedDB"]
    E --> F["Original / Progress / Completion\nGalleries & Before/After Slider"]
```

## 4. Development & Usage Methodology

```mermaid
flowchart TD
    P1["Phase 1: Requirements & Green Civic UI System"] --> P2["Phase 2: IndexedDB Relational Schema & Seeder"]
    P2 --> P3["Phase 3: Auth, Salted Hashing & Role Isolation"]
    P3 --> P4["Phase 4: Public Portal, Parks & Tracking ID"]
    P4 --> P5["Phase 5: Camera/Gallery Upload & Magic-Byte Guard"]
    P5 --> P6["Phase 6: Visitor, Staff & Admin Dashboards"]
    P6 --> P7["Phase 7: Recharts Analytics, Search & CSV Export"]
    P7 --> P8["Phase 8: Single-File Bundle (SmartPark-Direct.html)"]
```

## 5. How to Download & Use

1. **Download**: Clone `https://github.com/purimetlalaharipriya/Smart-park-manage.git` or click **`<> Code` → Download ZIP** and extract.
2. **Open Directly**: Double-click **`SmartPark-Direct.html`** — no server or installation required.
3. **Explore Roles**:
   - **No login**: Browse parks and test tracking ID `SPM-2026-00001` (completed repair with Before & After slider).
   - **Visitor** (`citizen@smartpark.demo` / `Citizen@1234`): Submit complaints with camera/gallery photos, track progress, read notifications.
   - **Staff** (`staff@smartpark.demo` / `Staff@1234`): Accept tasks, upload progress photos, submit completion reports for Admin verification.
   - **Admin** (`admin@smartpark.demo` / `Admin@1234`): Review/assign `SPM-2026-00005`, verify `SPM-2026-00002` (approve or request rework), manage parks/staff/categories, export CSV, reset demo data.

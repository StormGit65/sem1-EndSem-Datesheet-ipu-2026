# ExamGrid — GGSIPU B.Tech End-Term Date Sheet & Exam Centres

A dark-themed, zero-build static web app for **GGSIPU End-Term Theory Examinations (December 2026 – January 2027)** across affiliated institutes and University Schools.

## Features

- **B.Tech End-Term Date Sheet (`Date Sheet` tab):**
  - Covers **Semesters I, III, V, and VII** across **22 B.Tech branches** (`CSE`, `IT`, `CST`, `ITE`, `CSE-AI`, `CSE-AIML`, `CSE-DS`, `CSE-CS`, `CS`, `CSAM`, `ECE`, `EE-VDT`, `EC-ACT`, `EE`, `EEE`, `ICE`, `ME`, `MAE`, `CE`, `AIDS`, `AIML`, `IIoT`).
  - Supports batch/scheme variations (`2026–27` ICT vs. `ES/BS/HS` vs. `AR`, `2025–26`, and `2021–25` reappear).
  - Shows **full weekday & date**, **gap days between consecutive exams**, **session timings** (`10:00 AM – 1:00 PM` for Sem I & III; `2:00 PM – 5:00 PM` for Sem V & VII), and **paper codes**.
  - **Sem VII** groups papers cleanly by exam date with track filters (`Core`, `FSD`, `MLDA`, `Cyber Security`, `AIML Minor`, `VLSI`, `CADM`, `EV`, `Elective`, `Open Electives`).
  - Includes a **By Date** view, live subject search, shareable URL state, and **`.ics` calendar export**.
- **Exam Centre Finder (`Exam Centres` tab):**
  - Covers all **35 pages** (`69` centre records) of the GGSIPU Conduct Branch centre notification across all programmes (`B.Tech`, `BBA`, `BCA`, `B.Com`, `BA(JMC)`, `LLB/LLM`, `MBA`, `MCA`, `B.Ed`, `B.Pharm`, `USS Dwarka 163`, and `USAR East Campus 190`).
  - Filter by course/programme and college, use quick-lookup chips (`MAIT`, `BPIT`, `MSIT`, `BVCOE`, `ADGIPS`, `VIPS`, `GTBIT`), or search by college name/code.

## Project Files

```text
.
├── index.html   # Semantic HTML5 shell & tabbed layout
├── styles.css   # Dark Geist-inspired theme tokens and responsive styles
├── data.js      # Bundled GGSIPU datesheet (249 papers) & exam centre dataset (69 records)
├── app.js       # Client-side filtering, gap calculations, URL sync & .ics export
├── .gitignore   # Ignores local Reference/ files, OS/editor artifacts
└── README.md
```

## Run Locally or Deploy

No `npm install` or build step is required.

- **Local:** Open `index.html` directly in any browser, or serve the root folder with VS Code Live Server / any static server.
- **Deploy:** Push to GitHub and enable **GitHub Pages** (from the root branch), or deploy directly to Netlify / Vercel as a static site.

## Data Sources

- GGSIPU Final Datesheet for End-Term Theory Examinations (Dec 2026 – Jan 2027), B.Tech Affiliated Institutes/Colleges — dated `03.11.2026`
- GGSIPU End-Term Theory Examination Centre Notification (Dec 2026 – Jan 2027) — dated `20/11/2026`

> Always verify final paper codes, timings, and allotted exam centres against your official admit card and [`ipu.ac.in`](https://www.ipu.ac.in/exam-datesheet.php).

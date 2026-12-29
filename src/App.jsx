import React from "react";
import { ArrowUpIcon } from "@phosphor-icons/react/ArrowUp";
import { ArrowUpRightIcon } from "@phosphor-icons/react/ArrowUpRight";
import { Builder } from "./Builder.jsx";

const repo = "https://github.com/kuzelan/kuzelan";
const docs = repo + "/blob/main/docs/";

function GitHubLink({ href, children }) {
  return (
    <a href={href} target="_blank" rel="noreferrer">
      {children} <ArrowUpRightIcon aria-hidden="true" />
    </a>
  );
}

function Project() {
  return (
    <section className="project" id="project" tabIndex={-1} aria-labelledby="project-title">
      <div className="project-content">
        <div className="project-intro">
          <span>The project</span>
          <h2 id="project-title">What if you could <strong>reuse the proof?</strong></h2>
          <p>Developers share code every day. Kuzelan explores how they could also share proof of what that code can and can’t do.</p>
        </div>
        <div className="project-details">
          <h3>One photo or your whole library?</h3>
          <p>You want to resize a photo. How do you know the app can’t open any of your other pictures?</p>
          <p>Imagine a file picker that comes with proof that it can only hand over the file you choose. If it’s the app’s only way to open a file, the rest of your library stays private.</p>
          <h3>What else could you build?</h3>
          <p>A translation app could read one letter. An expense tracker could scan one receipt. Both could use the same file picker, and you’d decide what to share each time.</p>
          <p>Each team could reuse the proof and focus on what’s new in their app. Kuzelan’s goal is to make it easy to check that the pieces still protect your files when they work together.</p>
        </div>
      </div>
      <footer>
        <div className="evidence">
          <GitHubLink href={docs + "verification/M1.md"}>Data privacy proof</GitHubLink>
          <GitHubLink href={docs + "milestones/M6.md"}>Service reuse test</GitHubLink>
          <GitHubLink href={docs + "verification/M2.7.md"}>seL4 proof replay</GitHubLink>
          <GitHubLink href="https://github.com/kuzelan/kernel#what-has-been-proved">Kernel proofs</GitHubLink>
          <GitHubLink href={docs + "ROADMAP.md"}>Research roadmap</GitHubLink>
        </div>
        <a className="page-link" href="#builder">Back to builder <ArrowUpIcon aria-hidden="true" /></a>
      </footer>
    </section>
  );
}

export function App() {
  const header = (
    <header>
      <a className="brand" href="#builder"><img src="/assets/kuzelan.svg" width="1040" height="292" alt="Kuzelan" /></a>
      <nav>
        <a href="#project">Project</a>
        <GitHubLink href={repo}>GitHub</GitHubLink>
      </nav>
    </header>
  );
  return (
    <main>
      <Builder header={header} />
      <Project />
    </main>
  );
}

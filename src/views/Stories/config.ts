import type { CareerStory } from './types'

export const STORIES: CareerStory[] = [
  {
    id: 'vue3-migration',
    title: 'Vue 2 to Vue 3 migration of Rancher',
    organisation: 'SUSE',
    categories: ['Architecture', 'Technical debt'],
    summary:
      'One-year migration across several repositories, including removing Nuxt and writing a migration script for internal and external plugins.',
    situation:
      'Rancher ran on Vue 2 and Nuxt, across several repositories, and the product had to keep shipping. Plugins depended on it too, including some from outside the company.',
    task: 'Plan the one-year move to Vue 3 and coordinate the team. The plugins were the hard part.',
    action:
      'I planned the order of the work, removed Nuxt along the way and wrote a migration script for internal and external plugins, with logs that show what changed and what is left to fix.',
    result: 'Rancher runs on Vue 3; plugin authors got a script with logs.',
    evidence: [
      'https://github.com/rancher/dashboard/pull/10998',
      'https://github.com/rancher/dashboard/pull/10858',
      'https://github.com/rancher/dashboard/pull/11302'
    ],
    epics: [
      {
        label: 'Epic: Migration to Vue 3',
        url: 'https://github.com/rancher/dashboard/issues/7653'
      }
    ]
  },
  {
    id: 'e2e-pipeline',
    title: 'Faster E2E pipeline',
    organisation: 'SUSE',
    categories: ['CI/CD', 'Testing'],
    summary: 'Split the end-to-end tests to run in parallel by role and feature.',
    situation: 'The end-to-end tests took two hours to run.',
    task: 'Make the run faster.',
    action:
      'I built the pipeline on GitHub Actions and split the tests to run in parallel by role and feature.',
    result:
      'From 2 hours to 5 minutes. Later back to 10-15 because of flaky tests added afterwards. It taught me that speed needs an owner: a time limit for the run, and flaky tests fixed or removed quickly.',
    evidence: ['https://github.com/rancher/dashboard/pull/9887'],
    epics: []
  },
  {
    id: 'test-foundations',
    title: 'Unit tests, linting and test jobs',
    organisation: 'SUSE',
    categories: ['Testing', 'CI/CD'],
    summary:
      'Introduced Jest unit tests for TypeScript components and the first unit test and linting jobs on GitHub Actions.',
    situation:
      'The Jest setup failed on components written in TypeScript, so nobody could write unit tests for them. Unit tests and linting ran on Drone, which the team wanted to move away from.',
    task: 'Make the TypeScript components testable, and run unit tests and linting in parallel on GitHub Actions.',
    action:
      'I fixed the Jest setup, wrote tests for components such as Banner and CopyCode, and created separate unit test and linting jobs. Later I added tests for an existing model class, as an example for the others.',
    result: 'Tests became part of every pull request.',
    evidence: [
      'https://github.com/rancher/dashboard/pull/5779',
      'https://github.com/rancher/dashboard/pull/6562',
      'https://github.com/rancher/dashboard/pull/7726'
    ],
    epics: [
      {
        label: 'Issue: Allow to create unit tests for TS components',
        url: 'https://github.com/rancher/dashboard/issues/5610'
      },
      {
        label: 'Issue: Create unit test and linting jobs with GitHub Actions',
        url: 'https://github.com/rancher/dashboard/issues/6561'
      }
    ]
  },
  {
    id: 'typescript',
    title: 'TypeScript in the Rancher dashboard',
    organisation: 'SUSE',
    categories: ['Architecture', 'Technical debt'],
    summary:
      'Introduced the team to TypeScript, converted files from JavaScript and declared shared types.',
    situation:
      'TypeScript was enabled in the Rancher dashboard, but much of the code was still JavaScript, including the models and utilities.',
    task: 'Introduce the team to TypeScript and move more of the code to it.',
    action:
      'I converted files such as the global settings and the date and time helpers, and declared types for form modes, settings, user preferences and Pod Security Admission. I also corrected the TypeScript configuration after it was split for the unit tests.',
    result: '',
    evidence: [
      'https://github.com/rancher/dashboard/pull/6897',
      'https://github.com/rancher/dashboard/pull/7619',
      'https://github.com/rancher/dashboard/pull/9686',
      'https://github.com/rancher/dashboard/pull/14615'
    ],
    epics: []
  },
  {
    id: 'testing-workshop',
    title: 'Unit and E2E testing workshop',
    organisation: 'SUSE',
    categories: ['Testing', 'Leadership'],
    summary: 'Ran a workshop for the team and wrote testing guidelines with examples.',
    situation: '',
    task: 'Spread testing in the team, so quality does not depend on one person.',
    action: 'I ran a workshop on unit and E2E testing and wrote testing guidelines with examples.',
    result: '',
    evidence: [],
    epics: []
  },
  {
    id: 'mentoring-suse',
    title: 'Mentoring in a team of 15-20 people',
    organisation: 'SUSE',
    categories: ['Leadership'],
    summary:
      'Mentored the developers in a mixed team: 3 managers, 2 designers, 4 QA, the rest developers.',
    situation: 'A mixed team of 15-20 people: 3 managers, 2 designers, 4 QA, the rest developers.',
    task: 'Mentor the developers. I led technically, not as a line manager.',
    action:
      'I mentored through code reviews, guidelines, bi-weekly meetings and a testing workshop.',
    result: '',
    evidence: [],
    epics: []
  },
  {
    id: 'registration',
    title: 'Product registration, online and offline',
    organisation: 'SUSE',
    categories: ['Product', 'Forms'],
    summary:
      'Interface for registering Rancher with the SUSE Customer Center. Offline: download a request file, take it to the Customer Center, upload the certificate.',
    situation:
      'Rancher is registered with the SUSE Customer Center. Some of the systems it runs on have no internet access.',
    task: 'Build one interface for both cases: online, and offline for systems without internet.',
    action:
      'I mapped the Kubernetes secrets and custom resources behind it to one clear status. Online, people fill in one screen. Offline, they download a request file, take it to the Customer Center and upload the certificate they get back. Rancher checks it and says at once whether it worked, with logs if it did not.',
    result: 'Works for customers without internet access, with clear feedback and logs.',
    evidence: [
      'https://github.com/rancher/dashboard/pull/13591',
      'https://github.com/rancher/dashboard/pull/14615',
      'https://github.com/rancher/dashboard/pull/14804'
    ],
    epics: []
  },
  {
    id: 'oidc-login',
    title: 'Login setup with OIDC and Keycloak',
    organisation: 'SUSE',
    categories: ['Forms', 'Security'],
    summary:
      'Contributed to setting up login providers from Rancher. Fixed outdated Keycloak addresses, missing scopes, and saving with required fields empty. Needed a real provider setup to test, shared with QA.',
    situation:
      'Rancher sets up login with providers such as Keycloak, and each provider has its own rules.',
    task: 'Let people configure the provider from Rancher, without going back and forth between two tools.',
    action:
      'I updated outdated Keycloak addresses, fixed missing scopes and stopped the form from saving with required fields empty. To test it I recreated a real provider setup, in an environment shared with QA.',
    result: '',
    evidence: [
      'https://github.com/rancher/dashboard/pull/13767',
      'https://github.com/rancher/dashboard/pull/13514',
      'https://github.com/rancher/dashboard/pull/13865'
    ],
    epics: []
  },
  {
    id: 'rancher-forms',
    title: "Rancher's resource forms",
    organisation: 'SUSE',
    categories: ['Forms', 'Product'],
    summary:
      "Contributed to Rancher's forms, one per Kubernetes resource plus custom ones, with a YAML editor for experts, permissions, validation per field, page and on save, and drafts in local storage.",
    situation:
      'Rancher has a form for each Kubernetes resource, plus custom ones for third-party tools and cloud services. Its users range from expert administrators to less experienced developers.',
    task: 'Serve both: fields for most people, and a YAML editor for experts and exceptions.',
    action:
      'I contributed to forms that combine logic from the backend and the client, follow permissions, validate per field, per page and on save, and keep unsaved changes in local storage, with a dialog before discarding them. I covered them with unit and E2E tests.',
    result: '',
    evidence: [],
    epics: []
  },
  {
    id: 'form-validation',
    title: 'Form validation research',
    organisation: 'SUSE',
    categories: ['Technical debt', 'Forms'],
    summary:
      'Compared validation libraries, built Storybook examples including nested forms, and ended with VeeValidate and Zod.',
    situation:
      "Rancher's forms had their own validation logic, and rebuilding all of them would have taken months.",
    task: 'Look into standard validation libraries for them.',
    action:
      'I compared libraries, built Storybook examples including nested forms, and ended with VeeValidate and Zod.',
    result: 'The team later moved the login forms to them.',
    evidence: ['https://github.com/rancher/dashboard/pull/14199'],
    epics: [
      {
        label: 'Issue: Investigate using a standard form validation library',
        url: 'https://github.com/rancher/dashboard/issues/8365'
      }
    ]
  },
  {
    id: 'unit-field',
    title: 'Unit field for CPU, memory and custom units',
    organisation: 'SUSE',
    categories: ['Bugs and performance', 'Forms'],
    summary:
      'Inherited shared component that recalculated on every keystroke. First a delay, then calculation when leaving the field, with tests for each unit.',
    situation:
      'Rancher has one shared, inherited field for CPU, memory and custom units, each with its own rules. It recalculated on every keystroke, so a number could change while someone was still typing.',
    task: 'Fix it without breaking the other units.',
    action:
      'I first added a delay, but that caused problems in larger forms, so I moved the calculation to when the field is left. I wrote tests for each unit, including real CPU values such as 123m.',
    result: 'Values stopped changing while typing.',
    evidence: [
      'https://github.com/rancher/dashboard/pull/5670',
      'https://github.com/rancher/dashboard/pull/5965',
      'https://github.com/rancher/dashboard/pull/11939'
    ],
    epics: []
  },
  {
    id: 'slow-dropdown',
    title: 'Dropdown with thousands of options',
    organisation: 'SUSE',
    categories: ['Bugs and performance'],
    summary:
      'The dropdown froze the app for customers with thousands of servers. Profiled it and removed parsing repeated on every cycle.',
    situation:
      'A dropdown froze Rancher for customers with thousands of servers. It was never designed for that many options.',
    task: 'Find the cause and remove it.',
    action:
      'I reproduced it by hand and profiled it in the browser. A function parsed the same values again on every cycle. I removed that repeated work and tested it with a large set of mock data.',
    result: 'It opened and scrolled normally.',
    evidence: [],
    epics: []
  },
  {
    id: 'psa',
    title: 'Pod Security Admission',
    organisation: 'SUSE',
    categories: ['Product', 'Security'],
    summary:
      'Added the new configuration to Rancher when Kubernetes removed its old pod security policies.',
    situation:
      'Kubernetes 1.25 replaced its old pod security policies with Pod Security Admission.',
    task: 'Add the new configuration to Rancher.',
    action: 'I built it into the interface, including support in the Namespace resource.',
    result: '',
    evidence: [
      'https://github.com/rancher/dashboard/pull/7619',
      'https://github.com/rancher/dashboard/pull/7678',
      'https://github.com/rancher/dashboard/pull/7787'
    ],
    epics: [
      {
        label: 'Main issue: Add support for Pod Security Admission',
        url: 'https://github.com/rancher/dashboard/issues/7119'
      }
    ]
  },
  {
    id: 'agentic-workflows',
    title: 'GitHub Agentic Workflows',
    organisation: 'SUSE',
    categories: ['AI', 'CI/CD'],
    summary:
      'Two workflows, left in progress: one finds and removes dead code, the other makes small enhancements. Tested on a fork, not merged into Rancher.',
    situation:
      'Rancher already had agentic workflows from colleagues, such as one that detects duplicate code.',
    task: 'Add one for dead code, and one for small enhancements such as texts, colours and old markup.',
    action:
      'I wrote a daily workflow that finds dead code, opens an issue for each finding and a draft pull request that deletes it. The second one picks up issues labelled as ready and opens a draft pull request for them. Both may only touch certain folders and open a few pull requests per run. For dead code, linting and unit tests have to pass first. I tested them on my fork, where they opened pull requests.',
    result:
      'Left in progress. The pull request for the dead code workflow is open, and neither workflow is part of Rancher.',
    evidence: ['https://github.com/rancher/dashboard/pull/18911'],
    epics: [
      {
        label: 'Issue: Create periodical workflow for dead code',
        url: 'https://github.com/rancher/dashboard/issues/17708'
      },
      {
        label: 'Issue: Create periodical workflow for fixing dead code',
        url: 'https://github.com/rancher/dashboard/issues/18833'
      },
      {
        label: 'Issue: Create agent for fixing low hanging fruit enhancements',
        url: 'https://github.com/rancher/dashboard/issues/18951'
      }
    ]
  },
  {
    id: 'sanitising',
    title: 'Sanitising formatted text',
    organisation: 'SUSE',
    categories: ['Security'],
    summary: 'Every form that accepts HTML or formatted text is sanitised; Rancher uses DOMPurify.',
    situation: 'Some forms accept HTML or formatted text, which can carry scripts.',
    task: 'Keep those scripts from reaching the page.',
    action:
      'I sanitise the text in every form of this kind that I work on. Rancher uses DOMPurify for it.',
    result: '',
    evidence: [],
    epics: []
  },
  {
    id: 'observability-review',
    title: 'Reviews for the observability product',
    organisation: 'SUSE',
    categories: ['Code review'],
    summary: "Reviewed React code for Rancher's observability product. Did not develop it.",
    situation: "Rancher's observability product is written in React.",
    task: '',
    action: 'I reviewed its React code. I did not develop it.',
    result: '',
    evidence: [],
    epics: []
  },
  {
    id: 'ai-chat-review',
    title: 'Reviews for the AI chat plugin',
    organisation: 'SUSE',
    categories: ['Code review', 'AI'],
    summary: 'Reviewed the AI chat plugin for Rancher. Did not develop it.',
    situation: 'Rancher has an AI chat plugin.',
    task: '',
    action: 'I reviewed the plugin. I did not develop it.',
    result: '',
    evidence: [],
    epics: []
  },
  {
    id: 'newsletter',
    title: 'Newsletter generator for Axel Springer',
    organisation: 'Retresco',
    categories: ['Product', 'AI'],
    summary:
      'Built the frontend with direct feedback from the editors, who missed images, pasting and tables. Pasted text was parsed, reduced to the formatting a newsletter needs, and converted to Markdown where needed.',
    situation:
      'Axel Springer editors used the newsletter tool every day and compared it with their previous one. They missed images, pasting and tables.',
    task: 'Build the frontend and add what was missing, with feedback directly from the editors.',
    action:
      'Images were quick. For pasting, I parsed the copied text, kept what a newsletter needs, such as bold, links and lists, and converted it to Markdown where needed. For tables, I used Quill with quill-better-table.',
    result:
      'Editors got the features they missed from their previous tool. The price was making the parts work together ourselves.',
    evidence: [],
    epics: []
  },
  {
    id: 'classifier',
    title: 'Document classifier for dfv and FAZ',
    organisation: 'Retresco',
    categories: ['AI', 'Product'],
    summary:
      'Interface to set rules and test documents live. It found people, places, topics and custom types. The team evaluated models on 10,000+ documents; clients only saw results.',
    situation:
      'dfv, FAZ and our own team used a document classifier that found people, places, topics and custom types in a text.',
    task: 'Build the interface to set rules and test a document live.',
    action:
      'I built the frontend. The team also compared the scores of different models over more than 10,000 documents. We saw the tables and scores; clients only saw results.',
    result: 'Helped choose which models to train and check their results, before GPT-2.',
    evidence: [],
    epics: []
  },
  {
    id: 'reference-letters',
    title: 'Reference letter generator for Commerzbank',
    organisation: 'Retresco',
    categories: ['AI', 'Product'],
    summary: 'Built the frontend.',
    situation: '',
    task: '',
    action: 'I built the frontend of the reference letter generator.',
    result: '',
    evidence: [],
    epics: []
  },
  {
    id: 'tag-generator',
    title: 'Tag generator for articles',
    organisation: 'Retresco',
    categories: ['AI'],
    summary: "Updated the tool that generates tags for publishers' articles.",
    situation: 'Publishers used a tool that generates tags for their articles.',
    task: '',
    action: 'I updated the tool.',
    result: '',
    evidence: [],
    epics: []
  },
  {
    id: 'react-tools',
    title: 'Internal React tools',
    organisation: 'Retresco',
    categories: ['Product'],
    summary: 'Built internal tools in React, including KPI views and dashboards.',
    situation: '',
    task: '',
    action: 'I built internal tools in React, including KPI views and dashboards.',
    result: '',
    evidence: [],
    epics: []
  },
  {
    id: 'react-landing-reviews',
    title: 'Reviews of React landing pages',
    organisation: 'Retresco',
    categories: ['Code review'],
    summary: "Reviewed the code freelancers wrote for the company's product landing pages.",
    situation: "Freelancers wrote the company's product landing pages in React.",
    task: '',
    action: 'I reviewed their code.',
    result: '',
    evidence: [],
    epics: []
  },
  {
    id: 'keycloak-retresco',
    title: 'Keycloak login and themes',
    organisation: 'Retresco',
    categories: ['Security'],
    summary: 'Login provider with custom themes and role-based access.',
    situation: '',
    task: '',
    action: 'I built the login provider with Keycloak, with custom themes and role-based access.',
    result: '',
    evidence: [],
    epics: []
  },
  {
    id: 'guild-hiring',
    title: 'Frontend guild and hiring',
    organisation: 'Retresco',
    categories: ['Leadership'],
    summary:
      'Led the frontend guild across 4 teams of 4-7 people, defined the interview process and hired most of the frontend colleagues.',
    situation: 'Retresco had 4 teams of 4-7 people.',
    task: 'Lead the frontend guild across them.',
    action: 'I defined the interview process and hired most of the frontend colleagues.',
    result: '',
    evidence: [],
    epics: []
  },
  {
    id: 'frontend-foundations',
    title: 'Shared libraries and code quality',
    organisation: 'Retresco',
    categories: ['Architecture', 'CI/CD'],
    summary:
      'Internal libraries and project templates, linting automation, and the move from Protractor to Cypress.',
    situation: '',
    task: 'Set up new projects: stack, shared configuration, testing and API agreements with the backend.',
    action:
      'I built internal libraries and project templates, automated linting and moved the tests from Protractor to Cypress.',
    result: '',
    evidence: [],
    epics: []
  },
  {
    id: 'designo',
    title: 'Designo',
    organisation: 'Personal',
    categories: ['AI', 'Product'],
    summary:
      'Open-source design tool where people and AI agents edit the same design, through its own MCP server.',
    situation: '',
    task: 'Let people and AI agents edit the same design.',
    action: 'I built an open-source, self-hosted design tool with its own MCP server for agents.',
    result: 'Used for the website and the CV.',
    evidence: ['https://github.com/cnotv/designo'],
    epics: []
  },
  {
    id: 'strudel',
    title: 'Strudel Node Editor',
    organisation: 'Personal',
    categories: ['Product'],
    summary:
      'Open-source editor for live-coding music with a node editor, timeline, audio and MIDI import, and WAV and MIDI export. AI is a secondary feature, kept in the background on purpose. The Rust pitch tracker is AI-written.',
    situation:
      "Strudel is a language for writing music with code. Many people in creative communities don't like AI, so an editor for it has to be useful without AI.",
    task: 'Build a better editor, with AI as a secondary feature.',
    action:
      'I built nodes for instruments and effects, a timeline, audio and MIDI import, and WAV and MIDI export. The AI has its own tab and does nothing until someone adds a key and presses a button. The Rust pitch tracker is AI-written.',
    result: '',
    evidence: ['https://strudel.cnotv.xyz', 'https://github.com/cnotv/strudel-node-editor'],
    epics: []
  }
]
